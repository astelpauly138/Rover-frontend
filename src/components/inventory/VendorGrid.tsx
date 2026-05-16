import { Link } from 'react-router-dom';
import { ChevronRight, Building2 } from 'lucide-react';
import { glassCardStyle } from '../../styles/glass';
import { useManufacturers } from '../../hooks/queries/use-home-stats';
import { LoadingState, ErrorState } from '../ui/QueryStates';

interface VendorGridProps {
  search: string;
}

export function VendorGrid({ search }: VendorGridProps) {
  const { data: manufacturers, isLoading, error } = useManufacturers();

  if (isLoading) return <LoadingState label="Loading manufacturers..." />;
  if (error) return <ErrorState error={error} />;

  const list = manufacturers ?? [];
  const filtered = list.filter((m) =>
    m.name.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
      {filtered.map((m) => (
        <Link
          key={m.id}
          to={`/inventory/vendor/${m.id}`}
          className="group flex items-start justify-between rounded-2xl transition-all duration-200 px-4 py-3"
          style={glassCardStyle}
        >
          <div className="flex items-start gap-3 min-w-0">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
              style={{ background: 'var(--rover-surface)' }}
            >
              <Building2 size={15} style={{ color: 'var(--rover-text-tertiary)' }} />
            </div>
            <div className="min-w-0">
              <h3 className="text-[13px] font-medium" style={{ color: 'var(--rover-text)' }}>
                {m.name}
              </h3>
              {m.top_categories?.length > 0 && (
                <p
                  className="text-[11px] mt-0.5 truncate"
                  style={{ color: 'var(--rover-text-tertiary)' }}
                  title={m.top_categories.join(' · ')}
                >
                  {m.top_categories.join(' · ')}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0 ml-3 mt-1">
            <span
              className="text-[12px] tabular-nums"
              style={{ color: 'var(--rover-text-tertiary)' }}
            >
              {m.product_count} products
            </span>
            <ChevronRight size={14} style={{ color: 'var(--rover-text-tertiary)' }} />
          </div>
        </Link>
      ))}
      {filtered.length === 0 && (
        <div
          className="col-span-full text-center py-10 text-[13px]"
          style={{ color: 'var(--rover-text-tertiary)' }}
        >
          No manufacturers found
        </div>
      )}
    </div>
  );
}
