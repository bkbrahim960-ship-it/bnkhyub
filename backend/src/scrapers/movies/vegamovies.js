/**
 * VegaMovies V-Cloud / G-Direct MKV links scraper.
 * Ported from CinemaOS-TV-App (VegaMoviesScraper.kt).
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
  resolveFastDl,
  verifyAndMapHubCandidates,
} = require("../../core/hubResolver");

const MAX_RELEASES = 4;

function absUrl(base, link) {
  return link.startsWith("http") ? link : base + (link.startsWith("/") ? link : `/${link}`);
}

async function searchPost(base, brief, req, headers) {
  for (const term of [brief.imdbId, brief.title].filter(Boolean)) {
    const r = await fetchEx(`${base}/search.php?q=${encodeURIComponent(term)}`, {
      headers,
      timeoutMs: 6_000,
      maxBytes: 1024 * 1024,
    });
    if (!r) {
      markHostDead(base);
      return null;
    }
    if (!r.ok) continue;
    let hits;
    try {
      hits = JSON.parse(r.text)?.hits || [];
    } catch {
      continue;
    }
    for (const h of hits) {
      const d = h?.document;
      if (!d) continue;
      const title = d.post_title;
      const link = d.permalink;
      if (!title || !link) continue;
      const imdbOk = Boolean(brief.imdbId) && d.imdb_id === brief.imdbId;
      const isSeries = /season|web series|episode/i.test(title);
      if (req.isMovie) {
        if (isSeries && !imdbOk) continue;
        if (imdbOk || titleMatches(title, brief.title, brief.year, true)) return absUrl(base, link);
      } else {
        if (!isSeries || !titleMatches(title, brief.title, "", false)) continue;
        if (!/single|episode|season\s*\d/i.test(title)) continue;
        return absUrl(base, link);
      }
    }
  }
  return null;
}

function parseReleases(html, req) {
  const out = [];
  const rx = /<h[2-5][^>]*>([\s\S]*?)<\/h[2-5]>\s*(?:<p[^>]*>)?\s*<a\s[^>]*href=["']([^"']*(?:nexdrive|genxfm)[^"']*)["']/gi;
  for (const m of html.matchAll(rx)) {
    const label = stripTags(m[1]);
    if (!req.isMovie) {
      const sm = label.match(/season\s*0*(\d+)/i);
      const s = sm ? parseInt(sm[1], 10) : null;
      if (s !== req.season) continue;
      if (/zip|complete|pack/i.test(label) && !/single/i.test(label)) continue;
    }
    out.push({ label, href: htmlUnescape(m[2]), quality: qualityNumber(label) });
  }
  const seen = new Set();
  return out.filter((r) => !seen.has(r.href) && seen.add(r.href));
}

async function resolveNexdrive(rel, req, headers) {
  const r = await fetchEx(rel.href, { headers, timeoutMs: 7_000, maxBytes: 1024 * 1024 });
  if (!r || !r.ok) return [];
  const html = r.text;
  if (req.isMovie) {
    const vc = html.match(/href=["'](https?:\/\/[^"']*vcloud[^"']*)["']/i);
    if (vc) return resolveHubLink(htmlUnescape(vc[1]));
    const hc = html.match(/href=["'](https?:\/\/[^"']*hubcloud[^"']*)["']/i);
    return hc ? resolveHubLink(htmlUnescape(hc[1])) : [];
  }
  const rx = /Episodes?:?\s*0*(\d+)[^<]*<\/[^>]+>[\s\S]{0,400}?href=["']([^"']*fastdl[^"']*)["']/gi;
  for (const m of html.matchAll(rx)) {
    if (parseInt(m[1], 10) === req.episode) {
      const fd = await resolveFastDl(htmlUnescape(m[2]));
      return fd ? [fd] : [];
    }
  }
  return [];
}

async function getStreams(req) {
  if (!/^\d+$/.test(String(req.tmdbId))) return [];
  const brief = await tmdbBrief(req.isMovie ? "movie" : "tv", req.tmdbId);
  if (!brief.title) return [];
  const headers = { "User-Agent": SAFARI_UA, Accept: "text/html,application/json,*/*;q=0.8" };

  const bases = (await getDomainCandidates("vegamovies", "https://vegamovies.latino")).slice(0, 2);
  for (const base of bases) {
    const post = await searchPost(base, brief, req, headers);
    if (!post) continue;
    const postRes = await fetchEx(post, { headers, timeoutMs: 8_000, maxBytes: 3 * 1024 * 1024 });
    if (!postRes || !postRes.ok) {
      markHostDead(base);
      continue;
    }
    const rels = parseReleases(postRes.text, req);
    if (rels.length === 0) continue;
    const chosen = rels.sort((a, b) => qualityRank(a.quality) - qualityRank(b.quality)).slice(0, MAX_RELEASES);

    const nested = await parallelUntil(chosen, 16_000, () => false, async (rel) => {
      const links = await resolveNexdrive(rel, req, headers);
      const mapped = links.map((l) => ({
        link: l,
        title: l.file || rel.label,
        quality: rel.quality > 0 ? rel.quality : qualityNumber(l.file || ""),
        size: l.size || sizeOf(rel.label),
        langText: rel.label,
      }));
      return mapped.length > 0 ? mapped : null;
    });

    return verifyAndMapHubCandidates(nested.flat(), "VegaMovies");
  }
  return [];
}

module.exports = {
  id: "cinemaos-vegamovies",
  name: "CinemaOS · VegaMovies",
  provider: "VegaMovies",
  budgetMs: 26_000,
  priorityTier: false,
  getStreams,
};
