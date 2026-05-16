import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { Database } from '../types/supabase';

export type Profile = Database['public']['Tables']['profiles']['Row'];

interface SignUpInput {
  email: string;
  password: string;
  fullName: string;
  company?: string;
  phone?: string;
}

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  session: Session | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (input: SignUpInput) => Promise<{ error: string | null; needsVerification: boolean }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchProfile = useCallback(async (userId: string): Promise<Profile | null> => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();
    if (error) {
      console.error('Failed to load profile:', error);
      return null;
    }
    return data;
  }, []);

  // Track the user-id whose profile we already fetched. Supabase fires both
  // INITIAL_SESSION and (often) SIGNED_IN/TOKEN_REFRESHED on page load, and
  // the old code path also did a manual getSession() — that combination
  // produced 3 redundant GET /profiles calls per refresh. Comparing against
  // this ref collapses them into one.
  const lastFetchedUserIdRef = useRef<string | null>(null);

  // Auth state subscription. onAuthStateChange fires INITIAL_SESSION exactly
  // once after subscribe (with whatever session the auth client restored, or
  // null), so we no longer need a separate getSession() call — the listener
  // is the single source of truth for both first-load and subsequent events.
  useEffect(() => {
    let mounted = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (!mounted) return;

      setSession(newSession);
      setUser(newSession?.user ?? null);

      const newUserId = newSession?.user?.id ?? null;

      // Only fetch the profile when the user actually changes. Token
      // refreshes and duplicate INITIAL_SESSION/SIGNED_IN events leave the
      // user-id the same, so we skip the network call.
      if (newUserId !== lastFetchedUserIdRef.current) {
        lastFetchedUserIdRef.current = newUserId;
        if (newUserId) {
          // Don't await supabase queries inside this callback — it deadlocks
          // the auth client's internal lock. Defer via setTimeout(0).
          setTimeout(() => {
            void fetchProfile(newUserId).then((p) => {
              if (mounted) setProfile(p);
            });
          }, 0);
        } else {
          setProfile(null);
        }
      }

      // INITIAL_SESSION delivers the restored session (or null) — use it
      // to flip the loading flag exactly once on first mount.
      if (event === 'INITIAL_SESSION') {
        setIsLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchProfile]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<{ error: string | null }> => {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      return { error: error ? error.message : null };
    },
    [],
  );

  const signUp = useCallback(
    async ({
      email,
      password,
      fullName,
      company,
      phone,
    }: SignUpInput): Promise<{ error: string | null; needsVerification: boolean }> => {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            company: company ?? null,
            phone: phone ?? null,
          },
        },
      });
      if (error) return { error: error.message, needsVerification: false };
      // If email confirmation is required, the session is null until the user clicks the link.
      const needsVerification = !data.session;
      return { error: null, needsVerification };
    },
    [],
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    // Bypass the dedupe — caller explicitly wants a fresh fetch.
    lastFetchedUserIdRef.current = null;
    const p = await fetchProfile(user.id);
    lastFetchedUserIdRef.current = user.id;
    setProfile(p);
  }, [user, fetchProfile]);

  return (
    <AuthContext.Provider
      value={{ user, profile, session, isLoading, signIn, signUp, signOut, refreshProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

/**
 * True if the current user has admin role. Admins always have premium features
 * and never expire — see public.is_admin_email() in supabase/schema.sql.
 */
export function useIsAdmin(): boolean {
  const { profile } = useAuth();
  return profile?.role === 'admin';
}

