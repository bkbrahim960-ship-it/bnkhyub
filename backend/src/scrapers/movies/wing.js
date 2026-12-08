/**
 * Wing (downloads2.wing.st) direct MKV / MP4 links up to 4K.
 * Ported from CinemaOS-TV-App (WingScraper.kt).
 */

const { fetchJson, isVideo, parallelUntil } = require("../../core/http");
const { normaliseLanguage } = require("../../core/hubResolver");

const API = "https://downloads2.wing.st";
const BAD_HOST = /^https?:\/\/(a|p)\.111477\.xyz(\/|:|$)/i;
const LANGS = ["Hindi", "English", "Tamil", "Telugu", "Malayalam", "Kannada", "Bengali", "Japanese", "Korean", "Spanish", "French"];

function qualityLabel(q) {
  const m = String(q || "").match(/^\s*(\d+)/);
  const n = m ? parseInt(m[1], 10) : 0;
  if (n >= 2160) return "2160p";
  if (n >= 1440) return "1440p";
  if (n >= 1080) return "1080p";
  if (n >= 720) return "720p";
  if (n >= 480) return "480p";
  return n > 0 ? `${n}p` : "Unknown";
}

function rankOf(q) {
  const m = String(q || "").match(/^\d+/);
  return m ? parseInt(m[0], 10) : 0;
}

async function getStreams(req) {
  if (!/^\d+$/.test(String(req.tmdbId))) return [];
  const path = req.isMovie ? `movie/${req.tmdbId}` : `tv/${req.tmdbId}/${req.season}/${req.episode}`;
  const data = await fetchJson(`${API}/${path}`, {
    headers: { Accept: "application/json" },
    timeoutMs: 8_000,
  });
  const links = data?.links;
  if (!Array.isArray(links)) return [];

  const seen = new Set();
  const out = [];
  for (const l of links) {
    const url = l?.url;
    if (!url || !/^https?:\/\//i.test(url) || seen.has(url)) continue;
    seen.add(url);
    const q = qualityLabel(l.quality);
    const name = l.name || l.source || "";
    const size = l.size || "";
    const langs = LANGS.filter((lang) => new RegExp(`\\b${lang}\\b`, "i").test(name)).join(", ");
    out.push({
      url,
      quality: q,
      rank: rankOf(q),
      size,
      language: langs,
      title: `Wing · ${l.source || l.provider || ""} · ${name}`.trim(),
    });
  }

  const cands = out
    .sort((a, b) => b.rank - a.rank)
    .filter((c) => !BAD_HOST.test(c.url))
    .slice(0, 60);

  const verified = await parallelUntil(
    cands,
    5_000,
    () => false,
    async (c) => ((await isVideo(c.url, {}, 4_500)) ? c : null)
  );

  verified.sort((a, b) => b.rank - a.rank);
  return verified.map((c) => ({
    name: c.quality + (c.size ? ` · ${c.size}` : ""),
    title: c.title,
    url: c.url,
    quality: c.quality,
    size: c.size || null,
    language: normaliseLanguage(`${c.language} ${c.title}`),
    provider: "Wing",
    type: /\.mp4(\?|&|$)/i.test(c.url) ? "mp4" : "mkv",
    headers: {},
    subtitles: [],
  }));
}

module.exports = {
  id: "cinemaos-wing",
  name: "CinemaOS · Wing",
  provider: "Wing",
  budgetMs: 22_000,
  priorityTier: false,
  getStreams,
};
