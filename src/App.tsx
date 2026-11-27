import React, { useEffect, useRef, useState } from 'react';
import { FileDown, FileUp, Moon, RotateCcw, Sun } from 'lucide-react';
import { normalizeProject } from './data/dataModel';
import {
  createEmptyDesignMapping,
  createEmptyProject,
  createEmptyRequirement,
  createSampleProject,
} from './data/sampleProject';
import { MarkdownPreviewView } from './components/MarkdownPreviewView';
import { RtmMatrixView } from './components/RtmMatrixView';
import { SdsEditorPane } from './components/SdsEditorPane';
import { SrsEditorPane } from './components/SrsEditorPane';
import { ActiveView, TopBar } from './components/TopBar';
import {
  DesignClassMapping,
  DocStatus,
  RequirementItem,
  SdsGlobalNotes,
  SpecProject,
  SrsOverview,
} from './types/spec';

const STORAGE_KEY = 'spectrace_workspace_v1';
const THEME_STORAGE_KEY = 'spectrace_solarized_mode_v1';

type EditorLayoutMode = 'split' | 'srs-only' | 'sds-only';
type SolarizedVariant = 'light' | 'dark';

function loadInitialProject(): SpecProject {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SpecProject;
      if (parsed && parsed.overview && Array.isArray(parsed.requirements)) {
        return normalizeProject(parsed);
      }
    }
  } catch {
    // Fallback to sample project if storage is unavailable or corrupted
  }
  return createSampleProject();
}

function loadInitialTheme(): SolarizedVariant {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'light';
}

export default function App() {
  const [project, setProject] = useState<SpecProject>(loadInitialProject);
  const [solarizedMode, setSolarizedMode] = useState<SolarizedVariant>(loadInitialTheme);
  const [activeView, setActiveView] = useState<ActiveView>('editor');
  const [editorMode, setEditorMode] = useState<EditorLayoutMode>('split');
  const [selectedReqUid, setSelectedReqUid] = useState<string>(
    () => project.requirements[0]?.uid ?? ''
  );
  const [confirmAction, setConfirmAction] = useState<'reset' | 'sample' | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
    } catch {
      // Ignore storage quota errors
    }
  }, [project]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', solarizedMode === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, solarizedMode);
    } catch {
      // Ignore storage quota errors
    }
  }, [solarizedMode]);

  const selectedReq =
    project.requirements.find((r) => r.uid === selectedReqUid) ??
    project.requirements[0];

  const handleUpdateOverview = (patch: Partial<SrsOverview>) => {
    setProject((prev) => ({
      ...prev,
      overview: {
        ...prev.overview,
        ...patch,
        updatedAt: new Date().toISOString().slice(0, 10),
      },
    }));
  };

  const handleAddRequirement = (initialTitle?: string) => {
    setProject((prev) => {
      const newReq = createEmptyRequirement(prev.requirements);
      if (initialTitle) newReq.title = initialTitle;
      setSelectedReqUid(newReq.uid);
      return {
        ...prev,
        requirements: [...prev.requirements, newReq],
      };
    });
  };

  const handleUpdateRequirement = (uid: string, patch: Partial<RequirementItem>) => {
    setProject((prev) => ({
      ...prev,
      requirements: prev.requirements.map((r) =>
        r.uid === uid ? { ...r, ...patch } : r
      ),
    }));
  };

  const handleDeleteRequirement = (uid: string) => {
    setProject((prev) => {
      const nextReqs = prev.requirements.filter((r) => r.uid !== uid);
      const nextDesigns = prev.designs.filter((d) => d.linkedReqUid !== uid);
      if (selectedReqUid === uid) {
        setSelectedReqUid(nextReqs[0]?.uid ?? '');
      }
      return {
        ...prev,
        requirements: nextReqs,
        designs: nextDesigns,
      };
    });
  };

  const handleAddDesignMapping = (
    linkedReqUid: string,
    template?: Partial<DesignClassMapping>
  ) => {
    setProject((prev) => {
      const item = createEmptyDesignMapping(linkedReqUid);
      return {
        ...prev,
        designs: [...prev.designs, { ...item, ...template, linkedReqUid }],
      };
    });
  };

  const handleUpdateDesignMapping = (
    uid: string,
    patch: Partial<DesignClassMapping>
  ) => {
    setProject((prev) => ({
      ...prev,
      designs: prev.designs.map((d) => (d.uid === uid ? { ...d, ...patch } : d)),
    }));
  };

  const handleDeleteDesignMapping = (uid: string) => {
    setProject((prev) => ({
      ...prev,
      designs: prev.designs.filter((d) => d.uid !== uid),
    }));
  };

  const handleUpdateSdsNotes = (patch: Partial<SdsGlobalNotes>) => {
    setProject((prev) => ({
      ...prev,
      sdsNotes: { ...prev.sdsNotes, ...patch },
    }));
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(project, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.overview.projectName || 'spectrace'}-backup.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as SpecProject;
        if (
          !parsed ||
          !parsed.overview ||
          !Array.isArray(parsed.requirements) ||
          !Array.isArray(parsed.designs)
        ) {
          setImportError('JSON 結構不符，請選擇由 SpecTrace 匯出的備份檔案。');
          return;
        }
        setProject(normalizeProject(parsed));
        setSelectedReqUid(parsed.requirements[0]?.uid ?? '');
        setImportError(null);
      } catch {
        setImportError('無法解析 JSON 檔案，請確認格式是否正確。');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const applySampleProject = () => {
    const sample = createSampleProject();
    setProject(sample);
    setSelectedReqUid(sample.requirements[0]?.uid ?? '');
    setConfirmAction(null);
    setImportError(null);
  };

  const applyEmptyProject = () => {
    const empty = createEmptyProject();
    setProject(empty);
    setSelectedReqUid(empty.requirements[0]?.uid ?? '');
    setConfirmAction(null);
    setImportError(null);
  };

  return (
    <div className="h-screen flex flex-col bg-[var(--sol-canvas)] text-[var(--sol-ink)] overflow-hidden">
      {/* Top Bar */}
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        onLoadSample={() => setConfirmAction('sample')}
        onQuickExport={() => setActiveView('markdown')}
      />

      {/* Workspace Meta Toolbar */}
      <div className="bg-[var(--sol-surface)] border-b border-[var(--sol-border)] px-6 py-2 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <input
            type="text"
            aria-label="專案名稱"
            value={project.overview.projectName}
            onChange={(e) => handleUpdateOverview({ projectName: e.target.value })}
            placeholder="輸入專案名稱..."
            className="text-xs font-semibold text-[var(--sol-ink)] bg-transparent border border-transparent hover:border-[var(--sol-border)] focus:bg-[var(--sol-canvas)] focus:border-[var(--sol-blue)] rounded px-2 py-1 min-w-[200px] sm:w-72 focus:outline-none"
          />
          <span className="text-[var(--sol-border)]" aria-hidden="true">
            |
          </span>
          <label className="flex items-center gap-1.5 text-xs text-[var(--sol-ink-muted)]">
            <span>版本</span>
            <input
              type="text"
              value={project.overview.version}
              onChange={(e) => handleUpdateOverview({ version: e.target.value })}
              className="w-16 font-mono text-xs text-[var(--sol-ink)] bg-transparent border border-transparent hover:border-[var(--sol-border)] focus:bg-[var(--sol-canvas)] focus:border-[var(--sol-blue)] rounded px-1.5 py-0.5 focus:outline-none"
            />
          </label>
          <span className="text-[var(--sol-border)]" aria-hidden="true">
            |
          </span>
          <label className="flex items-center gap-1.5 text-xs text-[var(--sol-ink-muted)]">
            <span>狀態</span>
            <select
              value={project.overview.status}
              onChange={(e) =>
                handleUpdateOverview({ status: e.target.value as DocStatus })
              }
              className="text-xs text-[var(--sol-ink)] bg-transparent border border-transparent hover:border-[var(--sol-border)] focus:bg-[var(--sol-canvas)] focus:border-[var(--sol-blue)] rounded px-1.5 py-0.5 focus:outline-none cursor-pointer"
            >
              <option value="Draft">Draft</option>
              <option value="In Review">In Review</option>
              <option value="Approved">Approved</option>
            </select>
          </label>
          <span className="text-[var(--sol-border)] hidden md:inline" aria-hidden="true">
            |
          </span>
          <label className="hidden md:flex items-center gap-1.5 text-xs text-[var(--sol-ink-muted)]">
            <span>作者</span>
            <input
              type="text"
              value={project.overview.author}
              onChange={(e) => handleUpdateOverview({ author: e.target.value })}
              placeholder="Team / Author"
              className="w-36 text-xs text-[var(--sol-ink)] bg-transparent border border-transparent hover:border-[var(--sol-border)] focus:bg-[var(--sol-canvas)] focus:border-[var(--sol-blue)] rounded px-1.5 py-0.5 focus:outline-none"
            />
          </label>
        </div>

        {/* Editor Mode Switcher + Solarized Light/Dark + Utility Actions */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div
            role="group"
            aria-label="編輯器顯示模式"
            className="flex items-center gap-0.5 p-0.5 bg-[var(--sol-canvas)] border border-[var(--sol-border)] rounded-md"
          >
            {(
              [
                ['split', '雙欄對照'],
                ['srs-only', '僅 SRS'],
                ['sds-only', '僅 SDS'],
              ] as Array<[EditorLayoutMode, string]>
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setEditorMode(mode);
                  setActiveView('editor');
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  activeView === 'editor' && editorMode === mode
                    ? 'bg-[var(--sol-surface)] text-[var(--sol-ink)]'
                    : 'text-[var(--sol-ink-muted)] hover:text-[var(--sol-ink)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              setSolarizedMode((prev) => (prev === 'light' ? 'dark' : 'light'))
            }
            aria-label={
              solarizedMode === 'light'
                ? '切換為 Solarized Dark 深色主題'
                : '切換為 Solarized Light 淺色主題'
            }
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[var(--sol-ink-body)] bg-[var(--sol-canvas)] border border-[var(--sol-border)] rounded-md hover:border-[var(--sol-blue)] transition-colors whitespace-nowrap cursor-pointer"
          >
            {solarizedMode === 'light' ? (
              <>
                <Moon className="w-3.5 h-3.5 text-[var(--sol-blue-text)]" aria-hidden="true" />
                <span>深色</span>
              </>
            ) : (
              <>
                <Sun className="w-3.5 h-3.5 text-[var(--sol-amber-text)]" aria-hidden="true" />
                <span>淺色</span>
              </>
            )}
          </button>

          <span className="text-[var(--sol-border)] hidden sm:inline" aria-hidden="true">
            |
          </span>

          <div className="flex items-center gap-2 shrink-0">
            {confirmAction ? (
              <div className="flex items-center gap-2 text-xs bg-[var(--sol-canvas)] border border-[var(--sol-border)] rounded-md px-2.5 py-1">
                <span className="text-[var(--sol-ink)] font-medium">
                  {confirmAction === 'reset'
                    ? '確定清空目前內容並建立空白專案？'
                    : '確定覆蓋目前內容並載入工程範例？'}
                </span>
                <button
                  type="button"
                  onClick={
                    confirmAction === 'reset' ? applyEmptyProject : applySampleProject
                  }
                  className="text-[var(--sol-red-text)] hover:opacity-80 font-semibold cursor-pointer"
                >
                  確認
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmAction(null)}
                  className="text-[var(--sol-ink-muted)] hover:text-[var(--sol-ink)] cursor-pointer"
                >
                  取消
                </button>
              </div>
            ) : (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportJson}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-[var(--sol-ink-body)] hover:text-[var(--sol-ink)] hover:bg-[var(--sol-canvas)] rounded transition-colors cursor-pointer"
                >
                  <FileUp className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>匯入 JSON</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-[var(--sol-ink-body)] hover:text-[var(--sol-ink)] hover:bg-[var(--sol-canvas)] rounded transition-colors cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>備份 JSON</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmAction('reset')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-[var(--sol-ink-body)] hover:text-[var(--sol-red-text)] hover:bg-[var(--sol-red-soft)] rounded transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>清空專案</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {importError && (
        <div className="bg-[var(--sol-red-soft)] border-b border-[var(--sol-border)] px-6 py-2 flex items-center justify-between text-xs text-[var(--sol-red-text)] shrink-0">
          <span>{importError}</span>
          <button
            type="button"
            onClick={() => setImportError(null)}
            className="underline cursor-pointer"
          >
            關閉
          </button>
        </div>
      )}

      {/* Main Content Viewport */}
      {activeView === 'editor' && editorMode === 'split' && (
        <main className="flex-1 grid grid-cols-1 lg:grid-cols-2 min-h-0 overflow-hidden">
          <SrsEditorPane
            overview={project.overview}
            requirements={project.requirements}
            designs={project.designs}
            selectedReqUid={selectedReq?.uid ?? ''}
            onSelectReq={setSelectedReqUid}
            onUpdateOverview={handleUpdateOverview}
            onAddRequirement={handleAddRequirement}
            onUpdateRequirement={handleUpdateRequirement}
            onDeleteRequirement={handleDeleteRequirement}
          />
          <SdsEditorPane
            selectedReq={selectedReq}
            requirements={project.requirements}
            designs={project.designs}
            sdsNotes={project.sdsNotes}
            onSelectReq={setSelectedReqUid}
            onAddDesignMapping={handleAddDesignMapping}
            onUpdateDesignMapping={handleUpdateDesignMapping}
            onDeleteDesignMapping={handleDeleteDesignMapping}
            onUpdateSdsNotes={handleUpdateSdsNotes}
          />
        </main>
      )}

      {activeView === 'editor' && editorMode === 'srs-only' && (
        <main className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[var(--sol-surface-alt)]">
          <SrsEditorPane
            overview={project.overview}
            requirements={project.requirements}
            designs={project.designs}
            selectedReqUid={selectedReq?.uid ?? ''}
            fullWidth
            onSelectReq={setSelectedReqUid}
            onUpdateOverview={handleUpdateOverview}
            onAddRequirement={handleAddRequirement}
            onUpdateRequirement={handleUpdateRequirement}
            onDeleteRequirement={handleDeleteRequirement}
          />
        </main>
      )}

      {activeView === 'editor' && editorMode === 'sds-only' && (
        <main className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[var(--sol-surface-alt)]">
          <SdsEditorPane
            selectedReq={selectedReq}
            requirements={project.requirements}
            designs={project.designs}
            sdsNotes={project.sdsNotes}
            isSoloMode
            onSelectReq={setSelectedReqUid}
            onAddDesignMapping={handleAddDesignMapping}
            onUpdateDesignMapping={handleUpdateDesignMapping}
            onDeleteDesignMapping={handleDeleteDesignMapping}
            onUpdateSdsNotes={handleUpdateSdsNotes}
          />
        </main>
      )}

      {activeView === 'rtm' && (
        <RtmMatrixView
          requirements={project.requirements}
          designs={project.designs}
          onJumpToRequirement={(uid) => {
            setSelectedReqUid(uid);
            setActiveView('editor');
          }}
        />
      )}

      {activeView === 'markdown' && <MarkdownPreviewView project={project} />}
    </div>
  );
}
