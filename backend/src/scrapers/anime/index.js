/**
 * Loads all 7 CinemaOS Anime plugins from ./plugins/ in isolated VM contexts
 * with timeout-guarded fetch, cheerio, and crypto-js.
 */

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const cheerio = require("cheerio");
const CryptoJS = require("crypto-js");

const PLUGINS_DIR = path.join(__dirname, "plugins");
const MANIFEST_PATH = path.join(PLUGINS_DIR, "manifest.json");

function createGuardedFetch(defaultTimeoutMs = 9_000) {
  return async (url, init = {}) => {
    if (init && init.signal) {
      return globalThis.fetch(url, init);
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), defaultTimeoutMs);
    try {
      return await globalThis.fetch(url, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  };
}

function loadPluginModule(filename) {
  const fullPath = path.join(PLUGINS_DIR, filename);
  const code = fs.readFileSync(fullPath, "utf8");

  const mod = { exports: {} };
  const customRequire = (name) => {
    if (name === "cheerio") return cheerio;
    if (name === "crypto-js") return CryptoJS;
    throw new Error(`Disallowed plugin require: ${name}`);
  };

  const sandbox = {
    module: mod,
    exports: mod.exports,
    require: customRequire,
    fetch: createGuardedFetch(9_000),
    URL,
    URLSearchParams,
    AbortController,
    AbortSignal,
    Buffer,
    TextDecoder,
    TextEncoder,
    atob: globalThis.atob || ((b) => Buffer.from(b, "base64").toString("binary")),
    btoa: globalThis.btoa || ((s) => Buffer.from(s, "binary").toString("base64")),
    escape: globalThis.escape,
    unescape: globalThis.unescape,
    console: {
      log: () => {},
      warn: () => {},
      error: () => {},
    },
    setTimeout,
    clearTimeout,
  };
  sandbox.globalThis = sandbox;

  const script = new vm.Script(code, { filename });
  const context = vm.createContext(sandbox);
  script.runInContext(context);
  return mod.exports;
}

function loadAnimeScrapers() {
  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
  } catch {
    return [];
  }

  const scrapers = [];
  for (const entry of manifest.scrapers || []) {
    if (entry.enabled === false || !entry.filename) continue;
    try {
      const exported = loadPluginModule(entry.filename);
      if (typeof exported?.getStreams !== "function") continue;
      const providerName = String(entry.name || entry.id).replace(/^CinemaOS\s*·\s*/i, "").trim();
      scrapers.push({
        id: entry.id,
        name: entry.name,
        provider: providerName,
        description: entry.description || "",
        budgetMs: 22_000,
        priorityTier: entry.id === "cinemaos-megaplay" || entry.id === "cinemaos-anizone" || entry.id === "cinemaos-anikoto",
        getStreams: async (req) => {
          const mediaType = req.isMovie ? "movie" : "tv";
          const raw = await exported.getStreams(req.tmdbId, mediaType, req.season, req.episode);
          if (!Array.isArray(raw)) return [];
          return raw
            .filter((s) => s && typeof s.url === "string" && /^https?:\/\//i.test(s.url) && s.type !== "iframe")
            .map((s) => ({
              name: s.name || providerName,
              title: s.title || s.name || providerName,
              url: s.url,
              quality: s.quality || "Auto",
              size: s.size || null,
              language: s.language || null,
              provider: s.provider || providerName,
              type: s.type === "m3u8" ? "hls" : s.type || (/\.m3u8(\?|$)/i.test(s.url) ? "hls" : "mp4"),
              headers: s.headers && typeof s.headers === "object" ? s.headers : {},
              subtitles: Array.isArray(s.subtitles)
                ? s.subtitles.map((sub, idx) => ({
                    id: sub.id || `${entry.id}-sub-${idx}`,
                    url: sub.url,
                    lang: sub.lang || "en",
                    label: sub.label || sub.lang || "Subtitle",
                    headers: sub.headers && typeof sub.headers === "object" ? sub.headers : s.headers || {},
                  }))
                : [],
              skip: s.skip || null,
            }));
        },
      });
    } catch (err) {
      console.error(`Failed to load anime plugin ${entry.filename}:`, err.message);
    }
  }
  return scrapers;
}

const ANIME_SCRAPERS = loadAnimeScrapers();

module.exports = {
  ANIME_SCRAPERS,
};
