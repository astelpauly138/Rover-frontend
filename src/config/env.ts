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

export const env = {
  supabaseUrl: required('VITE_SUPABASE_URL', import.meta.env.VITE_SUPABASE_URL),
  supabaseAnonKey: required('VITE_SUPABASE_ANON_KEY', import.meta.env.VITE_SUPABASE_ANON_KEY),
  chatbotApiUrl: required('VITE_CHATBOT_API_URL', import.meta.env.VITE_CHATBOT_API_URL).replace(/\/$/, ''),
  apiUrl: required('VITE_API_URL', import.meta.env.VITE_API_URL).replace(/\/$/, ''),
} as const;
