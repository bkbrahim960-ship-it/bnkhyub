/**
 * Express routes for the BNKhub Private Streaming Engine (CinemaOS-extracted scrapers + HLS/MP4/Subtitle proxy).
 */

const express = require("express");
const { Readable } = require("stream");
const { isSafeRemoteUrl, resolveHlsUrl, SAFARI_UA } = require("../core/http");
const { scrapeStreams, listAllProviders, buildProxyUrl } = require("../services/streamService");

const router = express.Router();

const ALLOWED_PROXY_HEADERS = new Set([
  "referer",
  "origin",
  "user-agent",
  "cookie",
  "accept",
  "accept-language",
  "x-mb-token",
]);

function decodeProxyHeaders(hParam) {
  const out = {};
  if (!hParam || typeof hParam !== "string") return out;
  try {
    const parsed = JSON.parse(Buffer.from(hParam, "base64url").toString("utf8"));
    if (parsed && typeof parsed === "object") {
      for (const [k, v] of Object.entries(parsed)) {
        if (ALLOWED_PROXY_HEADERS.has(k.toLowerCase()) && typeof v === "string" && v.length < 2048) {
          out[k] = v;
        }
      }
    }
  } catch {}
  return out;
}

function rewriteM3u8(playlistText, baseUrl, encodedH) {
  const mkProxy = (absUrl) =>
    `/api/stream/proxy?url=${encodeURIComponent(absUrl)}${encodedH ? `&h=${encodeURIComponent(encodedH)}` : ""}`;

  return playlistText
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      if (trimmed.startsWith("#")) {
        return line.replace(/URI="([^"]+)"/gi, (_, rawUri) => {
          const abs = resolveHlsUrl(baseUrl, rawUri);
          return `URI="${mkProxy(abs)}"`;
        });
      }
      const abs = resolveHlsUrl(baseUrl, trimmed);
      return mkProxy(abs);
    })
    .join("\n");
}

function srtToVtt(srtText) {
  const body = String(srtText || "")
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n")
    .replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, "$1.$2");
  return `WEBVTT\n\n${body}`;
}

router.get("/health", (_req, res) => {
  const providers = listAllProviders();
  res.json({
    ok: true,
    service: "BNKhub CinemaOS Streaming Engine",
    counts: {
      movieTv: providers.movieTv.length,
      anime: providers.anime.length,
      total: providers.movieTv.length + providers.anime.length,
    },
    providers,
  });
});

router.get("/providers", (_req, res) => {
  res.json(listAllProviders());
});

async function handleSources(req, res) {
  const input = req.method === "POST" ? req.body || {} : req.query || {};
  const tmdbId = input.tmdbId || input.id;
  const type = input.type || "movie";
  const season = input.season || input.s || 1;
  const episode = input.episode || input.e || 1;
  const provider = input.provider || null;
  const forceRefresh = input.refresh === "1" || input.forceRefresh === true;

  if (!tmdbId) {
    return res.status(400).json({ error: "Missing tmdbId / id", streams: [], sources: [] });
  }

  try {
    const result = await scrapeStreams({
      tmdbId,
      type,
      season,
      episode,
      provider,
      forceRefresh,
    });
    res.json({
      success: true,
      ...result,
      sources: result.streams,
    });
  } catch (err) {
    console.error("Stream scrape error:", err);
    res.status(500).json({ success: false, error: "Failed to scrape streams", streams: [], sources: [] });
  }
}

router.get("/sources", handleSources);
router.post("/sources", handleSources);

router.get("/sse", async (req, res) => {
  const tmdbId = req.query.tmdbId || req.query.id;
  const type = req.query.type || "movie";
  const season = req.query.season || req.query.s || 1;
  const episode = req.query.episode || req.query.e || 1;
  const provider = req.query.provider || null;
  const forceRefresh = req.query.refresh === "1";

  if (!tmdbId) {
    return res.status(400).json({ error: "Missing tmdbId" });
  }

  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  if (typeof res.flushHeaders === "function") res.flushHeaders();

  let closed = false;
  req.on("close", () => {
    closed = true;
  });

  const sendEvent = (event, data) => {
    if (closed) return;
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  sendEvent("start", { tmdbId: String(tmdbId), type, season: Number(season), episode: Number(episode), stagePercent: 10 });

  try {
    const result = await scrapeStreams({
      tmdbId,
      type,
      season,
      episode,
      provider,
      forceRefresh,
      onProvidersPlanned: (plan) => {
        sendEvent("plan", { ...plan, stagePercent: 18 });
      },
      onProviderResult: (chunk) => {
        sendEvent("provider", chunk);
      },
    });
    sendEvent("done", {
      count: result.count,
      isAnime: result.isAnime,
      cached: result.cached,
      providers: result.providers,
      streams: result.streams,
      stagePercent: 100,
    });
  } catch (err) {
    sendEvent("error", { message: err?.message || "Scrape failed" });
  } finally {
    if (!closed) res.end();
  }
});

router.options("/proxy", (_req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Range, Content-Type");
  res.sendStatus(204);
});

router.get("/proxy", async (req, res) => {
  const targetUrl = String(req.query.url || "");
  const hParam = typeof req.query.h === "string" ? req.query.h : "";

  if (!targetUrl || !isSafeRemoteUrl(targetUrl)) {
    return res.status(400).json({ error: "Invalid or disallowed target URL" });
  }

  const customHeaders = decodeProxyHeaders(hParam);
  const upstreamHeaders = {
    "User-Agent": SAFARI_UA,
    ...customHeaders,
  };
  if (req.headers.range) {
    upstreamHeaders.Range = req.headers.range;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25_000);
  req.on("close", () => controller.abort());

  try {
    const upstream = await fetch(targetUrl, {
      method: "GET",
      headers: upstreamHeaders,
      redirect: "follow",
      signal: controller.signal,
    });
    clearTimeout(timeout);

    const finalUrl = upstream.url || targetUrl;
    if (!isSafeRemoteUrl(finalUrl)) {
      return res.status(403).json({ error: "Redirect target disallowed" });
    }

    const ct = (upstream.headers.get("content-type") || "").toLowerCase();
    const isHls =
      ct.includes("mpegurl") ||
      ct.includes("x-mpegurl") ||
      /\.m3u8(\?|$)/i.test(finalUrl) ||
      /\.m3u8(\?|$)/i.test(targetUrl);

    const isSrt = /\.srt(\?|$)/i.test(finalUrl) || ct.includes("subrip");

    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Expose-Headers", "Content-Length, Content-Range, Accept-Ranges, Content-Type");

    if (isHls && upstream.ok) {
      const text = await upstream.text();
      if (text.trimStart().startsWith("#EXTM3U")) {
        const rewritten = rewriteM3u8(text, finalUrl, hParam);
        res.status(200);
        res.setHeader("Content-Type", "application/vnd.apple.mpegurl; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        return res.send(rewritten);
      }
      res.status(upstream.status);
      res.setHeader("Content-Type", ct || "application/octet-stream");
      return res.send(text);
    }

    if (isSrt && upstream.ok) {
      const text = await upstream.text();
      res.status(200);
      res.setHeader("Content-Type", "text/vtt; charset=utf-8");
      return res.send(srtToVtt(text));
    }

    res.status(upstream.status);
    for (const h of ["content-type", "content-length", "content-range", "accept-ranges"]) {
      const val = upstream.headers.get(h);
      if (val) res.setHeader(h, val);
    }
    if (/\.vtt(\?|$)/i.test(finalUrl)) {
      res.setHeader("Content-Type", "text/vtt; charset=utf-8");
    }

    if (!upstream.body) {
      return res.end();
    }

    const nodeStream = Readable.fromWeb(upstream.body);
    nodeStream.on("error", () => {
      if (!res.headersSent) res.status(502).end();
      else res.end();
    });
    nodeStream.pipe(res);
  } catch (err) {
    clearTimeout(timeout);
    if (!res.headersSent) {
      res.status(502).json({ error: "Upstream proxy error", detail: err?.message || "Unknown" });
    }
  }
});

module.exports = {
  streamRouter: router,
  buildProxyUrl,
};
