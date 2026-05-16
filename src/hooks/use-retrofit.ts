import { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { env } from '../config/env';
import { authHeaders, fetchAuthed } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const ENDPOINT = `${env.apiUrl}/retrofit`;
const SESSIONS_ENDPOINT = `${env.apiUrl}/api/retrofit/sessions`;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface RetrofitProduct {
  id: string;
  name: string;
  manufacturer_part_number: string;
  description?: string | null;
  specifications?: Record<string, string> | null;
  series?: string | null;
  family?: string | null;
  lifecycle: string;
  in_stock?: boolean;
  price?: number | null;
  currency?: string | null;
}

export interface RetrofitSuggestedProduct extends RetrofitProduct {
  similarity: number;
  rerank_score?: number;
}

export interface RetrofitUsage {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  context_window: number;
  percent_used: number;
  tokens_remaining: number;
  near_limit: boolean;
  suggest_new_chat: boolean;
}

export type SpecDiffStatus = 'same' | 'different' | 'missing' | 'new';

export interface SpecDiffEntry {
  key: string;
  original: string | null;
  alternative: string | null;
  status: SpecDiffStatus;
  /** Backend-formatted numeric delta when comparable (e.g. "-295 g"). Null when the values aren't numeric or no delta makes sense. */
  difference: string | null;
  /** 0–1 similarity score from the backend's LLM-driven diff. */
  llm_similarity: number;
}

export interface RetrofitResponse {
  original_product: RetrofitProduct | null;
  suggested_product: RetrofitSuggestedProduct | null;
  spec_diff: SpecDiffEntry[];
  answer: string;
  session_id: string;
  title: string | null;
  usage: RetrofitUsage;
}

/** A user→assistant retrofit turn. Either freshly sent or parsed from history. */
export interface RetrofitTurn {
  key: string;
  query: string;
  original_product: RetrofitProduct | null;
  suggested_product: RetrofitSuggestedProduct | null;
  /** Computed live by the backend; rebuilt on history load from product specs. */
  spec_diff: SpecDiffEntry[];
  similarity: number | null;
  answer: string;
  created_at?: string;
}

export interface RetrofitSessionSummary {
  session_id: string;
  title: string | null;
  last_at: string;
}

interface RetrofitMessageRow {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export interface RetrofitSendError {
  code: 'auth' | 'network' | 'upstream' | 'validation' | 'not_found' | 'unknown';
  message: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * The retrofit backend stores assistant rows as JSON-stringified
 * `{answer, original_product, suggested_product, similarity}`. Parse it back
 * out for the comparison card. Falls back gracefully on legacy rows that
 * stored plain text.
 */
interface ParsedAssistant {
  answer: string;
  original_product: RetrofitProduct | null;
  suggested_product: RetrofitSuggestedProduct | null;
  similarity: number | null;
  /** Persisted by the backend when available; null for legacy rows. */
  spec_diff: SpecDiffEntry[] | null;
}

function parseAssistantContent(content: string): ParsedAssistant {
  try {
    const obj = JSON.parse(content);
    if (obj && typeof obj === 'object' && typeof obj.answer === 'string') {
      return {
        answer: obj.answer,
        original_product: obj.original_product ?? null,
        suggested_product: obj.suggested_product ?? null,
        similarity:
          typeof obj.similarity === 'number'
            ? obj.similarity
            : obj.suggested_product?.similarity ?? null,
        spec_diff: Array.isArray(obj.spec_diff) ? (obj.spec_diff as SpecDiffEntry[]) : null,
      };
    }
  } catch {
    // not JSON — treat as plain markdown
  }
  return {
    answer: content,
    original_product: null,
    suggested_product: null,
    similarity: null,
    spec_diff: null,
  };
}

/**
 * Recompute the spec_diff client-side for persisted history. The backend only
 * stores the two products' `specifications` objects, not the diff array.
 */
function computeSpecDiff(
  original: RetrofitProduct | null,
  suggested: RetrofitSuggestedProduct | null,
): SpecDiffEntry[] {
  const a = original?.specifications ?? {};
  const b = suggested?.specifications ?? {};
  const seen = new Set<string>();
  const order: string[] = [];
  for (const k of Object.keys(a)) {
    seen.add(k);
    order.push(k);
  }
  for (const k of Object.keys(b)) {
    if (!seen.has(k)) {
      seen.add(k);
      order.push(k);
    }
  }
  return order.map((key) => {
    const ov = a[key] ?? null;
    const bv = b[key] ?? null;
    let status: SpecDiffStatus;
    if (ov !== null && bv !== null) status = ov === bv ? 'same' : 'different';
    else if (ov !== null && bv === null) status = 'missing';
    else status = 'new';
    return {
      key,
      original: ov,
      alternative: bv,
      status,
      difference: null,
      llm_similarity: status === 'same' ? 1 : 0,
    };
  });
}

/** Pair user → assistant rows from chat_messages into Q→A turns. */
function rowsToTurns(rows: RetrofitMessageRow[]): RetrofitTurn[] {
  const out: RetrofitTurn[] = [];
  let pendingQuery: string | null = null;
  let pendingId: number | null = null;
  for (const m of rows) {
    if (m.role === 'user') {
      pendingQuery = m.content;
      pendingId = m.id;
    } else if (m.role === 'assistant' && pendingQuery !== null) {
      const parsed = parseAssistantContent(m.content);
      out.push({
        key: `p-${pendingId ?? out.length}`,
        query: pendingQuery,
        original_product: parsed.original_product,
        suggested_product: parsed.suggested_product,
        // Prefer the backend's persisted spec_diff (carries the LLM's
        // semantic similarity per row). Fall back to client-side string
        // equality only for legacy rows that predate spec_diff persistence.
        spec_diff:
          parsed.spec_diff ??
          computeSpecDiff(parsed.original_product, parsed.suggested_product),
        similarity: parsed.similarity,
        answer: parsed.answer,
        created_at: m.created_at,
      });
      pendingQuery = null;
      pendingId = null;
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Sessions list
// ---------------------------------------------------------------------------

export function useRetrofitSessions() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['retrofit_sessions', user?.id],
    queryFn: ({ signal }) =>
      fetchAuthed<RetrofitSessionSummary[]>(SESSIONS_ENDPOINT, signal),
    enabled: Boolean(user),
    staleTime: 10_000,
    retry: false,
  });
}

// ---------------------------------------------------------------------------
// Persisted retrofit messages (parsed into Q→A turns)
// ---------------------------------------------------------------------------

export function useRetrofitTurns(sessionId: string | null) {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ['retrofit_messages', user?.id, sessionId],
    queryFn: ({ signal }) =>
      fetchAuthed<RetrofitMessageRow[]>(
        `${SESSIONS_ENDPOINT}/${encodeURIComponent(sessionId!)}`,
        signal,
      ),
    enabled: Boolean(user) && Boolean(sessionId),
    // Load once per mount; don't refetch over live turns and duplicate them.
    staleTime: Infinity,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    retry: false,
  });
  return {
    ...query,
    turns: query.data ? rowsToTurns(query.data) : [],
  };
}

// ---------------------------------------------------------------------------
// Send a retrofit query — POST /retrofit
// ---------------------------------------------------------------------------

interface UseRetrofitSendArgs {
  sessionId: string | null;
}

interface UseRetrofitSendResult {
  send: (text: string) => Promise<RetrofitResponse | null>;
  isSending: boolean;
  error: RetrofitSendError | null;
  /** Live turns appended in this mount (rich UI source of truth). */
  turns: RetrofitTurn[];
  /** Title returned on the first message of a new session. */
  liveTitle: string | null;
  reset: () => void;
}

export function useRetrofitSend({ sessionId }: UseRetrofitSendArgs): UseRetrofitSendResult {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<RetrofitSendError | null>(null);
  const [turns, setTurns] = useState<RetrofitTurn[]>([]);
  const [liveTitle, setLiveTitle] = useState<string | null>(null);
  const prevSessionIdRef = useRef<string | null>(sessionId);
  const sendingRef = useRef(false);

  // Reset live state only when explicitly switching between existing sessions
  // — not when the first send fills in a previously-null sessionId.
  useEffect(() => {
    const prev = prevSessionIdRef.current;
    if (prev && prev !== sessionId) {
      setTurns([]);
      setError(null);
      setLiveTitle(null);
    }
    prevSessionIdRef.current = sessionId;
  }, [sessionId]);

  const reset = useCallback(() => {
    setTurns([]);
    setError(null);
    setLiveTitle(null);
  }, []);

  const send = useCallback(
    async (text: string): Promise<RetrofitResponse | null> => {
      const trimmed = text.trim();
      if (!trimmed || sendingRef.current) return null;
      if (!user) {
        setError({ code: 'auth', message: 'You need to be signed in to use Retrofit Studio.' });
        return null;
      }

      sendingRef.current = true;
      setError(null);
      setIsSending(true);

      try {
        // user_id is NOT sent — backend derives it from the JWT (defends IDOR).
        const body: Record<string, unknown> = {
          message: trimmed,
        };
        if (sessionId) body.session_id = sessionId;

        const res = await fetch(ENDPOINT, {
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
            typeof errBody.detail === 'string'
              ? errBody.detail
              : typeof errBody.error === 'string'
                ? errBody.error
                : `Request failed (${res.status})`;
          const code: RetrofitSendError['code'] =
            res.status === 404
              ? 'not_found'
              : res.status === 422
                ? 'validation'
                : res.status >= 500
                  ? 'upstream'
                  : 'unknown';
          setError({ code, message });
          return null;
        }

        const data = (await res.json()) as RetrofitResponse;
        if (data.title) setLiveTitle(data.title);

        const turn: RetrofitTurn = {
          key: `${data.session_id}-${Date.now()}`,
          query: trimmed,
          original_product: data.original_product,
          suggested_product: data.suggested_product,
          spec_diff: data.spec_diff ?? [],
          similarity: data.suggested_product?.similarity ?? null,
          answer: data.answer,
          created_at: new Date().toISOString(),
        };
        setTurns((prev) => [...prev, turn]);

        // Refresh sidebar so the new session shows up. Don't invalidate the
        // messages query — `staleTime: Infinity` plus the live turn covers
        // rendering for this mount.
        queryClient.invalidateQueries({ queryKey: ['retrofit_sessions', user.id] });

        return data;
      } catch (err) {
        setError({
          code: 'network',
          message: err instanceof Error ? err.message : 'Network error',
        });
        return null;
      } finally {
        sendingRef.current = false;
        setIsSending(false);
      }
    },
    [user, sessionId, queryClient],
  );

  return { send, isSending, error, turns, liveTitle, reset };
}
