/**
 * HDhub4u HubCloud MKV links scraper.
 * Ported from CinemaOS-TV-App (Hdhub4uScraper.kt).
 */

const { SAFARI_UA, fetchEx, parallelUntil } = require("../../core/http");
const { tmdbBrief } = require("../../core/tmdb");
const {
  stripTags,
  htmlUnescape,
  qualityNumber,
  qualityRank,
  sizeOf,
  titleMatches,
  getDomainCandidates,
  markHostDead,
  resolveHubLink,
  verifyAndMapHubCandidates,
} = require("../../core/hubResolver");

const SEARCH = "https://search.pingora.fyi/collections/post/documents/search";
const MAX_RELEASES = 4;

let skipUntil = 0;
let consecutiveFailures = 0;

function seasonCovered(title, season) {
  const range = String(title).match(/season\s*(\d+)\s*[-–to ]+\s*(\d+)/i);
  if (range) return season >= parseInt(range[1], 10) && season <= parseInt(range[2], 10);
  const single = String(title).match(/season\s*(\d+)/i);
  return !single || parseInt(single[1], 10) === season;
}

async function searchPost(brief, req, base) {
  const headers = {
    "User-Agent": SAFARI_UA,
    Cookie: "xla=s4t",
    Referer: `${base}/`,
    Origin: base,
    Accept: "application/json",
  };

  const queryTerm = async (term) => {
    const url =
      `${SEARCH}?q=${encodeURIComponent(term)}&query_by=post_title,category,stars,director,imdb_id` +
      `&query_by_weights=4,2,2,2,4&sort_by=sort_by_date:desc&limit=10&highlight_fields=none&use_cache=true&page=1`;
    const r = await fetchEx(url, { headers, timeoutMs: 6_000, maxBytes: 1024 * 1024 });
    if (!r) {
      consecutiveFailures++;
      if (consecutiveFailures >= 2) {
        skipUntil = Date.now() + 5 * 60_000;
        consecutiveFailures = 0;
      }
      return [];
    }
    consecutiveFailures = 0;
    if (!r.ok) return [];
    try {
      const hits = JSON.parse(r.text)?.hits || [];
      return hits.map((h) => h?.document).filter(Boolean);
    } catch {
      return [];
    }
  };

  const terms = [...new Set([brief.imdbId, brief.title].filter(Boolean))];
  for (const term of terms) {
    const docs = await queryTerm(term);
    for (const d of docs) {
      const title = d.post_title;
      const link = d.permalink;
      if (!title || !link) continue;
      const imdbOk = Boolean(brief.imdbId) && d.imdb_id === brief.imdbId;
      const isSeries = /season|\bs\d{1,2}\b|web series|episode/i.test(title);
      if (req.isMovie) {
        if (isSeries && !imdbOk) continue;
        if (imdbOk || titleMatches(title, brief.title, brief.year, true)) return link;
      } else {
        if (!isSeries) continue;
        if (!titleMatches(title, brief.title, "", false)) continue;
        if (seasonCovered(title, req.season)) return link;
      }
    }
  }
  return null;
}

function parseReleases(html, req) {
  const out = [];
  const hRx = /<h[2-5][^>]*>([\s\S]*?)<\/h[2-5]>/gi;
  const aRx = /<a\s[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  const epRx = new RegExp(`(?:^|\\W)ep(?:isode)?\\.?\\s*0*${req.episode}(?:\\D|$)`, "i");
  let seasonOk = true;

  for (const m of html.matchAll(hRx)) {
    const inner = m[1];
    const heading = stripTags(inner);
    if (!req.isMovie) {
      const sm = heading.match(/season\s*0*(\d+)/i);
      if (sm) seasonOk = parseInt(sm[1], 10) === req.season;
    }
    for (const am of inner.matchAll(aRx)) {
      const href = htmlUnescape(am[1]);
      const label = stripTags(am[2]);
      if (!/greenmotors|hubdrive|hubcloud|hblinks/i.test(href)) continue;
      if (/zip|pack|complete/i.test(label)) continue;
      if (req.isMovie) {
        if (qualityNumber(label) === 0 && qualityNumber(heading) === 0) continue;
        out.push({ label: heading || label, href, quality: qualityNumber(heading || label) });
      } else if (seasonOk && epRx.test(label)) {
        const lbl = `${heading} ${label}`.trim();
        out.push({ label: lbl, href, quality: qualityNumber(lbl) });
      }
    }
  }
  const seen = new Set();
  return out.filter((r) => !seen.has(r.href) && seen.add(r.href));
}

async function getStreams(req) {
  if (!/^\d+$/.test(String(req.tmdbId))) return [];
  if (Date.now() < skipUntil) return [];
  const brief = await tmdbBrief(req.isMovie ? "movie" : "tv", req.tmdbId);
  if (!brief.title) return [];

  const bases = await getDomainCandidates("hdhub4u", "https://new17.hdhub4u.cl");
  const base = bases[0];
  if (!base) return [];

  const permalink = await searchPost(brief, req, base);
  if (!permalink) return [];

  const postUrl = permalink.startsWith("/")
    ? base + permalink
    : `${base}/${permalink.replace(/^https?:\/\/[^/]+\/?/, "")}`;
  const res = await fetchEx(postUrl, { headers: { "User-Agent": SAFARI_UA }, timeoutMs: 8_000, maxBytes: 3 * 1024 * 1024 });
  if (!res || !res.ok) {
    markHostDead(base);
    return [];
  }

  const chosen = parseReleases(res.text, req)
    .sort((a, b) => qualityRank(a.quality) - qualityRank(b.quality))
    .slice(0, MAX_RELEASES);

  const nested = await parallelUntil(chosen, 16_000, () => false, async (rel) => {
    const links = await resolveHubLink(rel.href);
    const mapped = links.map((l) => ({
      link: l,
      title: l.file || rel.label,
      quality: rel.quality > 0 ? rel.quality : qualityNumber(l.file || ""),
      size: l.size || sizeOf(rel.label),
      langText: rel.label,
    }));
    return mapped.length > 0 ? mapped : null;
  });

  return verifyAndMapHubCandidates(nested.flat(), "HDhub4u");
}

module.exports = {
  id: "cinemaos-hdhub4u",
  name: "CinemaOS · HDhub4u",
  provider: "HDhub4u",
  budgetMs: 28_000,
  priorityTier: false,
  getStreams,
};
