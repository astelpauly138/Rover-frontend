import { FileText, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { glassCardStyle } from '../../styles/glass';
import type { OutputDocument, OutputDocumentType } from '../../types/project-studio';

interface OutputDocumentCardProps {
  document: OutputDocument;
  selected: boolean;
  onToggle: (id: OutputDocumentType) => void;
  generationStatus?: 'pending' | 'generating' | 'complete' | 'error';
}

export function OutputDocumentCard({
  document,
  selected,
  onToggle,
  generationStatus,
}: OutputDocumentCardProps) {
  const isGenerating = generationStatus === 'generating';
  const isComplete = generationStatus === 'complete';
  const isError = generationStatus === 'error';

  return (
    <div
      onClick={() => onToggle(document.id)}
      className="rounded-2xl p-4 flex flex-col gap-3 cursor-pointer transition-all"
      style={{
        ...glassCardStyle,
        border: selected
          ? '1px solid #ff6b35'
          : '1px solid var(--rover-glass-border)',
        background: selected ? 'rgba(255,107,53,0.06)' : 'var(--rover-glass)',
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLDivElement).style.filter = 'var(--rover-card-hover)';
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLDivElement).style.filter = 'none';
      }}
    >
      {/* Top row: checkbox + status icon */}
      <div className="flex items-start justify-between gap-2">
        {/* Checkbox */}
        <div
          className="w-4 h-4 rounded flex items-center justify-center shrink-0 mt-0.5 transition-colors"
          style={{
            background: selected ? '#ff6b35' : 'transparent',
            border: selected ? '1.5px solid #ff6b35' : '1.5px solid var(--rover-text-tertiary)',
          }}
        >
          {selected && (
            <svg width="9" height="7" viewBox="0 0 9 7" fill="none">
              <path
                d="M1 3.5L3.5 6L8 1"
                stroke="white"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </div>

        {/* Status indicator */}
        {generationStatus && (
          <div className="shrink-0">
            {isGenerating && (
              <Loader2
                size={16}
                className="animate-spin"
                style={{ color: '#ff6b35' }}
              />
            )}
            {isComplete && (
              <CheckCircle2
                size={16}
                style={{ color: 'var(--rover-stock-green)' }}
              />
            )}
            {isError && (
              <XCircle size={16} style={{ color: 'var(--rover-stock-red)' }} />
            )}
            {generationStatus === 'pending' && (
              <div
                className="w-3 h-3 rounded-full"
                style={{ background: 'var(--rover-text-tertiary)' }}
              />
            )}
          </div>
        )}
      </div>

      {/* Icon + name */}
      <div className="flex items-center gap-2">
        <div
          className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: selected ? 'rgba(255,107,53,0.15)' : 'var(--rover-surface)' }}
        >
          <FileText size={14} style={{ color: selected ? '#ff6b35' : 'var(--rover-text-tertiary)' }} />
        </div>
        <p
          className="text-[13px] font-semibold leading-tight"
          style={{ color: 'var(--rover-text)' }}
        >
          {document.name}
        </p>
      </div>

      {/* Description */}
      <p className="text-[11px] leading-relaxed" style={{ color: 'var(--rover-text-secondary)' }}>
        {document.description}
      </p>

      {/* Estimated time badge */}
      <div>
        <span
          className="text-[10px] px-2 py-0.5 rounded-full font-medium"
          style={{ background: 'rgba(255,107,53,0.12)', color: '#ff6b35' }}
        >
          ~{document.estimatedTime}
        </span>
      </div>
    </div>
  );
}
