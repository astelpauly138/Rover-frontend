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

async function fetchTodayUsage(userId: string): Promise<{ used: number }> {
  const today = new Date().toISOString().slice(0, 10);
  const { data, error } = await supabase
    .from('chat_usage')
    .select('prompt_tokens, completion_tokens')
    .eq('user_id', userId)
    .eq('date', today)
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
    queryKey: ['chat_usage', user?.id, new Date().toISOString().slice(0, 10)],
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
