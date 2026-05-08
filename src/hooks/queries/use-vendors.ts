import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { getVendorLogo } from '../../lib/vendor-logos';
import { queryKeys } from './keys';
import type { Vendor } from '../../types';

async function fetchVendors(): Promise<Vendor[]> {
  const { data, error } = await supabase.from('vendors').select('*').order('name');
  if (error) throw error;
  return data.map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description ?? '',
    accentColor: row.accent_color ?? '#888888',
    logo: getVendorLogo(row.id),
  }));
}

export function useVendors() {
  return useQuery({
    queryKey: queryKeys.vendors.list(),
    queryFn: fetchVendors,
  });
}

export function useVendor(id: string | undefined) {
  const { data: vendors, ...rest } = useVendors();
  const vendor = id ? vendors?.find((v) => v.id === id) : undefined;
  return { ...rest, data: vendor };
}
