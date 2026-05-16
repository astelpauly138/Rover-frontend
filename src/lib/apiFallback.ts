/**
 * Transparent ngrok-first / localhost-fallback shim over window.fetch.
 *
 * Only intercepts requests whose URL starts with env.apiUrl (the primary
 * backend). On NETWORK error — fetch throws TypeError (DNS, refused,
 * blocked by CORS, ngrok cold-start failure) — retries the same request
 * against env.apiUrlFallback transparently.
 *
 * 5xx responses are NOT retried. They reached the backend; re-firing a
 * mutating request (POST/DELETE) against a different backend could create
 * duplicates. If you specifically want 5xx failover for a read-only call,
 * do it at the call site.
 *
 * Also injects `ngrok-skip-browser-warning` so ngrok's free-tier doesn't
 * return its HTML interstitial in place of the JSON response.
 *
 * No-op if env.apiUrlFallback is not configured.
 */

import { env } from '../config/env';

const originalFetch = window.fetch.bind(window);

function urlFromInput(input: RequestInfo | URL): string {
  if (typeof input === 'string') return input;
  if (input instanceof URL) return input.toString();
  return input.url;
}

function isPrimaryApi(url: string): boolean {
  return url.startsWith(env.apiUrl);
}

function withFallbackBase(url: string): string {
  return env.apiUrlFallback + url.slice(env.apiUrl.length);
}

function isNgrokUrl(url: string): boolean {
  return /\.ngrok(-free)?\.(dev|app|io)/.test(url);
}

function withSkipWarning(init: RequestInit | undefined, url: string): RequestInit | undefined {
  if (!isNgrokUrl(url)) return init;
  const headers = new Headers(init?.headers);
  if (!headers.has('ngrok-skip-browser-warning')) {
    headers.set('ngrok-skip-browser-warning', 'true');
  }
  return { ...(init ?? {}), headers };
}

export function installApiFallback(): void {
  if (!env.apiUrlFallback) return;

  window.fetch = async (input, init) => {
    const url = urlFromInput(input);
    if (!isPrimaryApi(url)) return originalFetch(input, init);

    const primaryInit = withSkipWarning(init, url);
    try {
      return await originalFetch(input, primaryInit);
    } catch (err) {
      // Caller-driven abort: propagate, don't paper over their intent.
      if (init?.signal?.aborted) throw err;

      const fallbackUrl = withFallbackBase(url);
      const fallbackInit = withSkipWarning(init, fallbackUrl);
      const fallbackInput =
        typeof input === 'string' || input instanceof URL
          ? fallbackUrl
          : new Request(fallbackUrl, input);
      return originalFetch(fallbackInput, fallbackInit);
    }
  };
}
