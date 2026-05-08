import { Gauge, ShieldCheck, AlertTriangle, AlertOctagon } from 'lucide-react';
import { glassCardStyle } from '../../styles/glass';
import type { RetrofitReadiness } from '../../data/retrofit';

interface ReadinessScoreProps {
  readiness: RetrofitReadiness;
}

const tierConfig: Record<
  RetrofitReadiness['tier'],
  {
    label: string;
    description: string;
    color: string;
    bg: string;
    icon: typeof ShieldCheck;
  }
> = {
  'drop-in': {
    label: 'Drop-in Replacement',
    description: 'Compatible mounting, wiring, and dimensions. Ready to install.',
    color: '#30d158',
    bg: 'rgba(48, 209, 88, 0.12)',
    icon: ShieldCheck,
  },
  functional: {
    label: 'Functional Equivalent',
    description: 'Requires rewiring or minor mechanical adjustments. Plan a service window.',
    color: '#ffd60a',
    bg: 'rgba(255, 214, 10, 0.12)',
    icon: AlertTriangle,
  },
  'major-change': {
    label: 'Major Changes Required',
    description: 'Significant mechanical or electrical changes. Engineering review required.',
    color: '#ff453a',
    bg: 'rgba(255, 69, 58, 0.14)',
    icon: AlertOctagon,
  },
};

export function ReadinessScore({ readiness }: ReadinessScoreProps) {
  const { score, tier, breakdown } = readiness;
  const cfg = tierConfig[tier];
  const TierIcon = cfg.icon;

  // SVG circle geometry
  const size = 132;
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - score / 100);

  return (
    <div className="rounded-2xl overflow-hidden" style={glassCardStyle}>
      <div
        className="px-5 py-3 flex items-center gap-2.5"
        style={{ borderBottom: '1px solid var(--rover-glass-border)' }}
      >
        <div className="w-8 h-8 rounded-xl bg-rover-accent/10 flex items-center justify-center">
          <Gauge size={14} className="text-rover-accent" />
        </div>
        <div>
          <h3 className="text-[13px] font-semibold" style={{ color: 'var(--rover-text)' }}>
            Retrofit Readiness Score
          </h3>
          <p className="text-[11px] mt-0.5" style={{ color: 'var(--rover-text-tertiary)' }}>
            Composite compatibility rating · 4-axis weighted
          </p>
        </div>
      </div>

      <div className="p-5 grid grid-cols-1 md:grid-cols-[auto_1fr] gap-6 items-center">
        {/* Gauge */}
        <div className="flex flex-col items-center justify-center">
          <div className="relative" style={{ width: size, height: size }}>
            <svg width={size} height={size} className="-rotate-90">
              {/* Track */}
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="var(--rover-surface)"
                strokeWidth={strokeWidth}
              />
              {/* Progress */}
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={cfg.color}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                style={{
                  transition: 'stroke-dashoffset 600ms ease-out',
                  filter: `drop-shadow(0 0 8px ${cfg.color}66)`,
                }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span
                className="text-[32px] font-bold tracking-tight tabular-nums leading-none"
                style={{ color: cfg.color }}
              >
                {score}
              </span>
              <span
                className="text-[10px] font-medium uppercase tracking-widest mt-1"
                style={{ color: 'var(--rover-text-tertiary)' }}
              >
                / 100
              </span>
            </div>
          </div>

          <div
            className="mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium"
            style={{ background: cfg.bg, color: cfg.color }}
          >
            <TierIcon size={11} />
            {cfg.label}
          </div>
        </div>

        {/* Breakdown bars */}
        <div>
          <p className="text-[12px] leading-relaxed mb-3" style={{ color: 'var(--rover-text-secondary)' }}>
            {cfg.description}
          </p>

          <div className="space-y-2">
            <BreakdownBar label="Mounting" score={breakdown.mounting} color={cfg.color} />
            <BreakdownBar label="Dimensions" score={breakdown.dimensions} color={cfg.color} />
            <BreakdownBar label="Terminal Type" score={breakdown.terminal} color={cfg.color} />
            <BreakdownBar label="Pin Count" score={breakdown.pinCount} color={cfg.color} />
          </div>
        </div>
      </div>
    </div>
  );
}

function BreakdownBar({
  label,
  score,
  color,
}: {
  label: string;
  score: number;
  color: string;
}) {
  const percent = (score / 25) * 100;
  return (
    <div className="flex items-center gap-3">
      <span
        className="text-[11px] w-24 shrink-0"
        style={{ color: 'var(--rover-text-tertiary)' }}
      >
        {label}
      </span>
      <div
        className="flex-1 h-1.5 rounded-full overflow-hidden"
        style={{ background: 'var(--rover-surface)' }}
      >
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${percent}%`, background: color }}
        />
      </div>
      <span
        className="text-[11px] font-semibold tabular-nums w-10 text-right shrink-0"
        style={{ color: 'var(--rover-text)' }}
      >
        {score}
        <span className="opacity-50">/25</span>
      </span>
    </div>
  );
}
