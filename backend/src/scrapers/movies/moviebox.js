/**
 * MovieBox (MP4 / DASH / HLS multi-language + captions) scraper.
 * Ported from CinemaOS-TV-App (MovieBoxScraper.kt).
 */

const crypto = require("crypto");
const { fetchEx, parallelUntil } = require("../../core/http");
const { tmdbBrief } = require("../../core/tmdb");
const { normaliseLanguage } = require("../../core/hubResolver");

const HOSTS = [
  "https://api3.aoneroom.com",
  "https://api6.aoneroom.com",
  "https://api5.aoneroom.com",
  "https://api4.aoneroom.com",
  "https://api7.aoneroom.com",
  "https://api4sg.aoneroom.com",
  "https://apig.inmoviebox.com",
  "https://api.inmoviebox.com",
  "https://api-in.inmoviebox.com",
];

const KEY_DEFAULT = "NzZpUmwwN3MweFNOOWpxbUVXQXQ3OUVCSlp1bElRSXNWNjRGWnIyTw==";
const KEY_ALT = "WHFuMm5uTzQxL0w5Mm8xaXVYaFNMSFRiWHZZNFo1Wlo2Mm04bVNMQQ==";
const APP_UA =
  "com.community.mbox.in/50020130 (Linux; U; Android 14; en_IN; SM-S918B; Build/UD1A.230803.041; Cronet/145.0.7582.0)";
const REFERER = "https://moviebox.ph/";
const H5_BASE = "https://movie-box.co";
const H5_UA =
  "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Mobile Safari/537.36";

function keyOf(b64) {
  const inner = Buffer.from(b64, "base64").toString("utf8");
  return Buffer.from(inner, "base64");
}

const SECRET_DEFAULT = keyOf(KEY_DEFAULT);
const SECRET_ALT = keyOf(KEY_ALT);

const deviceId = crypto.randomBytes(16).toString("hex");
const clientInfo = JSON.stringify({
  package_name: "com.community.mbox.in",
  version_name: "4.0.03.0920.03",
  version_code: 50020130,
  os: "android",
  os_version: "14",
  device_id: deviceId,
  install_store: "official",
  gaid: "1b2212c1-dadf-43c3-a0c8-bd6ce48ae22d",
  brand: "samsung",
  model: "SM-S918B",
  system_language: "en",
  net: "NETWORK_WIFI",
  region: "IN",
  timezone: "Asia/Calcutta",
  sp_code: "",
});

let cachedToken = null;
let lastGoodHost = null;
const resultCache = new Map();

function md5Hex(data) {
  return crypto.createHash("md5").update(data).digest("hex");
}

function b64UrlDecode(s) {
  let b = String(s || "").replace(/-/g, "+").replace(/_/g, "/");
  while (b.length % 4 !== 0) b += "=";
  return Buffer.from(b, "base64").toString("utf8");
}

function jwtExpiry(token) {
  try {
    const payload = JSON.parse(b64UrlDecode(token.split(".")[1]));
    return (Number(payload.exp) || 0) * 1000;
  } catch {
    return 0;
  }
}

function tokenValid(t) {
  return Boolean(t) && jwtExpiry(t) > Date.now() + 60_000;
}

function decParam(s) {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

function canonicalString(method, contentType, url, body, ts) {
  const m = url.match(/^https?:\/\/[^/?#]+([^?#]*)(?:\?([^#]*))?/i);
  const path = (m && m[1]) || "/";
  const rawQs = (m && m[2]) || "";
  const pairs = rawQs
    .split("&")
    .filter(Boolean)
    .map((p) => {
      const i = p.indexOf("=");
      return i < 0 ? [decParam(p), ""] : [decParam(p.slice(0, i)), decParam(p.slice(i + 1))];
    });
  const keys = [...new Set(pairs.map((p) => p[0]))].sort();
  const query = keys
    .map((k) =>
      pairs
        .filter((p) => p[0] === k)
        .map((p) => `${k}=${p[1]}`)
        .join("&")
    )
    .join("&");
  const canonicalUrl = query ? `${path}?${query}` : path;
  let bodyHash = "";
  let bodyLen = "";
  if (body !== null && body !== undefined) {
    const buf = Buffer.from(body, "utf8");
    bodyLen = String(buf.length);
    bodyHash = md5Hex(buf);
  }
  return `${method.toUpperCase()}\napplication/json\n${contentType}\n${bodyLen}\n${ts}\n${bodyHash}\n${canonicalUrl}`;
}

function signature(method, contentType, url, body, ts, alt) {
  const mac = crypto.createHmac("md5", alt ? SECRET_ALT : SECRET_DEFAULT);
  mac.update(canonicalString(method, contentType, url, body, ts), "utf8");
  return `${ts}|2|${mac.digest("base64")}`;
}

function buildHeaders(url, { method = "GET", body = null, alt = false, details = false, playback = false, token = null } = {}) {
  const ts = Date.now();
  const contentType = method === "POST" ? "application/json; charset=utf-8" : "application/json";
  const h = {
    "User-Agent": APP_UA,
    Accept: "application/json",
    "Content-Type": contentType,
    "x-client-token": `${ts},${md5Hex(String(ts).split("").reverse().join(""))}`,
    "x-tr-signature": signature(method, contentType, url, body, ts, alt),
    "x-client-info": clientInfo,
    "x-client-status": "0",
  };
  if (details) h["x-play-mode"] = "2";
  if (playback) h["x-play-mode"] = "1";
  if (token) h.authorization = `Bearer ${token}`;
  return h;
}

function getHosts() {
  if (!lastGoodHost) return HOSTS;
  return [lastGoodHost, ...HOSTS.filter((h) => h !== lastGoodHost)];
}

async function getToken() {
  if (tokenValid(cachedToken)) return cachedToken;
  for (const host of getHosts()) {
    const url = `${host}/wefeed-mobile-bff/tab/ranking-list?tabId=0&categoryType=4516404531735022304&page=1&perPage=1`;
    for (let ai = 0; ai < 2; ai++) {
      const res = await fetchEx(url, {
        headers: buildHeaders(url, { alt: ai === 1 }),
        timeoutMs: 4_000,
        maxBytes: 1,
      });
      if (!res) continue;
      const xUser = res.header("x-user");
      const tm = xUser.match(/"token"\s*:\s*"([^"]+)"/);
      if (tm && tokenValid(tm[1])) {
        cachedToken = tm[1];
        lastGoodHost = host;
        return cachedToken;
      }
    }
  }
  return null;
}

async function callApi(path, { method = "GET", body = null, details = false, playback = false, accept = null } = {}) {
  const token = await getToken();
  let fallback = null;
  let rejects = 0;
  for (const host of getHosts()) {
    if (rejects >= 2) break;
    const url = host + path;
    for (let ai = 0; ai < 2; ai++) {
      const bodyStr = method === "POST" ? body ?? "" : null;
      const res = await fetchEx(url, {
        headers: buildHeaders(url, { method, body: bodyStr, alt: ai === 1, details, playback, token }),
        method,
        body: bodyStr,
        timeoutMs: 5_000,
      });
      if (!res) continue;
      const txt = res.text.trim();
      if (!txt.startsWith("{")) continue;
      let json;
      try {
        json = JSON.parse(txt);
      } catch {
        continue;
      }
      if (json.code !== 0) continue;
      const verdict = accept ? accept(json) : "ok";
      if (verdict === "reject") {
        rejects++;
        break;
      }
      if (verdict === "fallback") {
        if (!fallback) fallback = { json, host };
        rejects++;
        break;
      }
      lastGoodHost = host;
      return { json, host };
    }
  }
  return fallback;
}

function isBrokenUrl(u) {
  return u.includes("b164fbfb43477929") || u.includes("macdn.aoneroom.com/other/");
}

function realStreamUrl(rawUrl, signCookie) {
  const cookie = String(signCookie || "").trim().replace(/;$/, "");
  if (cookie) {
    if (cookie.includes("urlprefix=")) {
      try {
        const enc = cookie.split("urlprefix=")[1].split(";")[0].split(":sign=")[0];
        const decoded = b64UrlDecode(enc).trim();
        if (decoded.startsWith("http")) return (decoded.endsWith("/") ? decoded : `${decoded}/`) + "index.mpd";
      } catch {}
    }
    if (cookie.includes("CloudFront-Policy=")) {
      try {
        const b64 = cookie.split("CloudFront-Policy=")[1].split(";")[0].replace(/-/g, "+").replace(/_/g, "/").replace(/~/g, "=");
        let pad = b64;
        while (pad.length % 4 !== 0) pad += "=";
        const policy = JSON.parse(Buffer.from(pad, "base64").toString("utf8"));
        const resource = policy?.Statement?.[0]?.Resource;
        if (resource && resource.startsWith("http")) {
          const star = resource.lastIndexOf("*");
          const base = resource.slice(0, star < 0 ? resource.length - 1 : star);
          return (base.endsWith("/") ? base : `${base}/`) + "index.mpd";
        }
      } catch {}
    }
  }
  return rawUrl;
}

function formatOf(url, declared = "") {
  const d = String(declared || "").toUpperCase();
  if (d === "DASH") return "dash";
  if (d === "HLS") return "hls";
  if (/\.mpd(\?|$)|\/dash\//i.test(url)) return "dash";
  if (/\.m3u8(\?|$)/i.test(url)) return "hls";
  return "mp4";
}

function qualityNum(r) {
  return parseInt(String(r || "").replace(/\D/g, ""), 10) || 0;
}

function norm(s) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function stripTags(t) {
  return norm(String(t || "").replace(/\[[^\]]*\]/g, " ").replace(/\bS\d+(\s*-\s*S?\d+)?\b/gi, " "));
}

async function findSubject(title, year, type, season, episode) {
  const body = JSON.stringify({ page: 1, perPage: 20, keyword: title, restrictKid: 1 });
  const r = await callApi("/wefeed-mobile-bff/subject-api/search/v2", { method: "POST", body });
  const results = r?.json?.data?.results || [];
  const subjects = [];
  for (const item of results) {
    if (Array.isArray(item?.subjects)) subjects.push(...item.subjects);
  }

  if (type === "tv") {
    const base = norm(title);
    const byId = new Map();
    for (const s of subjects) {
      if (s.subjectType !== 2 || stripTags(s.title) !== base) continue;
      const sid = String(s.subjectId || "");
      const prev = byId.get(sid);
      if (!prev || (String(prev.title || "").includes("[") && !String(s.title || "").includes("["))) {
        byId.set(sid, s);
      }
    }
    const ordered = [...byId.values()].sort((a, b) => (String(a.title || "").includes("[") ? 1 : 0) - (String(b.title || "").includes("[") ? 1 : 0));
    const checks = await Promise.all(
      ordered.slice(0, 5).map(async (cand) => {
        const si = await callApi(`/wefeed-mobile-bff/subject-api/season-info?subjectId=${cand.subjectId}`, { details: true });
        const seasons = si?.json?.data?.seasons || [];
        return seasons.some((x) => Number(x.se) === season && Number(x.maxEp) >= episode);
      })
    );
    const hitIdx = checks.indexOf(true);
    if (hitIdx >= 0) return ordered[hitIdx];
  }

  const want = type === "movie" ? 1 : 2;
  let best = null;
  let bestScore = 0;
  for (const s of subjects) {
    if (s.subjectType !== want) continue;
    const t = norm(s.title);
    const y = String(s.year || s.releaseDate || "").slice(0, 4);
    let score = 0;
    if (t === norm(title)) score += 50;
    else if (t.includes(norm(title)) || norm(title).includes(t)) score += 15;
    if (year && y && year === y) score += 35;
    if (score > bestScore) {
      bestScore = score;
      best = s;
    }
  }
  return bestScore >= 40 ? best : null;
}

function h5Referer(detailPath, id) {
  return `${H5_BASE}/movies/${detailPath}?id=${id}&type=/movie/detail&detailSe=&detailEp=&lang=en`;
}

async function h5PlayOnce(subjectId, se, ep, detailPath) {
  const token = await getToken();
  const url = `${H5_BASE}/wefeed-h5api-bff/subject/play?subjectId=${subjectId}&se=${se}&ep=${ep}&detailPath=${encodeURIComponent(detailPath)}&streamSignType=1&supportCodecs%5Bhevc%5D=1&supportCodecs%5Bh264%5D=1`;
  const headers = {
    "User-Agent": H5_UA,
    Origin: H5_BASE,
    Referer: h5Referer(detailPath, subjectId),
    Accept: "application/json",
    "x-client-info": '{"timezone":"Asia/Calcutta"}',
    "x-request-lang": "en",
    "x-vip-restrict": "0",
    "x-no-high-risk-restrict": "0",
    "x-source": "",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetchEx(url, { headers, timeoutMs: 6_000 });
  if (!res) return { data: null, netFail: true };
  const txt = res.text.trim();
  if (!txt.startsWith("{")) return { data: null, netFail: false };
  try {
    return { data: JSON.parse(txt)?.data || null, netFail: false };
  } catch {
    return { data: null, netFail: false };
  }
}

async function h5Play(subjectId, se, ep, detailPath) {
  const first = await h5PlayOnce(subjectId, se, ep, detailPath);
  if (first.netFail) return null;
  if (first.data) return first.data;
  const second = await h5PlayOnce(subjectId, se, ep, detailPath);
  return second.netFail ? null : second.data;
}

function detectorStreams(detectors, type, season, episode, language) {
  const out = [];
  if (!Array.isArray(detectors)) return out;
  for (const det of detectors) {
    for (const v of det?.resolutionList || []) {
      const url = v?.resourceLink || "";
      if (!url || url.startsWith("magnet:") || isBrokenUrl(url)) continue;
      if (type === "tv" && v.se != null && v.ep != null && (Number(v.se) !== season || Number(v.ep) !== episode)) continue;
      const n = qualityNum(v.resolution);
      out.push({
        url,
        format: formatOf(url),
        quality: n > 0 ? `${n}p` : "Auto",
        qualityNum: n,
        language,
        headers: { "User-Agent": APP_UA },
        cdnThrottled: false,
        subjectId: null,
        streamId: "",
        sizeBytes: 0,
        durationSec: 0,
      });
    }
  }
  return out;
}

async function getSubtitles(subjectId, streamId) {
  const rs = await Promise.all([
    callApi(`/wefeed-mobile-bff/subject-api/get-stream-captions?subjectId=${subjectId}&streamId=${streamId}`),
    callApi(`/wefeed-mobile-bff/subject-api/get-ext-captions?subjectId=${subjectId}&resourceId=${streamId}&episode=0`),
  ]);
  const out = [];
  const seen = new Set();
  for (const r of rs) {
    for (const cap of r?.json?.data?.extCaptions || []) {
      if (!cap?.url || seen.has(cap.url)) continue;
      seen.add(cap.url);
      out.push({
        url: cap.url,
        label: cap.lanName || cap.language || cap.lan || "Subtitle",
      });
    }
  }
  return out;
}

function isTruncated(st, runtimeMin) {
  if (!runtimeMin || runtimeMin <= 0) return false;
  const expectedSec = runtimeMin * 60;
  if (st.durationSec > 0) return st.durationSec < expectedSec * 0.6;
  if (st.sizeBytes > 0 && st.qualityNum > 0 && st.format !== "dash") {
    const mbps = st.qualityNum >= 1080 ? 2.5 : st.qualityNum >= 720 ? 1.5 : st.qualityNum >= 480 ? 0.8 : 0.5;
    const expectedBytes = (expectedSec * mbps * 1_000_000) / 8;
    return st.sizeBytes < expectedBytes * 0.6;
  }
  return false;
}

async function scrapeSubject(s, type, se, ep, streams, pushCaps) {
  const language = s.lang || "Original";
  if (!s.path) {
    const dd = await callApi(`/wefeed-mobile-bff/subject-api/get?subjectId=${s.id}`, { details: true });
    const ddd = dd?.json?.data;
    s.path =
      ddd?.subject?.detailPath ||
      ddd?.detailPath ||
      (ddd?.detailUrl ? ddd.detailUrl.split("/").pop().split("?")[0] : "") ||
      "";
  }

  if (s.path) {
    const h5 = await h5Play(s.id, se, ep, s.path);
    let got = 0;
    for (const st of h5?.streams || []) {
      const url = st?.url || "";
      if (!url || url.startsWith("magnet:") || isBrokenUrl(url)) continue;
      for (const r of String(st.resolutions || "Auto").split(",")) {
        const n = qualityNum(r);
        streams.push({
          url,
          format: formatOf(url, st.format),
          quality: n > 0 ? `${n}p` : "Auto",
          qualityNum: n,
          language,
          headers: { Referer: `${H5_BASE}/`, "User-Agent": H5_UA },
          cdnThrottled: false,
          subjectId: s.id,
          streamId: String(st.id || ""),
          sizeBytes: parseInt(st.size, 10) || 0,
          durationSec: Number(st.duration) || 0,
        });
        got++;
      }
    }
    pushCaps(h5?.captions, h5?.extCaptions);
    if (got > 0) return;
  }

  const r = await callApi(`/wefeed-mobile-bff/subject-api/play-info?subjectId=${s.id}&se=${se}&ep=${ep}`, {
    playback: true,
    accept: (json) => {
      const list = json?.data?.streams;
      if (!Array.isArray(list) || list.length === 0) return "reject";
      const allBroken = list.every((x) => isBrokenUrl(realStreamUrl(x?.url || "", x?.signCookie)));
      if (allBroken) return "reject";
      return json?.data?.cdnThrottleLevel === 1 ? "fallback" : "ok";
    },
  });
  const data = r?.json?.data;
  for (const st of data?.streams || []) {
    const url = realStreamUrl(st?.url || "", st?.signCookie);
    if (!url || url.startsWith("magnet:") || isBrokenUrl(url)) continue;
    const cookie = String(st.signCookie || "").trim().replace(/;$/, "");
    const headers = { "User-Agent": APP_UA, Referer: REFERER };
    if (cookie) headers.Cookie = cookie;
    for (const q of String(st.resolutions || "Auto").split(",")) {
      const n = qualityNum(q);
      streams.push({
        url,
        format: formatOf(url, st.format),
        quality: n > 0 ? `${n}p` : "Auto",
        qualityNum: n,
        language,
        headers,
        cdnThrottled: data?.cdnThrottleLevel === 1,
        subjectId: s.id,
        streamId: String(st.id || ""),
        sizeBytes: parseInt(st.size, 10) || 0,
        durationSec: Number(st.duration) || 0,
      });
    }
  }
  pushCaps(data?.captions, data?.extCaptions);
}

async function getStreams(req) {
  const type = req.isMovie ? "movie" : "tv";
  const cacheKey = `${type}:${req.tmdbId}:${req.season}:${req.episode}`;
  const cached = resultCache.get(cacheKey);
  if (cached && Date.now() - cached.at < 600_000) return cached.out;

  const [, brief] = await Promise.all([getToken(), tmdbBrief(type, req.tmdbId)]);
  if (!brief.title) return [];

  const subject = await findSubject(brief.title, brief.year, type, req.season, req.episode);
  if (!subject) return [];
  const subjectId = String(subject.subjectId || "");

  const detail = await callApi(`/wefeed-mobile-bff/subject-api/get?subjectId=${subjectId}`, { details: true });
  const d = detail?.json?.data;
  let originalLang = "Original";
  const subjects = [];
  for (const dub of d?.dubs || []) {
    if (String(dub.subjectId) === subjectId) {
      originalLang = dub.lanName || "Original";
    } else {
      subjects.push({ id: String(dub.subjectId), lang: dub.lanName || "", path: dub.detailPath || "" });
    }
  }
  const detailPath =
    d?.subject?.detailPath ||
    d?.detailPath ||
    (d?.detailUrl ? d.detailUrl.split("/").pop().split("?")[0] : "") ||
    "";
  subjects.unshift({ id: subjectId, lang: originalLang, path: detailPath });

  const se = type === "tv" ? req.season : 0;
  const ep = type === "tv" ? req.episode : 0;
  const streams = [...detectorStreams(d?.resourceDetectors, type, req.season, req.episode, originalLang)];
  const captions = [];
  const pushCaps = (a, b) => {
    for (const list of [a, b]) {
      if (!Array.isArray(list)) continue;
      for (const cap of list) {
        const u = cap?.url || cap?.file;
        if (u) captions.push({ url: u, label: cap.lanName || cap.language || cap.name || "Unknown" });
      }
    }
  };

  const needed = Math.min(subjects.length, Math.max(2, Math.floor((subjects.length + 1) / 2)));
  await parallelUntil(
    subjects.map((_, i) => i),
    16_000,
    (got) => got.length >= needed && (got.includes(0) || streams.length > 0),
    async (idx) => {
      await scrapeSubject(subjects[idx], type, se, ep, streams, pushCaps).catch(() => {});
      return idx;
    }
  );

  const origUrls = new Set(
    streams.filter((s) => !s.subjectId || s.subjectId === subjectId).map((s) => s.url.split("?")[0])
  );
  const filtered = streams
    .filter((s) => s.format !== "dash") // Web HTML5/hls.js prefers direct MP4 / HLS over raw DASH MPD
    .filter((s) => !isTruncated(s, brief.runtimeMin))
    .filter((s) => !(s.subjectId && s.subjectId !== subjectId && origUrls.has(s.url.split("?")[0])))
    .sort((a, b) => Number(a.cdnThrottled) - Number(b.cdnThrottled) || b.qualityNum - a.qualityNum);

  const capByUrl = new Map();
  const seenRef = new Set();
  const refs = filtered
    .filter((s) => s.subjectId && s.streamId && seenRef.add(`${s.subjectId}|${s.streamId}`))
    .slice(0, 4);

  await Promise.race([
    Promise.all(
      refs.map(async (st) => {
        const caps = await getSubtitles(st.subjectId, st.streamId).catch(() => []);
        for (const x of filtered) {
          if (x.subjectId === st.subjectId && x.streamId === st.streamId) {
            capByUrl.set(`${x.url}|${x.streamId}`, caps);
          }
        }
      })
    ),
    new Promise((r) => setTimeout(r, 4_000)),
  ]);

  const sharedSubs = captions.map((c, idx) => ({
    id: `mb-shared-${idx}`,
    url: c.url,
    lang: String(c.label).toLowerCase().slice(0, 2) || "en",
    label: c.label,
  }));

  const seenKeys = new Set();
  const out = [];
  for (const st of filtered) {
    const k = `${st.url}|${st.quality}|${st.language}`;
    if (seenKeys.has(k)) continue;
    seenKeys.add(k);
    const own = (capByUrl.get(`${st.url}|${st.streamId}`) || []).map((c, idx) => ({
      id: `mb-own-${idx}`,
      url: c.url,
      lang: String(c.label).toLowerCase().slice(0, 2) || "en",
      label: c.label,
    }));
    out.push({
      name: `${st.quality} · ${st.format.toUpperCase()}`,
      title: `MovieBox · ${st.quality} · ${st.language}`,
      url: st.url,
      quality: st.quality,
      language: normaliseLanguage(st.language) || st.language,
      provider: "MovieBox",
      type: st.format,
      headers: st.headers,
      subtitles: own.length > 0 ? own : sharedSubs,
    });
  }

  if (out.length > 0) resultCache.set(cacheKey, { at: Date.now(), out });
  return out;
}

module.exports = {
  id: "cinemaos-moviebox",
  name: "CinemaOS · MovieBox",
  provider: "MovieBox",
  budgetMs: 26_000,
  priorityTier: true,
  getStreams,
};
