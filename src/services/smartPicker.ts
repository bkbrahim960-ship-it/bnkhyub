/**
 * BNKhub — Smart User-Algorithm Picker
 * Analyzes user's watch history + favorites (works for both guests and signed-in users)
 * to automatically pick the best movie or series match.
 */
import { getRecentHistory } from "./watchHistory";
import { getUserFavorites } from "./favorites";
import {
  getMovieRecommendations,
  getSeriesRecommendations,
  getTrendingMovies,
  getPopularSeries,
  discoverMovies,
  discoverSeries,
  getMovieDetails,
  getSeriesDetails,
} from "./tmdb";

export interface SmartPickResult {
  id: number;
  mediaType: "movie" | "tv";
  title: string;
  overview: string;
  posterPath: string | null;
  backdropPath: string | null;
  year: string;
  rating: number;
  genres: string[];
  reasonAr: string;
  reasonFr: string;
  reasonEn: string;
}

export const pickSmartRecommendation = async (
  userId: string,
  tmdbLocale: string,
  kidsMode: boolean,
  excludeIds: Set<number> = new Set()
): Promise<SmartPickResult | null> => {
  const [history, favorites] = await Promise.all([
    getRecentHistory(userId, 15).catch(() => []),
    getUserFavorites(userId, 20).catch(() => []),
  ]);

  const knownIds = new Set<number>([
    ...excludeIds,
    ...history.map((h) => h.tmdb_id),
    ...favorites.map((f) => f.tmdb_id),
  ]);

  // Kids mode: strictly animation & family
  if (kidsMode) {
    const [kMovies, kSeries] = await Promise.all([
      discoverMovies(tmdbLocale, { with_genres: "16,10751", sort_by: "popularity.desc" }).catch(() => ({ results: [] })),
      discoverSeries(tmdbLocale, { with_genres: "16", sort_by: "popularity.desc" }).catch(() => ({ results: [] })),
    ]);

    const pool = [
      ...kMovies.results.map((m: any) => ({ ...m, _type: "movie" as const })),
      ...kSeries.results.map((s: any) => ({ ...s, _type: "tv" as const })),
    ].filter((item) => !item.adult && item.poster_path && !knownIds.has(item.id));

    const chosen = pool[Math.floor(Math.random() * Math.min(pool.length, 10))];
    if (!chosen) return null;

    return {
      id: chosen.id,
      mediaType: chosen._type,
      title: chosen.title || chosen.name || "",
      overview: chosen.overview || "",
      posterPath: chosen.poster_path,
      backdropPath: chosen.backdrop_path,
      year: (chosen.release_date || chosen.first_air_date || "").slice(0, 4),
      rating: chosen.vote_average || 0,
      genres: [],
      reasonAr: "مختار لوضع الأطفال بناءً على الأعلى تقييماً",
      reasonFr: "Sélectionné pour le Mode Enfants",
      reasonEn: "Picked for Kids Mode",
    };
  }

  // Combine favorites + recent history as algorithm seeds
  const seedMap = new Map<number, { id: number; type: "movie" | "tv"; title: string; weight: number }>();
  favorites.forEach((f) => {
    seedMap.set(f.tmdb_id, { id: f.tmdb_id, type: f.media_type, title: f.title, weight: 2 });
  });
  history.forEach((h) => {
    if (!seedMap.has(h.tmdb_id)) {
      seedMap.set(h.tmdb_id, { id: h.tmdb_id, type: h.media_type, title: h.title, weight: 1 });
    }
  });

  const seeds = Array.from(seedMap.values()).slice(0, 5);

  interface ScoredCandidate {
    item: any;
    mediaType: "movie" | "tv";
    score: number;
    seedTitle: string;
  }

  const candidateMap = new Map<number, ScoredCandidate>();

  if (seeds.length > 0) {
    const recResponses = await Promise.all(
      seeds.map((seed) =>
        (seed.type === "tv"
          ? getSeriesRecommendations(seed.id, tmdbLocale)
          : getMovieRecommendations(seed.id, tmdbLocale)
        )
          .then((res) => ({ seed, results: res.results || [] }))
          .catch(() => ({ seed, results: [] }))
      )
    );

    for (const { seed, results } of recResponses) {
      results.forEach((item: any, idx: number) => {
        if (!item?.id || !item.poster_path || item.adult || knownIds.has(item.id)) return;
        const mType: "movie" | "tv" = item.first_air_date || item.name ? "tv" : "movie";
        const rankBonus = Math.max(0, 20 - idx) * 0.5;
        const ratingBonus = (item.vote_average || 0) * 2;
        const addedScore = seed.weight * 15 + rankBonus + ratingBonus;

        const existing = candidateMap.get(item.id);
        if (existing) {
          existing.score += addedScore + 25; // Multi-seed match boost!
        } else {
          candidateMap.set(item.id, {
            item,
            mediaType: mType,
            score: addedScore,
            seedTitle: seed.title,
          });
        }
      });
    }
  }

  let picked: ScoredCandidate | null = null;
  let isFallback = false;

  if (candidateMap.size > 0) {
    const sorted = Array.from(candidateMap.values()).sort((a, b) => b.score - a.score);
    const topSlice = sorted.slice(0, Math.min(8, sorted.length));
    picked = topSlice[Math.floor(Math.random() * topSlice.length)];
  } else {
    // Cold start (new user without history/favorites): pick from high-rated trending
    isFallback = true;
    const [trMovies, popSeries] = await Promise.all([
      getTrendingMovies(tmdbLocale, 1).catch(() => ({ results: [] })),
      getPopularSeries(tmdbLocale, 1).catch(() => ({ results: [] })),
    ]);
    const pool = [
      ...trMovies.results.map((m: any) => ({ item: m, mediaType: "movie" as const, score: m.vote_average || 0, seedTitle: "" })),
      ...popSeries.results.map((s: any) => ({ item: s, mediaType: "tv" as const, score: s.vote_average || 0, seedTitle: "" })),
    ].filter((c) => c.item.poster_path && !c.item.adult && !knownIds.has(c.item.id) && (c.item.vote_average || 0) >= 6.5);

    if (pool.length > 0) {
      const topPool = pool.sort((a, b) => b.score - a.score).slice(0, 12);
      picked = topPool[Math.floor(Math.random() * topPool.length)];
    }
  }

  if (!picked) return null;

  // Fetch full details for genres & rich overview
  let details: any = picked.item;
  try {
    details =
      picked.mediaType === "tv"
        ? await getSeriesDetails(picked.item.id, tmdbLocale)
        : await getMovieDetails(picked.item.id, tmdbLocale);
  } catch {
    // keep summary item if details fail
  }

  const genres = Array.isArray(details?.genres) ? details.genres.map((g: any) => g.name).slice(0, 3) : [];

  return {
    id: details.id,
    mediaType: picked.mediaType,
    title: details.title || details.name || "",
    overview: details.overview || "",
    posterPath: details.poster_path || picked.item.poster_path,
    backdropPath: details.backdrop_path || picked.item.backdrop_path,
    year: (details.release_date || details.first_air_date || "").slice(0, 4),
    rating: details.vote_average || 0,
    genres,
    reasonAr: isFallback
      ? "مختار لك من الأكثر رواجاً وتقييماً اليوم"
      : `مقترح لك بناءً على اهتمامك بـ «${picked.seedTitle}»`,
    reasonFr: isFallback
      ? "Sélectionné parmi les plus populaires aujourd'hui"
      : `Recommandé selon votre intérêt pour « ${picked.seedTitle} »`,
    reasonEn: isFallback
      ? "Picked from today's top-rated trending titles"
      : `Recommended based on « ${picked.seedTitle} »`,
  };
};
