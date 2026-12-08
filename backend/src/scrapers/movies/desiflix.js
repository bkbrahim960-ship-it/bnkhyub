/**
 * DesiFlix Stremio addon direct MKV scraper (Hindi / Tamil / Telugu dual audio).
 * Ported from CinemaOS-TV-App (DesiFlixScraper.kt).
 */

const { fetchJson } = require("../../core/http");
const { tmdbDetails } = require("../../core/tmdb");
const { containerType, normaliseLanguage } = require("../../core/hubResolver");

const BASE = "https://manifest.desitvhub.eu.org";
const UA =
  "Mozilla/5.0 (Linux; Android 11) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";

function norm(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function qRank(q) {
  if (q === "2160p") return 0;
  if (q === "1080p") return 1;
  if (q === "720p") return 2;
  if (q === "480p") return 3;
  return 4;
}

async function getStreams(req) {
  if (!/^\d+$/.test(String(req.tmdbId))) return [];
  const type = req.isMovie ? "movie" : "tv";
  const details = await tmdbDetails(type, req.tmdbId);
  if (!details) return [];
  const title = details.title || details.name;
  if (!title) return [];
  const original = details.original_title || details.original_name || title;
  const year = String(details.release_date || details.first_air_date || "").slice(0, 4);
  const imdb = details.external_ids?.imdb_id || details.imdb_id || "";
  if (!/^tt\d+$/.test(imdb)) return [];

  const url = req.isMovie
    ? `${BASE}/stream/movie/${imdb}.json`
    : `${BASE}/stream/series/${imdb}:${req.season}:${req.episode}.json`;
  const data = await fetchJson(url, {
    headers: { "User-Agent": UA, Accept: "application/json" },
    timeoutMs: 9_000,
  });
  const streams = data?.streams;
  if (!Array.isArray(streams)) return [];

  const wanted = [...new Set([title, original].map(norm).filter(Boolean))];
  const seen = new Set();
  const out = [];

  for (const s of streams) {
    const link = s?.url;
    if (!link || !link.startsWith("http") || seen.has(link)) continue;
    seen.add(link);
    const rawTitle = String(s.title || "");
    const rawFile =
      s.behaviorHints?.filename ||
      decodeURIComponent(link.split("/").pop().split("?")[0] || "");
    const fileNorm = ` ${norm(rawFile)} `;
    if (!wanted.some((w) => fileNorm.includes(` ${w} `))) continue;
    if (req.isMovie && year && !fileNorm.includes(` ${year} `)) continue;

    const firstLine = rawTitle.split("\n")[0] || "";
    const qm1 = firstLine.match(/(\d{3,4})p/i);
    const qm2 = rawFile.match(/(2160|1440|1080|720|480|360)p?/i);
    const q = qm1 ? `${qm1[1]}p` : qm2 ? `${qm2[1]}p` : "Auto";
    const sm = firstLine.match(/(\d+(?:\.\d+)?\s*(?:GB|MB))/i);
    const size = sm ? sm[1] : null;
    const am = rawTitle.match(/Audio:\s*([^\n]+)/i);
    const audioLine = am ? am[1] : "";
    const lang = normaliseLanguage(`${audioLine} ${rawFile}`);
    const clean = rawFile.replace(/\.(mkv|mp4)$/i, "").replace(/[._]/g, " ").trim();

    out.push({
      rank: qRank(q),
      item: {
        name: `DesiFlix${lang ? ` · ${lang}` : ""} · ${q}`,
        title: clean || "DesiFlix",
        url: link,
        quality: q,
        size,
        language: lang,
        provider: "DesiFlix",
        type: containerType(link),
        headers: {},
        subtitles: [],
      },
    });
  }

  return out.sort((a, b) => a.rank - b.rank).map((x) => x.item);
}

module.exports = {
  id: "cinemaos-desiflix",
  name: "CinemaOS · DesiFlix",
  provider: "DesiFlix",
  budgetMs: 12_000,
  priorityTier: false,
  getStreams,
};
