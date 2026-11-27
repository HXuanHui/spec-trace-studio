import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileArchive } from 'lucide-react';
import { SpecProject } from '../types/spec';
import {
  generateCombinedMarkdown,
  generateRtmMarkdown,
  generateSdsMarkdown,
  generateSrsMarkdown,
} from '../utils/markdownGenerator';

interface MarkdownPreviewViewProps {
  project: SpecProject;
}

type DocTab = 'combined' | 'srs' | 'sds' | 'rtm';

function triggerDownload(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const MarkdownPreviewView: React.FC<MarkdownPreviewViewProps> = ({ project }) => {
  const [activeTab, setActiveTab] = useState<DocTab>('combined');
  const [copied, setCopied] = useState(false);

  const docs = useMemo(() => {
    return {
      combined: generateCombinedMarkdown(project),
      srs: generateSrsMarkdown(project),
      sds: generateSdsMarkdown(project),
      rtm: generateRtmMarkdown(project),
    };
  }, [project]);

  const currentContent = docs[activeTab];
  const lineCount = currentContent.split('\n').length;
  const charCount = currentContent.length;

  const slugName = (project.overview.projectName || 'spec-project')
    .trim()
    .toLowerCase()
    .replace(/[^\w\u4e00-\u9fa5-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'spec-project';

  const filenameMap: Record<DocTab, string> = {
    combined: `${slugName}-FULL-SPEC.md`,
    srs: `${slugName}-SRS.md`,
    sds: `${slugName}-SDS.md`,
    rtm: `${slugName}-RTM.md`,
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(currentContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = currentContent;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadAllThree = () => {
    triggerDownload(filenameMap.srs, docs.srs);
    setTimeout(() => triggerDownload(filenameMap.sds, docs.sds), 150);
    setTimeout(() => triggerDownload(filenameMap.rtm, docs.rtm), 300);
  };

  return (
    <div className="flex-1 overflow-hidden flex flex-col bg-[var(--sol-surface-alt)]">
      {/* Toolbar */}
      <div className="bg-[var(--sol-canvas)] border-b border-[var(--sol-border)] px-6 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-1 p-1 bg-[var(--sol-surface)] rounded-lg overflow-x-auto">
          {(
            [
              ['combined', '完整整合文件 (SRS+SDS+RTM)'],
              ['srs', '需求規格書 (SRS.md)'],
              ['sds', '設計規格書 (SDS.md)'],
              ['rtm', '追蹤矩陣 (RTM.md)'],
            ] as Array<[DocTab, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === key
                  ? 'bg-[var(--sol-canvas)] text-[var(--sol-ink)] shadow-xs'
                  : 'text-[var(--sol-ink-muted)] hover:text-[var(--sol-ink)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-[var(--sol-ink-muted)] font-mono tabular-nums mr-2 hidden sm:inline">
            {lineCount} 行 · {charCount} 字元
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--sol-ink-body)] bg-[var(--sol-canvas)] border border-[var(--sol-border)] rounded-md hover:bg-[var(--sol-surface)] transition-colors whitespace-nowrap cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[var(--sol-green-text)]" aria-hidden="true" />
                <span className="text-[var(--sol-green-text)]">已複製</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>複製 Markdown</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => triggerDownload(filenameMap[activeTab], currentContent)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--sol-btn-dark-text)] bg-[var(--sol-btn-dark-bg)] rounded-md hover:bg-[var(--sol-btn-dark-hover)] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>下載此 .md</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadAllThree}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--sol-blue-text)] bg-[var(--sol-blue-soft)] border border-[var(--sol-blue)]/30 rounded-md hover:bg-[var(--sol-blue)]/20 transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileArchive className="w-3.5 h-3.5" aria-hidden="true" />
            <span>分別下載三份 .md</span>
          </button>
        </div>
      </div>

      {/* Monospace Markdown Output */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-5xl mx-auto bg-[var(--sol-canvas)] border border-[var(--sol-border)] rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 bg-[var(--sol-surface)] border-b border-[var(--sol-border)] flex items-center justify-between">
            <span className="font-mono text-xs font-medium text-[var(--sol-ink)]">
              {filenameMap[activeTab]}
            </span>
            <span className="text-xs text-[var(--sol-ink-muted)]">
              UTF-8 Markdown · 包含 Mermaid Class Diagram 與 RTM 表格
            </span>
          </div>
          <pre className="p-5 text-xs leading-relaxed font-mono text-[var(--sol-ink)] whitespace-pre-wrap break-words overflow-x-auto">
            {currentContent}
          </pre>
        </div>
      </div>
    </div>
  );
};
