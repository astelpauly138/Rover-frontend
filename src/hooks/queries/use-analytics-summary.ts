// ============================================================
// useAnalyticsSummary — single round-trip backend call that
// returns everything the Analytics page needs (Ask Rover +
// Project Studio totals, daily series, active days). Backed by
// the get_usage_summary Postgres RPC behind GET /api/usage/summary.
// ============================================================

import { useQuery } from '@tanstack/react-query';
import { env } from '../../config/env';
import { authHeaders } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

export interface UsageTypeTotals {
  prompt: number;
  completion: number;
  tokens: number;
  messages: number;
}

export interface UsageDailyPoint {
  /** ISO date YYYY-MM-DD */
  date: string;
  /** Total (prompt + completion) Ask Rover tokens that day. */
  ask_rover: number;
  /** Total (prompt + completion) Project Studio tokens that day. */
  project_studio: number;
}

export interface AnalyticsSummary {
  /** Tokens used today across both features (sum of types). */
  today_tokens: number;
  /** Totals over the requested window, keyed by usage type. Either key
   *  may be absent if there are no rows of that type yet. */
  totals: {
    ask_rover?: UsageTypeTotals;
    project_studio?: UsageTypeTotals;
  };
  /** Distinct dates with non-zero activity in the window. */
  active_days: number;
  /** Continuous day-by-day series, zero-padded for empty days. */
  daily: UsageDailyPoint[];
}

export function useAnalyticsSummary(days: number) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['analytics-summary', user?.id, days],
    queryFn: async (): Promise<AnalyticsSummary> => {
      const res = await fetch(
        `${env.apiUrl}/api/usage/summary?days=${days}`,
        { headers: await authHeaders() },
      );
      if (!res.ok) throw new Error(`Failed to load analytics (${res.status})`);
      return (await res.json()) as AnalyticsSummary;
    },
    enabled: Boolean(user),
    // Analytics data doesn't change second-to-second; 60s is fine and the
    // user can pull a manual refresh by switching the range filter.
    staleTime: 60_000,
  });
}
