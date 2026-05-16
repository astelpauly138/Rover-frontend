import { useCallback, useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { env } from '../config/env';
import { authHeaders, fetchAuthed } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export type ChatRole = 'user' | 'assistant';
export type ChatType = 'chat' | 'retrofit_chat';

export interface ChatMessage {
  id?: number;
  role: ChatRole;
  content: string;
  created_at?: string;
}

export interface ChatSessionSummary {
  session_id: string;
  title: string | null;
  last_at: string;
}

export type ChatProduct = Record<string, unknown>;

export interface ChatUsage {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  context_window: number;
  percent_used: number;
  tokens_remaining: number;
  near_limit: boolean;
  suggest_new_chat: boolean;
}

export interface ChatResponse {
  answer: string;
  products: ChatProduct[];
  session_id: string;
  title: string | null;
  usage: ChatUsage;
}

export interface ChatSendError {
  code: 'auth' | 'network' | 'upstream' | 'validation' | 'unknown';
  message: string;
}

const API_BASE = env.apiUrl;
const CHAT_ENDPOINT = `${API_BASE}/chat`;

// ---------------------------------------------------------------------------
// Query: sessions list (via Rover App backend)
// ---------------------------------------------------------------------------

export function useChatSessions() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['chat_sessions', user?.id],
    queryFn: () =>
      fetchAuthed<ChatSessionSummary[]>(`${API_BASE}/api/chat/sessions`),
    enabled: Boolean(user),
    staleTime: 10_000,
  });
}

// ---------------------------------------------------------------------------
// Query: messages for a specific session (via Rover App backend)
// ---------------------------------------------------------------------------

export function useChatMessages(sessionId: string | null, type: ChatType = 'chat') {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['chat_messages', user?.id, sessionId, type],
    queryFn: () =>
      fetchAuthed<ChatMessage[]>(
        `${API_BASE}/api/chat/sessions/${encodeURIComponent(sessionId!)}?type=${type}`,
      ),
    enabled: Boolean(user) && Boolean(sessionId),
    staleTime: 5_000,
  });
}

// ---------------------------------------------------------------------------
// Hook: send a message to the FastAPI chatbot. Backend persists; we refetch.
// ---------------------------------------------------------------------------

interface UseChatSendArgs {
  /** When null, the next send creates a brand-new session on the server. */
  sessionId: string | null;
  /** 'chat' for the main chatbot, 'retrofit_chat' for the retrofit follow-up bubble. */
  type?: ChatType;
}

export interface SendResult {
  session_id: string;
  title: string | null;
  answer: string;
}

interface UseChatSendResult {
  /** Returns the response (with new session_id + title) on success, null on error. */
  send: (text: string) => Promise<SendResult | null>;
  isSending: boolean;
  error: ChatSendError | null;
  lastUsage: ChatUsage | null;
  lastProducts: ChatProduct[];
  /**
   * Locally-tracked messages for this session — appended on send and on response.
   * Survives even if the persisted refetch returns empty.
   * Reset when sessionId changes.
   */
  optimistic: ChatMessage[];
  /** Title returned with the most recent first-message response (null otherwise). */
  liveTitle: string | null;
  resetOptimistic: () => void;
}

export function useChatSend({ sessionId, type = 'chat' }: UseChatSendArgs): UseChatSendResult {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<ChatSendError | null>(null);
  const [lastUsage, setLastUsage] = useState<ChatUsage | null>(null);
  const [lastProducts, setLastProducts] = useState<ChatProduct[]>([]);
  const [optimistic, setOptimistic] = useState<ChatMessage[]>([]);
  const [liveTitle, setLiveTitle] = useState<string | null>(null);

  // Reset local state when the user navigates to a different session.
  useEffect(() => {
    setOptimistic([]);
    setError(null);
    setLiveTitle(null);
  }, [sessionId]);

  const resetOptimistic = useCallback(() => setOptimistic([]), []);

  const send = useCallback(
    async (text: string): Promise<SendResult | null> => {
      const trimmed = text.trim();
      if (!trimmed || isSending) return null;
      if (!user) {
        setError({ code: 'auth', message: 'You need to be signed in to chat.' });
        return null;
      }

      setError(null);
      setIsSending(true);
      setOptimistic((prev) => [
        ...prev,
        { role: 'user', content: trimmed, created_at: new Date().toISOString() },
      ]);

      try {
        // Backend treats an omitted/null session_id as "create new session".
        // user_id is NOT sent — backend derives it from the JWT (defends IDOR).
        const body: Record<string, unknown> = {
          message: trimmed,
          candidate_pool: 20,
          top_k: 5,
          show_reasoning: false,
          type,
        };
        if (sessionId) body.session_id = sessionId;

        const res = await fetch(CHAT_ENDPOINT, {
          method: 'POST',
          headers: {
            ...(await authHeaders()),
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
        });

        if (!res.ok) {
          const errBody = (await res.json().catch(() => ({}))) as {
            detail?: unknown;
            error?: string;
          };
          const message =
            typeof errBody.error === 'string'
              ? errBody.error
              : typeof errBody.detail === 'string'
                ? errBody.detail
                : `Request failed (${res.status})`;
          setError({
            code:
              res.status >= 500
                ? 'upstream'
                : res.status === 422
                  ? 'validation'
                  : 'unknown',
            message,
          });
          return null;
        }

        const data = (await res.json()) as ChatResponse;
        setLastUsage(data.usage ?? null);
        setLastProducts(data.products ?? []);
        if (data.title) setLiveTitle(data.title);

        setOptimistic((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: data.answer ?? '',
            created_at: new Date().toISOString(),
          },
        ]);

        // Refresh persisted data so the sidebar reflects new sessions/titles.
        queryClient.invalidateQueries({
          queryKey: ['chat_messages', user.id, data.session_id, type],
        });
        queryClient.invalidateQueries({ queryKey: ['chat_sessions', user.id] });

        return {
          session_id: data.session_id,
          title: data.title ?? null,
          answer: data.answer,
        };
      } catch (err) {
        setError({
          code: 'network',
          message: err instanceof Error ? err.message : 'Network error',
        });
        return null;
      } finally {
        setIsSending(false);
      }
    },
    [isSending, user, sessionId, type, queryClient],
  );

  return {
    send,
    isSending,
    error,
    lastUsage,
    lastProducts,
    optimistic,
    liveTitle,
    resetOptimistic,
  };
}
