// ============================================================
// PdfViewer — high-fidelity canvas-based PDF viewer.
//
// • Uses react-pdf (pdfjs-dist v5) for canvas rendering.
// • TextLayer    — text remains selectable & copyable.
// • AnnotationLayer — internal links and hyperlinks work.
// • Zoom toolbar  — in / out / fit-to-width / reset 100 %.
// • Multi-page scroll — all pages rendered in one container.
// • Aspect ratio is fully preserved (Page drives its own size).
// ============================================================

import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  type CSSProperties,
} from 'react';
import { Document, Page, pdfjs } from 'react-pdf';

// ── Layer CSS (must be imported for text selection + annotation hit areas) ────
import 'react-pdf/dist/Page/TextLayer.css';
import 'react-pdf/dist/Page/AnnotationLayer.css';

import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minus,
  Loader2,
  AlertCircle,
} from 'lucide-react';

// ── Worker ────────────────────────────────────────────────────────────────────
// Use the exact same pdfjs version that's installed (via pdfjs.version).
// Fetching from unpkg bypasses all Vite bundling/pre-optimisation issues and
// guarantees the worker script is a real worker URL, not a pre-bundled blob.
pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

// ── Constants ─────────────────────────────────────────────────────────────────
// A4 page width in PDF user units (points). Used to derive an initial scale
// that fills the viewer container horizontally.
const A4_PT_WIDTH = 595;
const ZOOM_STEP   = 0.15;
const ZOOM_MAX    = 3.0;
const ZOOM_MIN    = 0.4;
const PAGE_GAP    = 16;   // px between pages
const H_PADDING   = 48;   // total horizontal padding inside scroll area

// ── Shared button style ───────────────────────────────────────────────────────
const toolBtn: CSSProperties = {
  display        : 'flex',
  alignItems     : 'center',
  justifyContent : 'center',
  width          : '30px',
  height         : '30px',
  borderRadius   : '6px',
  border         : '1px solid rgba(255,255,255,0.10)',
  background     : 'transparent',
  color          : 'var(--rover-text-secondary)',
  cursor         : 'pointer',
  outline        : 'none',
  transition     : 'background 0.15s, color 0.15s',
  flexShrink     : 0,
};

// ── Props ─────────────────────────────────────────────────────────────────────
export interface PdfViewerProps {
  /** Object URL (created from the PDF blob). Caller owns revocation. */
  url: string;
}

// ── Component ─────────────────────────────────────────────────────────────────
export const PdfViewer: React.FC<PdfViewerProps> = ({ url }) => {
  const [numPages,    setNumPages]    = useState(0);
  const [scale,       setScale]       = useState(1.0);
  const [docError,    setDocError]    = useState<string | null>(null);
  const [docLoading,  setDocLoading]  = useState(true);
  const containerRef                  = useRef<HTMLDivElement>(null);

  // Reset state whenever the url changes (new document)
  useEffect(() => {
    setNumPages(0);
    setDocError(null);
    setDocLoading(true);
  }, [url]);

  // ── Fit-to-width helper ───────────────────────────────────────────────────
  const fitToWidth = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const available = el.clientWidth - H_PADDING;
    setScale(parseFloat(Math.max(ZOOM_MIN, available / A4_PT_WIDTH).toFixed(3)));
  }, []);

  // Fit on first render + whenever the container resizes.
  useEffect(() => {
    fitToWidth();
    const ro = new ResizeObserver(fitToWidth);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, [fitToWidth]);

  // ── Zoom handlers ─────────────────────────────────────────────────────────
  const zoomIn   = () => setScale((s) => parseFloat(Math.min(s + ZOOM_STEP, ZOOM_MAX).toFixed(3)));
  const zoomOut  = () => setScale((s) => parseFloat(Math.max(s - ZOOM_STEP, ZOOM_MIN).toFixed(3)));
  const reset100 = () => setScale(1.0);

  // ── Document callbacks ────────────────────────────────────────────────────
  const onLoadSuccess = useCallback(
    ({ numPages: n }: { numPages: number }) => {
      setNumPages(n);
      setDocLoading(false);
      setDocError(null);
    },
    [],
  );

  const onLoadError = useCallback((err: Error) => {
    console.error('[PdfViewer] document load error:', err);
    setDocError(err?.message ?? 'Failed to parse PDF');
    setDocLoading(false);
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>

      {/* ── Toolbar ──────────────────────────────────────────────────────── */}
      <div
        style={{
          display        : 'flex',
          alignItems     : 'center',
          justifyContent : 'center',
          gap            : '4px',
          padding        : '7px 16px',
          borderBottom   : '1px solid rgba(255,255,255,0.07)',
          background     : '#0e0e0e',
          flexShrink     : 0,
        }}
      >
        <ToolButton onClick={zoomOut}    title="Zoom out (-15%)"><ZoomOut   size={13} /></ToolButton>
        <ToolButton onClick={reset100}   title="Reset to 100%"> <Minus     size={13} /></ToolButton>

        <span style={{
          fontSize          : '12px',
          color             : 'var(--rover-text-secondary)',
          minWidth          : '48px',
          textAlign         : 'center',
          userSelect        : 'none',
          fontVariantNumeric: 'tabular-nums',
        }}>
          {Math.round(scale * 100)} %
        </span>

        <ToolButton onClick={zoomIn}     title="Zoom in (+15%)"> <ZoomIn    size={13} /></ToolButton>
        <ToolButton onClick={fitToWidth} title="Fit to width">   <Maximize2 size={13} /></ToolButton>

        {numPages > 0 && (
          <span style={{
            marginLeft: '14px',
            fontSize  : '11px',
            color     : 'var(--rover-text-tertiary)',
            userSelect: 'none',
          }}>
            {numPages} page{numPages !== 1 ? 's' : ''}
          </span>
        )}
      </div>

      {/* ── Scrollable page area ─────────────────────────────────────────── */}
      <div
        ref={containerRef}
        style={{
          flex      : 1,
          overflowY : 'auto',
          overflowX : 'auto',
          background: '#1c1c1e',
          padding   : `20px ${H_PADDING / 2}px 48px`,
          position  : 'relative',
        }}
      >
        {/* Inner loading overlay (while pdfjs parses pages) */}
        {docLoading && !docError && (
          <div style={{
            position      : 'absolute',
            inset         : 0,
            display       : 'flex',
            flexDirection : 'column',
            alignItems    : 'center',
            justifyContent: 'center',
            gap           : '12px',
            background    : '#1c1c1e',
            zIndex        : 5,
          }}>
            <Loader2 size={28} color="#ff6b35" style={{ animation: 'pdfSpin 1s linear infinite' }} />
            <span style={{ fontSize: '13px', color: 'var(--rover-text-secondary)' }}>
              Rendering pages…
            </span>
          </div>
        )}

        {/* Error state */}
        {docError && (
          <div style={{
            position      : 'absolute',
            inset         : 0,
            display       : 'flex',
            flexDirection : 'column',
            alignItems    : 'center',
            justifyContent: 'center',
            gap           : '12px',
            background    : '#1c1c1e',
            padding       : '32px',
            textAlign     : 'center',
          }}>
            <AlertCircle size={28} color="#ff453a" />
            <p style={{ fontSize: '14px', color: '#ff453a', margin: 0, fontWeight: 600 }}>
              Failed to render PDF
            </p>
            <p style={{ fontSize: '12px', color: 'var(--rover-text-secondary)', margin: 0, maxWidth: '380px' }}>
              {docError}
            </p>
          </div>
        )}

        <Document
          file={url}
          onLoadSuccess={onLoadSuccess}
          onLoadError={onLoadError}
          loading={null}   // handled by docLoading overlay above
          error={null}     // handled by docError overlay above
          options={{
            // Serve standard fonts & CMaps from unpkg (same CDN as worker).
            standardFontDataUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version}/standard_fonts/`,
            cMapUrl            : `https://unpkg.com/pdfjs-dist@${pdfjs.version}/cmaps/`,
            cMapPacked         : true,
          }}
        >
          {numPages > 0 && (
            <div
              style={{
                display      : 'flex',
                flexDirection: 'column',
                alignItems   : 'center',
                gap          : `${PAGE_GAP}px`,
              }}
            >
              {Array.from({ length: numPages }, (_, idx) => (
                <div
                  key={`page-${idx + 1}`}
                  style={{
                    background  : '#ffffff',
                    boxShadow   : '0 3px 20px rgba(0,0,0,0.55)',
                    borderRadius: '2px',
                    overflow    : 'hidden',
                    display     : 'inline-block',
                    lineHeight  : 0,
                  }}
                >
                  <Page
                    pageNumber={idx + 1}
                    scale={scale}
                    renderTextLayer
                    renderAnnotationLayer
                    devicePixelRatio={Math.min(window.devicePixelRatio ?? 1, 2)}
                  />
                </div>
              ))}
            </div>
          )}
        </Document>
      </div>

      <style>{PDF_VIEWER_CSS}</style>
    </div>
  );
};

// ── Sub-components ────────────────────────────────────────────────────────────

function ToolButton({
  onClick, title, children,
}: { onClick: () => void; title?: string; children: React.ReactNode }) {
  const [hover, setHover] = useState(false);
  return (
    <button
      onClick={onClick}
      title={title}
      style={{
        ...toolBtn,
        background: hover ? 'rgba(255,255,255,0.08)' : 'transparent',
        color     : hover ? 'var(--rover-text)' : 'var(--rover-text-secondary)',
      }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      {children}
    </button>
  );
}

// ── Scoped CSS ────────────────────────────────────────────────────────────────
const PDF_VIEWER_CSS = `
  @keyframes pdfSpin {
    from { transform: rotate(0deg); }
    to   { transform: rotate(360deg); }
  }

  /* ── TextLayer ─────────────────────────────────────────────────────────── */
  .react-pdf__Page__textContent {
    cursor: text;
    user-select: text;
  }
  .react-pdf__Page__textContent span,
  .react-pdf__Page__textContent br {
    cursor: text;
  }

  /* ── AnnotationLayer ───────────────────────────────────────────────────── */
  .react-pdf__Page__annotations.AnnotationLayer {
    pointer-events: auto;
  }
  .react-pdf__Page__annotations section a,
  .react-pdf__Page__annotations .linkAnnotation > a {
    cursor: pointer;
    opacity: 0;
    transition: opacity 0.15s;
  }
  .react-pdf__Page__annotations section a:hover,
  .react-pdf__Page__annotations .linkAnnotation > a:hover {
    opacity: 1;
    background: rgba(255, 107, 53, 0.15) !important;
    border: 1px solid rgba(255, 107, 53, 0.4) !important;
    border-radius: 2px;
  }

  /* ── Canvas itself ─────────────────────────────────────────────────────── */
  .react-pdf__Page__canvas {
    display: block;
    image-rendering: -webkit-optimize-contrast;
    image-rendering: crisp-edges;
  }
`;
