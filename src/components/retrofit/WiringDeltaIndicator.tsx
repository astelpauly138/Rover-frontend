import { useState, useRef, useEffect } from 'react';
import { AlertTriangle, Check, Cable } from 'lucide-react';

interface WiringDeltaIndicatorProps {
  legacyPinCount: number;
  newPinCount: number;
  /** Compact mode renders an inline chip; default renders a stat card. */
  compact?: boolean;
}

export function WiringDeltaIndicator({
  legacyPinCount,
  newPinCount,
  compact,
}: WiringDeltaIndicatorProps) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const delta = newPinCount - legacyPinCount;
  const hasDelta = delta !== 0;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const tooltipText = hasDelta
    ? `Wiring Delta Detected: New module requires ${Math.abs(delta)} ${
        delta > 0 ? 'additional' : 'fewer'
      } connection${Math.abs(delta) === 1 ? '' : 's'}. Please verify terminal block spacing.`
    : 'Pin count unchanged — drop-in wiring compatible.';

  // Color / icon selection
  const warnColor = '#ffd60a';
  const okColor = '#30d158';
  const iconColor = hasDelta ? warnColor : okColor;
  const bgColor = hasDelta ? 'rgba(255, 214, 10, 0.12)' : 'rgba(48, 209, 88, 0.1)';
  const Icon = hasDelta ? AlertTriangle : Check;

  // Compact inline chip variant
  if (compact) {
    return (
      <div ref={wrapperRef} className="relative inline-flex">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          onMouseEnter={() => setOpen(true)}
          onMouseLeave={() => setOpen(false)}
          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium transition-transform hover:scale-105"
          style={{ background: bgColor, color: iconColor }}
          aria-label={tooltipText}
        >
          <Icon size={11} />
          <span className="tabular-nums">
            {legacyPinCount} → {newPinCount} pins
          </span>
          {hasDelta && (
            <span className="text-[10px] tabular-nums">
              ({delta > 0 ? '+' : ''}
              {delta})
            </span>
          )}
        </button>

        {open && hasDelta && (
          <div
            role="tooltip"
            className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 w-64 px-3 py-2 rounded-xl z-50 text-[11px] leading-relaxed"
            style={{
              background: 'var(--rover-surface)',
              border: '1px solid var(--rover-glass-border)',
              boxShadow: '0 8px 20px rgba(0, 0, 0, 0.35)',
              color: 'var(--rover-text-secondary)',
            }}
          >
            <div className="flex items-start gap-1.5">
              <AlertTriangle size={11} style={{ color: warnColor }} className="shrink-0 mt-0.5" />
              <span>{tooltipText}</span>
            </div>
            {/* Arrow */}
            <div
              className="absolute top-full left-1/2 -translate-x-1/2 w-2 h-2 rotate-45"
              style={{
                background: 'var(--rover-surface)',
                borderRight: '1px solid var(--rover-glass-border)',
                borderBottom: '1px solid var(--rover-glass-border)',
                marginTop: '-4px',
              }}
            />
          </div>
        )}
      </div>
    );
  }

  // Full stat card variant — sits alongside pin count
  return (
    <div ref={wrapperRef} className="relative">
      <div
        className="flex items-center gap-3 rounded-xl px-3.5 py-2.5"
        style={{ background: bgColor, border: `1px solid ${iconColor}33` }}
      >
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
          style={{ background: `${iconColor}22` }}
        >
          <Cable size={14} style={{ color: iconColor }} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] uppercase tracking-widest font-semibold" style={{ color: iconColor }}>
              {hasDelta ? 'Wiring Delta' : 'Pins Match'}
            </span>
            {hasDelta && (
              <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                onMouseEnter={() => setOpen(true)}
                onMouseLeave={() => setOpen(false)}
                aria-label="Show wiring delta details"
                className="transition-transform hover:scale-110"
              >
                <AlertTriangle size={13} style={{ color: warnColor }} />
              </button>
            )}
          </div>
          <p className="text-[13px] font-semibold tabular-nums" style={{ color: 'var(--rover-text)' }}>
            {legacyPinCount}
            <span className="opacity-40 mx-1.5">→</span>
            {newPinCount}
            <span className="text-[11px] font-normal opacity-60 ml-1">pins</span>
            {hasDelta && (
              <span
                className="ml-2 text-[11px] font-semibold tabular-nums"
                style={{ color: iconColor }}
              >
                {delta > 0 ? '+' : ''}
                {delta}
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Tooltip / popover */}
      {open && hasDelta && (
        <div
          role="tooltip"
          className="absolute top-full mt-2 left-0 w-72 px-3.5 py-3 rounded-xl z-50 text-[12px] leading-relaxed"
          style={{
            background: 'var(--rover-surface)',
            border: '1px solid var(--rover-glass-border)',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)',
            color: 'var(--rover-text-secondary)',
          }}
        >
          <div className="flex items-start gap-2">
            <AlertTriangle size={13} style={{ color: warnColor }} className="shrink-0 mt-0.5" />
            <div>
              <p className="text-[12px] font-semibold mb-1" style={{ color: warnColor }}>
                Wiring Delta Detected
              </p>
              <p>
                New module requires{' '}
                <span className="font-semibold" style={{ color: 'var(--rover-text)' }}>
                  {Math.abs(delta)} {delta > 0 ? 'additional' : 'fewer'}
                </span>{' '}
                connection{Math.abs(delta) === 1 ? '' : 's'}. Please verify terminal block spacing.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
