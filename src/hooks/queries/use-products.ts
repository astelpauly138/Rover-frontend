import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { queryKeys } from './keys';
import type { Product, TechSpec } from '../../types';
import type { Database } from '../../types/supabase';

type ProductRow = Database['public']['Tables']['products']['Row'];

const LIST_FIELDS =
  'id,name,manufacturer_part_number,manufacturer_id,category_id,description,lifecycle,price,currency,in_stock';
const DETAIL_FIELDS = `${LIST_FIELDS},specifications,image_url,datasheet_url,source_url`;

/** specifications is stored as {key: value}; flatten to TechSpec[] for the UI. */
function specsToArray(specs: Record<string, string> | null | undefined): TechSpec[] {
  if (!specs) return [];
  return Object.entries(specs).map(([label, value]) => ({ label, value: String(value) }));
}

function rowToProduct(row: Pick<ProductRow,
  'id' | 'name' | 'manufacturer_part_number' | 'manufacturer_id' | 'category_id' |
  'description' | 'lifecycle' | 'price' | 'currency' | 'in_stock'
> & Partial<Pick<ProductRow, 'specifications'>>): Product {
  return {
    id: row.id,
    name: row.name,
    partNumber: row.manufacturer_part_number,
    vendor: row.manufacturer_id,
    category: row.category_id,
    description: row.description ?? '',
    specs: specsToArray(row.specifications),
    inStock: row.in_stock,
    price: row.price ?? undefined,
    priceCurrency: row.currency ?? undefined,
    lifecycle: row.lifecycle,
  };
}

const PRODUCT_PAGE_SIZE = 500;

async function fetchProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from('products')
    .select(LIST_FIELDS)
    .order('name')
    .limit(PRODUCT_PAGE_SIZE);
  if (error) throw error;
  return (data ?? []).map(rowToProduct);
}

export function useProducts() {
  return useQuery({
    queryKey: queryKeys.products.list(),
    queryFn: fetchProducts,
    staleTime: 5 * 60_000,
  });
}

/**
 * Single-product detail. Always hits the DB so we get specifications and the
 * detail-only fields (image, datasheet) — the list query doesn't carry them.
 */
export function useProduct(id: string | undefined) {
  return useQuery({
    queryKey: id ? queryKeys.products.detail(id) : ['products', 'detail', 'noop'],
    enabled: Boolean(id),
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<Product | null> => {
      if (!id) return null;
      const { data, error } = await supabase
        .from('products')
        .select(DETAIL_FIELDS)
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      return data ? rowToProduct(data) : null;
    },
  });
}
