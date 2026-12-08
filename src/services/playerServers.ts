import { supabase } from "@/integrations/supabase/client";
import { getPlayerTheme } from "@/services/player";

export type PlayerMediaType = "movie" | "tv" | "both";

export interface PlayerServer {
  id: string;
  server_key: string;
  name: string;
  movie_url: string;
  tv_url: string;
  type: PlayerMediaType;
  priority: number;
  is_active: boolean;
  created_at?: string;
}

export const DEFAULT_PLAYER_SERVERS: PlayerServer[] = [
  {
    id: "bnkhub",
    server_key: "bnkhub",
    name: "BNKhub Pro",
    movie_url: "bnkhub://movie/{tmdb_id}",
    tv_url: "bnkhub://tv/{tmdb_id}/{season}/{episode}",
    type: "both",
    priority: 0,
    is_active: true,
  },
  {
    id: "vidrift",
    server_key: "vidrift",
    name: "VIDRIFT",
    movie_url:
      "https://embed.vidrift.net/embed/movie/{tmdb_id}?brand=BNKhub&brandColor={theme}&brandLogo={logo}&watermark=1&sub=ar&showTitle=1&download=1&exit=1&controlBg=gradient&uiScale=1.25&caps=0&title={title}&poster={poster}",
    tv_url:
      "https://embed.vidrift.net/embed/tv/{tmdb_id}/{season}/{episode}?brand=BNKhub&brandColor={theme}&brandLogo={logo}&watermark=1&sub=ar&showTitle=1&download=1&exit=1&controlBg=gradient&uiScale=1.25&caps=0&title={title}&poster={poster}",
    type: "both",
    priority: 1,
    is_active: true,
  },
  {
    id: "cinemaos",
    server_key: "cinemaos",
    name: "CINEMAOS",
    movie_url:
      "https://cinemaos.tech/player/{tmdb_id}?language=ar&theme={theme}&subtitle=ar&sub=ar&noads=1",
    tv_url:
      "https://cinemaos.tech/player/{tmdb_id}/{season}/{episode}?language=ar&theme={theme}&subtitle=ar&sub=ar&noads=1",
    type: "both",
    priority: 2,
    is_active: true,
  },
  {
    id: "vidly",
    server_key: "vidly",
    name: "Vidly Pro",
    movie_url:
      "https://vidly.pro/movie/{tmdb_id}?theme=aurora&color={theme}&autoplay=1&audioPicker=1&sub=ar&subtitle=ar&lang=ar",
    tv_url:
      "https://vidly.pro/tv/{tmdb_id}/{season}/{episode}?theme=aurora&color={theme}&autoplay=1&audioPicker=1&sub=ar&subtitle=ar&lang=ar&nextEpisode=1",
    type: "both",
    priority: 3,
    is_active: true,
  },
];

const SUPPORTED_TEMPLATE_TOKENS = new Set([
  "tmdb_id",
  "tmdb",
  "imdb_id",
  "imdb",
  "season",
  "s",
  "episode",
  "e",
  "theme",
  "logo",
  "title",
  "poster",
]);

export const isValidPlayerServerTemplate = (template: string): boolean => {
  const unknownTokens = [...template.matchAll(/\{([a-z_]+)\}/gi)].some(
    (match) => !SUPPORTED_TEMPLATE_TOKENS.has(match[1].toLowerCase())
  );
  if (unknownTokens) return false;

  try {
    const sampleUrl = template.replace(/\{([a-z_]+)\}/gi, "1");
    const proto = new URL(sampleUrl).protocol;
    return proto === "https:" || proto === "bnkhub:";
  } catch {
    return false;
  }
};

export const isPrivateStreamServer = (server?: PlayerServer | null): boolean =>
  Boolean(
    server &&
      (server.server_key === "bnkhub" ||
        server.movie_url?.startsWith("bnkhub://") ||
        server.tv_url?.startsWith("bnkhub://"))
  );

let serverRequest: Promise<PlayerServer[]> | null = null;

export const normalizePlayerServer = (row: any): PlayerServer => ({
  id: String(row.id || row.server_key),
  server_key: String(row.server_key || `custom-${row.id}`),
  name: String(row.name || "Server"),
  movie_url: String(row.movie_url || row.url_pattern || ""),
  tv_url: String(row.tv_url || row.url_pattern || ""),
  type: row.type === "movie" || row.type === "tv" ? row.type : "both",
  priority: Number.isFinite(Number(row.priority)) ? Number(row.priority) : 100,
  is_active: row.is_active !== false,
  created_at: row.created_at ? String(row.created_at) : undefined,
});

export const mergePlayerServersWithDefaults = (rows: PlayerServer[]): PlayerServer[] => {
  const byKey = new Map(rows.map((server) => [server.server_key, server]));
  DEFAULT_PLAYER_SERVERS.forEach((server) => {
    if (!byKey.has(server.server_key)) byKey.set(server.server_key, server);
  });
  return [...byKey.values()].sort(
    (a, b) => a.priority - b.priority || a.server_key.localeCompare(b.server_key)
  );
};

export const invalidatePlayerServersCache = () => {
  serverRequest = null;
};

export const getPlayerServers = async (refresh = false): Promise<PlayerServer[]> => {
  if (refresh || !serverRequest) {
    serverRequest = (async () => {
      try {
        const { data, error } = await (supabase as any)
          .from("custom_servers")
          .select("id, server_key, name, url_pattern, movie_url, tv_url, type, priority, is_active, created_at")
          .order("priority", { ascending: true });
        if (error) throw error;
        return mergePlayerServersWithDefaults((data || []).map(normalizePlayerServer));
      } catch (error) {
        console.warn("Using default player servers until the server table is available.", error);
        return [...DEFAULT_PLAYER_SERVERS];
      }
    })();
  }
  return serverRequest;
};

export const getEnabledPlayerServers = async (
  mediaType: Exclude<PlayerMediaType, "both">
): Promise<PlayerServer[]> => {
  const allServers = await getPlayerServers();
  const matching = allServers.filter(
    (server) =>
      server.is_active &&
      (server.type === "both" || server.type === mediaType) &&
      isValidPlayerServerTemplate(mediaType === "movie" ? server.movie_url : server.tv_url)
  );
  return matching.length
    ? matching
    : DEFAULT_PLAYER_SERVERS.filter(
        (server) => server.type === "both" || server.type === mediaType
      );
};

export const savePlayerServers = async (servers: PlayerServer[]) => {
  const rows = servers.map((server, index) => ({
    server_key: server.server_key,
    name: server.name.trim(),
    url_pattern: server.movie_url.trim(),
    movie_url: server.movie_url.trim(),
    tv_url: server.tv_url.trim(),
    type: server.type,
    priority: index + 1,
    is_active: server.is_active,
  }));

  const { error } = await (supabase as any)
    .from("custom_servers")
    .upsert(rows, { onConflict: "server_key" });
  if (error) throw error;
  invalidatePlayerServersCache();
};

export const savePlayerServer = async (server: PlayerServer) => {
  const { error } = await (supabase as any)
    .from("custom_servers")
    .upsert(
      {
        server_key: server.server_key,
        name: server.name.trim(),
        url_pattern: server.movie_url.trim(),
        movie_url: server.movie_url.trim(),
        tv_url: server.tv_url.trim(),
        type: server.type,
        priority: server.priority,
        is_active: server.is_active,
      },
      { onConflict: "server_key" }
    );
  if (error) throw error;
  invalidatePlayerServersCache();
};

export const deletePlayerServer = async (serverKey: string) => {
  const { error } = await (supabase as any)
    .from("custom_servers")
    .delete()
    .eq("server_key", serverKey);
  if (error) throw error;
  invalidatePlayerServersCache();
};

export const getPlayerSourceIndex = (
  servers: PlayerServer[],
  params: URLSearchParams
): number => {
  const serverKey = params.get("server");
  if (serverKey) {
    const index = servers.findIndex((server) => server.server_key === serverKey);
    if (index >= 0) return index;
  }

  const legacySource = params.get("src");
  const legacyIndex = legacySource?.match(/^S(\d+)$/i);
  if (legacyIndex) {
    return Math.min(Math.max(Number(legacyIndex[1]) - 1, 0), Math.max(servers.length - 1, 0));
  }

  if (legacySource) {
    const index = servers.findIndex((server) => server.server_key === legacySource);
    if (index >= 0) return index;
  }
  return 0;
};

const getSiteLogoUrl = () =>
  typeof window !== "undefined" && window.location.protocol === "https:"
    ? `${window.location.origin}/logo.png`
    : "https://bnk-huub.vercel.app/logo.png";

export const buildPlayerServerUrl = (
  server: PlayerServer,
  mediaType: "movie" | "tv",
  values: {
    tmdbId: number | string;
    imdbId?: string;
    season?: number;
    episode?: number;
    title?: string;
    poster?: string;
  }
): string => {
  const template = mediaType === "movie" ? server.movie_url : server.tv_url;
  const theme = getPlayerTheme().primary.replace("#", "").toLowerCase();
  const placeholders: Record<string, string> = {
    tmdb_id: encodeURIComponent(String(values.tmdbId)),
    tmdb: encodeURIComponent(String(values.tmdbId)),
    imdb_id: encodeURIComponent(values.imdbId || ""),
    imdb: encodeURIComponent(values.imdbId || ""),
    season: encodeURIComponent(String(values.season ?? "")),
    s: encodeURIComponent(String(values.season ?? "")),
    episode: encodeURIComponent(String(values.episode ?? "")),
    e: encodeURIComponent(String(values.episode ?? "")),
    theme,
    logo: encodeURIComponent(getSiteLogoUrl()),
    title: encodeURIComponent(values.title || ""),
    poster: encodeURIComponent(values.poster || ""),
  };
  const resolvedUrl = template.replace(/\{([a-z_]+)\}/gi, (token, key: string) =>
    Object.prototype.hasOwnProperty.call(placeholders, key.toLowerCase())
      ? placeholders[key.toLowerCase()]
      : token
  );

  try {
    const parsed = new URL(resolvedUrl);
    return (parsed.protocol === "https:" || parsed.protocol === "bnkhub:") && !/[{}]/.test(resolvedUrl)
      ? parsed.href
      : "";
  } catch {
    return "";
  }
};
