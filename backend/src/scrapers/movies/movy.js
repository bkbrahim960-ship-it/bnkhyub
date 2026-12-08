/**
 * Movy (movy.sx / api.wecollege.net) HLS & MP4 scraper with mvm1 stream cipher.
 * Ported from CinemaOS-TV-App (MovyScraper.kt).
 */

const { CHROME_UA, fetchEx, probeHls, parallelUntil } = require("../../core/http");
const { tmdbBrief } = require("../../core/tmdb");

const API = "https://api.wecollege.net";
const SHARDS = ["miami", "boise", "atlanta", "phoenix"];
const SITE_HEADERS = { Origin: "https://www.movy.sx", Referer: "https://www.movy.sx/" };
const SLOTS = 61;
const MS = 0x9e3779b9 | 0;
const ACC_XOR = 0xa5a5a5a5 | 0;

function rotl32(x, n) {
  const s = n & 31;
  return ((x << s) | (x >>> (32 - s))) | 0;
}

function mix32(v) {
  let l = v | 0;
  l = (l ^ (l >>> 16)) | 0;
  l = Math.imul(l, 0x85ebca6b | 0);
  l = (l ^ (l >>> 13)) | 0;
  l = Math.imul(l, 0xc2b2ae35 | 0);
  return (l ^ (l >>> 16)) | 0;
}

function fnvSeed(s) {
  let o = 0x811c9dc5 | 0;
  for (let i = 0; i < s.length; i++) {
    o = Math.imul((o ^ s.charCodeAt(i)) | 0, 16777619);
  }
  return mix32(o);
}

function decryptMvm1(enc, seed, tmdbId) {
  let b64 = String(enc || "").trim().replace(/-/g, "+").replace(/_/g, "/");
  while (b64.length % 4 !== 0) b64 += "=";
  const raw = Buffer.from(b64, "base64");

  const slots = new Int32Array(SLOTS);
  const present = new Uint8Array(SLOTS);
  let i = mix32(fnvSeed(seed) ^ mix32((tmdbId | 0) ^ MS));
  for (let r = 0; r < 8; r++) {
    const n = (i >>> 0) % SLOTS;
    i = rotl32((i + MS) | 0, 7 + (r & 7));
    slots[n] = (i ^ mix32(i)) | 0;
    present[n] = 1;
    i = mix32((i + n) | 0);
  }
  let acc = mix32(i ^ ACC_XOR);

  const nextKey = (offset) => {
    const r = (acc >>> 0) % SLOTS;
    const neg = present[r] ? -1 : 0;
    const x = (slots[r] ^ Math.imul(MS, (offset + 1) | 0)) | 0;
    let g = ((acc ^ x) | (acc & x & neg)) | 0;
    g = (rotl32((g + acc) | 0, r & 31) ^ rotl32(acc, (r * 7) & 31)) | 0;
    acc = mix32((g + MS) | 0);
    slots[r] = acc;
    present[r] = 1;
    return acc;
  };

  let idx = 0;
  let off = 0;
  while (idx < raw.length) {
    const d = nextKey(off);
    for (let k = 0; k < 4 && idx < raw.length; k++) {
      raw[idx] = raw[idx] ^ ((d >>> (8 * k)) & 0xff);
      idx++;
    }
    off++;
  }

  if (raw.length < 4 || raw.subarray(0, 4).toString("latin1") !== "mvm1") {
    throw new Error("movy: bad payload");
  }
  return raw.subarray(4).toString("utf8");
}

function qualityOf(url, q) {
  const m1 = String(q || "").match(/(\d{3,4})/);
  const m2 = String(url || "").match(/[-_/]s?(2160|1440|1080|720|480|360)p/);
  const n = m1 ? m1[1] : m2 ? m2[1] : null;
  return n ? `${n}p` : "Auto";
}

function rankQuality(q) {
  const m = String(q || "").match(/^\d+/);
  return m ? parseInt(m[0], 10) : 0;
}

async function getSeed(tmdbId) {
  const headers = { "User-Agent": CHROME_UA, ...SITE_HEADERS };
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await fetchEx(`${API}/seed?mediaId=${tmdbId}`, {
      headers,
      timeoutMs: 5_000,
      maxBytes: 64 * 1024,
    });
    if (!res) return null;
    if (res.code === 429 && attempt === 0) {
      await new Promise((r) => setTimeout(r, 1200));
      continue;
    }
    if (!res.ok) return null;
    try {
      return JSON.parse(res.text).seed || null;
    } catch {
      return null;
    }
  }
  return null;
}

async function getStreams(req) {
  const tmdbNum = parseInt(req.tmdbId, 10);
  if (!Number.isFinite(tmdbNum)) return [];
  const type = req.isMovie ? "movie" : "tv";

  const [seed, info] = await Promise.all([getSeed(tmdbNum), tmdbBrief(type, req.tmdbId)]);
  if (!seed) return [];

  const qs = new URLSearchParams({
    title: info.title || "",
    mediaType: type,
    year: info.year || "",
    tmdbId: String(tmdbNum),
    imdbId: info.imdbId || "",
    seasonId: String(req.season || 1),
    episodeId: String(req.episode || 1),
    enc: "2",
    seed,
  }).toString();

  const shardHeaders = {
    "User-Agent": CHROME_UA,
    Accept: "application/json, text/plain, */*",
    ...SITE_HEADERS,
  };

  const results = await parallelUntil(
    SHARDS,
    8_000,
    (got) => got.filter((x) => Array.isArray(x?.data?.sources) && x.data.sources.length > 0).length >= 2,
    async (shard) => {
      const res = await fetchEx(`${API}/${shard}/sources?${qs}`, {
        headers: shardHeaders,
        timeoutMs: 8_000,
      });
      if (!res || !res.ok) return null;
      try {
        const plain = decryptMvm1(res.text, seed, tmdbNum);
        return { shard, data: JSON.parse(plain) };
      } catch {
        return null;
      }
    }
  );

  const streams = [];
  const subtitles = [];
  const seen = new Set();

  for (const r of results) {
    const sources = Array.isArray(r.data?.sources) ? r.data.sources : [];
    for (const s of sources) {
      const url = s?.url || s?.file;
      if (!url || seen.has(url)) continue;
      seen.add(url);
      streams.push({
        url,
        quality: qualityOf(url, s.quality),
        type: /\.mp4(\?|$)/i.test(url) ? "mp4" : "hls",
        shard: r.shard,
      });
    }

    const subList = r.data?.subtitles || r.data?.captions || r.data?.tracks || r.data?.subs;
    if (Array.isArray(subList)) {
      for (const sub of subList) {
        const subUrl = typeof sub === "string" ? sub : sub?.url || sub?.file || sub?.src;
        if (!subUrl || seen.has(subUrl)) continue;
        const kind = sub?.kind;
        if (kind && !/caption|subtitle/i.test(kind)) continue;
        seen.add(subUrl);
        const lang = String(sub?.lang || sub?.language || sub?.srclang || sub?.label || "en").toLowerCase();
        subtitles.push({
          id: subUrl,
          url: subUrl,
          lang,
          label: sub?.name || sub?.label || lang.toUpperCase(),
        });
      }
    }
  }

  streams.sort((a, b) => rankQuality(b.quality) - rankQuality(a.quality));
  const playHeaders = { "User-Agent": CHROME_UA, ...SITE_HEADERS };

  const probed = await parallelUntil(
    streams,
    6_000,
    () => false,
    async (st) => {
      if (st.type !== "hls") return st;
      const hlsInfo = await probeHls(st.url, playHeaders, 5_000);
      if (!hlsInfo) return st;
      if (!hlsInfo.playable) return null;
      return hlsInfo.maxHeight > 0 ? { ...st, quality: `${hlsInfo.maxHeight}p` } : st;
    }
  );

  const nonHlsFallback = streams.filter((s) => s.type !== "hls");
  const finalList = (probed.length > 0 ? probed : nonHlsFallback)
    .filter((s, idx, arr) => arr.findIndex((x) => x.url === s.url) === idx)
    .sort((a, b) => rankQuality(b.quality) - rankQuality(a.quality));

  return finalList.map((st) => ({
    name: `${st.quality} · ${st.type.toUpperCase()}`,
    title: `Movy · ${st.quality} · ${st.shard}`,
    url: st.url,
    quality: st.quality,
    provider: "Movy",
    type: st.type,
    headers: playHeaders,
    subtitles,
  }));
}

module.exports = {
  id: "cinemaos-movy",
  name: "CinemaOS · Movy",
  provider: "Movy",
  budgetMs: 17_000,
  priorityTier: true,
  getStreams,
};
