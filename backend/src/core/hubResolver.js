/**
 * Shared HubCloud / HubDrive / VCloud / FastDL / Greenmotors / HShare link-chain resolver
 * and stream metadata helpers, ported from CinemaOS-TV-App (HubSupport.kt).
 * Plain HTTP + regex only (never bypasses captchas or anti-bot gates).
 */

const {
  SAFARI_UA,
  fetchEx,
  isVideo,
  isHostDead,
  markHostDead,
  hostOf,
  parallelUntil,
} = require("./http");

function stripTags(str) {
  return String(str || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function htmlUnescape(str) {
  return String(str || "")
    .replace(/&#(\d+);/g, (_, num) => {
      const n = parseInt(num, 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : _;
    })
    .replace(/&amp;|&#x26;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;/gi, "'");
}

function normTitle(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function qualityNumber(text) {
  const s = String(text || "");
  if (/2160p|\b4k\b|\buhd\b/i.test(s)) return 2160;
  const m = s.match(/(\d{3,4})p/i);
  return m ? parseInt(m[1], 10) || 0 : 0;
}

function qualityLabel(n) {
  if (n >= 2160) return "2160p";
  if (n > 0) return `${n}p`;
  return "HD";
}

function qualityRank(n) {
  if (n === 1080) return 0;
  if (n === 720) return 1;
  if (n >= 2160) return 2;
  if (n === 480) return 4;
  return 3;
}

function sizeOf(text) {
  const m = String(text || "").match(/(\d+(?:\.\d+)?)\s*(GB|MB)/i);
  return m ? `${m[1]} ${m[2].toUpperCase()}` : null;
}

function containerType(url) {
  return /\.mp4(\?|&|$)/i.test(String(url || "")) ? "mp4" : "mkv";
}

const KNOWN_LANGS = [
  "Arabic",
  "English",
  "Hindi",
  "Tamil",
  "Telugu",
  "Malayalam",
  "Kannada",
  "Bengali",
  "Punjabi",
  "Marathi",
  "Japanese",
  "Korean",
  "Chinese",
  "Spanish",
  "French",
  "German",
  "Italian",
  "Portuguese",
  "Russian",
  "Turkish",
  "Dual Audio",
  "Multi Audio",
];

function normaliseLanguage(rawText) {
  const s = String(rawText || "");
  if (!s.trim()) return null;
  const found = KNOWN_LANGS.filter((l) => new RegExp(`\\b${l.replace(/\s+/g, "\\s+")}\\b`, "i").test(s));
  if (found.length > 0) return [...new Set(found)].join(" · ");
  return null;
}

function titleMatches(candidate, title, year, isMovie) {
  if (!title || !title.trim()) return false;
  const c = ` ${normTitle(candidate)} `;
  const t = normTitle(title);
  const variants = [...new Set([t, t.replace(/^the\s+/, "")])].filter(Boolean);
  if (!variants.some((v) => c.includes(` ${v} `))) return false;
  if (isMovie && year && String(year).length === 4) {
    const ym = String(candidate).match(/\b(19|20)\d\d\b/);
    if (!ym) return true;
    const diff = Math.abs(parseInt(ym[0], 10) - parseInt(year, 10));
    if (diff > 1) return false;
  }
  return true;
}

// ---- SiteDomains (dynamic urls.json with 6h cache) ----
const URLS_JSON = "https://raw.githubusercontent.com/SaurabhKaperwan/Utils/refs/heads/main/urls.json";
let domainsAt = 0;
let domainsMap = {};

async function loadSiteDomains() {
  if (Date.now() - domainsAt < 6 * 3600_000 && Object.keys(domainsMap).length > 0) return;
  if (Date.now() - domainsAt < 60_000) return;
  domainsAt = Date.now();
  const r = await fetchEx(URLS_JSON, { timeoutMs: 4_000, maxBytes: 64 * 1024 });
  if (r && r.ok) {
    try {
      const obj = JSON.parse(r.text);
      const next = {};
      for (const [k, v] of Object.entries(obj)) {
        if (typeof v === "string" && v.startsWith("http")) {
          next[k] = v.replace(/\/+$/, "");
        }
      }
      domainsMap = next;
    } catch {}
  }
}

async function getDomainCandidates(key, ...fallbacks) {
  await loadSiteDomains();
  const raw = [domainsMap[key], ...fallbacks].filter(Boolean).map((u) => u.replace(/\/+$/, ""));
  return [...new Set(raw)].filter((u) => !isHostDead(u));
}

// ---- HubResolver ----
const hubCache = new Map();

function rot13(s) {
  return String(s).replace(/[a-zA-Z]/g, (c) => {
    const base = c <= "Z" ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
  });
}

function b64Decode(s) {
  try {
    return Buffer.from(String(s).trim(), "base64").toString("utf8");
  } catch {
    return null;
  }
}

async function fetchPage(url, referer = null, timeoutMs = 8_000) {
  const headers = {
    "User-Agent": SAFARI_UA,
    Accept: "text/html,application/xhtml+xml,*/*;q=0.8",
  };
  if (referer) headers.Referer = referer;
  const r = await fetchEx(url, { headers, timeoutMs, maxBytes: 2 * 1024 * 1024 });
  return r && r.ok ? r.text : null;
}

async function unwrapGreenmotors(url) {
  if (!/greenmotors\./i.test(url)) return url;
  const html = await fetchPage(url, null, 7_000);
  if (!html) return null;
  const m = html.match(/s\(\s*['"]o['"]\s*,\s*['"]([^'"]+)['"]/);
  if (!m) return null;
  const s1 = b64Decode(m[1]);
  if (!s1) return null;
  const s2 = b64Decode(s1);
  if (!s2) return null;
  const jsonStr = b64Decode(rot13(s2));
  if (!jsonStr) return null;
  try {
    const obj = JSON.parse(jsonStr);
    const target = (b64Decode(obj.o || "") || "").trim();
    return target.startsWith("http") ? target : null;
  } catch {
    return null;
  }
}

async function followRedirect(href) {
  const r = await fetchEx(href, {
    headers: { "User-Agent": SAFARI_UA, Range: "bytes=0-0" },
    timeoutMs: 8_000,
    maxBytes: 1,
  });
  if (!r) return null;
  const final = r.finalUrl || href;
  const lm = final.match(/[?&]link=(https?[^&]+)/);
  const picked = lm ? decodeURIComponent(lm[1]) : final;
  return r.ok && /googleusercontent|\.mkv|\.mp4|workers\.dev/i.test(picked) ? picked : null;
}

async function parseHubServers(html) {
  const sizeMatch =
    html.match(/id=["']size["'][^>]*>([^<]+)/i) ||
    html.match(/File Size[^<]*<[^>]*>([^<]+)/i);
  const size = sizeMatch ? sizeOf(sizeMatch[1]) || sizeMatch[1].trim() : null;
  const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
  const file = titleMatch ? titleMatch[1].trim() : null;

  const anchorRx =
    /<a\s[^>]*href=["']([^"']+)["'][^>]*class=["'][^"']*btn[^"']*["'][^>]*>([\s\S]*?)<\/a>|<a\s[^>]*class=["'][^"']*btn[^"']*["'][^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  const direct = [];
  const redirects = [];

  for (const m of html.matchAll(anchorRx)) {
    const href = htmlUnescape(m[1] || m[3] || "");
    const label = stripTags(m[2] || m[4] || "");
    if (!href.startsWith("http")) continue;
    const h = href.toLowerCase();

    if (h.includes("/tg/go") || h.includes("t.me/") || h.includes("/admin") || h.includes("google.com/search")) {
      continue;
    } else if (h.includes("r2.cloudflarestorage.com")) {
      direct.push({ url: href, server: "FSLv2", size, file, headers: {} });
    } else if (h.includes("pixeldrain")) {
      const idm = href.match(/\/(?:u|api\/file)\/([A-Za-z0-9]+)/);
      if (idm) {
        const origin = (href.match(/^https?:\/\/[^/]+/i) || [""])[0];
        direct.push({ url: `${origin}/api/file/${idm[1]}?download`, server: "PixelDrain", size, file, headers: {} });
      }
    } else if (h.includes("workers.dev") && /\.(mkv|mp4|m4v|webm)(\?|$)/i.test(href)) {
      direct.push({ url: href, server: "Download File", size, file, headers: {} });
    } else if (/fsl/i.test(label) && /\.(mkv|mp4)(\?|$)/i.test(href)) {
      direct.push({ url: href, server: "FSL", size, file, headers: {} });
    } else if (/10gbps|pixel/i.test(label) || h.includes("pixel.hubcloud") || /\/\/gpdl\d*\./i.test(h)) {
      redirects.push({ href, label: "10Gbps" });
    }
  }

  const resolved = [];
  for (const r of redirects.slice(0, 2)) {
    const target = await followRedirect(r.href);
    if (target) resolved.push({ url: target, server: r.label, size, file, headers: {} });
  }

  const seen = new Set();
  return [...direct, ...resolved].filter((x) => !seen.has(x.url) && seen.add(x.url));
}

async function resolveHubCloud(url) {
  const html = await fetchPage(url);
  if (!html) return [];
  const gm =
    html.match(/var\s+url\s*=\s*['"]([^'"]+)['"]/) ||
    html.match(/href=["'](https?:\/\/[^"']*hubcloud\.php[^"']*)["']/i);
  if (!gm) return [];
  const gate = htmlUnescape(gm[1]);
  const origin = `https://${hostOf(url)}/`;
  const sp = await fetchPage(gate, origin);
  return sp ? parseHubServers(sp) : [];
}

async function resolveVCloud(url) {
  const html = await fetchPage(url);
  if (!html) return [];
  const em = html.match(/atob\(\s*atob\(\s*['"]([^'"]+)['"]/);
  const next = em ? b64Decode(b64Decode(em[1]) || "") : null;
  if (next && next.startsWith("http")) {
    const sp = await fetchPage(next, url);
    return sp ? parseHubServers(sp) : [];
  }
  return parseHubServers(html);
}

async function resolveFastDl(url) {
  const html = await fetchPage(url);
  if (!html) return null;
  const rm = html.match(/reurl\s*=\s*["']([^"']+)["']/);
  if (!rm) return null;
  const lm = rm[1].match(/[?&]link=(https?.+)$/);
  let link = rm[1];
  if (lm) {
    try {
      link = decodeURIComponent(lm[1]);
    } catch {
      link = lm[1];
    }
  }
  return { url: link, server: "G-Direct", size: null, file: null, headers: {} };
}

async function resolveHShare(url) {
  const r = await fetchEx(url, { headers: { "User-Agent": SAFARI_UA }, timeoutMs: 7_000, maxBytes: 512 * 1024 });
  if (!r || !r.ok) return null;
  const html = r.text;
  const sm = html.match(/Size:\s*(?:<\/strong>)?\s*([\d.]+\s*[GM]B)/i);
  const size = sm ? sm[1] : null;
  const gm = html.match(/href=["'](https?:\/\/gdirect\.[^"']+)["']/i);
  if (!gm) return null;
  const gd = htmlUnescape(gm[1]);
  const gHtml = await fetchPage(gd, r.finalUrl || "https://hshare.lol/", 7_000);
  if (!gHtml) return null;
  const vm = gHtml.match(/https:\/\/video-downloads\.googleusercontent\.com\/[^"'\s<>]+/);
  if (!vm) return null;
  return { url: htmlUnescape(vm[0]), server: "GDirect", size, file: null, headers: {} };
}

async function resolveHubLink(rawUrl, depth = 0) {
  if (depth > 3) return [];
  const url = await unwrapGreenmotors(rawUrl);
  if (!url) return [];
  const cached = hubCache.get(url);
  if (cached && Date.now() - cached.at < 300_000) return cached.links;

  const host = hostOf(url);
  let out = [];
  if (host.includes("hubcloud")) {
    out = await resolveHubCloud(url);
  } else if (host.includes("vcloud")) {
    out = await resolveVCloud(url);
  } else if (host.includes("fastdl")) {
    const fd = await resolveFastDl(url);
    if (fd) out = [fd];
  } else if (host.includes("hubdrive") || host.includes("hblinks")) {
    const html = await fetchPage(url);
    if (html) {
      const nm = html.match(/href=["'](https?:\/\/[^"']*(?:hubcloud|vcloud)[^"']*)["']/i);
      if (nm) out = await resolveHubLink(htmlUnescape(nm[1]), depth + 1);
    }
  }

  if (out.length > 0) hubCache.set(url, { at: Date.now(), links: out });
  return out;
}

async function verifyAndMapHubCandidates(cands, provider, timeoutMs = 9_000) {
  const seen = new Set();
  const unique = cands.filter((c) => c?.link?.url && !seen.has(c.link.url) && seen.add(c.link.url)).slice(0, 24);
  const ok = await parallelUntil(
    unique,
    timeoutMs,
    () => false,
    async (c) => ((await isVideo(c.link.url, c.link.headers || {}, Math.max(3_000, timeoutMs - 1_500))) ? c : null)
  );

  ok.sort((a, b) => qualityRank(a.quality) - qualityRank(b.quality) || String(a.link.server).localeCompare(String(b.link.server)));

  return ok.map((c) => {
    const clean = String(c.title || "")
      .replace(/\.(mkv|mp4|avi|webm|m4v)$/i, "")
      .replace(/[._]/g, " ")
      .trim();
    const q = qualityLabel(c.quality);
    return {
      name: `${provider} · ${c.link.server} · ${q}`,
      title: clean || provider,
      language: normaliseLanguage(`${c.langText || ""} ${c.title || ""}`),
      url: c.link.url,
      quality: q,
      size: c.link.size || c.size || null,
      provider,
      type: containerType(c.link.url),
      headers: c.link.headers || {},
      subtitles: [],
    };
  });
}

module.exports = {
  stripTags,
  htmlUnescape,
  normTitle,
  qualityNumber,
  qualityLabel,
  qualityRank,
  sizeOf,
  containerType,
  normaliseLanguage,
  titleMatches,
  getDomainCandidates,
  markHostDead,
  resolveHubLink,
  resolveFastDl,
  resolveHShare,
  verifyAndMapHubCandidates,
};
