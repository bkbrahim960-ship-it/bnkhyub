import { useState, useEffect, useRef, useCallback } from "react";
import { Volume2, VolumeX } from "lucide-react";

interface Props {
  backdropPath: string;
  videoKey?: string;
  title?: string;
}

export const VideoBackdrop = ({ backdropPath, videoKey, title }: Props) => {
  const [isVideoReady, setIsVideoReady] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const fallbackTimerRef = useRef<number | null>(null);

  const sendYTCommand = useCallback((func: string, args: unknown[] = []) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(
        JSON.stringify({ event: "command", func, args }),
        "*"
      );
    } catch {
      // Ignore cross-origin postMessage errors
    }
  }, []);

  // Reset state whenever videoKey changes
  useEffect(() => {
    setIsVideoReady(false);
    setIsMuted(true);
    if (fallbackTimerRef.current) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  }, [videoKey]);

  // Listen to YouTube IFrame API postMessage events — reveal video ONLY when actually PLAYING (state === 1)
  useEffect(() => {
    if (!videoKey) return;

    const handleMessage = (event: MessageEvent) => {
      if (
        !event.origin.includes("youtube.com") &&
        !event.origin.includes("youtube-nocookie.com")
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

      const playerState =
        data.event === "onStateChange"
          ? data.info
          : data.event === "infoDelivery"
          ? data.info?.playerState
          : undefined;

      if (playerState === 1) {
        if (fallbackTimerRef.current) {
          window.clearTimeout(fallbackTimerRef.current);
          fallbackTimerRef.current = null;
        }
        setIsVideoReady(true);
      }
    };

    window.addEventListener("message", handleMessage);
    return () => {
      window.removeEventListener("message", handleMessage);
      if (fallbackTimerRef.current) {
        window.clearTimeout(fallbackTimerRef.current);
      }
    };
  }, [videoKey]);

  // Pause video when scrolled out of view, resume when back in view
  useEffect(() => {
    if (!videoKey || !containerRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          sendYTCommand("playVideo");
        } else {
          sendYTCommand("pauseVideo");
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [videoKey, sendYTCommand]);

  const handleIframeLoad = () => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      // Subscribe to YouTube player state events
      win.postMessage(JSON.stringify({ event: "listening", id: 1 }), "*");
      win.postMessage(
        JSON.stringify({
          event: "command",
          func: "addEventListener",
          args: ["onStateChange"],
        }),
        "*"
      );
    } catch {
      // Ignore
    }
  };

  const toggleMute = () => {
    if (isMuted) {
      sendYTCommand("unMute");
      sendYTCommand("setVolume", [80]);
      setIsMuted(false);
    } else {
      sendYTCommand("mute");
      setIsMuted(true);
    }
  };

  const originParam =
    typeof window !== "undefined" ? `&origin=${encodeURIComponent(window.location.origin)}` : "";

  return (
    <div ref={containerRef} className="absolute inset-0 z-0 overflow-hidden bg-black">
      {/* Static Image Backdrop with smooth Ken Burns zoom while loading or when no trailer */}
      <img
        src={backdropPath}
        alt={title || ""}
        className={`w-full h-full object-cover object-top animate-ken-burns transition-opacity duration-1000 ease-in-out ${
          isVideoReady ? "opacity-0" : "opacity-100"
        }`}
      />

      {/* Video Backdrop via youtube-nocookie — scaled with aspect-video to cleanly crop YT UI outside bounds */}
      {videoKey && (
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

      {/* Cinematic Top & Bottom Gradients (replaces solid black bars) */}
      <div className="absolute top-0 inset-x-0 h-28 bg-gradient-to-b from-black/75 via-black/30 to-transparent z-[2] pointer-events-none" />
      <div className="absolute bottom-0 inset-x-0 h-44 bg-gradient-to-t from-background via-background/55 to-transparent z-[2] pointer-events-none" />

      {/* Mute / Unmute Floating Button (positioned above overlapping info card) */}
      {videoKey && isVideoReady && (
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
