import { supabase } from './supabase';

/**
 * Returns the `Authorization` header for the current Supabase session, plus
 * `Accept: application/json`. Use when you need to make a non-GET authed
 * request (POST chat/retrofit) and want to keep custom error handling.
 *
 * Throws `not_authenticated` if there's no current session.
 */
export async function authHeaders(): Promise<HeadersInit> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw new Error('not_authenticated');
  return {
    Authorization: `Bearer ${session.access_token}`,
    Accept: 'application/json',
  };
}

/**
 * GET a backend endpoint with the current Supabase access token attached as
 * a bearer. Use for any endpoint protected by `require_user` in app.py.
 *
 * Throws if the user is signed out (the calling hook should gate on `user`
 * via React Query's `enabled` flag before this is reached).
 */
export async function fetchAuthed<T>(url: string, signal?: AbortSignal): Promise<T> {
  const headers = await authHeaders();
  const res = await fetch(url, { signal, headers });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}
