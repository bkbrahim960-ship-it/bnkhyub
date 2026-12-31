import React, { useCallback, useEffect, useId, useRef } from "react";
import { Link } from "react-router-dom";
import { Play } from "lucide-react";
import { IMG } from "@/services/tmdb";
import { useAmbient } from "@/context/AmbientContext";

interface Props {
  id: string | number;
  title: string;
  posterPath: string | null;
  type?: "movie" | "tv";
  year?: string;
  rating?: number;
  customUrl?: string;
  className?: string;
}

export const LandscapeMovieCard = ({
  id,
  title,
  posterPath,
  type = "movie",
  year,
  customUrl,
  className,
}: Props) => {
  const poster = IMG.poster(posterPath, "w500");
  const posterPreview = IMG.poster(posterPath, "w342") || poster;
  const playPath = `/${type === "tv" ? "series" : "movie"}/${id}`;
  const finalPath = customUrl ? `${playPath}?video_url=${encodeURIComponent(customUrl)}` : playPath;

  const { previewAmbient, setAmbientBase } = useAmbient();
  const previewOwner = useId();
  const hoverTimer = useRef<number | null>(null);

  const clearHoverTimer = () => {
    if (hoverTimer.current !== null) {
      window.clearTimeout(hoverTimer.current);
      hoverTimer.current = null;
    }
  };

  const handleActive = useCallback(() => {
    if (!posterPreview) return;
    clearHoverTimer();
    hoverTimer.current = window.setTimeout(() => {
      hoverTimer.current = null;
      previewAmbient(posterPreview, previewOwner);
    }, 90);
  }, [posterPreview, previewAmbient, previewOwner]);

  const handleLeave = useCallback(() => {
    clearHoverTimer();
    previewAmbient(null, previewOwner);
  }, [previewAmbient, previewOwner]);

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

  return (
    <div
      className={`snap-start shrink-0 w-[200px] sm:w-[220px] md:w-[240px] ${className}`}
      onMouseEnter={handleActive}
      onMouseLeave={handleLeave}
      onFocus={handleActive}
      onBlur={handleLeave}
      onTouchStart={handleActive}
      onTouchEnd={handleLeave}
      onTouchCancel={handleLeave}
    >
      <Link
        to={finalPath}
        onClick={commitAmbient}
        className="group relative block transition-all duration-300 ease-out hover:scale-[1.04] focus:outline-none"
      >
        <div className="relative aspect-[2/3] rounded-xl overflow-hidden bg-surface-card border border-white/[0.08] group-hover:border-accent/80 group-hover:ring-2 group-hover:ring-accent/70 group-hover:shadow-[0_16px_36px_-10px_hsl(var(--accent)/0.45)] transition-all duration-300">
          {poster ? (
            <img
              src={poster}
              alt={title}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-surface-elevated text-muted-foreground p-6 text-center font-display">
              {title}
            </div>
          )}

          {/* Clean TV-app Bottom Scrim */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />

          {/* Top Type Pill */}
          <div className="absolute top-2.5 start-2.5">
            <span className="backdrop-blur-md bg-black/55 text-accent text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-accent/35">
              {year || (type === "tv" ? "مسلسل" : "فيلم")}
            </span>
          </div>

          {/* Play Button Overlay */}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 bg-black/25">
            <div className="w-12 h-12 rounded-full bg-accent/90 backdrop-blur-md border border-white/25 text-white flex items-center justify-center shadow-[0_0_26px_hsl(var(--accent)/0.6)] scale-90 group-hover:scale-100 transition-transform duration-300">
              <Play className="w-5 h-5 fill-current ms-0.5" />
            </div>
          </div>

          {/* Movie/Series Title at Bottom */}
          <div className="absolute bottom-0 left-0 right-0 p-3.5">
            <h3 className="font-body font-semibold text-sm text-white line-clamp-1 group-hover:text-accent transition-colors duration-200">
              {title}
            </h3>
            <p className="text-[11px] text-white/65 mt-0.5">
              {year ? `${year} · ` : ""}{type === "tv" ? "مسلسل" : "فيلم"}
            </p>
          </div>
        </div>
      </Link>
    </div>
  );
};
