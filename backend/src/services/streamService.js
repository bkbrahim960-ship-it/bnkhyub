/**
 * Unified CinemaOS-derived Stream Orchestrator Service.
 * Handles Movies, TV Series, and Anime (automatic ARM detection), priority tiering,
 * 10-minute in-memory caching, proxy URL decoration, and SSE incremental delivery.
 */

const { isAnimeTmdb } = require("../core/tmdb");
const { MOVIE_TV_SCRAPERS } = require("../scrapers/movies");
const { ANIME_SCRAPERS } = require("../scrapers/anime");

const streamCache = new Map(); // cacheKey -> { at, result }
const CACHE_TTL_MS = 10 * 60_000;

function encodeProxyHeaders(headers) {
  if (!headers || typeof headers !== "object") return "";
  const entries = Object.entries(headers).filter(([, v]) => typeof v === "string" && v.length > 0);
  if (entries.length === 0) return "";
  return Buffer.from(JSON.stringify(Object.fromEntries(entries)), "utf8").toString("base64url");
}

function buildProxyUrl(targetUrl, headers) {
  if (!targetUrl) return "";
  const h = encodeProxyHeaders(headers);
  return `/api/stream/proxy?url=${encodeURIComponent(targetUrl)}${h ? `&h=${encodeURIComponent(h)}` : ""}`;
}

function needsProxy(stream) {
  if (!stream) return false;
  if (stream.type === "hls") return true; // Rewrites m3u8 playlists & avoids CORS blocks in browsers
  const h = stream.headers || {};
  return Object.keys(h).length > 0;
}

function decorateStream(stream) {
  const proxyUrl = buildProxyUrl(stream.url, stream.headers);
  const subtitles = Array.isArray(stream.subtitles)
    ? stream.subtitles
        .filter((s) => s && s.url && /^https?:\/\//i.test(s.url))
        .map((s) => ({
          ...s,
          proxyUrl: buildProxyUrl(s.url, s.headers || stream.headers),
        }))
    : [];

  return {
    ...stream,
    playUrl: needsProxy(stream) ? proxyUrl : stream.url,
    proxyUrl,
    directUrl: stream.url,
    subtitles,
  };
}

function qualityScore(q) {
  const s = String(q || "").toLowerCase();
  if (s.includes("2160") || s.includes("4k")) return 2160;
  if (s.includes("1440")) return 1440;
  if (s.includes("1080")) return 1080;
  if (s.includes("720")) return 720;
  if (s.includes("480")) return 480;
  if (s.includes("360")) return 360;
  return 600; // Auto HLS typically adapts up to 1080p
}

function formatScore(type) {
  if (type === "hls") return 3;
  if (type === "mp4") return 2;
  if (type === "mkv") return 1;
  return 0;
}

function sortStreams(streams) {
  return [...streams].sort((a, b) => {
    const fd = formatScore(b.type) - formatScore(a.type);
    if (fd !== 0) return fd;
    return qualityScore(b.quality) - qualityScore(a.quality);
  });
}

async function runWithBudget(scraper, req) {
  const budget = scraper.budgetMs || 20_000;
  let timer;
  try {
    const res = await Promise.race([
      scraper.getStreams(req),
      new Promise((resolve) => {
        timer = setTimeout(() => resolve([]), budget);
      }),
    ]);
    return Array.isArray(res) ? res : [];
  } catch (err) {
    console.warn(`[${scraper.id}] error:`, err?.message || err);
    return [];
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function scrapeStreams({
  tmdbId,
  type = "movie",
  season = 1,
  episode = 1,
  provider = null,
  forceRefresh = false,
  onProvidersPlanned = null,
  onProviderResult = null,
}) {
  const cleanId = String(tmdbId || "").trim();
  const normalizedType = type === "movie" ? "movie" : type === "anime" ? "anime" : "tv";
  const req = {
    tmdbId: cleanId,
    mediaType: normalizedType,
    isMovie: normalizedType === "movie",
    season: Math.max(1, Number(season) || 1),
    episode: Math.max(1, Number(episode) || 1),
  };

  const cacheKey = `${normalizedType}:${cleanId}:${req.season}:${req.episode}:${provider || "all"}`;
  if (!forceRefresh) {
    const cached = streamCache.get(cacheKey);
    if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
      if (onProvidersPlanned) {
        onProvidersPlanned({
          isAnime: cached.result.isAnime,
          cached: true,
          providers: (cached.result.providers || []).map((p) => ({
            id: p.id,
            provider: p.provider,
          })),
        });
      }
      if (onProviderResult && cached.result.streams.length > 0) {
        onProviderResult({
          provider: "cache",
          id: "cache",
          count: cached.result.streams.length,
          completed: cached.result.providers?.length || 1,
          total: cached.result.providers?.length || 1,
          stagePercent: 100,
          streams: cached.result.streams,
        });
      }
      return { ...cached.result, cached: true };
    }
  }

  const isAnime = normalizedType === "anime" || (await isAnimeTmdb(cleanId));

  let scrapers = isAnime ? [...ANIME_SCRAPERS] : [...MOVIE_TV_SCRAPERS];
  if (provider) {
    const pLower = String(provider).toLowerCase();
    scrapers = [...MOVIE_TV_SCRAPERS, ...ANIME_SCRAPERS].filter(
      (s) => s.id.toLowerCase() === pLower || s.provider.toLowerCase() === pLower
    );
  }

  if (onProvidersPlanned) {
    onProvidersPlanned({
      isAnime,
      cached: false,
      providers: scrapers.map((s) => ({
        id: s.id,
        provider: s.provider,
        priorityTier: Boolean(s.priorityTier),
      })),
    });
  }

  const seenUrls = new Set();
  const allStreams = [];
  const providerStats = [];
  let completedCount = 0;
  const totalCount = Math.max(1, scrapers.length);

  const runList = async (list) => {
    await Promise.all(
      list.map(async (scraper) => {
        const t0 = Date.now();
        const raw = await runWithBudget(scraper, req);
        const decorated = [];
        for (const item of raw) {
          if (!item?.url || seenUrls.has(item.url)) continue;
          seenUrls.add(item.url);
          const d = decorateStream(item);
          decorated.push(d);
          allStreams.push(d);
        }
        completedCount++;
        const ms = Date.now() - t0;
        providerStats.push({
          id: scraper.id,
          provider: scraper.provider,
          count: decorated.length,
          ms,
        });
        if (onProviderResult) {
          onProviderResult({
            id: scraper.id,
            provider: scraper.provider,
            count: decorated.length,
            ms,
            completed: completedCount,
            total: totalCount,
            stagePercent: Math.min(98, Math.round((completedCount / totalCount) * 85) + 15),
            streams: decorated,
          });
        }
      })
    );
  };

  await runList(scrapers);

  // If ARM marked it as anime but anime plugins found nothing, fallback to Movy/MovieBox/Wing/NetMovie
  if (isAnime && allStreams.length === 0 && !provider && /^\d+$/.test(cleanId)) {
    const fallbackScrapers = MOVIE_TV_SCRAPERS.filter((s) => s.priorityTier || s.provider === "Wing");
    await runList(fallbackScrapers);
  }

  const sorted = sortStreams(allStreams);
  const result = {
    tmdbId: cleanId,
    type: normalizedType,
    season: req.season,
    episode: req.episode,
    isAnime,
    cached: false,
    count: sorted.length,
    providers: providerStats,
    streams: sorted,
  };

  if (sorted.length > 0) {
    streamCache.set(cacheKey, { at: Date.now(), result });
  }
  return result;
}

function listAllProviders() {
  return {
    movieTv: MOVIE_TV_SCRAPERS.map((s) => ({
      id: s.id,
      name: s.name,
      provider: s.provider,
      category: "movie_tv",
      priorityTier: Boolean(s.priorityTier),
    })),
    anime: ANIME_SCRAPERS.map((s) => ({
      id: s.id,
      name: s.name,
      provider: s.provider,
      category: "anime",
      priorityTier: Boolean(s.priorityTier),
    })),
  };
}

module.exports = {
  scrapeStreams,
  listAllProviders,
  buildProxyUrl,
};
