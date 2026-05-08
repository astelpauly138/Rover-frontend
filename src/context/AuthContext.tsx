import { createContext, useContext, useEffect, useState, useCallback } from 'react';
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

  // Initial session load + auth state subscription
  useEffect(() => {
    let cancelled = false;

    (async () => {
      console.log('[DEBUG] Auth: calling getSession()');
      const { data } = await supabase.auth.getSession();
      console.log('[DEBUG] Auth: getSession resolved, has session?', !!data.session);
      if (cancelled) return;
      setSession(data.session);
      setUser(data.session?.user ?? null);
      if (data.session?.user) {
        console.log('[DEBUG] Auth: fetching profile for', data.session.user.id);
        const p = await fetchProfile(data.session.user.id);
        console.log('[DEBUG] Auth: profile fetched, profile=', p);
        if (!cancelled) setProfile(p);
      }
      console.log('[DEBUG] Auth: setting isLoading=false');
      setIsLoading(false);
    })();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, newSession) => {
      console.log('[DEBUG] Auth: onAuthStateChange event=', event, 'has session?', !!newSession);
      setSession(newSession);
      setUser(newSession?.user ?? null);
      // IMPORTANT: do NOT await supabase queries inside this callback —
      // it deadlocks the auth client's internal lock. Fire-and-forget
      // via setTimeout so the listener returns immediately.
      if (newSession?.user) {
        const userId = newSession.user.id;
        setTimeout(() => {
          console.log('[DEBUG] Auth: deferred fetching profile for', userId);
          void fetchProfile(userId).then((p) => {
            console.log('[DEBUG] Auth: deferred profile fetched=', p);
            setProfile(p);
          });
        }, 0);
      } else {
        setProfile(null);
      }
    });

    return () => {
      cancelled = true;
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
    const p = await fetchProfile(user.id);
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

