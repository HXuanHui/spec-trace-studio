import { RequirementItem, ReqCategory, ReqPriority, SrsModule, SpecProject } from '../types/spec';

/** 需求模組代碼：2–8 碼大寫英數，以字母開頭，不含連字號。連字號留給編號分隔。 */
const MODULE_ID_PATTERN = /^[A-Z][A-Z0-9]{1,7}$/;

const CATEGORIES: ReqCategory[] = ['Functional', 'Non-Functional', 'Interface', 'Data'];
const PRIORITIES: ReqPriority[] = ['Must', 'Should', 'Could'];

/** 編號或模組異動的結果。失敗時保留原資料，並附上可顯示的原因。 */
export type SrsMutationResult =
  | { modules: SrsModule[]; requirements: RequirementItem[] }
  | { error: string };

/**
 * 建立需求模組或需求列的識別碼。
 * @param prefix 種類前綴，例如 srm、req。
 * @returns 不與業務編號混用的內部 uid。
 */
function createUid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`;
}

/**
 * 判斷異動是否失敗。
 * @param result 模組或需求異動的回傳。
 * @returns 帶有 error 時為 true。
 */
export function isSrsMutationError(
  result: SrsMutationResult
): result is { error: string } {
  return 'error' in result;
}

/**
 * 把使用者輸入收成可當代碼的大寫英數，並限制長度。
 * @param raw 輸入框原文。
 * @returns 去掉空白與符號後、最多 8 碼的大寫字串；可能仍不符合代碼規則。
 */
export function normalizeModuleCodeInput(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

/**
 * 組成一條需求的對外編號。
 * @param moduleId 已通過格式檢查的需求模組代碼。
 * @param seq 該模組內的流水號，從 1 起算。
 * @returns 例如 FORM-001。不足三位時補零。
 */
export function formatReqId(moduleId: string, seq: number): string {
  return `${moduleId}-${String(seq).padStart(3, '0')}`;
}

/**
 * 預覽這個模組下一筆需求會拿到的編號，不消耗流水號。
 * @param module 需求模組。
 * @returns 下一筆的編號。
 */
export function peekNextReqId(module: SrsModule): string {
  return formatReqId(module.moduleId, Math.max(1, module.nextSeq || 1));
}

/**
 * 依顯示順序排列需求模組。
 * @param modules 專案中的需求模組。
 * @returns 新陣列，不改動原陣列。
 */
export function sortSrsModules(modules: SrsModule[]): SrsModule[] {
  return [...modules].sort(
    (a, b) => a.order - b.order || a.moduleId.localeCompare(b.moduleId)
  );
}

/**
 * 需求模組在文件與畫面上的標籤。
 * @param modules 需求模組清單。
 * @param moduleUid 需求上的所屬模組。
 * @returns 「代碼 名稱」；找不到時回傳未分組。
 */
export function srsModuleLabel(modules: SrsModule[], moduleUid: string): string {
  const module = modules.find((item) => item.uid === moduleUid);
  if (!module) return '未分組';
  const name = module.name.trim();
  return name ? `${module.moduleId} ${name}` : module.moduleId;
}

/**
 * 建立一個尚未寫入專案的需求模組，代碼避開現有模組。
 * @param modules 目前已有的需求模組。
 * @returns 名稱為「新需求模組」、下一號為 001 的模組。
 */
export function createSrsModule(modules: SrsModule[]): SrsModule {
  const used = new Set(modules.map((item) => item.moduleId));
  let seq = 1;
  let moduleId = 'M1';
  while (used.has(moduleId) || !MODULE_ID_PATTERN.test(moduleId)) {
    seq += 1;
    moduleId = `M${seq}`;
  }
  const maxOrder = modules.reduce((max, item) => Math.max(max, item.order), 0);
  return {
    uid: createUid('srm'),
    moduleId,
    name: '新需求模組',
    description: '',
    order: maxOrder + 1,
    nextSeq: 1,
  };
}

/**
 * 在指定需求模組核發下一筆需求，並把該模組的流水號加一。
 * @param modules 需求模組清單。
 * @param moduleUid 要掛上的需求模組。
 * @param title 建立當下的標題；沒有則留空。
 * @param requirements 目前全部需求，用來跳過已被占用的編號。
 * @returns 更新後的模組清單與新需求。
 * @throws 找不到模組時拋出，呼叫端應先保證專案至少有一個需求模組。
 */
export function allocateRequirement(
  modules: SrsModule[],
  moduleUid: string,
  title = '',
  requirements: RequirementItem[] = []
): { modules: SrsModule[]; requirement: RequirementItem } {
  const target = modules.find((item) => item.uid === moduleUid);
  if (!target) {
    throw new Error('找不到需求模組，無法核發需求編號。');
  }
  // 只往前取號。nextSeq 已含刪除與改掛後空出的號碼，這裡不再回頭使用。
  const seq = nextFreeSeq(target, requirements);
  const requirement: RequirementItem = {
    uid: createUid('req'),
    moduleUid,
    reqId: formatReqId(target.moduleId, seq),
    retiredReqIds: '',
    category: 'Functional',
    priority: 'Must',
    title,
    description: '系統應',
    acceptanceCriteria: '',
    testCaseIds: '',
  };
  return {
    modules: modules.map((item) =>
      item.uid === moduleUid ? { ...item, nextSeq: seq + 1 } : item
    ),
    requirement,
  };
}

/**
 * 把需求改掛到另一個需求模組，並核發新編號。原編號寫入退役清單，舊模組的流水號不回收。
 * @param modules 需求模組清單。
 * @param requirement 要改掛的需求。
 * @param targetModuleUid 目標需求模組。
 * @param requirements 目前全部需求，用來跳過已被占用的編號。
 * @returns 更新後的模組與需求；目標與目前相同時原樣返回。
 */
export function moveRequirement(
  modules: SrsModule[],
  requirement: RequirementItem,
  targetModuleUid: string,
  requirements: RequirementItem[] = []
): { modules: SrsModule[]; requirement: RequirementItem } {
  if (requirement.moduleUid === targetModuleUid) {
    return { modules, requirement };
  }
  const target = modules.find((item) => item.uid === targetModuleUid);
  if (!target) {
    return { modules, requirement };
  }
  const seq = nextFreeSeq(target, requirements, requirement.uid);
  return {
    modules: modules.map((item) =>
      item.uid === target.uid ? { ...item, nextSeq: seq + 1 } : item
    ),
    requirement: {
      ...requirement,
      moduleUid: target.uid,
      reqId: formatReqId(target.moduleId, seq),
      retiredReqIds: appendRetired(requirement.retiredReqIds, requirement.reqId),
    },
  };
}

/**
 * 變更需求模組代碼，並把轄下符合「舊代碼-號碼」的需求編號改前綴。
 * 流水號本身不變。不符合舊前綴的編號（例如尚未重編的舊號）保持原樣。
 * @param modules 需求模組清單。
 * @param requirements 全部需求。
 * @param moduleUid 要改代碼的模組。
 * @param rawCode 使用者輸入的新代碼。
 * @returns 成功時含更新後的模組與需求；代碼不合法或與其他模組重複時回傳 error。
 */
export function applyModuleCodeChange(
  modules: SrsModule[],
  requirements: RequirementItem[],
  moduleUid: string,
  rawCode: string
): SrsMutationResult {
  const code = normalizeModuleCodeInput(rawCode);
  if (!MODULE_ID_PATTERN.test(code)) {
    return { error: '模組代碼需為 2–8 碼大寫英數，且以字母開頭。' };
  }
  const current = modules.find((item) => item.uid === moduleUid);
  if (!current) return { error: '找不到需求模組。' };
  if (modules.some((item) => item.uid !== moduleUid && item.moduleId === code)) {
    return { error: `代碼 ${code} 已被其他需求模組使用。` };
  }
  if (current.moduleId === code) {
    return { modules, requirements };
  }

  const prefix = new RegExp(`^${escapeRegExp(current.moduleId)}-(\\d+)$`);
  const taken = new Set(
    requirements.filter((item) => item.moduleUid !== moduleUid).map((item) => item.reqId)
  );
  const nextRequirements = requirements.map((item) => {
    if (item.moduleUid !== moduleUid) return item;
    const match = item.reqId.match(prefix);
    if (!match) return item;
    return { ...item, reqId: formatReqId(code, parseInt(match[1], 10)) };
  });
  for (const item of nextRequirements) {
    if (item.moduleUid === moduleUid && taken.has(item.reqId)) {
      return { error: `編號 ${item.reqId} 已存在於其他需求，無法變更代碼。` };
    }
  }
  return {
    modules: modules.map((item) =>
      item.uid === moduleUid ? { ...item, moduleId: code } : item
    ),
    requirements: nextRequirements,
  };
}

/**
 * 刪除沒有轄下需求的需求模組。最後一個模組不可刪，否則新需求沒有編號歸屬。
 * @param modules 需求模組清單。
 * @param requirements 全部需求，用來確認轄下是否已清空。
 * @param moduleUid 要刪除的模組。
 * @returns 成功時需求清單不變；失敗時回傳 error。
 */
export function deleteSrsModule(
  modules: SrsModule[],
  requirements: RequirementItem[],
  moduleUid: string
): SrsMutationResult {
  if (!modules.some((item) => item.uid === moduleUid)) {
    return { error: '找不到需求模組。' };
  }
  if (modules.length <= 1) {
    return { error: '至少要保留一個需求模組。' };
  }
  const count = requirements.filter((item) => item.moduleUid === moduleUid).length;
  if (count > 0) {
    return { error: '請先把轄下需求改掛到其他需求模組，再刪除此模組。' };
  }
  return {
    modules: modules.filter((item) => item.uid !== moduleUid),
    requirements,
  };
}

/**
 * 讀入舊專案時補上需求模組。已有的需求編號維持原樣，不在開啟檔案時自動重編。
 * @param project 可能尚未包含 srsModules 的專案。
 * @returns 每筆需求都有所屬模組的清單，以及對應的需求陣列。
 */
export function normalizeSrsProject(
  project: Pick<SpecProject, 'requirements'> & { srsModules?: SrsModule[] }
): { srsModules: SrsModule[]; requirements: RequirementItem[] } {
  const rawRequirements = Array.isArray(project.requirements) ? project.requirements : [];
  const rawModules = Array.isArray(project.srsModules) ? project.srsModules : [];
  const usedCodes = new Set<string>();
  let modules = rawModules.map((item, index) => sanitizeModule(item, index, usedCodes));

  if (modules.length === 0) {
    // 舊檔沒有需求模組。用 REQ 收容，讓既有 REQ-001 這類編號仍對得上前綴。
    modules = [
      {
        uid: createUid('srm'),
        moduleId: 'REQ',
        name: '未分組',
        description: '開啟舊檔時尚未指定需求模組的需求，先收在這裡。編號維持原樣。',
        order: 1,
        nextSeq: 1,
      },
    ];
  }

  const moduleUids = new Set(modules.map((item) => item.uid));
  const fallbackUid = modules[0].uid;
  const requirements = rawRequirements.map((item) =>
    sanitizeRequirement(item, moduleUids, fallbackUid)
  );

  modules = modules.map((module) => ({
    ...module,
    nextSeq: Math.max(module.nextSeq, highestSuffix(module, requirements) + 1),
  }));

  // 舊資料若缺編號，才依所屬模組補一號，避免畫面上出現空白編號。
  const filled = requirements.map((item) => {
    if (item.reqId.trim()) return item;
    const module = modules.find((candidate) => candidate.uid === item.moduleUid);
    if (!module) return item;
    const seq = module.nextSeq;
    module.nextSeq += 1;
    return { ...item, reqId: formatReqId(module.moduleId, seq) };
  });

  return { srsModules: modules, requirements: filled };
}

/**
 * 整理一筆可能缺欄位的需求模組，並保證代碼在本次讀入中不重複。
 * @param raw 備份或舊版狀態裡的模組。
 * @param index 原始順序，用來補沒有 order 的資料。
 * @param usedCodes 本次已占用的代碼。
 * @returns 欄位齊全的需求模組。
 */
function sanitizeModule(
  raw: Partial<SrsModule> | undefined,
  index: number,
  usedCodes: Set<string>
): SrsModule {
  const moduleId = allocateUniqueCode(raw?.moduleId ?? '', usedCodes);
  const nextSeq = Number(raw?.nextSeq);
  return {
    uid: raw?.uid?.trim() || createUid('srm'),
    moduleId,
    name: raw?.name ?? '',
    description: raw?.description ?? '',
    order: Number.isFinite(raw?.order) ? Number(raw?.order) : index + 1,
    nextSeq: Number.isFinite(nextSeq) && nextSeq >= 1 ? Math.floor(nextSeq) : 1,
  };
}

/**
 * 整理一筆需求，掛到仍存在的需求模組。
 * @param raw 可能缺模組與退役編號的需求。
 * @param moduleUids 這次讀入後仍有效的模組 uid。
 * @param fallbackUid 對不到模組時的收容模組。
 * @returns 可放進編輯器的需求。
 */
function sanitizeRequirement(
  raw: Partial<RequirementItem> | undefined,
  moduleUids: Set<string>,
  fallbackUid: string
): RequirementItem {
  const moduleUid =
    raw?.moduleUid && moduleUids.has(raw.moduleUid) ? raw.moduleUid : fallbackUid;
  const category = CATEGORIES.includes(raw?.category as ReqCategory)
    ? (raw?.category as ReqCategory)
    : 'Functional';
  const priority = PRIORITIES.includes(raw?.priority as ReqPriority)
    ? (raw?.priority as ReqPriority)
    : 'Must';
  return {
    uid: raw?.uid?.trim() || createUid('req'),
    moduleUid,
    reqId: raw?.reqId ?? '',
    retiredReqIds: raw?.retiredReqIds ?? '',
    category,
    priority,
    title: raw?.title ?? '',
    description: raw?.description ?? '',
    acceptanceCriteria: raw?.acceptanceCriteria ?? '',
    testCaseIds: raw?.testCaseIds ?? '',
  };
}

/**
 * 算出這個模組轄下、符合「代碼-號碼」的最大流水號。
 * @param module 需求模組。
 * @param requirements 已掛上模組的需求。
 * @returns 沒有符合的編號時為 0。
 */
function highestSuffix(module: SrsModule, requirements: RequirementItem[]): number {
  const pattern = new RegExp(`^${escapeRegExp(module.moduleId)}-(\\d+)$`);
  let max = 0;
  for (const item of requirements) {
    if (item.moduleUid !== module.uid) continue;
    const match = item.reqId.match(pattern);
    if (!match) continue;
    max = Math.max(max, parseInt(match[1], 10));
  }
  return max;
}

/**
 * 產生本次讀入尚未使用、且符合規則的模組代碼。
 * @param raw 原始代碼，可能含小寫、空白或中文。
 * @param usedCodes 已占用代碼；本函式會把結果加進去。
 * @returns 不重複的合法代碼。
 */
function allocateUniqueCode(raw: string, usedCodes: Set<string>): string {
  let code = normalizeModuleCodeInput(raw);
  if (!MODULE_ID_PATTERN.test(code)) code = 'MOD';
  const base = code;
  let n = 2;
  while (usedCodes.has(code) || !MODULE_ID_PATTERN.test(code)) {
    const candidate = `${base}${n}`.slice(0, 8);
    code = MODULE_ID_PATTERN.test(candidate) && !usedCodes.has(candidate) ? candidate : `M${n}`;
    n += 1;
  }
  usedCodes.add(code);
  return code;
}

/**
 * 從模組的下一號開始，找一個尚未被任何需求使用的流水號。
 * 不會退回 nextSeq 之前的號碼，因此刪除或改掛留下的空號不會被回收。
 * @param module 要核發編號的需求模組。
 * @param requirements 用來判斷編號是否已存在的需求。
 * @param exceptUid 改掛時排除自己目前的編號，避免把自己算成衝突。
 * @returns 可寫進 reqId 的流水號。
 */
function nextFreeSeq(
  module: SrsModule,
  requirements: RequirementItem[],
  exceptUid?: string
): number {
  const taken = new Set(
    requirements.filter((item) => item.uid !== exceptUid).map((item) => item.reqId)
  );
  let seq = Math.max(1, module.nextSeq || 1);
  while (taken.has(formatReqId(module.moduleId, seq))) seq += 1;
  return seq;
}

/**
 * 把剛退役的編號接在清單最後。同一編號不重複記錄。
 * @param existing 既有退役編號，一列一個。
 * @param reqId 這次要退役的編號。
 * @returns 合併後的文字。
 */
function appendRetired(existing: string, reqId: string): string {
  const retired = reqId.trim();
  if (!retired) return existing;
  const items = existing
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (!items.includes(retired)) items.push(retired);
  return items.join('\n');
}

/**
 * 跳脫正則特殊字元，讓模組代碼可以安全當成編號前綴。
 * @param value 模組代碼。
 * @returns 可放進 RegExp 的字面量。
 */
function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
