/**
 * BNKhub — Page d'accueil.
 * Hero (sans rotation auto) + nouveautés dynamiques uniquement, comme les plateformes mondiales.
 */
import { useEffect, useState } from "react";
import { Layout } from "@/components/layout/Layout";
import { MovieHero } from "@/components/movie/MovieHero";
import { MovieRow } from "@/components/movie/MovieRow";
import { SceneMovieRow } from "@/components/movie/SceneMovieRow";
import { ContinueWatchingRow } from "@/components/movie/ContinueWatchingRow";
import { SectionErrorBoundary } from "@/components/SectionErrorBoundary";
import { SEO } from "@/components/SEO";
import { useLanguage } from "@/context/LanguageContext";
import { tmdbLang } from "@/services/i18n";
import {
  getNowPlaying,
  getTrendingMovies,
  getTopRatedMovies,
  getTopRatedSeries,
  discoverSeries,
  discoverMovies,
  TMDBMovie,
  TMDBSeries,
} from "@/services/tmdb";
import { getKabyleFilms, ensureKabyleFilms } from "@/services/customContent";

const Home = () => {
  const { lang } = useLanguage();
  const tl = tmdbLang(lang);

  useEffect(() => {
    localStorage.setItem("hasSeenLanding", "true");
  }, []);

  const [hero, setHero] = useState<TMDBMovie[]>([]);
  const [nowPlaying, setNowPlaying] = useState<TMDBMovie[]>([]);
  const [trending, setTrending] = useState<TMDBMovie[]>([]);
  const [newSeries, setNewSeries] = useState<TMDBSeries[]>([]);
  const [kabyleFilms, setKabyleFilms] = useState<TMDBMovie[]>([]);
  const [topMovies, setTopMovies] = useState<TMDBMovie[]>([]);
  const [topSeries, setTopSeries] = useState<TMDBSeries[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let canceled = false;
    setLoading(true);

    ensureKabyleFilms().then(() => {
      if (canceled) return;
      const custom = getKabyleFilms();
      setKabyleFilms(custom.slice(0, 20).map((f) => ({
        id: String(f.id) as unknown as number,
        title: f.title,
        overview: f.description,
        poster_path: f.thumbnail,
        backdrop_path: f.thumbnail,
        release_date: f.year,
        vote_average: f.rating,
        vote_count: 0,
        genre_ids: [],
        video_url: f.videoUrl,
      } as unknown as TMDBMovie)));
    }).catch(() => {});

    const today = new Date();
    const oneYearAgo = new Date(today.getTime() - 365 * 24 * 60 * 60 * 1000);
    const fmt = (d: Date) => d.toISOString().slice(0, 10);

    Promise.all([
      getNowPlaying(tl, 1).catch(() => ({ results: [] as TMDBMovie[] })),
      getTrendingMovies(tl, 1).catch(() => ({ results: [] as TMDBMovie[] })),
      discoverMovies(tl, { sort_by: "popularity.desc", page: "1", include_adult: "false" }).catch(() => ({ results: [] as TMDBMovie[] })),
      getTopRatedMovies(tl, 1).catch(() => ({ results: [] as TMDBMovie[] })),
      getTopRatedSeries(tl, 1).catch(() => ({ results: [] as TMDBSeries[] })),
      discoverSeries(tl, {
        sort_by: "first_air_date.desc",
        "first_air_date.gte": fmt(oneYearAgo),
        "first_air_date.lte": fmt(today),
        "vote_count.gte": "10",
        include_adult: "false",
      }).catch(() => ({ results: [] as TMDBSeries[] })),
    ]).then(([np, tr, popular, topM, topS, ns]) => {
      if (canceled) return;

      const nowPlayingList = (np.results || []).filter((m) => m && m.poster_path);
      const trendingList = (tr.results || []).filter((m) => m && m.poster_path);
      const popularList = (popular.results || []).filter((m) => m && m.poster_path);
      const topMovieList = (topM.results || []).filter((m) => m && m.poster_path);
      const topSeriesList = (topS.results || []).filter((s) => s && s.poster_path);
      const seriesList = (ns.results || []).filter((s) => s && s.poster_path).slice(0, 20);

      setNowPlaying(nowPlayingList);
      setTrending(trendingList);
      setNewSeries(seriesList);
      setTopMovies(topMovieList);
      setTopSeries(topSeriesList);

      // Hero alimenté uniquement par les nouveautés / tendances (plus de IDs statiques)
      const seen = new Set<number>();
      const heroPool = [...nowPlayingList, ...trendingList, ...popularList]
        .filter((m) => m.backdrop_path)
        .filter((m) => {
          if (seen.has(m.id)) return false;
          seen.add(m.id);
          return true;
        })
        .slice(0, 6);
      setHero(heroPool);
      setLoading(false);
    });

    return () => {
      canceled = true;
    };
  }, [tl]);

  return (
    <Layout>
      <SEO
        rawTitle="BNKhub – Discover Movies & TV Shows"
        description="Discover international movies and TV shows on BNKhub. Explore films, series, trailers, descriptions and entertainment content in one place."
        path="/"
        locale={lang === "ar" ? "ar_DZ" : lang === "en" ? "en_US" : "fr_FR"}
      />

      <div className="relative">
        <MovieHero items={hero} />
      </div>

      <div className="relative z-20 pb-12 pt-2 sm:pt-4 md:pt-6">
        <div className="min-w-0 space-y-2 sm:space-y-4 md:space-y-5">
          <SectionErrorBoundary>
            <ContinueWatchingRow />
          </SectionErrorBoundary>

          <SectionErrorBoundary>
            <SceneMovieRow
              title={lang === "ar" ? "أفلام جديدة" : "Nouveautés Films"}
              items={nowPlaying}
              loading={loading}
            />
          </SectionErrorBoundary>

          <SectionErrorBoundary>
            <SceneMovieRow
              title={lang === "ar" ? "مسلسلات جديدة" : "Nouvelles Séries"}
              items={newSeries}
              type="tv"
              loading={loading}
            />
          </SectionErrorBoundary>

          {kabyleFilms.length > 0 && (
            <SectionErrorBoundary>
              <MovieRow
                title={lang === "ar" ? "أفلام قبائلية" : lang === "fr" ? "Films Kabyles" : "Kabyle Movies"}
                items={kabyleFilms}
                type="movie"
              />
            </SectionErrorBoundary>
          )}

          <SectionErrorBoundary>
            <SceneMovieRow
              title={lang === "ar" ? "الأكثر رواجًا الآن" : "Tendances Actuelles"}
              items={trending}
              loading={loading}
            />
          </SectionErrorBoundary>

          <SectionErrorBoundary>
            <SceneMovieRow
              title={lang === "ar" ? "الأعلى تقييمًا" : "Les mieux notés"}
              items={topMovies}
              loading={loading}
            />
          </SectionErrorBoundary>

          <SectionErrorBoundary>
            <SceneMovieRow
              title={lang === "ar" ? "مسلسلات الأعلى تقييمًا" : "Séries les mieux notées"}
              items={topSeries}
              type="tv"
              loading={loading}
            />
          </SectionErrorBoundary>
        </div>
      </div>
    </Layout>
  );
};

export default Home;
