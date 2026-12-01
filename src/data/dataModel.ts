import { normalizeSrsProject } from './srsModules';
import { DataModelTable, SdsGlobalNotes, SpecProject } from '../types/spec';

/** 資料表區塊識別碼。與需求 uid 分開前綴，避免和 sampleProject 互相引用。 */
function createTableUid(): string {
  return `tbl_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`;
}

/**
 * 建立一張空白資料表，供編輯器直接開始填表名與欄位。
 * @returns 含新 uid、表名與用途皆空、尚無欄位的資料表。
 */
export function createEmptyDataTable(): DataModelTable {
  return {
    uid: createTableUid(),
    tableName: '',
    purpose: '',
    columns: '',
  };
}

/**
 * 依括號深度切欄位。`VARCHAR(128)` 內的逗號不算欄位分隔。
 * @param body CREATE TABLE 括號內的原文。
 * @returns 去掉空白後的欄位列；空段略過。
 */
function splitSqlColumns(body: string): string[] {
  const columns: string[] = [];
  let current = '';
  let depth = 0;

  for (const ch of body) {
    if (ch === '(') depth += 1;
    if (ch === ')' && depth > 0) depth -= 1;
    // 只在最外層逗號切開，避免型別參數被拆成獨立欄位
    if (ch === ',' && depth === 0) {
      const trimmed = current.trim();
      if (trimmed) columns.push(trimmed);
      current = '';
      continue;
    }
    current += ch;
  }

  const last = current.trim();
  if (last) columns.push(last);
  return columns;
}

/**
 * 把舊版 CREATE TABLE 文字拆成資料表區塊。解析不到時整段放進欄位，避免內容消失。
 * @param sql 舊欄位 dataModelSql 的原文。
 * @returns 至少一張表；完全空白時回傳空陣列。
 */
export function parseLegacyDataModelSql(sql: string): DataModelTable[] {
  const source = sql.trim();
  if (!source) return [];

  const tables: DataModelTable[] = [];
  const createRe = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?/gi;
  let match: RegExpExecArray | null;

  while ((match = createRe.exec(source))) {
    let index = match.index + match[0].length;
    while (index < source.length && /\s/.test(source[index])) index += 1;

    let tableName = '';
    const quote = source[index];
    if (quote === '"' || quote === '`' || quote === '[') {
      const close = quote === '[' ? ']' : quote;
      const end = source.indexOf(close, index + 1);
      if (end === -1) break;
      tableName = source.slice(index + 1, end);
      index = end + 1;
    } else {
      const nameMatch = /^[A-Za-z_][\w$.]*/.exec(source.slice(index));
      if (!nameMatch) continue;
      tableName = nameMatch[0];
      index = index + tableName.length;
    }

    while (index < source.length && /\s/.test(source[index])) index += 1;
    if (source[index] !== '(') continue;

    index += 1;
    const bodyStart = index;
    let depth = 1;
    while (index < source.length && depth > 0) {
      if (source[index] === '(') depth += 1;
      else if (source[index] === ')') depth -= 1;
      index += 1;
    }

    tables.push({
      uid: createTableUid(),
      tableName,
      purpose: '',
      columns: splitSqlColumns(source.slice(bodyStart, index - 1)).join('\n'),
    });
    createRe.lastIndex = index;
  }

  if (tables.length > 0) return tables;

  // 不是 CREATE TABLE 時仍保留原文，讓使用者改寫成表名與欄位
  return [
    {
      uid: createTableUid(),
      tableName: '',
      purpose: '',
      columns: source,
    },
  ];
}

/**
 * 補齊 SDS 全域筆記。尚無 dataTables 的舊專案會把 dataModelSql 拆成資料表後清空原文。
 * @param notes 可能缺欄位的舊筆記；沒有筆記時給一張空白表。
 * @returns 可直接寫回專案的完整筆記。
 */
export function normalizeSdsNotes(notes: Partial<SdsGlobalNotes> | undefined): SdsGlobalNotes {
  const architectureSummary = notes?.architectureSummary ?? '';
  const errorHandlingStrategy = notes?.errorHandlingStrategy ?? '';
  const legacySql = notes?.dataModelSql ?? '';
  const hasStructuredTables = !!notes && Array.isArray(notes.dataTables);

  let dataTables: DataModelTable[];
  if (hasStructuredTables) {
    dataTables = notes.dataTables!.map((table) => ({
      uid: table?.uid || createTableUid(),
      tableName: table?.tableName ?? '',
      purpose: table?.purpose ?? '',
      columns: table?.columns ?? '',
    }));
  } else if (legacySql.trim()) {
    dataTables = parseLegacyDataModelSql(legacySql);
  } else {
    dataTables = [createEmptyDataTable()];
  }

  return {
    architectureSummary,
    dataModelSql: '',
    dataTables,
    errorHandlingStrategy,
  };
}

/**
 * 讀入或匯入專案時補齊需求模組與資料模型。
 * 舊檔沒有需求模組時收進「未分組」，需求編號維持原樣。
 * @param project 已通過基本結構檢查的專案；srsModules 可能尚未存在。
 * @returns 需求模組、需求與筆記都可直接編輯的專案。
 */
export function normalizeProject(
  project: SpecProject & { srsModules?: SpecProject['srsModules'] }
): SpecProject {
  const srs = normalizeSrsProject(project);
  return {
    ...project,
    srsModules: srs.srsModules,
    requirements: srs.requirements,
    sdsNotes: normalizeSdsNotes(project.sdsNotes),
  };
}
