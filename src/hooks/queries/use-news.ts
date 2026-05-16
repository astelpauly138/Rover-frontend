import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { queryKeys } from './keys';

export interface NewsItem {
  id: string;
  title: string;
  date: string;
  summary: string;
  source: string;
}

async function fetchNews(): Promise<NewsItem[]> {
  const { data, error } = await supabase
    .from('news')
    .select('*')
    .order('date', { ascending: false })
    .limit(50);
  if (error) throw error;
  return data.map((row) => ({
    id: row.id,
    title: row.title,
    date: row.date,
    summary: row.summary ?? '',
    source: row.source ?? '',
  }));
}

export function useNews() {
  return useQuery({
    queryKey: queryKeys.news.list(),
    queryFn: fetchNews,
    staleTime: 5 * 60_000,
  });
}
