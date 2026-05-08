import { ChevronRight, Cpu, Monitor, Tablet, CircuitBoard, Zap, Settings, Gauge, Activity, Radar, Cog, Package2, ScreenShare, Layers } from 'lucide-react';
import { glassCardStyle } from '../../styles/glass';
import type { Category } from '../../types';

const iconMap: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  Cpu, Monitor, Tablet, CircuitBoard, Zap, Settings, Gauge, Activity, Radar, Cog, Package2, ScreenShare,
};

interface VendorCategoryOverviewProps {
  vendorName: string;
  categoryCounts: { category: Category; count: number }[];
  totalCount: number;
  onSelectCategory: (categoryId: string | 'all') => void;
}

export function VendorCategoryOverview({
  vendorName,
  categoryCounts,
  totalCount,
  onSelectCategory,
}: VendorCategoryOverviewProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
      {/* All Products card — always first */}
      <button
        onClick={() => onSelectCategory('all')}
        className="group flex items-center justify-between rounded-2xl transition-all duration-200 px-4 py-3.5 text-left"
        style={{
          ...glassCardStyle,
          background: 'rgba(90, 176, 255, 0.08)',
          border: '1px solid rgba(90, 176, 255, 0.2)',
        }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'rgba(90, 176, 255, 0.15)' }}
          >
            <Layers size={16} style={{ color: '#5ab0ff' }} />
          </div>
          <div className="min-w-0">
            <h3 className="text-[13px] font-medium" style={{ color: 'var(--rover-text)' }}>
              All Products
            </h3>
            <p className="text-[11px] mt-0.5" style={{ color: 'var(--rover-text-tertiary)' }}>
              Browse the full {vendorName} catalog
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5 shrink-0 ml-3">
          <span
            className="text-[12px] font-semibold tabular-nums"
            style={{ color: '#5ab0ff' }}
          >
            {totalCount}
          </span>
          <ChevronRight size={14} style={{ color: '#5ab0ff' }} />
        </div>
      </button>

      {/* Per-category cards */}
      {categoryCounts.map(({ category, count }) => {
        const Icon = iconMap[category.icon] || Cpu;
        return (
          <button
            key={category.id}
            onClick={() => onSelectCategory(category.id)}
            className="group flex items-center justify-between rounded-2xl transition-all duration-200 px-4 py-3.5 text-left"
            style={glassCardStyle}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-rover-accent/10 flex items-center justify-center shrink-0">
                <Icon size={16} className="text-rover-accent" />
              </div>
              <div className="min-w-0">
                <h3 className="text-[13px] font-medium" style={{ color: 'var(--rover-text)' }}>
                  {category.name}
                </h3>
                <p
                  className="text-[11px] mt-0.5 truncate"
                  style={{ color: 'var(--rover-text-tertiary)' }}
                >
                  {category.description}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 shrink-0 ml-3">
              <span className="text-[12px] tabular-nums" style={{ color: 'var(--rover-text-tertiary)' }}>
                {count}
              </span>
              <ChevronRight size={14} style={{ color: 'var(--rover-text-tertiary)' }} />
            </div>
          </button>
        );
      })}
    </div>
  );
}
