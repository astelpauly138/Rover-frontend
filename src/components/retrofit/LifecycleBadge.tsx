import type { LifecycleStatus } from '../../data/retrofit';

const config: Record<LifecycleStatus, { label: string; color: string; bg: string }> = {
  active: { label: 'Active', color: '#30d158', bg: 'rgba(48, 209, 88, 0.12)' },
  'end-of-life': { label: 'End of Life', color: '#ffd60a', bg: 'rgba(255, 214, 10, 0.12)' },
  discontinued: { label: 'Discontinued', color: '#ff453a', bg: 'rgba(255, 69, 58, 0.14)' },
};

interface LifecycleBadgeProps {
  status: LifecycleStatus;
  size?: 'sm' | 'md';
}

export function LifecycleBadge({ status, size = 'sm' }: LifecycleBadgeProps) {
  const cfg = config[status];
  const textSize = size === 'md' ? 'text-[12px]' : 'text-[10px]';
  const pad = size === 'md' ? 'px-2.5 py-1' : 'px-2 py-[2px]';

  return (
    <span
      className={`inline-flex items-center gap-1.5 ${pad} rounded-full ${textSize} font-medium`}
      style={{ color: cfg.color, background: cfg.bg }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: cfg.color }} />
      {cfg.label}
    </span>
  );
}
