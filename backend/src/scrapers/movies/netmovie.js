/**
 * NetMovie multi-language HLS scraper (catalog + direct IMDb embed mirrors).
 * Ported from CinemaOS-TV-App (NetMovieScraper.kt).
 */

const { CHROME_UA, fetchEx, fetchJson, parallelUntil } = require("../../core/http");
const { tmdbDetails } = require("../../core/tmdb");
const { normaliseLanguage } = require("../../core/hubResolver");

const API = "https://mapi.elochkaigolochla.com/api/v1";
const SITE_BASE = "https://pc.netmovie.site";
const BASE_HEADERS = {
  "User-Agent": CHROME_UA,
  Accept: "application/json, text/plain, */*",
  Referer: `${SITE_BASE}/`,
};
const DIRECT_HOSTS = ["https://laika422mon.com", "https://irada438esc.com", "https://mendx437sim.com"];

function normalize(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function bestMatch(items, title, year) {
  const target = normalize(title);
  let best = null;
  let bestScore = -Infinity;
  const ty = parseInt(year, 10);

  for (const item of items) {
    const raw = item.title_en || item.title_ru || item.title || item.name || "";
    const norm = normalize(raw.trim());
    if (!norm) continue;
    let score = 0;
    if (norm === target) score += 50;
    else if (norm.includes(target) || target.includes(norm)) score += 25;
    else continue;

    const y = parseInt(item.year, 10);
    if (Number.isFinite(ty) && Number.isFinite(y) && y > 0) {
      const diff = Math.abs(y - ty);
      score += diff === 0 ? 30 : diff <= 1 ? 10 : -20;
    }
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }
  return bestScore >= 25 ? best : null;
}

function playHeaders(referer, origin) {
  const h = { "User-Agent": CHROME_UA, Referer: referer };
  if (origin) h.Origin = origin;
  return h;
}

async function openSession(embedUrl) {
  const om = embedUrl.match(/^https?:\/\/[^/]+/i);
  if (!om) return null;
  const origin = om[0];
  const r = await fetchEx(embedUrl, { headers: BASE_HEADERS, timeoutMs: 6_000, maxBytes: 2 * 1024 * 1024 });
  if (!r || !r.ok) return null;
  const km = r.text.match(/"key"\s*:\s*"([^"]+)"/);
  if (!km) return null;
  return { key: km[1], html: r.text, embedUrl, origin };
}

function postHeaders(s) {
  return {
    ...BASE_HEADERS,
    Referer: s.embedUrl,
    "X-CSRF-TOKEN": s.key,
    "X-Requested-With": "XMLHttpRequest",
    "Content-Type": "application/x-www-form-urlencoded",
  };
}

async function playlistTree(s) {
  const fm = s.html.match(/"file"\s*:\s*"([^"]+)"/);
  if (!fm) return null;
  const cleaned = fm[1].replace(/\\\//g, "/");
  const url = cleaned.startsWith("http") ? cleaned : s.origin + cleaned;
  const r = await fetchEx(url, { headers: postHeaders(s), method: "POST", body: "", timeoutMs: 6_000 });
  if (!r || !r.ok) return null;
  try {
    const parsed = JSON.parse(r.text.trim());
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

async function resolveSubfile(s, subfile) {
  const clean = String(subfile || "").replace(/^~/, "");
  if (!clean) return null;
  const r = await fetchEx(`${s.origin}/playlist/${clean}.txt`, {
    headers: postHeaders(s),
    method: "POST",
    body: "",
    timeoutMs: 6_000,
  });
  if (!r || !r.ok) return null;
  const txt = r.text.trim();
  return txt.startsWith("http") ? txt : null;
}

async function embedCands(embedUrl, translator, req) {
  const s = await openSession(embedUrl);
  if (!s) return [];
  const tree = await playlistTree(s);
  if (!tree) return [];

  let entries = [];
  if (req.isMovie) {
    entries = tree.filter((x) => x && typeof x === "object" && !Array.isArray(x));
  } else {
    const seasons = tree.filter((x) => x && typeof x === "object" && !Array.isArray(x));
    const seasonRx = new RegExp(`\\bSeason\\s*0*${req.season}\\b`, "i");
    const seasonObj = seasons.find((x) => seasonRx.test(String(x.title || ""))) || seasons[req.season - 1] || seasons[0];
    if (!seasonObj || !Array.isArray(seasonObj.folder)) return [];
    const epList = seasonObj.folder.filter((x) => x && typeof x === "object" && !Array.isArray(x));
    const epObj = epList.find((x) => parseFloat(x.episode) === req.episode) || epList[req.episode - 1];
    if (!epObj || !Array.isArray(epObj.folder)) return [];
    entries = epObj.folder.filter((x) => x && typeof x === "object" && !Array.isArray(x));
  }

  const headers = playHeaders(embedUrl, s.origin);
  const resolved = await Promise.all(
    entries.map(async (e) => {
      if (!e.file) return null;
      const url = await resolveSubfile(s, e.file);
      return url ? { url, rawLang: e.title || "", translator, headers } : null;
    })
  );
  return resolved.filter(Boolean);
}

async function searchCatalog(title) {
  const data = await fetchJson(
    `${API}/new-search/movies?title=${encodeURIComponent(title)}&page=1&limit=20`,
    { headers: BASE_HEADERS, timeoutMs: 6_000 }
  );
  return Array.isArray(data?.results) ? data.results : [];
}

async function catalogCands(title, original, year, req) {
  let match = bestMatch(await searchCatalog(title), title, year);
  if (!match && original !== title) match = bestMatch(await searchCatalog(original), original, year);
  if (!match) return [];
  const id = (Number(match.kinopoisk_id) > 0 ? match.kinopoisk_id : match.id) || 0;
  if (!id) return [];
  const itemData = await fetchJson(`${API}/movies/${id}`, { headers: BASE_HEADERS, timeoutMs: 6_000 });
  const players = itemData?.result?.player;
  if (!Array.isArray(players)) return [];

  const lists = await Promise.all(
    players.map(async (p) => {
      const url = p?.url;
      if (!url) return [];
      const translator = (p.translator || `Player ${p.server || 0}`).trim();
      const source = String(p.source || "").toLowerCase();
      if (source === "m3u8" || url.includes(".m3u8")) {
        const lm = translator.match(/\(([^)]+)\)/);
        return [{ url, rawLang: lm ? lm[1] : "", translator, headers: playHeaders(`${SITE_BASE}/`, null) }];
      }
      if (source !== "iframe") return [];
      return embedCands(url, translator, req);
    })
  );
  return lists.flat();
}

async function directCands(imdb, req) {
  const res = await parallelUntil(
    DIRECT_HOSTS,
    12_000,
    (got) => got.some((l) => l.length > 0),
    async (host) => {
      const list = await embedCands(`${host}/play/${imdb}?d=allmovielandapp.app`, "Player 1", req);
      return list.length > 0 ? list : null;
    }
  );
  return res[0] || [];
}

function qualityLabel(h) {
  if (h >= 2000) return "2160p";
  if (h >= 1400) return "1440p";
  if (h >= 1000) return "1080p";
  if (h >= 700) return "720p";
  if (h >= 460) return "480p";
  return h > 0 ? "360p" : "Auto";
}

function languageOf(raw) {
  if (!raw || !raw.trim()) return null;
  if (/[\u0400-\u04FF]/.test(raw)) return "Russian · Dub";
  return normaliseLanguage(raw) || raw.trim();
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

  const [cat, dir] = await Promise.all([
    catalogCands(title, original, year, req),
    imdb ? directCands(imdb, req) : Promise.resolve([]),
  ]);

  const seen = new Set();
  const cands = [...cat, ...dir].filter((c) => !seen.has(c.url) && seen.add(c.url));
  if (cands.length === 0) return [];

  const probed = await parallelUntil(
    cands,
    7_000,
    () => false,
    async (c) => {
      const m = await fetchEx(c.url, { headers: c.headers, timeoutMs: 6_000, maxBytes: 256 * 1024 });
      if (!m || !m.ok || !m.text.includes("#EXTM3U")) return null;
      let maxH = 0;
      for (const match of m.text.matchAll(/RESOLUTION=(\d+)x(\d+)/gi)) {
        const h = parseInt(match[2], 10) || 0;
        if (h > maxH) maxH = h;
      }
      return { cand: c, height: maxH };
    }
  );

  probed.sort((a, b) => cands.indexOf(a.cand) - cands.indexOf(b.cand));

  return probed.map(({ cand, height }) => {
    const q = qualityLabel(height);
    const lang = languageOf(cand.rawLang);
    return {
      name: `NetMovie · ${lang || cand.translator}` + (q !== "Auto" ? ` · ${q}` : ""),
      title: `NetMovie · ${cand.translator} · ${cand.rawLang || "Unknown"}`,
      url: cand.url,
      quality: q,
      language: lang,
      provider: "NetMovie",
      type: "hls",
      headers: cand.headers,
      subtitles: [],
    };
  });
}

module.exports = {
  id: "cinemaos-netmovie",
  name: "CinemaOS · NetMovie",
  provider: "NetMovie",
  budgetMs: 20_000,
  priorityTier: true,
  getStreams,
};
