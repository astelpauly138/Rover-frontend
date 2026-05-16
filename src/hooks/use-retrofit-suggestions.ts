import { useEffect, useState } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { env } from '../config/env';

export interface RetrofitSuggestion {
  id: string;
  manufacturer_part_number: string;
  name: string;
  manufacturer_id: string;
  lifecycle: string;
}

const ENDPOINT = `${env.apiUrl}/api/retrofit-suggest`;

async function fetchSuggestions(q: string, signal?: AbortSignal): Promise<RetrofitSuggestion[]> {
  const res = await fetch(`${ENDPOINT}?q=${encodeURIComponent(q)}`, { signal });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

/**
 * Debounced retrofit-product type-ahead. Returns suggestions filtered to
 * products that have an embedding (i.e. usable as retrofit candidates).
 *
 * Set `query` to the live input value; the hook handles debouncing internally
 * so callers don't need their own setTimeout dance.
 */
export function useRetrofitSuggestions(query: string, debounceMs = 250) {
  const trimmed = query.trim();
  const [debounced, setDebounced] = useState(trimmed);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(trimmed), debounceMs);
    return () => clearTimeout(t);
  }, [trimmed, debounceMs]);

  return useQuery({
    queryKey: ['retrofit_suggest', debounced],
    queryFn: ({ signal }) => fetchSuggestions(debounced, signal),
    enabled: debounced.length >= 2,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}
