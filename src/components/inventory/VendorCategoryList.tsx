import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ChevronRight, Layers } from 'lucide-react';
import { Header } from '../ui/Header';
import { Breadcrumb } from '../ui/Breadcrumb';
import { LoadingState, ErrorState } from '../ui/QueryStates';
import { glassCardStyle } from '../../styles/glass';
import {
  useCategoriesByManufacturer,
  useManufacturers,
} from '../../hooks/queries/use-home-stats';

/**
 * Brand drilldown page: lists the categories the selected manufacturer has
 * products in. Clicking a category routes to the product list scoped to
 * that brand + category. An "All Products" shortcut at the top jumps
 * straight to every product for the brand (the previous default behavior).
 */
export function VendorCategoryList() {
  const { vendorId } = useParams();
  const [search, setSearch] = useState('');

  const { data: manufacturers } = useManufacturers();
  const query = useCategoriesByManufacturer(vendorId);

  const vendor = manufacturers?.find((m) => m.id === vendorId);
  const vendorName = vendor?.name ?? 'Manufacturer';
  const totalProducts = vendor?.product_count ?? 0;

  const categories = query.data ?? [];
  const filtered = search.trim()
    ? categories.filter((c) =>
        c.name.toLowerCase().includes(search.toLowerCase()),
      )
    : categories;

  const breadcrumbItems = [
    { label: 'Inventory', to: '/inventory' },
    { label: vendorName },
  ];

  if (query.isLoading) {
    return (
      <div>
        <Header
          title={vendorName}
          search={search}
          onSearchChange={setSearch}
          placeholder="Search categories"
        />
        <LoadingState label="Loading categories..." />
      </div>
    );
  }
  if (query.error) {
    return (
      <div>
        <Header
          title={vendorName}
          search={search}
          onSearchChange={setSearch}
          placeholder="Search categories"
        />
        <div className="px-6">
          <ErrorState error={query.error} />
        </div>
      </div>
    );
  }

  return (
    <div>
      <Header
        title={vendorName}
        search={search}
        onSearchChange={setSearch}
        placeholder="Search categories"
      />
      <div className="px-6 pb-6">
        <div className="flex items-center justify-between mb-4">
          <Breadcrumb items={breadcrumbItems} />
          <span
            className="text-[11px]"
            style={{ color: 'var(--rover-text-tertiary)' }}
          >
            {filtered.length} categor{filtered.length === 1 ? 'y' : 'ies'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {/* "All Products" shortcut — preserves the old direct-to-products flow. */}
          {!search.trim() && totalProducts > 0 && (
            <Link
              to={`/inventory/vendor/${vendorId}/products`}
              className="group flex items-center justify-between rounded-2xl transition-all duration-200 px-4 py-3.5"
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
                  <h3
                    className="text-[13px] font-medium"
                    style={{ color: 'var(--rover-text)' }}
                  >
                    All Products
                  </h3>
                  <p
                    className="text-[11px] mt-0.5"
                    style={{ color: 'var(--rover-text-tertiary)' }}
                  >
                    Browse the full {vendorName} catalog
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 shrink-0 ml-3">
                <span
                  className="text-[12px] font-semibold tabular-nums"
                  style={{ color: '#5ab0ff' }}
                >
                  {totalProducts}
                </span>
                <ChevronRight size={14} style={{ color: '#5ab0ff' }} />
              </div>
            </Link>
          )}

          {filtered.map((c) => (
            <Link
              key={c.id}
              to={`/inventory/vendor/${vendorId}/category/${c.id}`}
              className="group flex items-center justify-between rounded-2xl transition-all duration-200 px-4 py-3"
              style={glassCardStyle}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: 'var(--rover-surface)' }}
                >
                  <Layers
                    size={15}
                    style={{ color: 'var(--rover-text-tertiary)' }}
                  />
                </div>
                <div className="min-w-0">
                  <h3
                    className="text-[13px] font-medium"
                    style={{ color: 'var(--rover-text)' }}
                  >
                    {c.name}
                  </h3>
                  {c.description && (
                    <p
                      className="text-[11px] mt-0.5 truncate"
                      style={{ color: 'var(--rover-text-tertiary)' }}
                    >
                      {c.description}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-3">
                <span
                  className="text-[12px] tabular-nums"
                  style={{ color: 'var(--rover-text-tertiary)' }}
                >
                  {c.product_count} products
                </span>
                <ChevronRight
                  size={14}
                  style={{ color: 'var(--rover-text-tertiary)' }}
                />
              </div>
            </Link>
          ))}
          {filtered.length === 0 && (
            <div
              className="col-span-full text-center py-10 text-[13px]"
              style={{ color: 'var(--rover-text-tertiary)' }}
            >
              No categories found
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
