import { Link } from 'react-router-dom';
import { ChevronRight, Layers } from 'lucide-react';
import { glassCardStyle } from '../../styles/glass';
import { useCategoriesWithCounts } from '../../hooks/queries/use-home-stats';
import { LoadingState, ErrorState } from '../ui/QueryStates';

interface CategoryGridProps {
  search: string;
}

export function CategoryGrid({ search }: CategoryGridProps) {
  const { data: categories, isLoading, error } = useCategoriesWithCounts();

  if (isLoading) return <LoadingState label="Loading categories..." />;
  if (error) return <ErrorState error={error} />;

  const list = categories ?? [];
  const filtered = list.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
      {filtered.map((cat) => (
        <Link
          key={cat.id}
          to={`/inventory/category/${cat.id}`}
          className="group flex items-center justify-between rounded-2xl transition-all duration-200 px-4 py-3.5"
          style={glassCardStyle}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[rgba(255,107,53,0.12)] flex items-center justify-center shrink-0">
              <Layers size={15} className="text-rover-accent" />
            </div>
            <div className="min-w-0">
              <h3 className="text-[13px] font-medium" style={{ color: 'var(--rover-text)' }}>{cat.name}</h3>
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0 ml-3">
            <span className="text-[12px] tabular-nums" style={{ color: 'var(--rover-text-tertiary)' }}>
              {cat.product_count} products
            </span>
            <ChevronRight size={14} style={{ color: 'var(--rover-text-tertiary)' }} />
          </div>
        </Link>
      ))}
      {filtered.length === 0 && (
        <div className="col-span-full text-center py-10 text-[13px]" style={{ color: 'var(--rover-text-tertiary)' }}>
          No categories found
        </div>
      )}
    </div>
  );
}
