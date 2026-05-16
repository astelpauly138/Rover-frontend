import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, XCircle, Loader2, Clock, FolderOpen, Timer } from 'lucide-react';
import { glassCardStyle } from '../../styles/glass';
import type { OutputDocumentType } from '../../types/project-studio';

// ── UAE-standard document labels ─────────────────────────────────────────────
const DOC_LABELS: Record<OutputDocumentType, string> = {
  BOQ                      : 'Bill of Quantities (BOQ)',
  CONTROL_PHILOSOPHY       : 'Control Philosophy Document (CPD)',
  SYSTEM_ARCHITECTURE      : 'System Architecture Document (SAD)',
  SLD                      : 'Single Line Diagram Description',
  FLOWCHARTS               : 'Process Flowcharts',
  IO_LIST                  : 'I/O List',
  WIRING_SCHEMATICS        : 'Wiring Schematics Description',
  SDS                      : 'Functional Design Specification (FDS)',
  PID_CHECKLIST            : 'P&ID Review Checklist',
  INSTRUMENT_INDEX         : 'Instrument Index',
  CABLE_SCHEDULE           : 'Cable Schedule',
  NETWORK_ARCHITECTURE     : 'Network Architecture Diagram (NAD)',
  ALARM_EVENT_LIST         : 'Alarm Management Philosophy & Register',
  RISK_ASSESSMENT          : 'Risk Assessment & HAZOP Study',
  FAT_DOCUMENT             : 'Factory Acceptance Test (FAT) Procedure',
  SAT_CHECKLIST            : 'Site Acceptance Test (SAT) & Commissioning Procedure',
  OM_MANUAL                : 'Operation & Maintenance Manual (O&M)',
  FSRS                     : 'Functional Safety Requirements Specification (FSRS)',
  CYBERSECURITY_ASSESSMENT : 'Cybersecurity Assessment (IEC 62443)',
  TRAINING_MATERIALS       : 'Training Materials',
};

function fmtSec(s: number): string {
  if (s <= 0) return '0s';
  if (s < 60)  return `${Math.round(s)}s`;
  const m = Math.floor(s / 60), r = Math.round(s % 60);
  return r > 0 ? `${m}m ${r}s` : `${m}m`;
}

// ── Props ─────────────────────────────────────────────────────────────────────
interface GenerationProgressScreenProps {
  selectedOutputs  : OutputDocumentType[];
  generationStatus : Map<OutputDocumentType, 'pending' | 'generating' | 'complete' | 'error'>;
  /** Real per-document progress 0-100 fed from the streaming token count */
  docProgress      : Map<OutputDocumentType, number>;
  onComplete       : () => void;
}

// ── Component ─────────────────────────────────────────────────────────────────
export function GenerationProgressScreen({
  selectedOutputs,
  generationStatus,
  docProgress,
  onComplete,
}: GenerationProgressScreenProps) {
  // Track wall-clock start time per doc for ETA calculation
  const startTimesRef = useRef<Map<OutputDocumentType, number>>(new Map());
  const endTimesRef   = useRef<Map<OutputDocumentType, number>>(new Map());
  const [tick, setTick] = useState(0);

  // Record timestamps on status change
  useEffect(() => {
    const now = Date.now();
    selectedOutputs.forEach((id) => {
      const s = generationStatus.get(id);
      if (s === 'generating' && !startTimesRef.current.has(id))
        startTimesRef.current.set(id, now);
      if ((s === 'complete' || s === 'error') && !endTimesRef.current.has(id))
        endTimesRef.current.set(id, now);
    });
  }, [generationStatus, selectedOutputs]);

  // Tick while any doc is generating (for ETA countdown)
  useEffect(() => {
    const active = selectedOutputs.some((id) => generationStatus.get(id) === 'generating');
    if (!active) return;
    const id = setInterval(() => setTick((t) => t + 1), 500);
    return () => clearInterval(id);
  }, [generationStatus, selectedOutputs]);

  // Derived counts
  const total         = selectedOutputs.length;
  const completeCount = selectedOutputs.filter((id) => generationStatus.get(id) === 'complete').length;
  const errorCount    = selectedOutputs.filter((id) => generationStatus.get(id) === 'error').length;
  const finishedCount = completeCount + errorCount;
  const allDone       = finishedCount === total && total > 0;
  const overallPct    = total > 0 ? (finishedCount / total) * 100 : 0;

  // Average seconds per completed doc
  const completedDurs: number[] = [];
  selectedOutputs.forEach((id) => {
    const s = generationStatus.get(id);
    if ((s === 'complete' || s === 'error') &&
        startTimesRef.current.has(id) && endTimesRef.current.has(id)) {
      completedDurs.push(
        (endTimesRef.current.get(id)! - startTimesRef.current.get(id)!) / 1000
      );
    }
  });
  const avgSec = completedDurs.length > 0
    ? completedDurs.reduce((a, b) => a + b, 0) / completedDurs.length
    : 35;

  // Overall ETA
  const nowMs = Date.now();
  let etaSec: number | null = null;
  if (!allDone) {
    const remaining  = total - finishedCount;
    const genId      = selectedOutputs.find((id) => generationStatus.get(id) === 'generating');
    const elapsedCur = genId && startTimesRef.current.has(genId)
      ? (nowMs - startTimesRef.current.get(genId)!) / 1000
      : 0;
    etaSec = Math.max(0, remaining * avgSec - elapsedCur);
  }

  // Suppress unused tick warning
  void tick;

  return (
    <div className="flex flex-col h-full">

      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="px-6 py-5 shrink-0"
        style={{ borderBottom: '1px solid var(--rover-glass-border)' }}>
        <div className="flex items-center gap-3">
          <h2 className="text-[20px] font-bold tracking-tight"
            style={{ color: 'var(--rover-text)' }}>
            {allDone ? 'All documents generated!' : 'Generating Documents…'}
          </h2>
          {!allDone && (
            <span className="w-2 h-2 rounded-full animate-pulse"
              style={{ background: '#ff6b35' }} />
          )}
        </div>
        <p className="text-[12px] mt-1" style={{ color: 'var(--rover-text-tertiary)' }}>
          {allDone
            ? `${completeCount} of ${total} documents ready${errorCount > 0 ? ` · ${errorCount} failed` : ''}`
            : 'Keep this page open while documents are being generated.'}
        </p>
      </div>

      {/* ── Overall progress bar ──────────────────────────────────────────── */}
      <div className="px-6 pt-5 pb-3 shrink-0">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-semibold uppercase tracking-widest"
            style={{ color: 'var(--rover-text-tertiary)' }}>
            Overall Progress
          </span>
          <div className="flex items-center gap-3">
            {!allDone && etaSec !== null && (
              <span className="flex items-center gap-1 text-[11px]"
                style={{ color: 'var(--rover-text-tertiary)' }}>
                <Timer size={10} />
                ~{fmtSec(etaSec)} remaining
              </span>
            )}
            <span className="text-[12px] font-bold tabular-nums"
              style={{ color: 'var(--rover-text-secondary)' }}>
              {finishedCount}/{total}
            </span>
          </div>
        </div>

        {/* Track */}
        <div className="relative h-3 rounded-full overflow-hidden"
          style={{ background: 'rgba(255,255,255,0.07)' }}>
          <div
            className="h-full rounded-full transition-all duration-700 ease-out"
            style={{
              width     : `${overallPct}%`,
              background: allDone && errorCount === 0
                ? 'linear-gradient(90deg,#30d158,#34c759)'
                : 'linear-gradient(90deg,#ff6b35,#ff8c55)',
            }}
          />
          {!allDone && (
            <div className="absolute inset-y-0 left-0 rounded-full pointer-events-none"
              style={{
                width     : `${overallPct}%`,
                background: 'linear-gradient(90deg,transparent 0%,rgba(255,255,255,0.22) 50%,transparent 100%)',
                backgroundSize: '200% 100%',
                animation : 'shimmer 1.6s linear infinite',
              }}
            />
          )}
        </div>

        <div className="flex justify-between mt-1">
          <span className="text-[10px]" style={{ color: 'var(--rover-text-tertiary)' }}>
            {Math.round(overallPct)}%
          </span>
          {completedDurs.length > 0 && (
            <span className="text-[10px]" style={{ color: 'var(--rover-text-tertiary)' }}>
              avg {fmtSec(avgSec)}/doc
            </span>
          )}
        </div>
      </div>

      {/* ── Document list ─────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-6 pb-6 space-y-2">
        {selectedOutputs.map((docId, idx) => {
          const status = generationStatus.get(docId) ?? 'pending';
          const label  = DOC_LABELS[docId] ?? docId;
          // Use real token-based progress; for generating docs still in flight use live value
          const rawPct = docProgress.get(docId) ?? 0;
          const barPct =
            status === 'complete' ? 100 :
            status === 'error'    ? 0   :
            rawPct;

          // ETA label for the active doc
          let timeLabel = '';
          if (status === 'generating' && startTimesRef.current.has(docId)) {
            const elapsed = (nowMs - startTimesRef.current.get(docId)!) / 1000;
            const eta     = Math.max(0, avgSec - elapsed);
            timeLabel = eta > 1 ? `~${fmtSec(eta)} left` : 'Finishing…';
          } else if ((status === 'complete' || status === 'error') &&
                     startTimesRef.current.has(docId) && endTimesRef.current.has(docId)) {
            const dur = (endTimesRef.current.get(docId)! - startTimesRef.current.get(docId)!) / 1000;
            timeLabel = fmtSec(dur);
          }

          const borderColor =
            status === 'complete'   ? 'rgba(48,209,88,0.30)'   :
            status === 'error'      ? 'rgba(255,69,58,0.30)'   :
            status === 'generating' ? 'rgba(255,107,53,0.35)'  :
            'var(--rover-glass-border)';

          const textColor =
            status === 'complete'   ? 'var(--rover-text)'       :
            status === 'error'      ? 'var(--rover-stock-red)'  :
            status === 'generating' ? '#ff6b35'                 :
            'var(--rover-text-tertiary)';

          const barColor =
            status === 'complete' ? '#30d158' :
            status === 'error'    ? 'var(--rover-stock-red)' :
            '#ff6b35';

          return (
            <div key={docId} className="rounded-xl px-4 py-3"
              style={{ ...glassCardStyle, border: `1px solid ${borderColor}` }}>

              {/* Top row */}
              <div className="flex items-center gap-3">
                {/* Status icon */}
                <div className="shrink-0 w-5 h-5 flex items-center justify-center">
                  {status === 'pending'    && <Clock      size={13} style={{ color: 'var(--rover-text-tertiary)' }} />}
                  {status === 'generating' && <Loader2    size={13} className="animate-spin" style={{ color: '#ff6b35' }} />}
                  {status === 'complete'   && <CheckCircle2 size={13} style={{ color: 'var(--rover-stock-green)' }} />}
                  {status === 'error'      && <XCircle    size={13} style={{ color: 'var(--rover-stock-red)' }} />}
                </div>

                {/* Label */}
                <p className="flex-1 text-[13px] font-medium leading-snug"
                  style={{ color: textColor }}>
                  {label}
                </p>

                {/* Right: time + status badge */}
                <div className="shrink-0 flex items-center gap-2">
                  {timeLabel && (
                    <span className="flex items-center gap-0.5 text-[10px]"
                      style={{ color: status === 'generating' ? '#ff8c55' : 'var(--rover-text-tertiary)' }}>
                      {status === 'generating' && <Timer size={9} />}
                      {timeLabel}
                    </span>
                  )}
                  <span className="text-[10px] font-medium"
                    style={{ color:
                      status === 'complete'   ? 'var(--rover-stock-green)' :
                      status === 'error'      ? 'var(--rover-stock-red)'   :
                      status === 'generating' ? '#ff6b35'                  :
                      'var(--rover-text-tertiary)',
                    }}>
                    {status === 'pending'    ? 'Queued'      :
                     status === 'generating' ? 'Generating…' :
                     status === 'complete'   ? 'Complete'    : 'Failed'}
                  </span>
                </div>
              </div>

              {/* Per-doc progress bar */}
              {status !== 'error' && (
                <div className="mt-2.5">
                  <div className="h-1 rounded-full overflow-hidden"
                    style={{ background: 'rgba(255,255,255,0.07)' }}>
                    <div
                      className="h-full rounded-full"
                      style={{
                        width     : `${barPct}%`,
                        background: barColor,
                        opacity   : status === 'pending' ? 0.25 : 1,
                        transition: status === 'generating'
                          ? 'width 0.4s ease-out'   // smooth as tokens flow
                          : 'width 0.6s ease-out',  // snap to 100% on complete
                      }}
                    />
                  </div>
                  {/* % + position */}
                  <div className="flex justify-between mt-0.5">
                    <span className="text-[9px]" style={{ color: 'var(--rover-text-tertiary)' }}>
                      {status === 'complete' ? '100%' :
                       status === 'pending'  ? '—'    :
                       `${Math.round(barPct)}%`}
                    </span>
                    <span className="text-[9px]" style={{ color: 'var(--rover-text-tertiary)' }}>
                      {idx + 1} of {total}
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* ── Footer ────────────────────────────────────────────────────────── */}
      {allDone && (
        <div className="shrink-0 px-6 py-4 flex items-center justify-between gap-4"
          style={{
            borderTop       : '1px solid var(--rover-glass-border)',
            background      : 'var(--rover-glass)',
            backdropFilter  : 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
          }}>
          <p className="text-[13px]" style={{ color: 'var(--rover-text-secondary)' }}>
            {completeCount} document{completeCount !== 1 ? 's' : ''} ready to view
            {errorCount > 0 && (
              <span style={{ color: 'var(--rover-stock-red)' }}> · {errorCount} failed</span>
            )}
          </p>
          <button
            onClick={onComplete}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-[13px] font-semibold transition-all"
            style={{ background: '#ff6b35', color: '#fff' }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.background = '#ff8555')}
            onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.background = '#ff6b35')}
          >
            <FolderOpen size={14} />
            View Project
          </button>
        </div>
      )}

      {/* Shimmer keyframe */}
      <style>{`
        @keyframes shimmer {
          0%   { background-position: -200% center; }
          100% { background-position:  200% center; }
        }
      `}</style>
    </div>
  );
}
