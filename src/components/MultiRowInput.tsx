import React, { useEffect, useRef } from 'react';
import { Plus, X } from 'lucide-react';

interface MultiRowInputProps {
  label: string;
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  prefixMode?: 'bullet' | 'number' | 'none';
  mono?: boolean;
  splitOnComma?: boolean;
  hint?: string;
}

function parseRows(value: string, splitOnComma: boolean): string[] {
  if (!value) return [''];
  const splitter = splitOnComma ? /[\r\n,]+/ : /\r?\n/;
  const parts = value.split(splitter);
  return parts.length > 0 ? parts : [''];
}

export const MultiRowInput: React.FC<MultiRowInputProps> = ({
  label,
  value,
  onChange,
  placeholder = '輸入內容後按 Enter 自動新增下一列...',
  prefixMode = 'bullet',
  mono = false,
  splitOnComma = false,
  hint,
}) => {
  const rows = parseRows(value, splitOnComma);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const pendingFocusIndex = useRef<number | null>(null);

  useEffect(() => {
    if (pendingFocusIndex.current !== null) {
      const idx = pendingFocusIndex.current;
      pendingFocusIndex.current = null;
      const target = inputRefs.current[idx];
      if (target) {
        target.focus();
        const len = target.value.length;
        target.setSelectionRange(len, len);
      }
    }
  }, [rows.length, value]);

  const emitRows = (nextRows: string[]) => {
    if (nextRows.length === 1 && nextRows[0] === '') {
      onChange('');
    } else {
      onChange(nextRows.join('\n'));
    }
  };

  const handleRowChange = (index: number, nextText: string) => {
    const nextRows = [...rows];
    nextRows[index] = nextText;
    emitRows(nextRows);
  };

  const handleInsertAfter = (index: number) => {
    const nextRows = [...rows];
    nextRows.splice(index + 1, 0, '');
    pendingFocusIndex.current = index + 1;
    emitRows(nextRows);
  };

  const handleRemoveRow = (index: number) => {
    if (rows.length <= 1) {
      emitRows(['']);
      return;
    }
    const nextRows = rows.filter((_, i) => i !== index);
    pendingFocusIndex.current = Math.max(0, index - 1);
    emitRows(nextRows);
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    index: number
  ) => {
    if (e.nativeEvent.isComposing) return;

    if (e.key === 'Enter') {
      e.preventDefault();
      handleInsertAfter(index);
      return;
    }

    if (e.key === 'Backspace' && rows[index] === '' && rows.length > 1) {
      e.preventDefault();
      handleRemoveRow(index);
      return;
    }

    if (e.key === 'ArrowUp' && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
      return;
    }

    if (e.key === 'ArrowDown' && index < rows.length - 1) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (
    e: React.ClipboardEvent<HTMLInputElement>,
    index: number
  ) => {
    const pasted = e.clipboardData.getData('text');
    const hasMulti = splitOnComma
      ? /[\r\n,]/.test(pasted)
      : /\r?\n/.test(pasted);
    if (!hasMulti) return;

    e.preventDefault();
    const splitter = splitOnComma ? /[\r\n,]+/ : /\r?\n/;
    const pastedLines = pasted
      .split(splitter)
      .map((s) => s.trim())
      .filter(Boolean);
    if (pastedLines.length === 0) return;

    const nextRows = [...rows];
    const currentVal = nextRows[index].trim();
    if (!currentVal) {
      nextRows.splice(index, 1, ...pastedLines);
      pendingFocusIndex.current = index + pastedLines.length - 1;
    } else {
      nextRows.splice(index + 1, 0, ...pastedLines);
      pendingFocusIndex.current = index + pastedLines.length;
    }
    emitRows(nextRows);
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-1">
        <label className="block text-xs font-medium text-[var(--sol-ink-body)]">
          {label}
          {hint && (
            <span className="font-normal text-[var(--sol-ink-muted)] ml-1.5">{hint}</span>
          )}
        </label>
        <button
          type="button"
          onClick={() => handleInsertAfter(rows.length - 1)}
          className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[var(--sol-ink-muted)] hover:text-[var(--sol-blue-text)] transition-colors cursor-pointer"
        >
          <Plus className="w-3 h-3" aria-hidden="true" />
          <span>新增一列</span>
        </button>
      </div>

      <div className="bg-[var(--sol-canvas)] border border-[var(--sol-border)] rounded-md divide-y divide-[var(--sol-border-subtle)] focus-within:border-[var(--sol-blue)] focus-within:ring-1 focus-within:ring-[var(--sol-blue)] transition-colors">
        {rows.map((row, idx) => (
          <div key={idx} className="flex items-center gap-1.5 px-2.5 py-1 group">
            {prefixMode === 'number' && (
              <span className="font-mono text-[11px] text-[var(--sol-ink-muted)] tabular-nums select-none w-5 shrink-0">
                {String(idx + 1).padStart(2, '0')}.
              </span>
            )}
            {prefixMode === 'bullet' && (
              <span
                className="text-[var(--sol-ink-muted)] text-xs select-none shrink-0"
                aria-hidden="true"
              >
                —
              </span>
            )}
            <input
              ref={(el) => {
                inputRefs.current[idx] = el;
              }}
              type="text"
              value={row}
              onChange={(e) => handleRowChange(idx, e.target.value)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              onPaste={(e) => handlePaste(e, idx)}
              placeholder={idx === 0 ? placeholder : '按 Enter 繼續新增，Backspace 刪除空列...'}
              className={`flex-1 min-w-0 py-0.5 text-xs bg-transparent text-[var(--sol-ink)] placeholder:text-[var(--sol-ink-muted)] placeholder:opacity-70 focus:outline-none ${
                mono ? 'font-mono' : ''
              }`}
            />
            {(rows.length > 1 || row !== '') && (
              <button
                type="button"
                tabIndex={-1}
                aria-label="刪除此列"
                onClick={() => handleRemoveRow(idx)}
                className="p-0.5 text-[var(--sol-ink-muted)] hover:text-[var(--sol-red-text)] opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity cursor-pointer shrink-0"
              >
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
