import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { Breadcrumb } from '../ui/Breadcrumb';
import { Header } from '../ui/Header';
import { LoadingState, ErrorState } from '../ui/QueryStates';
import { glassCardStyle } from '../../styles/glass';
import {
  useProductsByManufacturer,
  useProductsByCategory,
  useManufacturers,
  useCategoriesWithCounts,
  useCategoriesByManufacturer,
  type ProductRow,
} from '../../hooks/queries/use-home-stats';

/**
 * Renders the product list for three routes:
 *   /inventory/vendor/:vendorId/products              → all products for a brand
 *   /inventory/vendor/:vendorId/category/:categoryId  → products for brand+category
 *   /inventory/category/:categoryId                   → all products in a category
 */
export function ProductList() {
  const { vendorId, categoryId } = useParams();
  const [search, setSearch] = useState('');

  const isVendor = Boolean(vendorId);
  const hasCategory = Boolean(categoryId);

  // Choose the right query — vendor (optionally scoped to a category) vs. global category
  const manufacturerQuery = useProductsByManufacturer(
    vendorId,
    isVendor ? categoryId : undefined,
  );
  const categoryQuery = useProductsByCategory(isVendor ? undefined : categoryId);
  const query = isVendor ? manufacturerQuery : categoryQuery;
  const products: ProductRow[] = query.data ?? [];

  // Resolve breadcrumb labels
  const { data: manufacturers } = useManufacturers();
  const { data: globalCategories } = useCategoriesWithCounts();
  const { data: vendorCategories } = useCategoriesByManufacturer(
    isVendor && hasCategory ? vendorId : undefined,
  );

  const vendorName =
    manufacturers?.find((m) => m.id === vendorId)?.name ?? 'Manufacturer';
  const categoryName =
    (isVendor
      ? vendorCategories?.find((c) => c.id === categoryId)?.name
      : globalCategories?.find((c) => c.id === categoryId)?.name) ??
    (hasCategory ? 'Category' : '');

  // Title: most specific label that's available
  const title = isVendor && hasCategory ? categoryName : isVendor ? vendorName : categoryName;

  // Filter by search
  const filtered = search.trim()
    ? products.filter((p) => {
        const q = search.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.manufacturer_part_number.toLowerCase().includes(q) ||
          (p.description ?? '').toLowerCase().includes(q)
        );
      })
    : products;

  // Build breadcrumbs: Inventory > Vendor > Category, or Inventory > Vendor (all),
  // or Inventory > Category (top-level category route)
  const breadcrumbItems: { label: string; to?: string }[] = [
    { label: 'Inventory', to: '/inventory' },
  ];
  if (isVendor) {
    breadcrumbItems.push({
      label: vendorName,
      to: hasCategory ? `/inventory/vendor/${vendorId}` : undefined,
    });
    if (hasCategory) breadcrumbItems.push({ label: categoryName });
  } else {
    breadcrumbItems.push({ label: categoryName });
  }

  if (query.isLoading) {
    return (
      <div>
        <Header
          title={title}
          search={search}
          onSearchChange={setSearch}
          placeholder="Search products"
        />
        <LoadingState label="Loading products..." />
      </div>
    );
  }
  if (query.error) {
    return (
      <div>
        <Header
          title={title}
          search={search}
          onSearchChange={setSearch}
          placeholder="Search products"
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
        title={title}
        search={search}
        onSearchChange={setSearch}
        placeholder="Search products"
      />
      <div className="px-6 pb-6">
        <div className="flex items-center justify-between mb-4">
          <Breadcrumb items={breadcrumbItems} />
          <span
            className="text-[11px]"
            style={{ color: 'var(--rover-text-tertiary)' }}
          >
            {filtered.length} product{filtered.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="space-y-1.5">
          {filtered.map((p) => (
            <Link
              key={p.id}
              to={`/inventory/product/${p.id}`}
              className="group flex items-center justify-between rounded-2xl transition-all duration-200 px-4 py-3"
              style={glassCardStyle}
            >
              <div className="min-w-0 flex-1">
                <h3
                  className="text-[13px] font-medium"
                  style={{ color: 'var(--rover-text)' }}
                >
                  {p.manufacturer_part_number || p.name}
                </h3>
                <p
                  className="text-[11px] mt-0.5 truncate"
                  style={{ color: 'var(--rover-text-tertiary)' }}
                >
                  {p.description
                    ? `${p.description.slice(0, 100)}${p.description.length > 100 ? '…' : ''}`
                    : ''}
                </p>
              </div>
              <ChevronRight
                size={14}
                className="shrink-0 ml-3"
                style={{ color: 'var(--rover-text-tertiary)' }}
              />
            </Link>
          ))}
          {filtered.length === 0 && (
            <div
              className="text-center py-10 text-[13px]"
              style={{ color: 'var(--rover-text-tertiary)' }}
            >
              No products found
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
