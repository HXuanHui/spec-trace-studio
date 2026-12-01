import { normalizeProject } from './dataModel';
import { SpecProject } from '../types/spec';

/** 版本檔所在的子目錄。與標記檔分開，避免和資料夾裡其他 JSON 混在一起。 */
export const VERSIONS_DIR = 'versions';

/** 標記這個資料夾是 SpecTrace 工作區。版本清單不讀它。 */
export const WORKSPACE_MARKER = 'spectrace.workspace.json';

const HANDLE_DB_NAME = 'spectrace';
const HANDLE_DB_VERSION = 1;
const HANDLE_STORE = 'fs-handles';
const WORKSPACE_HANDLE_KEY = 'workspace-directory';

/** 寫入權限。讀清單與存版本都需要它。 */
const WRITE_ACCESS: FileSystemHandlePermissionDescriptor = { mode: 'readwrite' };

/** 下拉選單裡的一個版本檔。 */
export interface VersionFileSummary {
  /** versions 目錄下的檔名，例如 1.2.0.json。 */
  fileName: string;
  /** 檔內 overview.version；讀不到時改用檔名。 */
  version: string;
  /** 檔內 overview.updatedAt，沒有則為空字串。 */
  updatedAt: string;
  /** 檔案能解析成 SpecTrace 專案。壞檔仍列出，載入時再說明原因。 */
  readable: boolean;
}

/**
 * 把版號轉成版本檔名。
 * Windows 不允許的字元改成連字號，避免存檔時被系統拒絕。
 * @param version 畫面上的版本欄。
 * @returns 可用檔名，或不能存檔的原因。
 */
export function versionToFileName(
  version: string
): { ok: true; fileName: string; adjusted: boolean } | { ok: false; message: string } {
  const trimmed = version.trim();
  if (!trimmed) {
    return { ok: false, message: '請先在版本欄填上版號，再存成新版本。' };
  }

  // 保留版號裡的點號，只替換路徑與 Windows 非法字元
  const safe = trimmed
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-')
    .replace(/[. ]+$/g, '')
    .trim();
  if (!safe || safe === '.' || safe === '..') {
    return { ok: false, message: '這個版本號無法當成檔名，請改用其他版號。' };
  }
  if (safe.length > 80) {
    return { ok: false, message: '版本號過長，請縮短到 80 個字元以內再存檔。' };
  }
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(safe)) {
    return { ok: false, message: '這個版本號是 Windows 保留名稱，請改用其他版號。' };
  }

  const fileName = `${safe}.json`;
  return { ok: true, fileName, adjusted: fileName !== `${trimmed}.json` };
}

/**
 * 版本號由新到舊。數字段比大小，其餘比文字；1.0.1 排在 1.0 前面。
 * @param left 左側版號。
 * @param right 右側版號。
 * @returns 小於 0 表示 left 較新。
 */
export function compareVersionDesc(left: string, right: string): number {
  const a = left.split(/[.\-_]/);
  const b = right.split(/[.\-_]/);
  const length = Math.max(a.length, b.length);

  for (let index = 0; index < length; index += 1) {
    if (a[index] === undefined) return 1;
    if (b[index] === undefined) return -1;

    const aNum = /^\d+$/.test(a[index]) ? Number(a[index]) : null;
    const bNum = /^\d+$/.test(b[index]) ? Number(b[index]) : null;
    if (aNum !== null && bNum !== null && aNum !== bNum) return bNum - aNum;
    // 數字段比文字段新，例如 1.1 排在 1.beta 前面
    if (aNum !== null && bNum === null) return -1;
    if (aNum === null && bNum !== null) return 1;

    const text = b[index].localeCompare(a[index], 'zh-Hant');
    if (text !== 0) return text;
  }

  return 0;
}

/**
 * 下拉選單顯示文字。檔名和版號不一致時一併寫出，避免兩個版號對到同一檔還分不出來。
 * @param entry 版本檔摘要。
 * @returns 給 select 用的標籤。
 */
export function versionEntryLabel(entry: VersionFileSummary): string {
  const date = entry.updatedAt ? ` · ${entry.updatedAt}` : '';
  const stem = entry.fileName.replace(/\.json$/i, '');
  const name = stem === entry.version ? entry.version : `${entry.version}（${entry.fileName}）`;
  const broken = entry.readable ? '' : ' · 無法讀取';
  return `${name}${date}${broken}`;
}

/**
 * 這個瀏覽器能否讓使用者選資料夾並記住寫入權限。
 * Firefox 目前沒有 showDirectoryPicker，只能改用下載與匯入。
 * @returns 有 File System Access API 時為 true。
 */
export function canLinkWorkspaceDirectory(): boolean {
  return typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function';
}

/**
 * 檢查文字是不是 SpecTrace 專案備份。
 * @param value JSON.parse 的結果。
 * @returns 具概觀、需求與設計陣列時為 true。
 */
function isSpecProjectShape(value: unknown): value is SpecProject {
  if (!value || typeof value !== 'object') return false;
  const record = value as Partial<SpecProject>;
  return Boolean(record.overview) && Array.isArray(record.requirements) && Array.isArray(record.designs);
}

/**
 * 把備份文字轉成可編輯的專案。
 * @param text JSON 原文。
 * @returns 補齊需求模組與資料模型後的專案。
 * @throws 格式不是 SpecTrace 備份時拋出中文說明。
 */
export function parseSpecProjectJson(text: string): SpecProject {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('無法解析 JSON 檔案，請確認格式是否正確。');
  }
  if (!isSpecProjectShape(parsed)) {
    throw new Error('JSON 結構不符，請選擇由 SpecTrace 匯出的備份檔案。');
  }
  return normalizeProject(parsed);
}

/**
 * 取出瀏覽器例外名稱。IndexedDB 與檔案 API 的失敗都靠這個判斷，不能只看 Error.message。
 * @param error 捕捉到的值。
 * @returns DOMException 名稱；不是這類錯誤時為空字串。
 */
export function workspaceErrorName(error: unknown): string {
  if (typeof DOMException !== 'undefined' && error instanceof DOMException) return error.name;
  if (error && typeof error === 'object' && 'name' in error && typeof error.name === 'string') {
    return error.name;
  }
  return '';
}

/**
 * 把檔案或權限錯誤轉成畫面上的句子。使用者取消選資料夾時回傳 null，呼叫端不要當成失敗。
 * @param error 捕捉到的值。
 * @param fallback 沒有更具體原因時的句子。
 * @returns 要顯示的說明；取消操作時為 null。
 */
export function describeWorkspaceError(error: unknown, fallback: string): string | null {
  const name = workspaceErrorName(error);
  if (name === 'AbortError') return null;
  if (name === 'NotAllowedError') return '沒有讀寫這個資料夾的權限，請重新授權。';
  if (name === 'SecurityError') return '瀏覽器不允許這個頁面存取本機資料夾。';
  if (name === 'TypeMismatchError') return '資料夾裡的 versions 不是目錄，請換一個位置。';
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

/**
 * 開啟記住資料夾控制代碼的資料庫。
 * 控制代碼不能放 localStorage，只能放 IndexedDB。
 * @returns 已開啟的資料庫。
 */
function openHandleDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(HANDLE_DB_NAME, HANDLE_DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(HANDLE_STORE)) db.createObjectStore(HANDLE_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('無法開啟本機資料庫'));
  });
}

/**
 * 記住使用者選過的資料夾。下次開啟頁面時用來還原，不必再走下載。
 * @param handle 使用者授權過的資料夾。
 * @returns 寫入完成。
 */
export async function rememberWorkspaceDirectory(handle: FileSystemDirectoryHandle): Promise<void> {
  const db = await openHandleDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(HANDLE_STORE, 'readwrite');
      tx.objectStore(HANDLE_STORE).put(handle, WORKSPACE_HANDLE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('無法記住資料夾'));
    });
  } finally {
    db.close();
  }
}

/**
 * 讀回上次記住的資料夾。尚未連結或資料被清掉時回傳 null。
 * @returns 資料夾控制代碼，或 null。
 */
export async function recallWorkspaceDirectory(): Promise<FileSystemDirectoryHandle | null> {
  const db = await openHandleDb();
  try {
    const handle = await new Promise<FileSystemDirectoryHandle | null>((resolve, reject) => {
      const tx = db.transaction(HANDLE_STORE, 'readonly');
      const request = tx.objectStore(HANDLE_STORE).get(WORKSPACE_HANDLE_KEY);
      request.onsuccess = () => {
        const value = request.result as FileSystemDirectoryHandle | undefined;
        resolve(value ?? null);
      };
      request.onerror = () => reject(request.error ?? new Error('無法讀回資料夾'));
    });
    return handle;
  } finally {
    db.close();
  }
}

/**
 * 忘掉資料夾連結。不刪磁碟上的版本檔。
 * @returns 刪除完成。
 */
export async function forgetWorkspaceDirectory(): Promise<void> {
  const db = await openHandleDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(HANDLE_STORE, 'readwrite');
      tx.objectStore(HANDLE_STORE).delete(WORKSPACE_HANDLE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('無法解除資料夾連結'));
    });
  } finally {
    db.close();
  }
}

/**
 * 查目前是否仍可讀寫這個資料夾。不會彈出授權視窗。
 * @param handle 已記住的資料夾。
 * @returns granted、prompt 或 denied。
 */
export function queryWorkspacePermission(handle: FileSystemDirectoryHandle): Promise<PermissionState> {
  return handle.queryPermission(WRITE_ACCESS);
}

/**
 * 向使用者重新索取讀寫權限。必須由按鈕點擊觸發。
 * @param handle 已記住的資料夾。
 * @returns 使用者決定後的權限狀態。
 */
export function requestWorkspacePermission(handle: FileSystemDirectoryHandle): Promise<PermissionState> {
  return handle.requestPermission(WRITE_ACCESS);
}

/**
 * 讓使用者選擇工作區資料夾。必須由按鈕點擊觸發，前面不能先 await 其他動作。
 * @returns 使用者選取的資料夾。
 * @throws 使用者取消時為 AbortError。
 */
export function pickWorkspaceDirectory(): Promise<FileSystemDirectoryHandle> {
  return window.showDirectoryPicker({ id: 'spectrace-workspace', mode: 'readwrite' });
}

/**
 * 列出 versions 裡的 JSON。目錄尚不存在時視為還沒存過版本，不主動建立。
 * @param root 工作區根目錄。
 * @returns 由新到舊的版本檔。壞檔保留在清單中。
 */
export async function listWorkspaceVersions(root: FileSystemDirectoryHandle): Promise<VersionFileSummary[]> {
  let versionsDir: FileSystemDirectoryHandle;
  try {
    versionsDir = await root.getDirectoryHandle(VERSIONS_DIR);
  } catch (error) {
    if (workspaceErrorName(error) === 'NotFoundError') return [];
    throw error;
  }

  const entries: VersionFileSummary[] = [];
  for await (const [name, handle] of versionsDir.entries()) {
    if (handle.kind !== 'file' || !name.toLowerCase().endsWith('.json')) continue;
    if (name === WORKSPACE_MARKER) continue;

    const fileHandle = handle as FileSystemFileHandle;
    try {
      const file = await fileHandle.getFile();
      const project = parseSpecProjectJson(await file.text());
      entries.push({
        fileName: name,
        version: project.overview.version.trim() || name.replace(/\.json$/i, ''),
        updatedAt: project.overview.updatedAt ?? '',
        readable: true,
      });
    } catch {
      // 留在清單裡，讓使用者知道這個檔沒被靜默略過
      entries.push({
        fileName: name,
        version: name.replace(/\.json$/i, ''),
        updatedAt: '',
        readable: false,
      });
    }
  }

  entries.sort((a, b) => {
    const byVersion = compareVersionDesc(a.version, b.version);
    if (byVersion !== 0) return byVersion;
    return b.updatedAt.localeCompare(a.updatedAt);
  });
  return entries;
}

/**
 * 讀取一個版本檔並正規化。
 * @param root 工作區根目錄。
 * @param fileName versions 目錄下的檔名，不含路徑。
 * @returns 可放進編輯器的專案。
 * @throws 檔名不合法、找不到檔或內容不是 SpecTrace 備份時拋出。
 */
export async function readWorkspaceVersion(
  root: FileSystemDirectoryHandle,
  fileName: string
): Promise<SpecProject> {
  // 檔名來自清單，仍拒絕路徑片段，避免之後呼叫端傳入 ../
  if (!fileName || /[\\/]/.test(fileName) || fileName.includes('..')) {
    throw new Error('版本檔名不正確。');
  }
  const versionsDir = await root.getDirectoryHandle(VERSIONS_DIR);
  const fileHandle = await versionsDir.getFileHandle(fileName);
  const file = await fileHandle.getFile();
  return parseSpecProjectJson(await file.text());
}

/**
 * 檢查同一個版號檔是否已經存在。存檔前用來決定要不要先問覆寫。
 * @param root 工作區根目錄。
 * @param fileName versions 目錄下的檔名。
 * @returns 檔案已存在時為 true。
 */
export async function workspaceVersionExists(
  root: FileSystemDirectoryHandle,
  fileName: string
): Promise<boolean> {
  try {
    const versionsDir = await root.getDirectoryHandle(VERSIONS_DIR);
    await versionsDir.getFileHandle(fileName);
    return true;
  } catch (error) {
    if (workspaceErrorName(error) === 'NotFoundError') return false;
    throw error;
  }
}

/**
 * 把目前專案寫成一個版本檔，並寫入工作區標記。
 * 同一個版號會覆寫同一個檔；呼叫端要先確認使用者同意覆寫。
 * @param root 工作區根目錄。
 * @param project 要寫入的專案。
 * @returns 實際寫入的檔名。
 * @throws 版號不能當成檔名，或瀏覽器拒絕寫入時拋出。
 */
export async function writeWorkspaceVersion(
  root: FileSystemDirectoryHandle,
  project: SpecProject
): Promise<string> {
  const named = versionToFileName(project.overview.version);
  if (!named.ok) throw new Error(named.message);

  const versionsDir = await root.getDirectoryHandle(VERSIONS_DIR, { create: true });
  const fileHandle = await versionsDir.getFileHandle(named.fileName, { create: true });
  const writable = await fileHandle.createWritable();
  try {
    // 結尾換行，之後若把資料夾放進 Git，diff 會少一行噪音
    await writable.write(`${JSON.stringify(project, null, 2)}\n`);
  } finally {
    await writable.close();
  }

  // 標記檔只用來辨識工作區。版本檔已寫入時，標記失敗不讓這次存檔失敗。
  try {
    const marker = await root.getFileHandle(WORKSPACE_MARKER, { create: true });
    const markerWritable = await marker.createWritable();
    try {
      const body = {
        kind: 'spectrace-workspace',
        format: 1,
        versionsDir: VERSIONS_DIR,
      };
      await markerWritable.write(`${JSON.stringify(body, null, 2)}\n`);
    } finally {
      await markerWritable.close();
    }
  } catch {
    // 版本檔才是內容本體
  }

  return named.fileName;
}
