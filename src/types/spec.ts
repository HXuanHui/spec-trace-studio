export type DocStatus = 'Draft' | 'In Review' | 'Approved';

export type ReqCategory = 'Functional' | 'Non-Functional' | 'Interface' | 'Data';

export type ReqPriority = 'Must' | 'Should' | 'Could';

export type DesignLayer =
  | 'Controller'
  | 'Service'
  | 'Repository'
  | 'Entity'
  | 'Middleware'
  | 'UI Component';

export type ImplStatus = 'Planned' | 'In Progress' | 'Implemented' | 'Verified';

export interface SrsOverview {
  projectName: string;
  version: string;
  author: string;
  updatedAt: string;
  status: DocStatus;
  purpose: string;
  scope: string;
  intendedAudience: string;
  definitionsAndAcronyms: string;
  productPerspective: string;
  userClasses: string;
  operatingEnvironment: string;
  constraintsAndInterfaces: string;
  assumptionsAndDependencies: string;
}

/**
 * 需求規格的功能分群。
 * 與 SDS 的設計模組不同：這裡描述需求怎麼歸類，設計模組描述技術架構怎麼切。
 */
export interface SrsModule {
  uid: string;
  /** 穩定代碼，寫進轄下需求編號。2–8 碼大寫英數，且以字母開頭。 */
  moduleId: string;
  /** 給人讀的名稱，可隨時修改，不影響已核發的編號。 */
  name: string;
  /** 這個需求模組涵蓋的業務能力。 */
  description: string;
  /** 顯示順序，數字小者在前。 */
  order: number;
  /**
   * 下一個可核發的流水號。
   * 刪除需求或把需求改掛到別的模組時不回減，避免編號被回收。
   */
  nextSeq: number;
}

export interface RequirementItem {
  uid: string;
  /** 所屬需求模組。一條需求只掛一個模組，讀入舊檔時會補上。 */
  moduleUid: string;
  /** 對外編號，格式為「需求模組代碼-三位流水號」，例如 FORM-001。 */
  reqId: string;
  /**
   * 改掛模組後留下的舊編號，一列一個。
   * 只作對照，不再核發給新需求。
   */
  retiredReqIds: string;
  category: ReqCategory;
  priority: ReqPriority;
  title: string;
  description: string;
  acceptanceCriteria: string;
  testCaseIds: string;
}

export interface DesignClassMapping {
  uid: string;
  linkedReqUid: string;
  /** 設計模組名稱。這是技術架構分組，與 SRS 需求模組的代碼無關。 */
  moduleName: string;
  className: string;
  layer: DesignLayer;
  responsibility: string;
  attributes: string;
  methods: string;
  dependencies: string;
  status: ImplStatus;
  notes: string;
}

/** 一張資料表的綱要：表名、用途，以及以換行分隔的欄位定義。 */
export interface DataModelTable {
  uid: string;
  /** 資料表名稱，例如 orders。 */
  tableName: string;
  /** 這張表在系統中的用途說明。 */
  purpose: string;
  /** 欄位定義，一列一個；Enter 新增下一列。 */
  columns: string;
}

/** SDS 不綁單一需求的全域說明，含架構、資料模型與錯誤處理。 */
export interface SdsGlobalNotes {
  architectureSummary: string;
  /**
   * 舊版自由 SQL 文字。讀取專案時若尚無 dataTables，會拆進資料表區塊後清空，
   * 避免與結構化欄位各寫一份。
   */
  dataModelSql: string;
  dataTables: DataModelTable[];
  errorHandlingStrategy: string;
}

export interface SpecProject {
  overview: SrsOverview;
  /** 需求模組清單。與 designs.moduleName（設計模組）分開存放。 */
  srsModules: SrsModule[];
  requirements: RequirementItem[];
  designs: DesignClassMapping[];
  sdsNotes: SdsGlobalNotes;
}
