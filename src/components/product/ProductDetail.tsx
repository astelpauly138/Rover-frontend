import { useParams, Navigate } from 'react-router-dom';
import { Breadcrumb } from '../ui/Breadcrumb';
import { glassCardStyle } from '../../styles/glass';
import { LoadingState, ErrorState } from '../ui/QueryStates';
import {
  useProductDetail,
  useManufacturers,
  useCategoriesWithCounts,
} from '../../hooks/queries/use-home-stats';

export function ProductDetail() {
  const { productId } = useParams();
  const productQuery = useProductDetail(productId);
  const { data: manufacturers } = useManufacturers();
  const { data: categoriesList } = useCategoriesWithCounts();

  if (productQuery.isLoading) return <LoadingState label="Loading product..." />;
  if (productQuery.error) return <ErrorState error={productQuery.error} className="m-6" />;

  const product = productQuery.data;
  if (!product) return <Navigate to="/inventory" replace />;

  const manufacturerName = manufacturers?.find((m) => m.id === product.manufacturer_id)?.name;
  const categoryName = categoriesList?.find((c) => c.id === product.category_id)?.name;

  // Convert specifications object to key-value pairs for display
  const specs: { label: string; value: string }[] = product.specifications
    ? Object.entries(product.specifications).map(([key, value]) => ({
        label: key,
        value: String(value),
      }))
    : [];

  const breadcrumbItems = [
    { label: 'Inventory', to: '/inventory' },
    ...(manufacturerName
      ? [{ label: manufacturerName, to: `/inventory/vendor/${product.manufacturer_id}` }]
      : []),
    { label: product.manufacturer_part_number || product.name },
  ];

  return (
    <div className="px-6 py-3 h-[calc(100vh-70px)] flex flex-col overflow-hidden">
      <Breadcrumb items={breadcrumbItems} />

      <div className="mt-4 flex-1 overflow-y-auto pr-2">
        {/* Product header */}
        <div>
          <h2 className="text-[18px] font-semibold tracking-tight" style={{ color: 'var(--rover-text)' }}>
            {product.manufacturer_part_number || product.name}
          </h2>

          <div className="flex items-center gap-1.5 text-[12px] mt-1" style={{ color: 'var(--rover-text-tertiary)' }}>
            {manufacturerName && <span>{manufacturerName}</span>}
            {manufacturerName && categoryName && <span>·</span>}
            {categoryName && <span>{categoryName}</span>}
          </div>

          {product.description && (
            <p className="text-[13px] mt-3 leading-relaxed" style={{ color: 'var(--rover-text-secondary)' }}>
              {product.description}
            </p>
          )}
        </div>

        {/* Specifications */}
        {specs.length > 0 && (
          <div className="mt-5 pb-4">
            <h3 className="text-[11px] font-semibold uppercase tracking-widest mb-3" style={{ color: 'var(--rover-text-tertiary)' }}>
              Specifications
            </h3>
            <div className="rounded-2xl overflow-hidden" style={glassCardStyle}>
              {specs.map((spec, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between px-4 py-2.5"
                  style={i > 0 ? { borderTop: '1px solid var(--rover-glass-border)' } : undefined}
                >
                  <span className="text-[12px]" style={{ color: 'var(--rover-text-tertiary)' }}>{spec.label}</span>
                  <span className="text-[12px] font-medium text-right" style={{ color: 'var(--rover-text)' }}>{spec.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
