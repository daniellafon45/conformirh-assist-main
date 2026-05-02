import { createContext, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { syncNewAdminTemplates } from '@/lib/user-sync';
import { cleanupLegacyThemeKeys, loadUserTheme, resetThemeAfterSignOut } from '@/lib/theme';
import { isPublicAuthPathname } from '@/lib/public-auth-routes';
import { loadUserLanguage, resetLanguageToDefault } from '@/lib/language';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signUp: (email: string, password: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const lastSyncedUserRef = useRef<string | null>(null);

  useEffect(() => {
    cleanupLegacyThemeKeys();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
      if (event === 'SIGNED_IN' && session?.user?.id) {
        loadUserLanguage(session.user.id).catch(() => {});
      }
      if (event === 'USER_UPDATED' && session?.user?.id) {
        loadUserLanguage(session.user.id).catch(() => {});
        if (!isPublicAuthPathname(window.location.pathname)) {
          loadUserTheme(session.user.id).catch(() => {});
        }
      }
      if (event === 'SIGNED_OUT') {
        resetThemeAfterSignOut();
        resetLanguageToDefault();
      }
      if (event === 'PASSWORD_RECOVERY') {
        try {
          sessionStorage.setItem('conformirh_password_recovery_pending', '1');
        } catch {
          /* ignore */
        }
        if (!window.location.pathname.startsWith('/reset-password')) {
          window.location.assign('/reset-password');
        }
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
      if (session?.user?.id) {
        loadUserLanguage(session.user.id).catch(() => {});
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!user?.id) {
      lastSyncedUserRef.current = null;
      return;
    }
    if (lastSyncedUserRef.current === user.id) return;
    lastSyncedUserRef.current = user.id;
    syncNewAdminTemplates(user.id).catch((err) => {
      console.warn('Silent template sync failed:', err);
    });
  }, [user?.id]);

  const signUp = async (email: string, password: string) => {
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };

  const signOut = async () => {
    resetThemeAfterSignOut();
    resetLanguageToDefault();
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    localStorage.removeItem('conformirh_admin_override');
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, signUp, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
