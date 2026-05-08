import { useCallback, useRef, useState } from 'react';
import { env } from '../config/env';
import { useAuth } from '../context/AuthContext';
import { useQueryClient } from '@tanstack/react-query';
import type { Product } from '../types';

export type ChatRole = 'user' | 'assistant';
export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export type AskRoverContext =
  | { kind: 'product'; product: Product }
  | { kind: 'retrofit'; retrofit: { oldPart: PartRef; newPart: PartRef } }
  | { kind: 'general' };

interface PartRef {
  partNumber: string;
  name: string;
  manufacturer?: string;
}

export interface AskRoverError {
  code: 'quota' | 'auth' | 'network' | 'upstream' | 'unknown';
  message: string;
  /** Daily limit when code = 'quota' */
  limit?: number;
}

interface UseAskRoverOptions {
  context: AskRoverContext;
  initialGreeting?: string;
}

interface UseAskRoverResult {
  messages: ChatMessage[];
  send: (text: string) => Promise<void>;
  isStreaming: boolean;
  error: AskRoverError | null;
  reset: () => void;
}

const FUNCTION_URL = `${env.supabaseUrl}/functions/v1/chat-with-rover`;

/**
 * Build a serializable context payload for the edge function.
 * Strips React-specific fields and only sends what the LLM needs.
 */
function buildPayloadContext(context: AskRoverContext) {
  if (context.kind === 'product') {
    const p = context.product;
    return {
      kind: 'product' as const,
      product: {
        name: p.name,
        partNumber: p.partNumber,
        vendor: p.vendor,
        category: p.category,
        description: p.description,
        specs: p.specs,
        lifecycle: p.lifecycle,
        price: p.price,
        priceCurrency: p.priceCurrency,
        inStock: p.inStock,
      },
    };
  }
  if (context.kind === 'retrofit') {
    return { kind: 'retrofit' as const, retrofit: context.retrofit };
  }
  return { kind: 'general' as const };
}

export function useAskRover({ context, initialGreeting }: UseAskRoverOptions): UseAskRoverResult {
  const { session } = useAuth();
  const queryClient = useQueryClient();

  const [messages, setMessages] = useState<ChatMessage[]>(
    initialGreeting ? [{ role: 'assistant', content: initialGreeting }] : [],
  );
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<AskRoverError | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setMessages(initialGreeting ? [{ role: 'assistant', content: initialGreeting }] : []);
    setError(null);
    setIsStreaming(false);
  }, [initialGreeting]);

  const send = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isStreaming) return;

      const accessToken = session?.access_token;
      if (!accessToken) {
        setError({ code: 'auth', message: 'You need to be signed in to chat with Rover.' });
        return;
      }

      setError(null);

      // Snapshot the in-flight history (so we can send it without the empty
      // assistant placeholder).
      const historyForRequest: ChatMessage[] = [...messages, { role: 'user', content: trimmed }];

      // Show the user message + empty assistant placeholder immediately.
      setMessages([...historyForRequest, { role: 'assistant', content: '' }]);
      setIsStreaming(true);

      const ctrl = new AbortController();
      abortRef.current = ctrl;

      try {
        const res = await fetch(FUNCTION_URL, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
            apikey: env.supabaseAnonKey,
          },
          body: JSON.stringify({
            messages: historyForRequest.map((m) => ({ role: m.role, content: m.content })),
            context: buildPayloadContext(context),
          }),
          signal: ctrl.signal,
        });

        if (!res.ok) {
          // Quota / auth / upstream errors come back as JSON, not SSE.
          const data = (await res.json().catch(() => ({}))) as {
            error?: string;
            limit?: number;
            detail?: string;
          };
          if (res.status === 429) {
            setError({
              code: 'quota',
              message: "You've used your daily Rover token quota. Upgrade for more.",
              limit: data.limit,
            });
          } else if (res.status === 401) {
            setError({ code: 'auth', message: 'Your session expired. Please sign in again.' });
          } else {
            setError({
              code: res.status >= 500 ? 'upstream' : 'unknown',
              message: data.error || data.detail || `Request failed (${res.status})`,
            });
          }
          // Drop the empty assistant placeholder.
          setMessages(historyForRequest);
          setIsStreaming(false);
          return;
        }

        if (!res.body) throw new Error('No response body');

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        // Stream-parse SSE frames.
        // OpenAI/OpenRouter format: each frame = "data: {json}\n\n", final = "data: [DONE]"
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          let nlIdx;
          while ((nlIdx = buffer.indexOf('\n')) !== -1) {
            const line = buffer.slice(0, nlIdx).trim();
            buffer = buffer.slice(nlIdx + 1);
            if (!line.startsWith('data:')) continue;

            const payload = line.slice(5).trim();
            if (!payload || payload === '[DONE]') continue;

            try {
              const evt = JSON.parse(payload);
              const delta: string | undefined = evt.choices?.[0]?.delta?.content;
              if (delta) {
                setMessages((prev) => {
                  const next = [...prev];
                  const last = next[next.length - 1];
                  if (last && last.role === 'assistant') {
                    next[next.length - 1] = { ...last, content: last.content + delta };
                  }
                  return next;
                });
              }
            } catch {
              // Ignore malformed frames (heartbeats, etc.)
            }
          }
        }
      } catch (err) {
        if (ctrl.signal.aborted) return;
        setError({
          code: 'network',
          message: err instanceof Error ? err.message : 'Network error',
        });
        // Drop the empty placeholder if the request never produced tokens.
        setMessages((prev) => {
          const last = prev[prev.length - 1];
          if (last?.role === 'assistant' && last.content === '') return prev.slice(0, -1);
          return prev;
        });
      } finally {
        setIsStreaming(false);
        abortRef.current = null;
        // Refresh the chat usage query so the menu bar updates.
        queryClient.invalidateQueries({ queryKey: ['chat_usage'] });
      }
    },
    [context, messages, isStreaming, session, queryClient],
  );

  return { messages, send, isStreaming, error, reset };
}
