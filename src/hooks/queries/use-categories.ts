import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { queryKeys } from './keys';
import type { Category } from '../../types';

// Production categories table has no `icon` column; pick an icon from the slug.
const ICON_BY_SLUG: Record<string, string> = {
  plc: 'Cpu',
  'industrial-pc': 'Server',
  'panel-pc': 'Monitor',
  hmi: 'Tablet',
  drives: 'Settings',
  io: 'Plug',
  sensors: 'Activity',
};

async function fetchCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('id,slug,name,description,sort_order')
    .order('sort_order', { ascending: true });
  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description ?? '',
    icon: ICON_BY_SLUG[row.slug] ?? 'Cpu',
  }));
}

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories.list(),
    queryFn: fetchCategories,
    staleTime: 10 * 60_000,
  });
}

export function useCategory(id: string | undefined) {
  const { data: categories, ...rest } = useCategories();
  const category = id ? categories?.find((c) => c.id === id) : undefined;
  return { ...rest, data: category };
}
