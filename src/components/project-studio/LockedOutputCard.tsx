import { Plus, FileText, Check } from 'lucide-react';
import { glassCardStyle } from '../../styles/glass';
import type { OutputDocument, OutputDocumentType } from '../../types/project-studio';

interface LockedOutputCardProps {
  document : OutputDocument;
  selected?: boolean;
  onAdd?   : (id: OutputDocumentType) => void;
}

/**
 * Card for a document that's not "Required" but can still be added on-demand.
 * Click to add — toggles its inclusion in the selection set.
 */
export function LockedOutputCard({ document, selected = false, onAdd }: LockedOutputCardProps) {
  const interactive = !!onAdd;

  return (
    <div
      onClick={() => onAdd?.(document.id)}
      className="rounded-2xl p-4 flex flex-col gap-3 transition-all"
      style={{
        ...glassCardStyle,
        cursor: interactive ? 'pointer' : 'default',
        border: selected
          ? '1px solid #ff6b35'
          : '1px solid var(--rover-glass-border)',
        background: selected ? 'rgba(255,107,53,0.06)' : 'var(--rover-glass)',
        opacity: 1,
      }}
    >
      {/* Top row: doc icon + name + add/check */}
      <div className="flex items-start gap-2">
        <div
          className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: selected ? 'rgba(255,107,53,0.15)' : 'var(--rover-surface)' }}
        >
          <FileText size={14} style={{ color: selected ? '#ff6b35' : 'var(--rover-text-tertiary)' }} />
        </div>
        <p
          className="text-[13px] font-semibold leading-tight flex-1 min-w-0"
          style={{ color: 'var(--rover-text)' }}
        >
          {document.name}
        </p>
        {interactive && (
          <div
            className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
            style={{
              background: selected ? '#ff6b35' : 'var(--rover-surface)',
              border: selected ? 'none' : '1px solid var(--rover-glass-border)',
              color: selected ? '#fff' : 'var(--rover-text-secondary)',
            }}
          >
            {selected ? <Check size={12} strokeWidth={3} /> : <Plus size={12} />}
          </div>
        )}
      </div>

      {/* Description */}
      <p className="text-[11px] leading-relaxed" style={{ color: 'var(--rover-text-secondary)' }}>
        {document.description}
      </p>

      {/* Estimated time */}
      <div>
        <span
          className="text-[10px] px-2 py-0.5 rounded-full font-medium"
          style={{ background: 'var(--rover-surface)', color: 'var(--rover-text-tertiary)' }}
        >
          ~{document.estimatedTime}
        </span>
      </div>
    </div>
  );
}
