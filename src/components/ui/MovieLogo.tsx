import { useState, useEffect, useRef } from "react";
import { IMG } from "@/services/tmdb";

interface Props {
  id: number;
  type: "movie" | "tv";
  title: string;
  className?: string;
  textClassName?: string;
  centered?: boolean;
  eager?: boolean;
}

const API_KEY = import.meta.env.VITE_TMDB_API_KEY || "b4324b67a08420e0a1d85a6c90314211";

export const MovieLogo = ({
  id,
  type,
  title,
  className = "h-8 sm:h-16 md:h-24 lg:h-32",
  textClassName = "text-base sm:text-2xl md:text-4xl lg:text-6xl",
  centered = false,
  eager = false,
}: Props) => {
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [isVisible, setIsVisible] = useState(eager);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (eager) {
      setIsVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" } // Fetch slightly before it enters the screen
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, [eager]);

  useEffect(() => {
    if (!isVisible) return;
    
    let mounted = true;
    setLoading(true);
    const fetchLogo = async () => {
      try {
        const res = await fetch(`https://api.themoviedb.org/3/${type}/${id}/images?api_key=${API_KEY}&include_image_language=en,null,ar,fr`);
        if (!res.ok) throw new Error("Network response was not ok");
        const data = await res.json();
        if (!mounted) return;
        
        if (data.logos && data.logos.length > 0) {
          // Prefer english or null (usually the best quality transparent PNGs)
          const bestLogo = data.logos.find((l: any) => l.iso_639_1 === 'en') || 
                           data.logos.find((l: any) => l.iso_639_1 === null) || 
                           data.logos[0];
          setLogoUrl(IMG.backdrop(bestLogo.file_path, "w500"));
        } else {
          setLogoUrl(null);
        }
      } catch (err) {
        console.error("Failed to fetch logo", err);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchLogo();
    return () => { mounted = false; };
  }, [id, type, isVisible]);

  return (
    <div ref={containerRef} className={`flex items-center w-full ${centered ? "justify-center text-center" : ""} ${className}`}>
      {logoUrl ? (
        <img 
          src={logoUrl} 
          alt={title} 
          className={`max-w-full max-h-full object-contain ${centered ? "object-center" : "object-left"} drop-shadow-[0_3px_8px_rgba(0,0,0,0.72)] filter brightness-110 contrast-125 transition-all duration-700`}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
        />
      ) : (
        <h1 className={`font-display font-bold leading-[1.1] ${textClassName} ${loading ? "opacity-50" : "opacity-100"} transition-opacity duration-500 w-full`}>
          <span className="text-white drop-shadow-[0_3px_8px_rgba(0,0,0,.72)] line-clamp-2">{title}</span>
        </h1>
      )}
    </div>
  );
};
