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

export interface RequirementItem {
  uid: string;
  reqId: string;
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
  requirements: RequirementItem[];
  designs: DesignClassMapping[];
  sdsNotes: SdsGlobalNotes;
}
