/**
 * Shared HTTP, concurrency, SSRF protection, and stream/HLS probing utilities
 * extracted & adapted from CinemaOS-TV-App (CinemaHttp.kt, CinemaConcurrency.kt, HlsProbe.kt).
 */

const net = require("net");

const SAFARI_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15";
const CHROME_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const deadHosts = new Map(); // host -> expiresAtMs
const probeCache = new Map(); // url -> { at, ok }

function hostOf(url) {
  const m = String(url || "").match(/^https?:\/\/([^/:?#]+)/i);
  return m ? m[1].toLowerCase() : "";
}

function isHostDead(url) {
  const host = hostOf(url);
  if (!host) return false;
  const exp = deadHosts.get(host);
  if (!exp) return false;
  if (Date.now() > exp) {
    deadHosts.delete(host);
    return false;
  }
  return true;
}

function markHostDead(url, ttlMs = 5 * 60_000) {
  const host = hostOf(url);
  if (host) deadHosts.set(host, Date.now() + ttlMs);
}

/**
 * Blocks SSRF targets (loopback, link-local, private RFC1918 / IPv6 ULA, non-http protocols).
 */
function isSafeRemoteUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
  const host = parsed.hostname.toLowerCase();
  if (!host) return false;
  if (
    host === "localhost" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return false;
  }
  const ipVer = net.isIP(host);
  if (ipVer === 4) {
    const parts = host.split(".").map(Number);
    if (parts[0] === 10) return false;
    if (parts[0] === 127) return false;
    if (parts[0] === 0) return false;
    if (parts[0] === 169 && parts[1] === 254) return false;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return false;
    if (parts[0] === 192 && parts[1] === 168) return false;
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return false;
  } else if (ipVer === 6) {
    if (host === "::1" || host.startsWith("fe80:") || host.startsWith("fc") || host.startsWith("fd")) {
      return false;
    }
  }
  return true;
}

/**
 * Fetch wrapper with timeout, maxBytes cap (for ranged probes), and UTF-8 text convenience.
 */
async function fetchEx(
  url,
  { headers = {}, method = "GET", body = undefined, timeoutMs = 10_000, maxBytes = 4 * 1024 * 1024, redirect = "follow" } = {}
) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method,
      headers,
      body: method === "POST" || method === "PUT" ? body : undefined,
      redirect,
      signal: controller.signal,
    });

    let buf;
    if (res.body && typeof res.body.getReader === "function") {
      const reader = res.body.getReader();
      const chunks = [];
      let total = 0;
      while (total < maxBytes) {
        const { done, value } = await reader.read();
        if (done || !value) break;
        const remain = maxBytes - total;
        if (value.byteLength > remain) {
          chunks.push(value.subarray(0, remain));
          total += remain;
          try {
            await reader.cancel();
          } catch {}
          break;
        }
        chunks.push(value);
        total += value.byteLength;
      }
      if (total >= maxBytes) {
        try {
          await reader.cancel();
        } catch {}
      }
      buf = Buffer.concat(chunks.map((c) => Buffer.from(c)));
    } else {
      const ab = await res.arrayBuffer();
      buf = Buffer.from(ab.slice(0, maxBytes));
    }

    return {
      code: res.status,
      ok: res.status >= 200 && res.status <= 299,
      headers: res.headers,
      header: (name) => res.headers.get(name) || "",
      body: buf,
      text: buf.toString("utf8"),
      finalUrl: res.url || url,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJson(url, options = {}) {
  const r = await fetchEx(url, options);
  if (!r || !r.ok) return null;
  try {
    return JSON.parse(r.text);
  } catch {
    return null;
  }
}

function looksLikeVideo(buf, contentType) {
  if (!buf || buf.length === 0) return false;
  const mkv = buf.length >= 4 && buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3;
  const mp4 = buf.length >= 8 && buf[4] === 0x66 && buf[5] === 0x74 && buf[6] === 0x79 && buf[7] === 0x70;
  return mkv || mp4 || String(contentType || "").toLowerCase().startsWith("video/");
}

async function isVideo(url, headers = {}, timeoutMs = 7_000) {
  const cached = probeCache.get(url);
  if (cached && Date.now() - cached.at < 600_000) return cached.ok;
  const h = { ...headers, Range: "bytes=0-63" };
  const head = await fetchEx(url, { headers: h, timeoutMs, maxBytes: 64 });
  if (!head || !head.ok) return false;
  const ct = head.header("content-type");
  if (/text\/html|application\/json/i.test(ct)) return false;
  const ok = looksLikeVideo(head.body, ct);
  if (ok) probeCache.set(url, { at: Date.now(), ok: true });
  return ok;
}

function resolveHlsUrl(base, ref) {
  const r = String(ref || "").trim();
  if (/^https?:/i.test(r)) return r;
  if (r.startsWith("/")) {
    const origin = (String(base).match(/^https?:\/\/[^/]+/i) || [""])[0];
    return origin + r;
  }
  return String(base).replace(/[?#].*$/, "").replace(/[^/]*$/, "") + r;
}

async function probeHls(url, headers = {}, timeoutMs = 5_000) {
  const master = await fetchEx(url, { headers, timeoutMs, maxBytes: 512 * 1024 });
  if (!master) return null;
  if (!master.ok || !master.text.includes("#EXTM3U")) return { maxHeight: 0, playable: false };

  let maxH = 0;
  let cur = url;
  let text = master.text;

  if (text.includes("#EXT-X-STREAM-INF")) {
    const lines = text.split("\n").map((l) => l.trim());
    let bestH = -1;
    let bestUri = null;
    for (let i = 0; i < lines.length; i++) {
      if (!lines[i].startsWith("#EXT-X-STREAM-INF")) continue;
      const m = lines[i].match(/RESOLUTION=(\d+)x(\d+)/i);
      const h = m ? parseInt(m[2], 10) || 0 : 0;
      const uri = lines.slice(i + 1).find((x) => x.length > 0 && !x.startsWith("#"));
      if (!uri) continue;
      if (h > maxH) maxH = h;
      if (h > bestH) {
        bestH = h;
        bestUri = uri;
      }
    }
    if (!bestUri) return { maxHeight: maxH, playable: false };
    cur = resolveHlsUrl(url, bestUri);
    const variant = await fetchEx(cur, { headers, timeoutMs, maxBytes: 512 * 1024 });
    if (!variant) return null;
    if (!variant.ok || !variant.text.includes("#EXTM3U")) return { maxHeight: maxH, playable: false };
    text = variant.text;
  }

  const seg = text
    .split("\n")
    .map((l) => l.trim())
    .find((l) => l.length > 0 && !l.startsWith("#"));
  if (!seg) return { maxHeight: maxH, playable: false };

  const segRes = await fetchEx(resolveHlsUrl(cur, seg), {
    headers: { ...headers, Range: "bytes=0-1023" },
    timeoutMs,
    maxBytes: 1,
  });
  if (!segRes) return null;
  return { maxHeight: maxH, playable: segRes.ok };
}

/**
 * Runs workerFn for every item concurrently with per-item timeout; resolves early if enoughFn(got) returns true.
 */
async function parallelUntil(items, timeoutMs, enoughFn, workerFn) {
  if (!items || items.length === 0) return [];
  const got = [];
  let settled = 0;
  let resolved = false;

  return new Promise((resolve) => {
    const finish = () => {
      if (resolved) return;
      resolved = true;
      resolve(got);
    };

    const overallTimer = setTimeout(finish, timeoutMs + 250);

    items.forEach((item) => {
      let itemDone = false;
      const timer = setTimeout(() => {
        if (itemDone) return;
        itemDone = true;
        settled++;
        if (settled >= items.length) {
          clearTimeout(overallTimer);
          finish();
        }
      }, timeoutMs);

      Promise.resolve()
        .then(() => workerFn(item))
        .then((res) => {
          if (itemDone || resolved) return;
          itemDone = true;
          clearTimeout(timer);
          if (res !== null && res !== undefined) {
            got.push(res);
            if (typeof enoughFn === "function" && enoughFn(got)) {
              clearTimeout(overallTimer);
              finish();
              return;
            }
          }
          settled++;
          if (settled >= items.length) {
            clearTimeout(overallTimer);
            finish();
          }
        })
        .catch(() => {
          if (itemDone || resolved) return;
          itemDone = true;
          clearTimeout(timer);
          settled++;
          if (settled >= items.length) {
            clearTimeout(overallTimer);
            finish();
          }
        });
    });
  });
}

module.exports = {
  SAFARI_UA,
  CHROME_UA,
  deadHosts,
  hostOf,
  isHostDead,
  markHostDead,
  isSafeRemoteUrl,
  fetchEx,
  fetchJson,
  isVideo,
  probeHls,
  resolveHlsUrl,
  parallelUntil,
};
