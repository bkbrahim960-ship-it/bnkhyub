/**
 * Movies4u WordPress REST + HubCloud MKV links scraper.
 * Ported from CinemaOS-TV-App (Movies4uScraper.kt).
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

const MAX_RELEASES = 4;

async function searchPost(base, brief, req, headers) {
  const url = `${base}/wp-json/wp/v2/search?search=${encodeURIComponent(brief.title)}&per_page=15&_fields=title,url`;
  const r = await fetchEx(url, { headers, timeoutMs: 6_000, maxBytes: 1024 * 1024 });
  if (!r) {
    markHostDead(base);
    return null;
  }
  let arr;
  try {
    arr = JSON.parse(r.text);
  } catch {
    return null;
  }
  if (!Array.isArray(arr)) return null;

  for (const o of arr) {
    const title = htmlUnescape(o?.title || "");
    const link = o?.url;
    if (!title || !link) continue;
    const isSeries = /season|web series|episode/i.test(title);
    if (req.isMovie) {
      if (!isSeries && titleMatches(title, brief.title, brief.year, true)) return link;
    } else if (isSeries && titleMatches(title, brief.title, "", false)) {
      const sm = title.match(/season\s*0*(\d+)/i);
      const s = sm ? parseInt(sm[1], 10) : null;
      if (s === null || s === req.season) return link;
    }
  }
  return null;
}

function parseReleases(html, req) {
  const out = [];
  const rx = /<h4[^>]*>([\s\S]*?)<\/h4>\s*<div class="downloads-btns-div">\s*<a\s[^>]*href=["']([^"']*m4ulinks[^"']*)["'][^>]*>/gi;
  for (const m of html.matchAll(rx)) {
    const label = stripTags(m[1]);
    if (!req.isMovie) {
      const sm = label.match(/season\s*0*(\d+)/i);
      const s = sm ? parseInt(sm[1], 10) : null;
      if (s !== null && s !== req.season) continue;
    }
    out.push({ label, href: htmlUnescape(m[2]), quality: qualityNumber(label) });
  }
  const seen = new Set();
  return out.filter((r) => !seen.has(r.href) && seen.add(r.href));
}

async function linksFor(rel, req, headers) {
  const r = await fetchEx(rel.href, { headers, timeoutMs: 7_000, maxBytes: 1024 * 1024 });
  if (!r || !r.ok) return [];
  const html = r.text;
  const hubRx = /href=["'](https?:\/\/[^"']*hubcloud[^"']*\/(?:drive|video)\/[^"']+)["']/i;
  if (req.isMovie) {
    const m = html.match(hubRx);
    return m ? resolveHubLink(htmlUnescape(m[1])) : [];
  }
  const epRx = /Episodes?:?\s*0*(\d+)[^<]*<\/h5>([\s\S]{0,900}?)(?=Episodes?:?\s*0*\d+[^<]*<\/h5>|$)/gi;
  for (const m of html.matchAll(epRx)) {
    if (parseInt(m[1], 10) === req.episode) {
      const hm = m[2].match(hubRx);
      return hm ? resolveHubLink(htmlUnescape(hm[1])) : [];
    }
  }
  return [];
}

async function getStreams(req) {
  if (!/^\d+$/.test(String(req.tmdbId))) return [];
  const brief = await tmdbBrief(req.isMovie ? "movie" : "tv", req.tmdbId);
  if (!brief.title) return [];
  const bases = await getDomainCandidates("movies4u_site", "https://new9.movies4u.garden");
  const base = bases[0];
  if (!base) return [];

  const headers = { "User-Agent": SAFARI_UA, Accept: "text/html,application/json,*/*;q=0.8" };
  const post = await searchPost(base, brief, req, headers);
  if (!post) return [];
  const postRes = await fetchEx(post, { headers, timeoutMs: 8_000, maxBytes: 3 * 1024 * 1024 });
  if (!postRes || !postRes.ok) {
    markHostDead(base);
    return [];
  }

  const chosen = parseReleases(postRes.text, req)
    .sort((a, b) => qualityRank(a.quality) - qualityRank(b.quality))
    .slice(0, MAX_RELEASES);

  const nested = await parallelUntil(chosen, 16_000, () => false, async (rel) => {
    const links = await linksFor(rel, req, headers);
    const mapped = links.map((l) => ({
      link: l,
      title: l.file || rel.label,
      quality: rel.quality > 0 ? rel.quality : qualityNumber(l.file || ""),
      size: l.size || sizeOf(rel.label),
      langText: rel.label,
    }));
    return mapped.length > 0 ? mapped : null;
  });

  return verifyAndMapHubCandidates(nested.flat(), "Movies4u");
}

module.exports = {
  id: "cinemaos-movies4u",
  name: "CinemaOS · Movies4u",
  provider: "Movies4u",
  budgetMs: 26_000,
  priorityTier: false,
  getStreams,
};
