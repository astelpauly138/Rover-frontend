import { useState, useCallback, type DragEvent, type ChangeEvent } from 'react';
import { Upload, FileSpreadsheet, Check, Loader2 } from 'lucide-react';
import { glassCardStyle } from '../../styles/glass';

interface BOMUploadProps {
  onUploadComplete: () => void;
  uploadedFileName: string | null;
}

export function BOMUpload({ onUploadComplete, uploadedFileName }: BOMUploadProps) {
  const [dragActive, setDragActive] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);

  const handleFile = useCallback((file: File) => {
    const validExts = ['.csv', '.xlsx', '.xls'];
    const ok = validExts.some((ext) => file.name.toLowerCase().endsWith(ext));
    if (!ok) return;

    setAnalyzing(true);
    // Mock /analyze-bom endpoint — simulate processing delay
    setTimeout(() => {
      setAnalyzing(false);
      onUploadComplete();
    }, 1200);
  }, [onUploadComplete]);

  const handleDrag = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    else if (e.type === 'dragleave') setDragActive(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  if (uploadedFileName) {
    return (
      <div
        className="rounded-2xl px-5 py-4 flex items-center justify-between"
        style={glassCardStyle}
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-400/10 flex items-center justify-center">
            <Check size={16} className="text-emerald-400" />
          </div>
          <div>
            <p className="text-[13px] font-medium" style={{ color: 'var(--rover-text)' }}>
              {uploadedFileName}
            </p>
            <p className="text-[11px]" style={{ color: 'var(--rover-text-tertiary)' }}>
              Analysis complete · 7 parts reviewed
            </p>
          </div>
        </div>
        <button
          onClick={() => document.getElementById('bom-file-input')?.click()}
          className="text-[12px] px-3 py-1.5 rounded-full transition-colors"
          style={{ background: 'var(--rover-surface)', color: 'var(--rover-text-secondary)' }}
        >
          Replace file
        </button>
        <input
          id="bom-file-input"
          type="file"
          accept=".csv,.xlsx,.xls"
          onChange={handleChange}
          className="hidden"
        />
      </div>
    );
  }

  return (
    <div
      onDragEnter={handleDrag}
      onDragOver={handleDrag}
      onDragLeave={handleDrag}
      onDrop={handleDrop}
      className="rounded-2xl px-6 py-8 text-center transition-all duration-200"
      style={{
        ...glassCardStyle,
        borderStyle: 'dashed',
        borderColor: dragActive ? '#ff6b35' : 'var(--rover-glass-border)',
        background: dragActive
          ? 'rgba(255, 107, 53, 0.05)'
          : (glassCardStyle as React.CSSProperties).background,
      }}
    >
      {analyzing ? (
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-rover-accent/10 flex items-center justify-center">
            <Loader2 size={22} className="text-rover-accent animate-spin" />
          </div>
          <div>
            <p className="text-[14px] font-medium" style={{ color: 'var(--rover-text)' }}>
              Analyzing BOM...
            </p>
            <p className="text-[12px] mt-0.5" style={{ color: 'var(--rover-text-tertiary)' }}>
              Matching parts against vendor catalogs & lifecycle status
            </p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center transition-colors"
            style={{
              background: dragActive ? 'rgba(255, 107, 53, 0.15)' : 'var(--rover-surface)',
            }}
          >
            {dragActive ? (
              <FileSpreadsheet size={22} className="text-rover-accent" />
            ) : (
              <Upload size={22} style={{ color: 'var(--rover-text-secondary)' }} />
            )}
          </div>

          <div>
            <p className="text-[15px] font-medium" style={{ color: 'var(--rover-text)' }}>
              Drop your BOM file here
            </p>
            <p className="text-[12px] mt-1" style={{ color: 'var(--rover-text-tertiary)' }}>
              or{' '}
              <label
                htmlFor="bom-file-input"
                className="text-rover-accent font-medium cursor-pointer hover:underline"
              >
                browse to upload
              </label>{' '}
              · CSV, XLSX supported
            </p>
          </div>

          <input
            id="bom-file-input"
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleChange}
            className="hidden"
          />
        </div>
      )}
    </div>
  );
}
