import React from 'react';
import { Download } from 'lucide-react';

export type ActiveView = 'editor' | 'rtm' | 'markdown';

interface TopBarProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  onLoadSample: () => void;
  onQuickExport: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onSelectView,
  onLoadSample,
  onQuickExport,
}) => {
  return (
    <header className="h-14 bg-[var(--sol-canvas)] border-b border-[var(--sol-border)] px-6 flex items-center justify-between gap-8 shrink-0">
      {/* Zone 1: Single text element wordmark */}
      <button
        type="button"
        onClick={() => onSelectView('editor')}
        className="text-lg font-bold tracking-tight text-[var(--sol-ink)] whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sol-blue)] rounded"
      >
        SpecTrace
      </button>

      {/* Zone 2: Clean single-line text navigation links */}
      <nav aria-label="主要導覽" className="flex items-center gap-6 text-sm font-medium overflow-x-auto">
        <button
          type="button"
          onClick={() => onSelectView('editor')}
          className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sol-blue)] ${
            activeView === 'editor'
              ? 'border-[var(--sol-blue)] text-[var(--sol-ink)]'
              : 'border-transparent text-[var(--sol-ink-muted)] hover:text-[var(--sol-ink)] hover:border-[var(--sol-border)]'
          }`}
        >
          雙欄編輯器
        </button>
        <button
          type="button"
          onClick={() => onSelectView('rtm')}
          className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sol-blue)] ${
            activeView === 'rtm'
              ? 'border-[var(--sol-blue)] text-[var(--sol-ink)]'
              : 'border-transparent text-[var(--sol-ink-muted)] hover:text-[var(--sol-ink)] hover:border-[var(--sol-border)]'
          }`}
        >
          RTM 追蹤矩陣
        </button>
        <button
          type="button"
          onClick={() => onSelectView('markdown')}
          className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sol-blue)] ${
            activeView === 'markdown'
              ? 'border-[var(--sol-blue)] text-[var(--sol-ink)]'
              : 'border-transparent text-[var(--sol-ink-muted)] hover:text-[var(--sol-ink)] hover:border-[var(--sol-border)]'
          }`}
        >
          Markdown 預覽
        </button>
        <button
          type="button"
          onClick={onLoadSample}
          className="py-1 whitespace-nowrap shrink-0 border-b-2 border-transparent text-[var(--sol-ink-muted)] hover:text-[var(--sol-ink)] hover:border-[var(--sol-border)] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sol-blue)]"
        >
          載入範例
        </button>
      </nav>

      {/* Zone 3: 1 primary action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onQuickExport}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[var(--sol-btn-dark-text)] bg-[var(--sol-btn-dark-bg)] rounded-lg hover:bg-[var(--sol-btn-dark-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sol-blue)]"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>匯出 Markdown</span>
        </button>
      </div>
    </header>
  );
};
