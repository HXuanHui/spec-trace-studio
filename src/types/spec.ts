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

export interface SdsGlobalNotes {
  architectureSummary: string;
  dataModelSql: string;
  errorHandlingStrategy: string;
}

export interface SpecProject {
  overview: SrsOverview;
  requirements: RequirementItem[];
  designs: DesignClassMapping[];
  sdsNotes: SdsGlobalNotes;
}
