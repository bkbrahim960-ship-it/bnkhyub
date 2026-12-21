import { NavLink } from "react-router-dom";
import { motion } from "framer-motion";
import { Baby, Globe, Trophy, UserRound } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useSettings } from "@/context/SettingsContext";
import { useLanguage, LANGUAGES } from "@/context/LanguageContext";
import { Lang } from "@/services/i18n";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const SPRING = { type: "spring" as const, stiffness: 380, damping: 30 };

const ITEM_BASE =
  "group relative grid h-12 w-12 place-items-center rounded-2xl text-white/60 transition-colors duration-300 ease-luxe hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/60";

const ICON_BASE =
  "relative z-10 h-[22px] w-[22px] transition-transform duration-300 ease-luxe group-hover:-translate-y-0.5 group-active:scale-90";

/** Capsule animée qui glisse d'un élément à l'autre partageant le même layoutId. */
const ActiveCapsule = ({ layoutId, className = "" }: { layoutId: string; className?: string }) => (
  <motion.span layoutId={layoutId} transition={SPRING} className={`absolute inset-0 rounded-2xl ${className}`} />
);

export const BottomNav = () => {
  const { user } = useAuth();
  const { kidsMode, toggleKidsMode } = useSettings();
  const { lang, setLang } = useLanguage();

  return (
    <motion.div
      initial={{ y: 96, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 240, damping: 26, delay: 0.1 }}
      className="md:hidden fixed bottom-3 inset-x-3 z-50 flex justify-center pointer-events-none"
    >
      <div className="pointer-events-auto relative flex items-center gap-1 rounded-[28px] border border-white/15 bg-[#121218]/55 px-2 py-2 backdrop-blur-2xl backdrop-saturate-150 shadow-[0_18px_50px_-12px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.16)]">
        {/* Liseré lumineux supérieur */}
        <span className="pointer-events-none absolute inset-x-8 -top-px h-px bg-gradient-to-r from-transparent via-white/45 to-transparent" />

        {/* Profil */}
        <NavLink
          to={user ? "/profile" : "/auth"}
          aria-label="Profil"
          className={({ isActive }) => `${ITEM_BASE} ${isActive ? "text-accent" : ""}`}
        >
          {({ isActive }) => (
            <>
              {isActive && (
                <ActiveCapsule
                  layoutId="dock-route-pill"
                  className="bg-accent/15 shadow-[inset_0_0_0_1px_hsl(var(--accent)/0.5),0_0_18px_hsl(var(--accent)/0.35)]"
                />
              )}
              <UserRound className={ICON_BASE} />
              {user && (
                <span className="absolute right-2.5 top-2.5 z-20 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-[#121218] animate-pulse" />
              )}
            </>
          )}
        </NavLink>

        {/* Matchs en direct */}
        <NavLink
          to="/matches"
          aria-label="Matchs"
          className={({ isActive }) => `${ITEM_BASE} ${isActive ? "text-accent" : ""}`}
        >
          {({ isActive }) => (
            <>
              {isActive && (
                <ActiveCapsule
                  layoutId="dock-route-pill"
                  className="bg-accent/15 shadow-[inset_0_0_0_1px_hsl(var(--accent)/0.5),0_0_18px_hsl(var(--accent)/0.35)]"
                />
              )}
              <Trophy className={ICON_BASE} />
            </>
          )}
        </NavLink>

        {/* Langue */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" aria-label="Langue" className={ITEM_BASE}>
              <Globe className={ICON_BASE} />
              <span className="absolute bottom-1 right-1 z-20 rounded-md bg-accent/90 px-1 text-[9px] font-black uppercase leading-tight text-accent-foreground">
                {lang}
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="center"
            side="top"
            className="mb-3 min-w-[180px] border-border bg-surface-elevated"
          >
            {(Object.entries(LANGUAGES) as [Lang, (typeof LANGUAGES)[Lang]][]).map(([code, info]) => (
              <DropdownMenuItem
                key={code}
                onClick={() => setLang(code)}
                className={`flex cursor-pointer items-center gap-3 ${lang === code ? "text-accent" : ""}`}
              >
                <span className="text-base">{info.flag}</span>
                <span className="flex-1">{info.label}</span>
                {lang === code && <span className="text-accent">●</span>}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Mode enfants */}
        <button
          type="button"
          onClick={toggleKidsMode}
          aria-label="Mode enfants"
          aria-pressed={kidsMode}
          className={`${ITEM_BASE} ${kidsMode ? "text-sky-300" : ""}`}
        >
          {kidsMode && (
            <ActiveCapsule
              layoutId="dock-kids-pill"
              className="bg-sky-400/20 shadow-[inset_0_0_0_1px_hsl(199_89%_48%/0.55),0_0_18px_rgba(56,189,248,0.4)]"
            />
          )}
          <Baby className={ICON_BASE} />
        </button>
      </div>
    </motion.div>
  );
};
