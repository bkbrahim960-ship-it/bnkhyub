/**
 * BNKhub — Top floating frosted-glass navigation (TV-app style collapsed pill + expanded animated bar).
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

  // Show active route label briefly on route change, then tuck pill to icon-only like TV app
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
    { to: "/download", label: lang === "ar" ? "التطبيق" : "App TV", icon: Download },
  ];

  if (user?.email === "bkbrahim960@gmail.com") {
    navLinks.push({ to: "/admin", label: t("nav_admin"), icon: Settings });
  }

  const isExpanded = !isCollapsed || isHovered;
  const activeItem =
    navLinks.find((l) => (l.to === "/" ? location.pathname === "/" : location.pathname.startsWith(l.to))) ||
    (location.pathname.startsWith("/profile")
      ? { to: "/profile", label: t("nav_profile"), icon: User }
      : navLinks[0]);
  const ActiveIcon = activeItem.icon;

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
    <div
      className="hidden md:block"
      onMouseLeave={() => {
        setIsHovered(false);
        setIsCollapsed(true);
      }}
    >
      {/* 1. Collapsed Top-Center Floating Pill (matches CollapsedSidebarPill in TV app) */}
      <div className="fixed top-4 inset-x-0 z-40 flex justify-center pointer-events-none">
        <button
          type="button"
          onMouseEnter={() => setIsHovered(true)}
          onClick={() => setIsCollapsed(false)}
          aria-label={activeItem.label}
          className={`pointer-events-auto h-12 flex items-center rounded-full backdrop-blur-2xl transition-all duration-300 ease-out origin-top ${
            kidsMode
              ? "bg-[#0c1520]/85 border border-sky-400/30"
              : "bg-[#111116]/80 border border-accent/30 shadow-[0_10px_35px_rgba(0,0,0,0.7)]"
          } ${
            isExpanded
              ? "opacity-0 scale-90 -translate-y-1 pointer-events-none"
              : "opacity-100 scale-100 translate-y-0 hover:border-accent/60 hover:scale-105"
          } ${iconOnlyPill ? "px-3.5" : "px-4 gap-3"}`}
        >
          <ActiveIcon className="w-5 h-5 text-accent shrink-0" />
          <span
            className={`overflow-hidden whitespace-nowrap text-sm font-semibold text-white transition-all duration-300 ${
              iconOnlyPill ? "max-w-0 opacity-0" : "max-w-[160px] opacity-100"
            }`}
          >
            {activeItem.label}
          </span>
        </button>
      </div>

      {/* 2. Expanded Top Floating Frosted-Glass Bar (matches ModernSidebarBlurPanel design & motion) */}
      <header
        role="navigation"
        aria-label="Main navigation"
        className="fixed top-4 inset-x-4 z-50 flex justify-center pointer-events-none"
      >
        <div
          onMouseEnter={() => setIsHovered(true)}
          className={`max-w-[97vw] flex items-center gap-3 px-5 py-2.5 rounded-3xl backdrop-blur-3xl transition-all duration-300 ease-out origin-top ${
            kidsMode
              ? "bg-[#0c1520]/90 border border-sky-400/30 shadow-[0_20px_60px_rgba(0,0,0,0.55)]"
              : "bg-gradient-to-b from-[#16161d]/92 to-[#0b0b10]/94 border border-accent/30 shadow-[0_24px_75px_rgba(0,0,0,0.85)]"
          } ${
            isExpanded
              ? "opacity-100 scale-100 translate-y-0 pointer-events-auto"
              : "opacity-0 scale-95 -translate-y-3 pointer-events-none"
          }`}
        >
          {/* Brand Logo */}
          <Link
            to="/"
            className="shrink-0 flex items-center px-2 py-1 group"
            aria-label="BNKhub"
            onClick={() => {
              setIsHovered(false);
              setIsCollapsed(true);
            }}
          >
            <img
              src="/logo.png"
              alt="BNKhub"
              className="h-10 lg:h-12 w-auto object-contain transition-transform duration-300 group-hover:scale-105 drop-shadow-[0_0_20px_rgba(var(--accent-rgb),0.4)]"
            />
          </Link>

          <div className="h-7 w-px bg-white/10 shrink-0" />

          {/* Navigation Links */}
          <nav className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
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
                    <span>{l.label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="h-7 w-px bg-white/10 shrink-0" />

          {/* Right Actions: Kids + Sign In + Profile */}
          <div className="shrink-0 flex items-center gap-1.5">
            <button
              type="button"
              tabIndex={isExpanded ? 0 : -1}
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
                    <span className="hidden lg:inline">{t("auth_signin")}</span>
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
