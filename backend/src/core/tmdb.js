/**
 * TMDB & ARM (haglund.dev) metadata resolver with 10-minute in-memory caching.
 * Extracted from CinemaHttp.kt and adapted to use local TMDB API key first with CinemaOS proxy fallback.
 */

const { fetchEx, fetchJson, SAFARI_UA } = require("./http");

const tmdbCache = new Map(); // key -> { at, data }
const animeCache = new Map(); // tmdbId -> boolean

function getTmdbKey() {
  return process.env.TMDB_API_KEY || process.env.VITE_TMDB_API_KEY || "";
}

async function tmdbDetails(type, id) {
  const mediaType = type === "movie" ? "movie" : "tv";
  const key = `${mediaType}:${id}`;
  const cached = tmdbCache.get(key);
  if (cached && Date.now() - cached.at < 600_000 && cached.data) {
    return cached.data;
  }

  let data = null;
  const apiKey = getTmdbKey();
  if (apiKey && /^\d+$/.test(String(id))) {
    data = await fetchJson(
      `https://api.themoviedb.org/3/${mediaType}/${id}?api_key=${encodeURIComponent(apiKey)}&language=en-US&append_to_response=external_ids`,
      { timeoutMs: 6_000 }
    );
  }

  if (!data) {
    const requestId = mediaType === "movie" ? "movieData" : "tvData";
    const ref = `https://cinemaos.tech/${mediaType}/${id}`;
    for (let attempt = 0; attempt < 2; attempt++) {
      data = await fetchJson(
        `https://cinemaos.tech/api/tmdb?requestID=${requestId}&id=${encodeURIComponent(id)}&language=en-US`,
        {
          headers: {
            Accept: "*/*",
            "Accept-Language": "en-IN,en;q=0.9",
            "User-Agent": SAFARI_UA,
            Referer: ref,
            "Sec-Fetch-Site": "same-origin",
            "Sec-Fetch-Mode": "cors",
            "Sec-Fetch-Dest": "empty",
          },
          timeoutMs: 6_000,
        }
      );
      if (data) break;
    }
  }

  if (data) {
    tmdbCache.set(key, { at: Date.now(), data });
  }
  return data;
}

async function tmdbBrief(type, id) {
  const d = await tmdbDetails(type, id);
  if (!d) return { title: "", originalTitle: "", year: "", imdbId: "", runtimeMin: 0 };
  const title = d.title || d.name || "";
  const originalTitle = d.original_title || d.original_name || title;
  const date = d.release_date || d.first_air_date || "";
  const imdbId = d.external_ids?.imdb_id || d.imdb_id || "";
  const runtimeMin =
    Number(d.runtime) ||
    (Array.isArray(d.episode_run_time) && d.episode_run_time.length > 0 ? Number(d.episode_run_time[0]) || 0 : 0);

  return {
    title,
    originalTitle,
    year: String(date).slice(0, 4),
    imdbId: String(imdbId || ""),
    runtimeMin,
  };
}

async function isAnimeTmdb(id) {
  const key = String(id || "").trim();
  if (!/^\d+$/.test(key)) {
    return /^(kitsu|anilist|mal|myanimelist|anidb):/i.test(key);
  }
  if (animeCache.has(key)) return animeCache.get(key);

  const r = await fetchEx(`https://arm.haglund.dev/api/v2/themoviedb?id=${key}`, {
    timeoutMs: 4_000,
    maxBytes: 256 * 1024,
  });
  if (!r || !r.ok) return false;
  try {
    const arr = JSON.parse(r.text);
    const isAnime = Array.isArray(arr) && arr.length > 0;
    animeCache.set(key, isAnime);
    return isAnime;
  } catch {
    return false;
  }
}

module.exports = {
  tmdbDetails,
  tmdbBrief,
  isAnimeTmdb,
};
