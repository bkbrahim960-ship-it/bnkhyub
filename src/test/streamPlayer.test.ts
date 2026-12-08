import { describe, it, expect } from "vitest";
import {
  DEFAULT_PLAYER_SERVERS,
  buildPlayerServerUrl,
  isPrivateStreamServer,
  isValidPlayerServerTemplate,
} from "@/services/playerServers";
import { parseVtt } from "@/components/player/subtitleUtils";
import { getPlayableStreamUrl, getPlayableSubtitleUrl } from "@/services/streamServer";

describe("BNKhub Private Server & Player Integration", () => {
  it("registers BNKhub Pro as the primary default player server", () => {
    expect(DEFAULT_PLAYER_SERVERS[0].server_key).toBe("bnkhub");
    expect(isPrivateStreamServer(DEFAULT_PLAYER_SERVERS[0])).toBe(true);
    expect(isValidPlayerServerTemplate(DEFAULT_PLAYER_SERVERS[0].movie_url)).toBe(true);
    expect(isValidPlayerServerTemplate(DEFAULT_PLAYER_SERVERS[0].tv_url)).toBe(true);
    expect(
      buildPlayerServerUrl(DEFAULT_PLAYER_SERVERS[0], "movie", { tmdbId: 550 })
    ).toBe("bnkhub://movie/550");
    expect(
      buildPlayerServerUrl(DEFAULT_PLAYER_SERVERS[0], "tv", { tmdbId: 1396, season: 1, episode: 2 })
    ).toBe("bnkhub://tv/1396/1/2");
  });

  it("parses WebVTT cues accurately including Arabic text", () => {
    const sample = `WEBVTT

1
00:00:01.200 --> 00:00:04.500
مرحباً بكم في BNKhub

2
00:00:05.000 --> 00:00:08.000
<b>Line one</b>
Line two`;
    const cues = parseVtt(sample);
    expect(cues).toHaveLength(2);
    expect(cues[0]).toEqual({ start: 1.2, end: 4.5, text: "مرحباً بكم في BNKhub" });
    expect(cues[1]).toEqual({ start: 5, end: 8, text: "Line one\nLine two" });
  });

  it("resolves proxy playable URLs for streams and subtitles", () => {
    const streamUrl = getPlayableStreamUrl({
      name: "1080p",
      title: "Movy",
      url: "https://cdn.example.com/master.m3u8",
      proxyUrl: "/api/stream/proxy?url=https%3A%2F%2Fcdn.example.com%2Fmaster.m3u8",
      quality: "1080p",
      provider: "Movy",
      type: "hls",
    });
    expect(streamUrl).toContain("/api/stream/proxy?url=");

    const subUrl = getPlayableSubtitleUrl({
      id: "ar-1",
      url: "https://cdn.example.com/ar.srt",
      proxyUrl: "/api/stream/proxy?url=https%3A%2F%2Fcdn.example.com%2Far.srt",
      lang: "ar",
      label: "Arabic",
    });
    expect(subUrl).toContain("/api/stream/proxy?url=");
  });
});
