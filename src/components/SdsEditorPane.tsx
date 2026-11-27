import React, { useState } from 'react';
import { ArrowUpRight, Copy, Plus, Trash2 } from 'lucide-react';
import { MultiRowInput } from './MultiRowInput';
import {
  DesignClassMapping,
  DesignLayer,
  ImplStatus,
  RequirementItem,
  SdsGlobalNotes,
} from '../types/spec';

interface SdsEditorPaneProps {
  selectedReq: RequirementItem | undefined;
  requirements: RequirementItem[];
  designs: DesignClassMapping[];
  sdsNotes: SdsGlobalNotes;
  isSoloMode?: boolean;
  onSelectReq: (uid: string) => void;
  onAddDesignMapping: (linkedReqUid: string, template?: Partial<DesignClassMapping>) => void;
  onUpdateDesignMapping: (uid: string, patch: Partial<DesignClassMapping>) => void;
  onDeleteDesignMapping: (uid: string) => void;
  onUpdateSdsNotes: (patch: Partial<SdsGlobalNotes>) => void;
}

type RightTabMode = 'mapped' | 'all' | 'architecture';

const LAYERS: DesignLayer[] = [
  'Controller',
  'Service',
  'Repository',
  'Entity',
  'Middleware',
  'UI Component',
];

const STATUSES: ImplStatus[] = ['Planned', 'In Progress', 'Implemented', 'Verified'];

export const SdsEditorPane: React.FC<SdsEditorPaneProps> = ({
  selectedReq,
  requirements,
  designs,
  sdsNotes,
  isSoloMode = false,
  onSelectReq,
  onAddDesignMapping,
  onUpdateDesignMapping,
  onDeleteDesignMapping,
  onUpdateSdsNotes,
}) => {
  const [tabMode, setTabMode] = useState<RightTabMode>('mapped');
  const [cloneSourceUid, setCloneSourceUid] = useState('');

  const existingModules = Array.from(
    new Set(designs.map((d) => d.moduleName.trim()).filter(Boolean))
  );

  const reqByUid = new Map<string, RequirementItem>(requirements.map((r) => [r.uid, r]));

  const currentReqDesigns = selectedReq
    ? designs.filter((d) => d.linkedReqUid === selectedReq.uid)
    : [];

  const handleCloneClass = () => {
    if (!selectedReq || !cloneSourceUid) return;
    const source = designs.find((d) => d.uid === cloneSourceUid);
    if (!source) return;
    onAddDesignMapping(selectedReq.uid, {
      moduleName: source.moduleName,
      className: source.className,
      layer: source.layer,
      responsibility: source.responsibility,
      attributes: source.attributes,
      methods: source.methods,
      dependencies: source.dependencies,
      status: source.status,
      notes: source.notes,
    });
    setCloneSourceUid('');
  };

  const groupedByModule = new Map<string, DesignClassMapping[]>();
  for (const d of designs) {
    const key = d.moduleName.trim() || '未指定模組 (Unassigned)';
    if (!groupedByModule.has(key)) groupedByModule.set(key, []);
    groupedByModule.get(key)!.push(d);
  }

  return (
    <section
      aria-label="右側：設計規格書 (SDS)"
      className={`flex flex-col h-full min-h-0 bg-[var(--sol-surface-alt)] ${
        isSoloMode ? 'max-w-5xl w-full mx-auto border-x border-[var(--sol-border)]' : ''
      }`}
    >
      {/* Pane Header */}
      <div className="px-5 py-3.5 border-b border-[var(--sol-border)] flex items-center justify-between gap-3 shrink-0 bg-[var(--sol-canvas)]">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-[var(--sol-ink)] truncate">
            02. 設計規格書 (SDS · 模組與類別)
          </h2>
          <p className="text-xs text-[var(--sol-ink-muted)] truncate mt-0.5">
            將左側需求對應至模組、類別、方法簽章與資料結構
          </p>
        </div>

        {/* Mode Segmented Control */}
        <div className="flex items-center gap-1 p-0.5 bg-[var(--sol-surface)] rounded-md shrink-0">
          <button
            type="button"
            onClick={() => setTabMode('mapped')}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
              tabMode === 'mapped'
                ? 'bg-[var(--sol-canvas)] text-[var(--sol-ink)] shadow-xs'
                : 'text-[var(--sol-ink-muted)] hover:text-[var(--sol-ink)]'
            }`}
          >
            對應當前需求
          </button>
          <button
            type="button"
            onClick={() => setTabMode('all')}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
              tabMode === 'all'
                ? 'bg-[var(--sol-canvas)] text-[var(--sol-ink)] shadow-xs'
                : 'text-[var(--sol-ink-muted)] hover:text-[var(--sol-ink)]'
            }`}
          >
            全部模組 ({designs.length})
          </button>
          <button
            type="button"
            onClick={() => setTabMode('architecture')}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
              tabMode === 'architecture'
                ? 'bg-[var(--sol-canvas)] text-[var(--sol-ink)] shadow-xs'
                : 'text-[var(--sol-ink-muted)] hover:text-[var(--sol-ink)]'
            }`}
          >
            架構與資料模型
          </button>
        </div>
      </div>

      {/* Datalist for Module Autocomplete */}
      <datalist id="sds-module-suggestions">
        {existingModules.map((mod) => (
          <option key={mod} value={mod} />
        ))}
      </datalist>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto min-h-0 p-5 space-y-4">
        {tabMode === 'mapped' && (
          <>
            {!selectedReq ? (
              <div className="p-10 text-center bg-[var(--sol-canvas)] border border-[var(--sol-border)] rounded-lg">
                <p className="text-sm font-medium text-[var(--sol-ink)]">尚未選取任何需求</p>
                <p className="text-xs text-[var(--sol-ink-muted)] mt-1">
                  請先在左側新增或點選一筆需求規格，即可在此編輯對應的設計模組與 Class。
                </p>
              </div>
            ) : (
              <>
                {/* Linked Requirement Context Banner */}
                <div className="p-4 bg-[var(--sol-canvas)] border border-[var(--sol-border)] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--sol-ink-muted)]">
                      {isSoloMode && requirements.length > 0 ? (
                        <select
                          aria-label="切換對應需求"
                          value={selectedReq.uid}
                          onChange={(e) => onSelectReq(e.target.value)}
                          className="font-mono font-semibold text-[var(--sol-blue-text)] bg-[var(--sol-blue-soft)] border border-[var(--sol-blue)]/30 rounded px-2 py-0.5 text-xs focus:outline-none focus:border-[var(--sol-blue)] cursor-pointer"
                        >
                          {requirements.map((r) => (
                            <option key={r.uid} value={r.uid}>
                              {r.reqId} — {r.title || '未命名需求'}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="font-mono font-semibold text-[var(--sol-blue-text)]">
                          {selectedReq.reqId}
                        </span>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{selectedReq.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{selectedReq.priority}</span>
                    </div>
                    <p className="text-sm font-semibold text-[var(--sol-ink)] mt-1 truncate">
                      {selectedReq.title.trim() || '（尚未命名需求標題）'}
                    </p>
                    {selectedReq.description.trim() && (
                      <p className="text-xs text-[var(--sol-ink-body)] mt-1 line-clamp-2">
                        {selectedReq.description}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onAddDesignMapping(
                        selectedReq.uid,
                        existingModules[0] ? { moduleName: existingModules[0] } : undefined
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--sol-btn-dark-text)] bg-[var(--sol-btn-dark-bg)] rounded-md hover:bg-[var(--sol-btn-dark-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>新增對應類別</span>
                  </button>
                </div>

                {/* Quick Link / Clone Existing Class Bar */}
                {designs.length > 0 && (
                  <div className="flex items-center gap-2">
                    <select
                      value={cloneSourceUid}
                      onChange={(e) => setCloneSourceUid(e.target.value)}
                      className="flex-1 px-3 py-1.5 text-xs bg-[var(--sol-canvas)] text-[var(--sol-ink)] border border-[var(--sol-border)] rounded-md focus:outline-none focus:border-[var(--sol-blue)]"
                    >
                      <option value="">或從既有 Class 複製關聯結構...</option>
                      {designs
                        .filter((d) => d.className.trim() !== '')
                        .map((d) => (
                          <option key={d.uid} value={d.uid}>
                            {d.moduleName || 'Default'} / {d.className} ({d.layer})
                          </option>
                        ))}
                    </select>
                    <button
                      type="button"
                      disabled={!cloneSourceUid}
                      onClick={handleCloneClass}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--sol-ink-body)] bg-[var(--sol-canvas)] border border-[var(--sol-border)] rounded-md hover:bg-[var(--sol-surface)] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>複製關聯</span>
                    </button>
                  </div>
                )}

                {/* Design Class Mappings for Selected Requirement */}
                {currentReqDesigns.length === 0 ? (
                  <div className="p-8 text-center bg-[var(--sol-canvas)] border border-dashed border-[var(--sol-border)] rounded-lg">
                    <p className="text-sm font-medium text-[var(--sol-ink)]">
                      此需求尚未對應任何模組與 Class
                    </p>
                    <p className="text-xs text-[var(--sol-ink-muted)] mt-1">
                      點擊「新增對應類別」，填寫負責實作 {selectedReq.reqId} 的 Module、Class 與方法簽章。
                    </p>
                    <button
                      type="button"
                      onClick={() => onAddDesignMapping(selectedReq.uid)}
                      className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#fdf6e3] bg-[var(--sol-blue)] rounded-md hover:bg-[var(--sol-blue-hover)] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>建立第一個對應類別</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {currentReqDesigns.map((design, idx) => (
                      <div
                        key={design.uid}
                        className="p-4 bg-[var(--sol-canvas)] border border-[var(--sol-border)] rounded-lg space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--sol-border-subtle)]">
                          <span className="text-xs font-mono font-semibold text-[var(--sol-ink-muted)]">
                            #{String(idx + 1).padStart(2, '0')} · {design.moduleName || '未命名模組'} /{' '}
                            <span className="text-[var(--sol-ink)]">
                              {design.className || 'UnnamedClass'}
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={() => onDeleteDesignMapping(design.uid)}
                            className="inline-flex items-center gap-1 text-xs text-[var(--sol-red-text)] hover:opacity-80 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>移除</span>
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-[var(--sol-ink-body)] mb-1">
                              所屬模組 (Module)
                            </label>
                            <input
                              type="text"
                              list="sds-module-suggestions"
                              value={design.moduleName}
                              onChange={(e) =>
                                onUpdateDesignMapping(design.uid, { moduleName: e.target.value })
                              }
                              placeholder="OrderModule"
                              className="w-full px-2.5 py-1.5 font-mono text-xs bg-[var(--sol-canvas)] text-[var(--sol-ink)] border border-[var(--sol-border)] rounded-md focus:outline-none focus:border-[var(--sol-blue)] focus:ring-1 focus:ring-[var(--sol-blue)]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-[var(--sol-ink-body)] mb-1">
                              類別 / 介面 (Class)
                            </label>
                            <input
                              type="text"
                              value={design.className}
                              onChange={(e) =>
                                onUpdateDesignMapping(design.uid, { className: e.target.value })
                              }
                              placeholder="OrderService"
                              className="w-full px-2.5 py-1.5 font-mono text-xs bg-[var(--sol-canvas)] text-[var(--sol-ink)] border border-[var(--sol-border)] rounded-md focus:outline-none focus:border-[var(--sol-blue)] focus:ring-1 focus:ring-[var(--sol-blue)]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-[var(--sol-ink-body)] mb-1">
                              架構層級 (Layer)
                            </label>
                            <select
                              value={design.layer}
                              onChange={(e) =>
                                onUpdateDesignMapping(design.uid, {
                                  layer: e.target.value as DesignLayer,
                                })
                              }
                              className="w-full px-2.5 py-1.5 text-xs bg-[var(--sol-canvas)] text-[var(--sol-ink)] border border-[var(--sol-border)] rounded-md focus:outline-none focus:border-[var(--sol-blue)] focus:ring-1 focus:ring-[var(--sol-blue)]"
                            >
                              {LAYERS.map((l) => (
                                <option key={l} value={l}>
                                  {l}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-[var(--sol-ink-body)] mb-1">
                              實作狀態
                            </label>
                            <select
                              value={design.status}
                              onChange={(e) =>
                                onUpdateDesignMapping(design.uid, {
                                  status: e.target.value as ImplStatus,
                                })
                              }
                              className="w-full px-2.5 py-1.5 text-xs bg-[var(--sol-canvas)] text-[var(--sol-ink)] border border-[var(--sol-border)] rounded-md focus:outline-none focus:border-[var(--sol-blue)] focus:ring-1 focus:ring-[var(--sol-blue)]"
                            >
                              {STATUSES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-[var(--sol-ink-body)] mb-1">
                            類別職責說明 (Responsibility)
                          </label>
                          <input
                            type="text"
                            value={design.responsibility}
                            onChange={(e) =>
                              onUpdateDesignMapping(design.uid, { responsibility: e.target.value })
                            }
                            placeholder="說明此類別為滿足該需求所承擔的核心商業邏輯..."
                            className="w-full px-3 py-1.5 text-xs bg-[var(--sol-canvas)] text-[var(--sol-ink)] border border-[var(--sol-border)] rounded-md focus:outline-none focus:border-[var(--sol-blue)] focus:ring-1 focus:ring-[var(--sol-blue)]"
                          />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <MultiRowInput
                            label="屬性 / 注入欄位 (Attributes)"
                            hint="Enter 新增一列"
                            value={design.attributes}
                            onChange={(val) =>
                              onUpdateDesignMapping(design.uid, { attributes: val })
                            }
                            placeholder="- orderRepo: OrderRepository"
                            prefixMode="none"
                            mono
                          />
                          <MultiRowInput
                            label="方法簽章 (Methods)"
                            hint="Enter 新增一列"
                            value={design.methods}
                            onChange={(val) =>
                              onUpdateDesignMapping(design.uid, { methods: val })
                            }
                            placeholder="+ createOrder(dto: CreateOrderDto): Promise<Order>"
                            prefixMode="none"
                            mono
                          />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <MultiRowInput
                            label="相依類別 / 元件 (Dependencies)"
                            hint="Enter 新增一列"
                            value={design.dependencies}
                            onChange={(val) =>
                              onUpdateDesignMapping(design.uid, { dependencies: val })
                            }
                            placeholder="OrderRepository"
                            prefixMode="none"
                            mono
                            splitOnComma
                          />
                          <MultiRowInput
                            label="例外處理 / 邊界條件備註"
                            hint="Enter 新增條件"
                            value={design.notes}
                            onChange={(val) =>
                              onUpdateDesignMapping(design.uid, { notes: val })
                            }
                            placeholder="例：庫存不足拋出 ConflictException..."
                            prefixMode="bullet"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </>
        )}

        {tabMode === 'all' && (
          <div className="space-y-4">
            {groupedByModule.size === 0 ? (
              <div className="p-10 text-center bg-[var(--sol-canvas)] border border-[var(--sol-border)] rounded-lg">
                <p className="text-sm font-medium text-[var(--sol-ink)]">尚未建立任何設計類別</p>
                <p className="text-xs text-[var(--sol-ink-muted)] mt-1">
                  切換至「對應當前需求」即可為左側的需求建立模組與 Class 對應。
                </p>
              </div>
            ) : (
              Array.from(groupedByModule.entries()).map(([modName, items]) => (
                <div
                  key={modName}
                  className="bg-[var(--sol-canvas)] border border-[var(--sol-border)] rounded-lg overflow-hidden"
                >
                  <div className="px-4 py-2.5 bg-[var(--sol-surface)] border-b border-[var(--sol-border)] flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-[var(--sol-ink)]">
                      Module: {modName}
                    </span>
                    <span className="text-xs text-[var(--sol-ink-muted)] font-mono tabular-nums">
                      {items.length} 個對應項目
                    </span>
                  </div>
                  <div className="divide-y divide-[var(--sol-border-subtle)]">
                    {items.map((d) => {
                      const req = reqByUid.get(d.linkedReqUid);
                      return (
                        <div
                          key={d.uid}
                          className="px-4 py-3 flex items-start justify-between gap-4 hover:bg-[var(--sol-surface-alt)]"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-2 text-xs">
                              <span className="font-mono font-semibold text-[var(--sol-ink)]">
                                {d.className || 'UnnamedClass'}
                              </span>
                              <span className="text-[var(--sol-ink-muted)]">·</span>
                              <span className="text-[var(--sol-ink-body)]">{d.layer}</span>
                              <span className="text-[var(--sol-ink-muted)]">·</span>
                              <span className="text-[var(--sol-ink-body)]">{d.status}</span>
                            </div>
                            {d.responsibility && (
                              <p className="text-xs text-[var(--sol-ink-body)]">{d.responsibility}</p>
                            )}
                            {req && (
                              <p className="text-xs text-[var(--sol-ink-muted)] font-mono">
                                對應需求：{req.reqId} — {req.title}
                              </p>
                            )}
                          </div>
                          {req && (
                            <button
                              type="button"
                              onClick={() => {
                                onSelectReq(req.uid);
                                setTabMode('mapped');
                              }}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--sol-blue-text)] hover:opacity-80 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <span>編輯</span>
                              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tabMode === 'architecture' && (
          <div className="bg-[var(--sol-canvas)] border border-[var(--sol-border)] rounded-lg p-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--sol-ink)] mb-1.5">
                1. 系統架構總覽 (Architectural Overview)
              </label>
              <textarea
                rows={4}
                value={sdsNotes.architectureSummary}
                onChange={(e) => onUpdateSdsNotes({ architectureSummary: e.target.value })}
                placeholder="描述系統分層架構（如 Modular Monolith / Clean Architecture / Microservices）、模組間通訊方式與核心技術選型..."
                className="w-full px-3 py-2 text-xs bg-[var(--sol-surface-alt)] text-[var(--sol-ink)] placeholder:text-[var(--sol-ink-muted)] border border-[var(--sol-border)] rounded-md focus:bg-[var(--sol-canvas)] focus:outline-none focus:border-[var(--sol-blue)] focus:ring-1 focus:ring-[var(--sol-blue)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--sol-ink)] mb-1.5">
                2. 資料模型與資料庫綱要 (Data Models / SQL Schema)
              </label>
              <textarea
                rows={7}
                value={sdsNotes.dataModelSql}
                onChange={(e) => onUpdateSdsNotes({ dataModelSql: e.target.value })}
                placeholder="CREATE TABLE ... 或 TypeScript / Prisma Schema 定義"
                className="w-full px-3 py-2 font-mono text-xs bg-[var(--sol-surface-alt)] text-[var(--sol-ink)] placeholder:text-[var(--sol-ink-muted)] border border-[var(--sol-border)] rounded-md focus:bg-[var(--sol-canvas)] focus:outline-none focus:border-[var(--sol-blue)] focus:ring-1 focus:ring-[var(--sol-blue)]"
              />
            </div>

            <div>
              <MultiRowInput
                label="3. 全域錯誤處理與日誌策略 (Error Handling & Logging)"
                hint="Enter 新增一列"
                value={sdsNotes.errorHandlingStrategy}
                onChange={(val) => onUpdateSdsNotes({ errorHandlingStrategy: val })}
                placeholder="定義統一 Exception 層級、Correlation ID 追蹤與重試機制..."
                prefixMode="bullet"
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
