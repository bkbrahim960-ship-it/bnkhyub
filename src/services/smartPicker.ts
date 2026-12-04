/**
 * BNKhub — Taste-Learning Smart Picker
 * Learns what the user actually loves to watch from:
 * 1. Favorites (weight 3)
 * 2. Deep watch engagement (movies watched >50% or multi-episode series = weight 3; brief = weight 1)
 * 3. High user reviews in Supabase (rating >= 7 = weight 4)
 * 4. Learned genre affinity from past "Watch Now" clicks (`bnkhub_liked_genres`)
 * 5. Respects optional user filter ("all" | "movie" | "tv") & remembers skipped IDs.
 */
import { getRecentHistory } from "./watchHistory";
import { getUserFavorites } from "./favorites";
import { supabase } from "@/integrations/supabase/client";
import {
  getMovieRecommendations,
  getSeriesRecommendations,
  discoverMovies,
  discoverSeries,
  getMovieDetails,
  getSeriesDetails,
} from "./tmdb";

export type SmartMediaFilter = "all" | "movie" | "tv";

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
  genreIds: number[];
  genres: string[];
  reasonAr: string;
  reasonFr: string;
  reasonEn: string;
}

const LIKED_GENRES_KEY = "bnkhub_liked_genres";

const getLikedGenreBoosts = (): Record<number, number> => {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(LIKED_GENRES_KEY) || "{}");
  } catch {
    return {};
  }
};

/** Call when user clicks "Watch Now" on a smart pick to reinforce those genres */
export const recordSmartPickAccepted = (genreIds: number[]) => {
  if (typeof window === "undefined" || !genreIds?.length) return;
  try {
    const map = getLikedGenreBoosts();
    genreIds.forEach((gid) => {
      map[gid] = Math.min(20, (map[gid] || 0) + 2);
    });
    localStorage.setItem(LIKED_GENRES_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
};

export const pickSmartRecommendation = async (
  userId: string,
  tmdbLocale: string,
  kidsMode: boolean,
  excludeIds: Set<number> = new Set(),
  mediaFilter: SmartMediaFilter = "all"
): Promise<SmartPickResult | null> => {
  const [history, favorites, reviewsRes] = await Promise.all([
    getRecentHistory(userId, 40).catch(() => []),
    getUserFavorites(userId, 25).catch(() => []),
    userId !== "guest"
      ? (supabase as any)
          .from("reviews")
          .select("tmdb_id, media_type, rating")
          .eq("user_id", userId)
          .gte("rating", 7)
          .limit(10)
          .then((r: any) => r.data || [])
          .catch(() => [])
      : Promise.resolve([]),
  ]);

  const knownIds = new Set<number>([
    ...excludeIds,
    ...history.map((h) => h.tmdb_id),
    ...favorites.map((f) => f.tmdb_id),
  ]);

  // Kids mode: strictly high-rated popular animation & family
  if (kidsMode) {
    const [kMovies, kSeries] = await Promise.all([
      mediaFilter !== "tv"
        ? discoverMovies(tmdbLocale, {
            with_genres: "16,10751",
            sort_by: "popularity.desc",
            "vote_average.gte": "7.0",
            "vote_count.gte": "400",
          }).catch(() => ({ results: [] }))
        : Promise.resolve({ results: [] }),
      mediaFilter !== "movie"
        ? discoverSeries(tmdbLocale, {
            with_genres: "16",
            sort_by: "popularity.desc",
            "vote_average.gte": "7.0",
            "vote_count.gte": "150",
          }).catch(() => ({ results: [] }))
        : Promise.resolve({ results: [] }),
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
      genreIds: chosen.genre_ids || [],
      genres: [],
      reasonAr: "مختار لوضع الأطفال • تقييم عالٍ وشعبية كبيرة",
      reasonFr: "Sélectionné pour le Mode Enfants · Très populaire",
      reasonEn: "Top-rated Kids Mode pick",
    };
  }

  // 1. Build weighted seeds by genuine user enjoyment
  const seedMap = new Map<
    number,
    { id: number; type: "movie" | "tv"; title: string; weight: number }
  >();

  // High user reviews = strongest signal (weight 4)
  (reviewsRes || []).forEach((rev: any) => {
    seedMap.set(rev.tmdb_id, {
      id: rev.tmdb_id,
      type: rev.media_type === "tv" ? "tv" : "movie",
      title: "",
      weight: 4,
    });
  });

  // Favorites = strong signal (weight 3)
  favorites.forEach((f) => {
    const prev = seedMap.get(f.tmdb_id);
    seedMap.set(f.tmdb_id, {
      id: f.tmdb_id,
      type: f.media_type,
      title: f.title,
      weight: Math.max(prev?.weight || 0, 3),
    });
  });

  // Count how many episodes watched per series
  const tvEpisodeCounts = new Map<number, number>();
  history.forEach((h) => {
    if (h.media_type === "tv") {
      tvEpisodeCounts.set(h.tmdb_id, (tvEpisodeCounts.get(h.tmdb_id) || 0) + 1);
    }
  });

  // Watch history weighted by engagement depth
  history.forEach((h) => {
    const completion =
      h.duration_seconds && h.duration_seconds > 0
        ? h.progress_seconds / h.duration_seconds
        : 0;
    const isEngaged =
      completion >= 0.5 || (h.media_type === "tv" && (tvEpisodeCounts.get(h.tmdb_id) || 0) >= 2);
    const weight = isEngaged ? 3 : 1;

    const prev = seedMap.get(h.tmdb_id);
    if (!prev || weight > prev.weight) {
      seedMap.set(h.tmdb_id, {
        id: h.tmdb_id,
        type: h.media_type,
        title: h.title || prev?.title || "",
        weight: Math.max(prev?.weight || 0, weight),
      });
    }
  });

  const seeds = Array.from(seedMap.values())
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 8);

  // 2. Profile dominant genres + learned taste boosts
  const likedBoosts = getLikedGenreBoosts();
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
      if (!entry.seed.title) {
        entry.seed.title = (entry.details as any).title || (entry.details as any).name || "";
      }
      if (entry.seed.type === "movie") movieWeight += entry.seed.weight;
      else tvWeight += entry.seed.weight;

      const genres: { id: number; name: string }[] = (entry.details as any).genres || [];
      genres.forEach((g) => {
        const boost = likedBoosts[g.id] || 0;
        const cur = genreScoreMap.get(g.id);
        genreScoreMap.set(g.id, {
          id: g.id,
          name: g.name,
          score: (cur?.score || 0) + entry.seed.weight + boost * 0.5,
        });
      });
    }
  }

  const topGenres = Array.from(genreScoreMap.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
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
    if (mediaFilter !== "all" && mediaType !== mediaFilter) return;
    if (!item?.id || !item.poster_path || item.adult || knownIds.has(item.id)) return;
    const rating = Number(item.vote_average || 0);
    const votes = Number(item.vote_count || 0);

    // Require strong rating & real fanbase
    if (rating < 6.8 || votes < 200) return;

    const itemGenres: number[] = item.genre_ids || [];
    const genreMatches = itemGenres.filter((gid) => topGenreIds.has(gid)).length;
    const learnedBonus = itemGenres.reduce((sum, gid) => sum + (likedBoosts[gid] || 0), 0);
    const fanbaseScore = Math.log10(votes + 1) * 12;
    const ratingScore = rating * 5;
    const typePreferenceBonus =
      mediaFilter === "all" &&
      ((mediaType === "movie" && movieWeight >= tvWeight) ||
        (mediaType === "tv" && tvWeight >= movieWeight))
        ? 8
        : 0;

    const totalScore =
      baseBonus +
      genreMatches * 35 +
      learnedBonus * 2 +
      ratingScore +
      fanbaseScore +
      typePreferenceBonus;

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
    const randomPage = String(Math.floor(Math.random() * 3) + 1);

    const [recResponses, discMovies, discSeries] = await Promise.all([
      Promise.all(
        seeds.slice(0, 6).map((seed) =>
          (seed.type === "tv"
            ? getSeriesRecommendations(seed.id, tmdbLocale)
            : getMovieRecommendations(seed.id, tmdbLocale)
          )
            .then((res) => ({ seed, results: res.results || [] }))
            .catch(() => ({ seed, results: [] }))
        )
      ),
      genreParam && mediaFilter !== "tv"
        ? discoverMovies(tmdbLocale, {
            with_genres: genreParam,
            sort_by: "popularity.desc",
            "vote_average.gte": "7.0",
            "vote_count.gte": "600",
            page: randomPage,
          }).catch(() => ({ results: [] }))
        : Promise.resolve({ results: [] }),
      genreParam && mediaFilter !== "movie"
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
    let pool = Array.from(candidateMap.values());
    // Validation : ne garder que les titres partageant un genre avec le profil
    // du spectateur (uniquement si assez de correspondances pour garder du choix).
    if (topGenreIds.size > 0) {
      const matched = pool.filter((c) =>
        (c.item.genre_ids || []).some((gid: number) => topGenreIds.has(gid))
      );
      if (matched.length >= 3) pool = matched;
    }
    const sorted = pool.sort((a, b) => b.score - a.score);
    const topSlice = sorted.slice(0, Math.min(6, sorted.length));
    picked = topSlice[Math.floor(Math.random() * topSlice.length)];
  } else {
    isColdStart = true;
    const [topMovies, topSeries] = await Promise.all([
      mediaFilter !== "tv"
        ? discoverMovies(tmdbLocale, {
            sort_by: "popularity.desc",
            "vote_average.gte": "7.5",
            "vote_count.gte": "1500",
          }).catch(() => ({ results: [] }))
        : Promise.resolve({ results: [] }),
      mediaFilter !== "movie"
        ? discoverSeries(tmdbLocale, {
            sort_by: "popularity.desc",
            "vote_average.gte": "7.6",
            "vote_count.gte": "500",
          }).catch(() => ({ results: [] }))
        : Promise.resolve({ results: [] }),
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

  let details: any = picked.item;
  try {
    details =
      picked.mediaType === "tv"
        ? await getSeriesDetails(picked.item.id, tmdbLocale)
        : await getMovieDetails(picked.item.id, tmdbLocale);
  } catch {
    // fallback
  }

  const genresList: { id: number; name: string }[] = Array.isArray(details?.genres)
    ? details.genres
    : [];
  const genres = genresList.map((g) => g.name).slice(0, 3);
  const genreIds = genresList.map((g) => g.id);
  const genreLabel = picked.matchedGenreName || primaryGenre?.name || genres[0];

  let reasonAr = "مختار من الأعمال الأعلى تقييماً وشعبية جماهيرية";
  let reasonFr = "Parmi les titres les mieux notés et les plus populaires";
  let reasonEn = "Top-rated pick with a massive fanbase";

  if (!isColdStart) {
    if (genreLabel) {
      reasonAr = `على حسب ما تحبه في «${genreLabel}» • تقييم عالٍ وشعبية كبيرة`;
      reasonFr = `Selon ce que vous aimez en « ${genreLabel} » · Très apprécié`;
      reasonEn = `Matched to what you love in « ${genreLabel} » · Top-rated`;
    } else if (picked.seedTitle) {
      reasonAr = `لأنك استمتعت بـ «${picked.seedTitle}» • تقييم عالٍ وشعبية كبيرة`;
      reasonFr = `Parce que vous avez aimé « ${picked.seedTitle} »`;
      reasonEn = `Because you enjoyed « ${picked.seedTitle} »`;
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
    genreIds,
    genres,
    reasonAr,
    reasonFr,
    reasonEn,
  };
};
