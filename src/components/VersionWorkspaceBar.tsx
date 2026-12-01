import React from 'react';
import { FolderOpen, RefreshCw, Save, Unlink } from 'lucide-react';
import { versionEntryLabel, VersionFileSummary } from '../data/versionWorkspace';
import {
  WorkspaceConfirm,
  WorkspaceLinkStatus,
  WorkspaceNotice,
} from '../hooks/useVersionWorkspace';

interface VersionWorkspaceBarProps {
  /** 資料夾連結狀態。 */
  status: WorkspaceLinkStatus;
  /** 資料夾名稱。瀏覽器不提供完整路徑。 */
  folderName: string;
  /** 由新到舊的版本檔。 */
  versions: VersionFileSummary[];
  /** 目前畫面對應的檔名；還沒對到版本檔時為空字串。 */
  activeFileName: string;
  /** 對到版本檔之後又改過，尚未寫回。 */
  dirty: boolean;
  /** 正在讀寫磁碟。 */
  busy: boolean;
  /** 寫入或連結的結果。 */
  notice: WorkspaceNotice | null;
  /** 覆寫或載入前的確認。 */
  confirm: WorkspaceConfirm | null;
  /** 依版本欄算出的下一個檔名。版號無效時為空字串。 */
  nextFileName: string;
  /** 選擇並記住一個資料夾。 */
  onLink: () => void;
  /** 對已記住的資料夾重新授權。 */
  onRequestAccess: () => void;
  /** 忘掉連結，不刪版本檔。 */
  onUnlink: () => void;
  /** 重新列出 versions。 */
  onRefresh: () => void;
  /** 依版本欄把目前內容寫成一個版本檔。 */
  onSave: () => void;
  /** 載入下拉選單選到的檔。 */
  onSelectVersion: (fileName: string) => void;
  /** 同意覆寫或載入。 */
  onConfirm: () => void;
  /** 留下目前畫面。 */
  onCancelConfirm: () => void;
  /** 關掉結果訊息。 */
  onDismissNotice: () => void;
}

/**
 * 版本資料夾工具列：連結位置、依版號存檔，並用下拉選單載入舊檔。
 * @param props 連結狀態與對應動作。
 * @returns 工作區工具列。尚未支援的瀏覽器會改提示用匯入與備份。
 */
export const VersionWorkspaceBar: React.FC<VersionWorkspaceBarProps> = ({
  status,
  folderName,
  versions,
  activeFileName,
  dirty,
  busy,
  notice,
  confirm,
  nextFileName,
  onLink,
  onRequestAccess,
  onUnlink,
  onRefresh,
  onSave,
  onSelectVersion,
  onConfirm,
  onCancelConfirm,
  onDismissNotice,
}) => {
  return (
    <div className="bg-[var(--sol-canvas)] border-b border-[var(--sol-border)] px-6 py-1.5 flex flex-col gap-1.5 shrink-0">
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        <span className="text-xs font-medium text-[var(--sol-ink-muted)] shrink-0">版本檔</span>

        {status === 'checking' && (
          <span className="text-xs text-[var(--sol-ink-muted)]">正在還原上次的資料夾…</span>
        )}

        {status === 'unsupported' && (
          <span className="text-xs text-[var(--sol-ink-body)]">
            這個瀏覽器不能直接寫入資料夾。請改用 Chrome 或 Edge；仍可用右上角的匯入與備份 JSON。
          </span>
        )}

        {status === 'unlinked' && (
          <button
            type="button"
            onClick={onLink}
            disabled={busy}
            title="選擇後會記住這個資料夾。存成新版本時寫入其中的 versions。"
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[var(--sol-blue-text)] bg-[var(--sol-surface)] border border-[var(--sol-border)] rounded-md hover:border-[var(--sol-blue)] transition-colors cursor-pointer disabled:opacity-50"
          >
            <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>連結資料夾</span>
          </button>
        )}

        {status === 'needs-permission' && (
          <>
            <span className="text-xs text-[var(--sol-ink)]">
              先前連結的「{folderName || '資料夾'}」需要重新授權
            </span>
            <button
              type="button"
              onClick={onRequestAccess}
              disabled={busy}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[var(--sol-blue-text)] bg-[var(--sol-surface)] border border-[var(--sol-border)] rounded-md hover:border-[var(--sol-blue)] transition-colors cursor-pointer disabled:opacity-50"
            >
              <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>重新授權</span>
            </button>
            <button
              type="button"
              onClick={onUnlink}
              disabled={busy}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-[var(--sol-ink-body)] hover:text-[var(--sol-ink)] rounded transition-colors cursor-pointer disabled:opacity-50"
            >
              <Unlink className="w-3.5 h-3.5" aria-hidden="true" />
              <span>解除連結</span>
            </button>
          </>
        )}

        {status === 'ready' && !confirm && (
          <>
            <span className="text-xs text-[var(--sol-ink)] truncate max-w-[16rem]" title={folderName}>
              {folderName}
            </span>
            <label className="flex items-center gap-1.5 text-xs text-[var(--sol-ink-muted)]">
              <span className="sr-only">載入已存版本</span>
              <select
                aria-label="載入已存版本"
                value={activeFileName}
                disabled={busy || versions.length === 0}
                onChange={(event) => onSelectVersion(event.target.value)}
                className="max-w-[18rem] text-xs text-[var(--sol-ink)] bg-[var(--sol-surface)] border border-[var(--sol-border)] rounded px-1.5 py-1 focus:outline-none focus:border-[var(--sol-blue)] cursor-pointer disabled:opacity-50"
              >
                <option value="">
                  {versions.length === 0 ? '尚無版本檔' : '選擇已存版本'}
                </option>
                {versions.map((entry) => (
                  <option key={entry.fileName} value={entry.fileName}>
                    {versionEntryLabel(entry)}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={onSave}
              disabled={busy}
              title={
                nextFileName
                  ? `依上方版本欄，寫入 versions/${nextFileName}`
                  : '請先填上版本欄'
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[var(--sol-btn-dark-text)] bg-[var(--sol-btn-dark-bg)] rounded-md hover:bg-[var(--sol-btn-dark-hover)] transition-colors cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>存成新版本</span>
            </button>
            {nextFileName && (
              <span className="font-mono text-[11px] text-[var(--sol-ink-muted)] truncate">
                versions/{nextFileName}
                {dirty ? ' · 有未存變更' : ''}
              </span>
            )}
            <button
              type="button"
              onClick={onRefresh}
              disabled={busy}
              aria-label="重新讀取版本清單"
              title="重新讀取版本清單"
              className="inline-flex items-center justify-center w-7 h-7 text-[var(--sol-ink-body)] hover:text-[var(--sol-ink)] rounded cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onUnlink}
              disabled={busy}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs text-[var(--sol-ink-body)] hover:text-[var(--sol-ink)] rounded cursor-pointer disabled:opacity-50"
            >
              <Unlink className="w-3.5 h-3.5" aria-hidden="true" />
              <span>解除連結</span>
            </button>
          </>
        )}

        {status === 'ready' && confirm && (
          <div className="flex flex-wrap items-center gap-2 text-xs bg-[var(--sol-surface)] border border-[var(--sol-border)] rounded-md px-2.5 py-1">
            <span className="text-[var(--sol-ink)] font-medium">{confirm.title}</span>
            <button
              type="button"
              onClick={onConfirm}
              disabled={busy}
              className="text-[var(--sol-red-text)] hover:opacity-80 font-semibold cursor-pointer disabled:opacity-50"
            >
              {confirm.confirmLabel}
            </button>
            <button
              type="button"
              onClick={onCancelConfirm}
              disabled={busy}
              className="text-[var(--sol-ink-muted)] hover:text-[var(--sol-ink)] cursor-pointer disabled:opacity-50"
            >
              取消
            </button>
          </div>
        )}
      </div>

      {notice && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 text-xs ${
            notice.tone === 'error' ? 'text-[var(--sol-red-text)]' : 'text-[var(--sol-green-text)]'
          }`}
        >
          <span>{notice.text}</span>
          <button type="button" onClick={onDismissNotice} className="underline cursor-pointer shrink-0">
            關閉
          </button>
        </div>
      )}
    </div>
  );
};
