/**
 * BNKhub — Extraction de palette ambiante (effet verre coloré).
 * Analyse une affiche / un backdrop dans un petit canvas et en sort
 * 3 couleurs vibrantes utilisées par AmbientBackground.
 */

export interface AmbientPalette {
  /** Clé unique (sert de clé React pour le fondu enchaîné) */
  key: string;
  /** Couleurs "r g b" (utilisables dans rgb(var / alpha)) */
  rgb: [string, string, string];
  /** Couleurs hexadécimales */
  hex: [string, string, string];
  /** Teinte profonde (fond de page) "r g b", dérivée de la couleur dominante */
  deep: string;
  /** Teinte profonde hexadécimale */
  deepHex: string;
}

type RGB = [number, number, number];

const toHex = ([r, g, b]: RGB): string =>
  "#" +
  [r, g, b]
    .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"))
    .join("");

/** Teinte très sombre et légèrement saturée, comme un fond de plateforme cinéma */
const toDeep = (colors: RGB[]): RGB => {
  const [r, g, b] = colors[0] || [193, 36, 160];
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const deepS = Math.min(0.5, Math.max(0.24, s * 0.55));
  return hslToRgb(h, deepS, 0.055);
};

const buildPalette = (colors: RGB[], key: string): AmbientPalette => {
  const deep = toDeep(colors);
  return {
    key,
    rgb: colors.map(([r, g, b]) => `${Math.round(r)} ${Math.round(g)} ${Math.round(b)}`) as [
      string,
      string,
      string,
    ],
    hex: colors.map(toHex) as [string, string, string],
    deep: `${deep[0]} ${deep[1]} ${deep[2]}`,
    deepHex: toHex(deep),
  };
};

/** Palette de marque BNKhub (violet / magenta / cyan) */
export const BRAND_PALETTE: AmbientPalette = buildPalette(
  [
    [193, 36, 160],
    [91, 43, 224],
    [31, 162, 201],
  ],
  "brand"
);

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

function hslToRgb(h: number, s: number, l: number): RGB {
  const hue = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (max === rn) h = ((gn - bn) / d) % 6;
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  h *= 60;
  if (h < 0) h += 360;
  return [h, s, l];
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const hueDistance = (a: number, b: number): number => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

/** Palette de secours déterministe (quand l'image ne peut pas être lue) */
export function getFallbackPalette(seed = "bnkhub"): AmbientPalette {
  if (!seed || seed === "bnkhub") return BRAND_PALETTE;
  const hash = hashString(seed);
  const base = hash % 360;
  const c1 = hslToRgb(base, 0.82, 0.55);
  const c2 = hslToRgb(base + 48 + (hash % 24), 0.76, 0.48);
  const c3 = hslToRgb(base - 62 - (hash % 18), 0.72, 0.44);
  return buildPalette([c1, c2, c3], `seed:${seed}`);
}

const paletteCache = new Map<string, AmbientPalette>();
const MAX_CACHE = 240;

function remember(src: string, palette: AmbientPalette): AmbientPalette {
  if (paletteCache.size >= MAX_CACHE) {
    const first = paletteCache.keys().next().value;
    if (first !== undefined) paletteCache.delete(first);
  }
  paletteCache.set(src, palette);
  return palette;
}

/** Analyse un canvas déjà dessiné et retourne la palette */
function computePaletteFromImage(img: HTMLImageElement, src: string): AmbientPalette {
  const SIZE = 48;
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return getFallbackPalette(src);

  ctx.drawImage(img, 0, 0, SIZE, SIZE);
  const data = ctx.getImageData(0, 0, SIZE, SIZE).data;

  interface Bucket {
    weight: number;
    r: number;
    g: number;
    b: number;
    hue: number;
    hueWeight: number;
  }
  const buckets: Bucket[] = Array.from({ length: 30 }, () => ({
    weight: 0,
    r: 0,
    g: 0,
    b: 0,
    hue: 0,
    hueWeight: 0,
  }));

  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3];
    if (alpha < 128) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const max = Math.max(r, g, b) / 255;
    const min = Math.min(r, g, b) / 255;
    const l = (max + min) / 2;
    const d = max - min;
    if (max < 0.08 || l > 0.94) continue;
    const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    if (s < 0.14) continue;

    const [h] = rgbToHsl(r, g, b);
    const bucket = buckets[Math.floor(h / 12) % buckets.length];
    // Les couleurs saturées et lumineuses pèsent plus lourd
    const weight = Math.pow(s, 1.6) * (0.35 + 0.65 * max) + 0.015;
    bucket.weight += weight;
    bucket.r += r * weight;
    bucket.g += g * weight;
    bucket.b += b * weight;
    bucket.hue += h * weight;
    bucket.hueWeight += weight;
  }

  const candidates = buckets
    .filter((b) => b.weight > 0)
    .map((b) => ({
      weight: b.weight,
      r: b.r / b.weight,
      g: b.g / b.weight,
      b: b.b / b.weight,
      hue: b.hue / b.hueWeight,
    }))
    .sort((a, b) => b.weight - a.weight);

  if (candidates.length === 0) return getFallbackPalette(src);

  type Pick = { weight: number; r: number; g: number; b: number; hue: number; synth?: boolean };
  const picks: Pick[] = [];
  for (const c of candidates) {
    if (picks.every((p) => hueDistance(p.hue, c.hue) >= 34)) {
      picks.push(c);
    }
    if (picks.length === 3) break;
  }

  // Compléter avec des teintes dérivées si l'affiche est monochrome
  const offsets = [42, -52, 118];
  let oi = 0;
  while (picks.length > 0 && picks.length < 3 && oi < 8) {
    let hue = (picks[0].hue + offsets[oi % offsets.length] + Math.floor(oi / offsets.length) * 22) % 360;
    if (hue < 0) hue += 360;
    if (picks.every((p) => hueDistance(p.hue, hue) >= 28)) {
      picks.push({ weight: picks[0].weight, r: 0, g: 0, b: 0, hue, synth: true });
    }
    oi++;
  }

  const colors: RGB[] = picks.slice(0, 3).map((p, index) => {
    const [h, s, l] = p.synth ? [p.hue, 0.76, 0.5] : rgbToHsl(p.r, p.g, p.b);
    const saturation = clamp(Math.max(s, 0.64), 0.58, 0.92);
    const lightness = clamp(l, index === 0 ? 0.47 : 0.41, index === 0 ? 0.6 : 0.56);
    return hslToRgb(h, saturation, lightness);
  });

  while (colors.length < 3) colors.push(colors[colors.length - 1] || [193, 36, 160]);

  return buildPalette(colors, src);
}

/** Le canvas n'a besoin que d'une petite image : on évite aussi de réutiliser
 *  l'URL exacte du <img> affiché (le cache opaque du navigateur ferait échouer
 *  la lecture CORS du canvas). */
function paletteSource(src: string): string {
  if (src.includes("image.tmdb.org/t/p/")) {
    return src.replace(
      /(image\.tmdb\.org\/t\/p\/)(?:w\d+|original)(\/)/,
      "$1w342$2"
    );
  }
  return src;
}

/** Charge l'image, extrait sa palette (avec cache). Ne rejette jamais. */
export function extractPalette(src: string): Promise<AmbientPalette> {
  if (!src) return Promise.resolve(BRAND_PALETTE);
  const cached = paletteCache.get(src);
  if (cached) return Promise.resolve(cached);

  if (typeof window === "undefined" || typeof Image === "undefined") {
    return Promise.resolve(getFallbackPalette(src));
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (palette: AmbientPalette) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(remember(src, palette));
    };

    // Filet de sécurité si le réseau est très lent
    const timer = window.setTimeout(() => finish(getFallbackPalette(src)), 6500);

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.referrerPolicy = "no-referrer";
    img.onload = () => {
      try {
        finish(computePaletteFromImage(img, src));
      } catch {
        finish(getFallbackPalette(src));
      }
    };
    img.onerror = () => finish(getFallbackPalette(src));
    img.src = paletteSource(src);
  });
}
