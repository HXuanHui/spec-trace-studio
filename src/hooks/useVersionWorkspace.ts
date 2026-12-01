import { useEffect, useRef, useState } from 'react';
import {
  canLinkWorkspaceDirectory,
  describeWorkspaceError,
  forgetWorkspaceDirectory,
  listWorkspaceVersions,
  pickWorkspaceDirectory,
  queryWorkspacePermission,
  readWorkspaceVersion,
  recallWorkspaceDirectory,
  rememberWorkspaceDirectory,
  requestWorkspacePermission,
  VersionFileSummary,
  versionToFileName,
  workspaceErrorName,
  workspaceVersionExists,
  writeWorkspaceVersion,
} from '../data/versionWorkspace';
import { SpecProject } from '../types/spec';

/** 資料夾連結在畫面上的狀態。 */
export type WorkspaceLinkStatus = 'checking' | 'unsupported' | 'unlinked' | 'needs-permission' | 'ready';

/** 存檔或載入前要使用者確認的動作。 */
export interface WorkspaceConfirm {
  /** 說明會取代哪些內容。 */
  title: string;
  /** 確認鈕文字。 */
  confirmLabel: string;
  /** 確認後要繼續的動作。 */
  action: { type: 'overwrite'; fileName: string } | { type: 'load'; fileName: string };
}

/** 工作區操作的短訊息。 */
export interface WorkspaceNotice {
  tone: 'error' | 'ok';
  text: string;
}

/**
 * 記住工作區資料夾，並把版本檔的讀寫接到編輯器。
 * 草稿仍由呼叫端寫進 localStorage；只有存成新版本才寫入磁碟。
 * @param project 目前畫面上的專案。
 * @param replaceProject 用某個版本整個換掉畫面。呼叫端一併處理選取與錯誤列。
 * @returns 工具列需要的狀態與動作。
 */
export function useVersionWorkspace(
  project: SpecProject,
  replaceProject: (project: SpecProject) => void
) {
  const supported = canLinkWorkspaceDirectory();
  const [status, setStatus] = useState<WorkspaceLinkStatus>(supported ? 'checking' : 'unsupported');
  const [folderName, setFolderName] = useState('');
  const [versions, setVersions] = useState<VersionFileSummary[]>([]);
  const [activeFileName, setActiveFileName] = useState('');
  const [acknowledgedJson, setAcknowledgedJson] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<WorkspaceNotice | null>(null);
  const [confirm, setConfirm] = useState<WorkspaceConfirm | null>(null);

  const handleRef = useRef<FileSystemDirectoryHandle | null>(null);
  const projectRef = useRef(project);
  const replaceRef = useRef(replaceProject);
  const activeFileRef = useRef(activeFileName);
  projectRef.current = project;
  replaceRef.current = replaceProject;
  activeFileRef.current = activeFileName;

  const nextFile = versionToFileName(project.overview.version);
  const dirty = acknowledgedJson !== null && JSON.stringify(project) !== acknowledgedJson;

  useEffect(() => {
    if (!supported) return undefined;
    let cancelled = false;

    const restore = async () => {
      try {
        const restored = await recallWorkspaceDirectory();
        if (cancelled) return;
        if (!restored) {
          setStatus('unlinked');
          return;
        }
        handleRef.current = restored;
        setFolderName(restored.name);
        const permission = await queryWorkspacePermission(restored);
        if (cancelled) return;
        if (permission !== 'granted') {
          setStatus('needs-permission');
          return;
        }
        await alignWithDirectory(restored, true, () => cancelled);
      } catch {
        if (!cancelled) {
          handleRef.current = null;
          setStatus('unlinked');
        }
      }
    };

    void restore();
    return () => {
      cancelled = true;
    };
    // 只在開啟頁面時還原一次。之後的連結改由按鈕處理。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supported]);

  /**
   * 重新讀取版本清單。初次連結時若畫面與某個檔相同，就把該檔當成目前版本。
   * @param handle 已授權的資料夾。
   * @param matchCurrent 為 true 時比對目前畫面，避免把瀏覽器草稿誤認為未存變更。
   * @param isCancelled 還原流程已被卸載時回傳 true，避免再寫狀態。
   */
  async function alignWithDirectory(
    handle: FileSystemDirectoryHandle,
    matchCurrent: boolean,
    isCancelled: () => boolean = () => false
  ) {
    const listed = await listWorkspaceVersions(handle);
    if (isCancelled()) return;
    handleRef.current = handle;
    setFolderName(handle.name);
    setVersions(listed);
    setStatus('ready');

    if (!matchCurrent) return;

    // 換資料夾或重新授權時，先清掉上一份檔的對應，比對成功再掛回去
    setActiveFileName('');
    setAcknowledgedJson(null);

    const currentJson = JSON.stringify(projectRef.current);
    for (const entry of listed) {
      if (!entry.readable) continue;
      try {
        const loaded = await readWorkspaceVersion(handle, entry.fileName);
        if (isCancelled() || JSON.stringify(projectRef.current) !== currentJson) return;
        if (JSON.stringify(loaded) === currentJson) {
          setActiveFileName(entry.fileName);
          setAcknowledgedJson(currentJson);
          return;
        }
      } catch {
        // 壞檔已標在清單上，略過比對
      }
    }
  }

  /** 畫面被匯入、範例或清空換掉，不再對應到上次載入的版本檔。 */
  const markEditorDetached = () => {
    setActiveFileName('');
    setAcknowledgedJson(null);
    setConfirm(null);
  };

  const linkFolder = async () => {
    setNotice(null);
    setConfirm(null);
    // 選資料夾必須是這個點擊裡的第一個 await，否則瀏覽器會擋下權限視窗
    let handle: FileSystemDirectoryHandle;
    try {
      handle = await pickWorkspaceDirectory();
    } catch (error) {
      const message = describeWorkspaceError(error, '無法選擇資料夾。');
      if (message) setNotice({ tone: 'error', text: message });
      return;
    }

    setBusy(true);
    try {
      let remembered = true;
      try {
        await rememberWorkspaceDirectory(handle);
      } catch {
        remembered = false;
      }
      await alignWithDirectory(handle, true);
      setNotice({
        tone: remembered ? 'ok' : 'error',
        text: remembered
          ? `已連結「${handle.name}」。版本檔會放在該資料夾的 versions。畫面上的草稿還在，選版本或存檔才會替換。`
          : `已連結「${handle.name}」，但瀏覽器無法記住資料夾，下次需要再選一次。`,
      });
    } catch (error) {
      if (workspaceErrorName(error) === 'NotAllowedError') setStatus('needs-permission');
      const message = describeWorkspaceError(error, '無法讀取這個資料夾的版本檔。');
      if (message) setNotice({ tone: 'error', text: message });
    } finally {
      setBusy(false);
    }
  };

  const requestAccess = async () => {
    const handle = handleRef.current;
    if (!handle) {
      await linkFolder();
      return;
    }
    setNotice(null);
    setBusy(true);
    try {
      const permission = await requestWorkspacePermission(handle);
      if (permission !== 'granted') {
        setStatus('needs-permission');
        setNotice({ tone: 'error', text: '尚未取得資料夾權限，無法讀寫版本檔。' });
        return;
      }
      await alignWithDirectory(handle, true);
      setNotice({ tone: 'ok', text: `已重新授權「${handle.name}」。` });
    } catch (error) {
      const message = describeWorkspaceError(error, '無法重新授權這個資料夾。');
      if (message) setNotice({ tone: 'error', text: message });
    } finally {
      setBusy(false);
    }
  };

  const unlink = async () => {
    setBusy(true);
    setNotice(null);
    try {
      await forgetWorkspaceDirectory();
      handleRef.current = null;
      setFolderName('');
      setVersions([]);
      setActiveFileName('');
      setAcknowledgedJson(null);
      setConfirm(null);
      setStatus('unlinked');
      setNotice({ tone: 'ok', text: '已解除資料夾連結。版本檔仍留在原處。' });
    } catch (error) {
      const message = describeWorkspaceError(error, '無法解除資料夾連結。');
      if (message) setNotice({ tone: 'error', text: message });
    } finally {
      setBusy(false);
    }
  };

  const refresh = async () => {
    const handle = handleRef.current;
    if (!handle || status !== 'ready') return;
    setBusy(true);
    setNotice(null);
    try {
      const listed = await listWorkspaceVersions(handle);
      setVersions(listed);
      // 檔被移走時不能再把畫面掛在舊檔名上，否則下拉選單會顯示不存在的選項
      if (
        activeFileRef.current &&
        !listed.some((entry) => entry.fileName === activeFileRef.current)
      ) {
        setActiveFileName('');
        setAcknowledgedJson(null);
      }
      setNotice({
        tone: 'ok',
        text: listed.length ? `已讀取 ${listed.length} 個版本檔。` : '這個資料夾還沒有版本檔。',
      });
    } catch (error) {
      if (workspaceErrorName(error) === 'NotAllowedError') setStatus('needs-permission');
      const message = describeWorkspaceError(error, '無法重新讀取版本檔。');
      if (message) setNotice({ tone: 'error', text: message });
    } finally {
      setBusy(false);
    }
  };

  /**
   * 把當時畫面上的專案寫進版本檔。
   * @param fileName 已檢查過的檔名。
   * @param overwrite 使用者已同意覆寫既有檔。
   */
  const writeCurrent = async (fileName: string, overwrite: boolean) => {
    const handle = handleRef.current;
    if (!handle) return;
    const snapshot = projectRef.current;
    const snapshotJson = JSON.stringify(snapshot);
    setBusy(true);
    try {
      if (await workspaceVersionExists(handle, fileName)) {
        const existing = await readWorkspaceVersion(handle, fileName).catch(() => null);
        // 內容相同就只掛回這個檔，避免同一版號被問要不要覆寫
        if (existing && JSON.stringify(existing) === snapshotJson) {
          setActiveFileName(fileName);
          setAcknowledgedJson(snapshotJson);
          setNotice({ tone: 'ok', text: `versions/${fileName} 已是目前內容，沒有另寫一份。` });
          return;
        }
        if (!overwrite) {
          setConfirm({
            title: `「${fileName}」已存在。要覆寫這個版本檔嗎？`,
            confirmLabel: '覆寫',
            action: { type: 'overwrite', fileName },
          });
          return;
        }
      }
      const written = await writeWorkspaceVersion(handle, snapshot);
      const listed = await listWorkspaceVersions(handle);
      setVersions(listed);
      setActiveFileName(written);
      setAcknowledgedJson(JSON.stringify(snapshot));
      const named = versionToFileName(snapshot.overview.version);
      const adjusted = named.ok && named.adjusted ? '版本號裡不能當檔名的字元已改成連字號。' : '';
      setNotice({
        tone: 'ok',
        text: `已寫入 versions/${written}。${adjusted}`,
      });
    } catch (error) {
      if (workspaceErrorName(error) === 'NotAllowedError') setStatus('needs-permission');
      const message = describeWorkspaceError(error, '無法把這個版本寫入資料夾。');
      if (message) setNotice({ tone: 'error', text: message });
    } finally {
      setBusy(false);
    }
  };

  const saveVersion = async () => {
    if (status !== 'ready' || !handleRef.current) return;
    setNotice(null);
    const named = versionToFileName(projectRef.current.overview.version);
    if (!named.ok) {
      setNotice({ tone: 'error', text: named.message });
      return;
    }
    setConfirm(null);
    await writeCurrent(named.fileName, false);
  };

  const loadVersion = async (fileName: string) => {
    const handle = handleRef.current;
    if (!handle) return;
    setBusy(true);
    setNotice(null);
    try {
      const loaded = await readWorkspaceVersion(handle, fileName);
      const loadedJson = JSON.stringify(loaded);
      replaceRef.current(loaded);
      setActiveFileName(fileName);
      setAcknowledgedJson(loadedJson);
      setNotice({ tone: 'ok', text: `已載入 versions/${fileName}。` });
    } catch (error) {
      if (workspaceErrorName(error) === 'NotAllowedError') setStatus('needs-permission');
      const message = describeWorkspaceError(error, '無法載入這個版本檔。');
      if (message) setNotice({ tone: 'error', text: message });
    } finally {
      setBusy(false);
    }
  };

  const selectVersion = (fileName: string) => {
    if (!fileName || busy || status !== 'ready') return;
    if (fileName === activeFileName && acknowledgedJson !== null && !dirty) return;
    // 還沒對到某個版本檔，或對到之後又改過，都先問過再蓋掉畫面
    if (acknowledgedJson === null || dirty) {
      setConfirm({
        title:
          acknowledgedJson === null
            ? '畫面上的內容還沒對應到資料夾裡的版本。載入後會取代畫面，以及這個瀏覽器裡的草稿。'
            : '目前修改還沒寫入資料夾。載入其他版本會取代畫面上的內容。',
        confirmLabel: '載入',
        action: { type: 'load', fileName },
      });
      return;
    }
    void loadVersion(fileName);
  };

  const confirmPending = () => {
    const pending = confirm;
    setConfirm(null);
    if (!pending) return;
    if (pending.action.type === 'overwrite') {
      void writeCurrent(pending.action.fileName, true);
      return;
    }
    void loadVersion(pending.action.fileName);
  };

  return {
    status,
    folderName,
    versions,
    activeFileName,
    dirty,
    busy,
    notice,
    confirm,
    nextFileName: nextFile.ok ? nextFile.fileName : '',
    markEditorDetached,
    linkFolder,
    requestAccess,
    unlink,
    refresh,
    saveVersion,
    selectVersion,
    confirmPending,
    cancelConfirm: () => setConfirm(null),
    dismissNotice: () => setNotice(null),
  };
}
