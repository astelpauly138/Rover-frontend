import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { getVendorLogo } from '../../lib/vendor-logos';
import { queryKeys } from './keys';
import type { Vendor } from '../../types';

async function fetchVendors(): Promise<Vendor[]> {
  // Production calls these "manufacturers"; the React layer keeps the older
  // "vendor" naming for now to avoid touching every component.
  const { data, error } = await supabase
    .from('manufacturers')
    .select('id,slug,name,country,website')
    .order('name');
  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    description: row.country ?? '',
    accentColor: '#888888',
    logo: getVendorLogo(row.slug),
  }));
}

export function useVendors() {
  return useQuery({
    queryKey: queryKeys.vendors.list(),
    queryFn: fetchVendors,
    staleTime: 10 * 60_000,
  });
}

export function useVendor(id: string | undefined) {
  const { data: vendors, ...rest } = useVendors();
  const vendor = id ? vendors?.find((v) => v.id === id) : undefined;
  return { ...rest, data: vendor };
}
