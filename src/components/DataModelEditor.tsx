import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { createEmptyDataTable } from '../data/dataModel';
import { DataModelTable } from '../types/spec';
import { MultiRowInput } from './MultiRowInput';

interface DataModelEditorProps {
  /** 目前專案的資料表清單；可為空，空時只顯示新增按鈕。 */
  tables: DataModelTable[];
  /** 整份清單替換後回寫。刪除、新增與欄位修改都走這條。 */
  onChange: (tables: DataModelTable[]) => void;
}

/**
 * SDS「資料模型」編輯區。每張表填表名、用途，欄位用 Enter 逐列新增。
 */
export const DataModelEditor: React.FC<DataModelEditorProps> = ({ tables, onChange }) => {
  const updateTable = (uid: string, patch: Partial<DataModelTable>) => {
    onChange(tables.map((table) => (table.uid === uid ? { ...table, ...patch } : table)));
  };

  const addTable = () => {
    onChange([...tables, createEmptyDataTable()]);
  };

  const removeTable = (uid: string) => {
    onChange(tables.filter((table) => table.uid !== uid));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-semibold text-[var(--sol-ink)]">
          2. 資料模型與資料庫綱要 (Data Models / SQL Schema)
        </label>
        <button
          type="button"
          onClick={addTable}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--sol-blue-text)] hover:opacity-80 cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>新增資料表</span>
        </button>
      </div>

      {tables.length === 0 && (
        <p className="text-xs text-[var(--sol-ink-muted)]">
          尚未建立資料表。按「新增資料表」後填入表名、用途與欄位。
        </p>
      )}

      {tables.map((table, index) => (
        <div
          key={table.uid}
          className="bg-[var(--sol-surface-alt)] border border-[var(--sol-border)] rounded-md p-3 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono font-semibold text-[var(--sol-ink-muted)]">
              TABLE {String(index + 1).padStart(2, '0')}
            </span>
            <button
              type="button"
              onClick={() => removeTable(table.uid)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--sol-ink-muted)] hover:text-[var(--sol-red-text)] cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>移除</span>
            </button>
          </div>

          <div>
            <label
              htmlFor={`table-name-${table.uid}`}
              className="block text-xs font-medium text-[var(--sol-ink-body)] mb-1"
            >
              資料表名稱 (Table name)
            </label>
            <input
              id={`table-name-${table.uid}`}
              type="text"
              value={table.tableName}
              onChange={(e) => updateTable(table.uid, { tableName: e.target.value })}
              placeholder="orders"
              className="w-full px-3 py-1.5 font-mono text-xs bg-[var(--sol-canvas)] text-[var(--sol-ink)] placeholder:text-[var(--sol-ink-muted)] border border-[var(--sol-border)] rounded-md focus:outline-none focus:border-[var(--sol-blue)] focus:ring-1 focus:ring-[var(--sol-blue)]"
            />
          </div>

          <div>
            <label
              htmlFor={`table-purpose-${table.uid}`}
              className="block text-xs font-medium text-[var(--sol-ink-body)] mb-1"
            >
              用途（說明）
            </label>
            <textarea
              id={`table-purpose-${table.uid}`}
              rows={2}
              value={table.purpose}
              onChange={(e) => updateTable(table.uid, { purpose: e.target.value })}
              placeholder="這張表保存什麼、誰會讀寫、與其他表的關係..."
              className="w-full px-3 py-1.5 text-xs bg-[var(--sol-canvas)] text-[var(--sol-ink)] placeholder:text-[var(--sol-ink-muted)] border border-[var(--sol-border)] rounded-md focus:outline-none focus:border-[var(--sol-blue)] focus:ring-1 focus:ring-[var(--sol-blue)]"
            />
          </div>

          <MultiRowInput
            label="欄位"
            hint="Enter 新增表格欄位"
            value={table.columns}
            onChange={(columns) => updateTable(table.uid, { columns })}
            placeholder="id UUID PRIMARY KEY"
            prefixMode="none"
            mono
          />
        </div>
      ))}
    </div>
  );
};
