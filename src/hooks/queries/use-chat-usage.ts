import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';

const PLAN_LIMITS: Record<'free' | 'premium', number> = {
  free: 10_000,
  premium: 100_000,
};

interface ChatUsageResult {
  /** Tokens consumed today (prompt + completion). */
  used: number;
  /** Daily cap for the user's plan. `Infinity` for admins. */
  limit: number;
  /** Whether the user has effectively unlimited usage (admin role). */
  unlimited: boolean;
}

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

async function fetchTodayUsage(userId: string): Promise<{ used: number }> {
  // The table was renamed from `chat_usage` → `usage` in migration 0011,
  // and a `type` column distinguishes Ask Rover vs Project Studio tokens.
  // This hook drives the "Today" card for the chatbot quota, so we filter
  // to type='ask_rover'. (Use a separate hook for project_studio totals.)
  const { data, error } = await supabase
    .from('usage')
    .select('prompt_tokens, completion_tokens')
    .eq('user_id', userId)
    .eq('date', todayUtc())
    .eq('type', 'ask_rover')
    .maybeSingle();
  if (error) throw error;
  return {
    used: (data?.prompt_tokens ?? 0) + (data?.completion_tokens ?? 0),
  };
}

export function useChatUsage(): ChatUsageResult & { isLoading: boolean } {
  const { user, profile } = useAuth();
  const role = profile?.role ?? 'user';
  const plan = profile?.plan ?? 'free';
  const unlimited = role === 'admin';
  const limit = unlimited ? Infinity : PLAN_LIMITS[plan];

  const { data, isLoading } = useQuery({
    // Date is part of the key so a midnight rollover refetches automatically.
    queryKey: ['chat_usage', user?.id, todayUtc()],
    queryFn: () => fetchTodayUsage(user!.id),
    enabled: Boolean(user) && !unlimited,
    staleTime: 30_000,
  });

  return {
    used: data?.used ?? 0,
    limit,
    unlimited,
    isLoading,
  };
}
