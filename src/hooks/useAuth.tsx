import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";
import type { ProfileRow } from "../lib/database.types";
import { fetchAdminGate } from "../lib/admin";
import { getProfile } from "../lib/profile";
import { syncLocaleFromProfile } from "../i18n";
import { assertStrongPassword } from "../lib/passwordPolicy";

type AuthContextValue = {
  user: User | null;
  session: Session | null;
  profile: ProfileRow | null;
  loading: boolean;
  isAdmin: boolean;
  adminReady: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<{ needsConfirm: boolean }>;
  signOut: () => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  refreshProfile: () => Promise<ProfileRow | null>;
  refreshAdmin: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminReady, setAdminReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const localeSyncedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!session?.user) {
      setProfile(null);
      setIsAdmin(false);
      setAdminReady(true);
      localeSyncedFor.current = null;
      return;
    }
    setAdminReady(false);
    let gateMounted = true;
    fetchAdminGate()
      .then((gate) => {
        if (!gateMounted) return;
        setIsAdmin(gate.is_admin);
        setAdminReady(true);
      })
      .catch(() => {
        if (!gateMounted) return;
        setIsAdmin(false);
        setAdminReady(true);
      });
    let mounted = true;
    getProfile()
      .then(async (row) => {
        if (!mounted) return;
        setProfile(row);
        if (localeSyncedFor.current !== session.user.id) {
          localeSyncedFor.current = session.user.id;
          await syncLocaleFromProfile(row.locale);
        }
      })
      .catch(() => {
        if (mounted) setProfile(null);
      });
    return () => {
      mounted = false;
      gateMounted = false;
    };
  }, [session?.user?.id]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      session,
      profile,
      loading,
      isAdmin,
      adminReady,
      signIn: async (email, password) => {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      },
      signUp: async (email, password) => {
        assertStrongPassword(password, email);
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/confirm` },
        });
        if (error) throw error;
        return { needsConfirm: !data.session };
      },
      signOut: async () => {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
      },
      updatePassword: async (password: string) => {
        assertStrongPassword(password, session?.user?.email ?? "");
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
      },
      requestPasswordReset: async (email: string) => {
        const clean = email.trim();
        if (!clean) throw new Error("Email required");
        const { error } = await supabase.auth.resetPasswordForEmail(clean, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
      },
      refreshProfile: async () => {
        if (!session?.user) {
          setProfile(null);
          return null;
        }
        const row = await getProfile();
        setProfile(row);
        return row;
      },
      refreshAdmin: async () => {
        if (!session?.user) {
          setIsAdmin(false);
          setAdminReady(true);
          return;
        }
        const gate = await fetchAdminGate();
        setIsAdmin(gate.is_admin);
        setAdminReady(true);
      },
    }),
    [session, profile, loading, isAdmin, adminReady],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
