/**
 * BNKhub — Contexte d'authentification.
 * Authentification réelle via Supabase (clés définies dans .env).
 * Aucune donnée d'authentification n'est stockée en localStorage maison :
 * la session est gérée par le client Supabase (persistSession).
 */
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import type { Session, User as SupabaseUser } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export interface User {
  id: string;
  email: string;
  user_metadata?: { username?: string; avatar_url?: string };
}

export interface SignUpResult {
  /** true lorsque Supabase exige une confirmation par e-mail avant la connexion. */
  needsConfirmation: boolean;
}

interface AuthCtx {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signOut: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, username?: string) => Promise<SignUpResult>;
  signInWithGoogle: (redirectTo?: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
}

const Ctx = createContext<AuthCtx | null>(null);

const mapUser = (u: SupabaseUser | null | undefined): User | null =>
  u
    ? {
        id: u.id,
        email: u.email ?? "",
        user_metadata: (u.user_metadata ?? {}) as User["user_metadata"],
      }
    : null;

/** Traduit les messages d'erreur Supabase les plus courants. */
export const authErrorMessage = (raw?: string): string => {
  const msg = (raw || "").toLowerCase();
  if (msg.includes("invalid login credentials")) return "E-mail ou mot de passe incorrect.";
  if (msg.includes("email not confirmed")) return "Veuillez confirmer votre adresse e-mail avant de vous connecter.";
  if (msg.includes("user already registered")) return "Un compte existe déjà avec cette adresse e-mail.";
  if (msg.includes("password should be at least")) return "Le mot de passe doit contenir au moins 6 caractères.";
  if (msg.includes("unable to validate email") || msg.includes("invalid email")) return "Adresse e-mail invalide.";
  if (msg.includes("email rate limit")) return "Trop de tentatives. Veuillez réessayer plus tard.";
  if (msg.includes("provider is not enabled")) return "La connexion Google n'est pas activée sur ce projet Supabase.";
  if (msg.includes("failed to fetch") || msg.includes("networkerror"))
    return "Connexion au serveur impossible. Vérifiez votre réseau.";
  return raw || "Erreur d'authentification.";
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    // Restaure la session existante (stockée par le client Supabase).
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setSession(data.session);
        setUser(mapUser(data.session?.user));
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    // Réagit à chaque changement d'état (connexion, déconnexion, refresh token).
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setUser(mapUser(newSession?.user));
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const signUp = async (email: string, password: string, username?: string): Promise<SignUpResult> => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { username: username?.trim() || email.split("@")[0] },
        emailRedirectTo: `${window.location.origin}/auth`,
      },
    });
    if (error) throw new Error(authErrorMessage(error.message));
    // Aucune session renvoyée => confirmation e-mail requise.
    return { needsConfirmation: !data.session };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(authErrorMessage(error.message));
  };

  const signInWithGoogle = async (redirectTo?: string) => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: redirectTo || `${window.location.origin}/`,
        queryParams: { prompt: "select_account" },
      },
    });
    if (error) throw new Error(authErrorMessage(error.message));
  };

  const resetPassword = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth`,
    });
    if (error) throw new Error(authErrorMessage(error.message));
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
  };

  return (
    <Ctx.Provider value={{ user, session, loading, signOut, signIn, signUp, signInWithGoogle, resetPassword }}>
      {children}
    </Ctx.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
