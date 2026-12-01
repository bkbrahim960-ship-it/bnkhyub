/**
 * BNKhub — Precision Genre & Fanbase Smart Picker
 * 1. Profiles user's watch history + favorites to extract dominant genres & media preference.
 * 2. Queries TMDB Discover (high rating + high vote_count fanbase) for those exact genres
 *    combined with seed recommendations.
 * 3. Scores candidates by genre match, rating, and fanbase size.
 */
import { getRecentHistory } from "./watchHistory";
import { getUserFavorites } from "./favorites";
import {
  getMovieRecommendations,
  getSeriesRecommendations,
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
  voteCount: number;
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

  // Kids mode: strictly high-rated popular animation & family
  if (kidsMode) {
    const [kMovies, kSeries] = await Promise.all([
      discoverMovies(tmdbLocale, {
        with_genres: "16,10751",
        sort_by: "popularity.desc",
        "vote_average.gte": "7.0",
        "vote_count.gte": "400",
      }).catch(() => ({ results: [] })),
      discoverSeries(tmdbLocale, {
        with_genres: "16",
        sort_by: "popularity.desc",
        "vote_average.gte": "7.0",
        "vote_count.gte": "150",
      }).catch(() => ({ results: [] })),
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
      voteCount: chosen.vote_count || 0,
      genres: [],
      reasonAr: "مختار لوضع الأطفال • تقييم عالٍ وشعبية كبيرة",
      reasonFr: "Sélectionné pour le Mode Enfants · Très populaire",
      reasonEn: "Top-rated Kids Mode pick",
    };
  }

  // 1. Build weighted seeds from favorites (weight 2) + watch history (weight 1)
  const seedMap = new Map<
    number,
    { id: number; type: "movie" | "tv"; title: string; weight: number }
  >();
  favorites.forEach((f) => {
    seedMap.set(f.tmdb_id, { id: f.tmdb_id, type: f.media_type, title: f.title, weight: 2 });
  });
  history.forEach((h) => {
    if (!seedMap.has(h.tmdb_id)) {
      seedMap.set(h.tmdb_id, { id: h.tmdb_id, type: h.media_type, title: h.title, weight: 1 });
    }
  });

  const seeds = Array.from(seedMap.values()).slice(0, 5);

  // 2. Profile user's dominant genres from seed details
  const genreScoreMap = new Map<number, { id: number; name: string; score: number }>();
  let movieWeight = 0;
  let tvWeight = 0;

  if (seeds.length > 0) {
    const seedDetails = await Promise.all(
      seeds.map((s) =>
        (s.type === "tv"
          ? getSeriesDetails(s.id, tmdbLocale)
          : getMovieDetails(s.id, tmdbLocale)
        )
          .then((d) => ({ seed: s, details: d }))
          .catch(() => null)
      )
    );

    for (const entry of seedDetails) {
      if (!entry || !entry.details) continue;
      if (entry.seed.type === "movie") movieWeight += entry.seed.weight;
      else tvWeight += entry.seed.weight;

      const genres: { id: number; name: string }[] = (entry.details as any).genres || [];
      genres.forEach((g) => {
        const cur = genreScoreMap.get(g.id);
        if (cur) {
          cur.score += entry.seed.weight;
        } else {
          genreScoreMap.set(g.id, { id: g.id, name: g.name, score: entry.seed.weight });
        }
      });
    }
  }

  const topGenres = Array.from(genreScoreMap.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);
  const topGenreIds = new Set(topGenres.map((g) => g.id));
  const primaryGenre = topGenres[0];

  interface ScoredCandidate {
    item: any;
    mediaType: "movie" | "tv";
    score: number;
    matchedGenreName?: string;
    seedTitle?: string;
  }

  const candidateMap = new Map<number, ScoredCandidate>();

  const scoreAndAdd = (
    item: any,
    mediaType: "movie" | "tv",
    baseBonus: number,
    seedTitle?: string
  ) => {
    if (!item?.id || !item.poster_path || item.adult || knownIds.has(item.id)) return;
    const rating = Number(item.vote_average || 0);
    const votes = Number(item.vote_count || 0);

    // Require strong rating & real fanbase
    if (rating < 6.8 || votes < 200) return;

    const itemGenres: number[] = item.genre_ids || [];
    const genreMatches = itemGenres.filter((gid) => topGenreIds.has(gid)).length;
    const fanbaseScore = Math.log10(votes + 1) * 12;
    const ratingScore = rating * 5;
    const typePreferenceBonus =
      (mediaType === "movie" && movieWeight >= tvWeight) ||
      (mediaType === "tv" && tvWeight >= movieWeight)
        ? 8
        : 0;

    const totalScore =
      baseBonus + genreMatches * 35 + ratingScore + fanbaseScore + typePreferenceBonus;

    const existing = candidateMap.get(item.id);
    if (existing) {
      existing.score += totalScore * 0.6 + 20;
    } else {
      candidateMap.set(item.id, {
        item,
        mediaType,
        score: totalScore,
        matchedGenreName: genreMatches > 0 ? primaryGenre?.name : undefined,
        seedTitle,
      });
    }
  };

  if (seeds.length > 0) {
    const genreParam = topGenres.map((g) => g.id).join(",");
    const randomPage = String(Math.floor(Math.random() * 2) + 1);

    const [recResponses, discMovies, discSeries] = await Promise.all([
      Promise.all(
        seeds.slice(0, 4).map((seed) =>
          (seed.type === "tv"
            ? getSeriesRecommendations(seed.id, tmdbLocale)
            : getMovieRecommendations(seed.id, tmdbLocale)
          )
            .then((res) => ({ seed, results: res.results || [] }))
            .catch(() => ({ seed, results: [] }))
        )
      ),
      genreParam
        ? discoverMovies(tmdbLocale, {
            with_genres: genreParam,
            sort_by: "popularity.desc",
            "vote_average.gte": "7.0",
            "vote_count.gte": "600",
            page: randomPage,
          }).catch(() => ({ results: [] }))
        : Promise.resolve({ results: [] }),
      genreParam
        ? discoverSeries(tmdbLocale, {
            with_genres: genreParam,
            sort_by: "popularity.desc",
            "vote_average.gte": "7.2",
            "vote_count.gte": "250",
            page: randomPage,
          }).catch(() => ({ results: [] }))
        : Promise.resolve({ results: [] }),
    ]);

    for (const { seed, results } of recResponses) {
      results.forEach((item: any, idx: number) => {
        const mType: "movie" | "tv" = item.first_air_date || item.name ? "tv" : "movie";
        scoreAndAdd(item, mType, seed.weight * 12 + Math.max(0, 15 - idx), seed.title);
      });
    }

    (discMovies.results || []).forEach((m: any) => scoreAndAdd(m, "movie", 30));
    (discSeries.results || []).forEach((s: any) => scoreAndAdd(s, "tv", 30));
  }

  let picked: ScoredCandidate | null = null;
  let isColdStart = false;

  if (candidateMap.size > 0) {
    const sorted = Array.from(candidateMap.values()).sort((a, b) => b.score - a.score);
    const topSlice = sorted.slice(0, Math.min(6, sorted.length));
    picked = topSlice[Math.floor(Math.random() * topSlice.length)];
  } else {
    // Cold start: iconic, high-rated, massive-fanbase hits
    isColdStart = true;
    const [topMovies, topSeries] = await Promise.all([
      discoverMovies(tmdbLocale, {
        sort_by: "popularity.desc",
        "vote_average.gte": "7.5",
        "vote_count.gte": "1500",
      }).catch(() => ({ results: [] })),
      discoverSeries(tmdbLocale, {
        sort_by: "popularity.desc",
        "vote_average.gte": "7.6",
        "vote_count.gte": "500",
      }).catch(() => ({ results: [] })),
    ]);

    const pool: ScoredCandidate[] = [
      ...(topMovies.results || []).map((m: any) => ({
        item: m,
        mediaType: "movie" as const,
        score: (m.vote_average || 0) * 5 + Math.log10((m.vote_count || 1) + 1) * 10,
      })),
      ...(topSeries.results || []).map((s: any) => ({
        item: s,
        mediaType: "tv" as const,
        score: (s.vote_average || 0) * 5 + Math.log10((s.vote_count || 1) + 1) * 10,
      })),
    ].filter((c) => c.item.poster_path && !c.item.adult && !knownIds.has(c.item.id));

    if (pool.length > 0) {
      const topPool = pool.sort((a, b) => b.score - a.score).slice(0, 10);
      picked = topPool[Math.floor(Math.random() * topPool.length)];
    }
  }

  if (!picked) return null;

  // Fetch full details for accurate genres & overview
  let details: any = picked.item;
  try {
    details =
      picked.mediaType === "tv"
        ? await getSeriesDetails(picked.item.id, tmdbLocale)
        : await getMovieDetails(picked.item.id, tmdbLocale);
  } catch {
    // fallback to summary
  }

  const genres = Array.isArray(details?.genres)
    ? details.genres.map((g: any) => g.name).slice(0, 3)
    : [];

  const genreLabel = picked.matchedGenreName || primaryGenre?.name || genres[0];

  let reasonAr = "مختار من الأعمال الأعلى تقييماً وشعبية جماهيرية";
  let reasonFr = "Parmi les titres les mieux notés et les plus populaires";
  let reasonEn = "Top-rated pick with a massive fanbase";

  if (!isColdStart) {
    if (genreLabel) {
      reasonAr = `بناءً على ذوقك في «${genreLabel}» • تقييم عالٍ وشعبية كبيرة`;
      reasonFr = `Basé sur votre goût pour « ${genreLabel} » · Très apprécié`;
      reasonEn = `Based on your taste for « ${genreLabel} » · High rating & fanbase`;
    } else if (picked.seedTitle) {
      reasonAr = `مشابه لـ «${picked.seedTitle}» • تقييم عالٍ وشعبية كبيرة`;
      reasonFr = `Similaire à « ${picked.seedTitle} » · Très apprécié`;
      reasonEn = `Similar to « ${picked.seedTitle} » · Top-rated`;
    }
  }

  return {
    id: details.id,
    mediaType: picked.mediaType,
    title: details.title || details.name || "",
    overview: details.overview || "",
    posterPath: details.poster_path || picked.item.poster_path,
    backdropPath: details.backdrop_path || picked.item.backdrop_path,
    year: (details.release_date || details.first_air_date || "").slice(0, 4),
    rating: details.vote_average || 0,
    voteCount: details.vote_count || picked.item.vote_count || 0,
    genres,
    reasonAr,
    reasonFr,
    reasonEn,
  };
};
