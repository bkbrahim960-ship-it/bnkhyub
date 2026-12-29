/**
 * BNKhub — Desktop/TV top bar.
 * Ported from the BNKHUB TV app's CinemaTopBar: a floating frosted pill
 * centred at the top. It stays compact (icons only) while browsing and
 * expands with labels on hover / keyboard focus; the active item sits in a
 * lighter capsule. Uses the website's own logo, icons, routes and CTA.
 */
import { useEffect, useState } from "react";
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
  LogIn,
  Download,
  type LucideIcon,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";

const EASE = "[transition-timing-function:cubic-bezier(0.4,0,0.2,1)]";
const DURATION = "[transition-duration:320ms]";

const COMING_SOON: Record<string, string> = {
  ar: "قريباً",
  fr: "Bientôt",
  en: "Coming Soon",
  es: "Próximamente",
};
const DOWNLOAD_LABEL: Record<string, string> = {
  ar: "تحميل التطبيق",
  fr: "Télécharger",
  en: "Download",
  es: "Descargar",
};

interface PillProps {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  variant?: "default" | "primary";
}

const TopBarPill = ({ to, label, icon: Icon, end, variant = "default" }: PillProps) => {
  const primary = variant === "primary";
  return (
    <NavLink
      to={to}
      end={end}
      data-tv-nav="main"
      aria-label={label}
      className={({ isActive }) =>
        [
          "group/item relative flex h-10 shrink-0 items-center rounded-full px-[11px] transition-[background-color,color,padding,box-shadow,transform]",
          DURATION,
          EASE,
          "hover:px-[14px] focus-visible:px-[14px] focus-visible:outline-none",
          "xl:group-hover/bar:px-[14px]",
          primary
            ? "bg-white text-[#0b0b10] shadow-[0_0_18px_rgba(255,255,255,0.35),0_6px_18px_rgba(0,0,0,0.35)] hover:scale-[1.04] hover:bg-white hover:shadow-[0_0_26px_rgba(255,255,255,0.55),0_0_16px_hsl(var(--accent)/0.35)] focus-visible:scale-[1.04] focus-visible:ring-2 focus-visible:ring-white/90 active:scale-[0.98]"
            : [
                "hover:scale-[1.04] hover:bg-white/30 hover:text-white hover:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.55)]",
                "focus-visible:scale-[1.04] focus-visible:bg-white/30 focus-visible:text-white focus-visible:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.55)]",
                "active:bg-white/30",
                isActive
                  ? "bg-white/[0.16] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.10)]"
                  : "text-white/70",
              ].join(" "),
        ].join(" ")
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            className={`h-[19px] w-[19px] shrink-0 ${primary ? "stroke-[2.4]" : ""}`}
            aria-hidden="true"
          />
          <span
            className={[
              "pointer-events-none ms-0 grid min-w-0 grid-cols-[0fr] items-center overflow-hidden whitespace-nowrap",
              "text-[15px] leading-none opacity-0 transition-[grid-template-columns,opacity,margin]",
              DURATION,
              EASE,
              "group-hover/item:ms-2 group-hover/item:grid-cols-[1fr] group-hover/item:opacity-100",
              "group-focus/item:ms-2 group-focus/item:grid-cols-[1fr] group-focus/item:opacity-100",
              "xl:group-hover/bar:ms-2 xl:group-hover/bar:grid-cols-[1fr] xl:group-hover/bar:opacity-100",
              primary ? "font-extrabold" : isActive ? "font-semibold" : "font-medium",
            ].join(" ")}
          >
            <span className="min-w-0 overflow-hidden">{label}</span>
          </span>
        </>
      )}
    </NavLink>
  );
};

export const Sidebar = () => {
  const { lang, t } = useLanguage();
  const { user } = useAuth();

  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 20_000);
    return () => window.clearInterval(id);
  }, []);

  const locale =
    lang === "ar" ? "ar-DZ" : lang === "fr" ? "fr-FR" : lang === "es" ? "es-ES" : "en-US";
  const clock = now.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });

  const navLinks: { to: string; label: string; icon: LucideIcon; end?: boolean }[] = [
    { to: "/", label: t("nav_home"), icon: Home, end: true },
    { to: "/movies", label: t("nav_movies"), icon: Clapperboard },
    { to: "/series", label: t("nav_series"), icon: Tv2 },
    { to: "/my-list", label: t("nav_mylist"), icon: List },
    { to: "/coming-soon", label: COMING_SOON[lang] ?? COMING_SOON.en, icon: CalendarClock },
    { to: "/search", label: t("nav_search"), icon: Search },
  ];

  if (user?.email === "bkbrahim960@gmail.com") {
    navLinks.push({ to: "/admin", label: t("nav_admin"), icon: Settings });
  }

  return (
    <header
      role="navigation"
      aria-label="Main navigation"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 hidden h-24 px-4 pt-[18px] md:block xl:px-12"
    >
      {/* Brand logo pinned to the physical left (like the TV app's wordmark) */}
      <Link
        to="/"
        aria-label="BNKhub"
        className="pointer-events-auto absolute left-12 top-[24px] hidden items-center group xl:flex"
      >
        <img
          src="/logo.png"
          alt="BNKhub"
          className="h-11 w-11 object-contain transition-transform duration-300 group-hover:scale-105 drop-shadow-[0_0_22px_rgba(var(--accent-rgb),0.45)]"
        />
      </Link>

      {/* Clock pinned to the physical right (like the TV app) */}
      <div className="absolute right-12 top-[28px] hidden text-[16px] font-medium tabular-nums text-white/85 [text-shadow:0_2px_6px_rgba(0,0,0,0.6)] xl:block">
        {clock}
      </div>

      {/* Floating frosted-glass capsule (outer wrapper carries group/bar so hovering anywhere expands) */}
      <div className="group/bar pointer-events-auto absolute left-1/2 top-[18px] w-max max-w-[calc(100vw-16px)] -translate-x-1/2">
        <div
          className={[
            "relative flex items-center gap-1.5 rounded-full border border-white/10 px-[10px] py-[6px]",
            "bg-[#0F0F11]/[0.42] backdrop-blur-[24px] backdrop-saturate-150",
            "shadow-[0_10px_30px_-10px_rgba(0,0,0,0.6)]",
            "transition-[background-color,gap]",
            DURATION,
            EASE,
            "group-hover/bar:gap-2 group-hover/bar:bg-[#1C1C1E]/[0.55]",
            "focus-within:gap-2 focus-within:bg-[#1C1C1E]/[0.55]",
          ].join(" ")}
        >
          {/* Sheen overlay (appears while the bar is hovered / focused) */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 rounded-full bg-gradient-to-b from-white/[0.14] via-white/[0.03] to-transparent opacity-0 transition-opacity ${DURATION} ${EASE} group-hover/bar:opacity-100 focus-within:opacity-100`}
          />

          {navLinks.map((l) => (
            <TopBarPill key={l.to} to={l.to} label={l.label} icon={l.icon} end={l.end} />
          ))}

          {/* Primary website CTA: APP download */}
          <TopBarPill
            to="/download"
            label={DOWNLOAD_LABEL[lang] ?? DOWNLOAD_LABEL.en}
            icon={Download}
            variant="primary"
          />

          {!user && (
            <TopBarPill to="/auth-desktop" label={t("auth_signin")} icon={LogIn} />
          )}

          <TopBarPill to="/profile" label={t("nav_profile")} icon={User} end />
        </div>
      </div>
    </header>
  );
};
