/**
 * BNKhub — Player Configuration & Streaming Sources
 * Handles both Movies and TV Shows sources with Arabic localization priority.
 */
import axios from 'axios';
import { CUSTOM_CONTENT } from './customContent';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:4000/api/stream/sources";

export const getInternalBackendSources = async (type: 'movie' | 'tv', id: string, query?: string, s?: number, e?: number) => {
  try {
    const res = await axios.post(BACKEND_URL, { type, id: query || id, season: s, episode: e });
    return res.data.sources || [];
  } catch (error) {
    console.error("Backend Source Error:", error);
    return [];
  }
};

/* =========================================================================
 * 🎨 BNKhub Theme Bridge for VidAPI / vaplayer.ru
 * Reads live HSL CSS variables from the active theme and converts them to HEX
 * so the embedded player visually matches the website (skin, colors, icons).
 * ========================================================================= */

/** Convert HSL (h s% l%) to HEX (#RRGGBB) */
const hslToHex = (h: number, s: number, l: number): string => {
  s /= 100;
  l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const color = l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
};

/** Read a CSS variable expressed as `H S% L%` and return HEX (no #) */
const readCssHsl = (varName: string, fallback: string): string => {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
    if (!raw) return fallback;
    if (raw.startsWith("#")) return raw.toUpperCase();
    // Expected format: "312 69% 45%" (with possible commas / extra spaces)
    const parts = raw.replace(/,/g, " ").split(/\s+/).filter(Boolean);
    if (parts.length < 3) return fallback;
    const h = parseFloat(parts[0]);
    const s = parseFloat(parts[1]);
    const l = parseFloat(parts[2]);
    if (Number.isNaN(h) || Number.isNaN(s) || Number.isNaN(l)) return fallback;
    return hslToHex(h, s, l);
  } catch {
    return fallback;
  }
};

interface PlayerTheme {
  primary: string;   // accent color
  secondary: string; // dark surface (bg)
  icon: string;      // foreground/icons
  font: string;      // text color
}

/** Builds the live theme palette used to skin the embedded VidAPI player */
export const getPlayerTheme = (): PlayerTheme => {
  if (typeof window === "undefined") {
    return {
      primary: "#C124A0",
      secondary: "#050505",
      icon: "#F5F5F0",
      font: "#F5F5F0",
    };
  }
  
  const style = getComputedStyle(document.documentElement);
  const h = parseFloat(style.getPropertyValue("--accent-h").trim());
  const s = parseFloat(style.getPropertyValue("--accent-s").trim());
  const l = parseFloat(style.getPropertyValue("--accent-l").trim());
  
  let primaryHex = "#C124A0"; // fallback
  if (!Number.isNaN(h) && !Number.isNaN(s) && !Number.isNaN(l)) {
    primaryHex = hslToHex(h, s, l);
  }

  return {
    primary: primaryHex,
    secondary: readCssHsl("--bg-card", "#050505"),    // Sleek dark surface
    icon: readCssHsl("--foreground", "#F5F5F0"),      // Off-white icons
    font: readCssHsl("--foreground", "#F5F5F0"),
  };
};

/** Builds the VidAPI/vaplayer customization query string */
const buildVidApiThemeParams = (): string => {
  const theme = getPlayerTheme();
  
  // Some players need the # encoded, some need it without. 
  // We provide variations to ensure it catches on any vidapi/vaplayer version.
  const hex = theme.primary;
  const hexNoHash = theme.primary.replace("#", "");

  const params = new URLSearchParams({
    // Visual customization (matches BNKhub site theme)
    color: hex, // Many players use `color=%23C124A0`
    colors: hex, 
    primaryColor: hex,
    primarycolor: hexNoHash, // Original used no hash
    secondarycolor: theme.secondary.replace("#", ""),
    iconcolor: theme.icon.replace("#", ""),
    fontcolor: theme.font.replace("#", ""),
    // Hide skin/color pickers in the player UI for a clean branded look
    hideprimarycolor: "true",
    hidesecondarycolor: "true",
    hideiconcolor: "true",
    hideiconset: "true",
    ads: "0",
    noads: "1",
    hideAds: "true",
    hideads: "true",
    noAds: "1",
    // Localization & playback
    lang: "ar",
    ds_lang: "ar",
    sub: "ar",
    sub_lang: "ar",
    subtitle: "ar",
    default_sub: "ar",
    cc_lang_pref: "ar",
    cc_load_policy: "1",
    autoplay: "1",
    poster: "true",
    title: "true",
  });
  return params.toString();
};

/**
 * Resolve the site logo URL (VidRift requires an https URL for brandLogo)
 */
const getSiteLogoUrl = (): string => {
  if (typeof window !== "undefined" && window.location.origin.startsWith("https://")) {
    return `${window.location.origin}/logo.png`;
  }
  return "https://bnkhub.com/logo.png";
};

/**
 * VidRift (S2) embed URL builder — full features, live site accent color & BNKhub logo
 */
export const getVidRiftEmbedUrl = (
  type: "movie" | "tv",
  tmdb_id: number | string,
  season?: number,
  episode?: number,
  options?: { title?: string; poster?: string }
): string => {
  const theme = getPlayerTheme();
  const base =
    type === "movie"
      ? `https://embed.vidrift.net/embed/movie/${tmdb_id}`
      : `https://embed.vidrift.net/embed/tv/${tmdb_id}/${season}/${episode}`;

  const params = new URLSearchParams({
    brand: "BNKhub",
    brandColor: theme.primary.replace("#", ""),
    brandLogo: getSiteLogoUrl(),
    watermark: "1",
    sub: "ar",
    showTitle: "1",
    download: "1",
    exit: "1",
    controlBg: "gradient",
    uiScale: "1.25",
    caps: "0",
  });

  if (options?.title) {
    params.set("title", options.title);
  }
  if (options?.poster && options.poster.startsWith("https://")) {
    params.set("poster", options.poster);
  }

  return `${base}?${params.toString()}`;
};

/**
 * Vidly Pro (S3) embed URL builder — aurora theme synced with site accent color
 */
export const getVidlyEmbedUrl = (
  type: "movie" | "tv",
  tmdb_id: number | string,
  season?: number,
  episode?: number,
  options?: { resumeAt?: number }
): string => {
  const theme = getPlayerTheme();
  const base =
    type === "movie"
      ? `https://vidly.pro/movie/${tmdb_id}`
      : `https://vidly.pro/tv/${tmdb_id}/${season}/${episode}`;

  const params = new URLSearchParams({
    theme: "aurora",
    color: theme.primary.replace("#", ""),
    autoplay: "1",
    audioPicker: "1",
    sub: "ar",
    subtitle: "ar",
    lang: "ar",
  });

  if (type === "tv") {
    params.set("nextEpisode", "1");
  }
  if (options?.resumeAt && options.resumeAt > 0) {
    params.set("t", String(Math.floor(options.resumeAt)));
  }

  return `${base}?${params.toString()}`;
};

/**
 * Main Source Fetchers
 */
export const getMovieSources = (imdb_id: string, tmdb_id: number | string, resumeAt?: number): string[] => {
  if (typeof tmdb_id === 'string' && tmdb_id.startsWith('m-')) {
    const custom = CUSTOM_CONTENT.find(c => c.id === tmdb_id);
    if (custom && custom.videoUrl) return [custom.videoUrl];
  }
  const theme = getPlayerTheme();
  const hexNoHash = theme.primary.replace("#", "");

  return [
    `https://cinemaos.tech/player/${tmdb_id}?language=ar&theme=${hexNoHash}&subtitle=ar&sub=ar&noads=1`,
    getVidRiftEmbedUrl('movie', tmdb_id),
    getVidlyEmbedUrl('movie', tmdb_id, undefined, undefined, { resumeAt }),
  ];
};

export const getTVSources = (
  imdb_id: string,
  tmdb_id: number | string,
  season: number,
  episode: number,
  resumeAt?: number,
): string[] => {
  const theme = getPlayerTheme();
  const hexNoHash = theme.primary.replace("#", "");

  return [
    `https://cinemaos.tech/player/${tmdb_id}/${season}/${episode}?language=ar&theme=${hexNoHash}&subtitle=ar&sub=ar&noads=1`,
    getVidRiftEmbedUrl('tv', tmdb_id, season, episode),
    getVidlyEmbedUrl('tv', tmdb_id, season, episode, { resumeAt }),
  ];
};

export const SOURCE_LABELS = [
  "S1 · CinemaOS",
  "S2 · VidRift (4K)",
  "S3 · Vidly Pro",
];
