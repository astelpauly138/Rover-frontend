import { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { InventoryView } from '../../types';
import { useHomeStats, useManufacturers, useCategoriesWithCounts, useAllProducts } from '../../hooks/queries/use-home-stats';
import { ViewToggle } from './ViewToggle';
import { VendorGrid } from './VendorGrid';
import { CategoryGrid } from './CategoryGrid';
import { AllProductsGrid } from './AllProductsGrid';
import { Header, type SearchSuggestion } from '../ui/Header';

export function InventoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const view = (searchParams.get('view') as InventoryView) || 'vendor';
  const [search, setSearch] = useState('');

  const { data: stats } = useHomeStats();
  const { data: manufacturers } = useManufacturers();
  const { data: categories } = useCategoriesWithCounts();
  const { data: allProducts } = useAllProducts();

  const setView = (v: InventoryView) => {
    setSearchParams({ view: v });
    setSearch('');
  };

  const placeholders: Record<InventoryView, string> = {
    vendor: 'Search manufacturers',
    category: 'Search categories',
    all: 'Search products',
  };

  const suggestions: SearchSuggestion[] = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return [];

    if (view === 'vendor') {
      return (manufacturers ?? [])
        .filter((m) => m.name.toLowerCase().includes(q))
        .map((m) => ({
          id: m.id,
          label: m.name,
          sub: `${m.product_count} products`,
          to: `/inventory/vendor/${m.id}`,
        }));
    }

    if (view === 'category') {
      return (categories ?? [])
        .filter((c) => c.name.toLowerCase().includes(q))
        .map((c) => ({
          id: c.id,
          label: c.name,
          sub: `${c.product_count} products`,
          to: `/inventory/category/${c.id}`,
        }));
    }

    // all products
    return (allProducts ?? [])
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.manufacturer_part_number.toLowerCase().includes(q),
      )
      .map((p) => ({
        id: p.id,
        label: p.manufacturer_part_number || p.name,
        sub: p.manufacturer_part_number ? p.name : undefined,
        to: `/inventory/product/${p.id}`,
      }));
  }, [search, view, manufacturers, categories, allProducts]);

  return (
    <div>
      <Header
        title="The Inventory"
        search={search}
        onSearchChange={setSearch}
        placeholder={placeholders[view]}
        suggestions={suggestions}
      />
      <div className="px-6 pb-6">
        <div className="flex items-center justify-between mb-4">
          <ViewToggle active={view} onChange={setView} />
          <span className="text-[11px]" style={{ color: 'var(--rover-text-tertiary)' }}>
            {view === 'vendor' && `${manufacturers?.length ?? 0} manufacturers`}
            {view === 'category' && `${categories?.length ?? 0} categories`}
            {view === 'all' && `${stats?.product_count ?? 0} products`}
          </span>
        </div>
        {view === 'vendor' && <VendorGrid search={search} />}
        {view === 'category' && <CategoryGrid search={search} />}
        {view === 'all' && <AllProductsGrid search={search} />}
      </div>
    </div>
  );
}
