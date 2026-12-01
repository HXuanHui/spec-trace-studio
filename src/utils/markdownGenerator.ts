import { sortSrsModules, srsModuleLabel } from '../data/srsModules';
import { DesignClassMapping, RequirementItem, SdsGlobalNotes, SpecProject, SrsModule } from '../types/spec';

function splitItems(text: string, splitComma = false): string[] {
  if (!text.trim()) return [];
  const splitter = splitComma ? /[\r\n,]+/ : /\r?\n/;
  return text
    .split(splitter)
    .map((s) => s.trim())
    .filter(Boolean);
}

function formatMarkdownList(text: string, emptyFallback: string, numbered = false): string {
  const items = splitItems(text, false);
  if (items.length === 0) return emptyFallback;
  if (items.length === 1 && !numbered) return items[0];
  return items
    .map((item, idx) => {
      const cleaned = item.replace(/^\d+\.\s*/, '');
      return numbered ? `${idx + 1}. ${cleaned}` : `- ${item}`;
    })
    .join('\n');
}

function formatTableList(text: string, numbered = false, splitComma = false): string {
  const items = splitItems(text, splitComma);
  if (items.length === 0) return '—';
  return items
    .map((item, idx) => {
      const escaped = item.replace(/\|/g, '\\|');
      if (numbered) {
        const cleaned = escaped.replace(/^\d+\.\s*/, '');
        return `${idx + 1}. ${cleaned}`;
      }
      return escaped;
    })
    .join('<br>');
}

function sanitizeTableCell(text: string): string {
  if (!text.trim()) return '—';
  return text.replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>');
}

function sanitizeMermaidId(name: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9_]/g, '_').trim();
  return cleaned || 'UnnamedClass';
}

/**
 * 將資料表區塊轉成 Markdown。表名、用途、欄位都空的表略過。
 * @param notes SDS 全域筆記。
 * @returns 可直接展開進文件的行，不含前後空行。
 */
function formatDataModelSection(notes: SdsGlobalNotes): string[] {
  const tables = (notes.dataTables ?? []).filter(
    (table) => table.tableName.trim() || table.purpose.trim() || table.columns.trim()
  );
  if (tables.length === 0) {
    return ['_尚未定義資料模型 Schema_'];
  }

  const lines: string[] = [];
  tables.forEach((table, index) => {
    const title = (table.tableName.trim() || `未命名資料表 ${index + 1}`).replace(/`/g, '');
    lines.push(`### ${index + 1}. \`${title}\``);
    lines.push('');
    lines.push(`**用途：** ${table.purpose.trim() || '_尚未填寫_'}`);
    lines.push('');
    const columns = splitItems(table.columns, false);
    if (columns.length === 0) {
      lines.push('_尚未定義欄位_');
      lines.push('');
      return;
    }
    lines.push('| # | 欄位 |');
    lines.push('| --- | --- |');
    columns.forEach((column, columnIndex) => {
      const cell = column.replace(/\|/g, '\\|').replace(/`/g, '\\`');
      lines.push(`| ${columnIndex + 1} | \`${cell}\` |`);
    });
    lines.push('');
  });
  return lines;
}

/**
 * 依需求模組把需求分組，供 SRS 第 3 章分節。
 * 對不到模組的需求收在最後一節，避免條文從文件消失。
 * @param modules 需求模組。
 * @param requirements 全部需求。
 * @returns 依模組順序排列的分組；無主需求的 module 為 null。
 */
function groupRequirementsBySrsModule(
  modules: SrsModule[],
  requirements: RequirementItem[]
): Array<{ module: SrsModule | null; reqs: RequirementItem[] }> {
  const sorted = sortSrsModules(modules);
  const known = new Set(sorted.map((module) => module.uid));
  const groups: Array<{ module: SrsModule | null; reqs: RequirementItem[] }> = sorted.map(
    (module) => ({
      module,
      reqs: requirements.filter((req) => req.moduleUid === module.uid),
    })
  );
  const orphans = requirements.filter((req) => !known.has(req.moduleUid));
  if (orphans.length > 0) groups.push({ module: null, reqs: orphans });
  return groups;
}

export function generateSrsMarkdown(project: SpecProject): string {
  const { overview, requirements } = project;
  const lines: string[] = [];

  lines.push(`# Software Requirements Specification (SRS): ${overview.projectName || '未命名專案'}`);
  lines.push('');
  lines.push(`> **遵循標準：** ISO/IEC/IEEE 29148  `);
  lines.push(`> **文件版本：** ${overview.version || '1.0.0'}  `);
  lines.push(`> **文件狀態：** ${overview.status}  `);
  lines.push(`> **作者 / 團隊：** ${overview.author || '—'}  `);
  lines.push(`> **最後更新：** ${overview.updatedAt || '—'}`);
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push('## 1. Introduction（引言）');
  lines.push('');
  lines.push('### 1.1 Purpose（目的）');
  lines.push(overview.purpose || '_尚未填寫_');
  lines.push('');
  lines.push('### 1.2 Scope（系統範圍）');
  lines.push(formatMarkdownList(overview.scope, '_尚未填寫_'));
  lines.push('');
  lines.push('### 1.3 Intended Audience（目標讀者與使用方式）');
  lines.push(formatMarkdownList(overview.intendedAudience, '_尚未填寫_'));
  lines.push('');
  lines.push('### 1.4 Definitions, Acronyms, and Abbreviations（專有名詞與縮寫）');
  lines.push(formatMarkdownList(overview.definitionsAndAcronyms, '_無特殊名詞定義_'));
  lines.push('');
  lines.push('## 2. Overall Description（整體描述）');
  lines.push('');
  lines.push('### 2.1 Product Perspective（產品定位與系統邊界）');
  lines.push(overview.productPerspective || '_尚未填寫_');
  lines.push('');
  lines.push('### 2.2 User Classes and Characteristics（使用者分類與特性）');
  lines.push(formatMarkdownList(overview.userClasses, '_尚未填寫_', true));
  lines.push('');
  lines.push('### 2.3 Operating Environment（運行環境）');
  lines.push(formatMarkdownList(overview.operatingEnvironment, '_尚未填寫_'));
  lines.push('');
  lines.push('### 2.4 Design and Implementation Constraints & External Interfaces（設計限制與外部介面）');
  lines.push(formatMarkdownList(overview.constraintsAndInterfaces, '_尚未填寫_'));
  lines.push('');
  lines.push('### 2.5 Assumptions and Dependencies（假設與相依性）');
  lines.push(formatMarkdownList(overview.assumptionsAndDependencies, '_尚未填寫_'));
  lines.push('');
  lines.push('## 3. Specific Requirements（具體需求清單）');
  lines.push('');
  lines.push('需求依需求模組分節。需求模組是規格上的功能分群，編號為「模組代碼-流水號」。它與 SDS 的設計模組各自獨立。');
  lines.push('');

  if (requirements.length === 0 && (project.srsModules ?? []).length === 0) {
    lines.push('_尚未建立任何具體需求項目。_');
  } else {
    const groups = groupRequirementsBySrsModule(project.srsModules ?? [], requirements);
    groups.forEach((group, index) => {
      const heading = group.module
        ? `${group.module.moduleId} ${group.module.name.trim() || '未命名模組'}`
        : '未分組';
      lines.push(`### 3.${index + 1} ${heading}`);
      lines.push('');
      if (group.module?.description.trim()) {
        lines.push(group.module.description.trim());
        lines.push('');
      }
      if (group.reqs.length === 0) {
        lines.push('_此需求模組尚無需求。_');
        lines.push('');
        return;
      }
      lines.push('| Req ID | 分類 | 優先級 | 需求標題 | 需求詳細描述 | 驗收條件 (Acceptance Criteria) | 測試案例 ID |');
      lines.push('| :--- | :--- | :--- | :--- | :--- | :--- | :--- |');
      for (const req of group.reqs) {
        lines.push(
          `| **${sanitizeTableCell(req.reqId)}** | ${sanitizeTableCell(req.category)} | ${sanitizeTableCell(req.priority)} | ${sanitizeTableCell(req.title)} | ${sanitizeTableCell(req.description)} | ${formatTableList(req.acceptanceCriteria, true)} | ${formatTableList(req.testCaseIds, false, true)} |`
        );
      }
      lines.push('');
      for (const req of group.reqs) {
        const retired = req.retiredReqIds
          .split(/\r?\n/)
          .map((item) => item.trim())
          .filter(Boolean);
        if (retired.length === 0) continue;
        lines.push(`- \`${req.reqId}\` 已退役編號：${retired.map((item) => `\`${item}\``).join('、')}`);
      }
      lines.push('');
    });
  }

  lines.push('');
  return lines.join('\n');
}

export function generateMermaidClassDiagram(designs: DesignClassMapping[]): string {
  if (designs.length === 0) return '';

  // Deduplicate classes by className while merging methods/attributes if repeated across requirements
  const classMap = new Map<
    string,
    {
      className: string;
      layer: string;
      attributes: Set<string>;
      methods: Set<string>;
      dependencies: Set<string>;
    }
  >();

  for (const d of designs) {
    const rawName = d.className.trim();
    if (!rawName) continue;
    const key = sanitizeMermaidId(rawName);
    if (!classMap.has(key)) {
      classMap.set(key, {
        className: key,
        layer: d.layer,
        attributes: new Set(),
        methods: new Set(),
        dependencies: new Set(),
      });
    }
    const entry = classMap.get(key)!;
    for (const attr of splitItems(d.attributes, false)) {
      entry.attributes.add(attr);
    }
    for (const m of splitItems(d.methods, false)) {
      entry.methods.add(m);
    }
    for (const dep of splitItems(d.dependencies, true)) {
      entry.dependencies.add(sanitizeMermaidId(dep));
    }
  }

  if (classMap.size === 0) return '';

  const lines: string[] = ['```mermaid', 'classDiagram'];
  for (const [, cls] of classMap) {
    lines.push(`    class ${cls.className} {`);
    lines.push(`        <<${cls.layer}>>`);
    for (const attr of cls.attributes) {
      lines.push(`        ${attr}`);
    }
    for (const method of cls.methods) {
      lines.push(`        ${method}`);
    }
    lines.push('    }');
  }

  for (const [, cls] of classMap) {
    for (const dep of cls.dependencies) {
      if (dep !== cls.className) {
        lines.push(`    ${cls.className} --> ${dep}`);
      }
    }
  }

  lines.push('```');
  return lines.join('\n');
}

export function generateSdsMarkdown(project: SpecProject): string {
  const { overview, requirements, designs, sdsNotes } = project;
  const reqByUid = new Map<string, RequirementItem>(requirements.map((r) => [r.uid, r]));
  const lines: string[] = [];

  lines.push(`# Software Design Specification (SDS): ${overview.projectName || '未命名專案'}`);
  lines.push('');
  lines.push(`> **文件版本：** ${overview.version || '1.0.0'}  `);
  lines.push(`> **文件狀態：** ${overview.status}  `);
  lines.push(`> **作者 / 團隊：** ${overview.author || '—'}  `);
  lines.push(`> **最後更新：** ${overview.updatedAt || '—'}`);
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push('## 1. Architectural Overview（系統架構總覽）');
  lines.push('');
  lines.push(sdsNotes.architectureSummary || '_尚未填寫系統架構說明_');
  lines.push('');

  // Group designs by moduleName
  const modulesMap = new Map<string, DesignClassMapping[]>();
  for (const d of designs) {
    const mod = d.moduleName.trim() || 'DefaultModule';
    if (!modulesMap.has(mod)) {
      modulesMap.set(mod, []);
    }
    modulesMap.get(mod)!.push(d);
  }

  lines.push('## 2. Module Decomposition（設計模組拆解）');
  lines.push('');
  lines.push('以下是技術架構上的設計模組。名稱與代碼都不必和 SRS 需求模組相同，一條需求也可以對到多個設計模組。');
  lines.push('');
  if (modulesMap.size === 0) {
    lines.push('_尚未建立任何設計模組與類別對應。_');
  } else {
    let idx = 1;
    for (const [modName, items] of modulesMap) {
      const classNames = Array.from(new Set(items.map((i) => i.className.trim()).filter(Boolean)));
      lines.push(`${idx}. **\`${modName}\`**：包含 ${classNames.length > 0 ? classNames.map((c) => `\`${c}\``).join(', ') : '（尚未命名類別）'}`);
      idx++;
    }
  }
  lines.push('');

  const mermaidDiagram = generateMermaidClassDiagram(designs);
  if (mermaidDiagram) {
    lines.push('### 2.1 Class Diagram（類別相依關聯圖）');
    lines.push('');
    lines.push(mermaidDiagram);
    lines.push('');
  }

  lines.push('## 3. Detailed Module & Class Design（模組與類別詳細設計）');
  lines.push('');

  if (modulesMap.size === 0) {
    lines.push('_尚無類別詳細設計資料。_');
  } else {
    let modIdx = 1;
    for (const [modName, items] of modulesMap) {
      lines.push(`### 3.${modIdx} Module: \`${modName}\``);
      lines.push('');
      for (const item of items) {
        const linkedReq = reqByUid.get(item.linkedReqUid);
        const reqLabel = linkedReq ? `\`${linkedReq.reqId}\` ${linkedReq.title}` : '未關聯需求';
        lines.push(`#### Class: \`${item.className || 'UnnamedClass'}\` (${item.layer})`);
        lines.push(`- **對應需求：** ${reqLabel}`);
        lines.push(`- **實作狀態：** ${item.status}`);
        lines.push(`- **職責說明：** ${item.responsibility || '—'}`);

        const deps = splitItems(item.dependencies, true);
        if (deps.length > 0) {
          lines.push(`- **相依元件：** ${deps.map((s) => `\`${s}\``).join(', ')}`);
        }

        const attrs = splitItems(item.attributes, false);
        if (attrs.length > 0) {
          lines.push('- **屬性 (Attributes)：**');
          for (const attr of attrs) {
            lines.push(`  - \`${attr}\``);
          }
        }

        const methods = splitItems(item.methods, false);
        if (methods.length > 0) {
          lines.push('- **方法簽章 (Methods)：**');
          for (const m of methods) {
            lines.push(`  - \`${m}\``);
          }
        }

        const notes = splitItems(item.notes, false);
        if (notes.length === 1) {
          lines.push(`- **邊界條件 / 備註：** ${notes[0]}`);
        } else if (notes.length > 1) {
          lines.push('- **邊界條件 / 備註：**');
          for (const note of notes) {
            lines.push(`  - ${note}`);
          }
        }
        lines.push('');
      }
      modIdx++;
    }
  }

  lines.push('## 4. Data Models & Schema（資料模型設計）');
  lines.push('');
  lines.push(...formatDataModelSection(sdsNotes));
  lines.push('');

  lines.push('## 5. Error Handling & Edge Cases（錯誤處理策略）');
  lines.push('');
  lines.push(formatMarkdownList(sdsNotes.errorHandlingStrategy, '_尚未填寫全域錯誤處理策略_'));
  lines.push('');

  return lines.join('\n');
}

export function generateRtmMarkdown(project: SpecProject): string {
  const { overview, requirements, designs } = project;
  const lines: string[] = [];

  const totalReqs = requirements.length;
  const mappedReqsCount = requirements.filter((r) =>
    designs.some((d) => d.linkedReqUid === r.uid && d.className.trim() !== '')
  ).length;
  const testedReqsCount = requirements.filter((r) => r.testCaseIds.trim() !== '').length;
  const coveragePct = totalReqs > 0 ? Math.round((mappedReqsCount / totalReqs) * 100) : 0;

  lines.push(`# Requirements Traceability Matrix (RTM): ${overview.projectName || '未命名專案'}`);
  lines.push('');
  lines.push(`> **文件版本：** ${overview.version || '1.0.0'}  `);
  lines.push(`> **最後更新：** ${overview.updatedAt || '—'}`);
  lines.push('');
  lines.push('## 追蹤覆蓋率摘要 (Coverage Summary)');
  lines.push('');
  lines.push(`- **需求總數：** ${totalReqs}`);
  lines.push(`- **已完成設計對應：** ${mappedReqsCount} / ${totalReqs} (${coveragePct}%)`);
  lines.push(`- **已標註測試案例：** ${testedReqsCount} / ${totalReqs}`);
  lines.push('');
  lines.push('## 需求追蹤矩陣 (Traceability Matrix)');
  lines.push('');

  if (requirements.length === 0) {
    lines.push('_目前無任何需求項目。_');
  } else {
    lines.push('| Req ID | 需求模組 | 分類 | 優先級 | 需求名稱 | 設計模組 | 對應類別與方法 (Class & Methods) | 測試案例 ID | 實作狀態 |');
    lines.push('| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |');

    for (const req of requirements) {
      const linked = designs.filter((d) => d.linkedReqUid === req.uid);
      const tcFormatted = formatTableList(req.testCaseIds, false, true);
      const reqModule = sanitizeTableCell(srsModuleLabel(project.srsModules ?? [], req.moduleUid));
      if (linked.length === 0) {
        lines.push(
          `| **${sanitizeTableCell(req.reqId)}** | ${reqModule} | ${req.category} | ${req.priority} | ${sanitizeTableCell(req.title)} | _未對應_ | _待補充設計_ | ${tcFormatted} | Unmapped |`
        );
      } else {
        const modules = Array.from(new Set(linked.map((l) => l.moduleName.trim() || 'DefaultModule'))).join('<br>');
        const classesDetail = linked
          .map((l) => {
            const firstMethod = splitItems(l.methods, false)[0];
            return `\`${l.className || 'Unnamed'}\`${firstMethod ? ` (${firstMethod})` : ''}`;
          })
          .join('<br>');
        const statuses = Array.from(new Set(linked.map((l) => l.status))).join(' / ');
        lines.push(
          `| **${sanitizeTableCell(req.reqId)}** | ${reqModule} | ${req.category} | ${req.priority} | ${sanitizeTableCell(req.title)} | ${modules} | ${classesDetail} | ${tcFormatted} | ${statuses} |`
        );
      }
    }
  }

  lines.push('');
  return lines.join('\n');
}

export function generateCombinedMarkdown(project: SpecProject): string {
  const srs = generateSrsMarkdown(project);
  const sds = generateSdsMarkdown(project);
  const rtm = generateRtmMarkdown(project);

  return [
    `# 工程規格與追蹤總覽：${project.overview.projectName || '未命名專案'}`,
    '',
    '## 目錄',
    '1. [Part I — 需求規格書 (SRS)](#part-i--需求規格書-srs)',
    '2. [Part II — 設計規格書 (SDS)](#part-ii--設計規格書-sds)',
    '3. [Part III — 需求追蹤矩陣 (RTM)](#part-iii--需求追蹤矩陣-rtm)',
    '',
    '---',
    '',
    '## Part I — 需求規格書 (SRS)',
    '',
    srs,
    '',
    '---',
    '',
    '## Part II — 設計規格書 (SDS)',
    '',
    sds,
    '',
    '---',
    '',
    '## Part III — 需求追蹤矩陣 (RTM)',
    '',
    rtm,
  ].join('\n');
}
