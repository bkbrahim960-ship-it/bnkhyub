import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { motion, type Variants } from "framer-motion";
import { Baby, CircleUserRound, Goal, Languages, type LucideIcon } from "lucide-react";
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

const DRAG_THRESHOLD = 6;

const LABELS: Record<Lang, { profile: string; matches: string; lang: string; kids: string }> = {
  ar: { profile: "الحساب", matches: "المباريات", lang: "اللغة", kids: "الأطفال" },
  fr: { profile: "Profil", matches: "Matchs", lang: "Langue", kids: "Enfants" },
  en: { profile: "Profile", matches: "Matches", lang: "Language", kids: "Kids" },
  es: { profile: "Perfil", matches: "Partidos", lang: "Idioma", kids: "Niños" },
};

const ITEM_CLASS =
  "group relative z-10 flex flex-1 flex-col items-center justify-center gap-1.5 rounded-2xl py-1.5 transition-transform duration-200 active:scale-95 focus:outline-none";

const stripVariants: Variants = {
  hidden: { y: 110 },
  show: { y: 0, transition: { type: "spring", stiffness: 260, damping: 30, delay: 0.05 } },
};

const routeIndex = (path: string) => {
  if (path.startsWith("/matches")) return 1;
  if (path.startsWith("/profile") || path.startsWith("/auth")) return 0;
  return -1;
};

export const BottomNav = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user } = useAuth();
  const { kidsMode, toggleKidsMode } = useSettings();
  const { lang, setLang } = useLanguage();

  const itemRefs = useRef<(HTMLElement | null)[]>([]);
  const selectedRef = useRef(0);
  const startXRef = useRef(0);
  const movedRef = useRef(false);

  const [selected, setSelectedState] = useState(0);
  const [dragging, setDragging] = useState(false);

  const L = LABELS[lang] ?? LABELS.fr;

  const setSelected = useCallback((i: number) => {
    selectedRef.current = i;
    setSelectedState(i);
  }, []);

  const indexAt = (clientX: number) => {
    let best = selectedRef.current;
    let bestDist = Infinity;
    itemRefs.current.forEach((el, i) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      const dist = Math.abs(clientX - (r.left + r.width / 2));
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    });
    return best;
  };

  const activate = useCallback(
    (i: number) => {
      if (i === 0) navigate(user ? "/profile" : "/auth");
      else if (i === 1) navigate("/matches");
      else if (i === 3) toggleKidsMode();
      // 2 = langue : ouverture par tap natif uniquement
    },
    [navigate, user, toggleKidsMode]
  );

  // Aligne la sélection sur la route active
  useEffect(() => {
    const i = routeIndex(pathname);
    if (i >= 0) setSelected(i);
  }, [pathname, setSelected]);

  // Glissement du doigt : l'élément sous le doigt s'illumine, puis s'active au relâchement
  useEffect(() => {
    if (!dragging) return;

    const onMove = (e: PointerEvent) => {
      if (Math.abs(e.clientX - startXRef.current) > DRAG_THRESHOLD) movedRef.current = true;
      if (!movedRef.current) return;
      const idx = indexAt(e.clientX);
      if (idx !== selectedRef.current) setSelected(idx);
    };

    const onUp = () => {
      if (movedRef.current) activate(selectedRef.current);
      setDragging(false);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [dragging, activate, setSelected]);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    startXRef.current = e.clientX;
    movedRef.current = false;
    setDragging(true);
  };

  // Annule le tap natif après un glissement (évite la double action)
  const onClickCapture = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (movedRef.current) {
      e.preventDefault();
      e.stopPropagation();
      movedRef.current = false;
    }
  };

  const itemContent = (i: number, Icon: LucideIcon, label: string) => {
    const active = selected === i;
    return (
      <>
        <span
          style={active ? { backgroundImage: "var(--gradient-accent)" } : undefined}
          className={`grid h-10 w-10 place-items-center rounded-full transition-all duration-300 ${
            active
              ? "scale-105 text-white shadow-[0_8px_22px_-6px_hsl(var(--accent)/0.85)]"
              : "text-white/55 group-hover:text-white"
          }`}
        >
          <Icon className="h-[22px] w-[22px]" strokeWidth={2.3} />
        </span>
        <span
          className={`text-[11px] font-semibold leading-none transition-colors duration-300 ${
            active ? "text-white" : "text-white/45 group-hover:text-white/70"
          }`}
        >
          {label}
        </span>
      </>
    );
  };

  return (
    <motion.div
      variants={stripVariants}
      initial="hidden"
      animate="show"
      className="md:hidden fixed bottom-3 inset-x-3 z-50 flex justify-center pointer-events-none"
    >
      <div
        onPointerDown={onPointerDown}
        onClickCapture={onClickCapture}
        className="pointer-events-auto flex w-full max-w-md touch-pan-y select-none items-stretch gap-1 rounded-3xl border border-white/15 bg-white/[0.07] p-1.5 backdrop-blur-2xl backdrop-saturate-150 shadow-[0_18px_45px_-12px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.18)]"
      >
        {/* Profil */}
        <NavLink
          ref={(el) => {
            itemRefs.current[0] = el;
          }}
          to={user ? "/profile" : "/auth"}
          aria-label={L.profile}
          className={ITEM_CLASS}
        >
          {itemContent(0, CircleUserRound, L.profile)}
        </NavLink>

        {/* Matchs */}
        <NavLink
          ref={(el) => {
            itemRefs.current[1] = el;
          }}
          to="/matches"
          aria-label={L.matches}
          className={ITEM_CLASS}
        >
          {itemContent(1, Goal, L.matches)}
        </NavLink>

        {/* Langue */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              ref={(el) => {
                itemRefs.current[2] = el;
              }}
              type="button"
              aria-label={L.lang}
              className={ITEM_CLASS}
            >
              {itemContent(2, Languages, L.lang)}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="center" side="top" className="mb-3 min-w-[180px] border-border bg-surface-elevated">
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
          ref={(el) => {
            itemRefs.current[3] = el;
          }}
          type="button"
          onClick={toggleKidsMode}
          aria-label={L.kids}
          aria-pressed={kidsMode}
          className={ITEM_CLASS}
        >
          {itemContent(3, Baby, L.kids)}
        </button>
      </div>
    </motion.div>
  );
};
