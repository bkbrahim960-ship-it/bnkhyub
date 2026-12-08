/**
 * HDHub Stremio addon direct MKV / MP4 / HLS scraper.
 * Ported from CinemaOS-TV-App (HdHubScraper.kt).
 */

const { fetchEx, isVideo, parallelUntil } = require("../../core/http");
const { tmdbBrief } = require("../../core/tmdb");
const { normTitle, normaliseLanguage } = require("../../core/hubResolver");

const BASE =
  "https://hdhub.thevolecitor.qzz.io/eyJ0b3Jib3giOiJ1bnNldCIsInF1YWxpdGllcyI6IjIxNjBwLDEwODBwLDcyMHAiLCJzb3J0IjoiZGVzYyJ9";
const MAX_CANDIDATES = 80;

let skipUntil = 0;
let consecutiveTimeouts = 0;

const OK_FIRST_TOKENS =
  /^(19\d\d|20\d\d|s\d+e\d+.*|\d+x\d+|\d{3,4}p|4k|uhd|bluray|blu|brrip|bdrip|webrip|web|webdl|hdrip|hdtv|dvdrip|hdcam|cam|remastered|proper|repack|extended|imax|unrated|uncut|hybrid|amzn|nf|hmax|dsnp|hevc|x264|x265|h264|h265|hindi|english|dual|multi|hq|10bit)$/;

function matchesRequest(file, title, year, req) {
  if (!title || !title.trim()) return true;
  const nf = ` ${normTitle(file)} `;
  const full = normTitle(title);
  const variants = new Set([full]);
  if (full.startsWith("the ")) variants.add(full.slice(4));
  const splitPart = title.split(/[:\-–]/)[0];
  if (splitPart) {
    const v = normTitle(splitPart);
    if (v.length >= 4) variants.add(v);
  }
  if (!req.isMovie) {
    const epRx = new RegExp(`\\bs0*${req.season}\\s?e0*${req.episode}\\b|\\b0*${req.season}x0*${req.episode}\\b`);
    if (!epRx.test(nf)) return false;
  }
  for (const v of variants) {
    let from = 0;
    while (true) {
      const at = nf.indexOf(` ${v} `, from);
      if (at < 0) break;
      const rest = nf.slice(at + v.length + 1).trim().split(/\s+/).filter(Boolean);
      const first = rest[0];
      if (!first) return true;
      if (OK_FIRST_TOKENS.test(first)) {
        if (req.isMovie && year && year.length === 4 && /^(19|20)\d\d$/.test(first)) {
          if (Math.abs(parseInt(first, 10) - parseInt(year, 10)) > 1) {
            from = at + 1;
            continue;
          }
        }
        return true;
      }
      from = at + 1;
    }
  }
  return false;
}

function qualityOf(text) {
  if (/2160p|\b4k\b|uhd/i.test(text)) return 2160;
  const m = String(text || "").match(/(\d{3,4})p/i);
  return m ? parseInt(m[1], 10) || 0 : 0;
}

function rankQuality(q) {
  if (q === 1080) return 0;
  if (q === 720) return 1;
  if (q >= 2160) return 2;
  return 3;
}

async function getStreams(req) {
  if (!/^\d+$/.test(String(req.tmdbId))) return [];
  const type = req.isMovie ? "movie" : "tv";
  const brief = await tmdbBrief(type, req.tmdbId);
  if (!brief.imdbId) return [];

  if (Date.now() < skipUntil) return [];
  const path = req.isMovie ? `movie/${brief.imdbId}` : `series/${brief.imdbId}%3A${req.season}%3A${req.episode}`;
  const res = await fetchEx(`${BASE}/stream/${path}.json`, {
    timeoutMs: 8_000,
    maxBytes: 2 * 1024 * 1024,
  });

  if (!res) {
    consecutiveTimeouts++;
    if (consecutiveTimeouts >= 2) {
      skipUntil = Date.now() + 5 * 60_000;
      consecutiveTimeouts = 0;
    }
    return [];
  }
  consecutiveTimeouts = 0;
  if (!res.ok) return [];

  let streams;
  try {
    streams = JSON.parse(res.text)?.streams;
  } catch {
    return [];
  }
  if (!Array.isArray(streams)) return [];

  const all = [];
  for (const st of streams) {
    const url = st?.url;
    if (!url || st.externalUrl) continue;
    const desc = st.description || st.title || "";
    const lines = desc.split("\n");
    const n = qualityOf(`${st.name || ""} ${desc}`);
    const sm = desc.match(/💾\s*([\d.]+\s*[GMK]B)/);
    const size = sm ? sm[1] : "";
    const first = lines[0] || "";
    const hm = first.match(/^\[([^\]]+)\]/);
    const host = (hm ? hm[1] : lines[lines.length - 1].split("|")[0] || "HDHub").trim();
    const file = (first.replace(/^(\[[^\]]*\]\s*)+/, "") || st.name || "").trim();
    const bh = st.behaviorHints?.proxyHeaders?.request;
    const headers = bh && typeof bh === "object" ? { ...bh } : {};
    const langLine = lines[1]?.trim();
    const lang = langLine && langLine.length <= 24 && !langLine.includes("|") ? langLine : null;

    const cj = url.match(/\/resolve\/cj\/tmdb\/(\d+)\//i);
    if (cj) {
      if (cj[1] !== String(req.tmdbId)) continue;
      all.push({
        url,
        n,
        quality: n > 0 ? `${n}p` : "HD",
        label: brief.title || "CineJoy",
        size: "",
        host: "CineJoy",
        headers,
        language: null,
        isHls: true,
      });
      continue;
    }

    if (!file || !/\.(mkv|mp4|avi|webm|m4v|ts)\b|\d{3,4}p|[A-Za-z]{3,}/i.test(file)) continue;
    if (!matchesRequest(file, brief.title, brief.year, req)) continue;
    all.push({
      url,
      n,
      quality: n > 0 ? (n >= 2160 ? "4K" : `${n}p`) : "HD",
      label: file,
      size,
      host,
      headers,
      language: lang,
      isHls: false,
    });
  }

  const cands = all
    .filter((c) => !/download only/i.test(`${c.host} ${c.label}`))
    .sort((a, b) => rankQuality(a.n) - rankQuality(b.n))
    .slice(0, MAX_CANDIDATES);

  const ok = await parallelUntil(
    cands,
    12_000,
    () => false,
    async (c) => {
      if (c.isHls) {
        const r = await fetchEx(c.url, { headers: c.headers, timeoutMs: 7_000, maxBytes: 4096 });
        return r && r.ok && r.text.includes("#EXTM3U") ? c : null;
      }
      return (await isVideo(c.url, c.headers, 7_000)) ? c : null;
    }
  );

  ok.sort((a, b) => rankQuality(a.n) - rankQuality(b.n));
  return ok.map((x) => ({
    name: `HDHub · ${x.host} · ${x.quality}`,
    title: x.label.replace(/\.(mkv|mp4|avi|webm|m4v)$/i, "").replace(/[._]/g, " ").trim(),
    language: normaliseLanguage(`${x.language || ""} ${x.label}`),
    url: x.url,
    quality: x.quality,
    size: x.size || null,
    provider: "HDHub",
    type: x.isHls ? "hls" : /\.mp4(\?|&|$)/i.test(x.url) ? "mp4" : "mkv",
    headers: x.headers,
    subtitles: [],
  }));
}

module.exports = {
  id: "cinemaos-hdhub",
  name: "CinemaOS · HdHub",
  provider: "HDHub",
  budgetMs: 20_000,
  priorityTier: true,
  getStreams,
};
