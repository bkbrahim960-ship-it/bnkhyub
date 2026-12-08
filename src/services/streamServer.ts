/**
 * Client service for the BNKhub Private Streaming Server (CinemaOS-derived scrapers + HLS/MP4 proxy).
 */

export interface StreamSubtitle {
  id: string;
  url: string;
  proxyUrl?: string;
  lang: string;
  label: string;
}

export interface StreamSkipSegment {
  start: number;
  end: number;
}

export interface StreamSource {
  name: string;
  title: string;
  url: string;
  playUrl?: string;
  proxyUrl?: string;
  directUrl?: string;
  quality: string;
  size?: string | null;
  language?: string | null;
  provider: string;
  type: "hls" | "mp4" | "mkv" | "dash";
  headers?: Record<string, string>;
  subtitles?: StreamSubtitle[];
  skip?: {
    intro?: StreamSkipSegment;
    outro?: StreamSkipSegment;
  } | null;
}

export interface ProviderStat {
  id: string;
  provider: string;
  count: number;
  ms: number;
}

export interface StreamScrapeResponse {
  success?: boolean;
  tmdbId: string;
  type: "movie" | "tv" | "anime";
  season: number;
  episode: number;
  isAnime: boolean;
  cached: boolean;
  count: number;
  providers: ProviderStat[];
  streams: StreamSource[];
}

export const getStreamServerBase = (): string => {
  if (typeof window !== "undefined") {
    const custom = localStorage.getItem("bnkhub_stream_server_url");
    if (custom && /^https?:\/\//i.test(custom)) {
      return custom.replace(/\/+$/, "");
    }
  }
  const envUrl = import.meta.env.VITE_STREAM_SERVER_URL as string | undefined;
  if (envUrl && /^https?:\/\//i.test(envUrl)) {
    return envUrl.replace(/\/+$/, "");
  }
  return "";
};

export const resolveStreamMediaUrl = (rawPath?: string): string => {
  if (!rawPath) return "";
  if (/^https?:\/\//i.test(rawPath)) return rawPath;
  const base = getStreamServerBase();
  return base ? `${base}${rawPath.startsWith("/") ? rawPath : `/${rawPath}`}` : rawPath;
};

export const getPlayableStreamUrl = (stream: StreamSource): string => {
  return resolveStreamMediaUrl(stream.playUrl || stream.proxyUrl || stream.url);
};

export const getPlayableSubtitleUrl = (sub: StreamSubtitle): string => {
  return resolveStreamMediaUrl(sub.proxyUrl || sub.url);
};

export const fetchStreamsOnce = async (params: {
  tmdbId: string | number;
  type: "movie" | "tv" | "anime";
  season?: number;
  episode?: number;
  provider?: string;
  refresh?: boolean;
}): Promise<StreamScrapeResponse> => {
  const qs = new URLSearchParams({
    tmdbId: String(params.tmdbId),
    type: params.type,
    season: String(params.season || 1),
    episode: String(params.episode || 1),
  });
  if (params.provider) qs.set("provider", params.provider);
  if (params.refresh) qs.set("refresh", "1");

  const base = getStreamServerBase();
  const res = await fetch(`${base}/api/stream/sources?${qs.toString()}`);
  if (!res.ok) {
    throw new Error(`Stream server returned HTTP ${res.status}`);
  }
  return res.json();
};

export interface PlannedProvider {
  id: string;
  provider: string;
  priorityTier?: boolean;
}

export interface StreamPlanEvent {
  isAnime: boolean;
  cached: boolean;
  stagePercent: number;
  providers: PlannedProvider[];
}

export interface StreamProviderChunk {
  id: string;
  provider: string;
  count?: number;
  ms?: number;
  completed?: number;
  total?: number;
  stagePercent?: number;
  streams: StreamSource[];
}

export const subscribeToStreams = (
  params: {
    tmdbId: string | number;
    type: "movie" | "tv" | "anime";
    season?: number;
    episode?: number;
    refresh?: boolean;
  },
  callbacks: {
    onStart?: () => void;
    onPlan?: (plan: StreamPlanEvent) => void;
    onProvider?: (chunk: StreamProviderChunk) => void;
    onDone?: (result: StreamScrapeResponse) => void;
    onError?: (message: string) => void;
  }
): (() => void) => {
  const qs = new URLSearchParams({
    tmdbId: String(params.tmdbId),
    type: params.type,
    season: String(params.season || 1),
    episode: String(params.episode || 1),
  });
  if (params.refresh) qs.set("refresh", "1");

  const base = getStreamServerBase();
  let closed = false;
  let completed = false;
  let es: EventSource | null = null;

  const fallbackFetch = async () => {
    try {
      const data = await fetchStreamsOnce(params);
      if (!closed) {
        completed = true;
        callbacks.onDone?.(data);
      }
    } catch (err: any) {
      if (!closed) {
        callbacks.onError?.(err?.message || "Stream server unreachable");
      }
    }
  };

  if (typeof EventSource === "undefined") {
    callbacks.onStart?.();
    fallbackFetch();
    return () => {
      closed = true;
    };
  }

  try {
    es = new EventSource(`${base}/api/stream/sse?${qs.toString()}`);

    es.addEventListener("start", () => {
      if (!closed) callbacks.onStart?.();
    });

    es.addEventListener("plan", (ev) => {
      if (closed) return;
      try {
        const parsed = JSON.parse((ev as MessageEvent).data);
        callbacks.onPlan?.(parsed);
      } catch {}
    });

    es.addEventListener("provider", (ev) => {
      if (closed) return;
      try {
        const parsed = JSON.parse((ev as MessageEvent).data);
        callbacks.onProvider?.(parsed);
      } catch {}
    });

    es.addEventListener("done", (ev) => {
      if (closed) return;
      completed = true;
      try {
        const parsed = JSON.parse((ev as MessageEvent).data);
        callbacks.onDone?.(parsed);
      } catch (err: any) {
        callbacks.onError?.(err?.message || "Invalid stream response");
      } finally {
        es?.close();
      }
    });

    es.addEventListener("error", () => {
      if (closed || completed) return;
      es?.close();
      fallbackFetch();
    });
  } catch {
    fallbackFetch();
  }

  return () => {
    closed = true;
    es?.close();
  };
};
