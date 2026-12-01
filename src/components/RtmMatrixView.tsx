import React, { useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { srsModuleLabel } from '../data/srsModules';
import { DesignClassMapping, RequirementItem, SrsModule } from '../types/spec';

interface RtmMatrixViewProps {
  srsModules: SrsModule[];
  requirements: RequirementItem[];
  designs: DesignClassMapping[];
  onJumpToRequirement: (reqUid: string) => void;
}

type RtmFilter = 'all' | 'covered' | 'unmapped' | 'untested';

export const RtmMatrixView: React.FC<RtmMatrixViewProps> = ({
  srsModules,
  requirements,
  designs,
  onJumpToRequirement,
}) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<RtmFilter>('all');

  const rows = requirements.map((req) => {
    const linked = designs.filter(
      (d) => d.linkedReqUid === req.uid && d.className.trim() !== ''
    );
    const hasDesign = linked.length > 0;
    const hasTests = req.testCaseIds.trim() !== '';
    return {
      req,
      linked,
      hasDesign,
      hasTests,
      isComplete: hasDesign && hasTests,
    };
  });

  const totalCount = rows.length;
  const designCoveredCount = rows.filter((r) => r.hasDesign).length;
  const testCoveredCount = rows.filter((r) => r.hasTests).length;
  const unmappedCount = totalCount - designCoveredCount;

  const filteredRows = rows.filter((row) => {
    if (filter === 'covered' && !row.isComplete) return false;
    if (filter === 'unmapped' && row.hasDesign) return false;
    if (filter === 'untested' && row.hasTests) return false;

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const inReq =
        row.req.reqId.toLowerCase().includes(q) ||
        row.req.title.toLowerCase().includes(q) ||
        row.req.testCaseIds.toLowerCase().includes(q) ||
        srsModuleLabel(srsModules, row.req.moduleUid).toLowerCase().includes(q);
      const inDesign = row.linked.some(
        (d) =>
          d.moduleName.toLowerCase().includes(q) ||
          d.className.toLowerCase().includes(q)
      );
      return inReq || inDesign;
    }
    return true;
  });

  return (
    <div className="flex-1 overflow-y-auto bg-[var(--sol-surface-alt)] p-6">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Summary Metrics Strip */}
        <div className="bg-[var(--sol-canvas)] border border-[var(--sol-border)] rounded-lg grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[var(--sol-border)]">
          <div className="p-4">
            <p className="text-xs text-[var(--sol-ink-muted)]">總需求數量</p>
            <p className="text-2xl font-semibold text-[var(--sol-ink)] font-mono tabular-nums mt-1">
              {totalCount}
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-[var(--sol-ink-muted)]">已對應設計模組 / 類別</p>
            <p className="text-2xl font-semibold text-[var(--sol-ink)] font-mono tabular-nums mt-1">
              {designCoveredCount}{' '}
              <span className="text-sm font-normal text-[var(--sol-ink-muted)]">
                / {totalCount}
              </span>
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-[var(--sol-ink-muted)]">已標註測試案例</p>
            <p className="text-2xl font-semibold text-[var(--sol-ink)] font-mono tabular-nums mt-1">
              {testCoveredCount}{' '}
              <span className="text-sm font-normal text-[var(--sol-ink-muted)]">
                / {totalCount}
              </span>
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-[var(--sol-ink-muted)]">待對應設計項目</p>
            <p
              className={`text-2xl font-semibold font-mono tabular-nums mt-1 ${
                unmappedCount > 0
                  ? 'text-[var(--sol-amber-text)]'
                  : 'text-[var(--sol-green-text)]'
              }`}
            >
              {unmappedCount}
            </p>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-[var(--sol-surface)] rounded-lg w-fit">
            {(
              [
                ['all', '全部項目'],
                ['covered', '完整覆蓋'],
                ['unmapped', '缺少設計'],
                ['untested', '缺少測試'],
              ] as Array<[RtmFilter, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  filter === key
                    ? 'bg-[var(--sol-canvas)] text-[var(--sol-ink)] shadow-xs'
                    : 'text-[var(--sol-ink-muted)] hover:text-[var(--sol-ink)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              className="w-3.5 h-3.5 text-[var(--sol-ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜尋需求編號、需求模組、設計模組、Class 或 TC..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-[var(--sol-canvas)] text-[var(--sol-ink)] placeholder:text-[var(--sol-ink-muted)] border border-[var(--sol-border)] rounded-md focus:outline-none focus:border-[var(--sol-blue)] focus:ring-1 focus:ring-[var(--sol-blue)]"
            />
          </div>
        </div>

        {/* High-Density RTM Table */}
        <div className="bg-[var(--sol-canvas)] border border-[var(--sol-border)] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--sol-border)] bg-[var(--sol-surface)] text-xs font-semibold text-[var(--sol-ink-body)]">
                  <th className="py-2.5 px-4 whitespace-nowrap">Req ID</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">需求模組</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">分類 / 優先級</th>
                  <th className="py-2.5 px-4">需求標題</th>
                  <th className="py-2.5 px-4">設計模組</th>
                  <th className="py-2.5 px-4">對應類別與公開方法 (Class & Methods)</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">測試案例 ID</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">覆蓋狀態</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--sol-border-subtle)] text-xs">
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-[var(--sol-ink-muted)]">
                      無符合篩選條件的追蹤項目
                    </td>
                  </tr>
                ) : (
                  filteredRows.map(({ req, linked, hasDesign, hasTests, isComplete }) => {
                    const modules = Array.from(
                      new Set(linked.map((l) => l.moduleName.trim() || 'DefaultModule'))
                    );

                    return (
                      <tr
                        key={req.uid}
                        className="hover:bg-[var(--sol-surface-alt)] transition-colors"
                      >
                        <td className="py-3 px-4 font-mono font-semibold text-[var(--sol-ink)] whitespace-nowrap align-top">
                          {req.reqId}
                        </td>
                        <td className="py-3 px-4 text-[var(--sol-ink-body)] whitespace-nowrap align-top">
                          {srsModuleLabel(srsModules, req.moduleUid)}
                        </td>
                        <td className="py-3 px-4 text-[var(--sol-ink-body)] whitespace-nowrap align-top">
                          {req.category} · {req.priority}
                        </td>
                        <td className="py-3 px-4 text-[var(--sol-ink)] font-medium align-top max-w-xs">
                          {req.title.trim() || '（未命名需求）'}
                        </td>
                        <td className="py-3 px-4 font-mono text-[var(--sol-ink-body)] align-top">
                          {hasDesign ? (
                            <div className="space-y-1">
                              {modules.map((m) => (
                                <div key={m}>{m}</div>
                              ))}
                            </div>
                          ) : (
                            <span className="text-[var(--sol-ink-muted)]">—</span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-mono text-[var(--sol-ink-body)] align-top">
                          {hasDesign ? (
                            <div className="space-y-1.5">
                              {linked.map((l) => {
                                const firstMethod = l.methods
                                  .split(/\r?\n/)
                                  .map((s) => s.trim())
                                  .filter(Boolean)[0];
                                return (
                                  <div key={l.uid}>
                                    <span className="font-semibold text-[var(--sol-ink)]">
                                      {l.className}
                                    </span>
                                    <span className="text-[var(--sol-ink-muted)]"> ({l.status})</span>
                                    {firstMethod && (
                                      <div className="text-[11px] text-[var(--sol-ink-muted)] truncate max-w-xs">
                                        {firstMethod}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <span className="text-[var(--sol-amber-text)]">尚未對應 Class</span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-mono text-[var(--sol-ink-body)] align-top">
                          {hasTests ? (
                            <div className="space-y-0.5">
                              {req.testCaseIds
                                .split(/[\r\n,]+/)
                                .map((t) => t.trim())
                                .filter(Boolean)
                                .map((tc) => (
                                  <div key={tc}>{tc}</div>
                                ))}
                            </div>
                          ) : (
                            <span className="text-[var(--sol-amber-text)]">未填寫</span>
                          )}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap align-top">
                          {isComplete ? (
                            <span className="text-[var(--sol-green-text)] font-medium">完整覆蓋</span>
                          ) : !hasDesign ? (
                            <span className="text-[var(--sol-amber-text)] font-medium">缺設計對應</span>
                          ) : (
                            <span className="text-[var(--sol-amber-text)] font-medium">缺測試案例</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap align-top">
                          <button
                            type="button"
                            onClick={() => onJumpToRequirement(req.uid)}
                            className="inline-flex items-center gap-1 text-[var(--sol-blue-text)] hover:opacity-80 font-medium cursor-pointer"
                          >
                            <span>編輯對應</span>
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
