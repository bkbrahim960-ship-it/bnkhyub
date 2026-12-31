/**
 * BNKhub — Hero rotatif de la page d'accueil (auto-rotate 8s).
 * Supports both static backdrops and video backgrounds with autoplay.
 */
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Play, Info } from "lucide-react";
import { IMG, TMDBMovie, TMDBSeries } from "@/services/tmdb";
import { useLanguage } from "@/context/LanguageContext";
import { useAmbient } from "@/context/AmbientContext";
import { MovieLogo } from "@/components/ui/MovieLogo";
import { useIsDesktopOrTV } from "@/hooks/useIsDesktopOrTV";

interface Props {
  items: (TMDBMovie | TMDBSeries)[];
}

export const MovieHero = ({ items }: Props) => {
  const { t } = useLanguage();
  const { setAmbientBase } = useAmbient();
  const isDesktopOrTV = useIsDesktopOrTV();
  const [index, setIndex] = useState(0);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);
  const pool = items; // Show all items, no slicing
  
  const MIN_SWIPE_DISTANCE = 50; // Minimum distance for swipe to register

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > MIN_SWIPE_DISTANCE;
    const isRightSwipe = distance < -MIN_SWIPE_DISTANCE;
    if (isLeftSwipe) {
      setIndex((i) => (i + 1) % pool.length);
    } else if (isRightSwipe) {
      setIndex((i) => (i - 1 + pool.length) % pool.length);
    }
  };

  // Auto-rotate
  useEffect(() => {
    if (pool.length < 2) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % pool.length), 8000);
    return () => clearInterval(id);
  }, [pool.length]);

  // Le fond ambiant suit le film/série affiché en haut de la page
  useEffect(() => {
    const current = pool[index] ?? pool[0];
    if (!current) {
      setAmbientBase(null);
      return;
    }
    const backdrop = IMG.backdrop(current.backdrop_path, "w780");
    setAmbientBase(backdrop || null);
  }, [pool, index, setAmbientBase]);

  // Sécurise l'index si la liste change de taille
  useEffect(() => {
    if (pool.length > 0 && index >= pool.length) setIndex(0);
  }, [pool.length, index]);

  if (pool.length === 0) {
    return <div className="h-[65vh] md:h-[78vh] bg-surface-secondary shimmer-gold" />;
  }

  const movie = pool[index];
  const isTV = !!(movie as any).name;
  const playSuffix = isDesktopOrTV ? "?play=1" : "";
  const watchPath = isTV ? `/series/${movie.id}${playSuffix}` : `/movie/${movie.id}${playSuffix}`;
  const infoPath = isTV ? `/series/${movie.id}` : `/movie/${movie.id}`;

  // Find trailer for video background
  const trailer = movie.videos?.results.find(
    (v) => v.type === "Trailer" && v.site === "YouTube"
  ) || movie.videos?.results.find((v) => v.site === "YouTube");

  return (
    <section 
      className="relative h-[65vh] md:h-[76vh] lg:h-[80vh] min-h-[400px] md:min-h-[500px] max-h-[760px] w-full overflow-hidden group"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Static Backdrops */}
      {pool.map((m, i) => {
        const img = IMG.backdrop(m.backdrop_path, "w1280");
        return (
          <div
            key={m.id}
            className={`absolute inset-0 transition-opacity duration-1000 ease-luxe ${
              i === index ? "opacity-100" : "opacity-0"
            }`}
          >
            {img && (
              <img
                src={img}
                alt=""
                className="w-full h-full object-cover object-top"
                loading={i === 0 ? "eager" : "lazy"}
                decoding="async"
              />
            )}
          </div>
        );
      })}



      {/* Overlays (TV-app style clean side & bottom scrims) */}
      <div className="absolute inset-0 z-[3] bg-gradient-to-t from-surface-primary via-surface-primary/45 to-transparent" />
      <div className="absolute inset-0 z-[3] bg-gradient-to-r from-surface-primary/85 via-surface-primary/25 to-transparent" />
      


      {/* Content — Positioned low and clear on mobile (pb-20) */}
      <div className="absolute inset-x-0 bottom-0 z-20 container pb-16 md:pb-16 lg:pb-20">
        <div key={movie.id} className="max-w-2xl md:max-w-3xl animate-fade-slide-up">
          <span className="inline-block px-3 py-1 mb-3 text-[10px] md:text-xs uppercase tracking-[0.2em] rounded-full border border-accent-subtle text-accent bg-accent/5 backdrop-blur">
            ★ {movie.vote_average.toFixed(1)}  ·  {(movie.release_date || (movie as any).first_air_date)?.slice(0, 4)}
          </span>

          <div className="mb-3.5 md:mb-6">
            <MovieLogo 
              id={movie.id} 
              type={isTV ? "tv" : "movie"} 
              title={movie.title || (movie as any).name} 
              className="h-12 md:h-20 lg:h-24 max-w-xs md:max-w-md" 
              textClassName="text-xl md:text-4xl lg:text-5xl text-gradient-accent" 
            />
          </div>

          <p className="text-foreground/90 text-sm md:text-base leading-relaxed max-w-xl mb-5 md:mb-8 line-clamp-2 md:line-clamp-3 font-medium">
            {movie.overview}
          </p>

          <div className="flex items-center gap-3">
            <Link
              to={watchPath}
              data-tv-nav="primary"
              tabIndex={0}
              className="inline-flex items-center gap-2.5 bg-white text-black font-bold px-6 md:px-8 py-3 md:py-3.5 rounded-full shadow-lg hover:bg-gray-200 hover:scale-[1.04] active:scale-[0.98] transition-all duration-300 text-sm md:text-base focus:outline-none focus-visible:ring-4 focus-visible:ring-white/60"
            >
              <Play className="w-4 h-4 md:w-5 md:h-5 fill-current" />
              {t("hero_watch")}
            </Link>
            <Link
              to={infoPath}
              data-tv-nav="main"
              tabIndex={0}
              className="inline-flex items-center gap-2.5 px-5 md:px-7 py-3 md:py-3.5 rounded-full border border-white/15 bg-white/[0.08] backdrop-blur-2xl hover:bg-white/[0.15] hover:border-accent/60 hover:scale-[1.03] transition-all duration-300 text-sm md:text-base focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <Info className="w-4 h-4 md:w-5 md:h-5" />
              {t("hero_info")}
            </Link>
          </div>
        </div>
      </div>

      {/* Slide Indicators */}
      <div className="absolute bottom-6 end-4 z-10 flex gap-2">
        {pool.map((_, i) => (
          <button
            key={i}
            onClick={() => setIndex(i)}
            className={`h-1 rounded-full transition-all duration-500 ${
              i === index ? "w-8 bg-accent" : "w-3 bg-foreground/20"
            }`}
          />
        ))}
      </div>
    </section>
  );
};
