import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { MultiRowInput } from './MultiRowInput';
import {
  DesignClassMapping,
  ReqCategory,
  ReqPriority,
  RequirementItem,
  SrsOverview,
} from '../types/spec';

interface SrsEditorPaneProps {
  overview: SrsOverview;
  requirements: RequirementItem[];
  designs: DesignClassMapping[];
  selectedReqUid: string;
  fullWidth?: boolean;
  onSelectReq: (uid: string) => void;
  onUpdateOverview: (patch: Partial<SrsOverview>) => void;
  onAddRequirement: (initialTitle?: string) => void;
  onUpdateRequirement: (uid: string, patch: Partial<RequirementItem>) => void;
  onDeleteRequirement: (uid: string) => void;
}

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
  requirements,
  designs,
  selectedReqUid,
  fullWidth = false,
  onSelectReq,
  onUpdateOverview,
  onAddRequirement,
  onUpdateRequirement,
  onDeleteRequirement,
}) => {
  const [showOverview, setShowOverview] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<'All' | ReqCategory>('All');
  const [quickTitle, setQuickTitle] = useState('');

  const filteredReqs =
    categoryFilter === 'All'
      ? requirements
      : requirements.filter((r) => r.category === categoryFilter);

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickTitle.trim();
    onAddRequirement(trimmed || undefined);
    setQuickTitle('');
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
            ISO/IEC/IEEE 29148 標準範本 · 點選需求以在右側對應設計模組與類別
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
            onClick={() => onAddRequirement()}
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

        {/* Filter & Quick-Add Bar */}
        <div className="px-5 py-3 border-b border-[var(--sol-border)] space-y-2.5 bg-[var(--sol-canvas)] sticky top-0 z-10">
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
              {filteredReqs.length} 項需求
            </span>
          </div>

          <form onSubmit={handleQuickAddSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder="快速新增需求標題，按下 Enter 立即建立..."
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

        {/* Requirements List */}
        {filteredReqs.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-[var(--sol-ink)]">尚無符合條件的需求項目</p>
            <p className="text-xs text-[var(--sol-ink-muted)] mt-1">
              請上方輸入標題按 Enter 快速新增，或切換分類檢視。
            </p>
            <button
              type="button"
              onClick={() => {
                setCategoryFilter('All');
                onAddRequirement();
              }}
              className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#fdf6e3] bg-[var(--sol-blue)] rounded-md hover:bg-[var(--sol-blue-hover)] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>新增第一筆需求</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[var(--sol-border-subtle)]">
            {filteredReqs.map((req) => {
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
                        <div className="col-span-4 sm:col-span-3">
                          <label className="block text-xs font-medium text-[var(--sol-ink-body)] mb-1">
                            需求編號 (Req ID)
                          </label>
                          <input
                            type="text"
                            value={req.reqId}
                            onChange={(e) =>
                              onUpdateRequirement(req.uid, { reqId: e.target.value })
                            }
                            placeholder="REQ-001"
                            className="w-full px-2.5 py-1.5 font-mono text-xs bg-[var(--sol-canvas)] text-[var(--sol-ink)] border border-[var(--sol-border)] rounded-md focus:outline-none focus:border-[var(--sol-blue)] focus:ring-1 focus:ring-[var(--sol-blue)]"
                          />
                        </div>
                        <div className="col-span-4 sm:col-span-4">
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
                        <div className="col-span-4 sm:col-span-3">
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
                        <div className="col-span-12 sm:col-span-2 flex items-end justify-end">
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
      </div>
    </section>
  );
};
