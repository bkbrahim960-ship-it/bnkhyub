import React, { memo, useState } from "react";
import { Link } from "react-router-dom";
import { Play, Star } from "lucide-react";
import { IMG } from "@/services/tmdb";
import { MovieLogo } from "@/components/ui/MovieLogo";

interface Props {
  id: string | number;
  title: string;
  posterPath: string | null;
  backdropPath?: string | null;
  year?: string;
  rating?: number;
  type?: "movie" | "tv";
  customUrl?: string;
  index?: number;
}

export const SceneMovieCard = memo(({
  id,
  title,
  posterPath,
  backdropPath,
  year,
  rating,
  type = "movie",
  customUrl,
  index = 0,
}: Props) => {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const backdrop = IMG.backdrop(backdropPath, "w780") || IMG.poster(posterPath, "w342");
  const playPath = `/${type === "tv" ? "series" : "movie"}/${id}`;
  const finalPath = customUrl ? `${playPath}?video_url=${encodeURIComponent(customUrl)}` : playPath;

  const handleMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect) return;
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    setTilt({ rx: (0.5 - py) * 9, ry: (px - 0.5) * 11 });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0 });

  return (
    <Link
      to={finalPath}
      className="scene-card-link scene-card-enter group block snap-start w-full"
      style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
      onMouseLeave={resetTilt}
    >
      <div
        className="scene-card scene-glass-frame relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-white/[0.10] bg-white/[0.04] transition-[transform,border-color] duration-300 ease-out group-hover:border-white/40"
        style={{
          transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateZ(${tilt.rx || tilt.ry ? 14 : 0}px) scale3d(1.035,1.035,1.035)`,
          transformStyle: "preserve-3d",
        }}
        onMouseMove={handleMove}
      >
        {backdrop ? (
          <img
            src={backdrop}
            alt={title}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.06]"
          />
        ) : (
          <div className="h-full w-full bg-white/[0.06]" />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-black/5" />
        <div className="absolute inset-x-0 top-0 h-[55%] bg-gradient-to-b from-black/25 to-transparent" />
        {/* انعكاس زجاجي متحرك عند التحويم */}
        <div className="pointer-events-none absolute inset-y-0 -left-[70%] z-[5] w-[55%] -skew-x-[18deg] bg-gradient-to-r from-transparent via-white/[0.14] to-transparent transition-transform duration-1000 ease-out group-hover:translate-x-[300%]" />
        <div className="absolute bottom-5 left-3 z-10 max-w-[68%] drop-shadow-[0_3px_8px_rgba(0,0,0,.72)]">
          <MovieLogo
            id={Number(id) || 0}
            type={type}
            title={title}
            className="h-7 sm:h-9 md:h-10 max-w-full"
            textClassName="text-sm sm:text-base md:text-lg font-bold text-white"
          />
        </div>

        {typeof rating === "number" && rating > 0 && (
          <div className="absolute right-2 top-2 z-10 flex items-center gap-1 rounded-full border border-white/10 bg-black/55 px-2 py-1 backdrop-blur-md">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
            <span className="text-[10px] font-bold text-white">{rating.toFixed(1)}</span>
          </div>
        )}

        <div className="absolute bottom-2 right-3 z-10">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/30 bg-white/90 text-black opacity-0 transition-all duration-300 group-hover:opacity-100 group-hover:scale-100 scale-75">
            <Play className="ml-0.5 h-4 w-4 fill-current" />
          </div>
        </div>
      </div>
    </Link>
  );
});
