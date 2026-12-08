/**
 * Hindmoviez (hindmovie.im -> mvlink -> hshare -> gdirect -> Google video) scraper.
 * Ported from CinemaOS-TV-App (HindmoviezScraper.kt).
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
  resolveHShare,
  verifyAndMapHubCandidates,
} = require("../../core/hubResolver");

const MAX_RELEASES = 3;

function pickPost(html, brief, req) {
  const rx = /entry-title-link"[^>]*href="([^"]+)"[^>]*>([^<]+)/g;
  for (const m of html.matchAll(rx)) {
    const title = htmlUnescape(m[2]);
    const isSeries = /season/i.test(title);
    if (req.isMovie) {
      if (!isSeries && titleMatches(title, brief.title, brief.year, true)) return m[1];
    } else if (isSeries && titleMatches(title, brief.title, "", false)) {
      const range = title.match(/season\s*(\d+)\s*[-–]\s*(\d+)/i);
      const single = title.match(/season\s*(\d+)/i);
      const ok = range
        ? req.season >= parseInt(range[1], 10) && req.season <= parseInt(range[2], 10)
        : !single || parseInt(single[1], 10) === req.season;
      if (ok) return m[1];
    }
  }
  return null;
}

function parseReleases(html, req) {
  const out = [];
  const body = html.includes("entry-content") ? html.split("entry-content").slice(1).join("entry-content") : html;
  const rx = /<h(\d)[^>]*>([\s\S]*?)<\/h\1>|<a\s[^>]*maxbutton[^>]*href=["']([^"']+)["']/gi;
  let heading = "";
  for (const m of body.matchAll(rx)) {
    if (m[2] && !m[3]) {
      heading = stripTags(m[2]);
      continue;
    }
    const href = m[3] || "";
    if (!href.includes("mvlink")) continue;
    if (!req.isMovie) {
      const sm = heading.match(/season\s*0*(\d+)/i);
      if (!sm || parseInt(sm[1], 10) !== req.season) continue;
    }
    out.push({ label: heading, href, quality: qualityNumber(heading) });
  }
  const seen = new Set();
  return out.filter((r) => !seen.has(r.href) && seen.add(r.href));
}

async function getHShareLink(rel, req, headers) {
  const r = await fetchEx(rel.href, { headers, timeoutMs: 7_000, maxBytes: 1024 * 1024 });
  if (!r || !r.ok) return null;
  const rx = /<a\s[^>]*href=["'](https?:\/\/hshare\.[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  const all = [...r.text.matchAll(rx)].map((m) => ({ url: htmlUnescape(m[1]), label: stripTags(m[2]) }));
  if (req.isMovie) return all[0]?.url ? all[0].url.replace(/ /g, "%20") : null;
  const epRx = new RegExp(`episode\\s*0*${req.episode}(?!\\d)`, "i");
  const hit = all.find((x) => epRx.test(x.label));
  return hit ? hit.url.replace(/ /g, "%20") : null;
}

async function getStreams(req) {
  if (!/^\d+$/.test(String(req.tmdbId))) return [];
  const brief = await tmdbBrief(req.isMovie ? "movie" : "tv", req.tmdbId);
  if (!brief.title) return [];
  const bases = await getDomainCandidates("hindmoviez_site", "https://v5.hindmovie.im");
  const base = bases[0];
  if (!base) return [];

  const headers = { "User-Agent": SAFARI_UA, Accept: "text/html,*/*;q=0.8" };
  const searchRes = await fetchEx(`${base}/?s=${encodeURIComponent(brief.title)}`, {
    headers,
    timeoutMs: 7_000,
    maxBytes: 2 * 1024 * 1024,
  });
  if (!searchRes || !searchRes.ok) {
    markHostDead(base);
    return [];
  }

  const post = pickPost(searchRes.text, brief, req);
  if (!post) return [];
  const postRes = await fetchEx(post, { headers, timeoutMs: 8_000, maxBytes: 3 * 1024 * 1024 });
  if (!postRes || !postRes.ok) return [];

  const chosen = parseReleases(postRes.text, req)
    .sort((a, b) => qualityRank(a.quality) - qualityRank(b.quality))
    .slice(0, MAX_RELEASES);

  const cands = await parallelUntil(chosen, 18_000, () => false, async (rel) => {
    const hs = await getHShareLink(rel, req, headers);
    if (!hs) return null;
    const idm = hs.match(/[?&]id=([^&]+)/);
    let file = rel.label;
    if (idm) {
      try {
        file = decodeURIComponent(idm[1]);
      } catch {
        file = idm[1];
      }
    }
    const link = await resolveHShare(hs);
    if (!link) return null;
    return {
      link,
      title: file,
      quality: rel.quality > 0 ? rel.quality : qualityNumber(file),
      size: link.size || sizeOf(rel.label),
      langText: `${rel.label} ${file}`,
    };
  });

  return verifyAndMapHubCandidates(cands, "Hindmoviez");
}

module.exports = {
  id: "cinemaos-hindmoviez",
  name: "CinemaOS · Hindmoviez",
  provider: "Hindmoviez",
  budgetMs: 26_000,
  priorityTier: false,
  getStreams,
};
