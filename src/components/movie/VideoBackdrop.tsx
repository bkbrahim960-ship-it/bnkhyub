import { useState, useEffect, useRef, useCallback } from "react";
import { Volume2, VolumeX } from "lucide-react";

interface Props {
  backdropPath: string;
  videoKey?: string;
  videoSite?: string;
  videoUrl?: string;
  title?: string;
}

const isLowBandwidthOrReducedMotion = (): boolean => {
  if (typeof window === "undefined") return false;
  try {
    const conn = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
    if (conn?.saveData) return true;
    if (conn?.effectiveType === "slow-2g" || conn?.effectiveType === "2g") return true;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return true;
  } catch {
    // ignore
  }
  return false;
};

export const VideoBackdrop = ({ backdropPath, videoKey, videoSite = "YouTube", videoUrl, title }: Props) => {
  const [isVideoReady, setIsVideoReady] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [skipVideo] = useState<boolean>(() => isLowBandwidthOrReducedMotion());

  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const hasDirectVideo = !skipVideo && Boolean(videoUrl);
  const isVimeo = !skipVideo && !hasDirectVideo && Boolean(videoKey) && videoSite === "Vimeo";
  const isYouTube = !skipVideo && !hasDirectVideo && Boolean(videoKey) && videoSite !== "Vimeo";
  const hasAnyVideo = hasDirectVideo || isVimeo || isYouTube;

  const sendYTCommand = useCallback((func: string, args: unknown[] = []) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(JSON.stringify({ event: "command", func, args }), "*");
    } catch {
      // ignore
    }
  }, []);

  const sendVimeoCommand = useCallback((method: string, value?: unknown) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(JSON.stringify(value !== undefined ? { method, value } : { method }), "*");
    } catch {
      // ignore
    }
  }, []);

  // Reset state whenever video source changes
  useEffect(() => {
    setIsVideoReady(false);
    setIsMuted(true);
  }, [videoKey, videoUrl, videoSite]);

  // Direct HTML5 <video> + optional HLS (.m3u8) setup
  useEffect(() => {
    if (!hasDirectVideo || !videoUrl || !videoRef.current) return;

    const videoEl = videoRef.current;
    let hlsInstance: any = null;
    let canceled = false;

    if (videoUrl.includes(".m3u8") && !videoEl.canPlayType("application/vnd.apple.mpegurl")) {
      import("hls.js")
        .then(({ default: Hls }) => {
          if (canceled || !videoRef.current) return;
          if (Hls.isSupported()) {
            hlsInstance = new Hls({ enableWorker: true, lowLatencyMode: false });
            hlsInstance.loadSource(videoUrl);
            hlsInstance.attachMedia(videoRef.current);
          }
        })
        .catch(() => {
          // fallback to native src if hls.js fails
          if (!canceled && videoRef.current) {
            videoRef.current.src = videoUrl;
          }
        });
    } else {
      videoEl.src = videoUrl;
    }

    return () => {
      canceled = true;
      if (hlsInstance) {
        try {
          hlsInstance.destroy();
        } catch {
          // ignore
        }
      }
    };
  }, [hasDirectVideo, videoUrl]);

  // Listen to YouTube & Vimeo postMessage events
  useEffect(() => {
    if (!isYouTube && !isVimeo) return;

    const handleMessage = (event: MessageEvent) => {
      const origin = event.origin || "";
      if (
        !origin.includes("youtube.com") &&
        !origin.includes("youtube-nocookie.com") &&
        !origin.includes("vimeo.com")
      ) {
        return;
      }

      let data: any;
      try {
        data = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
      } catch {
        return;
      }

      if (!data) return;

      if (isYouTube) {
        const playerState =
          data.event === "onStateChange"
            ? data.info
            : data.event === "infoDelivery"
            ? data.info?.playerState
            : undefined;
        if (playerState === 1) setIsVideoReady(true);
      } else if (isVimeo) {
        if (data.event === "play" || data.event === "ready") {
          setIsVideoReady(true);
        }
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [isYouTube, isVimeo]);

  // Pause video when scrolled out of view, resume when back in view
  useEffect(() => {
    if (!hasAnyVideo || !containerRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (hasDirectVideo && videoRef.current) {
          if (entry.isIntersecting) {
            videoRef.current.play().catch(() => {});
          } else {
            videoRef.current.pause();
          }
        } else if (isYouTube) {
          sendYTCommand(entry.isIntersecting ? "playVideo" : "pauseVideo");
        } else if (isVimeo) {
          sendVimeoCommand(entry.isIntersecting ? "play" : "pause");
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [hasAnyVideo, hasDirectVideo, isYouTube, isVimeo, sendYTCommand, sendVimeoCommand]);

  const handleIframeLoad = () => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      if (isYouTube) {
        win.postMessage(JSON.stringify({ event: "listening", id: 1 }), "*");
        win.postMessage(
          JSON.stringify({ event: "command", func: "addEventListener", args: ["onStateChange"] }),
          "*"
        );
      } else if (isVimeo) {
        win.postMessage(JSON.stringify({ method: "addEventListener", value: "play" }), "*");
        setIsVideoReady(true);
      }
    } catch {
      // ignore
    }
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);

    if (hasDirectVideo && videoRef.current) {
      videoRef.current.muted = nextMuted;
      if (!nextMuted) videoRef.current.volume = 0.8;
    } else if (isYouTube) {
      if (nextMuted) {
        sendYTCommand("mute");
      } else {
        sendYTCommand("unMute");
        sendYTCommand("setVolume", [80]);
      }
    } else if (isVimeo) {
      sendVimeoCommand("setVolume", nextMuted ? 0 : 0.8);
    }
  };

  const originParam =
    typeof window !== "undefined" ? `&origin=${encodeURIComponent(window.location.origin)}` : "";

  return (
    <div ref={containerRef} className="detail-backdrop-stage absolute inset-0 z-0 overflow-hidden bg-transparent">
      {/* Static Image Backdrop with smooth Ken Burns zoom while loading or on slow connections */}
      <img
        src={backdropPath}
        alt={title || ""}
        className={`w-full h-full object-cover object-top ${
          skipVideo ? "" : "animate-ken-burns"
        } transition-opacity duration-1000 ease-in-out ${
          isVideoReady ? "opacity-0" : "opacity-100"
        }`}
      />

      {/* 1. Direct HTML5 Video (MP4 / WebM / HLS) — fastest & cleanest */}
      {hasDirectVideo && (
        <video
          ref={videoRef}
          autoPlay
          muted
          loop
          playsInline
          poster={backdropPath}
          onPlaying={() => setIsVideoReady(true)}
          className={`absolute inset-0 w-full h-full object-cover object-top transition-opacity duration-1000 ease-in-out z-[1] pointer-events-none ${
            isVideoReady ? "opacity-100" : "opacity-0"
          }`}
        />
      )}

      {/* 2. Vimeo Background Player */}
      {isVimeo && videoKey && (
        <div
          className={`absolute inset-0 w-full h-full overflow-hidden transition-opacity duration-1000 ease-in-out ${
            isVideoReady ? "opacity-100" : "opacity-0"
          }`}
        >
          <iframe
            ref={iframeRef}
            onLoad={handleIframeLoad}
            src={`https://player.vimeo.com/video/${videoKey}?background=1&autoplay=1&loop=1&byline=0&title=0&muted=1`}
            title={title ? `${title} Trailer` : "Trailer"}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 aspect-video min-w-full min-h-full scale-[1.12] pointer-events-none z-[1]"
            allow="autoplay; fullscreen"
            style={{ border: 0 }}
          />
        </div>
      )}

      {/* 3. YouTube Privacy-Enhanced Fallback */}
      {isYouTube && videoKey && (
        <div
          className={`absolute inset-0 w-full h-full overflow-hidden transition-opacity duration-1000 ease-in-out ${
            isVideoReady ? "opacity-100" : "opacity-0"
          }`}
        >
          <iframe
            ref={iframeRef}
            onLoad={handleIframeLoad}
            src={`https://www.youtube-nocookie.com/embed/${videoKey}?autoplay=1&mute=1&controls=0&loop=1&playlist=${videoKey}&rel=0&showinfo=0&modestbranding=1&iv_load_policy=3&playsinline=1&disablekb=1&fs=0&enablejsapi=1${originParam}`}
            title={title ? `${title} Trailer` : "Trailer"}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 aspect-video min-w-full min-h-full scale-[1.18] pointer-events-none z-[1]"
            allow="autoplay; encrypted-media"
            style={{ border: 0 }}
          />
        </div>
      )}

      {/* Cinematic Top & Bottom Gradients */}
      <div className="absolute top-0 inset-x-0 h-28 bg-gradient-to-b from-black/75 via-black/30 to-transparent z-[2] pointer-events-none" />
      <div className="absolute bottom-0 inset-x-0 h-[72%] bg-gradient-to-t from-[rgb(var(--ambient-deep))] from-0% via-[rgb(var(--ambient-deep)/0.92)] via-28% to-transparent to-[72%] z-[2] pointer-events-none" />

      {/* Mute / Unmute Floating Button */}
      {hasAnyVideo && isVideoReady && (
        <button
          type="button"
          onClick={toggleMute}
          aria-label={isMuted ? "Unmute trailer" : "Mute trailer"}
          className="absolute bottom-28 sm:bottom-36 md:bottom-40 end-4 sm:end-8 z-30 w-10 h-10 rounded-full bg-black/55 hover:bg-black/80 backdrop-blur-md border border-white/20 text-white flex items-center justify-center transition-all duration-300 hover:scale-105 shadow-lg"
        >
          {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-accent" />}
        </button>
      )}
    </div>
  );
};
