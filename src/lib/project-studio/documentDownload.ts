// ============================================================
// Document Download Utilities
// Generates properly named .md files for individual or bulk download.
// Filename format: {ProjectTag|ProjectName} - {DocumentTitle} v{N} {YYYY-MM-DD}
// ============================================================

import type { Project, ProjectDocument } from '../../types/project-studio';

// ── Helpers ──────────────────────────────────────────────────────────────────

/** Strip characters that are illegal in filenames */
function safeName(s: string): string {
  return s.replace(/[<>:"/\\|?*\r\n]/g, '-').replace(/\s+/g, ' ').trim();
}

/** Format an ISO date string to DD-MMM-YYYY (e.g. 15-Apr-2025) */
function fmtDate(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
          .replace(/ /g, '-');
}

/** Format an ISO date string to YYYY-MM-DD for use in the filename */
function fmtDateShort(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  return d.toISOString().slice(0, 10);
}

// ── File name builder ─────────────────────────────────────────────────────────

export function buildFileName(doc: ProjectDocument, project: Project): string {
  const tag  = safeName(project.referenceTag?.trim() || project.name.trim());
  const title = safeName(doc.title);
  const ver  = `v${doc.version ?? 1}`;
  const date = fmtDateShort(doc.generatedAt ?? doc.createdAt);
  return `${tag} - ${title} ${ver} ${date}.md`;
}

// ── Markdown document header ──────────────────────────────────────────────────

function buildHeader(doc: ProjectDocument, project: Project): string {
  const projectRef   = project.referenceTag?.trim() || '—';
  const client       = project.clientName?.trim()   || '—';
  const company      = project.companyName?.trim()  || '—';
  const location     = project.location?.trim()     || '—';
  const generatedDate = fmtDate(doc.generatedAt ?? doc.createdAt);
  const version      = `Rev ${String.fromCharCode(64 + (doc.version ?? 1))}`; // v1=RevA, v2=RevB

  return [
    `<!-- Rover IQ — Auto-generated engineering document -->`,
    ``,
    `> **Project:** ${project.name}  `,
    `> **Reference No.:** ${projectRef}  `,
    `> **Client:** ${client}  `,
    `> **Company:** ${company}  `,
    `> **Location:** ${location}  `,
    `> **Revision:** ${version}  `,
    `> **Date:** ${generatedDate}  `,
    `> **Prepared by:** Rover IQ (AI-Assisted)  `,
    ``,
    `---`,
    ``,
  ].join('\n');
}

// ── Single document download ──────────────────────────────────────────────────

export function downloadDocument(doc: ProjectDocument, project: Project): void {
  if (doc.status !== 'complete' || !doc.content) return;

  const header   = buildHeader(doc, project);
  const markdown = header + doc.content;
  const fileName = buildFileName(doc, project);

  triggerDownload(markdown, fileName, 'text/markdown;charset=utf-8');
}

// ── Bulk download ─────────────────────────────────────────────────────────────

/**
 * Downloads multiple documents one at a time with a short delay between each
 * to avoid browser popup-blocker restrictions.
 */
export function downloadDocuments(
  docs: ProjectDocument[],
  project: Project,
  onProgress?: (completed: number, total: number) => void
): void {
  const completeDocs = docs.filter((d) => d.status === 'complete' && d.content);
  const total = completeDocs.length;
  if (total === 0) return;

  completeDocs.forEach((doc, idx) => {
    setTimeout(() => {
      downloadDocument(doc, project);
      onProgress?.(idx + 1, total);
    }, idx * 350); // 350ms gap to avoid browser blocking
  });
}

// ── Print / Export as PDF ─────────────────────────────────────────────────────

/**
 * Opens a beautifully styled print window so the user can save as PDF.
 * Uses the browser's native print-to-PDF — zero dependencies, perfect output.
 * The printed page includes a proper document cover header and full markdown rendering.
 */
export function printDocumentAsPdf(doc: ProjectDocument, project: Project): void {
  if (doc.status !== 'complete' || !doc.content) return;

  const projectRef  = project.referenceTag?.trim() || '—';
  const client      = project.clientName?.trim()   || '—';
  const company     = project.companyName?.trim()  || '—';
  const location    = project.location?.trim()     || '—';
  const dateStr     = fmtDate(doc.generatedAt ?? doc.createdAt);
  const version     = `Rev ${String.fromCharCode(64 + (doc.version ?? 1))}`;
  const pdfTitle    = buildFileName(doc, project).replace('.md', '');

  // Escape markdown for safe embedding in <script>
  const escapedMd  = doc.content
    .replace(/\\/g, '\\\\')
    .replace(/`/g, '\\`')
    .replace(/\$/g, '\\$');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>${pdfTitle}</title>
  <script src="https://cdn.jsdelivr.net/npm/marked/marked.min.js"><\/script>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      font-family: 'Segoe UI', Arial, sans-serif;
      font-size: 11pt;
      color: #1a1a1a;
      background: #fff;
      padding: 0;
    }

    /* ── Cover / Header ── */
    .doc-cover {
      padding: 32px 48px 24px;
      border-bottom: 3px solid #ff6b35;
      margin-bottom: 32px;
    }
    .doc-cover-logo {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 20px;
    }
    .doc-cover-logo .logo-circle {
      width: 36px; height: 36px;
      background: #ff6b35;
      border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      color: #fff; font-weight: 900; font-size: 18px;
    }
    .doc-cover-logo .app-name {
      font-size: 13pt; font-weight: 700; color: #ff6b35; letter-spacing: -0.3px;
    }
    .doc-cover h1 {
      font-size: 20pt;
      font-weight: 800;
      color: #111;
      margin-bottom: 20px;
      letter-spacing: -0.5px;
      line-height: 1.2;
    }
    .meta-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 10pt;
    }
    .meta-table td {
      padding: 5px 12px 5px 0;
      vertical-align: top;
    }
    .meta-table td:first-child {
      font-weight: 700;
      color: #555;
      width: 130px;
      white-space: nowrap;
    }
    .meta-table td:last-child { color: #1a1a1a; }

    /* ── Content area ── */
    .doc-body {
      padding: 0 48px 48px;
    }

    /* ── Typography ── */
    h1 { font-size: 18pt; font-weight: 800; margin: 24px 0 10px; color: #111;
         border-bottom: 2px solid #ff6b35; padding-bottom: 6px; }
    h2 { font-size: 14pt; font-weight: 700; margin: 20px 0 8px; color: #1a1a1a;
         border-bottom: 1px solid #e0e0e0; padding-bottom: 4px; }
    h3 { font-size: 12pt; font-weight: 700; margin: 16px 0 6px; color: #ff6b35; }
    h4 { font-size: 11pt; font-weight: 600; margin: 12px 0 4px; color: #333; }
    p  { margin: 0 0 10px; line-height: 1.7; }
    ul, ol { margin: 0 0 10px 20px; }
    li { margin-bottom: 4px; line-height: 1.6; }
    strong { font-weight: 700; }
    em { font-style: italic; color: #444; }
    code {
      background: #f4f4f4; border: 1px solid #e0e0e0;
      border-radius: 3px; padding: 1px 5px;
      font-family: 'Consolas', 'Courier New', monospace;
      font-size: 9.5pt; color: #c7410a;
    }
    pre {
      background: #f8f8f8; border: 1px solid #e0e0e0;
      border-radius: 6px; padding: 12px 16px;
      overflow-x: auto; margin-bottom: 12px;
    }
    pre code { background: none; border: none; padding: 0; color: #333; }
    hr { border: none; border-top: 1px solid #e0e0e0; margin: 16px 0; }
    blockquote {
      border-left: 3px solid #ff6b35; background: #fff8f5;
      padding: 10px 16px; margin: 0 0 12px; border-radius: 0 6px 6px 0;
    }
    blockquote p { margin: 0; color: #444; font-size: 10.5pt; }

    /* ── Tables ── */
    table {
      width: 100%; border-collapse: collapse;
      margin-bottom: 14px; font-size: 10pt;
    }
    thead { background: #fff3ee; }
    th {
      padding: 8px 12px; text-align: left;
      font-weight: 700; color: #c7410a;
      font-size: 9pt; text-transform: uppercase; letter-spacing: 0.04em;
      border: 1px solid #e8c9bc;
    }
    td {
      padding: 7px 12px; border: 1px solid #ebebeb;
      vertical-align: top; line-height: 1.5;
    }
    tr:nth-child(even) td { background: #fafafa; }

    /* ── Print rules ── */
    @media print {
      @page {
        size: A4;
        margin: 18mm 20mm 20mm;
      }
      body { padding: 0; }
      .doc-cover { page-break-after: avoid; }
      h1, h2, h3 { page-break-after: avoid; }
      table, pre, blockquote { page-break-inside: avoid; }
      .no-print { display: none !important; }

      /* Running footer */
      @page {
        @bottom-center {
          content: "${pdfTitle} — Page " counter(page) " of " counter(pages);
          font-size: 8pt; color: #999;
        }
      }
    }

    /* ── Print button (hidden when printing) ── */
    .print-bar {
      position: fixed; top: 0; left: 0; right: 0; z-index: 999;
      background: #ff6b35; color: #fff;
      display: flex; align-items: center; justify-content: space-between;
      padding: 10px 24px; font-size: 12pt;
      box-shadow: 0 2px 8px rgba(0,0,0,0.15);
    }
    .print-bar button {
      background: #fff; color: #ff6b35;
      border: none; border-radius: 6px;
      padding: 8px 20px; font-size: 11pt; font-weight: 700;
      cursor: pointer;
    }
    .print-bar button:hover { background: #fff3ee; }
    body { padding-top: 52px; }
    @media print { .print-bar { display: none !important; } body { padding-top: 0; } }
  </style>
</head>
<body>

  <!-- Print toolbar -->
  <div class="print-bar no-print">
    <span>📄 ${pdfTitle}</span>
    <button onclick="window.print()">⬇ Save as PDF</button>
  </div>

  <!-- Document cover -->
  <div class="doc-cover">
    <div class="doc-cover-logo">
      <div class="logo-circle">R</div>
      <span class="app-name">Rover IQ</span>
    </div>
    <h1>${doc.title}</h1>
    <table class="meta-table">
      <tr><td>Project</td><td>${project.name}</td></tr>
      <tr><td>Reference No.</td><td>${projectRef}</td></tr>
      <tr><td>Client</td><td>${client}</td></tr>
      <tr><td>Company</td><td>${company}</td></tr>
      <tr><td>Location</td><td>${location}</td></tr>
      <tr><td>Revision</td><td>${version}</td></tr>
      <tr><td>Date</td><td>${dateStr}</td></tr>
      <tr><td>Prepared by</td><td>Rover IQ (AI-Assisted Engineering Document)</td></tr>
    </table>
  </div>

  <!-- Rendered markdown body -->
  <div class="doc-body" id="content"></div>

  <script>
    const md = \`${escapedMd}\`;
    marked.setOptions({ gfm: true, breaks: false });
    document.getElementById('content').innerHTML = marked.parse(md);
    // Auto-trigger print dialog after a short render delay
    setTimeout(() => window.print(), 800);
  <\/script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url  = URL.createObjectURL(blob);
  const win  = window.open(url, '_blank');
  if (!win) {
    // Popup blocked — fall back to navigating current tab
    window.location.href = url;
  }
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

// ── Browser download trigger ──────────────────────────────────────────────────

function triggerDownload(content: string, fileName: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 100);
}
