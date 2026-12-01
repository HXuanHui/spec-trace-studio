import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { peekNextReqId, sortSrsModules } from '../data/srsModules';
import { MultiRowInput } from './MultiRowInput';
import {
  DesignClassMapping,
  ReqCategory,
  ReqPriority,
  RequirementItem,
  SrsModule,
  SrsOverview,
} from '../types/spec';

interface SrsEditorPaneProps {
  overview: SrsOverview;
  srsModules: SrsModule[];
  requirements: RequirementItem[];
  designs: DesignClassMapping[];
  selectedReqUid: string;
  fullWidth?: boolean;
  onSelectReq: (uid: string) => void;
  onUpdateOverview: (patch: Partial<SrsOverview>) => void;
  onAddSrsModule: () => string;
  onUpdateSrsModule: (
    uid: string,
    patch: Partial<Pick<SrsModule, 'name' | 'description'>>
  ) => void;
  /** 變更代碼。成功回傳 null；失敗回傳可顯示的原因，且資料不變。 */
  onRenameSrsModule: (uid: string, moduleId: string) => string | null;
  /** 刪除模組。成功回傳 null；轄下仍有需求或是最後一個模組時回傳原因。 */
  onDeleteSrsModule: (uid: string) => string | null;
  onAddRequirement: (moduleUid?: string, initialTitle?: string) => void;
  onMoveRequirement: (uid: string, moduleUid: string) => void;
  onUpdateRequirement: (uid: string, patch: Partial<RequirementItem>) => void;
  onDeleteRequirement: (uid: string) => void;
}

/**
 * 需求模組代碼輸入。打字過程不改編號，離開欄位才提交。
 * @param moduleId 目前已儲存的代碼。
 * @param onCommit 提交新代碼；回傳錯誤文字時還原輸入。
 */
const ModuleCodeField: React.FC<{
  moduleId: string;
  onCommit: (moduleId: string) => string | null;
}> = ({ moduleId, onCommit }) => {
  const [draft, setDraft] = useState(moduleId);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(moduleId);
  }, [moduleId]);

  return (
    <div>
      <label className="block text-xs font-medium text-[var(--sol-ink-body)] mb-1">
        模組代碼
      </label>
      <input
        type="text"
        value={draft}
        aria-label="需求模組代碼"
        onChange={(e) => {
          setDraft(e.target.value.toUpperCase());
          setError(null);
        }}
        onBlur={() => {
          const message = onCommit(draft);
          if (message) {
            setError(message);
            setDraft(moduleId);
            return;
          }
          setError(null);
        }}
        className="w-full px-2.5 py-1.5 font-mono text-xs bg-[var(--sol-canvas)] text-[var(--sol-ink)] border border-[var(--sol-border)] rounded-md focus:outline-none focus:border-[var(--sol-blue)] focus:ring-1 focus:ring-[var(--sol-blue)]"
      />
      <p className="mt-1 text-[11px] text-[var(--sol-ink-muted)]">
        {error ?? '離開欄位後，轄下「代碼-號碼」的需求編號會跟著改前綴。'}
      </p>
    </div>
  );
};

const CATEGORIES: Array<'All' | ReqCategory> = [
  'All',
  'Functional',
  'Non-Functional',
  'Interface',
  'Data',
];

const CATEGORY_LABELS: Record<'All' | ReqCategory, string> = {
  All: '全部',
  Functional: '功能 Functional',
  'Non-Functional': '非功能 NFR',
  Interface: '介面 Interface',
  Data: '資料 Data',
};

const PRIORITIES: ReqPriority[] = ['Must', 'Should', 'Could'];

export const SrsEditorPane: React.FC<SrsEditorPaneProps> = ({
  overview,
  srsModules,
  requirements,
  designs,
  selectedReqUid,
  fullWidth = false,
  onSelectReq,
  onUpdateOverview,
  onAddSrsModule,
  onUpdateSrsModule,
  onRenameSrsModule,
  onDeleteSrsModule,
  onAddRequirement,
  onMoveRequirement,
  onUpdateRequirement,
  onDeleteRequirement,
}) => {
  const [showOverview, setShowOverview] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<'All' | ReqCategory>('All');
  const [moduleFilter, setModuleFilter] = useState<string>('all');
  const [quickTitle, setQuickTitle] = useState('');
  const [quickModuleOverride, setQuickModuleOverride] = useState<string | null>(null);
  const [moduleActionError, setModuleActionError] = useState<string | null>(null);

  const sortedModules = sortSrsModules(srsModules);
  const moduleByUid = new Map(sortedModules.map((item) => [item.uid, item]));

  useEffect(() => {
    if (moduleFilter !== 'all' && !srsModules.some((item) => item.uid === moduleFilter)) {
      setModuleFilter('all');
    }
  }, [moduleFilter, srsModules]);

  const visibleReqs = requirements.filter((req) => {
    if (categoryFilter !== 'All' && req.category !== categoryFilter) return false;
    if (moduleFilter !== 'all' && req.moduleUid !== moduleFilter) return false;
    return true;
  });

  const selectedModuleUid = requirements.find((req) => req.uid === selectedReqUid)?.moduleUid;
  const addTargetUid =
    moduleFilter !== 'all'
      ? moduleFilter
      : quickModuleOverride || selectedModuleUid || sortedModules[0]?.uid || '';
  const addTarget = moduleByUid.get(addTargetUid);

  const groups = (moduleFilter === 'all'
    ? sortedModules
    : sortedModules.filter((item) => item.uid === moduleFilter)
  )
    .map((module) => ({
      module,
      reqs: visibleReqs.filter((req) => req.moduleUid === module.uid),
    }))
    .filter((group) => categoryFilter === 'All' || group.reqs.length > 0);

  const activeModule = moduleFilter === 'all' ? undefined : moduleByUid.get(moduleFilter);

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickTitle.trim();
    onAddRequirement(addTargetUid || undefined, trimmed || undefined);
    setQuickTitle('');
  };

  const handleDeleteModule = (uid: string) => {
    const message = onDeleteSrsModule(uid);
    setModuleActionError(message);
    if (!message) setModuleFilter('all');
  };

  return (
    <section
      aria-label="左側：需求規格書 (SRS)"
      className={`flex flex-col h-full bg-[var(--sol-canvas)] min-h-0 ${
        fullWidth
          ? 'max-w-5xl w-full mx-auto border-x border-[var(--sol-border)]'
          : 'border-b lg:border-b-0 lg:border-r border-[var(--sol-border)]'
      }`}
    >
      {/* Pane Header */}
      <div className="px-5 py-3.5 border-b border-[var(--sol-border)] flex items-center justify-between gap-3 shrink-0 bg-[var(--sol-canvas)]">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-[var(--sol-ink)] truncate">
            01. 需求規格書 (SRS)
          </h2>
          <p className="text-xs text-[var(--sol-ink-muted)] truncate mt-0.5">
            依需求模組編號（代碼-流水號）。與右側設計模組分開
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowOverview((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
              showOverview
                ? 'bg-[var(--sol-btn-dark-bg)] text-[var(--sol-btn-dark-text)] border-transparent'
                : 'bg-[var(--sol-canvas)] text-[var(--sol-ink-body)] border-[var(--sol-border)] hover:bg-[var(--sol-surface)]'
            }`}
          >
            {showOverview ? (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>文件概覽 (Sec 1–2)</span>
          </button>
          <button
            type="button"
            onClick={() => onAddRequirement(addTargetUid || undefined)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#fdf6e3] bg-[var(--sol-blue)] rounded-md hover:bg-[var(--sol-blue-hover)] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>新增需求</span>
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {/* Collapsible ISO 29148 Sec 1-2 Overview Form */}
        {showOverview && (
          <div className="p-5 bg-[var(--sol-surface-alt)] border-b border-[var(--sol-border)] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[var(--sol-ink)]">
                ISO/IEC/IEEE 29148 — 第 1–2 章：引言與整體描述
              </h3>
              <button
                type="button"
                onClick={() => setShowOverview(false)}
                className="text-xs text-[var(--sol-ink-muted)] hover:text-[var(--sol-ink)] cursor-pointer"
              >
                收合
              </button>
            </div>

            <div className="flex flex-col space-y-4">
              <div>
                <label className="block text-xs font-medium text-[var(--sol-ink-body)] mb-1">
                  1.1 目的 (Purpose)
                </label>
                <textarea
                  rows={2}
                  value={overview.purpose}
                  onChange={(e) => onUpdateOverview({ purpose: e.target.value })}
                  placeholder="說明本 SRS 文件之撰寫目的與適用產品..."
                  className="w-full px-3 py-2 text-xs bg-[var(--sol-canvas)] text-[var(--sol-ink)] placeholder:text-[var(--sol-ink-muted)] border border-[var(--sol-border)] rounded-md focus:outline-none focus:border-[var(--sol-blue)] focus:ring-1 focus:ring-[var(--sol-blue)]"
                />
              </div>
              <div>
                <MultiRowInput
                  label="1.2 系統範圍 (Scope)"
                  hint="Enter 新增一列"
                  value={overview.scope}
                  onChange={(val) => onUpdateOverview({ scope: val })}
                  placeholder="界定系統包含與不包含之功能邊界..."
                  prefixMode="bullet"
                />
              </div>
              <div>
                <MultiRowInput
                  label="1.3 目標讀者 (Intended Audience)"
                  hint="Enter 新增一列"
                  value={overview.intendedAudience}
                  onChange={(val) => onUpdateOverview({ intendedAudience: val })}
                  placeholder="例：後端開發工程師、系統架構師、QA 測試人員"
                  prefixMode="bullet"
                />
              </div>
              <div>
                <MultiRowInput
                  label="1.4 專有名詞與縮寫 (Definitions & Acronyms)"
                  hint="Enter 新增一列"
                  value={overview.definitionsAndAcronyms}
                  onChange={(val) => onUpdateOverview({ definitionsAndAcronyms: val })}
                  placeholder="例：SRS: Software Requirements Specification"
                  prefixMode="bullet"
                  mono
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--sol-ink-body)] mb-1">
                  2.1 產品定位與邊界 (Product Perspective)
                </label>
                <textarea
                  rows={2}
                  value={overview.productPerspective}
                  onChange={(e) => onUpdateOverview({ productPerspective: e.target.value })}
                  placeholder="說明本系統為獨立系統或大系統中之子模組..."
                  className="w-full px-3 py-2 text-xs bg-[var(--sol-canvas)] text-[var(--sol-ink)] placeholder:text-[var(--sol-ink-muted)] border border-[var(--sol-border)] rounded-md focus:outline-none focus:border-[var(--sol-blue)] focus:ring-1 focus:ring-[var(--sol-blue)]"
                />
              </div>
              <div>
                <MultiRowInput
                  label="2.2 使用者分類與特性 (User Classes)"
                  hint="Enter 新增一列"
                  value={overview.userClasses}
                  onChange={(val) => onUpdateOverview({ userClasses: val })}
                  placeholder="列出各角色權限、使用頻率與技術背景..."
                  prefixMode="number"
                />
              </div>
              <div>
                <MultiRowInput
                  label="2.3 運行環境 (Operating Environment)"
                  hint="Enter 新增一列"
                  value={overview.operatingEnvironment}
                  onChange={(val) => onUpdateOverview({ operatingEnvironment: val })}
                  placeholder="例：Node.js 22 LTS / PostgreSQL 16 / Docker"
                  prefixMode="bullet"
                />
              </div>
              <div>
                <MultiRowInput
                  label="2.4 設計限制與外部介面 (Constraints & Interfaces)"
                  hint="Enter 新增一列"
                  value={overview.constraintsAndInterfaces}
                  onChange={(val) => onUpdateOverview({ constraintsAndInterfaces: val })}
                  placeholder="法規遵循、通訊協定、硬體或 API 限制..."
                  prefixMode="bullet"
                />
              </div>
              <div>
                <MultiRowInput
                  label="2.5 假設與相依性 (Assumptions & Dependencies)"
                  hint="Enter 新增一列"
                  value={overview.assumptionsAndDependencies}
                  onChange={(val) => onUpdateOverview({ assumptionsAndDependencies: val })}
                  placeholder="依賴之第三方服務或前置假設條件..."
                  prefixMode="bullet"
                />
              </div>
            </div>
          </div>
        )}

        {/* 需求模組：規格分群，不是 SDS 的設計模組 */}
        <div className="px-5 py-3 border-b border-[var(--sol-border)] space-y-2.5 bg-[var(--sol-canvas)] sticky top-0 z-10">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[var(--sol-ink-body)]">需求模組</p>
            <button
              type="button"
              onClick={() => {
                const uid = onAddSrsModule();
                setModuleActionError(null);
                if (uid) setModuleFilter(uid);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-[var(--sol-ink-body)] hover:text-[var(--sol-ink)] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>新增模組</span>
            </button>
          </div>
          <div className="flex items-center gap-1 overflow-x-auto">
            <button
              type="button"
              onClick={() => {
                setModuleFilter('all');
                setModuleActionError(null);
              }}
              className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                moduleFilter === 'all'
                  ? 'bg-[var(--sol-btn-dark-bg)] text-[var(--sol-btn-dark-text)]'
                  : 'bg-[var(--sol-surface)] text-[var(--sol-ink-muted)] hover:text-[var(--sol-ink)]'
              }`}
            >
              全部
            </button>
            {sortedModules.map((module) => {
              const count = requirements.filter((req) => req.moduleUid === module.uid).length;
              const selected = moduleFilter === module.uid;
              return (
                <button
                  key={module.uid}
                  type="button"
                  onClick={() => {
                    setModuleFilter(module.uid);
                    setModuleActionError(null);
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                    selected
                      ? 'bg-[var(--sol-btn-dark-bg)] text-[var(--sol-btn-dark-text)]'
                      : 'bg-[var(--sol-surface)] text-[var(--sol-ink-muted)] hover:text-[var(--sol-ink)]'
                  }`}
                >
                  <span className="font-mono">{module.moduleId}</span>
                  <span className="ml-1">{module.name.trim() || '未命名'}</span>
                  <span className="ml-1 font-mono tabular-nums opacity-80">{count}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 overflow-x-auto">
            <div className="flex items-center gap-1 p-0.5 bg-[var(--sol-surface)] rounded-md shrink-0">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                    categoryFilter === cat
                      ? 'bg-[var(--sol-canvas)] text-[var(--sol-ink)] shadow-xs'
                      : 'text-[var(--sol-ink-muted)] hover:text-[var(--sol-ink)]'
                  }`}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>
            <span className="text-xs text-[var(--sol-ink-muted)] font-mono tabular-nums whitespace-nowrap shrink-0">
              {visibleReqs.length} 項需求
            </span>
          </div>

          <form onSubmit={handleQuickAddSubmit} className="flex items-center gap-2">
            <select
              aria-label="新需求所屬的需求模組"
              value={addTargetUid}
              onChange={(e) => {
                setQuickModuleOverride(e.target.value);
                if (moduleFilter !== 'all') setModuleFilter(e.target.value);
              }}
              className="max-w-[9.5rem] px-2 py-1.5 font-mono text-xs bg-[var(--sol-surface-alt)] text-[var(--sol-ink)] border border-[var(--sol-border)] rounded-md focus:outline-none focus:border-[var(--sol-blue)]"
            >
              {sortedModules.map((module) => (
                <option key={module.uid} value={module.uid}>
                  {module.moduleId}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder={
                addTarget
                  ? `在 ${addTarget.moduleId} 新增需求，Enter 建立 ${peekNextReqId(addTarget)}`
                  : '快速新增需求標題，按下 Enter 立即建立...'
              }
              className="flex-1 px-3 py-1.5 text-xs bg-[var(--sol-surface-alt)] text-[var(--sol-ink)] placeholder:text-[var(--sol-ink-muted)] border border-[var(--sol-border)] rounded-md focus:bg-[var(--sol-canvas)] focus:outline-none focus:border-[var(--sol-blue)] focus:ring-1 focus:ring-[var(--sol-blue)]"
            />
            <button
              type="submit"
              className="px-3 py-1.5 text-xs font-medium text-[var(--sol-ink-body)] bg-[var(--sol-surface)] hover:opacity-85 rounded-md transition-opacity whitespace-nowrap cursor-pointer"
            >
              快速加入
            </button>
          </form>
        </div>

        {activeModule && (
          <div className="px-5 py-3 border-b border-[var(--sol-border)] bg-[var(--sol-surface-alt)] grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-3">
              <ModuleCodeField
                moduleId={activeModule.moduleId}
                onCommit={(code) => onRenameSrsModule(activeModule.uid, code)}
              />
            </div>
            <div className="sm:col-span-4">
              <label className="block text-xs font-medium text-[var(--sol-ink-body)] mb-1">
                模組名稱
              </label>
              <input
                type="text"
                value={activeModule.name}
                aria-label="需求模組名稱"
                onChange={(e) => onUpdateSrsModule(activeModule.uid, { name: e.target.value })}
                placeholder="例如：表單填寫"
                className="w-full px-2.5 py-1.5 text-xs bg-[var(--sol-canvas)] text-[var(--sol-ink)] border border-[var(--sol-border)] rounded-md focus:outline-none focus:border-[var(--sol-blue)] focus:ring-1 focus:ring-[var(--sol-blue)]"
              />
            </div>
            <div className="sm:col-span-5">
              <label className="block text-xs font-medium text-[var(--sol-ink-body)] mb-1">
                涵蓋範圍
              </label>
              <input
                type="text"
                value={activeModule.description}
                aria-label="需求模組涵蓋範圍"
                onChange={(e) =>
                  onUpdateSrsModule(activeModule.uid, { description: e.target.value })
                }
                placeholder="這個模組的需求在講哪一段業務"
                className="w-full px-2.5 py-1.5 text-xs bg-[var(--sol-canvas)] text-[var(--sol-ink)] border border-[var(--sol-border)] rounded-md focus:outline-none focus:border-[var(--sol-blue)] focus:ring-1 focus:ring-[var(--sol-blue)]"
              />
            </div>
            <div className="sm:col-span-12 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-[var(--sol-ink-muted)]">
                下一筆編號 {peekNextReqId(activeModule)}。刪除需求後號碼不回收。
              </p>
              <button
                type="button"
                onClick={() => handleDeleteModule(activeModule.uid)}
                className="inline-flex items-center gap-1 px-2 py-1 text-xs text-[var(--sol-red-text)] hover:bg-[var(--sol-red-soft)] rounded-md cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>刪除模組</span>
              </button>
            </div>
            {moduleActionError && (
              <p className="sm:col-span-12 text-[11px] text-[var(--sol-red-text)]">
                {moduleActionError}
              </p>
            )}
          </div>
        )}

        {/* Requirements List */}
        {visibleReqs.length === 0 && groups.every((group) => group.reqs.length === 0) ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-[var(--sol-ink)]">尚無符合條件的需求項目</p>
            <p className="text-xs text-[var(--sol-ink-muted)] mt-1">
              請上方輸入標題按 Enter 快速新增，或切換分類檢視。
            </p>
            <button
              type="button"
              onClick={() => {
                setCategoryFilter('All');
                onAddRequirement(addTargetUid || undefined);
              }}
              className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#fdf6e3] bg-[var(--sol-blue)] rounded-md hover:bg-[var(--sol-blue-hover)] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>新增第一筆需求</span>
            </button>
          </div>
        ) : (
          <div>
            {groups.map((group) => (
              <section key={group.module.uid} aria-label={`需求模組 ${group.module.moduleId}`}>
                <div className="px-5 py-2 bg-[var(--sol-surface)] border-y border-[var(--sol-border-subtle)] flex items-baseline justify-between gap-3">
                  <p className="text-xs font-semibold text-[var(--sol-ink)] shrink-0">
                    <span className="font-mono">{group.module.moduleId}</span>
                    <span className="ml-2">{group.module.name.trim() || '未命名模組'}</span>
                  </p>
                  <p className="text-[11px] text-[var(--sol-ink-muted)] truncate">
                    {group.module.description.trim() || '尚未填寫這個需求模組的範圍'}
                  </p>
                </div>
                {group.reqs.length === 0 ? (
                  <p className="px-5 py-3 text-xs text-[var(--sol-ink-muted)]">此模組尚無需求。</p>
                ) : (
                  <div className="divide-y divide-[var(--sol-border-subtle)]">
            {group.reqs.map((req) => {
              const isSelected = req.uid === selectedReqUid;
              const linkedCount = designs.filter(
                (d) => d.linkedReqUid === req.uid && d.className.trim() !== ''
              ).length;

              return (
                <div
                  key={req.uid}
                  className={`transition-colors ${
                    isSelected
                      ? 'bg-[var(--sol-blue-soft)]'
                      : 'bg-[var(--sol-canvas)] hover:bg-[var(--sol-surface-alt)]'
                  }`}
                >
                  {/* Row Summary Header (Always Visible) */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelectReq(req.uid)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectReq(req.uid);
                      }
                    }}
                    className="px-5 py-3 flex items-center justify-between gap-3 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--sol-blue)]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`font-mono text-xs font-semibold shrink-0 ${
                          isSelected ? 'text-[var(--sol-blue-text)]' : 'text-[var(--sol-ink-body)]'
                        }`}
                      >
                        {req.reqId || 'REQ-???'}
                      </span>
                      <span className="text-sm font-medium text-[var(--sol-ink)] truncate">
                        {req.title.trim() || '（未命名需求，請輸入標題）'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-[var(--sol-ink-muted)] shrink-0 whitespace-nowrap">
                      <span>{req.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{req.priority}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-mono tabular-nums ${
                          linkedCount > 0
                            ? 'text-[var(--sol-green-text)] font-medium'
                            : 'text-[var(--sol-amber-text)]'
                        }`}
                      >
                        {linkedCount > 0 ? `${linkedCount} 類別` : '待對應'}
                      </span>
                    </div>
                  </div>

                  {/* Expanded Inline Form when Selected */}
                  {isSelected && (
                    <div className="px-5 pb-5 pt-2 space-y-3 border-t border-[var(--sol-border-subtle)]">
                      <div className="grid grid-cols-12 gap-3">
                        <div className="col-span-6 sm:col-span-2">
                          <label className="block text-xs font-medium text-[var(--sol-ink-body)] mb-1">
                            需求編號
                          </label>
                          <p className="px-2.5 py-1.5 font-mono text-xs text-[var(--sol-ink)] bg-[var(--sol-surface)] border border-[var(--sol-border)] rounded-md">
                            {req.reqId || '—'}
                          </p>
                        </div>
                        <div className="col-span-6 sm:col-span-3">
                          <label className="block text-xs font-medium text-[var(--sol-ink-body)] mb-1">
                            需求模組
                          </label>
                          <select
                            aria-label="所屬需求模組"
                            value={req.moduleUid}
                            onChange={(e) => onMoveRequirement(req.uid, e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs bg-[var(--sol-canvas)] text-[var(--sol-ink)] border border-[var(--sol-border)] rounded-md focus:outline-none focus:border-[var(--sol-blue)] focus:ring-1 focus:ring-[var(--sol-blue)]"
                          >
                            {sortedModules.map((module) => (
                              <option key={module.uid} value={module.uid}>
                                {module.moduleId}
                                {module.name.trim() ? ` ${module.name.trim()}` : ''}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="col-span-4 sm:col-span-3">
                          <label className="block text-xs font-medium text-[var(--sol-ink-body)] mb-1">
                            需求分類
                          </label>
                          <select
                            value={req.category}
                            onChange={(e) =>
                              onUpdateRequirement(req.uid, {
                                category: e.target.value as ReqCategory,
                              })
                            }
                            className="w-full px-2.5 py-1.5 text-xs bg-[var(--sol-canvas)] text-[var(--sol-ink)] border border-[var(--sol-border)] rounded-md focus:outline-none focus:border-[var(--sol-blue)] focus:ring-1 focus:ring-[var(--sol-blue)]"
                          >
                            <option value="Functional">Functional (功能)</option>
                            <option value="Non-Functional">Non-Functional (非功能)</option>
                            <option value="Interface">Interface (介面)</option>
                            <option value="Data">Data (資料)</option>
                          </select>
                        </div>
                        <div className="col-span-4 sm:col-span-2">
                          <label className="block text-xs font-medium text-[var(--sol-ink-body)] mb-1">
                            優先級 (MoSCoW)
                          </label>
                          <select
                            value={req.priority}
                            onChange={(e) =>
                              onUpdateRequirement(req.uid, {
                                priority: e.target.value as ReqPriority,
                              })
                            }
                            className="w-full px-2.5 py-1.5 text-xs bg-[var(--sol-canvas)] text-[var(--sol-ink)] border border-[var(--sol-border)] rounded-md focus:outline-none focus:border-[var(--sol-blue)] focus:ring-1 focus:ring-[var(--sol-blue)]"
                          >
                            {PRIORITIES.map((p) => (
                              <option key={p} value={p}>
                                {p}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="col-span-4 sm:col-span-2 flex items-end justify-end">
                          <button
                            type="button"
                            onClick={() => onDeleteRequirement(req.uid)}
                            title="刪除此需求"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-[var(--sol-red-text)] hover:bg-[var(--sol-red-soft)] rounded-md transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>刪除</span>
                          </button>
                        </div>
                      </div>

                      {req.retiredReqIds.trim() && (
                        <p className="text-[11px] text-[var(--sol-ink-muted)]">
                          已退役編號：{req.retiredReqIds.split(/\r?\n/).filter(Boolean).join('、')}
                          。改掛需求模組時會核發新編號，舊號不回收。
                        </p>
                      )}

                      <div>
                        <label className="block text-xs font-medium text-[var(--sol-ink-body)] mb-1">
                          需求標題
                        </label>
                        <input
                          type="text"
                          value={req.title}
                          onChange={(e) =>
                            onUpdateRequirement(req.uid, { title: e.target.value })
                          }
                          placeholder="簡潔明確的功能或效能需求標題..."
                          className="w-full px-3 py-1.5 text-xs bg-[var(--sol-canvas)] text-[var(--sol-ink)] border border-[var(--sol-border)] rounded-md focus:outline-none focus:border-[var(--sol-blue)] focus:ring-1 focus:ring-[var(--sol-blue)]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[var(--sol-ink-body)] mb-1">
                          需求詳細描述（建議格式：系統應於 [條件] 下執行 [行為]）
                        </label>
                        <textarea
                          rows={2}
                          value={req.description}
                          onChange={(e) =>
                            onUpdateRequirement(req.uid, { description: e.target.value })
                          }
                          placeholder="系統應..."
                          className="w-full px-3 py-1.5 text-xs bg-[var(--sol-canvas)] text-[var(--sol-ink)] border border-[var(--sol-border)] rounded-md focus:outline-none focus:border-[var(--sol-blue)] focus:ring-1 focus:ring-[var(--sol-blue)]"
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="md:col-span-2">
                          <MultiRowInput
                            label="驗收條件 (Acceptance Criteria / 可測試條件)"
                            hint="Enter 新增條件"
                            value={req.acceptanceCriteria}
                            onChange={(val) =>
                              onUpdateRequirement(req.uid, {
                                acceptanceCriteria: val,
                              })
                            }
                            placeholder="Given ... When ... Then ...（按 Enter 新增下一條條件）"
                            prefixMode="number"
                          />
                        </div>
                        <div>
                          <MultiRowInput
                            label="測試案例 ID (供 RTM 追蹤)"
                            hint="Enter 新增"
                            value={req.testCaseIds}
                            onChange={(val) =>
                              onUpdateRequirement(req.uid, { testCaseIds: val })
                            }
                            placeholder="TC-AUTH-01"
                            prefixMode="none"
                            mono
                            splitOnComma
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
                  </div>
                )}
              </section>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
