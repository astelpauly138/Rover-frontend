import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { queryKeys } from './keys';
import type { Category } from '../../types';

async function fetchCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('sort_order', { ascending: true });
  if (error) throw error;
  return data.map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description ?? '',
    icon: row.icon ?? 'Cpu',
  }));
}

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories.list(),
    queryFn: fetchCategories,
  });
}

export function useCategory(id: string | undefined) {
  const { data: categories, ...rest } = useCategories();
  const category = id ? categories?.find((c) => c.id === id) : undefined;
  return { ...rest, data: category };
}
