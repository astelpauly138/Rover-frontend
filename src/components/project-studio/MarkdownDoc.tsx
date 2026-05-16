// ============================================================
// MarkdownDoc — renders AI-generated engineering documents
// Uses marked for reliable GFM rendering (tables, lists, etc.)
// ============================================================

import { useMemo } from 'react';
import { Marked } from 'marked';

// One configured instance per module — avoids mutating the global marked
// singleton and works correctly with marked v18.
const _md = new Marked({ gfm: true, breaks: false });

interface MarkdownDocProps {
  content: string;
}

export function MarkdownDoc({ content }: MarkdownDocProps) {
  const html = useMemo(() => {
    try {
      const result = _md.parse(content);
      // Guard against async return (shouldn't happen without async extensions)
      if (typeof result !== 'string') return content;
      return result;
    } catch (err) {
      console.error('[MarkdownDoc] parse error:', err);
      return `<pre style="white-space:pre-wrap">${content.replace(/</g, '&lt;')}</pre>`;
    }
  }, [content]);

  return (
    <>
      <div
        className="md-doc"
        // marked output is trusted (AI-generated, not user HTML input)
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: html }}
      />

      {/* Scoped styles — only apply inside .md-doc */}
      <style>{`
        /* ── Reset ── */
        .md-doc { font-family: 'Inter', 'Segoe UI', Arial, sans-serif; font-size: 13.5px; line-height: 1.75; color: var(--rover-text); }

        /* ── Headings ── */
        .md-doc h1 {
          font-size: 20px; font-weight: 800; color: var(--rover-text);
          margin: 0 0 16px; padding-bottom: 10px;
          border-bottom: 2px solid rgba(255,107,53,0.5);
          letter-spacing: -0.3px;
        }
        .md-doc h2 {
          font-size: 16px; font-weight: 700; color: var(--rover-text);
          margin: 28px 0 10px; padding-bottom: 6px;
          border-bottom: 1px solid rgba(255,255,255,0.09);
        }
        .md-doc h3 {
          font-size: 14px; font-weight: 700; color: #ff8c55;
          margin: 20px 0 8px;
        }
        .md-doc h4 {
          font-size: 13px; font-weight: 600; color: var(--rover-text-secondary);
          margin: 16px 0 6px;
        }

        /* ── Paragraphs ── */
        .md-doc p { margin: 0 0 12px; }

        /* ── Lists ── */
        .md-doc ul, .md-doc ol { margin: 0 0 12px 22px; }
        .md-doc li { margin-bottom: 5px; line-height: 1.7; }
        .md-doc li > p { margin: 0; }

        /* ── Tables — the main fix ── */
        .md-doc table {
          width: 100%;
          border-collapse: collapse;
          margin: 0 0 18px;
          font-size: 12.5px;
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 8px;
          overflow: hidden;
        }
        .md-doc thead {
          background: rgba(255,107,53,0.12);
        }
        .md-doc th {
          padding: 10px 14px;
          text-align: left;
          font-size: 11px;
          font-weight: 700;
          color: #ff8c55;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          border-bottom: 2px solid rgba(255,107,53,0.3);
          white-space: nowrap;
        }
        .md-doc td {
          padding: 9px 14px;
          border-bottom: 1px solid rgba(255,255,255,0.06);
          vertical-align: top;
          line-height: 1.55;
          color: var(--rover-text);
        }
        .md-doc tr:last-child td { border-bottom: none; }
        .md-doc tbody tr:hover td { background: rgba(255,255,255,0.03); }

        /* ── Inline code ── */
        .md-doc code {
          background: rgba(255,107,53,0.12);
          border: 1px solid rgba(255,107,53,0.2);
          border-radius: 4px;
          padding: 1px 5px;
          font-family: 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
          font-size: 12px;
          color: #ff8c55;
        }

        /* ── Code blocks ── */
        .md-doc pre {
          background: rgba(0,0,0,0.3);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 8px;
          padding: 14px 16px;
          overflow-x: auto;
          margin: 0 0 14px;
        }
        .md-doc pre code {
          background: none; border: none; padding: 0;
          font-size: 12px; color: #e2b96f;
        }

        /* ── Blockquotes (document metadata header) ── */
        .md-doc blockquote {
          border-left: 3px solid #ff6b35;
          background: rgba(255,107,53,0.06);
          padding: 12px 18px;
          margin: 0 0 18px;
          border-radius: 0 10px 10px 0;
        }
        .md-doc blockquote p {
          margin: 0 0 4px;
          font-size: 12.5px;
          color: var(--rover-text-secondary);
        }
        .md-doc blockquote p:last-child { margin: 0; }

        /* ── HR ── */
        .md-doc hr {
          border: none;
          border-top: 1px solid rgba(255,255,255,0.09);
          margin: 20px 0;
        }

        /* ── Strong / em ── */
        .md-doc strong { font-weight: 700; color: var(--rover-text); }
        .md-doc em { font-style: italic; color: var(--rover-text-secondary); }
      `}</style>
    </>
  );
}
