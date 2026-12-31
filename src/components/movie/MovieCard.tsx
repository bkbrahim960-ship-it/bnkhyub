import React, { useState, memo, useRef, useEffect, useCallback, useId } from "react";
import { Link } from "react-router-dom";
import { Star, Play, List, Share2 } from "lucide-react";
import { IMG } from "@/services/tmdb";
import { useAmbient } from "@/context/AmbientContext";
import { useLanguage } from "@/context/LanguageContext";
import { FavoriteButton } from "./FavoriteButton";

interface Props {
  id: string | number;
  title: string;
  posterPath: string | null;
  year?: string;
  rating?: number;
  type?: "movie" | "tv";
  className?: string;
  customUrl?: string;
}

export const MovieCard = memo(({ id, title, posterPath, year, rating, type = "movie", className = "", customUrl }: Props) => {
  const [loaded, setLoaded] = useState(false);
  const [isContextMenuOpen, setIsContextMenuOpen] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const longPressTimer = useRef<number | null>(null);
  const contextMenuRef = useRef<HTMLDivElement>(null);
  const { previewAmbient, setAmbientBase } = useAmbient();
  const previewOwner = useId();
  const hoverTimer = useRef<number | null>(null);
  const { lang, t, dir } = useLanguage();

  // Responsive poster: smaller on mobile, larger on desktop
  const posterSm = IMG.poster(posterPath, "w185");
  const posterMd = IMG.poster(posterPath, "w342");
  const poster = posterMd;
  const posterPreview = posterMd || posterSm;

  const isCustomEntry = typeof id === "string" && (id.startsWith("m-") || id.startsWith("s-"));
  const playPath = isCustomEntry
    ? `/movie/${id}`
    : `/${type === "tv" ? "series" : "movie"}/${id}`;
  const finalPath = customUrl ? `${playPath}?video_url=${encodeURIComponent(customUrl)}` : playPath;

  const clearHoverTimer = () => {
    if (hoverTimer.current !== null) {
      window.clearTimeout(hoverTimer.current);
      hoverTimer.current = null;
    }
  };

  // Survol : léger délai pour ne pas déclencher l'extraction au moindre passage
  const handleActive = useCallback(() => {
    if (!posterPreview) return;
    clearHoverTimer();
    hoverTimer.current = window.setTimeout(() => {
      hoverTimer.current = null;
      previewAmbient(posterPreview, previewOwner);
    }, 90);
  }, [posterPreview, previewAmbient, previewOwner]);

  const previewPosterNow = useCallback(() => {
    if (!posterPreview) return;
    clearHoverTimer();
    previewAmbient(posterPreview, previewOwner);
  }, [posterPreview, previewAmbient, previewOwner]);

  const handleLeave = useCallback(() => {
    clearHoverTimer();
    previewAmbient(null, previewOwner);
  }, [previewAmbient, previewOwner]);

  // Clic : le fond garde les couleurs du poster pendant la navigation
  const commitAmbient = useCallback(() => {
    clearHoverTimer();
    if (posterPreview) setAmbientBase(posterPreview);
    previewAmbient(null, previewOwner);
  }, [posterPreview, setAmbientBase, previewAmbient, previewOwner]);

  useEffect(() => {
    return () => {
      clearHoverTimer();
      previewAmbient(null, previewOwner);
    };
  }, [previewAmbient, previewOwner]);

  const handlePressStart = () => {
    setIsPressed(true);
    if (posterPreview) previewPosterNow();
    longPressTimer.current = window.setTimeout(() => {
      setIsContextMenuOpen(true);
    }, 500);
  };

  const handlePressEnd = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
    setIsPressed(false);
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsContextMenuOpen(true);
  };

  const closeContextMenu = () => {
    setIsContextMenuOpen(false);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (contextMenuRef.current && !contextMenuRef.current.contains(event.target as Node)) {
        setIsContextMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <div
      className={`relative block shrink-0 w-[100px] sm:w-[130px] md:w-[145px] lg:w-[155px] xl:w-[165px] 2xl:w-[175px] transition-all duration-300 ${className}`}
      onMouseEnter={handleActive}
      onMouseLeave={handleLeave}
      onFocus={handleActive}
      onBlur={handleLeave}
      onTouchStart={handleActive}
      onTouchEnd={handleLeave}
      onTouchCancel={handleLeave}
      onContextMenu={handleContextMenu}
    >
      <Link
        to={finalPath}
        className="group relative block focus:outline-none"
        onClick={commitAmbient}
        onMouseDown={handlePressStart}
        onMouseUp={handlePressEnd}
        onMouseLeave={handlePressEnd}
        onTouchStart={handlePressStart}
        onTouchEnd={handlePressEnd}
      >
        {/* Poster Container (TV-app style: clean rounded-xl, crisp accent focus ring, subtle scale) */}
        <div
          className={`relative aspect-[2/3] rounded-xl overflow-hidden bg-surface-card border border-white/[0.07] transition-all duration-300 ease-out group group-hover:scale-[1.045] group-hover:border-accent/80 group-hover:ring-2 group-hover:ring-accent/70 group-hover:shadow-[0_14px_34px_-10px_hsl(var(--accent)/0.45)] group-focus-visible:scale-[1.045] group-focus-visible:ring-2 group-focus-visible:ring-accent ${
            isPressed ? "scale-95" : ""
          }`}
        >
          {!loaded && <div className="absolute inset-0 bg-white/[0.05] animate-pulse" />}

          {poster ? (
            <img
              src={poster}
              srcSet={posterSm && posterMd ? `${posterSm} 185w, ${posterMd} 342w` : undefined}
              sizes="(max-width: 640px) 100px, (max-width: 1024px) 145px, 175px"
              alt={title}
              loading="lazy"
              decoding="async"
              onLoad={() => setLoaded(true)}
              className={`w-full h-full object-cover transition-all duration-500 ${
                loaded ? "opacity-100" : "opacity-0"
              } group-hover:scale-105`}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-white/5 text-muted-foreground text-[10px] p-2 text-center font-display">
              {title}
            </div>
          )}

          {/* Subtle bottom scrim */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/75 via-black/20 to-transparent opacity-80 group-hover:opacity-100 transition-opacity duration-300" />

          {/* Clean Rating Pill (Top Left, TV-app style) */}
          {typeof rating === "number" && rating > 0 && (
            <div className="absolute top-2 left-2 z-10 flex items-center gap-1 bg-black/65 backdrop-blur-md px-1.5 py-0.5 rounded-full border border-white/10">
              <Star className="w-2.5 h-2.5 text-amber-400 fill-amber-400" />
              <span className="text-[10px] font-bold text-white">
                {rating.toFixed(1)}
              </span>
            </div>
          )}

          {/* Hover Play Overlay (TV-app frosted glass button) */}
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-all duration-300 flex items-center justify-center opacity-0 group-hover:opacity-100">
            <div className="w-11 h-11 rounded-full bg-accent/90 backdrop-blur-md border border-white/25 flex items-center justify-center text-white shadow-[0_0_24px_hsl(var(--accent)/0.6)] scale-90 group-hover:scale-100 transition-transform duration-300">
              <Play className="w-4 h-4 fill-current ms-0.5" />
            </div>
          </div>
        </div>

        {/* Title and Info Below the Card (TV-app clean metadata) */}
        <div className="mt-2.5 px-0.5">
          <h3 className="font-body font-semibold text-[11px] sm:text-xs text-foreground/95 line-clamp-1 mb-0.5 transition-colors duration-200 group-hover:text-accent">
            {title}
          </h3>
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
            {year && <span>{year}</span>}
            {year && <span className="opacity-40">·</span>}
            <span className="text-accent/90 font-semibold">
              {type === "movie" ? t("card_type_movie") : t("card_type_series")}
            </span>
          </div>
        </div>
      </Link>

      {/* Context Menu (Long Press/Right Click) */}
      {isContextMenuOpen && (
        <div
          ref={contextMenuRef}
          dir={dir}
          className="absolute -top-2 left-1/2 -translate-x-1/2 z-50 w-48 bg-surface-elevated border border-border/60 rounded-xl shadow-2xl backdrop-blur-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        >
          {/* Menu Header */}
          <div className="px-3 py-2 border-b border-border/40">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">
              {t("card_context_title")}
            </p>
          </div>

          {/* Menu Items */}
          <div className="py-1">
            {/* Watch Now */}
            <Link
              to={finalPath}
              onClick={closeContextMenu}
              className="flex items-center gap-3 px-3 py-2 hover:bg-accent/10 transition-colors cursor-pointer group"
            >
              <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center text-accent group-hover:bg-accent group-hover:text-white transition-colors">
                <Play className="w-4 h-4 fill-current" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">
                  {t("card_context_watch")}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {t("card_context_watch_desc")}
                </p>
              </div>
            </Link>

            {/* Add to Watch Later */}
            <div
              onClick={closeContextMenu}
              className="flex items-center gap-3 px-3 py-2 hover:bg-accent/10 transition-colors cursor-pointer group"
            >
              <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center text-accent group-hover:bg-accent group-hover:text-white transition-colors">
                <List className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">
                  {t("card_context_add_list")}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {t("card_context_add_list_desc")}
                </p>
              </div>
            </div>

            {/* Share */}
            <div
              onClick={closeContextMenu}
              className="flex items-center gap-3 px-3 py-2 hover:bg-accent/10 transition-colors cursor-pointer group"
            >
              <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center text-accent group-hover:bg-accent group-hover:text-white transition-colors">
                <Share2 className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">
                  {t("card_context_share")}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {t("card_context_share_desc")}
                </p>
              </div>
            </div>
          </div>

          {/* Close Button */}
          <button
            onClick={closeContextMenu}
            className="w-full px-3 py-2 text-center text-sm font-medium text-muted-foreground hover:text-white hover:bg-red-500/10 transition-colors border-t border-border/40"
          >
            {t("card_context_cancel")}
          </button>
        </div>
      )}
    </div>
  );
});
