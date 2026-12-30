import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useSearchParams, useNavigate } from "react-router-dom";
import { VideoPlayer, VideoPlayerRef } from "@/components/player/VideoPlayer";
import { NextEpisodeOverlay } from "@/components/player/NextEpisodeOverlay";
import { IMG, getMovieDetails, getSeriesDetails, getSeasonDetails, TMDBMovie, TMDBSeries, TMDBSeason } from "@/services/tmdb";
import { useLanguage } from "@/context/LanguageContext";
import { tmdbLang } from "@/services/i18n";
import { SEO } from "@/components/SEO";
import { ArrowLeft, ChevronLeft, ChevronRight, Loader2, ShieldCheck } from "lucide-react";
import { ensureKabyleFilms, ensureKabyleSeries, getKabyleEntry } from "@/services/customContent";
import { useAuth } from "@/context/AuthContext";
import { upsertWatchEntry } from "@/services/watchHistory";
import { usePlayerServers } from "@/hooks/usePlayerServers";
import { getPlayerSourceIndex, isPrivateStreamServer } from "@/services/playerServers";

export default function Player() {
  const { type, id } = useParams<{ type: string; id: string }>();
  const [params] = useSearchParams();
  const { lang } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isMovie = type === "movie";
  const { servers: playerServers } = usePlayerServers(isMovie ? "movie" : "tv");
  const videoPlayerRef = useRef<VideoPlayerRef>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout>>();
  const [meta, setMeta] = useState<{ title: string; imdb_id: string; poster?: string; backdrop?: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [seasonData, setSeasonData] = useState<TMDBSeason | null>(null);
  const [showControls, setShowControls] = useState(true);
  const [kabyleReady, setKabyleReady] = useState(false);
  const [showNextOverlay, setShowNextOverlay] = useState(false);

  const season = params.get("s") ? Number(params.get("s")) : undefined;
  const episode = params.get("e") ? Number(params.get("e")) : undefined;

  useEffect(() => {
    let canceled = false;
    Promise.all([ensureKabyleFilms(), ensureKabyleSeries()])
      .then(() => { if (!canceled) setKabyleReady(true); })
      .catch(() => {});
    return () => { canceled = true; };
  }, []);

  const customEntry = useMemo(() => {
    if (!id) return undefined;
    if (id.startsWith("m-") || id.startsWith("s-")) {
      return getKabyleEntry(id);
    }
    return undefined;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, kabyleReady]);
  const customUrl = useMemo(() => {
    if (!customEntry) return undefined;
    const entryVideoUrl = (customEntry as any).videoUrl;
    if (!isMovie && episode && (customEntry as any).episodes) {
      const ep = (customEntry as any).episodes.find((e: any) => e.id === episode);
      return ep?.videoUrl || entryVideoUrl;
    }
    return entryVideoUrl;
  }, [customEntry, isMovie, episode]);
  const initialSourceIndex = useMemo(() => {
    if (customUrl) return 0;
    return getPlayerSourceIndex(playerServers, params);
  }, [params, customUrl, playerServers]);
  const [activeSourceIndex, setActiveSourceIndex] = useState(initialSourceIndex);

  useEffect(() => {
    setActiveSourceIndex(initialSourceIndex);
  }, [initialSourceIndex]);

  useEffect(() => {
    if (!id) return;
    if (customEntry) {
      setMeta({ title: customEntry.title, imdb_id: "", poster: customEntry.thumbnail, backdrop: customEntry.thumbnail });
      setLoading(false);
      return;
    }
    setLoading(true);
    const fetcher = isMovie ? getMovieDetails : getSeriesDetails;
    fetcher(id, tmdbLang(lang))
      .then((data: TMDBMovie | TMDBSeries) => {
        setMeta({
          title: (data as any).title || (data as any).name || "",
          imdb_id: (data as any).imdb_id || (data as any).external_ids?.imdb_id || "",
          poster: (data as any).poster_path,
          backdrop: (data as any).backdrop_path,
        });
      })
      .catch(() => {
        setMeta({ title: "", imdb_id: "" });
      })
      .finally(() => setLoading(false));
  }, [id, isMovie, lang, customEntry]);

  useEffect(() => {
    if (!id || isMovie || !season) return;
    getSeasonDetails(id, season, tmdbLang(lang))
      .then(setSeasonData)
      .catch(() => setSeasonData({ episodes: [] } as any));
  }, [id, isMovie, season, lang]);

  const restartHideTimer = () => {
    setShowControls(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => setShowControls(false), 2000);
  };

  useEffect(() => {
    if (!loading) {
      hideTimerRef.current = setTimeout(() => setShowControls(false), 2000);
    }
    return () => { if (hideTimerRef.current) clearTimeout(hideTimerRef.current); };
  }, [loading]);

  useEffect(() => {
    const onActivity = () => restartHideTimer();
    document.addEventListener("mousemove", onActivity);
    document.addEventListener("touchstart", onActivity);
    return () => {
      document.removeEventListener("mousemove", onActivity);
      document.removeEventListener("touchstart", onActivity);
    };
  }, []);

  useEffect(() => {
    try { (screen.orientation as any)?.lock?.("landscape")?.catch(() => {}); } catch {}
    return () => { try { (screen.orientation as any)?.unlock?.(); } catch {} };
  }, []);

  const goToEpisode_ = (s: number, e: number) => {
    setShowNextOverlay(false);
    const serverKey = playerServers[activeSourceIndex]?.server_key || playerServers[0]?.server_key || "bnkhub";
    navigate(`/player/tv/${id}?s=${s}&e=${e}&server=${encodeURIComponent(serverKey)}`);
  };

  const totalEps = seasonData?.episodes?.length || 0;
  const hasPrev = !isMovie && season !== undefined && episode !== undefined && (season > 1 || episode > 1);
  const hasNext = !isMovie && season !== undefined && episode !== undefined && (episode < totalEps);

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black flex items-center justify-center z-50">
        <Loader2 className="w-10 h-10 text-accent animate-spin" />
      </div>
    );
  }

  const saveHistory = (sourceLabel: string, progress?: number, duration?: number) => {
    if (!meta) return;
    const sid = sourceLabel.split(" ")[0];
    upsertWatchEntry(user?.id || "guest", {
      tmdb_id: Number(id),
      media_type: isMovie ? "movie" : "tv",
      title: meta.title,
      poster_path: meta.poster,
      backdrop_path: meta.backdrop,
      season_number: season ?? null,
      episode_number: episode ?? null,
      source_id: sid,
      progress_seconds: progress,
      duration_seconds: duration,
    }).catch(() => {});
  };

  const goBack = () => {
    if (hasPrev) {
      if (episode! > 1) goToEpisode_(season!, episode! - 1);
      else goToEpisode_(season! - 1, totalEps);
    }
  };

  const goForward = () => {
    if (hasNext) {
      goToEpisode_(season!, episode! + 1);
    }
  };

  const activeServer = playerServers[activeSourceIndex];
  const isDirectCustomMedia = Boolean(
    customUrl && /\.(mp4|mkv|webm|mov|m4v|m3u8)(?:[?#].*)?$/i.test(customUrl)
  );
  const isPrivateStreamActive = isDirectCustomMedia || (!customUrl && isPrivateStreamServer(activeServer));
  const nextEpisodeObj =
    !isMovie && hasNext && seasonData?.episodes
      ? seasonData.episodes.find((ep) => ep.episode_number === (episode || 1) + 1)
      : undefined;

  return (
    <>
      <SEO title={meta?.title || "Player"} noindex />
      <div className="fixed inset-0 bg-black z-50 flex flex-col">
        {!isPrivateStreamActive && (
        <div className={`absolute top-0 left-0 right-0 z-40 flex items-center gap-3 p-3 bg-gradient-to-b from-black/80 to-transparent transition-opacity duration-500 ${showControls ? "opacity-100" : "opacity-0 pointer-events-none"}`}>
          <button
            onClick={() => navigate(isMovie ? `/movie/${id}` : `/series/${id}`)}
            className="w-9 h-9 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center hover:bg-white/20 transition-colors shrink-0"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>
          {meta?.title && (
            <span className="text-sm font-bold text-white truncate">{meta.title}</span>
          )}
          {!isMovie && season !== undefined && episode !== undefined && (
            <div className="flex items-center gap-2">
              <button
                onClick={goBack}
                disabled={!hasPrev}
                className="w-9 h-9 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center hover:bg-white/20 transition-colors disabled:opacity-20 shrink-0"
              >
                <ChevronLeft className="w-5 h-5 text-white" />
              </button>
              <span className="text-xs font-bold text-white/80 whitespace-nowrap">S{season} E{episode}</span>
              <button
                onClick={goForward}
                disabled={!hasNext}
                className="w-9 h-9 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center hover:bg-white/20 transition-colors disabled:opacity-20 shrink-0"
              >
                <ChevronRight className="w-5 h-5 text-white" />
              </button>
            </div>
          )}
          <img src="/logo.png" alt="BNKhub" className="h-5 sm:h-7 w-auto opacity-25 ms-2" />
          <a
            href="https://adguard.com/en/download.html"
            target="_blank"
            rel="noopener noreferrer"
            title="تنزيل AdGuard من الموقع الرسمي؛ التثبيت يتطلب تأكيدك"
            aria-label="فتح صفحة تنزيل AdGuard الرسمية"
            className="ms-auto inline-flex h-9 items-center gap-2 rounded-full bg-white/10 px-3 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20"
          >
            <ShieldCheck className="h-4 w-4" />
            <span className="hidden sm:inline">AdGuard</span>
          </a>
        </div>
        )}

        <div className="flex-1 relative overflow-hidden">
          <VideoPlayer
            ref={videoPlayerRef}
            imdb_id={meta?.imdb_id || ""}
            tmdb_id={customUrl ? id : Number(id)}
            type={isMovie ? "movie" : "tv"}
            season={season}
            episode={episode}
            title={meta?.title}
            poster={
              meta?.backdrop
                ? IMG.backdrop(meta.backdrop, "w1280") || undefined
                : meta?.poster
                  ? IMG.poster(meta.poster, "w780") || undefined
                  : undefined
            }
            customUrl={customUrl}
            initialSourceIndex={initialSourceIndex}
            episodes={seasonData?.episodes}
            onSelectEpisode={(ep) => goToEpisode_(season || 1, ep)}
            onPrevEpisode={goBack}
            onNextEpisode={goForward}
            hasPrevEpisode={hasPrev}
            hasNextEpisode={hasNext}
            autoStart={true}
            fullscreen={true}
            onExit={() => navigate(isMovie ? `/movie/${id}` : `/series/${id}`)}
            onPlayStart={(i, label) => {
              setActiveSourceIndex(i);
              saveHistory(label);
            }}
            onSourceChange={(i, label) => {
              setActiveSourceIndex(i);
              saveHistory(label);
            }}
            onCompleted={() => {
              if (hasNext) setShowNextOverlay(true);
            }}
            onProgress={(seconds, duration) => {
              const server = playerServers[activeSourceIndex];
              const label = server ? `S${activeSourceIndex + 1} · ${server.name}` : "S1";
              saveHistory(label, seconds, duration);
            }}
          />
        </div>

        {showNextOverlay && nextEpisodeObj && season !== undefined && (
          <NextEpisodeOverlay
            nextEpisodeTitle={nextEpisodeObj.name || `Episode ${nextEpisodeObj.episode_number}`}
            nextEpisodeNumber={nextEpisodeObj.episode_number}
            seasonNumber={season}
            seriesName={meta?.title || ""}
            stillPath={nextEpisodeObj.still_path ? IMG.backdrop(nextEpisodeObj.still_path, "w780") : undefined}
            onPlay={goForward}
            onCancel={() => setShowNextOverlay(false)}
          />
        )}

      </div>
    </>
  );
}
