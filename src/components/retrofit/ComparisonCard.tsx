import { ArrowRight, Ruler, Scale, Layers } from 'lucide-react';
import type { BOMItem } from '../../data/retrofit';
import { glassCardStyle } from '../../styles/glass';
import { LifecycleBadge } from './LifecycleBadge';

interface ComparisonCardProps {
  item: BOMItem;
}

export function ComparisonCard({ item }: ComparisonCardProps) {
  if (!item.newPhysical) return null;

  const widthDelta = item.newPhysical.width - item.oldPhysical.width;
  const heightDelta = item.newPhysical.height - item.oldPhysical.height;
  const weightDelta = item.newPhysical.weight - item.oldPhysical.weight;

  return (
    <div className="rounded-2xl overflow-hidden" style={glassCardStyle}>
      <div
        className="px-5 py-3 flex items-center justify-between"
        style={{ borderBottom: '1px solid var(--rover-glass-border)' }}
      >
        <div>
          <h3 className="text-[13px] font-semibold" style={{ color: 'var(--rover-text)' }}>
            Physical Comparison
          </h3>
          <p className="text-[11px] mt-0.5" style={{ color: 'var(--rover-text-tertiary)' }}>
            Old part vs recommended replacement
          </p>
        </div>
        <span
          className="text-[10px] font-medium px-2.5 py-1 rounded-full"
          style={{
            color: item.confidence >= 80 ? '#30d158' : '#ffd60a',
            background: item.confidence >= 80 ? 'rgba(48, 209, 88, 0.1)' : 'rgba(255, 214, 10, 0.1)',
          }}
        >
          {item.confidence}% match confidence
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-0 md:gap-3 items-stretch">
        {/* Old Part */}
        <div className="p-5">
          <div className="flex items-center gap-2 mb-2">
            <span
              className="text-[9px] uppercase tracking-widest font-semibold px-2 py-0.5 rounded"
              style={{ background: 'var(--rover-surface)', color: 'var(--rover-text-tertiary)' }}
            >
              Current
            </span>
            <LifecycleBadge status={item.lifecycle} />
          </div>
          <p
            className="text-[11px] font-mono mb-1"
            style={{ color: 'var(--rover-text-tertiary)' }}
          >
            {item.originalPartNumber}
          </p>
          <p className="text-[13px] font-medium" style={{ color: 'var(--rover-text)' }}>
            {item.originalName}
          </p>
          <p className="text-[11px] mt-0.5" style={{ color: 'var(--rover-text-tertiary)' }}>
            {item.manufacturer}
          </p>

          <div className="mt-4 space-y-2">
            <PhysicalRow
              icon={Ruler}
              label="Dimensions"
              value={`${item.oldPhysical.width} × ${item.oldPhysical.height} × ${item.oldPhysical.depth} mm`}
            />
            <PhysicalRow
              icon={Scale}
              label="Weight"
              value={`${item.oldPhysical.weight} g`}
            />
            <PhysicalRow
              icon={Layers}
              label="Mounting"
              value={item.oldPhysical.mounting}
            />
          </div>
        </div>

        {/* Arrow separator */}
        <div className="flex items-center justify-center py-2 md:py-0">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center"
            style={{ background: 'var(--rover-surface)' }}
          >
            <ArrowRight size={14} className="text-rover-accent" />
          </div>
        </div>

        {/* New Part */}
        <div
          className="p-5"
          style={{
            background: 'rgba(255, 107, 53, 0.04)',
            borderLeft: '1px solid var(--rover-glass-border)',
          }}
        >
          <div className="flex items-center gap-2 mb-2">
            <span
              className="text-[9px] uppercase tracking-widest font-semibold px-2 py-0.5 rounded"
              style={{ background: 'rgba(255, 107, 53, 0.15)', color: '#ff6b35' }}
            >
              Recommended
            </span>
            <LifecycleBadge status="active" />
          </div>
          <p
            className="text-[11px] font-mono mb-1"
            style={{ color: 'var(--rover-text-tertiary)' }}
          >
            {item.recommendedPartNumber}
          </p>
          <p className="text-[13px] font-medium" style={{ color: 'var(--rover-text)' }}>
            {item.recommendedName}
          </p>
          <p className="text-[11px] mt-0.5" style={{ color: 'var(--rover-text-tertiary)' }}>
            {item.recommendedManufacturer}
          </p>

          <div className="mt-4 space-y-2">
            <PhysicalRow
              icon={Ruler}
              label="Dimensions"
              value={`${item.newPhysical.width} × ${item.newPhysical.height} × ${item.newPhysical.depth} mm`}
              delta={widthDelta !== 0 || heightDelta !== 0 ? widthDelta + heightDelta : undefined}
              deltaUnit="mm"
            />
            <PhysicalRow
              icon={Scale}
              label="Weight"
              value={`${item.newPhysical.weight} g`}
              delta={weightDelta}
              deltaUnit="g"
            />
            <PhysicalRow
              icon={Layers}
              label="Mounting"
              value={item.newPhysical.mounting}
              match={item.newPhysical.mounting === item.oldPhysical.mounting}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

interface PhysicalRowProps {
  icon: typeof Ruler;
  label: string;
  value: string;
  delta?: number;
  deltaUnit?: string;
  match?: boolean;
}

function PhysicalRow({ icon: Icon, label, value, delta, deltaUnit, match }: PhysicalRowProps) {
  return (
    <div className="flex items-start gap-2">
      <Icon size={12} style={{ color: 'var(--rover-text-tertiary)', marginTop: 2 }} />
      <div className="flex-1 min-w-0">
        <p className="text-[10px]" style={{ color: 'var(--rover-text-tertiary)' }}>
          {label}
        </p>
        <div className="flex items-center gap-1.5 flex-wrap">
          <p className="text-[12px] font-medium" style={{ color: 'var(--rover-text)' }}>
            {value}
          </p>
          {delta !== undefined && delta !== 0 && (
            <span
              className="text-[10px] font-medium"
              style={{ color: delta > 0 ? '#ffd60a' : '#30d158' }}
            >
              {delta > 0 ? '+' : ''}{delta}{deltaUnit}
            </span>
          )}
          {match === true && (
            <span
              className="text-[9px] px-1.5 py-[1px] rounded-full font-medium"
              style={{ color: '#30d158', background: 'rgba(48, 209, 88, 0.1)' }}
            >
              MATCH
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
