import { memo, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { SceneMovieCard } from "./SceneMovieCard";
import { ROW_HEADER } from "./rowLayout";
import { TMDBMovie, TMDBSeries } from "@/services/tmdb";

interface Props {
  title: string;
  items: (TMDBMovie | TMDBSeries)[];
  type?: "movie" | "tv";
  loading?: boolean;
}

export const SceneMovieRow = memo(({ title, items, type = "movie", loading }: Props) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (dir: 1 | -1) => {
    scrollRef.current?.scrollBy({ left: dir * scrollRef.current.clientWidth * 0.82, behavior: "smooth" });
  };

  return (
    <section className="scene-row relative py-4 group/row">
      <div className={ROW_HEADER}>
        <h2 className="font-display text-2xl md:text-3xl font-bold text-white">{title}</h2>
        <div className="hidden md:flex gap-2 opacity-0 transition-opacity duration-300 group-hover/row:opacity-100">
          <button onClick={() => scroll(-1)} className="glass-arrow grid h-10 w-10 place-items-center rounded-full" aria-label="Précédent">
            <ChevronLeft className="h-5 w-5 rtl:rotate-180" />
          </button>
          <button onClick={() => scroll(1)} className="glass-arrow grid h-10 w-10 place-items-center rounded-full" aria-label="Suivant">
            <ChevronRight className="h-5 w-5 rtl:rotate-180" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="scrollbar-hide flex w-full snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-5 pt-3 sm:px-5 md:gap-6 md:px-7"
      >
        {loading
          ? Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="scene-card-skeleton shrink-0 snap-start">
                <div className="aspect-[16/9] animate-pulse rounded-xl bg-white/[0.07]" />
              </div>
            ))
          : items.map((item: any, cardIndex: number) => (
              <div key={`${type}-${item.id}`} className="scene-card-skeleton shrink-0 snap-start">
                <SceneMovieCard
                  id={item.id}
                  title={item.title ?? item.name ?? ""}
                  posterPath={item.poster_path}
                  backdropPath={item.backdrop_path}
                  year={(item.release_date ?? item.first_air_date ?? "").slice(0, 4)}
                  rating={item.vote_average}
                  type={type}
                  customUrl={item.video_url}
                  index={cardIndex}
                />
              </div>
            ))}
      </div>
    </section>
  );
});
