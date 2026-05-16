// ============================================================
// PDF Viewer Modal
// Requests the PDF from the backend (/api/generate-pdf) and
// displays the returned blob in a native <iframe>.
// ============================================================

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { X, Download, Loader2, AlertCircle, RefreshCw } from 'lucide-react';
import type { ProjectDocument, Project } from '../../types/project-studio';
import type { CompanyProfile }           from '../../types/company-profile';
import { buildPdfBlobForDoc, exportDocumentAsPdf, buildPdfFileName } from '../../lib/pdfClient';

interface PdfViewerModalProps {
  doc    : ProjectDocument;
  project: Project;
  cp     : CompanyProfile;
  onClose: () => void;
}

type Phase = 'loading' | 'ready' | 'error';

export const PdfViewerModal: React.FC<PdfViewerModalProps> = ({
  doc, project, cp, onClose,
}) => {
  const [phase,     setPhase]     = useState<Phase>('loading');
  const [pdfUrl,    setPdfUrl]    = useState<string | null>(null);
  const [errorMsg,  setErrorMsg]  = useState('');
  const [dlLoading, setDlLoading] = useState(false);
  const urlRef = useRef<string | null>(null);

  const revokeUrl = () => {
    if (urlRef.current) { URL.revokeObjectURL(urlRef.current); urlRef.current = null; }
  };

  const loadPdf = useCallback(async () => {
    revokeUrl();
    setPhase('loading');
    setPdfUrl(null);
    setErrorMsg('');
    try {
      const blob     = await buildPdfBlobForDoc(doc, project, cp);
      const url      = URL.createObjectURL(blob);
      urlRef.current = url;
      setPdfUrl(url);
      setPhase('ready');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'PDF generation failed');
      setPhase('error');
    }
  }, [doc, project, cp]);

  // Generate on mount; revoke URL on unmount
  useEffect(() => {
    loadPdf();
    return () => { revokeUrl(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Escape to close
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

  const handleDownload = async () => {
    if (dlLoading) return;
    setDlLoading(true);
    try { await exportDocumentAsPdf(doc, project, cp); }
    finally { setDlLoading(false); }
  };

  return (
    <div
      role="dialog" aria-modal="true"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      style={{
        position:'fixed', inset:0, zIndex:70,
        background:'rgba(0,0,0,0.88)',
        display:'flex', alignItems:'center', justifyContent:'center',
        padding:'16px',
      }}
    >
      <div style={{
        background:'#111', border:'1px solid rgba(255,255,255,0.1)',
        borderRadius:'18px', width:'100%', maxWidth:'1000px', height:'93vh',
        display:'flex', flexDirection:'column', overflow:'hidden',
      }}>

        {/* Header */}
        <div style={{
          display:'flex', alignItems:'center', justifyContent:'space-between',
          padding:'12px 18px', borderBottom:'1px solid rgba(255,255,255,0.07)',
          background:'#0d0d0d', flexShrink:0, gap:'10px',
        }}>
          <div style={{ minWidth:0, flex:1 }}>
            <div style={{ fontSize:'14px', fontWeight:700, color:'var(--rover-text)',
                          overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
              {doc.title}
            </div>
            <div style={{ fontSize:'11px', color:'var(--rover-text-tertiary)', marginTop:'2px',
                          fontFamily:'monospace', overflow:'hidden',
                          textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
              {buildPdfFileName(doc, project)}
            </div>
          </div>

          <div style={{ display:'flex', alignItems:'center', gap:'6px', flexShrink:0 }}>
            {phase === 'error' && (
              <button onClick={loadPdf} style={ghostBtn}>
                <RefreshCw size={12} /> Retry
              </button>
            )}
            <button
              onClick={handleDownload}
              disabled={dlLoading || phase === 'loading'}
              style={{ ...primaryBtn,
                opacity: dlLoading || phase === 'loading' ? 0.55 : 1,
                cursor : dlLoading || phase === 'loading' ? 'not-allowed' : 'pointer' }}
            >
              {dlLoading
                ? <Loader2 size={13} style={{ animation:'spin 1s linear infinite' }} />
                : <Download size={13} />}
              {dlLoading ? 'Generating…' : 'Download PDF'}
            </button>
            <button onClick={onClose} title="Close (Esc)" style={closeBtn}>
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div style={{ flex:1, overflow:'hidden', position:'relative', background:'#1c1c1e' }}>

          {phase === 'loading' && (
            <Centre>
              <Loader2 size={32} color="#ff6b35"
                style={{ animation:'spin 1s linear infinite' }} />
              <p style={{ fontSize:'13px', color:'var(--rover-text-secondary)', margin:0 }}>
                Generating PDF…
              </p>
              <p style={{ fontSize:'11px', color:'var(--rover-text-tertiary)', margin:0 }}>
                Rendering document — this takes a few seconds.
              </p>
            </Centre>
          )}

          {phase === 'error' && (
            <Centre>
              <AlertCircle size={32} color="#ff453a" />
              <p style={{ fontSize:'14px', color:'#ff453a', margin:0, fontWeight:600 }}>
                PDF generation failed
              </p>
              <p style={{ fontSize:'13px', color:'var(--rover-text-secondary)',
                          margin:0, maxWidth:420, textAlign:'center' }}>
                {errorMsg}
              </p>
              <button onClick={loadPdf} style={{ ...primaryBtn, marginTop:8 }}>
                <RefreshCw size={13} /> Try Again
              </button>
            </Centre>
          )}

          {phase === 'ready' && pdfUrl && (
            <iframe
              key={pdfUrl}
              src={pdfUrl}
              title={doc.title}
              style={{ width:'100%', height:'100%', border:'none', display:'block', background:'#fff' }}
            />
          )}
        </div>
      </div>

      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
};

// ── Small helpers ─────────────────────────────────────────────────────────────

function Centre({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ position:'absolute', inset:0, display:'flex', flexDirection:'column',
                  alignItems:'center', justifyContent:'center', gap:'14px', padding:'32px' }}>
      {children}
    </div>
  );
}

const primaryBtn: React.CSSProperties = {
  display:'flex', alignItems:'center', gap:'6px',
  padding:'7px 14px', borderRadius:'8px',
  border:'1px solid rgba(255,107,53,0.35)', background:'rgba(255,107,53,0.1)',
  color:'#ff6b35', fontSize:'12px', fontWeight:600,
  cursor:'pointer', outline:'none', transition:'all 0.15s',
};
const ghostBtn: React.CSSProperties = {
  display:'flex', alignItems:'center', gap:'5px',
  padding:'7px 12px', borderRadius:'8px',
  border:'1px solid rgba(255,255,255,0.12)', background:'rgba(255,255,255,0.06)',
  color:'var(--rover-text-secondary)', fontSize:'12px', cursor:'pointer', outline:'none',
};
const closeBtn: React.CSSProperties = {
  width:'34px', height:'34px', display:'flex', alignItems:'center', justifyContent:'center',
  borderRadius:'8px', border:'1px solid rgba(255,255,255,0.08)',
  background:'transparent', color:'var(--rover-text-secondary)',
  cursor:'pointer', outline:'none',
};
