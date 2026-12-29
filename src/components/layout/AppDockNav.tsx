/**
 * BNKhub — Floating glass dock navigation.
 *
 * A 1:1 web port of the BNKHUB-Mobile app dock
 * (composeApp/.../core/ui/FloatingNavigationBar.android.kt + DockMorphIcons.kt):
 *  - black glass capsule with a vertical-gradient hairline border
 *  - one white pill sliding between tabs (spring: stiffness 400, damping 0.82)
 *  - the pill grows to reveal the active tab's label (fades in from 55% coverage)
 *  - idle tabs are quiet grey icons; the active icon morphs outline -> filled
 *  - RTL is mirrored exactly like the app
 */
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { useSettings } from "@/context/SettingsContext";

/* ------------------------------------------------------------------ */
/* Geometry — same values as FloatingNavigationBar.android.kt          */
/* ------------------------------------------------------------------ */
const DOCK_HEIGHT = 60;
const SLOT_HEIGHT = 46;
const ICON_SIZE = 24;
const H_PAD = 6;
const GAP = 2;
const LABEL_GAP = 6;
const GROW = 3;
const MAX_CW = 44;
const MIN_CW = 32;
const LABEL_FONT_SIZE = 13;
const LABEL_LINE_HEIGHT = 16;
const LABEL_LETTER_SPACING = 0.2;

/* Colours — #B3B3B3 (onSurfaceVariant) -> #0B0B10 (onPill) */
const IDLE_TINT = [179, 179, 179] as const;
const ACTIVE_TINT = [11, 11, 16] as const;

const LABEL_STYLE: CSSProperties = {
  fontSize: LABEL_FONT_SIZE,
  lineHeight: `${LABEL_LINE_HEIGHT}px`,
  fontWeight: 800,
  letterSpacing: `${LABEL_LETTER_SPACING}px`,
  whiteSpace: "nowrap",
  color: "#0B0B10",
  fontFamily: "inherit",
};

/* ------------------------------------------------------------------ */
/* Morphing icons (paths ported from DockMorphIcons.kt)                */
/* ------------------------------------------------------------------ */
type IconKind = "home" | "search" | "library" | "anime" | "sports" | "profile";
type MorphPath = {
  fromCmds: string[];
  fromNums: number[];
  toCmds: string[];
  toNums: number[];
  compatible: boolean;
};

const CIRCLE_K = 0.5523;
const formatNum = (v: number) => String(v);
const circlePath = (cx: number, cy: number, r: number) => {
  const k = CIRCLE_K * r;
  return (
    `M ${formatNum(cx + r)} ${formatNum(cy)} ` +
    `C ${formatNum(cx + r)} ${formatNum(cy + k)} ${formatNum(cx + k)} ${formatNum(cy + r)} ${formatNum(cx)} ${formatNum(cy + r)} ` +
    `C ${formatNum(cx - k)} ${formatNum(cy + r)} ${formatNum(cx - r)} ${formatNum(cy + k)} ${formatNum(cx - r)} ${formatNum(cy)} ` +
    `C ${formatNum(cx - r)} ${formatNum(cy - k)} ${formatNum(cx - k)} ${formatNum(cy - r)} ${formatNum(cx)} ${formatNum(cy - r)} ` +
    `C ${formatNum(cx + k)} ${formatNum(cy - r)} ${formatNum(cx + r)} ${formatNum(cy - k)} ${formatNum(cx + r)} ${formatNum(cy)} Z`
  );
};

const parseSvgPath = (data: string): { cmds: string[]; nums: number[] } => {
  const tokens = data.trim().split(/\s+/);
  const cmds: string[] = [];
  const nums: number[] = [];
  let i = 0;
  while (i < tokens.length) {
    const c = tokens[i][0];
    cmds.push(c);
    i++;
    const count = c === "M" || c === "L" ? 2 : c === "C" ? 6 : 0;
    for (let k = 0; k < count; k++) nums.push(parseFloat(tokens[i++]));
  }
  return { cmds, nums };
};

const makeMorph = (inactive: string, active: string): MorphPath => {
  const from = parseSvgPath(inactive);
  const to = parseSvgPath(active);
  const compatible =
    from.cmds.length === to.cmds.length &&
    from.cmds.every((c, idx) => c === to.cmds[idx]) &&
    from.nums.length === to.nums.length;
  return {
    fromCmds: from.cmds,
    fromNums: from.nums,
    toCmds: to.cmds,
    toNums: to.nums,
    compatible,
  };
};

const MORPHS: Record<IconKind, MorphPath> = {
  home: makeMorph(
    "M 3 10.5 L 12 3 L 21 10.5 L 21 19 C 21 20.1 20.1 21 19 21 L 15 21 L 15 14 L 9 14 L 9 21 L 5 21 C 3.9 21 3 20.1 3 19 Z",
    "M 2.5 10.5 L 12 2.5 L 21.5 10.5 L 21.5 19.2 C 21.5 20.4 20.4 21.5 19.2 21.5 L 14.5 21.5 L 14.5 15 L 9.5 15 L 9.5 21.5 L 4.8 21.5 C 3.6 21.5 2.5 20.4 2.5 19.2 Z"
  ),
  search: makeMorph(
    circlePath(10.5, 10.5, 6.5) + " M 15.4 15.4 L 20.5 20.5",
    circlePath(10.5, 10.5, 7.5) + " M 16 16 L 21 21"
  ),
  library: makeMorph(
    "M 6 4 C 6 3.4 6.4 3 7 3 L 17 3 C 17.6 3 18 3.4 18 4 L 18 21 L 12 17 L 6 21 Z",
    "M 5 4 C 5 3.2 5.6 2.5 6.5 2.5 L 17.5 2.5 C 18.4 2.5 19 3.2 19 4 L 19 22 L 12 17.5 L 5 22 Z"
  ),
  anime: makeMorph(
    "M 4 3.5 L 9 6.2 C 11 5.8 13 5.8 15 6.2 L 20 3.5 L 20.5 12 C 20.5 17 17 20.5 12 20.5 C 7 20.5 3.5 17 3.5 12 Z " +
      circlePath(9, 12, 0.9) +
      " " +
      circlePath(15, 12, 0.9),
    "M 3.5 2.5 L 8.8 5.8 C 11 5.3 13 5.3 15.2 5.8 L 20.5 2.5 L 21 12 C 21 17.5 17.3 21.5 12 21.5 C 6.7 21.5 3 17.5 3 12 Z " +
      circlePath(9, 12, 1.3) +
      " " +
      circlePath(15, 12, 1.3)
  ),
  sports: makeMorph(
    "M 4 5 L 20 5 C 21.1 5 22 5.9 22 7 L 22 17 C 22 18.1 21.1 19 20 19 L 4 19 C 2.9 19 2 18.1 2 17 L 2 7 C 2 5.9 2.9 5 4 5 Z M 8 22 L 16 22 M 10 19 L 10 22 M 14 19 L 14 22 M 12 8 C 15.3 8 18 10.7 18 14 M 12 11 C 13.7 11 15 12.3 15 14 M 12 14 L 12 14.05",
    "M 4 5 L 20 5 C 21.1 5 22 5.9 22 7 L 22 17 C 22 18.1 21.1 19 20 19 L 4 19 C 2.9 19 2 18.1 2 17 L 2 7 C 2 5.9 2.9 5 4 5 Z M 8 22 L 16 22 M 10 19 L 10 22 M 14 19 L 14 22 M 12 8 C 15.3 8 18 10.7 18 14 M 12 11 C 13.7 11 15 12.3 15 14 M 12 14 L 12 14.05"
  ),
  profile: makeMorph(
    circlePath(12, 7.5, 4.5) +
      " M 3.5 21.5 L 3.5 20 C 3.5 16.6 7.3 14.5 12 14.5 C 16.7 14.5 20.5 16.6 20.5 20 L 20.5 21.5 Z",
    circlePath(12, 7, 5) +
      " M 2.5 22 L 2.5 20 C 2.5 16.2 6.8 14 12 14 C 17.2 14 21.5 16.2 21.5 20 L 21.5 22 Z"
  ),
};

const buildMorphD = (morph: MorphPath, rawT: number): string => {
  const t = Math.max(0, Math.min(1, rawT));
  const useTo = !morph.compatible && t > 0.5;
  const cmds = useTo ? morph.toCmds : morph.fromCmds;
  const nums = useTo ? morph.toNums : morph.fromNums;
  let n = 0;
  let d = "";
  const v = () => {
    const a = morph.fromNums[n];
    const value = morph.compatible
      ? a + (morph.toNums[n] - a) * t
      : nums[n];
    n++;
    return Math.round(value * 1000) / 1000;
  };
  for (const c of cmds) {
    if (c === "M") d += `M ${v()} ${v()} `;
    else if (c === "L") d += `L ${v()} ${v()} `;
    else if (c === "C") d += `C ${v()} ${v()} ${v()} ${v()} ${v()} ${v()} `;
    else if (c === "Z") d += "Z ";
  }
  return d.trim();
};

/* ------------------------------------------------------------------ */
/* Motion primitives — ported from JellySpring.kt                      */
/* ------------------------------------------------------------------ */
class SpringValue {
  value: number;
  velocity = 0;
  constructor(
    initial: number,
    private readonly stiffness: number,
    private readonly dampingRatio: number
  ) {
    this.value = initial;
  }
  isAtRest(target: number) {
    return Math.abs(this.value - target) < 0.0001 && Math.abs(this.velocity) < 0.0001;
  }
  advance(target: number, seconds: number) {
    if (this.isAtRest(target)) {
      this.value = target;
      this.velocity = 0;
      return;
    }
    const displacement = this.value - target;
    const frequency = Math.sqrt(this.stiffness);
    const zeta = this.dampingRatio;
    if (zeta === 1) {
      const decay = Math.exp(-frequency * seconds);
      const coefficient = this.velocity + frequency * displacement;
      this.value = target + (displacement + coefficient * seconds) * decay;
      this.velocity = (this.velocity - frequency * coefficient * seconds) * decay;
    } else {
      const damping = zeta * frequency;
      const damped = frequency * Math.sqrt(1 - zeta * zeta);
      const decay = Math.exp(-damping * seconds);
      const cos = Math.cos(damped * seconds);
      const sin = Math.sin(damped * seconds);
      const positionCoefficient = (this.velocity + damping * displacement) / damped;
      const velocityCoefficient =
        (damping * this.velocity + this.stiffness * displacement) / damped;
      this.value = target + decay * (displacement * cos + positionCoefficient * sin);
      this.velocity =
        decay * (this.velocity * cos - velocityCoefficient * sin);
    }
  }
}

const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/** Compose `animateFloatAsState(tween(180))` equivalent. */
class TweenValue {
  value: number;
  private from: number;
  private to: number;
  private start = 0;
  private active = false;
  constructor(initial: number, private readonly duration: number) {
    this.value = initial;
    this.from = initial;
    this.to = initial;
  }
  setTarget(to: number) {
    if (this.to === to) return;
    this.from = this.value;
    this.to = to;
    this.start = performance.now();
    this.active = true;
  }
  advance(now: number) {
    if (!this.active) return;
    const t = Math.min(1, Math.max(0, (now - this.start) / this.duration));
    this.value = this.from + (this.to - this.from) * easeInOutCubic(t);
    if (t >= 1) this.active = false;
  }
  isAtRest() {
    return !this.active;
  }
}

/* ------------------------------------------------------------------ */
/* Labels                                                              */
/* ------------------------------------------------------------------ */
const EXTRA_LABELS: Record<string, { myList: string; kids: string; matches: string }> = {
  ar: { myList: "قائمتي", kids: "الأطفال", matches: "المباريات" },
  fr: { myList: "Ma Liste", kids: "Enfants", matches: "Matchs" },
  en: { myList: "My List", kids: "Kids", matches: "Matches" },
  es: { myList: "Mi Lista", kids: "Niños", matches: "Partidos" },
};

const routeToIndex = (path: string): number | null => {
  if (path === "/") return 0;
  if (path.startsWith("/search")) return 1;
  if (path.startsWith("/my-list")) return 2;
  if (path.startsWith("/matches")) return 4;
  if (path.startsWith("/profile") || path.startsWith("/auth")) return 5;
  return null;
};

const ITEM_COUNT = 6;

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */
export const AppDockNav = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user } = useAuth();
  const { t, lang, dir } = useLanguage();
  const { kidsMode, toggleKidsMode } = useSettings();

  const isRtl = dir === "rtl";

  const [selected, setSelected] = useState<number | null>(() =>
    routeToIndex(pathname)
  );

  // Keep the selection in sync with the route (null => pill fades out).
  useEffect(() => {
    setSelected(routeToIndex(pathname));
  }, [pathname]);

  const visualSelected =
    selected === null ? null : isRtl ? ITEM_COUNT - 1 - selected : selected;

  /* ----------------------------- refs ---------------------------- */
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const pillRef = useRef<HTMLDivElement | null>(null);
  const slotRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const iconRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const pathRefs = useRef<(SVGPathElement | null)[]>([]);
  const labelRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const measureRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const maxWidthRef = useRef(300);
  const labelWidthsRef = useRef<number[]>([]);
  const kindsRef = useRef<IconKind[]>([
    "home",
    "search",
    "library",
    "anime",
    "sports",
    "profile",
  ]);
  const isRtlRef = useRef(isRtl);
  isRtlRef.current = isRtl;

  const posSpringRef = useRef<SpringValue | null>(null);
  const selTweenRef = useRef<TweenValue | null>(null);
  if (!posSpringRef.current) {
    posSpringRef.current = new SpringValue(visualSelected ?? 0, 400, 0.82);
    selTweenRef.current = new TweenValue(selected === null ? 0 : 1, 180);
  }
  const posTargetRef = useRef(visualSelected ?? 0);
  const rafRef = useRef(0);

  /* --------------------------- labels ---------------------------- */
  const extra = EXTRA_LABELS[lang] ?? EXTRA_LABELS.fr;
  const items: {
    kind: IconKind;
    label: string;
    pressed?: boolean;
    onClick: () => void;
  }[] = [
    { kind: "home", label: t("nav_home"), onClick: () => go(0) },
    { kind: "search", label: t("nav_search"), onClick: () => go(1) },
    { kind: "library", label: extra.myList, onClick: () => go(2) },
    { kind: "anime", label: extra.kids, pressed: kidsMode, onClick: () => go(3) },
    { kind: "sports", label: extra.matches, onClick: () => go(4) },
    { kind: "profile", label: t("nav_profile"), onClick: () => go(5) },
  ];
  const labelsKey = items.map((it) => it.label).join("|");

  function go(i: number) {
    if (i === 3) {
      setSelected(3);
      toggleKidsMode();
      return;
    }
    setSelected(i);
    if (i === 0) navigate("/");
    else if (i === 1) navigate("/search");
    else if (i === 2) navigate("/my-list");
    else if (i === 4) navigate("/matches");
    else if (i === 5) navigate(user ? "/profile" : "/auth");
  }

  /* --------------------------- apply frame ----------------------- */
  const applyFrame = useCallback(() => {
    const shell = shellRef.current;
    if (!shell) return;
    const n = ITEM_COUNT;
    const rtl = isRtlRef.current;
    const labelWidths = labelWidthsRef.current;
    const maxWidth = Math.max(120, maxWidthRef.current);

    const pos = posSpringRef.current?.value ?? 0;
    const sel = selTweenRef.current?.value ?? 1;

    const toVisual = (i: number) => (rtl ? n - 1 - i : i);
    const toLogical = (v: number) => (rtl ? n - 1 - v : v);

    // coverage 0..1 of visual slot v by the pill
    const cov = new Array<number>(n);
    for (let v = 0; v < n; v++) {
      cov[v] = Math.max(0, Math.min(1, 1 - Math.abs(pos - v))) * sel;
    }

    // extra width needed for the labels + pill growth
    const extraWidth = new Array<number>(n);
    let extraSum = 0;
    for (let v = 0; v < n; v++) {
      const lw = labelWidths[toLogical(v)] ?? 0;
      extraWidth[v] = cov[v] * (2 * GROW + LABEL_GAP + lw);
      extraSum += extraWidth[v];
    }

    const available = maxWidth - 2 * H_PAD - GAP * (n - 1);
    const cw = Math.min(MAX_CW, Math.max(MIN_CW, (available - extraSum) / n));

    const widths = new Array<number>(n);
    const xs = new Array<number>(n);
    let cursor = H_PAD;
    for (let v = 0; v < n; v++) {
      widths[v] = Math.round(cw + extraWidth[v]);
      xs[v] = cursor;
      cursor += widths[v] + GAP;
    }
    const contentWidth = cursor - GAP + H_PAD;
    const totalWidth = Math.round(Math.min(contentWidth, maxWidth));
    shell.style.width = `${totalWidth}px`;

    // sliding pill
    const clampedPos = Math.max(0, Math.min(n - 1, pos));
    const lo = Math.max(0, Math.min(n - 1, Math.floor(clampedPos)));
    const hi = Math.min(lo + 1, n - 1);
    const frac = clampedPos - lo;
    const pillLeft = xs[lo] + (xs[hi] - xs[lo]) * frac;
    const pillRight =
      xs[lo] + widths[lo] + (xs[hi] + widths[hi] - (xs[lo] + widths[lo])) * frac;
    const pillWidth = Math.max(0, Math.round((pillRight - pillLeft) * sel));

    const pill = pillRef.current;
    if (pill) {
      pill.style.left = `${Math.round(pillLeft)}px`;
      pill.style.width = `${pillWidth}px`;
      pill.style.opacity = sel > 0.001 ? "1" : "0";
    }

    // tabs
    for (let i = 0; i < n; i++) {
      const v = toVisual(i);
      const c = cov[v];
      const slot = slotRefs.current[i];
      if (!slot) continue;

      slot.style.left = `${xs[v]}px`;
      slot.style.width = `${widths[v]}px`;

      const lw = labelWidths[i] ?? 0;
      const labelPart = c * (LABEL_GAP + lw);
      let iconX: number;
      let labelX: number;
      if (!rtl) {
        iconX = xs[v] + Math.round((widths[v] - ICON_SIZE - labelPart) / 2);
        labelX = iconX + ICON_SIZE + LABEL_GAP;
      } else {
        iconX =
          xs[v] + widths[v] - Math.round((widths[v] - ICON_SIZE - labelPart) / 2) - ICON_SIZE;
        labelX = iconX - LABEL_GAP - lw;
      }

      const icon = iconRefs.current[i];
      if (icon) {
        icon.style.left = `${iconX - xs[v]}px`;
      }

      const label = labelRefs.current[i];
      if (label) {
        label.style.left = `${labelX - xs[v]}px`;
        label.style.opacity = String(
          Math.max(0, Math.min(1, (c - 0.55) / 0.45))
        );
      }

      const path = pathRefs.current[i];
      const kind = kindsRef.current[i];
      if (path && kind) {
        const p = Math.max(0, Math.min(1, c));
        path.setAttribute("d", buildMorphD(MORPHS[kind], p));
        const r = Math.round(IDLE_TINT[0] + (ACTIVE_TINT[0] - IDLE_TINT[0]) * p);
        const g = Math.round(IDLE_TINT[1] + (ACTIVE_TINT[1] - IDLE_TINT[1]) * p);
        const b = Math.round(IDLE_TINT[2] + (ACTIVE_TINT[2] - IDLE_TINT[2]) * p);
        const color = `rgb(${r}, ${g}, ${b})`;
        path.setAttribute("stroke", color);
        path.setAttribute("fill", color);
        path.setAttribute("fill-opacity", p.toFixed(3));
      }
    }
  }, []);

  /* --------------------------- animation loop -------------------- */
  const startAnimation = useCallback(() => {
    if (rafRef.current) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(Math.max((now - last) / 1000, 0), 0.064);
      last = now;
      const pos = posSpringRef.current!;
      const sel = selTweenRef.current!;
      pos.advance(posTargetRef.current, dt);
      sel.advance(now);
      applyFrame();
      if (pos.isAtRest(posTargetRef.current) && sel.isAtRest()) {
        rafRef.current = 0;
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [applyFrame]);

  // Keep the imperative layout in sync after every React commit.
  useLayoutEffect(() => {
    applyFrame();
  });

  // Drive motion when selection / direction changes.
  useEffect(() => {
    if (visualSelected !== null) posTargetRef.current = visualSelected;
    selTweenRef.current?.setTarget(selected === null ? 0 : 1);
    startAnimation();
  }, [selected, visualSelected, startAnimation]);

  // Measure labels + available width, then lay out before paint.
  useLayoutEffect(() => {
    const measure = () => {
      const wrap = wrapRef.current;
      if (wrap) {
        maxWidthRef.current = Math.max(160, wrap.clientWidth - 32);
      }
      labelWidthsRef.current = items.map((_, i) => {
        const el = measureRefs.current[i];
        return el ? el.getBoundingClientRect().width : 0;
      });
      kindsRef.current = items.map((it) => it.kind);
      applyFrame();
      startAnimation();
    };

    measure();

    const ro =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (ro && wrapRef.current) ro.observe(wrapRef.current);
    window.addEventListener("resize", measure);

    let cancelled = false;
    const fonts = (document as unknown as { fonts?: { ready?: Promise<unknown> } }).fonts;
    fonts?.ready?.then(() => {
      if (!cancelled) measure();
    });

    return () => {
      cancelled = true;
      ro?.disconnect();
      window.removeEventListener("resize", measure);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [labelsKey, applyFrame, startAnimation]);

  // Stop the loop on unmount.
  useEffect(
    () => () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    },
    []
  );

  /* ------------------------------ render ------------------------- */
  return (
    <>
      {/* hidden label measurer (same typography as the visible labels) */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          left: -9999,
          top: -9999,
          visibility: "hidden",
          pointerEvents: "none",
          whiteSpace: "nowrap",
        }}
      >
        {items.map((it, i) => (
          <span
            key={it.kind}
            ref={(el) => {
              measureRefs.current[i] = el;
            }}
            style={LABEL_STYLE}
          >
            {it.label}
          </span>
        ))}
      </div>

      {/* floating wrapper */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex justify-center md:hidden"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 12px)" }}
      >
        <div
          ref={wrapRef}
          className="pointer-events-auto"
          style={{
            width: "100%",
            maxWidth: 500,
            padding: "0 16px",
            boxSizing: "border-box",
          }}
        >
          <div
            ref={shellRef}
            role="tablist"
            aria-label="Navigation"
            className="relative mx-auto overflow-hidden rounded-full"
            style={{
              height: DOCK_HEIGHT,
              width: 0,
              background: "rgba(18, 18, 24, 0.55)",
              backdropFilter: "blur(32px) saturate(170%)",
              WebkitBackdropFilter: "blur(32px) saturate(170%)",
              boxShadow:
                "0 18px 40px -14px rgba(0, 0, 0, 0.78), inset 0 1px 0 rgba(255, 255, 255, 0.05)",
              touchAction: "manipulation",
              userSelect: "none",
              WebkitUserSelect: "none",
            }}
          >
            {/* sliding white pill */}
            <div
              ref={pillRef}
              aria-hidden="true"
              style={{
                position: "absolute",
                left: 0,
                top: (DOCK_HEIGHT - SLOT_HEIGHT) / 2,
                width: 0,
                height: SLOT_HEIGHT,
                borderRadius: 9999,
                background: "#ffffff",
                boxShadow:
                  "0 0 18px rgba(255, 255, 255, 0.55), 0 5px 14px -4px rgba(0, 0, 0, 0.45)",
                pointerEvents: "none",
                willChange: "left, width",
              }}
            />

            {items.map((it, i) => (
              <button
                key={it.kind}
                type="button"
                role="tab"
                aria-selected={selected === i}
                aria-pressed={it.pressed === undefined ? undefined : it.pressed}
                aria-label={it.label}
                onClick={it.onClick}
                ref={(el) => {
                  slotRefs.current[i] = el;
                }}
                className="absolute rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                style={{
                  left: 0,
                  top: (DOCK_HEIGHT - SLOT_HEIGHT) / 2,
                  width: 0,
                  height: SLOT_HEIGHT,
                  padding: 0,
                  margin: 0,
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                  WebkitTapHighlightColor: "transparent",
                }}
              >
                <span
                  ref={(el) => {
                    iconRefs.current[i] = el;
                  }}
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    left: 0,
                    top: (SLOT_HEIGHT - ICON_SIZE) / 2,
                    width: ICON_SIZE,
                    height: ICON_SIZE,
                    pointerEvents: "none",
                    willChange: "left",
                  }}
                >
                  <svg
                    width={ICON_SIZE}
                    height={ICON_SIZE}
                    viewBox="0 0 24 24"
                    fill="none"
                    style={{ display: "block", overflow: "visible" }}
                  >
                    <path
                      ref={(el) => {
                        pathRefs.current[i] = el;
                      }}
                      d=""
                      stroke="#B3B3B3"
                      strokeWidth={1.9}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      fill="#B3B3B3"
                      fillOpacity={0}
                    />
                  </svg>
                </span>
                <span
                  ref={(el) => {
                    labelRefs.current[i] = el;
                  }}
                  aria-hidden="true"
                  style={{
                    ...LABEL_STYLE,
                    position: "absolute",
                    left: 0,
                    top: (SLOT_HEIGHT - LABEL_LINE_HEIGHT) / 2,
                    pointerEvents: "none",
                    opacity: 0,
                    willChange: "left, opacity",
                  }}
                >
                  {it.label}
                </span>
              </button>
            ))}

            {/* gradient hairline border */}
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: 0,
                boxSizing: "border-box",
                borderRadius: 9999,
                padding: 1,
                background:
                  "linear-gradient(180deg, rgba(255,255,255,0.38), rgba(255,255,255,0.08))",
                WebkitMask:
                  "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
                WebkitMaskComposite: "xor",
                mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
                maskComposite: "exclude",
                pointerEvents: "none",
              }}
            />
          </div>
        </div>
      </div>
    </>
  );
};
