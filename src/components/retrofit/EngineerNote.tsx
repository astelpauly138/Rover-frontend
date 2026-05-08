import { Sparkles, HardHat } from 'lucide-react';
import { glassCardStyle } from '../../styles/glass';

interface EngineerNoteProps {
  note: string;
  confidence: number;
}

export function EngineerNote({ note, confidence }: EngineerNoteProps) {
  return (
    <div className="rounded-2xl overflow-hidden" style={glassCardStyle}>
      <div
        className="px-5 py-3 flex items-center justify-between"
        style={{ borderBottom: '1px solid var(--rover-glass-border)' }}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-rover-accent/10 flex items-center justify-center">
            <HardHat size={14} className="text-rover-accent" />
          </div>
          <div>
            <h3 className="text-[13px] font-semibold" style={{ color: 'var(--rover-text)' }}>
              Senior Engineer's Note
            </h3>
            <p className="text-[11px] mt-0.5" style={{ color: 'var(--rover-text-tertiary)' }}>
              AI-generated migration advisory
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rover-accent/10">
          <Sparkles size={10} className="text-rover-accent" />
          <span className="text-[10px] font-medium text-rover-accent">Gemini</span>
        </div>
      </div>

      <div
        className="px-5 py-4"
        style={{
          background: 'linear-gradient(135deg, rgba(255, 107, 53, 0.03) 0%, transparent 100%)',
        }}
      >
        <p
          className="text-[13px] leading-relaxed"
          style={{ color: 'var(--rover-text-secondary)' }}
        >
          {note}
        </p>

        <div
          className="mt-4 pt-3 flex items-center justify-between"
          style={{ borderTop: '1px solid var(--rover-glass-border)' }}
        >
          <div className="flex items-center gap-2">
            <span className="text-[10px]" style={{ color: 'var(--rover-text-tertiary)' }}>
              Confidence
            </span>
            <div
              className="w-20 h-1 rounded-full overflow-hidden"
              style={{ background: 'var(--rover-surface)' }}
            >
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${confidence}%`,
                  background: confidence >= 80 ? '#30d158' : confidence >= 60 ? '#ffd60a' : '#ff453a',
                }}
              />
            </div>
            <span
              className="text-[11px] font-semibold tabular-nums"
              style={{ color: confidence >= 80 ? '#30d158' : confidence >= 60 ? '#ffd60a' : '#ff453a' }}
            >
              {confidence}%
            </span>
          </div>
          <span className="text-[10px]" style={{ color: 'var(--rover-text-tertiary)' }}>
            Reviewed by Rover AI · verify before procurement
          </span>
        </div>
      </div>
    </div>
  );
}
