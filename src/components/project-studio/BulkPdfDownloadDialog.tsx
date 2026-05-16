// ============================================================
// Bulk PDF Download Dialog
// Lets the user choose a download folder (Chrome showDirectoryPicker),
// remember the folder for the session, and toggle "always ask".
// Shows per-file progress while downloading.
// ============================================================

import React, { useState } from 'react';
import { FolderOpen, Download, X, CheckSquare, Square, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import type { ProjectDocument } from '../../types/project-studio';
import type { Project } from '../../types/project-studio';
import type { CompanyProfile } from '../../types/company-profile';
import {
  loadPdfSettings,
  savePdfSettings,
  getSessionFolderHandle,
  setSessionFolderHandle,
  pickFolder,
  downloadDocsToFolder,
} from '../../lib/pdfClient';

interface BulkPdfDownloadDialogProps {
  docs    : ProjectDocument[];
  project : Project;
  cp      : CompanyProfile;
  onClose : () => void;
}

export const BulkPdfDownloadDialog: React.FC<BulkPdfDownloadDialogProps> = ({
  docs, project, cp, onClose,
}) => {
  const settings = loadPdfSettings();

  const [alwaysAsk,       setAlwaysAsk]       = useState(settings.alwaysAsk);
  const [rememberFolder,  setRememberFolder]  = useState(settings.rememberFolder);
  const [folderHandle,    setFolderHandle]    = useState<FileSystemDirectoryHandle | null>(
    rememberFolder ? getSessionFolderHandle() : null,
  );
  const [folderName,      setFolderName]      = useState<string>(
    folderHandle?.name ?? '',
  );

  const [phase,     setPhase]     = useState<'config' | 'downloading' | 'done' | 'error'>('config');
  const [progress,  setProgress]  = useState({ done: 0, total: docs.length, current: '' });
  const [errorMsg,  setErrorMsg]  = useState('');

  // ── Pick folder ───────────────────────────────────────────────────────────
  const handlePickFolder = async () => {
    const handle = await pickFolder();
    if (!handle) return;
    setFolderHandle(handle);
    setFolderName(handle.name);
  };

  // ── Start download ────────────────────────────────────────────────────────
  const handleStart = async () => {
    // Persist settings
    savePdfSettings({ alwaysAsk, rememberFolder });
    if (rememberFolder && folderHandle) setSessionFolderHandle(folderHandle);
    else if (!rememberFolder)           setSessionFolderHandle(null);

    setPhase('downloading');

    try {
      await downloadDocsToFolder({
        docs,
        project,
        cp,
        folderHandle: folderHandle ?? undefined,
        onProgress: (done, total, current) => {
          setProgress({ done, total, current });
        },
      });
      setPhase('done');
    } catch (err: unknown) {
      setErrorMsg((err as Error).message ?? 'Download failed');
      setPhase('error');
    }
  };

  const pct = progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 75,
        background: 'rgba(0,0,0,0.88)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '20px',
      }}
      onClick={(e) => e.target === e.currentTarget && phase !== 'downloading' && onClose()}
    >
      <div
        style={{
          background: '#111',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: '18px',
          width: '100%', maxWidth: '480px',
          display: 'flex', flexDirection: 'column', overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div style={{
          padding: '18px 22px 14px',
          borderBottom: '1px solid rgba(255,255,255,0.07)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div>
            <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--rover-text)' }}>
              Download {docs.length} PDF{docs.length !== 1 ? 's' : ''}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--rover-text-tertiary)', marginTop: '2px' }}>
              {project.name}
            </div>
          </div>
          {phase !== 'downloading' && (
            <button
              onClick={onClose}
              style={{
                width: '32px', height: '32px', display: 'flex',
                alignItems: 'center', justifyContent: 'center',
                borderRadius: '8px', border: '1px solid rgba(255,255,255,0.08)',
                background: 'transparent', color: 'var(--rover-text-secondary)',
                cursor: 'pointer', outline: 'none',
              }}
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Body */}
        <div style={{ padding: '22px' }}>

          {/* ── Config phase ── */}
          {phase === 'config' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

              {/* Folder picker */}
              <div>
                <div style={{ fontSize: '11px', fontWeight: 600, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'var(--rover-text-tertiary)', marginBottom: '10px' }}>
                  Download Location
                </div>

                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <div style={{
                    flex: 1, padding: '10px 14px', borderRadius: '10px',
                    border: '1px solid rgba(255,255,255,0.1)',
                    background: 'rgba(255,255,255,0.04)',
                    fontSize: '13px',
                    color: folderName ? 'var(--rover-text)' : 'var(--rover-text-tertiary)',
                  }}>
                    {folderName || 'No folder selected — will save to Downloads'}
                  </div>
                  <button
                    onClick={handlePickFolder}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '7px',
                      padding: '10px 14px', borderRadius: '10px',
                      border: '1px solid rgba(255,255,255,0.14)',
                      background: 'rgba(255,255,255,0.06)',
                      color: 'var(--rover-text)', fontSize: '12px', fontWeight: 600,
                      cursor: 'pointer', outline: 'none', whiteSpace: 'nowrap',
                      transition: 'all 0.15s',
                    }}
                    onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.1)')}
                    onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.06)')}
                  >
                    <FolderOpen size={14} />
                    Choose Folder
                  </button>
                </div>

                <p style={{ fontSize: '11px', color: 'var(--rover-text-tertiary)', marginTop: '6px' }}>
                  Chrome / Edge only. If no folder is chosen, files download to your default Downloads folder.
                </p>
              </div>

              {/* Preferences */}
              <div style={{
                padding: '14px 16px', borderRadius: '12px',
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.08)',
                display: 'flex', flexDirection: 'column', gap: '12px',
              }}>
                <div style={{ fontSize: '11px', fontWeight: 600, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'var(--rover-text-tertiary)' }}>
                  Preferences
                </div>

                {/* Remember folder */}
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                  <button
                    onClick={() => setRememberFolder((v) => !v)}
                    style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: rememberFolder ? '#ff6b35' : 'var(--rover-text-tertiary)', display: 'flex', alignItems: 'center' }}
                  >
                    {rememberFolder ? <CheckSquare size={15} /> : <Square size={15} />}
                  </button>
                  <div>
                    <div style={{ fontSize: '13px', color: 'var(--rover-text)', fontWeight: 500 }}>
                      Remember folder for this session
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--rover-text-tertiary)' }}>
                      Reuse the chosen folder until you close the app
                    </div>
                  </div>
                </label>

                {/* Always ask */}
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                  <button
                    onClick={() => setAlwaysAsk((v) => !v)}
                    style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: alwaysAsk ? '#ff6b35' : 'var(--rover-text-tertiary)', display: 'flex', alignItems: 'center' }}
                  >
                    {alwaysAsk ? <CheckSquare size={15} /> : <Square size={15} />}
                  </button>
                  <div>
                    <div style={{ fontSize: '13px', color: 'var(--rover-text)', fontWeight: 500 }}>
                      Always show this dialog
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--rover-text-tertiary)' }}>
                      You can change this later in Settings → Company Profile
                    </div>
                  </div>
                </label>
              </div>

              {/* Document list */}
              <div>
                <div style={{ fontSize: '11px', fontWeight: 600, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'var(--rover-text-tertiary)', marginBottom: '8px' }}>
                  Documents ({docs.length})
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', maxHeight: '160px', overflowY: 'auto' }}>
                  {docs.map((d) => (
                    <div key={d.id} style={{
                      display: 'flex', alignItems: 'center', gap: '8px',
                      padding: '7px 12px', borderRadius: '8px',
                      background: 'rgba(255,255,255,0.04)',
                    }}>
                      <div style={{
                        width: '6px', height: '6px', borderRadius: '50%',
                        background: '#ff6b35', flexShrink: 0,
                      }} />
                      <span style={{ fontSize: '12px', color: 'var(--rover-text)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {d.title}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button
                  onClick={onClose}
                  style={{
                    padding: '10px 18px', borderRadius: '10px',
                    border: '1px solid rgba(255,255,255,0.1)',
                    background: 'transparent', color: 'var(--rover-text-secondary)',
                    fontSize: '13px', cursor: 'pointer', outline: 'none',
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleStart}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '8px',
                    padding: '10px 20px', borderRadius: '10px',
                    border: '1px solid rgba(255,107,53,0.4)',
                    background: 'rgba(255,107,53,0.15)',
                    color: '#ff6b35', fontSize: '13px', fontWeight: 700,
                    cursor: 'pointer', outline: 'none', transition: 'all 0.15s',
                  }}
                  onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,107,53,0.25)')}
                  onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,107,53,0.15)')}
                >
                  <Download size={14} />
                  Start Download
                </button>
              </div>
            </div>
          )}

          {/* ── Downloading phase ── */}
          {phase === 'downloading' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', alignItems: 'center', padding: '10px 0' }}>
              <Loader2 size={32} color="#ff6b35" style={{ animation: 'spin 1s linear infinite' }} />

              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--rover-text)', marginBottom: '6px' }}>
                  Generating PDFs…
                </div>
                <div style={{ fontSize: '12px', color: 'var(--rover-text-tertiary)' }}>
                  {progress.current ? `Processing: ${progress.current}` : 'Starting…'}
                </div>
              </div>

              {/* Overall progress bar */}
              <div style={{ width: '100%' }}>
                <div style={{
                  height: '6px', borderRadius: '999px',
                  background: 'rgba(255,255,255,0.08)',
                  overflow: 'hidden',
                }}>
                  <div style={{
                    height: '100%', borderRadius: '999px',
                    background: 'linear-gradient(90deg, #ff6b35, #ff9472)',
                    width: `${pct}%`,
                    transition: 'width 0.3s ease',
                  }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '6px' }}>
                  <span style={{ fontSize: '11px', color: 'var(--rover-text-tertiary)' }}>
                    {progress.done} of {progress.total}
                  </span>
                  <span style={{ fontSize: '11px', color: '#ff6b35', fontWeight: 600 }}>
                    {pct}%
                  </span>
                </div>
              </div>

              <p style={{ fontSize: '11px', color: 'var(--rover-text-tertiary)', textAlign: 'center' }}>
                Please wait — do not close this window.
              </p>
            </div>
          )}

          {/* ── Done phase ── */}
          {phase === 'done' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center', padding: '10px 0' }}>
              <CheckCircle2 size={40} color="#30d158" />
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--rover-text)', marginBottom: '6px' }}>
                  All PDFs downloaded!
                </div>
                <div style={{ fontSize: '12px', color: 'var(--rover-text-secondary)' }}>
                  {docs.length} file{docs.length !== 1 ? 's' : ''} saved
                  {folderName ? ` to "${folderName}"` : ' to your Downloads folder'}.
                </div>
              </div>
              <button
                onClick={onClose}
                style={{
                  padding: '10px 24px', borderRadius: '10px',
                  border: '1px solid rgba(48,209,88,0.3)',
                  background: 'rgba(48,209,88,0.1)',
                  color: '#30d158', fontSize: '13px', fontWeight: 700,
                  cursor: 'pointer', outline: 'none',
                }}
              >
                Done
              </button>
            </div>
          )}

          {/* ── Error phase ── */}
          {phase === 'error' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center', padding: '10px 0' }}>
              <AlertCircle size={36} color="#ff453a" />
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '15px', fontWeight: 700, color: '#ff453a', marginBottom: '6px' }}>
                  Download failed
                </div>
                <div style={{ fontSize: '12px', color: 'var(--rover-text-secondary)' }}>
                  {errorMsg}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  onClick={() => setPhase('config')}
                  style={{
                    padding: '10px 18px', borderRadius: '10px',
                    border: '1px solid rgba(255,255,255,0.1)',
                    background: 'transparent', color: 'var(--rover-text-secondary)',
                    fontSize: '13px', cursor: 'pointer', outline: 'none',
                  }}
                >
                  Try Again
                </button>
                <button
                  onClick={onClose}
                  style={{
                    padding: '10px 18px', borderRadius: '10px',
                    border: '1px solid rgba(255,69,58,0.3)',
                    background: 'rgba(255,69,58,0.1)',
                    color: '#ff453a', fontSize: '13px', cursor: 'pointer', outline: 'none',
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
};
