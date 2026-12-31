/**
 * BNKhub — Hero de la page d'accueil.
 * Scène plein cadre (backdrop du film affiché, sans rotation automatique) qui se
 * dissout progressivement dans le fond ambiant (même teinte que le poster) :
 * aucune coupure visible entre le hero et le contenu.
 */
import { useEffect, useRef, useState } from "react";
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

interface HeroSlide {
  id: number;
  img: string | null;
}

export const MovieHero = ({ items }: Props) => {
  const { t } = useLanguage();
  const { setAmbientBase } = useAmbient();
  const isDesktopOrTV = useIsDesktopOrTV();
  const [index, setIndex] = useState(0);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);
  const [previous, setPrevious] = useState<HeroSlide | null>(null);
  const shownRef = useRef<HeroSlide | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const pool = items;

  const MIN_SWIPE_DISTANCE = 50;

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

  // Sécurise l'index si la liste change de taille
  useEffect(() => {
    if (pool.length > 0 && index >= pool.length) setIndex(0);
  }, [pool.length, index]);

  // Rotation naturelle du hero : changement doux toutes les 9 secondes,
  // tout en conservant le contrôle manuel par les points et le swipe.
  useEffect(() => {
    if (pool.length < 2) return;
    const timer = window.setInterval(() => {
      setIndex((i) => (i + 1) % pool.length);
    }, 9000);
    return () => window.clearInterval(timer);
  }, [pool.length]);

  // Le fond ambiant reprend exactement l'image affichée dans le hero
  useEffect(() => {
    const current = pool[index] ?? pool[0];
    if (!current) {
      setAmbientBase(null);
      return;
    }
    const backdrop = IMG.backdrop(current.backdrop_path, "w1280");
    setAmbientBase(backdrop || null);
  }, [pool, index, setAmbientBase]);

  const current = pool[index];
  const slide: HeroSlide | null = current
    ? { id: current.id, img: IMG.backdrop(current.backdrop_path, "w1280") }
    : null;

  // Fondu enchaîné : l'ancienne image reste dessous le temps que la nouvelle apparaisse
  useEffect(() => {
    if (!slide) return;
    const last = shownRef.current;
    if (last && (last.id !== slide.id || last.img !== slide.img)) {
      setPrevious(last);
      if (fadeTimerRef.current !== null) window.clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = window.setTimeout(() => {
        setPrevious(null);
        fadeTimerRef.current = null;
      }, 1000);
    }
    shownRef.current = slide;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id, current?.backdrop_path]);

  useEffect(() => {
    return () => {
      if (fadeTimerRef.current !== null) window.clearTimeout(fadeTimerRef.current);
    };
  }, []);

  if (pool.length === 0 || !current) {
    return (
      <section className="hero-section relative h-[68vh] md:h-[78vh] min-h-[420px] md:min-h-[520px] w-full">
        <div className="hero-stage">
          <div className="h-full w-full bg-surface-secondary shimmer-gold" />
        </div>
      </section>
    );
  }

  const movie = current;
  const isTV = !!(movie as any).name;
  const playSuffix = isDesktopOrTV ? "?play=1" : "";
  const watchPath = isTV ? `/series/${movie.id}${playSuffix}` : `/movie/${movie.id}${playSuffix}`;
  const infoPath = isTV ? `/series/${movie.id}` : `/movie/${movie.id}`;

  return (
    <section
      className="hero-section relative h-[68vh] md:h-[78vh] lg:h-[82vh] min-h-[420px] md:min-h-[520px] max-h-[820px] w-full group"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Scène : image + voiles, masqués ensemble en fondu vers le fond ambiant */}
      <div className="hero-stage" aria-hidden="true">
        {previous?.img && previous.id !== movie.id && (
          <div key={`prev-${previous.id}`} className="hero-media hero-media--static">
            <img src={previous.img} alt="" loading="eager" decoding="async" />
          </div>
        )}
        <div key={movie.id} className="hero-media">
          {slide?.img && (
            <img src={slide.img} alt="" loading="eager" decoding="async" />
          )}
        </div>

        {/* Voiles de lisibilité (inclus dans la scène → ils se fondent avec l'image) */}
        <div className="hero-scrim-top" />
        <div className="hero-scrim-side" />
        <div className="hero-scrim-bottom" />
      </div>

      {/* Contenu */}
      <div className="absolute inset-x-0 bottom-0 z-20 container pb-16 md:pb-16 lg:pb-20">
        <div key={movie.id} className="max-w-2xl md:max-w-3xl animate-fade-slide-up">
          <span className="inline-block px-3 py-1 mb-3 text-[10px] md:text-xs uppercase tracking-[0.2em] rounded-full border border-white/15 text-white/90 bg-white/[0.06] backdrop-blur">
            ★ {movie.vote_average.toFixed(1)}  ·  {(((movie as any).release_date || (movie as any).first_air_date)?.slice(0, 4))}
          </span>

          <div className="mb-3.5 md:mb-6">
            <MovieLogo
              id={movie.id}
              type={isTV ? "tv" : "movie"}
              title={(movie as any).title || (movie as any).name}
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
              className="inline-flex items-center gap-2.5 bg-white text-black font-bold px-6 md:px-8 py-3 md:py-3.5 rounded-full shadow-lg hover:bg-gray-200 hover:scale-[1.03] active:scale-[0.99] transition-transform duration-200 text-sm md:text-base focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              <Play className="w-4 h-4 md:w-5 md:h-5 fill-current" />
              {t("hero_watch")}
            </Link>
            <Link
              to={infoPath}
              data-tv-nav="main"
              tabIndex={0}
              className="inline-flex items-center gap-2.5 px-5 md:px-7 py-3 md:py-3.5 rounded-full border border-white/15 bg-white/[0.08] backdrop-blur-md hover:bg-white/[0.15] hover:border-white/30 hover:scale-[1.03] transition-all duration-200 text-sm md:text-base focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <Info className="w-4 h-4 md:w-5 md:h-5" />
              {t("hero_info")}
            </Link>
          </div>
        </div>
      </div>

      {/* Indicateurs (navigation manuelle uniquement, pas de minuterie) */}
      {pool.length > 1 && (
        <div className="absolute bottom-6 end-4 z-10 flex gap-2">
          {pool.map((m, i) => (
            <button
              key={m.id}
              type="button"
              aria-label={`Slide ${i + 1}`}
              onClick={() => setIndex(i)}
              className={`h-1 rounded-full transition-all duration-300 ${
                i === index ? "w-8 bg-white" : "w-3 bg-white/30 hover:bg-white/50"
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
};
