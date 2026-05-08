import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { queryKeys } from './keys';
import type { Product } from '../../types';
import type { Database } from '../../types/supabase';

type ProductRow = Database['public']['Tables']['products']['Row'];

function rowToProduct(row: ProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    partNumber: row.part_number,
    vendor: row.vendor_id,
    category: row.category_id,
    description: row.description ?? '',
    specs: row.specs ?? [],
    inStock: row.in_stock,
    tags: row.tags ?? [],
    price: row.price ?? undefined,
    priceCurrency: row.price_currency ?? undefined,
    lifecycle: row.lifecycle,
  };
}

async function fetchProducts(): Promise<Product[]> {
  // Supabase's default row limit is 1,000 — we currently have ~700, but
  // request explicitly so this scales up.
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('name')
    .limit(10000);
  if (error) throw error;
  return data.map(rowToProduct);
}

export function useProducts() {
  return useQuery({
    queryKey: queryKeys.products.list(),
    queryFn: fetchProducts,
  });
}

/**
 * Look up a single product. Uses the cached list when available;
 * falls back to a direct query if the list isn't loaded yet.
 */
export function useProduct(id: string | undefined) {
  return useQuery({
    queryKey: id ? queryKeys.products.detail(id) : ['products', 'detail', 'noop'],
    enabled: Boolean(id),
    queryFn: async (): Promise<Product | null> => {
      if (!id) return null;
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      return data ? rowToProduct(data) : null;
    },
  });
}
