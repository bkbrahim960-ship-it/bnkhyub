/**
 * Lightweight WebVTT parser and Wyzie subtitle fetcher for BNKhub StreamPlayer.
 */

export interface VttCue {
  start: number;
  end: number;
  text: string;
}

function parseTimestamp(ts: string): number {
  const clean = ts.trim().replace(",", ".");
  const parts = clean.split(":").map(Number);
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  return parts[0] || 0;
}

export function parseVtt(vttText: string): VttCue[] {
  const lines = String(vttText || "")
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n")
    .split("\n");

  const cues: VttCue[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trim();
    if (line.includes("-->")) {
      const [rawStart, rawEnd] = line.split("-->");
      const start = parseTimestamp(rawStart);
      const end = parseTimestamp((rawEnd || "").trim().split(/\s+/)[0]);
      i++;
      const textLines: string[] = [];
      while (i < lines.length && lines[i].trim() !== "") {
        textLines.push(lines[i].replace(/<[^>]+>/g, ""));
        i++;
      }
      const text = textLines.join("\n").trim();
      if (text && end > start) {
        cues.push({ start, end, text });
      }
    }
    i++;
  }
  return cues;
}

export interface ExternalSubtitleTrack {
  id: string;
  url: string;
  proxyUrl?: string;
  lang: string;
  label: string;
}

export async function fetchWyzieSubtitles(params: {
  tmdbId: string | number;
  type: "movie" | "tv" | "anime";
  season?: number;
  episode?: number;
}): Promise<ExternalSubtitleTrack[]> {
  if (!/^\d+$/.test(String(params.tmdbId))) return [];
  try {
    const qs = new URLSearchParams({ id: String(params.tmdbId) });
    if (params.type !== "movie" && params.season && params.episode) {
      qs.set("season", String(params.season));
      qs.set("episode", String(params.episode));
    }
    const key = import.meta.env.VITE_WYZIE_KEY as string | undefined;
    if (key) qs.set("key", key);
    const res = await fetch(`https://sub.wyzie.ru/search?${qs.toString()}`, {
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data)) return [];
    return data
      .filter((item: any) => item?.url)
      .slice(0, 20)
      .map((item: any, idx: number) => {
        const lang = String(item.language || "en").toLowerCase();
        const label = item.display || item.languageName || lang.toUpperCase();
        const rawUrl = String(item.url);
        return {
          id: `wyzie-${idx}-${lang}`,
          url: rawUrl,
          proxyUrl: `/api/stream/proxy?url=${encodeURIComponent(rawUrl)}`,
          lang,
          label: `${label}${item.isHearingImpaired ? " (HI)" : ""}`,
        };
      });
  } catch {
    return [];
  }
}
