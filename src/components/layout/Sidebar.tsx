/**
 * BNKhub — Floating TV-style glass sidebar (collapsed pill + animated frosted panel).
 */
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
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
import { useSidebar } from "@/context/SidebarContext";

export const Sidebar = () => {
  const { lang, t } = useLanguage();
  const { user } = useAuth();
  const { kidsMode, toggleKidsMode } = useSettings();
  const location = useLocation();
  const { isCollapsed, setIsCollapsed, isHovered, setIsHovered } = useSidebar();
  const [iconOnlyPill, setIconOnlyPill] = useState(false);

  // Brief label preview on route change, then tuck pill to icon-only like the TV app
  useEffect(() => {
    setIconOnlyPill(false);
    const timer = setTimeout(() => setIconOnlyPill(true), 2200);
    return () => clearTimeout(timer);
  }, [location.pathname]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "m" || e.key === "M" || e.key === "Escape") {
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
          return;
        }
        if (e.key === "Escape") {
          setIsCollapsed(true);
          setIsHovered(false);
        } else {
          setIsCollapsed(!isCollapsed);
          setIsHovered(false);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", handleKeyDown, { capture: true });
  }, [isCollapsed, setIsCollapsed, setIsHovered]);

  const navLinks = [
    { to: "/", label: t("nav_home"), icon: Home },
    { to: "/movies", label: t("nav_movies"), icon: Clapperboard },
    { to: "/series", label: t("nav_series"), icon: Tv2 },
    { to: "/my-list", label: lang === "ar" ? "قائمتي" : "Ma Liste", icon: List },
    { to: "/coming-soon", label: lang === "ar" ? "قريباً" : "Bientôt", icon: CalendarClock },
    { to: "/matches", label: lang === "ar" ? "مباريات" : "Matches", icon: Tv },
    { to: "/search", label: t("nav_search"), icon: Search },
  ];

  if (user?.email === "bkbrahim960@gmail.com") {
    navLinks.push({ to: "/admin", label: t("nav_admin"), icon: Settings });
  }

  const isExpanded = !isCollapsed || isHovered;
  const activeItem =
    navLinks.find((l) => (l.to === "/" ? location.pathname === "/" : location.pathname.startsWith(l.to))) ||
    (location.pathname.startsWith("/download") || location.pathname.startsWith("/tv")
      ? { to: "/download", label: lang === "ar" ? "تحميل التطبيق" : "Télécharger", icon: Download }
      : location.pathname.startsWith("/profile")
        ? { to: "/profile", label: t("nav_profile"), icon: User }
        : navLinks[0]);
  const ActiveIcon = activeItem.icon;

  const navItemClass = (isActive: boolean) => {
    const base =
      "relative flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium transition-all duration-200 origin-center hover:scale-[1.04] focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/60";
    if (isActive) {
      return kidsMode
        ? `${base} bg-sky-500/20 text-sky-300 shadow-[inset_0_0_0_1px_rgba(56,189,248,0.3)]`
        : `${base} bg-accent/20 text-accent shadow-[inset_0_0_0_1px_rgba(var(--accent-rgb),0.35)]`;
    }
    return `${base} text-white/75 hover:text-white hover:bg-white/[0.08]`;
  };

  const iconClass = (isActive: boolean) =>
    `w-[20px] h-[20px] shrink-0 transition-colors ${
      isActive
        ? kidsMode
          ? "text-sky-300"
          : "text-accent"
        : "text-white/65 group-hover:text-white"
    }`;

  return (
    <div
      className="hidden md:block"
      onMouseLeave={() => {
        setIsHovered(false);
        setIsCollapsed(true);
      }}
    >
      {/* Collapsed Floating Pill (Top-Left, matches CollapsedSidebarPill in TV app) */}
      <button
        type="button"
        onMouseEnter={() => setIsHovered(true)}
        onClick={() => setIsCollapsed(false)}
        aria-label={activeItem.label}
        className={`fixed top-5 left-5 z-40 h-11 flex items-center rounded-full backdrop-blur-2xl transition-all duration-300 ease-out origin-top-left ${
          kidsMode
            ? "bg-[#0c1520]/80 border border-sky-400/30"
            : "bg-[#111116]/75 border border-accent/25 shadow-[0_8px_30px_rgba(0,0,0,0.65)]"
        } ${
          isExpanded
            ? "opacity-0 scale-90 pointer-events-none"
            : "opacity-100 scale-100 hover:border-accent/50"
        } ${iconOnlyPill ? "px-3" : "px-3.5 gap-2.5"}`}
      >
        <ActiveIcon className="w-5 h-5 text-white shrink-0" />
        <span
          className={`overflow-hidden whitespace-nowrap text-sm font-medium text-white transition-all duration-300 ${
            iconOnlyPill ? "max-w-0 opacity-0" : "max-w-[140px] opacity-100"
          }`}
        >
          {activeItem.label}
        </span>
      </button>

      {/* Expanded Floating Frosted-Glass Panel (matches ModernSidebarBlurPanel in TV app) */}
      <aside
        onMouseEnter={() => setIsHovered(true)}
        role="navigation"
        aria-label="Main navigation"
        className={`fixed top-5 left-5 bottom-5 z-50 w-[252px] flex flex-col rounded-2xl backdrop-blur-3xl transition-all duration-300 ease-out origin-top-left ${
          kidsMode
            ? "bg-[#0c1520]/85 border border-sky-400/25"
            : "bg-gradient-to-b from-[#14141a]/88 to-[#0b0b10]/92 border border-accent/25 shadow-[0_24px_70px_rgba(0,0,0,0.8)]"
        } ${
          isExpanded
            ? "opacity-100 scale-100 translate-x-0 pointer-events-auto"
            : "opacity-0 scale-95 -translate-x-2 pointer-events-none"
        }`}
      >
        {/* Brand Wordmark */}
        <div className="shrink-0 flex items-center justify-center pt-5 pb-3 px-5">
          <Link to="/" className="flex items-center group" onClick={() => setIsHovered(false)}>
            <img
              src="/logo.png"
              alt="BNKhub"
              className="h-12 w-auto object-contain transition-transform duration-300 group-hover:scale-105 drop-shadow-[0_0_20px_rgba(var(--accent-rgb),0.35)]"
            />
          </Link>
        </div>

        {/* Navigation Items */}
        <div className="flex-1 flex flex-col justify-center overflow-y-auto overflow-x-hidden px-3.5 py-2">
          <nav className="flex flex-col gap-1">
            {navLinks.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.to === "/"}
                data-tv-nav="main"
                tabIndex={isExpanded ? 0 : -1}
                onClick={() => {
                  setIsHovered(false);
                  setIsCollapsed(true);
                }}
                className={({ isActive }) => `group ${navItemClass(isActive)}`}
              >
                {({ isActive }) => (
                  <>
                    <l.icon className={iconClass(isActive)} />
                    <span className="truncate">{l.label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Bottom Actions */}
        <div className="shrink-0 px-3.5 pb-4 pt-2 border-t border-white/[0.06] flex flex-col gap-1">
          <NavLink
            to="/download"
            data-tv-nav="main"
            tabIndex={isExpanded ? 0 : -1}
            onClick={() => {
              setIsHovered(false);
              setIsCollapsed(true);
            }}
            className={({ isActive }) => `group ${navItemClass(isActive)}`}
          >
            {({ isActive }) => (
              <>
                <Download className={iconClass(isActive)} />
                <span className="truncate">
                  {lang === "ar" ? "تحميل التطبيق (TV)" : "Télécharger App"}
                </span>
              </>
            )}
          </NavLink>

          <button
            type="button"
            tabIndex={isExpanded ? 0 : -1}
            onClick={toggleKidsMode}
            className={`group ${navItemClass(kidsMode)}`}
          >
            <Baby className={iconClass(kidsMode)} />
            <span className="truncate">
              {kidsMode
                ? lang === "ar"
                  ? "إيقاف وضع الأطفال"
                  : "Désactiver Enfants"
                : lang === "ar"
                  ? "وضع الأطفال"
                  : "Mode Enfants"}
            </span>
          </button>

          {!user && (
            <NavLink
              to="/auth-desktop"
              tabIndex={isExpanded ? 0 : -1}
              onClick={() => {
                setIsHovered(false);
                setIsCollapsed(true);
              }}
              className={({ isActive }) => `group ${navItemClass(isActive)}`}
            >
              {({ isActive }) => (
                <>
                  <LogIn className={iconClass(isActive)} />
                  <span className="truncate">{t("auth_signin")}</span>
                </>
              )}
            </NavLink>
          )}

          <NavLink
            to="/profile"
            end
            data-tv-nav="main"
            tabIndex={isExpanded ? 0 : -1}
            onClick={() => {
              setIsHovered(false);
              setIsCollapsed(true);
            }}
            className={({ isActive }) => `group ${navItemClass(isActive)}`}
          >
            {({ isActive }) => (
              <>
                <User className={iconClass(isActive)} />
                <span className="truncate">{t("nav_profile")}</span>
              </>
            )}
          </NavLink>
        </div>
      </aside>
    </div>
  );
};
