import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Baby, CircleUserRound, Goal, Languages } from "lucide-react";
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

const SPRING = { type: "spring" as const, stiffness: 420, damping: 34 };
const FOLLOW = { type: "tween" as const, duration: 0.06, ease: "linear" as const };
const DRAG_THRESHOLD = 6;

const ITEM_CLASS = "relative z-10 grid h-12 w-[54px] place-items-center rounded-2xl focus:outline-none";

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

  const dockRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLElement | null)[]>([]);
  const selectedRef = useRef(0);
  const startXRef = useRef(0);
  const movedRef = useRef(false);

  const [selected, setSelectedState] = useState(0);
  const [thumbX, setThumbX] = useState(27);
  const [thumbW, setThumbW] = useState(54);
  const [dragging, setDragging] = useState(false);

  const setSelected = useCallback((i: number) => {
    selectedRef.current = i;
    setSelectedState(i);
  }, []);

  const moveThumbTo = useCallback((i: number) => {
    const el = itemRefs.current[i];
    const dock = dockRef.current;
    if (!el || !dock) return;
    const d = dock.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    setThumbW(r.width);
    setThumbX(r.left - d.left + r.width / 2);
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

  // Aligne le pouce sur l'élément sélectionné (sauf pendant le glissement) + resize
  useEffect(() => {
    if (dragging) return;
    const sync = () => moveThumbTo(selectedRef.current);
    sync();
    const raf = requestAnimationFrame(sync);
    window.addEventListener("resize", sync);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", sync);
    };
  }, [selected, dragging, moveThumbTo]);

  // Aligne le pouce sur la route active
  useEffect(() => {
    const i = routeIndex(pathname);
    if (i >= 0) setSelected(i);
  }, [pathname, setSelected]);

  // Glissement du doigt : le pouce suit le doigt, puis se cale sur l'élément
  useEffect(() => {
    if (!dragging) return;

    const onMove = (e: PointerEvent) => {
      if (Math.abs(e.clientX - startXRef.current) > DRAG_THRESHOLD) movedRef.current = true;
      if (!movedRef.current) return;
      const dock = dockRef.current;
      if (!dock) return;
      const d = dock.getBoundingClientRect();
      const cx = Math.min(Math.max(e.clientX - d.left, thumbW / 2), d.width - thumbW / 2);
      setThumbX(cx);
      const idx = indexAt(e.clientX);
      if (idx !== selectedRef.current) setSelected(idx);
    };

    const onUp = () => {
      if (movedRef.current) {
        moveThumbTo(selectedRef.current);
        activate(selectedRef.current);
      }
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
  }, [dragging, thumbW, moveThumbTo, activate, setSelected]);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    startXRef.current = e.clientX;
    movedRef.current = false;
    setDragging(true);
  };

  // Annule le tap natif si l'utilisateur a glissé (évite la double action)
  const onClickCapture = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (movedRef.current) {
      e.preventDefault();
      e.stopPropagation();
      movedRef.current = false;
    }
  };

  const iconStyle = (i: number, extra = "") =>
    `relative z-10 transition-colors duration-200 ${
      selected === i ? "text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.55)]" : extra || "text-white/60"
    }`;

  return (
    <motion.div
      initial={{ y: 96, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 220, damping: 24, delay: 0.08 }}
      className="md:hidden fixed bottom-3 inset-x-3 z-50 flex justify-center pointer-events-none"
    >
      <div
        ref={dockRef}
        onPointerDown={onPointerDown}
        onClickCapture={onClickCapture}
        className="pointer-events-auto relative flex touch-pan-y select-none items-center gap-1 rounded-[26px] border border-white/10 bg-[#0d0d13]/70 p-2 backdrop-blur-2xl backdrop-saturate-150 shadow-[0_20px_55px_-15px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.12)]"
      >
        {/* Reflet supérieur */}
        <span className="pointer-events-none absolute inset-x-6 -top-px h-px bg-gradient-to-r from-transparent via-white/40 to-transparent" />

        {/* Pouce glissant qui suit le doigt */}
        <motion.span
          aria-hidden
          className="pointer-events-none absolute left-0 top-2 bottom-2 z-0 rounded-2xl"
          style={{
            backgroundImage: "var(--gradient-accent)",
            boxShadow: "0 10px 30px -8px hsl(var(--accent) / 0.75)",
          }}
          animate={{ x: thumbX - thumbW / 2, width: thumbW }}
          transition={dragging ? FOLLOW : SPRING}
        >
          <span className="absolute inset-x-2 top-0 h-px rounded-full bg-white/45" />
        </motion.span>

        {/* Profil */}
        <NavLink
          ref={(el) => {
            itemRefs.current[0] = el;
          }}
          to={user ? "/profile" : "/auth"}
          aria-label="Profil"
          className={ITEM_CLASS}
        >
          <motion.span animate={selected === 0 ? { scale: 1.14, y: -1 } : { scale: 1, y: 0 }} transition={SPRING} className={iconStyle(0)}>
            <CircleUserRound className="h-6 w-6" strokeWidth={2.25} />
          </motion.span>
          {user && (
            <span className="absolute right-2.5 top-2.5 z-20 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-[#0d0d13] animate-pulse" />
          )}
        </NavLink>

        {/* Matchs en direct */}
        <NavLink
          ref={(el) => {
            itemRefs.current[1] = el;
          }}
          to="/matches"
          aria-label="Matchs"
          className={ITEM_CLASS}
        >
          <motion.span animate={selected === 1 ? { scale: 1.14, y: -1 } : { scale: 1, y: 0 }} transition={SPRING} className={iconStyle(1)}>
            <Goal className="h-6 w-6" strokeWidth={2.25} />
          </motion.span>
        </NavLink>

        {/* Langue */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              ref={(el) => {
                itemRefs.current[2] = el;
              }}
              type="button"
              aria-label="Langue"
              className={ITEM_CLASS}
            >
              <motion.span animate={selected === 2 ? { scale: 1.14, y: -1 } : { scale: 1, y: 0 }} transition={SPRING} className={iconStyle(2)}>
                <Languages className="h-6 w-6" strokeWidth={2.25} />
              </motion.span>
              <span className="absolute bottom-1 right-1 z-20 rounded-md bg-accent/90 px-1 text-[9px] font-black uppercase leading-tight text-accent-foreground">
                {lang}
              </span>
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
          aria-label="Mode enfants"
          aria-pressed={kidsMode}
          className={ITEM_CLASS}
        >
          <motion.span
            animate={selected === 3 ? { scale: 1.14, y: -1 } : { scale: 1, y: 0 }}
            transition={SPRING}
            className={iconStyle(3, kidsMode ? "text-sky-300" : "")}
          >
            <Baby className="h-6 w-6" strokeWidth={2.25} />
          </motion.span>
          {kidsMode && (
            <span className="absolute right-2.5 top-2.5 z-20 h-2 w-2 rounded-full bg-sky-400 ring-2 ring-[#0d0d13] animate-pulse" />
          )}
        </button>
      </div>
    </motion.div>
  );
};
