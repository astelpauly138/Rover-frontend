import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useVendors } from '../../hooks/queries/use-vendors';
import { useCategories } from '../../hooks/queries/use-categories';
import { glassCardStyle } from '../../styles/glass';
import type { Product } from '../../types';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { data: vendors = [] } = useVendors();
  const { data: categories = [] } = useCategories();
  const vendor = vendors.find((v) => v.id === product.vendor);
  const category = categories.find((c) => c.id === product.category);

  return (
    <Link
      to={`/inventory/product/${product.id}`}
      className="group flex items-center justify-between rounded-2xl transition-all duration-200 px-4 py-3.5"
      style={glassCardStyle}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h3 className="text-[13px] font-medium truncate" style={{ color: 'var(--rover-text)' }}>{product.name}</h3>
          <span
            className="w-1.5 h-1.5 rounded-full shrink-0"
            style={{ background: product.inStock ? 'var(--rover-stock-green)' : 'var(--rover-stock-red)' }}
          />
        </div>
        <div className="flex items-center gap-1.5 mt-0.5">
          <span className="text-[11px] font-mono" style={{ color: 'var(--rover-text-tertiary)' }}>{product.partNumber}</span>
          <span className="text-[11px]" style={{ color: 'var(--rover-text-tertiary)', opacity: 0.5 }}>·</span>
          <span className="text-[11px]" style={{ color: 'var(--rover-text-tertiary)' }}>{vendor?.name}</span>
        </div>
      </div>
      <div className="flex items-center gap-2.5 shrink-0 ml-3">
        {category && (
          <span
            className="px-2.5 py-[3px] rounded-full text-[10px] font-medium"
            style={{ background: 'var(--rover-surface)', color: 'var(--rover-text-secondary)' }}
          >
            {category.name}
          </span>
        )}
        <ChevronRight size={14} style={{ color: 'var(--rover-text-tertiary)' }} />
      </div>
    </Link>
  );
}
