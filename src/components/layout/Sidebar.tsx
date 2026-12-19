/**
 * BNKhub — Top floating frosted-glass navigation bar (desktop/TV).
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
      "relative flex items-center gap-2 rounded-full px-3.5 py-2 text-xs lg:text-sm font-medium whitespace-nowrap transition-all duration-200 hover:scale-[1.04] focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/60";
    if (isActive) {
      return kidsMode
        ? `${base} bg-sky-500/20 text-sky-300 shadow-[inset_0_0_0_1px_rgba(56,189,248,0.35)]`
        : `${base} bg-accent/20 text-accent shadow-[inset_0_0_0_1px_rgba(var(--accent-rgb),0.4)]`;
    }
    return `${base} text-white/75 hover:text-white hover:bg-white/[0.08]`;
  };

  const iconClass = (isActive: boolean) =>
    `w-4 h-4 shrink-0 transition-colors ${
      isActive
        ? kidsMode
          ? "text-sky-300"
          : "text-accent"
        : "text-white/65 group-hover:text-white"
    }`;

  return (
    <header
      role="navigation"
      aria-label="Main navigation"
      className="hidden md:flex fixed top-4 inset-x-4 z-50 justify-center pointer-events-none"
    >
      <div
        className={`pointer-events-auto max-w-[96vw] flex items-center gap-2 px-3 py-1.5 rounded-full backdrop-blur-3xl transition-all duration-300 ${
          kidsMode
            ? "bg-[#0c1520]/85 border border-sky-400/25 shadow-[0_12px_40px_rgba(0,0,0,0.45)]"
            : "bg-[#111116]/80 border border-accent/25 shadow-[0_16px_50px_rgba(0,0,0,0.75)]"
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
            className="h-8 lg:h-9 w-auto object-contain transition-transform duration-300 group-hover:scale-105 drop-shadow-[0_0_16px_rgba(var(--accent-rgb),0.35)]"
          />
        </Link>

        <div className="h-5 w-px bg-white/10 shrink-0" />

        {/* Navigation Links */}
        <nav className="flex items-center gap-1 overflow-x-auto no-scrollbar">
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

        <div className="h-5 w-px bg-white/10 shrink-0" />

        {/* Right Actions: Kids + Sign In / Profile */}
        <div className="shrink-0 flex items-center gap-1">
          <button
            type="button"
            onClick={toggleKidsMode}
            title={kidsMode ? (lang === "ar" ? "إيقاف وضع الأطفال" : "Désactiver Enfants") : (lang === "ar" ? "وضع الأطفال" : "Mode Enfants")}
            className={`group ${navItemClass(kidsMode)}`}
          >
            <Baby className={iconClass(kidsMode)} />
            <span className="hidden xl:inline">
              {kidsMode ? (lang === "ar" ? "أطفال" : "Kids") : (lang === "ar" ? "أطفال" : "Kids")}
            </span>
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
  );
};
