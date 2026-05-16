/**
 * Typed access to Vite environment variables.
 * Throws at module load if required values are missing — fail fast.
 */

function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${name}. Copy .env.example to .env.local and fill in your Supabase credentials.`,
    );
  }
  return value;
}

function stripTrailingSlash(value: string): string {
  return value.replace(/\/$/, '');
}

export const env = {
  supabaseUrl: required('VITE_SUPABASE_URL', import.meta.env.VITE_SUPABASE_URL),
  supabaseAnonKey: required('VITE_SUPABASE_ANON_KEY', import.meta.env.VITE_SUPABASE_ANON_KEY),
  // Primary backend — every API call is tried here first.
  apiUrl: stripTrailingSlash(required('VITE_API_URL', import.meta.env.VITE_API_URL)),
  // Optional secondary backend. When set, network failures against apiUrl
  // transparently retry against this URL via the fetch wrapper in
  // src/lib/apiFallback.ts. Leave empty to disable failover.
  apiUrlFallback: stripTrailingSlash(import.meta.env.VITE_API_URL_FALLBACK ?? ''),
} as const;
