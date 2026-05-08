import { Link } from 'react-router-dom';
import { ChevronRight, Cpu, Monitor, Tablet, CircuitBoard, Zap, Settings, Gauge, Activity, Radar, Cog, Package2, ScreenShare } from 'lucide-react';
import { glassCardStyle } from '../../styles/glass';
import type { Category } from '../../types';

const iconMap: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  Cpu, Monitor, Tablet, CircuitBoard, Zap, Settings, Gauge, Activity, Radar, Cog, Package2, ScreenShare,
};

interface CategoryCardProps {
  category: Category;
  productCount: number;
}

export function CategoryCard({ category, productCount }: CategoryCardProps) {
  const Icon = iconMap[category.icon] || Cpu;

  return (
    <Link
      to={`/inventory/category/${category.id}`}
      className="group flex items-center justify-between rounded-2xl transition-all duration-200 px-4 py-3.5"
      style={glassCardStyle}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-8 h-8 rounded-xl bg-[rgba(255,107,53,0.12)] flex items-center justify-center shrink-0">
          <Icon size={15} className="text-rover-accent" />
        </div>
        <div className="min-w-0">
          <h3 className="text-[13px] font-medium" style={{ color: 'var(--rover-text)' }}>{category.name}</h3>
          <p className="text-[12px] mt-0.5 truncate" style={{ color: 'var(--rover-text-tertiary)' }}>{category.description}</p>
        </div>
      </div>
      <div className="flex items-center gap-2.5 shrink-0 ml-3">
        <span className="text-[12px] tabular-nums" style={{ color: 'var(--rover-text-tertiary)' }}>{productCount}</span>
        <ChevronRight size={14} style={{ color: 'var(--rover-text-tertiary)' }} />
      </div>
    </Link>
  );
}
