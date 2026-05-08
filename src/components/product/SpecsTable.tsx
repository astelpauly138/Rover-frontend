import type { TechSpec } from '../../types';
import { glassCardStyle } from '../../styles/glass';

interface SpecsTableProps {
  specs: TechSpec[];
}

export function SpecsTable({ specs }: SpecsTableProps) {
  return (
    <div className="rounded-2xl overflow-hidden" style={glassCardStyle}>
      {specs.map((spec, i) => (
        <div
          key={i}
          className="flex items-center justify-between px-4 py-2.5"
          style={i > 0 ? { borderTop: '1px solid var(--rover-glass-border)' } : undefined}
        >
          <span className="text-[12px]" style={{ color: 'var(--rover-text-tertiary)' }}>{spec.label}</span>
          <span className="text-[12px] font-medium text-right" style={{ color: 'var(--rover-text)' }}>{spec.value}</span>
        </div>
      ))}
    </div>
  );
}
