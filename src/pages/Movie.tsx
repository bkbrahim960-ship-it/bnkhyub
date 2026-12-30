import { useEffect, useState } from "react";
import { useParams, Link, useSearchParams, useNavigate } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { MovieRow } from "@/components/movie/MovieRow";
import { FavoriteButton } from "@/components/movie/FavoriteButton";
import { ShareButtons } from "@/components/movie/ShareButtons";

import { TrailerModal } from "@/components/movie/TrailerModal";

import { VideoBackdrop } from "@/components/movie/VideoBackdrop";
import { LoginPrompt } from "@/components/LoginPrompt";
import { ReviewSection } from "@/components/movie/ReviewSection";
import { IMG, getMovieDetails, getMovieRecommendations, TMDBMovie } from "@/services/tmdb";
import { getOMDbDetails, OMDbResult } from "@/services/omdb";
import { RatingsDisplay } from "@/components/ui/RatingsDisplay";
import { useLanguage } from "@/context/LanguageContext";
import { tmdbLang } from "@/services/i18n";
import { SEO } from "@/components/SEO";
import { ensureKabyleFilms, ensureKabyleSeries, getKabyleEntry } from "@/services/customContent";
import { Play, Star, Clock, Calendar, Globe2, ArrowLeft, Youtube, Info, Download, Monitor, X, Loader2, Sparkles } from "lucide-react";
import { ServerSwitcher } from "@/components/movie/ServerSwitcher";
import { useAmbient } from "@/context/AmbientContext";
import { RemotePairingButton } from "@/components/movie/RemotePairingButton";
import { MovieLogo } from "@/components/ui/MovieLogo";
import { useAuthPath } from "@/hooks/useAuthPath";
import { usePlayerServers } from "@/hooks/usePlayerServers";
import { getPlayerSourceIndex } from "@/services/playerServers";

const Movie = () => {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { lang, t } = useLanguage();
  const { servers: playerServers } = usePlayerServers("movie");
  const { setAmbientColor, setAmbientImage } = useAmbient();
  const [movie, setMovie] = useState<TMDBMovie | null>(null);
  const [omdbData, setOmdbData] = useState<OMDbResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [recommendations, setRecommendations] = useState<TMDBMovie[]>([]);
  const [showTrailer, setShowTrailer] = useState(false);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [sourceIndex, setSourceIndex] = useState(0);
  const [downloadModal, setDownloadModal] = useState(false);
  const [downloads, setDownloads] = useState<any[]>([]);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const [selectedEpisode, setSelectedEpisode] = useState<number>(1);
  const [isKabyle, setIsKabyle] = useState(false);
  const navigate = useNavigate();
  const authPath = useAuthPath();
  const resumeRequested = params.get("resume") === "1";
  const playRequested = params.get("play") === "1";

  useEffect(() => {
    if (params.has("server") || params.has("src")) {
      setSourceIndex(getPlayerSourceIndex(playerServers, params));
    }
  }, [playerServers, params]);

  const fetchDownloads = async () => {
    if (!movie) return;
    setDownloadModal(true);
    setDownloading(true);
    setDownloads([]);
    setDownloadError("");
    try {
      const res = await fetch(`https://missourimonster-vyla.hf.space/api/downloads/movie/${movie.id}`);
      if (!res.ok) { setDownloadError("فشل الاتصال بالخادم"); setDownloading(false); return; }
      const data = JSON.parse(await res.text());
      setDownloads(data.downloads || []);
      if (!data.downloads || data.downloads.length === 0) setDownloadError("");
    } catch { setDownloadError("تعذر جلب روابط التحميل"); }
    setDownloading(false);
  };

  const downloadUrl = movie ? `https://missourimonster-vyla.hf.space/api/downloads/movie/${movie.id}` : "";

  useEffect(() => {
    if (!id) return;
    let canceled = false;
    setLoading(true);
    setIsKabyle(false);

    const videoUrl = params.get("video_url");

    (async () => {
      await Promise.all([ensureKabyleFilms(), ensureKabyleSeries()]);
      if (canceled) return;
      const custom = getKabyleEntry(id);

      if (custom) {
        setIsKabyle(true);
        setMovie({
          ...custom,
          title: custom.title,
          poster_path: custom.thumbnail,
          backdrop_path: custom.thumbnail,
          overview: custom.description,
          vote_average: custom.rating,
          release_date: custom.year,
          genres: custom.category ? [{ id: 1, name: custom.category }] : [],
          video_url: videoUrl || (custom as any).videoUrl,
        } as any);
        const eps = (custom as any).episodes as any[] | undefined;
        if (eps && eps.length > 0) setSelectedEpisode(eps[0].id);
        setLoading(false);
        return;
      }

      if (videoUrl) {
        setMovie({
          id: id as any,
          title: "HLS Stream",
          overview: "Brahim Direct HLS Stream Content.",
          poster_path: null,
          backdrop_path: null,
          vote_average: 10,
          release_date: "2024",
          genres: [{ id: 1, name: "Premium" }],
          video_url: videoUrl
        } as any);
        setLoading(false);
        return;
      }

      getMovieDetails(id, tmdbLang(lang))
        .then((m) => {
          if (canceled) return;
          setMovie(m);
          if (m.backdrop_path) {
            setAmbientImage(IMG.backdrop(m.backdrop_path, "w780"));
          }
          // Fetch OMDb data
          if (m.imdb_id) {
            getOMDbDetails(m.imdb_id).then(setOmdbData);
          }
        })
        .finally(() => { if (!canceled) setLoading(false); });
    })();

    return () => { canceled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, lang, resumeRequested, setAmbientImage]);

  useEffect(() => {
    if (!id) return;
    getMovieRecommendations(id, tmdbLang(lang))
      .then((r) => setRecommendations(r.results.filter((m) => m.poster_path)))
      .catch((err) => console.error("Movie recommendations fetch error:", err));
  }, [id, lang]);

  // Clean up ambient on unmount
  useEffect(() => {
    return () => setAmbientImage(null);
  }, [setAmbientImage]);

  if (loading || !movie) {
    return (
      <Layout>
        <div className="h-[80vh] flex flex-col items-center justify-center">
          <div className="relative">
            <div className="w-20 h-20 md:w-28 md:h-28 rounded-2xl overflow-hidden shadow-glow-accent animate-pulse-glow mb-6">
              <img src="/icon.png" alt="Loading..." className="w-full h-full object-cover" />
            </div>
            <div className="absolute -inset-4 border-2 border-accent/20 border-t-accent rounded-full animate-spin" />
          </div>
        </div>
      </Layout>
    );
  }

  const year = movie.release_date?.slice(0, 4) || (movie as any).year || "";
  const runtime = movie.runtime ? `${Math.floor(movie.runtime / 60)}h ${movie.runtime % 60}min` : null;
  const imdb = movie.imdb_id || (movie as any).external_ids?.imdb_id || "";
  const backdrop = movie.backdrop_path ? IMG.backdrop(movie.backdrop_path, "original") : ((movie as any).thumbnail || "");
  const poster = movie.poster_path ? IMG.poster(movie.poster_path, "w500") : ((movie as any).thumbnail || "");
  const rating = movie.vote_average || (movie as any).rating || 0;
  const overview = movie.overview || (movie as any).description || "";
  
  const trailer =
    movie.videos?.results.find((v) => v.type === "Trailer" && v.site === "Vimeo") ||
    movie.videos?.results.find((v) => v.type === "Trailer" && v.site === "YouTube") ||
    movie.videos?.results.find((v) => v.site === "Vimeo" || v.site === "YouTube");

  const customEpisodes = ((movie as any).episodes as any[] | undefined)?.length
    ? ((movie as any).episodes as any[])
    : null;

  const goToPlayer = () => {
    if (customEpisodes) {
      const serverKey = playerServers[sourceIndex]?.server_key || playerServers[0]?.server_key || "bnkhub";
      navigate(`/player/tv/${id}?e=${selectedEpisode}&server=${encodeURIComponent(serverKey)}`);
      return;
    }
    const sp = new URLSearchParams(window.location.search);
    sp.set("server", playerServers[sourceIndex]?.server_key || playerServers[0]?.server_key || "bnkhub");
    sp.delete("src");
    navigate(`/player/movie/${id}?${sp.toString()}`);
  };

  const confirmWatch = () => {
    setShowLoginPrompt(false);
    goToPlayer();
  };

  const director = movie?.credits?.crew?.find(c => c.job === 'Director')?.name;
  const cast = movie?.credits?.cast?.slice(0, 10) || [];
  const releaseYear = movie.release_date?.slice(0, 4);
  const genres = movie.genres?.map((g: any) => g.name).filter(Boolean) || [];

  const movieSchema = {
    "@context": "https://schema.org",
    "@type": "Movie",
    "name": movie.title,
    "url": `https://www.bnkhub.ro.to/movie/${movie.id}`,
    "image": poster || backdrop || undefined,
    "description": movie.overview || undefined,
    "datePublished": movie.release_date || undefined,
    "genre": genres.length ? genres : undefined,
    "director": director ? {
      "@type": "Person",
      "name": director
    } : undefined,
    "actor": cast.length ? cast.map((actor: any) => ({
      "@type": "Person",
      "name": actor.name
    })) : undefined
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "BNKhub", "item": "https://www.bnkhub.ro.to/" },
      { "@type": "ListItem", "position": 2, "name": "Movies", "item": "https://www.bnkhub.ro.to/movies" },
      { "@type": "ListItem", "position": 3, "name": movie.title, "item": `https://www.bnkhub.ro.to/movie/${movie.id}` }
    ]
  };

  return (
    <Layout>
      <ErrorBoundary>
      <SEO 
        rawTitle={releaseYear ? `${movie.title} (${releaseYear}) – Movie Details | BNKhub` : `${movie.title} – Movie Details | BNKhub`}
        description={movie.overview ? `${movie.overview.slice(0, 155)}` : `Discover ${movie.title} on BNKhub. Explore its synopsis, release date, genre, cast, trailer and available viewing information.`}
        path={`/movie/${movie.id}`}
        image={backdrop || poster}
        type="video.movie"
        locale={lang === "ar" ? "ar_DZ" : lang === "fr" ? "fr_FR" : "en_US"}
        keywords={`${movie.title}, ${movie.title} movie, BNKhub Movies, BNKhub`}
        schema={[movieSchema, breadcrumbSchema]}
      />
      
      {showLoginPrompt && (
        <LoginPrompt
          title={lang === "ar" ? "سجل لتجربة أفضل!" : "Connectez-vous pour une meilleure expérience!"}
          description={lang === "ar" ? "سجل حسابك مجاناً لتتمكن من حفظ تقدمك في المشاهدة، واستئناف الأفلام من حيث توقفت، وإضافة ما يعجبك إلى مفضلتك." : "Créez un compte gratuit pour sauvegarder votre progression de visionnage, reprendre les films là où vous vous êtes arrêté et enregistrer vos favoris."}
          onLogin={() => navigate(authPath)}
          onWatch={confirmWatch}
        />
      )}
      {/* Cinematic Hero with Video Background */}
      <section className="relative min-h-[40vh] md:min-h-[48vh] lg:min-h-[52vh] max-h-[520px] flex items-end pb-12 md:pb-10 lg:pb-12 overflow-hidden">
        <VideoBackdrop 
          backdropPath={backdrop} 
          videoKey={trailer?.key}
          videoSite={trailer?.site}
          videoUrl={(movie as any).video_url}
          title={movie.title} 
        />
      </section>

      {/* ORGANIZED CINEMATIC INFO & CONTROL DECK */}
      <section className="container -mt-24 sm:-mt-32 md:-mt-36 relative z-20 pb-10 sm:pb-12 px-3 sm:px-6">
        <div className="relative rounded-2xl sm:rounded-[2rem] bg-gradient-to-b from-black/75 via-surface/85 to-black/90 backdrop-blur-2xl border border-white/10 p-4 sm:p-8 lg:p-10 shadow-[0_30px_90px_-20px_hsl(var(--accent)/0.3)] overflow-hidden">
          {/* Top Accent Glow Line */}
          <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-accent to-transparent opacity-80" />

        {/* Poster + Logo row */}
        <div className="flex items-end gap-3.5 sm:gap-6 md:gap-8 mb-5 sm:mb-6">
          {/* Poster with ambient accent glow */}
          <div className="shrink-0 group relative">
            <div className="absolute -inset-1.5 rounded-2xl bg-gradient-to-tr from-accent/40 via-accent-light/20 to-transparent blur-xl opacity-60 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
            <div className="relative rounded-xl sm:rounded-2xl overflow-hidden border border-white/15 shadow-2xl shadow-accent/25 w-24 sm:w-36 md:w-48 lg:w-64">
              <img src={poster} alt={movie.title} className="w-full transition-transform duration-500 group-hover:scale-105" />
            </div>
          </div>

          {/* Logo & Metadata beside poster */}
          <div className="flex-1 min-w-0 pb-1 sm:pb-2">
            {/* Genres */}
            <div className="flex flex-wrap gap-1 sm:gap-2 lg:gap-3 mb-2 sm:mb-4 lg:mb-5">
              {(movie.genres || []).slice(0, 3).map((g: any) => (
                <span key={g.id} className="px-2 sm:px-3.5 lg:px-4 py-0.5 sm:py-1 lg:py-1.5 rounded-full bg-accent/15 border border-accent/30 text-[8px] sm:text-[10px] lg:text-xs font-bold uppercase tracking-widest text-accent-light backdrop-blur-md shadow-[0_0_15px_hsl(var(--accent)/0.15)]">
                  {g.name}
                </span>
              ))}
            </div>

            {/* Movie Title Logo */}
            <div className="mb-2 sm:mb-4 lg:mb-6">
              <MovieLogo 
                id={movie.id} 
                type="movie" 
                title={movie.title} 
                className="h-7 sm:h-12 md:h-20 lg:h-28 max-w-full drop-shadow-[0_10px_25px_rgba(0,0,0,0.8)]" 
              />
            </div>

            {/* Meta Info Pills */}
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-3 text-white/80 text-[11px] sm:text-sm mb-2.5 sm:mb-3 lg:mb-5">
              {year && (
                <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg bg-white/5 border border-white/10 backdrop-blur-sm">
                  <Calendar className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-accent" />
                  {year}
                </span>
              )}
              {runtime && (
                <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg bg-white/5 border border-white/10 backdrop-blur-sm">
                  <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-accent" />
                  {runtime}
                </span>
              )}
              {director && (
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 backdrop-blur-sm text-white/70">
                  <Sparkles className="w-3.5 h-3.5 text-accent" />
                  {director}
                </span>
              )}
            </div>
            
            {/* Ratings Display */}
            <RatingsDisplay
              tmdbRating={movie.vote_average}
              tmdbVoteCount={movie.vote_count}
              imdbRating={omdbData?.imdbRating}
              rottenTomatoes={omdbData?.Ratings?.find(r => r.Source === "Rotten Tomatoes")?.Value}
              metacritic={omdbData?.Ratings?.find(r => r.Source === "Metacritic")?.Value}
            />
          </div>
        </div>

        {/* Overview */}
        <p className="text-white/70 text-xs sm:text-sm md:text-base lg:text-lg max-w-3xl leading-relaxed mb-5 sm:mb-6 lg:mb-8 line-clamp-3">
          {overview}
        </p>

        {/* Glassmorphic Action & Server Control Deck */}
        <div className="relative rounded-2xl sm:rounded-3xl bg-gradient-to-br from-white/[0.06] via-white/[0.02] to-accent/[0.05] backdrop-blur-xl border border-white/10 p-3.5 sm:p-6 shadow-[0_20px_60px_-15px_hsl(var(--accent)/0.22)] max-w-4xl space-y-4 sm:space-y-5">
          {/* Row 1: Primary Watch CTA + Secondary Actions */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-4">
            <button
              type="button"
              data-tv-nav="primary"
              tabIndex={0}
              onClick={goToPlayer}
              className="group relative overflow-hidden inline-flex items-center justify-center gap-2.5 bg-white text-black px-6 sm:px-9 lg:px-11 py-3.5 sm:py-4 rounded-xl sm:rounded-2xl font-bold shadow-[0_0_35px_rgba(255,255,255,0.25)] hover:bg-gray-200 hover:shadow-[0_0_50px_rgba(255,255,255,0.4)] hover:scale-[1.03] active:scale-95 transition-all duration-300 text-sm sm:text-base lg:text-lg w-full sm:w-auto focus:outline-none focus-visible:ring-4 focus-visible:ring-white/60"
            >
              <Play className="w-5 h-5 fill-current transition-transform duration-300 group-hover:scale-110" />
              <span>{t("hero_watch")}</span>
            </button>

            {trailer && (
              <button
                onClick={() => setShowTrailer(true)}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-3 sm:py-3.5 rounded-xl sm:rounded-2xl bg-white/5 hover:bg-accent/15 border border-white/10 hover:border-accent/40 text-white hover:text-accent-light font-semibold text-xs sm:text-sm transition-all duration-300 hover:scale-[1.02] active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                title={t("hero_trailer")}
              >
                <Youtube className="w-4 h-4 sm:w-5 sm:h-5 text-red-500" />
                <span>{t("hero_trailer")}</span>
              </button>
            )}

            {imdb && (
              <button
                onClick={fetchDownloads}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-3 sm:py-3.5 rounded-xl sm:rounded-2xl bg-white/5 hover:bg-accent/15 border border-white/10 hover:border-accent/40 text-white/90 hover:text-accent-light font-semibold text-xs sm:text-sm transition-all duration-300 hover:scale-[1.02] active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                title={lang === "ar" ? "تحميل" : "Télécharger"}
              >
                <Download className="w-4 h-4 sm:w-5 sm:h-5 text-accent" />
                <span>{lang === "ar" ? "تحميل" : "Télécharger"}</span>
              </button>
            )}

            {/* Utility Icon Dock */}
            <div className="w-full sm:w-auto flex items-center justify-around sm:justify-start gap-1.5 bg-black/40 border border-white/10 rounded-xl sm:rounded-2xl p-1.5 sm:ms-auto">
              <div className="flex items-center justify-center w-10 h-10 rounded-xl hover:bg-accent/20 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                <FavoriteButton tmdbId={movie.id} mediaType="movie" title={movie.title} posterPath={movie.poster_path} />
              </div>
              <div className="w-px h-5 bg-white/10" />
              <div className="flex items-center justify-center w-10 h-10 rounded-xl hover:bg-accent/20 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                <RemotePairingButton />
              </div>
              <div className="w-px h-5 bg-white/10" />
              <div className="flex items-center justify-center w-10 h-10 rounded-xl hover:bg-accent/20 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                <ShareButtons title={movie.title} />
              </div>
            </div>
          </div>

          {/* Compact Server Switcher */}
          {!isKabyle && (
            <ServerSwitcher
              sourceIndex={sourceIndex}
              onSelect={setSourceIndex}
              lang={lang}
              servers={playerServers}
            />
          )}
        </div>
        </div>
      </section>


      <TrailerModal isOpen={showTrailer} onClose={() => setShowTrailer(false)} videoKey={trailer?.key} title={movie.title} />

      {/* Épisodes (séries kabyles) */}
      {customEpisodes && (
        <section className="container py-14 border-t border-white/5">
          <h2 className="font-display text-2xl md:text-3xl mb-6 flex items-center gap-3">
            <span className="w-8 h-1 bg-accent rounded-full" />
            {lang === "ar" ? "الحلقات" : "Épisodes"}
            <span className="text-sm font-normal text-muted-foreground">({customEpisodes.length})</span>
          </h2>
          <div className="flex flex-wrap gap-2.5">
            {customEpisodes.map((ep: any) => (
              <button
                key={ep.id}
                type="button"
                onClick={() => setSelectedEpisode(ep.id)}
                className={`px-4 py-2.5 rounded-xl text-sm font-bold border transition ${
                  selectedEpisode === ep.id
                    ? "bg-gradient-accent text-accent-foreground border-transparent shadow-accent"
                    : "bg-surface-primary/60 border-border text-foreground hover:border-accent/50"
                }`}
                title={ep.title}
              >
                {ep.title || `EP ${ep.id}`}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <div className="py-20 bg-gradient-to-b from-transparent to-black/40">
          <MovieRow title={lang === "ar" ? "أفلام مشابهة" : "Vous pourriez aussi aimer"} items={recommendations} />
        </div>
      )}

      {/* Reviews */}
      <ReviewSection tmdbId={movie.id} mediaType="movie" />

      {/* DISTRIBUTION MOVED TO BOTTOM */}
      <section className="container py-20 border-t border-white/5">
        {cast.length > 0 && (
          <div>
            <h2 className="font-display text-3xl mb-8 flex items-center gap-3">
              <span className="w-8 h-1 bg-accent rounded-full" />
              Distribution
            </h2>
            <div className="grid grid-cols-4 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-4 sm:gap-6">
              {(cast || []).map((person: any) => (
                <Link key={person.id} to={`/person/${person.id}`} className="group">
                  <div className="aspect-[2/3] rounded-2xl overflow-hidden mb-3 bg-surface-card border border-border group-hover:border-accent/40 transition-all">
                    {person.profile_path ? (
                      <img 
                        src={IMG.profile(person.profile_path)} 
                        alt={person.name} 
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-accent/5">
                        <span className="text-accent/40 text-2xl font-black">{person.name?.[0] || "?"}</span>
                      </div>
                    )}
                  </div>
                  <h4 className="font-bold text-[10px] sm:text-sm text-foreground line-clamp-1 group-hover:text-accent transition-colors">{person.name}</h4>
                  <p className="text-[9px] sm:text-xs text-muted-foreground line-clamp-1">{person.character}</p>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>
      </ErrorBoundary>

      {downloadModal && (
        <>
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" onClick={() => setDownloadModal(false)} />
          <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-lg mx-4">
            <div className="bg-surface border border-border rounded-2xl shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between p-4 border-b border-border">
                <h3 className="text-sm font-bold">روابط التحميل</h3>
                <button onClick={() => setDownloadModal(false)} className="p-1 rounded-lg hover:bg-white/5 transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 space-y-2 max-h-80 overflow-y-auto">
                {downloading && (
                  <div className="flex items-center justify-center gap-2 py-8 text-muted-foreground text-sm">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    جارٍ البحث عن روابط التحميل…
                  </div>
                )}
                {!downloading && downloadError && (
                  <div className="text-center py-4 text-muted-foreground text-sm">{downloadError}</div>
                )}
                {!downloading && !downloadError && downloads.length === 0 && (
                  <div className="text-center py-4 text-muted-foreground text-sm">لا توجد روابط تحميل متاحة لهذا المحتوى</div>
                )}
                {!downloading && downloads.map((dl: any, i: number) => (
                  <a key={i} href={dl.url} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-3 p-3 rounded-xl bg-surface-elevated/50 border border-border hover:border-accent/50 transition-all group"
                  >
                    <div className="w-9 h-9 rounded-lg bg-accent/10 flex items-center justify-center shrink-0">
                      <Monitor className="w-4 h-4 text-accent" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold truncate">{dl.quality || dl.type || "مصدر"}</div>
                      <div className="text-[11px] text-muted-foreground">{dl.size} · {dl.type}</div>
                    </div>
                    <Download className="w-4 h-4 text-muted-foreground group-hover:text-accent transition-colors shrink-0" />
                  </a>
                ))}
                {!downloading && (
                  <a href={downloadUrl} target="_blank" rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 p-2 rounded-xl text-[11px] text-muted-foreground hover:text-accent transition-colors border border-dashed border-border hover:border-accent/50"
                  >
                    <Download className="w-3 h-3" />
                    فتح صفحة التحميل مباشرة
                  </a>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </Layout>
  );
};

export default Movie;
