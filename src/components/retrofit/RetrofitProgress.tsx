import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { glassCardStyle } from '../../styles/glass';

interface RetrofitProgressProps {
  /** When true the bar animates and the status text cycles. */
  active: boolean;
}

// Status messages cycled while the /retrofit call is in flight. They're rough
// approximations of what the backend is doing — purely UX feedback, not real
// progress events.
const STATUS_MESSAGES = [
  'Looking up the original part in the catalog…',
  'Searching for the closest replacement…',
  'Comparing specifications side by side…',
  'Generating the engineer’s note…',
];

const TARGET_PROGRESS = 92; // bar caps here until the real response arrives
const TICK_MS = 350;
const STATUS_CYCLE_MS = 3500;

export function RetrofitProgress({ active }: RetrofitProgressProps) {
  const [progress, setProgress] = useState(0);
  const [statusIdx, setStatusIdx] = useState(0);
  const [visible, setVisible] = useState(false);

  // Drive the bar with an asymptotic curve so it appears to slow down toward
  // 92% — feels more truthful than linear "loading…" filler.
  useEffect(() => {
    if (active) {
      setVisible(true);
      setProgress(6);
      setStatusIdx(0);
      const tick = setInterval(() => {
        setProgress((p) => Math.min(p + (TARGET_PROGRESS - p) * 0.06, TARGET_PROGRESS));
      }, TICK_MS);
      const cycle = setInterval(() => {
        setStatusIdx((i) => (i + 1) % STATUS_MESSAGES.length);
      }, STATUS_CYCLE_MS);
      return () => {
        clearInterval(tick);
        clearInterval(cycle);
      };
    }

    // Just finished: snap to 100, then fade out after a short delay.
    if (visible) {
      setProgress(100);
      const t = setTimeout(() => {
        setVisible(false);
        setProgress(0);
      }, 350);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [active, visible]);

  if (!visible) return null;

  return (
    <div className="rounded-2xl px-5 py-3" style={glassCardStyle}>
      <div className="flex items-center gap-2.5 mb-2">
        <Loader2 size={13} className="animate-spin text-rover-accent shrink-0" />
        <span
          className="text-[12px] flex-1"
          style={{ color: 'var(--rover-text-secondary)' }}
        >
          {STATUS_MESSAGES[statusIdx]}
        </span>
        <span
          className="text-[11px] tabular-nums font-medium"
          style={{ color: 'var(--rover-text-tertiary)' }}
        >
          {Math.round(progress)}%
        </span>
      </div>
      <div
        className="h-[6px] rounded-full overflow-hidden"
        style={{ background: 'rgba(255, 255, 255, 0.08)' }}
      >
        <div
          className="h-full rounded-full"
          style={{
            width: `${progress}%`,
            background: '#ff6b35',
            boxShadow: '0 0 10px rgba(255, 107, 53, 0.7)',
            transition: 'width 0.35s ease-out',
          }}
        />
      </div>
    </div>
  );
}
