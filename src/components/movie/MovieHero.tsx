/**
 * BNKhub — Hero rotatif de la page d'accueil (auto-rotate 8s).
 * Supports both static backdrops and video backgrounds with autoplay.
 */
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Play, Info } from "lucide-react";
import { IMG, TMDBMovie, TMDBSeries } from "@/services/tmdb";
import { useLanguage } from "@/context/LanguageContext";
import { MovieLogo } from "@/components/ui/MovieLogo";
import { useIsDesktopOrTV } from "@/hooks/useIsDesktopOrTV";

interface Props {
  items: (TMDBMovie | TMDBSeries)[];
}

export const MovieHero = ({ items }: Props) => {
  const { t } = useLanguage();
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



  if (pool.length === 0) {
    return <div className="h-[52vh] md:h-[54vh] bg-surface-secondary shimmer-gold" />;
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
      className="relative h-[52vh] md:h-[52vh] lg:h-[54vh] min-h-[320px] md:min-h-[360px] max-h-[480px] w-full overflow-hidden group"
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
      


      {/* Content — Positioned low and clear on mobile (pb-14) */}
      <div className="absolute inset-x-0 bottom-0 z-20 container pb-12 md:pb-8 lg:pb-10">
        <div key={movie.id} className="max-w-xl md:max-w-2xl animate-fade-slide-up">
          <span className="inline-block px-2.5 py-0.5 mb-2 text-[10px] md:text-xs uppercase tracking-[0.2em] rounded-full border border-accent-subtle text-accent bg-accent/5 backdrop-blur">
            ★ {movie.vote_average.toFixed(1)}  ·  {(movie.release_date || (movie as any).first_air_date)?.slice(0, 4)}
          </span>

          <div className="mb-2.5 md:mb-3.5">
            <MovieLogo 
              id={movie.id} 
              type={isTV ? "tv" : "movie"} 
              title={movie.title || (movie as any).name} 
              className="h-9 md:h-12 lg:h-14 max-w-xs md:max-w-sm" 
              textClassName="text-lg md:text-2xl lg:text-3xl text-gradient-accent" 
            />
          </div>

          <p className="text-foreground/90 text-xs md:text-sm leading-relaxed max-w-lg mb-4 md:mb-5 line-clamp-2 md:line-clamp-3 font-medium">
            {movie.overview}
          </p>

          <div className="flex items-center gap-2.5">
            <Link
              to={watchPath}
              data-tv-nav="primary"
              tabIndex={0}
              className="inline-flex items-center gap-2 bg-white text-black font-bold px-4 md:px-5 py-2 md:py-2.5 rounded-full shadow-lg hover:bg-gray-200 hover:scale-[1.04] active:scale-[0.98] transition-all duration-300 text-xs md:text-sm focus:outline-none focus-visible:ring-4 focus-visible:ring-white/60"
            >
              <Play className="w-3.5 h-3.5 md:w-4 md:h-4 fill-current" />
              {t("hero_watch")}
            </Link>
            <Link
              to={infoPath}
              data-tv-nav="main"
              tabIndex={0}
              className="inline-flex items-center gap-2 px-4 md:px-5 py-2 md:py-2.5 rounded-full border border-white/15 bg-white/[0.08] backdrop-blur-2xl hover:bg-white/[0.15] hover:border-accent/60 hover:scale-[1.03] transition-all duration-300 text-xs md:text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <Info className="w-3.5 h-3.5 md:w-4 md:h-4" />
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
