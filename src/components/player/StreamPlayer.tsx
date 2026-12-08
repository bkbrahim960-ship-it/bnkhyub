import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Hls from "hls.js";
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Maximize,
  Minimize,
  Volume2,
  VolumeX,
  Captions,
  Settings,
  Server,
  Lock,
  Unlock,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  PictureInPicture2,
  Loader2,
  SkipForward,
  Check,
  RefreshCw,
  Download,
  ListVideo,
  X,
  AudioLines,
  AlertCircle,
  Sparkles,
  ExternalLink,
  CheckCircle2,
  Radio,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { MovieLogo } from "@/components/ui/MovieLogo";
import type { PlayerServer } from "@/services/playerServers";
import {
  getPlayableStreamUrl,
  getPlayableSubtitleUrl,
  subscribeToStreams,
  type StreamSource,
  type StreamSubtitle,
} from "@/services/streamServer";
import { fetchWyzieSubtitles, parseVtt, type VttCue } from "./subtitleUtils";

export interface EpisodeSummary {
  episode_number: number;
  name?: string;
  still_path?: string | null;
  runtime?: number;
}

interface StreamPlayerProps {
  tmdbId: string | number;
  type: "movie" | "tv" | "anime";
  season?: number;
  episode?: number;
  title?: string;
  poster?: string;
  customUrl?: string;
  fallbackServers?: PlayerServer[];
  episodes?: EpisodeSummary[];
  onSelectEpisode?: (epNum: number) => void;
  onPrevEpisode?: () => void;
  onNextEpisode?: () => void;
  hasPrevEpisode?: boolean;
  hasNextEpisode?: boolean;
  onSwitchToIframeServer?: (serverKey: string) => void;
  onProgress?: (seconds: number, duration?: number) => void;
  onCompleted?: () => void;
  onExit?: () => void;
  resumeSeconds?: number;
  autoStart?: boolean;
  fullscreen?: boolean;
}

type ActivePanel = "none" | "sources" | "settings" | "subtitles" | "episodes";
type FitMode = "contain" | "cover" | "fill";

const LABELS = {
  ar: {
    searching: "جاري سحب المصادر من سيرفر BNKhub...",
    stageInit: "جاري تهيئة السيرفر وتحليل العمل...",
    stageScan: "جاري كشط السيرفرات وسحب الروابط",
    stageReady: "جاري تجهيز البث وبدء التشغيل...",
    stepConnect: "الاتصال",
    stepScrape: "كشط السيرفرات",
    stepSelect: "اختيار الجودة",
    stepPlay: "التشغيل",
    buffering: "جاري تحميل البث...",
    sources: "المصادر والسيرفرات",
    subtitles: "الترجمة",
    settings: "الإعدادات والجودة",
    episodes: "الحلقات",
    unlock: "اضغط لفك القفل",
    noSubtitles: "بدون ترجمة",
    quality: "الجودة",
    auto: "تلقائي",
    speed: "سرعة التشغيل",
    audioTrack: "المسار الصوتي",
    videoFit: "ملاءمة الشاشة",
    fitContain: "افتراضي",
    fitCover: "ملء العرض",
    fitFill: "تمديد",
    subSize: "حجم الخط",
    subSync: "تزامن الترجمة",
    skipIntro: "تخطي المقدمة",
    skipOutro: "تخطي النهاية",
    fallbackServers: "سيرفرات المشاهدة الاحتياطية",
    refreshSources: "تحديث المصادر",
    noSourcesTitle: "تعذر العثور على بث مباشر في السيرفر الخاص",
    noSourcesDesc: "يمكنك إعادة المحاولة أو التبديل فوراً لأحد السيرفرات الاحتياطية أدناه.",
    retry: "إعادة البحث",
    downloadDirect: "تحميل الملف",
    switchingFallback: "جاري تجربة مصدر بديل تلقائياً...",
    pausedLabel: "متوقف مؤقتاً",
    episodePrefix: "حلقة",
  },
  fr: {
    searching: "Recherche des flux sur le serveur BNKhub...",
    stageInit: "Initialisation et identification du média...",
    stageScan: "Extraction des serveurs en cours",
    stageReady: "Préparation du lecteur et de la qualité...",
    stepConnect: "Connexion",
    stepScrape: "Extraction",
    stepSelect: "Qualité",
    stepPlay: "Lecture",
    buffering: "Chargement...",
    sources: "Sources & Serveurs",
    subtitles: "Sous-titres",
    settings: "Paramètres & Qualité",
    episodes: "Épisodes",
    unlock: "Appuyer pour déverrouiller",
    noSubtitles: "Désactivés",
    quality: "Qualité",
    auto: "Auto",
    speed: "Vitesse de lecture",
    audioTrack: "Piste audio",
    videoFit: "Format d'image",
    fitContain: "Original",
    fitCover: "Zoom / Remplir",
    fitFill: "Étirer",
    subSize: "Taille du texte",
    subSync: "Synchro sous-titres",
    skipIntro: "Passer l'intro",
    skipOutro: "Passer le générique",
    fallbackServers: "Serveurs externes de secours",
    refreshSources: "Actualiser les sources",
    noSourcesTitle: "Aucun flux direct trouvé sur le serveur privé",
    noSourcesDesc: "Réessayez ou basculez vers un serveur de secours ci-dessous.",
    retry: "Réessayer",
    downloadDirect: "Télécharger",
    switchingFallback: "Basculement automatique vers la source suivante...",
    pausedLabel: "En pause",
    episodePrefix: "Épisode",
  },
  en: {
    searching: "Fetching streams from BNKhub Server...",
    stageInit: "Initializing server & media metadata...",
    stageScan: "Scraping servers & extracting links",
    stageReady: "Preparing stream & best quality...",
    stepConnect: "Connect",
    stepScrape: "Scrape",
    stepSelect: "Quality",
    stepPlay: "Playback",
    buffering: "Buffering...",
    sources: "Sources & Servers",
    subtitles: "Subtitles",
    settings: "Quality & Settings",
    episodes: "Episodes",
    unlock: "Tap to unlock",
    noSubtitles: "Off",
    quality: "Quality",
    auto: "Auto",
    speed: "Playback Speed",
    audioTrack: "Audio Track",
    videoFit: "Aspect Ratio",
    fitContain: "Fit",
    fitCover: "Zoom",
    fitFill: "Stretch",
    subSize: "Subtitle Size",
    subSync: "Subtitle Sync",
    skipIntro: "Skip Intro",
    skipOutro: "Skip Outro",
    fallbackServers: "Backup Embed Servers",
    refreshSources: "Refresh Sources",
    noSourcesTitle: "No direct streams available from private server",
    noSourcesDesc: "You can retry scraping or switch instantly to a backup embed server below.",
    retry: "Retry Scrape",
    downloadDirect: "Download",
    switchingFallback: "Switching to next working source...",
    pausedLabel: "Paused",
    episodePrefix: "Episode",
  },
};

type ProviderScanState = {
  id: string;
  provider: string;
  status: "scanning" | "found" | "empty";
  count: number;
  ms?: number;
};

function sortBrowserFriendlyStreams(list: StreamSource[]): StreamSource[] {
  const typeScore = (t: string) => (t === "hls" ? 3 : t === "mp4" ? 2 : t === "mkv" ? 1 : 0);
  const qScore = (q: string) => {
    const m = String(q || "").match(/(\d{3,4})/);
    return m ? parseInt(m[1], 10) : 600;
  };
  return [...list].sort((a, b) => typeScore(b.type) - typeScore(a.type) || qScore(b.quality) - qScore(a.quality));
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "00:00";
  const total = Math.floor(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export const StreamPlayer: React.FC<StreamPlayerProps> = ({
  tmdbId,
  type,
  season = 1,
  episode = 1,
  title = "",
  poster,
  customUrl,
  fallbackServers = [],
  episodes = [],
  onSelectEpisode,
  onPrevEpisode,
  onNextEpisode,
  hasPrevEpisode = false,
  hasNextEpisode = false,
  onSwitchToIframeServer,
  onProgress,
  onCompleted,
  onExit,
  resumeSeconds = 0,
  autoStart = true,
  fullscreen = true,
}) => {
  const { lang } = useLanguage();
  const L = LABELS[lang === "ar" ? "ar" : lang === "fr" ? "fr" : "en"];
  const isRtl = lang === "ar";

  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout>>();
  const resumeAppliedRef = useRef(false);
  const lastProgressSentRef = useRef(0);

  // Stream discovery state
  const [streams, setStreams] = useState<StreamSource[]>(() =>
    customUrl
      ? [
          {
            name: "BNKhub Direct",
            title: title || "Direct Stream",
            url: customUrl,
            playUrl: customUrl,
            quality: "HD",
            provider: "BNKhub",
            type: /\.m3u8(\?|$)/i.test(customUrl)
              ? "hls"
              : /\.mp4(\?|$)/i.test(customUrl)
                ? "mp4"
                : "mkv",
            subtitles: [],
          },
        ]
      : []
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [scraping, setScraping] = useState(!customUrl);
  const [scrapeDone, setScrapeDone] = useState(Boolean(customUrl));
  const [scrapePercent, setScrapePercent] = useState(customUrl ? 100 : 8);
  const [providerStates, setProviderStates] = useState<ProviderScanState[]>([]);
  const [hasFirstFrame, setHasFirstFrame] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string>("");
  const [scrapeEpoch, setScrapeEpoch] = useState(0);
  const hasPlayedRef = useRef(false);

  // Playback state
  const [started, setStarted] = useState(autoStart);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [fitMode, setFitMode] = useState<FitMode>("contain");
  const [isLocked, setIsLocked] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [activePanel, setActivePanel] = useState<ActivePanel>("none");
  const [seekPreview, setSeekPreview] = useState<{ pct: number; time: number } | null>(null);
  const [seekFeedback, setSeekFeedback] = useState<"-10s" | "+10s" | null>(null);

  // HLS levels & audio tracks
  const [hlsLevels, setHlsLevels] = useState<Array<{ index: number; label: string; height: number }>>([]);
  const [selectedLevel, setSelectedLevel] = useState<number>(-1);
  const [audioTracks, setAudioTracks] = useState<Array<{ index: number; name: string; lang: string }>>([]);
  const [selectedAudioTrack, setSelectedAudioTrack] = useState<number>(0);

  // Subtitles state
  const [wyzieSubs, setWyzieSubs] = useState<StreamSubtitle[]>([]);
  const [activeSubId, setActiveSubId] = useState<string>("off");
  const [subCues, setSubCues] = useState<VttCue[]>([]);
  const [subSize, setSubSize] = useState<"sm" | "md" | "lg">("md");
  const [subOffsetSec, setSubOffsetSec] = useState(0);

  const activeStream = streams[activeIndex] || null;

  const allSubtitles = useMemo(() => {
    const streamSubs = activeStream?.subtitles || [];
    const seen = new Set<string>();
    const combined: StreamSubtitle[] = [];
    for (const s of [...streamSubs, ...wyzieSubs]) {
      if (!s?.url || seen.has(s.url)) continue;
      seen.add(s.url);
      combined.push(s);
    }
    return combined;
  }, [activeStream, wyzieSubs]);

  // Auto-select Arabic (or English) subtitle on first availability
  useEffect(() => {
    if (activeSubId !== "off" || allSubtitles.length === 0) return;
    const preferred =
      allSubtitles.find((s) => s.lang === "ar" || /arab|عرب/i.test(s.label)) ||
      (lang === "fr" ? allSubtitles.find((s) => s.lang === "fr" || /french|fran/i.test(s.label)) : undefined);
    if (preferred) {
      setActiveSubId(preferred.id);
    }
  }, [allSubtitles, activeSubId, lang]);

  // Fetch Wyzie subtitles in background for numeric TMDB IDs
  useEffect(() => {
    if (customUrl) return;
    let cancelled = false;
    fetchWyzieSubtitles({ tmdbId, type, season, episode }).then((subs) => {
      if (!cancelled) setWyzieSubs(subs);
    });
    return () => {
      cancelled = true;
    };
  }, [tmdbId, type, season, episode, customUrl]);

  // Load selected subtitle VTT cues
  useEffect(() => {
    if (activeSubId === "off") {
      setSubCues([]);
      return;
    }
    const sub = allSubtitles.find((s) => s.id === activeSubId);
    if (!sub) {
      setSubCues([]);
      return;
    }
    let cancelled = false;
    const url = getPlayableSubtitleUrl(sub);
    fetch(url)
      .then((r) => (r.ok ? r.text() : ""))
      .then((text) => {
        if (!cancelled && text) setSubCues(parseVtt(text));
      })
      .catch(() => {
        if (!cancelled) setSubCues([]);
      });
    return () => {
      cancelled = true;
    };
  }, [activeSubId, allSubtitles]);

  const activeCueText = useMemo(() => {
    if (subCues.length === 0) return "";
    const t = currentTime - subOffsetSec;
    const hit = subCues.find((c) => t >= c.start && t <= c.end);
    return hit ? hit.text : "";
  }, [subCues, currentTime, subOffsetSec]);

  // Subscribe to private stream server via SSE
  useEffect(() => {
    if (customUrl) {
      setStreams([
        {
          name: "BNKhub Direct",
          title: title || "Direct Stream",
          url: customUrl,
          playUrl: customUrl,
          quality: "HD",
          provider: "BNKhub",
          type: /\.m3u8(\?|$)/i.test(customUrl)
            ? "hls"
            : /\.mp4(\?|$)/i.test(customUrl)
              ? "mp4"
              : "mkv",
          subtitles: [],
        },
      ]);
      setActiveIndex(0);
      setScraping(false);
      setScrapeDone(true);
      return;
    }

    setStreams([]);
    setActiveIndex(0);
    setScraping(true);
    setScrapeDone(false);
    setScrapePercent(10);
    setProviderStates([]);
    setHasFirstFrame(false);
    hasPlayedRef.current = false;
    setStatusNotice("");
    resumeAppliedRef.current = false;

    const unsubscribe = subscribeToStreams(
      {
        tmdbId,
        type,
        season,
        episode,
        refresh: scrapeEpoch > 0,
      },
      {
        onStart: () => {
          setScraping(true);
          setScrapePercent((p) => Math.max(p, 12));
        },
        onPlan: (plan) => {
          setScrapePercent((p) => Math.max(p, plan.stagePercent || 18));
          if (Array.isArray(plan.providers)) {
            setProviderStates(
              plan.providers.map((p) => ({
                id: p.id,
                provider: p.provider,
                status: plan.cached ? "found" : "scanning",
                count: 0,
              }))
            );
          }
        },
        onProvider: (chunk) => {
          if (typeof chunk.stagePercent === "number") {
            setScrapePercent((p) => Math.max(p, chunk.stagePercent!));
          }
          setProviderStates((prev) => {
            const exists = prev.some((p) => p.id === chunk.id || p.provider === chunk.provider);
            const nextStatus: ProviderScanState["status"] =
              (chunk.streams?.length || chunk.count || 0) > 0 ? "found" : "empty";
            if (!exists && chunk.id !== "cache") {
              return [
                ...prev,
                {
                  id: chunk.id,
                  provider: chunk.provider,
                  status: nextStatus,
                  count: chunk.streams?.length || chunk.count || 0,
                  ms: chunk.ms,
                },
              ];
            }
            return prev.map((p) =>
              p.id === chunk.id || p.provider === chunk.provider
                ? { ...p, status: nextStatus, count: chunk.streams?.length || chunk.count || 0, ms: chunk.ms }
                : p
            );
          });

          if (!chunk?.streams?.length) return;
          setStreams((prev) => {
            const seen = new Set(prev.map((p) => p.url));
            const merged = [...prev];
            for (const s of chunk.streams) {
              if (!seen.has(s.url)) {
                seen.add(s.url);
                merged.push(s);
              }
            }
            return hasPlayedRef.current ? merged : sortBrowserFriendlyStreams(merged);
          });
        },
        onDone: (result) => {
          setScraping(false);
          setScrapeDone(true);
          setScrapePercent(100);
          setProviderStates((prev) =>
            prev.map((p) => (p.status === "scanning" ? { ...p, status: "empty" } : p))
          );
          if (Array.isArray(result?.streams) && result.streams.length > 0) {
            setStreams((prev) => {
              const currentUrl = prev[activeIndex]?.url;
              const next = sortBrowserFriendlyStreams(result.streams);
              if (currentUrl && hasPlayedRef.current) {
                const newIdx = next.findIndex((s) => s.url === currentUrl);
                if (newIdx >= 0) setActiveIndex(newIdx);
              }
              return next;
            });
          }
        },
        onError: () => {
          setScraping(false);
          setScrapeDone(true);
          setScrapePercent(100);
        },
      }
    );

    return () => unsubscribe();
  }, [tmdbId, type, season, episode, customUrl, title, scrapeEpoch]);

  // Helper to try the next scraped stream on fatal media/network error
  const tryNextStream = useCallback(() => {
    setStreams((current) => {
      if (activeIndex + 1 < current.length) {
        setStatusNotice(L.switchingFallback);
        setTimeout(() => setStatusNotice(""), 3000);
        setActiveIndex((idx) => idx + 1);
      }
      return current;
    });
  }, [activeIndex, L.switchingFallback]);

  // Attach HLS.js or direct video source whenever activeStream or started changes
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !started || !activeStream) return;

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
    setHlsLevels([]);
    setAudioTracks([]);
    setSelectedLevel(-1);
    setIsBuffering(true);

    const playableUrl = getPlayableStreamUrl(activeStream);
    const isHls = activeStream.type === "hls" || /\.m3u8(\?|$)/i.test(activeStream.url);

    if (isHls && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        backBufferLength: 60,
        maxBufferLength: 45,
      });
      hlsRef.current = hls;
      hls.loadSource(playableUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_ev, data) => {
        const levels = (data.levels || []).map((lvl, idx) => ({
          index: idx,
          height: lvl.height || 0,
          label: lvl.height ? `${lvl.height}p` : `${Math.round((lvl.bitrate || 0) / 1000)} kbps`,
        }));
        setHlsLevels(levels);
        if (resumeSeconds > 5 && !resumeAppliedRef.current) {
          video.currentTime = resumeSeconds;
          resumeAppliedRef.current = true;
        }
        video.play().catch(() => {});
      });

      hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, (_ev, data) => {
        const tracks = (data.audioTracks || []).map((tr, idx) => ({
          index: idx,
          name: tr.name || tr.lang || `Audio ${idx + 1}`,
          lang: tr.lang || "",
        }));
        setAudioTracks(tracks);
        setSelectedAudioTrack(hls.audioTrack >= 0 ? hls.audioTrack : 0);
      });

      hls.on(Hls.Events.ERROR, (_ev, data) => {
        if (!data.fatal) return;
        if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
          hls.recoverMediaError();
          return;
        }
        hls.destroy();
        hlsRef.current = null;
        tryNextStream();
      });
    } else {
      video.src = playableUrl;
      const onMeta = () => {
        if (resumeSeconds > 5 && !resumeAppliedRef.current) {
          video.currentTime = resumeSeconds;
          resumeAppliedRef.current = true;
        }
        video.play().catch(() => {});
      };
      const onErr = () => {
        tryNextStream();
      };
      video.addEventListener("loadedmetadata", onMeta, { once: true });
      video.addEventListener("error", onErr, { once: true });
      return () => {
        video.removeEventListener("loadedmetadata", onMeta);
        video.removeEventListener("error", onErr);
      };
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [activeStream, started, resumeSeconds, tryNextStream]);

  // Apply resumeSeconds if ResumeModal is confirmed after playback already started
  useEffect(() => {
    const v = videoRef.current;
    if (!v || resumeSeconds <= 5 || resumeAppliedRef.current) return;
    if (v.readyState >= 1) {
      v.currentTime = resumeSeconds;
      resumeAppliedRef.current = true;
    }
  }, [resumeSeconds]);

  // Auto-hide controls on inactivity
  const bumpControls = useCallback(() => {
    setControlsVisible(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      if (activePanel === "none" && isPlaying && !isLocked) {
        setControlsVisible(false);
      }
    }, 3200);
  }, [activePanel, isPlaying, isLocked]);

  useEffect(() => {
    bumpControls();
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, [bumpControls]);

  // Fullscreen state listener
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {});
    } else {
      v.pause();
    }
    bumpControls();
  }, [bumpControls]);

  const seekBy = useCallback(
    (delta: number) => {
      const v = videoRef.current;
      if (!v) return;
      v.currentTime = Math.max(0, Math.min(v.currentTime + delta, v.duration || 0));
      setSeekFeedback(delta < 0 ? "-10s" : "+10s");
      setTimeout(() => setSeekFeedback(null), 650);
      bumpControls();
    },
    [bumpControls]
  );

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      el.requestFullscreen().catch(() => {});
    }
  }, []);

  const togglePiP = useCallback(async () => {
    const v = videoRef.current;
    if (!v || !document.pictureInPictureEnabled) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await v.requestPictureInPicture();
      }
    } catch {}
  }, []);

  const handleVolumeChange = useCallback((val: number) => {
    const v = videoRef.current;
    if (!v) return;
    const clamped = Math.max(0, Math.min(1, val));
    v.volume = clamped;
    v.muted = clamped === 0;
    setVolume(clamped);
    setIsMuted(clamped === 0);
  }, []);

  const toggleMute = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setIsMuted(v.muted);
  }, []);

  const changePlaybackRate = (rate: number) => {
    const v = videoRef.current;
    if (v) v.playbackRate = rate;
    setPlaybackRate(rate);
  };

  const selectQuality = (levelIdx: number) => {
    setSelectedLevel(levelIdx);
    if (hlsRef.current) {
      hlsRef.current.currentLevel = levelIdx;
    }
  };

  const selectAudio = (trackIdx: number) => {
    setSelectedAudioTrack(trackIdx);
    if (hlsRef.current) {
      hlsRef.current.audioTrack = trackIdx;
    }
  };

  // Keyboard & TV Remote shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      switch (e.key) {
        case " ":
        case "k":
        case "K":
          e.preventDefault();
          togglePlay();
          break;
        case "ArrowLeft":
          e.preventDefault();
          seekBy(isRtl ? 10 : -10);
          break;
        case "ArrowRight":
          e.preventDefault();
          seekBy(isRtl ? -10 : 10);
          break;
        case "ArrowUp":
          e.preventDefault();
          handleVolumeChange(volume + 0.1);
          break;
        case "ArrowDown":
          e.preventDefault();
          handleVolumeChange(volume - 0.1);
          break;
        case "f":
        case "F":
          e.preventDefault();
          toggleFullscreen();
          break;
        case "m":
        case "M":
          e.preventDefault();
          toggleMute();
          break;
        case "c":
        case "C":
          e.preventDefault();
          setActivePanel((p) => (p === "subtitles" ? "none" : "subtitles"));
          break;
        case "Escape":
          if (activePanel !== "none") {
            setActivePanel("none");
          } else if (!isFullscreen && onExit) {
            onExit();
          }
          break;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [togglePlay, seekBy, isRtl, handleVolumeChange, volume, toggleFullscreen, toggleMute, activePanel, isFullscreen, onExit]);

  // Active skip segment (intro / outro)
  const activeSkip = useMemo(() => {
    const skip = activeStream?.skip;
    if (!skip) return null;
    if (skip.intro && currentTime >= skip.intro.start && currentTime < skip.intro.end - 1) {
      return { label: L.skipIntro, to: skip.intro.end };
    }
    if (skip.outro && currentTime >= skip.outro.start && currentTime < skip.outro.end - 1) {
      return { label: L.skipOutro, to: skip.outro.end };
    }
    return null;
  }, [activeStream, currentTime, L.skipIntro, L.skipOutro]);

  const outerClass = fullscreen
    ? "fixed inset-0 bg-black select-none overflow-hidden"
    : "relative w-full aspect-video rounded-2xl bg-black border border-white/10 shadow-2xl select-none overflow-hidden";

  const showNoSources = scrapeDone && streams.length === 0;

  return (
    <div
      ref={containerRef}
      dir={isRtl ? "rtl" : "ltr"}
      className={outerClass}
      onMouseMove={bumpControls}
      onTouchStart={bumpControls}
    >
      {/* Underlying HTML5 Video */}
      <video
        ref={videoRef}
        className={`w-full h-full transition-all duration-300 ${
          fitMode === "cover" ? "object-cover" : fitMode === "fill" ? "object-fill" : "object-contain"
        }`}
        playsInline
        crossOrigin="anonymous"
        onClick={() => {
          if (activePanel !== "none") {
            setActivePanel("none");
            return;
          }
          if (!isLocked) togglePlay();
        }}
        onDoubleClick={(e) => {
          if (isLocked) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const leftHalf = e.clientX - rect.left < rect.width / 2;
          seekBy(leftHalf ? -10 : 10);
        }}
        onPlay={() => {
          setIsPlaying(true);
          setIsBuffering(false);
          setHasFirstFrame(true);
          hasPlayedRef.current = true;
        }}
        onPause={() => setIsPlaying(false)}
        onWaiting={() => setIsBuffering(true)}
        onCanPlay={() => {
          setIsBuffering(false);
          setHasFirstFrame(true);
        }}
        onTimeUpdate={() => {
          const v = videoRef.current;
          if (!v) return;
          setCurrentTime(v.currentTime);
          if (v.buffered.length > 0) {
            setBufferedEnd(v.buffered.end(v.buffered.length - 1));
          }
          if (onProgress && Date.now() - lastProgressSentRef.current > 10_000) {
            lastProgressSentRef.current = Date.now();
            onProgress(v.currentTime, v.duration || undefined);
          }
        }}
        onLoadedMetadata={() => {
          const v = videoRef.current;
          if (v) setDuration(v.duration || 0);
        }}
        onEnded={() => {
          setIsPlaying(false);
          onCompleted?.();
        }}
      />

      {/* Cinematic Backdrop Start Screen (if autoStart=false) */}
      {!started && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/80">
          {poster && (
            <img src={poster} alt={title} className="absolute inset-0 w-full h-full object-cover opacity-35 blur-sm" />
          )}
          <div className="relative z-10 flex flex-col items-center gap-4">
            <button
              onClick={() => setStarted(true)}
              className="w-24 h-24 rounded-full bg-gradient-to-br from-accent to-accent-dark flex items-center justify-center shadow-[0_0_60px_hsl(var(--accent)/0.55)] hover:scale-105 active:scale-95 transition-all"
            >
              <Play className="w-10 h-10 text-white fill-current ms-1" />
            </button>
            {title && <h2 className="text-lg sm:text-2xl font-display font-bold text-white">{title}</h2>}
          </div>
        </div>
      )}

      {/* Modern Cinematic Scraping & Loading Overlay */}
      {started && !showNoSources && (!hasFirstFrame || (scraping && streams.length === 0)) && (() => {
        const numericTmdbId = /^\d+$/.test(String(tmdbId)) ? Number(tmdbId) : 0;
        const completedCount = providerStates.filter((p) => p.status !== "scanning").length;
        const totalCount = providerStates.length;
        const displayPct = streams.length > 0 ? Math.max(scrapePercent, 92) : scrapePercent;
        const stageText =
          streams.length > 0
            ? L.stageReady
            : totalCount > 0
              ? `${L.stageScan} (${completedCount}/${totalCount})`
              : L.stageInit;
        const milestones = [
          { label: L.stepConnect, threshold: 10 },
          { label: L.stepScrape, threshold: 25 },
          { label: L.stepSelect, threshold: 85 },
          { label: L.stepPlay, threshold: 95 },
        ];

        return (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-5 sm:p-8 overflow-hidden bg-black">
            {/* Movie / Series Backdrop Image */}
            {poster && (
              <img
                src={poster}
                alt={title}
                className="absolute inset-0 w-full h-full object-cover opacity-40 scale-105 transition-transform duration-1000"
              />
            )}
            {/* Cinematic Gradient & Accent Radial Glow */}
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/70 to-black/85" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,hsl(var(--accent)/0.22)_0%,transparent_65%)]" />

            <div className="relative z-10 w-full max-w-2xl flex flex-col items-center text-center gap-6 sm:gap-7">
              {/* TMDB Movie / Series Logo */}
              <div className="w-full flex flex-col items-center gap-3">
                {numericTmdbId > 0 ? (
                  <MovieLogo
                    id={numericTmdbId}
                    type={type === "movie" ? "movie" : "tv"}
                    title={title || "BNKhub"}
                    centered={true}
                    eager={true}
                    className="h-16 sm:h-24 md:h-28 max-w-md mx-auto"
                    textClassName="text-2xl sm:text-4xl md:text-5xl text-center"
                  />
                ) : (
                  <h2 className="text-2xl sm:text-4xl font-display font-bold text-white drop-shadow-2xl">
                    {title || "BNKhub"}
                  </h2>
                )}
                {type !== "movie" && (
                  <span className="px-3 py-1 rounded-full bg-accent/20 border border-accent/40 text-xs font-bold text-accent-light backdrop-blur-md">
                    S{season} · E{episode}
                  </span>
                )}
              </div>

              {/* Stage Progress Line & Milestones */}
              <div className="w-full max-w-lg rounded-2xl bg-black/55 border border-white/10 backdrop-blur-2xl p-4 sm:p-5 space-y-3.5 shadow-[0_20px_60px_-15px_hsl(var(--accent)/0.35)]">
                <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
                  <div className="flex items-center gap-2 font-bold text-white">
                    <Sparkles className="w-4 h-4 text-accent animate-pulse shrink-0" />
                    <span>{stageText}</span>
                  </div>
                  <span className="font-mono font-black text-accent-light shrink-0">{displayPct}%</span>
                </div>

                {/* Progress Line */}
                <div className="relative h-2 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-accent via-accent-light to-accent transition-all duration-500 ease-out shadow-[0_0_20px_hsl(var(--accent)/0.9)]"
                    style={{ width: `${Math.min(100, Math.max(6, displayPct))}%` }}
                  />
                </div>

                {/* Stage Milestones */}
                <div className="grid grid-cols-4 gap-2 pt-1">
                  {milestones.map((m, i) => {
                    const reached = displayPct >= m.threshold;
                    return (
                      <div key={i} className="flex flex-col items-center gap-1">
                        <div
                          className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${
                            reached
                              ? "bg-accent shadow-[0_0_12px_hsl(var(--accent))]"
                              : "bg-white/20"
                          }`}
                        />
                        <span
                          className={`text-[10px] font-bold truncate max-w-full ${
                            reached ? "text-white" : "text-white/40"
                          }`}
                        >
                          {m.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Live Scraper / Server Names */}
              {providerStates.length > 0 && (
                <div className="w-full flex flex-wrap items-center justify-center gap-2">
                  {providerStates.map((p) => (
                    <div
                      key={p.id}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[11px] font-bold backdrop-blur-xl transition-all duration-300 ${
                        p.status === "found"
                          ? "bg-emerald-500/15 border-emerald-400/50 text-emerald-200 shadow-[0_0_15px_rgba(16,185,129,0.2)]"
                          : p.status === "scanning"
                            ? "bg-accent/15 border-accent/40 text-white"
                            : "bg-white/[0.04] border-white/10 text-white/40"
                      }`}
                    >
                      {p.status === "scanning" && (
                        <Loader2 className="w-3 h-3 text-accent-light animate-spin shrink-0" />
                      )}
                      {p.status === "found" && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      )}
                      {p.status === "empty" && (
                        <span className="w-1.5 h-1.5 rounded-full bg-white/30 shrink-0" />
                      )}
                      <span>{p.provider}</span>
                      {p.status === "found" && p.count > 0 && (
                        <span className="px-1.5 py-0.2 rounded-md bg-emerald-500/25 text-emerald-200 text-[10px] font-black">
                          {p.count}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {activeStream && (
                <p className="text-xs text-accent-light font-semibold tracking-wide">
                  {activeStream.provider} · {activeStream.quality} · {activeStream.type.toUpperCase()}
                </p>
              )}
            </div>
          </div>
        );
      })()}

      {/* Mid-Playback Buffering Indicator */}
      {started && !showNoSources && hasFirstFrame && isBuffering && (
        <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
          <div className="px-5 py-3 rounded-2xl bg-black/70 border border-accent/30 backdrop-blur-2xl flex items-center gap-3 shadow-[0_0_30px_hsl(var(--accent)/0.35)]">
            <Loader2 className="w-5 h-5 text-accent animate-spin" />
            <span className="text-xs font-bold text-white">{L.buffering}</span>
          </div>
        </div>
      )}

      {/* No Sources Fallback Card */}
      {started && showNoSources && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-6 bg-black/85 backdrop-blur-xl">
          <div className="max-w-lg w-full rounded-3xl bg-surface-card/95 border border-white/10 p-6 sm:p-8 text-center space-y-5 shadow-[0_30px_90px_-20px_hsl(var(--accent)/0.35)]">
            <div className="w-14 h-14 rounded-2xl bg-accent/15 border border-accent/30 flex items-center justify-center mx-auto">
              <AlertCircle className="w-7 h-7 text-accent" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg sm:text-xl font-display font-bold text-white">{L.noSourcesTitle}</h3>
              <p className="text-xs sm:text-sm text-white/60 leading-relaxed">{L.noSourcesDesc}</p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                onClick={() => setScrapeEpoch((n) => n + 1)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent text-accent-foreground text-xs sm:text-sm font-bold shadow-[0_0_25px_hsl(var(--accent)/0.4)] hover:scale-[1.03] transition-all"
              >
                <RefreshCw className="w-4 h-4" />
                {L.retry}
              </button>
              {fallbackServers
                .filter((s) => s.server_key !== "bnkhub")
                .map((srv) => (
                  <button
                    key={srv.server_key}
                    onClick={() => onSwitchToIframeServer?.(srv.server_key)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-accent/20 border border-white/10 hover:border-accent/40 text-xs sm:text-sm font-bold text-white transition-all"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-accent" />
                    {srv.name}
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Seek ±10s Ripple Indicator */}
      {seekFeedback && (
        <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
          <div className="px-6 py-3 rounded-2xl bg-black/75 border border-accent/40 backdrop-blur-xl text-white font-black text-xl shadow-[0_0_30px_hsl(var(--accent)/0.4)] animate-in zoom-in-95 duration-200">
            {seekFeedback}
          </div>
        </div>
      )}

      {/* Status Notice Toast */}
      {statusNotice && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full bg-black/80 border border-accent/40 text-xs font-bold text-white backdrop-blur-xl shadow-lg">
          {statusNotice}
        </div>
      )}

      {/* Custom Subtitles Overlay */}
      {activeCueText && (
        <div
          className={`absolute inset-x-4 z-20 flex justify-center pointer-events-none transition-all duration-300 ${
            controlsVisible ? "bottom-28 sm:bottom-32" : "bottom-8 sm:bottom-12"
          }`}
        >
          <div
            className={`max-w-3xl text-center px-4 py-1.5 rounded-xl bg-black/75 backdrop-blur-sm text-white font-semibold leading-relaxed whitespace-pre-line shadow-xl ${
              subSize === "sm" ? "text-sm sm:text-base" : subSize === "lg" ? "text-lg sm:text-2xl" : "text-base sm:text-xl"
            }`}
          >
            {activeCueText}
          </div>
        </div>
      )}

      {/* Skip Intro / Outro Floating Button */}
      {activeSkip && !isLocked && (
        <button
          onClick={() => {
            if (videoRef.current) videoRef.current.currentTime = activeSkip.to;
          }}
          className={`absolute z-40 bottom-28 ${isRtl ? "left-6" : "right-6"} inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-black/80 hover:bg-accent border border-accent/60 text-white text-xs sm:text-sm font-bold backdrop-blur-xl shadow-[0_0_25px_hsl(var(--accent)/0.45)] transition-all hover:scale-105`}
        >
          <SkipForward className="w-4 h-4" />
          {activeSkip.label}
        </button>
      )}

      {/* Lock Screen Center Unlock */}
      {isLocked && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/20">
          <button
            onClick={() => setIsLocked(false)}
            className="px-6 py-4 rounded-2xl bg-black/70 border border-accent/40 backdrop-blur-2xl flex flex-col items-center gap-2 text-white hover:bg-accent/20 transition-all"
          >
            <Lock className="w-7 h-7 text-accent" />
            <span className="text-xs font-bold tracking-wider">{L.unlock}</span>
          </button>
        </div>
      )}

      {/* Ambient Pause Metadata Overlay */}
      {started && hasFirstFrame && !isPlaying && !isBuffering && !showNoSources && !isLocked && activePanel === "none" && (() => {
        const numericTmdbId = /^\d+$/.test(String(tmdbId)) ? Number(tmdbId) : 0;
        return (
          <div className={`hidden sm:flex absolute bottom-36 ${isRtl ? "right-8" : "left-8"} z-20 pointer-events-none flex-col gap-2.5 max-w-md`}>
            <span className="text-[10px] font-black uppercase tracking-[0.25em] text-accent">{L.pausedLabel}</span>
            {numericTmdbId > 0 ? (
              <MovieLogo
                id={numericTmdbId}
                type={type === "movie" ? "movie" : "tv"}
                title={title || "BNKhub"}
                eager={true}
                className="h-14 max-w-xs"
                textClassName="text-2xl"
              />
            ) : (
              title && <h3 className="text-2xl font-display font-bold text-white drop-shadow-lg">{title}</h3>
            )}
            {activeStream && (
              <div className="flex items-center gap-2 text-xs text-white/75">
                <span className="px-2.5 py-0.5 rounded-lg bg-accent/20 border border-accent/40 font-bold text-white">
                  {activeStream.provider}
                </span>
                <span>{activeStream.quality}</span>
                <span>·</span>
                <span className="uppercase">{activeStream.type}</span>
                {activeStream.language && (
                  <>
                    <span>·</span>
                    <span>{activeStream.language}</span>
                  </>
                )}
              </div>
            )}
          </div>
        );
      })()}

      {/* Main Controls HUD */}
      {!isLocked && (
        <div
          className={`absolute inset-0 z-30 flex flex-col justify-between p-4 sm:p-6 transition-opacity duration-300 pointer-events-none ${
            controlsVisible || !isPlaying || activePanel !== "none" ? "opacity-100" : "opacity-0"
          }`}
        >
          {/* Top Gradient & Floating Glass Bar */}
          <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/85 via-black/40 to-transparent pointer-events-none" />
          <div className="relative flex items-center justify-between gap-3 pointer-events-auto">
            <div className="flex items-center gap-3 min-w-0">
              {onExit && (
                <button
                  onClick={onExit}
                  className="w-10 h-10 rounded-full bg-black/50 hover:bg-accent/30 border border-white/15 backdrop-blur-xl flex items-center justify-center text-white transition-all shrink-0 shadow-lg"
                >
                  <ArrowLeft className={`w-5 h-5 ${isRtl ? "rotate-180" : ""}`} />
                </button>
              )}
              <div className="min-w-0 flex items-center gap-3">
                {/^\d+$/.test(String(tmdbId)) ? (
                  <MovieLogo
                    id={Number(tmdbId)}
                    type={type === "movie" ? "movie" : "tv"}
                    title={title || "BNKhub"}
                    eager={true}
                    className="h-7 sm:h-10 max-w-[160px] sm:max-w-[220px]"
                    textClassName="text-sm sm:text-lg"
                  />
                ) : (
                  <h2 className="text-sm sm:text-lg font-display font-bold text-white truncate">{title || "BNKhub"}</h2>
                )}
                {type !== "movie" && (
                  <span className="px-2.5 py-1 rounded-full bg-accent/20 border border-accent/40 text-[11px] font-bold text-accent-light shrink-0 backdrop-blur-md">
                    S{season} · E{episode}
                  </span>
                )}
                <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded-full bg-black/45 border border-white/10 backdrop-blur-xl text-[11px] text-white/75 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                  <span className="font-semibold text-white">
                    {activeStream ? `${activeStream.provider} · ${activeStream.quality}` : "BNKhub Server"}
                  </span>
                  {scraping && (
                    <span className="inline-flex items-center gap-1 text-accent-light font-mono">
                      <Radio className="w-3 h-3 animate-pulse" />
                      {scrapePercent}%
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {episodes.length > 0 && (
                <button
                  onClick={() => setActivePanel((p) => (p === "episodes" ? "none" : "episodes"))}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-bold backdrop-blur-xl transition-all ${
                    activePanel === "episodes"
                      ? "bg-accent text-accent-foreground border-accent shadow-[0_0_20px_hsl(var(--accent)/0.5)]"
                      : "bg-black/50 text-white border-white/15 hover:border-accent/50"
                  }`}
                >
                  <ListVideo className="w-4 h-4" />
                  <span className="hidden sm:inline">{L.episodes}</span>
                </button>
              )}

              <button
                onClick={() => setActivePanel((p) => (p === "sources" ? "none" : "sources"))}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-bold backdrop-blur-xl transition-all ${
                  activePanel === "sources"
                    ? "bg-accent text-accent-foreground border-accent shadow-[0_0_20px_hsl(var(--accent)/0.5)]"
                    : "bg-black/50 text-white border-white/15 hover:border-accent/50"
                }`}
              >
                <Server className="w-4 h-4 text-accent-light" />
                <span className="hidden sm:inline">{L.sources}</span>
                <span className="px-1.5 py-0.2 rounded-full bg-accent/25 text-accent-light text-[10px] font-black">{streams.length}</span>
              </button>

              <button
                onClick={() => setIsLocked(true)}
                className="w-10 h-10 rounded-full bg-black/50 hover:bg-white/20 border border-white/15 backdrop-blur-xl flex items-center justify-center text-white transition-all"
                title="Lock"
              >
                <Unlock className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Bottom Gradient & Modern Floating Glass Transport Dock */}
          <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-black/95 via-black/65 to-transparent pointer-events-none" />
          <div className="relative rounded-2xl sm:rounded-3xl bg-black/50 backdrop-blur-2xl border border-white/10 p-3 sm:p-4 space-y-3 pointer-events-auto shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8)]">
            {/* Seek Timeline */}
            <div
              className="group/bar relative h-5 flex items-center cursor-pointer"
              onMouseMove={(e) => {
                if (!duration) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const rawPct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                const pct = isRtl ? 1 - rawPct : rawPct;
                setSeekPreview({ pct: rawPct * 100, time: pct * duration });
              }}
              onMouseLeave={() => setSeekPreview(null)}
            >
              {seekPreview && (
                <div
                  className="absolute -top-8 -translate-x-1/2 px-2 py-1 rounded-lg bg-black/90 border border-white/15 text-[11px] font-mono font-bold text-white pointer-events-none"
                  style={{ left: `${seekPreview.pct}%` }}
                >
                  {formatTime(seekPreview.time)}
                </div>
              )}
              <div className="w-full h-1.5 group-hover/bar:h-2.5 bg-white/20 rounded-full overflow-hidden transition-all relative">
                {duration > 0 && (
                  <div
                    className="absolute inset-y-0 start-0 bg-white/30 rounded-full"
                    style={{ width: `${Math.min(100, (bufferedEnd / duration) * 100)}%` }}
                  />
                )}
                <div
                  className="absolute inset-y-0 start-0 bg-gradient-to-r from-accent to-accent-light rounded-full shadow-[0_0_15px_hsl(var(--accent)/0.8)]"
                  style={{ width: `${duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0}%` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={duration || 100}
                step={0.5}
                value={currentTime}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (videoRef.current) videoRef.current.currentTime = val;
                  setCurrentTime(val);
                }}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </div>

            {/* Buttons Row */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 sm:gap-3.5">
                <button
                  onClick={togglePlay}
                  className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-accent hover:bg-accent-light text-accent-foreground flex items-center justify-center shadow-[0_0_25px_hsl(var(--accent)/0.55)] hover:scale-105 active:scale-95 transition-all"
                >
                  {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ms-0.5" />}
                </button>

                <button
                  onClick={() => seekBy(-10)}
                  className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-all"
                  title="-10s"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  onClick={() => seekBy(10)}
                  className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-all"
                  title="+10s"
                >
                  <RotateCw className="w-4 h-4" />
                </button>

                {type !== "movie" && (
                  <div className="hidden sm:flex items-center gap-1.5">
                    <button
                      onClick={onPrevEpisode}
                      disabled={!hasPrevEpisode}
                      className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 flex items-center justify-center text-white transition-all"
                    >
                      <ChevronLeft className={`w-4 h-4 ${isRtl ? "rotate-180" : ""}`} />
                    </button>
                    <button
                      onClick={onNextEpisode}
                      disabled={!hasNextEpisode}
                      className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 flex items-center justify-center text-white transition-all"
                    >
                      <ChevronRight className={`w-4 h-4 ${isRtl ? "rotate-180" : ""}`} />
                    </button>
                  </div>
                )}

                <div className="text-[11px] sm:text-xs font-mono font-bold text-white/90 bg-black/50 px-2.5 py-1.5 rounded-lg border border-white/10">
                  <span className="text-accent-light">{formatTime(currentTime)}</span>
                  <span className="text-white/30 mx-1.5">/</span>
                  <span className="text-white/70">{formatTime(duration)}</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {/* Volume */}
                <div className="hidden md:flex items-center gap-2 bg-white/10 px-2.5 py-1.5 rounded-xl border border-white/10 group/vol">
                  <button onClick={toggleMute} className="text-white/85 hover:text-white">
                    {isMuted || volume === 0 ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={isMuted ? 0 : volume}
                    onChange={(e) => handleVolumeChange(Number(e.target.value))}
                    className="w-16 accent-accent h-1 cursor-pointer"
                  />
                </div>

                {/* Subtitles button */}
                <button
                  onClick={() => setActivePanel((p) => (p === "subtitles" ? "none" : "subtitles"))}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-all ${
                    activePanel === "subtitles" || activeSubId !== "off"
                      ? "bg-accent/25 border-accent/60 text-white"
                      : "bg-white/10 border-white/10 text-white/80 hover:border-accent/40"
                  }`}
                >
                  <Captions className="w-4 h-4 text-accent-light" />
                  <span className="hidden sm:inline">{L.subtitles}</span>
                </button>

                {/* Settings button */}
                <button
                  onClick={() => setActivePanel((p) => (p === "settings" ? "none" : "settings"))}
                  className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center transition-all ${
                    activePanel === "settings"
                      ? "bg-accent text-accent-foreground border-accent"
                      : "bg-white/10 border-white/10 text-white hover:border-accent/40"
                  }`}
                >
                  <Settings className="w-4 h-4" />
                </button>

                {/* PiP */}
                <button
                  onClick={togglePiP}
                  className="hidden sm:flex w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 items-center justify-center text-white transition-all"
                >
                  <PictureInPicture2 className="w-4 h-4" />
                </button>

                {/* Fullscreen */}
                <button
                  onClick={toggleFullscreen}
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-accent/20 hover:bg-accent border border-accent/40 flex items-center justify-center text-white transition-all"
                >
                  {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Slide-over Floating Glassmorphic Drawers */}
      {activePanel !== "none" && (
        <div
          className={`absolute top-0 bottom-0 sm:top-4 sm:bottom-4 ${isRtl ? "left-0 sm:left-4" : "right-0 sm:right-4"} z-50 w-full sm:w-96 bg-black/85 backdrop-blur-2xl border border-white/15 sm:rounded-3xl flex flex-col shadow-[0_30px_90px_-20px_rgba(0,0,0,0.9)] animate-in fade-in duration-200 overflow-hidden`}
        >
          <div className="flex items-center justify-between p-4 border-b border-white/10">
            <h3 className="text-sm font-display font-bold text-white flex items-center gap-2">
              {activePanel === "sources" && <Server className="w-4 h-4 text-accent" />}
              {activePanel === "subtitles" && <Captions className="w-4 h-4 text-accent" />}
              {activePanel === "settings" && <Settings className="w-4 h-4 text-accent" />}
              {activePanel === "episodes" && <ListVideo className="w-4 h-4 text-accent" />}
              <span>
                {activePanel === "sources"
                  ? L.sources
                  : activePanel === "subtitles"
                    ? L.subtitles
                    : activePanel === "settings"
                      ? L.settings
                      : L.episodes}
              </span>
            </h3>
            <button
              onClick={() => setActivePanel("none")}
              className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center text-white/70 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {/* SOURCES DRAWER */}
            {activePanel === "sources" && (
              <>
                {!customUrl && (
                  <button
                    onClick={() => setScrapeEpoch((n) => n + 1)}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/5 hover:bg-accent/20 border border-white/10 hover:border-accent/40 text-xs font-bold text-white transition-all"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${scraping ? "animate-spin text-accent" : ""}`} />
                    {L.refreshSources}
                  </button>
                )}

                <div className="space-y-2">
                  {streams.map((st, idx) => {
                    const active = idx === activeIndex;
                    return (
                      <div
                        key={`${st.provider}-${st.url}-${idx}`}
                        className={`rounded-2xl border p-3 transition-all ${
                          active
                            ? "bg-accent/15 border-accent shadow-[0_0_20px_hsl(var(--accent)/0.25)]"
                            : "bg-white/[0.03] border-white/10 hover:border-accent/40"
                        }`}
                      >
                        <button
                          onClick={() => {
                            setActiveIndex(idx);
                            setActivePanel("none");
                          }}
                          className="w-full text-start flex items-start justify-between gap-2"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="px-2 py-0.5 rounded-md bg-accent/20 text-accent-light text-[10px] font-black uppercase">
                                {st.provider}
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-white/10 text-white text-[10px] font-bold">
                                {st.quality}
                              </span>
                              <span className="px-1.5 py-0.5 rounded-md bg-white/5 text-white/60 text-[10px] uppercase">
                                {st.type}
                              </span>
                              {st.size && <span className="text-[10px] text-white/50">{st.size}</span>}
                            </div>
                            <p className="text-xs font-medium text-white/85 truncate">{st.title || st.name}</p>
                            {st.language && <p className="text-[10px] text-white/50">{st.language}</p>}
                          </div>
                          {active && <Check className="w-4 h-4 text-accent shrink-0 mt-1" />}
                        </button>

                        {(st.type === "mp4" || st.type === "mkv") && (
                          <a
                            href={getPlayableStreamUrl(st)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-accent-light hover:underline"
                          >
                            <Download className="w-3 h-3" />
                            {L.downloadDirect}
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>

                {fallbackServers.filter((s) => s.server_key !== "bnkhub").length > 0 && (
                  <div className="pt-3 border-t border-white/10 space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-white/50">{L.fallbackServers}</p>
                    <div className="grid grid-cols-1 gap-2">
                      {fallbackServers
                        .filter((s) => s.server_key !== "bnkhub")
                        .map((srv) => (
                          <button
                            key={srv.server_key}
                            onClick={() => onSwitchToIframeServer?.(srv.server_key)}
                            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-accent/20 border border-white/10 hover:border-accent/40 text-xs font-bold text-white transition-all"
                          >
                            <span>{srv.name}</span>
                            <ExternalLink className="w-3.5 h-3.5 text-accent-light" />
                          </button>
                        ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* SUBTITLES DRAWER */}
            {activePanel === "subtitles" && (
              <>
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                  <span className="text-xs font-bold text-white/70">{L.subSize}</span>
                  <div className="flex gap-1.5">
                    {(["sm", "md", "lg"] as const).map((sz) => (
                      <button
                        key={sz}
                        onClick={() => setSubSize(sz)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                          subSize === sz
                            ? "bg-accent text-accent-foreground border-accent"
                            : "bg-white/5 text-white/70 border-white/10"
                        }`}
                      >
                        {sz.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                  <span className="text-xs font-bold text-white/70">{L.subSync}</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSubOffsetSec((v) => Number((v - 0.5).toFixed(1)))}
                      className="px-2 py-1 rounded-lg bg-white/5 border border-white/10 text-xs font-bold text-white"
                    >
                      -0.5s
                    </button>
                    <span className="text-xs font-mono text-accent-light min-w-[44px] text-center">
                      {subOffsetSec > 0 ? `+${subOffsetSec}s` : `${subOffsetSec}s`}
                    </span>
                    <button
                      onClick={() => setSubOffsetSec((v) => Number((v + 0.5).toFixed(1)))}
                      className="px-2 py-1 rounded-lg bg-white/5 border border-white/10 text-xs font-bold text-white"
                    >
                      +0.5s
                    </button>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setActiveSubId("off");
                    setActivePanel("none");
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs font-bold ${
                    activeSubId === "off"
                      ? "bg-accent/20 border-accent text-white"
                      : "bg-white/5 border-white/10 text-white/70"
                  }`}
                >
                  <span>{L.noSubtitles}</span>
                  {activeSubId === "off" && <Check className="w-4 h-4 text-accent" />}
                </button>

                {allSubtitles.map((sub) => {
                  const active = activeSubId === sub.id;
                  return (
                    <button
                      key={sub.id}
                      onClick={() => {
                        setActiveSubId(sub.id);
                        setActivePanel("none");
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                        active
                          ? "bg-accent/20 border-accent text-white"
                          : "bg-white/5 border-white/10 text-white/75 hover:border-accent/40"
                      }`}
                    >
                      <span className="truncate">{sub.label}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] uppercase text-white/40">{sub.lang}</span>
                        {active && <Check className="w-4 h-4 text-accent" />}
                      </div>
                    </button>
                  );
                })}
              </>
            )}

            {/* SETTINGS DRAWER */}
            {activePanel === "settings" && (
              <>
                {hlsLevels.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-white/60 uppercase tracking-wider">{L.quality}</p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => selectQuality(-1)}
                        className={`px-3 py-2 rounded-xl border text-xs font-bold ${
                          selectedLevel === -1
                            ? "bg-accent/25 border-accent text-white"
                            : "bg-white/5 border-white/10 text-white/70"
                        }`}
                      >
                        {L.auto}
                      </button>
                      {hlsLevels.map((lvl) => (
                        <button
                          key={lvl.index}
                          onClick={() => selectQuality(lvl.index)}
                          className={`px-3 py-2 rounded-xl border text-xs font-bold ${
                            selectedLevel === lvl.index
                              ? "bg-accent/25 border-accent text-white"
                              : "bg-white/5 border-white/10 text-white/70"
                          }`}
                        >
                          {lvl.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {audioTracks.length > 1 && (
                  <div className="space-y-2 pt-2 border-t border-white/10">
                    <p className="text-xs font-bold text-white/60 uppercase tracking-wider flex items-center gap-1.5">
                      <AudioLines className="w-3.5 h-3.5 text-accent" />
                      {L.audioTrack}
                    </p>
                    <div className="space-y-1.5">
                      {audioTracks.map((tr) => (
                        <button
                          key={tr.index}
                          onClick={() => selectAudio(tr.index)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-bold ${
                            selectedAudioTrack === tr.index
                              ? "bg-accent/25 border-accent text-white"
                              : "bg-white/5 border-white/10 text-white/70"
                          }`}
                        >
                          <span>{tr.name}</span>
                          {selectedAudioTrack === tr.index && <Check className="w-4 h-4 text-accent" />}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-2 pt-2 border-t border-white/10">
                  <p className="text-xs font-bold text-white/60 uppercase tracking-wider">{L.speed}</p>
                  <div className="grid grid-cols-3 gap-2">
                    {[0.5, 0.75, 1, 1.25, 1.5, 2].map((rate) => (
                      <button
                        key={rate}
                        onClick={() => changePlaybackRate(rate)}
                        className={`px-3 py-2 rounded-xl border text-xs font-bold ${
                          playbackRate === rate
                            ? "bg-accent/25 border-accent text-white"
                            : "bg-white/5 border-white/10 text-white/70"
                        }`}
                      >
                        {rate}x
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-white/10">
                  <p className="text-xs font-bold text-white/60 uppercase tracking-wider">{L.videoFit}</p>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: "contain", label: L.fitContain },
                        { id: "cover", label: L.fitCover },
                        { id: "fill", label: L.fitFill },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        onClick={() => setFitMode(m.id)}
                        className={`px-3 py-2 rounded-xl border text-xs font-bold ${
                          fitMode === m.id
                            ? "bg-accent/25 border-accent text-white"
                            : "bg-white/5 border-white/10 text-white/70"
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* EPISODES DRAWER */}
            {activePanel === "episodes" && (
              <div className="space-y-2">
                {episodes.map((ep) => {
                  const active = ep.episode_number === episode;
                  return (
                    <button
                      key={ep.episode_number}
                      onClick={() => {
                        onSelectEpisode?.(ep.episode_number);
                        setActivePanel("none");
                      }}
                      className={`w-full flex items-center gap-3 p-2.5 rounded-xl border text-start transition-all ${
                        active
                          ? "bg-accent/20 border-accent text-white"
                          : "bg-white/5 border-white/10 text-white/80 hover:border-accent/40"
                      }`}
                    >
                      <div className="w-8 h-8 rounded-lg bg-black/50 border border-white/10 flex items-center justify-center text-xs font-black text-accent-light shrink-0">
                        {ep.episode_number}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold truncate">
                          {ep.name || `${L.episodePrefix} ${ep.episode_number}`}
                        </p>
                        {ep.runtime ? <p className="text-[10px] text-white/50">{ep.runtime} min</p> : null}
                      </div>
                      {active && <Play className="w-3.5 h-3.5 text-accent fill-current shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
