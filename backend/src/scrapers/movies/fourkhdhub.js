/**
 * 4KHDHub HubCloud MKV links (1080p to 4K).
 * Ported from CinemaOS-TV-App (FourKHdHubScraper.kt).
 */

const { SAFARI_UA, fetchEx, parallelUntil } = require("../../core/http");
const { tmdbBrief } = require("../../core/tmdb");
const {
  stripTags,
  htmlUnescape,
  normTitle,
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

function pickPost(html, brief, req, base) {
  const cardRx = /<a\s[^>]*href=["']([^"']+)["'][^>]*class=["'][^"']*movie-card[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi;
  for (const m of html.matchAll(cardRx)) {
    const href = m[1];
    const body = m[2];
    const isSeries = href.includes("-series-");
    if (isSeries === req.isMovie) continue;
    const tm = body.match(/movie-card-title[^>]*>([^<]+)/);
    const title = tm ? htmlUnescape(tm[1]).trim() : "";
    const ym = body.match(/movie-card-meta[^>]*>\s*(\d{4})/);
    const year = ym ? ym[1] : null;
    if (normTitle(title) !== normTitle(brief.title) && !titleMatches(title, brief.title, "", false)) continue;
    if (req.isMovie && year && brief.year.length === 4 && Math.abs(parseInt(year, 10) - parseInt(brief.year, 10)) > 1) continue;
    return href.startsWith("http") ? href : base + (href.startsWith("/") ? href : `/${href}`);
  }
  return null;
}

function hrefsIn(block) {
  return [...String(block || "").matchAll(/href=["']([^"']*(?:greenmotors|hubcloud|hubdrive)[^"']*)["']/gi)].map((m) =>
    htmlUnescape(m[1])
  );
}

function parseMovie(html) {
  const out = [];
  const parts = html.split('class="download-item').slice(1);
  for (const p of parts) {
    const head = stripTags(p.split("content-file")[0] || "");
    const fm = p.match(/file-title">([^<]+)/);
    const fileTitle = fm ? fm[1].trim() : "";
    const afterContent = p.includes("content-file") ? p.split("content-file").slice(1).join("content-file") : "";
    const hrefs = hrefsIn(afterContent);
    if (hrefs.length === 0) continue;
    const beforeGrid = p.split("grid grid-cols")[0] || "";
    const badges = [...beforeGrid.matchAll(/<span class="badge"[^>]*>([^<]+)<\/span>/gi)].map((m) => m[1]);
    const sizeBadge = badges.find((b) => /\d\s*(GB|MB)/i.test(b));
    out.push({
      title: fileTitle || head,
      quality: qualityNumber(`${fileTitle} ${head}`),
      size: sizeBadge ? sizeOf(sizeBadge) : null,
      langText: badges.join(" "),
      hrefs,
    });
  }
  return out;
}

function parseEpisodes(html, req) {
  const out = [];
  const tag = new RegExp(`S0*${req.season}E0*${req.episode}(?!\\d)`, "i");
  for (const p of html.split('class="episode-download-item').slice(1)) {
    const fm = p.match(/episode-file-title">\s*([^<]+)/);
    const fileTitle = fm ? fm[1].trim() : "";
    if (!tag.test(fileTitle)) continue;
    const hrefs = hrefsIn(p.split("episode-download-item")[0]);
    if (hrefs.length === 0) continue;
    const sm = p.match(/badge-size">([^<]+)/);
    out.push({
      title: fileTitle,
      quality: qualityNumber(fileTitle),
      size: sm ? sizeOf(sm[1]) : null,
      langText: fileTitle,
      hrefs,
    });
  }
  return out;
}

async function getStreams(req) {
  if (!/^\d+$/.test(String(req.tmdbId))) return [];
  const brief = await tmdbBrief(req.isMovie ? "movie" : "tv", req.tmdbId);
  if (!brief.title) return [];
  const bases = await getDomainCandidates("4khdhub", "https://4khdhub.one");
  const base = bases[0];
  if (!base) return [];

  const headers = { "User-Agent": SAFARI_UA, Accept: "text/html,*/*;q=0.8" };
  const q = encodeURIComponent(`${brief.title} ${brief.year}`.trim());
  const searchRes = await fetchEx(`${base}/?s=${q}`, { headers, timeoutMs: 7_000, maxBytes: 2 * 1024 * 1024 });
  if (!searchRes || !searchRes.ok) {
    markHostDead(base);
    return [];
  }

  const pageUrl = pickPost(searchRes.text, brief, req, base);
  if (!pageUrl) return [];
  const postRes = await fetchEx(pageUrl, { headers, timeoutMs: 8_000, maxBytes: 4 * 1024 * 1024 });
  if (!postRes || !postRes.ok) return [];

  const rels = req.isMovie ? parseMovie(postRes.text) : parseEpisodes(postRes.text, req);
  const chosen = rels.sort((a, b) => qualityRank(a.quality) - qualityRank(b.quality)).slice(0, MAX_RELEASES);

  const nested = await parallelUntil(chosen, 16_000, () => false, async (rel) => {
    const ordered = [...rel.hrefs].sort((a, b) => (/hubcloud/i.test(a) ? 0 : 1) - (/hubcloud/i.test(b) ? 0 : 1));
    let links = [];
    for (const h of ordered) {
      links = await resolveHubLink(h);
      if (links.length > 0) break;
    }
    const mapped = links.map((l) => ({
      link: l,
      title: l.file || rel.title,
      quality: rel.quality > 0 ? rel.quality : qualityNumber(l.file || ""),
      size: l.size || rel.size,
      langText: rel.langText,
    }));
    return mapped.length > 0 ? mapped : null;
  });

  return verifyAndMapHubCandidates(nested.flat(), "4KHDHub", 10_000);
}

module.exports = {
  id: "cinemaos-4khdhub",
  name: "CinemaOS · 4KHDHub",
  provider: "4KHDHub",
  budgetMs: 28_000,
  priorityTier: false,
  getStreams,
};
