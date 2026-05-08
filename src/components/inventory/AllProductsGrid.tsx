import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { glassCardStyle } from '../../styles/glass';
import { useAllProducts } from '../../hooks/queries/use-home-stats';
import { LoadingState, ErrorState } from '../ui/QueryStates';

interface AllProductsGridProps {
  search: string;
}

export function AllProductsGrid({ search }: AllProductsGridProps) {
  const { data: products, isLoading, error } = useAllProducts();

  if (isLoading) return <LoadingState label="Loading products..." />;
  if (error) return <ErrorState error={error} />;

  const list = products ?? [];
  const filtered = list.filter((p) => {
    const q = search.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.manufacturer_part_number.toLowerCase().includes(q) ||
      (p.description ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-1.5">
      {filtered.map((p) => (
        <Link
          key={p.id}
          to={`/inventory/product/${p.id}`}
          className="group flex items-center justify-between rounded-2xl transition-all duration-200 px-4 py-3"
          style={glassCardStyle}
        >
          <div className="min-w-0 flex-1">
            <h3 className="text-[13px] font-medium" style={{ color: 'var(--rover-text)' }}>
              {p.manufacturer_part_number || p.name}
            </h3>
            <p className="text-[11px] mt-0.5 truncate" style={{ color: 'var(--rover-text-tertiary)' }}>
              {p.description ? `${p.description.slice(0, 100)}${p.description.length > 100 ? '…' : ''}` : ''}
            </p>
          </div>
          <ChevronRight size={14} className="shrink-0 ml-3" style={{ color: 'var(--rover-text-tertiary)' }} />
        </Link>
      ))}
      {filtered.length === 0 && (
        <div className="text-center py-10 text-[13px]" style={{ color: 'var(--rover-text-tertiary)' }}>
          No products found
        </div>
      )}
    </div>
  );
}
