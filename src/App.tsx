
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/context/ThemeContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { AuthProvider } from "@/context/AuthContext";
import { SettingsProvider } from "@/context/SettingsContext";
import Home from "./pages/Home";
import { AmbientProvider, AmbientBackground } from "@/context/AmbientContext";
import { useTVNavigation } from "@/hooks/useTVNavigation";
import { HelmetProvider } from "react-helmet-async";
import { SEO } from "@/components/SEO";
import { useRemoteControl } from "@/hooks/useRemoteControl";
import { useAdGuard } from "@/hooks/useAdGuard";
import { VirtualCursor } from "@/components/ui/VirtualCursor";
import { useState, useEffect, lazy, Suspense, Component, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Analytics } from "@vercel/analytics/react";

/** Recovers automatically from stale-chunk errors after a fresh deploy */
class RouteErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: Error) {
    const msg = error?.message || "";
    const isChunkError =
      msg.includes("Failed to fetch dynamically imported module") ||
      msg.includes("Importing a module script failed") ||
      msg.includes("ChunkLoadError");
    if (!isChunkError) return;

    // Allow at most one automatic recovery every 10s to avoid reload loops.
    const now = Date.now();
    const last = Number(sessionStorage.getItem("bnkhub_chunk_reload_ts") || 0);
    if (now - last < 10000) return;
    sessionStorage.setItem("bnkhub_chunk_reload_ts", String(now));

    // A stale Service Worker / cache can keep serving an old index.html that points
    // to chunks removed by a newer deploy. Drop them, then hard-reload with a
    // cache-busting param so a fresh build is fetched.
    const dropCaches =
      "caches" in window
        ? caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))).catch(() => {})
        : Promise.resolve();
    const dropSw =
      "serviceWorker" in navigator
        ? navigator.serviceWorker.getRegistrations().then((rs) => Promise.all(rs.map((r) => r.unregister()))).catch(() => {})
        : Promise.resolve();

    Promise.all([dropCaches, dropSw]).finally(() => {
      const url = new URL(window.location.href);
      url.searchParams.set("_r", String(now));
      window.location.replace(url.toString());
    });
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4 p-6 text-center">
          <p className="text-white/80 text-sm">حدث خطأ أثناء تحميل الصفحة.</p>
          <button
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded-full bg-accent text-accent-foreground font-bold text-sm"
          >
            إعادة التحميل
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const Movie = lazy(() => import("./pages/Movie"));
const Series = lazy(() => import("./pages/Series"));
const Download = lazy(() => import("./pages/Download"));
const Ios = lazy(() => import("./pages/ios"));
const Search = lazy(() => import("./pages/Search"));
const Catalog = lazy(() => import("./pages/Catalog"));
const Auth = lazy(() => import("./pages/Auth"));
const DesktopAuth = lazy(() => import("./pages/DesktopAuth"));
const Profile = lazy(() => import("./pages/Profile"));
const Admin = lazy(() => import("./pages/Admin"));
const MyList = lazy(() => import("./pages/MyList"));
const Remote = lazy(() => import("./pages/Remote"));
const Person = lazy(() => import("./pages/Person"));
const ComingSoon = lazy(() => import("./pages/ComingSoon"));
const Matches = lazy(() => import("./pages/Matches"));
const MatchPlayer = lazy(() => import("./pages/MatchPlayer"));
const WatchParty = lazy(() => import("./pages/WatchParty"));
const AlgerianSeriesPage = lazy(() => import("./pages/AlgerianSeriesPage"));
const Player = lazy(() => import("./pages/Player"));
const NotFound = lazy(() => import("./pages/NotFound.tsx"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Terms = lazy(() => import("./pages/Terms"));
const Faq = lazy(() => import("./pages/Faq"));

const PageLoader = () => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <div className="w-10 h-10 rounded-full border-2 border-accent/20 border-t-accent animate-spin" />
  </div>
);

/**
 * Garde d'accès : tant qu'aucun utilisateur n'est authentifié, l'application
 * redirige systématiquement vers la page d'inscription/connexion (/auth).
 */
const RequireAuth = () => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <PageLoader />;

  if (!user) {
    return (
      <Navigate
        to="/auth"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  return <Outlet />;
};

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes (data remains fresh)
      gcTime: 1000 * 60 * 30, // 30 minutes (cache persists)
      refetchOnWindowFocus: false,
      retry: 1,
    }
  }
});

import { useNavigate } from "react-router-dom";
import { useRemoteButtons } from "@/hooks/useRemoteButtons";

const TVNavigationActivator = () => {
  const [tvSessionId] = useState(() => Math.random().toString(36).substring(7));
  const navigate = useNavigate();
  useTVNavigation();
  useRemoteButtons(); // Enable enhanced remote button handling
  const { lastCommand } = useRemoteControl(tvSessionId);
  
  useEffect(() => {
    if (lastCommand?.startsWith("NAV:")) {
      const path = lastCommand.replace("NAV:", "");
      navigate(path);
    } else if (lastCommand?.startsWith("KEYBOARD:")) {
      const text = lastCommand.replace("KEYBOARD:", "");
      navigate(`/search?q=${encodeURIComponent(text)}`, { replace: true });
    }
  }, [lastCommand, navigate]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      (window as any).tvSessionId = tvSessionId;
    }
  }, [tvSessionId]);

  return null;
};

const SiteVisitTracker = () => {
  useEffect(() => {
    const trackVisit = async () => {
      try {
        let visitorId = localStorage.getItem("bnkhub_visitor_id");
        if (!visitorId) {
          visitorId = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2) + Date.now().toString(36);
          localStorage.setItem("bnkhub_visitor_id", visitorId);
        }
        
        // Try to insert the visitor ID. Will fail silently if already exists (due to RLS or unique constraint), which is fine.
        await supabase.from('site_visits').insert([{ session_id: visitorId }]);
      } catch (err) {
        // Ignore tracking errors
      }
    };
    trackVisit();
  }, []);

  return null;
};

import { Onboarding } from "@/components/ui/Onboarding";
import { SplashScreen } from "@/components/SplashScreen";
import { OfflineBanner } from "@/components/pwa/OfflineBanner";
import { initNotifications, recordVisitAndRunSmartNotifications } from "@/services/notifications";
import { ensureKabyleFilms, ensureKabyleSeries } from "@/services/customContent";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";

const NotificationManager = () => {
  const { user } = useAuth();
  const { lang } = useLanguage();

  useEffect(() => {
    initNotifications();
  }, []);

  useEffect(() => {
    const activeId = user?.id || "guest";
    recordVisitAndRunSmartNotifications(activeId, lang);
  }, [user?.id, lang]);

  return null;
};

const AppContent = () => {
  useEffect(() => { ensureKabyleFilms(); ensureKabyleSeries(); }, []);
  useAdGuard();
  return (
  <HelmetProvider>
    <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <AmbientProvider>
        <div className="relative min-h-screen bg-background">
          <AmbientBackground />
          <div className="relative z-10">
            <SettingsProvider>
              <LanguageProvider>
                <AuthProvider>
                  <TooltipProvider>
                    <Toaster />
                    <Sonner />
                    <SEO />
                    <OfflineBanner />
                    <NotificationManager />
                    <BrowserRouter>
                      <SiteVisitTracker />
                      <TVNavigationActivator />
                      <VirtualCursor />
                      <RouteErrorBoundary>
                      <Suspense fallback={<PageLoader />}>
                        <Routes>
                          {/* Routes publiques (accessibles sans compte) */}
                          <Route path="/auth" element={<Auth />} />
                          <Route path="/auth-desktop" element={<DesktopAuth />} />
                          <Route path="/privacy" element={<Privacy />} />
                          <Route path="/terms" element={<Terms />} />
                          <Route path="/faq" element={<Faq />} />
                          <Route path="/download" element={<Download />} />
                          <Route path="/ios" element={<Ios />} />
                          <Route path="/tv" element={<Download />} />
                          <Route path="/dl" element={<Download />} />
                          <Route path="/landing" element={<Navigate to="/" replace />} />

                          {/* Routes protégées : redirigent vers /auth si non connecté */}
                          <Route element={<RequireAuth />}>
                            <Route path="/" element={<Home />} />
                            <Route path="/movies" element={<Catalog mode="movies" />} />
                            <Route path="/series" element={<Catalog mode="series" />} />
                            <Route path="/movie/:id" element={<Movie />} />
                            <Route path="/series/:id" element={<Series />} />
                            <Route path="/search" element={<Search />} />
                            <Route path="/profile" element={<Profile />} />
                            <Route path="/my-list" element={<MyList />} />
                            <Route path="/admin" element={<Admin />} />
                            <Route path="/remote" element={<Remote />} />
                            <Route path="/person/:id" element={<Person />} />
                            <Route path="/coming-soon" element={<ComingSoon />} />
                            <Route path="/matches" element={<Matches />} />
                            <Route path="/matches/:id" element={<MatchPlayer />} />
                            <Route path="/watch-party" element={<WatchParty />} />
                            <Route path="/algerian/:id" element={<AlgerianSeriesPage />} />
                            <Route path="/player/:type/:id" element={<Player />} />
                            <Route path="*" element={<NotFound />} />
                          </Route>
                        </Routes>
                      </Suspense>
                      </RouteErrorBoundary>
                    </BrowserRouter>
                    <Analytics />
                  </TooltipProvider>
                </AuthProvider>
              </LanguageProvider>
            </SettingsProvider>
          </div>
        </div>
      </AmbientProvider>
    </ThemeProvider>
    </QueryClientProvider>
  </HelmetProvider>
  );
};

const App = () => {
  const [showSplash, setShowSplash] = useState(() => {
    // Show splash only once per session
    if (sessionStorage.getItem("bnkhub_splash_shown")) return false;
    return true;
  });

  const handleSplashFinish = () => {
    setShowSplash(false);
    sessionStorage.setItem("bnkhub_splash_shown", "1");
  };

  return (
    <>
      {showSplash && <SplashScreen onFinish={handleSplashFinish} />}
      <AppContent />
    </>
  );
};

export default App;
