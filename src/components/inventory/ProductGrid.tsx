import type { Product } from '../../types';
import { ProductCard } from './ProductCard';

interface ProductGridProps {
  products: Product[];
  search: string;
}

export function ProductGrid({ products, search }: ProductGridProps) {
  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.partNumber.toLowerCase().includes(search.toLowerCase()) ||
      p.description.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-1">
      {filtered.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
      {filtered.length === 0 && (
        <div className="text-center py-10 text-[13px]" style={{ color: 'var(--rover-text-tertiary)' }}>
          No products found
        </div>
      )}
    </div>
  );
}
