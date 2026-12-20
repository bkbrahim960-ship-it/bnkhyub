/**
 * BNKhub — Persistent top floating frosted-glass navigation bar.
 */
import { Link, NavLink } from "react-router-dom";
import {
  Home,
  Clapperboard,
  Tv2,
  List,
  CalendarClock,
  Search,
  User,
  Settings,
  Baby,
  LogIn,
  Tv,
  Download,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";
import { useSettings } from "@/context/SettingsContext";

export const Sidebar = () => {
  const { lang, t } = useLanguage();
  const { user } = useAuth();
  const { kidsMode, toggleKidsMode } = useSettings();

  const navLinks = [
    { to: "/", label: t("nav_home"), icon: Home },
    { to: "/movies", label: t("nav_movies"), icon: Clapperboard },
    { to: "/series", label: t("nav_series"), icon: Tv2 },
    { to: "/my-list", label: lang === "ar" ? "قائمتي" : "Ma Liste", icon: List },
    { to: "/coming-soon", label: lang === "ar" ? "قريباً" : "Bientôt", icon: CalendarClock },
    { to: "/matches", label: lang === "ar" ? "مباريات" : "Matches", icon: Tv },
    { to: "/search", label: t("nav_search"), icon: Search },
    { to: "/download", label: lang === "ar" ? "التطبيق" : "App TV", icon: Download },
  ];

  if (user?.email === "bkbrahim960@gmail.com") {
    navLinks.push({ to: "/admin", label: t("nav_admin"), icon: Settings });
  }

  const navItemClass = (isActive: boolean) => {
    const base =
      "relative flex items-center gap-2.5 rounded-full px-4 lg:px-5 py-2.5 lg:py-3 text-sm lg:text-base font-semibold whitespace-nowrap transition-all duration-200 origin-center hover:scale-[1.06] focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/60";
    if (isActive) {
      return kidsMode
        ? `${base} bg-sky-500/20 text-sky-300 shadow-[inset_0_0_0_1px_rgba(56,189,248,0.35)]`
        : `${base} bg-accent/20 text-accent shadow-[inset_0_0_0_1px_rgba(var(--accent-rgb),0.45)]`;
    }
    return `${base} text-white/80 hover:text-white hover:bg-white/[0.09]`;
  };

  const iconClass = (isActive: boolean) =>
    `w-5 h-5 shrink-0 transition-colors ${
      isActive
        ? kidsMode
          ? "text-sky-300"
          : "text-accent"
        : "text-white/70 group-hover:text-white"
    }`;

  return (
    <div className="hidden md:block">
      {/* Persistent Top Floating Frosted-Glass Bar */}
      <header
        role="navigation"
        aria-label="Main navigation"
        className="fixed top-4 inset-x-4 z-50 flex justify-center pointer-events-none"
      >
        <div
          className={`pointer-events-auto max-w-[97vw] flex items-center gap-3 px-5 py-2.5 rounded-3xl backdrop-blur-2xl backdrop-saturate-150 transition-all duration-300 ${
            kidsMode
              ? "bg-[#0c1520]/45 border border-sky-400/30 shadow-[0_12px_40px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(125,211,252,0.18)]"
              : "bg-[#121218]/45 border border-white/15 shadow-[0_12px_40px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.14)]"
          }`}
        >
          {/* Brand Logo */}
          <Link
            to="/"
            className="shrink-0 flex items-center px-2 py-1 group"
            aria-label="BNKhub"
          >
            <img
              src="/logo.png"
              alt="BNKhub"
              className="h-10 lg:h-12 w-auto object-contain transition-transform duration-300 group-hover:scale-105 drop-shadow-[0_0_20px_rgba(var(--accent-rgb),0.4)]"
            />
          </Link>

          <div className="h-7 w-px bg-white/15 shrink-0" />

          {/* Navigation Links */}
          <nav className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {navLinks.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.to === "/"}
                data-tv-nav="main"
                className={({ isActive }) => `group ${navItemClass(isActive)}`}
              >
                {({ isActive }) => (
                  <>
                    <l.icon className={iconClass(isActive)} />
                    <span>{l.label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="h-7 w-px bg-white/15 shrink-0" />

          {/* Right Actions: Kids + Sign In + Profile */}
          <div className="shrink-0 flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleKidsMode}
              title={
                kidsMode
                  ? lang === "ar"
                    ? "إيقاف وضع الأطفال"
                    : "Désactiver Enfants"
                  : lang === "ar"
                    ? "وضع الأطفال"
                    : "Mode Enfants"
              }
              className={`group ${navItemClass(kidsMode)}`}
            >
              <Baby className={iconClass(kidsMode)} />
              <span className="hidden xl:inline">{lang === "ar" ? "أطفال" : "Kids"}</span>
            </button>

            {!user && (
              <NavLink
                to="/auth-desktop"
                className={({ isActive }) => `group ${navItemClass(isActive)}`}
              >
                {({ isActive }) => (
                  <>
                    <LogIn className={iconClass(isActive)} />
                    <span className="hidden lg:inline">{t("auth_signin")}</span>
                  </>
                )}
              </NavLink>
            )}

            <NavLink
              to="/profile"
              end
              data-tv-nav="main"
              className={({ isActive }) => `group ${navItemClass(isActive)}`}
            >
              {({ isActive }) => (
                <>
                  <User className={iconClass(isActive)} />
                  <span className="hidden xl:inline">{t("nav_profile")}</span>
                </>
              )}
            </NavLink>
          </div>
        </div>
      </header>
    </div>
  );
};
