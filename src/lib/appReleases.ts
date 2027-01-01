import { track } from "@vercel/analytics";

export interface AppAsset {
  key: string;
  abi: string;
  size: string;
  url: string;
  version: string;
  recommended?: boolean;
}

export const SITE_ORIGIN = "https://www.bnkhub.ro.to";
export const DOWNLOAD_SHORT_URL = `${SITE_ORIGIN}/tv`;
export const DOWNLOADER_CODE = "6697345";

export const TV_REPO = "https://github.com/bkbrahim960-ship-it/BNKHUB-TV-App/releases";
export const MOBILE_REPO = "https://github.com/bkbrahim960-ship-it/BNKHUB-Mobile/releases";

export const TV_APP_INFO = {
  name: "BNKhub TV",
  packageId: "com.bnkhub.tv",
  version: "1.1.39",
  releaseDate: "2027-01-01",
  minAndroidVersion: "Android 7.0 (API 24)",
  supportedPlatforms: ["Android TV", "Google TV", "Fire TV", "Android TV Box"],
  permissions: [
    "INTERNET",
    "ACCESS_NETWORK_STATE",
    "ACCESS_WIFI_STATE",
    "REQUEST_INSTALL_PACKAGES",
    "RECORD_AUDIO",
    "FOREGROUND_SERVICE",
    "FOREGROUND_SERVICE_MEDIA_PLAYBACK",
    "RECEIVE_BOOT_COMPLETED",
  ],
  assets: [
    {
      key: "tv-universal",
      abi: "Universal · All ABIs",
      size: "194.0 MB",
      version: "1.1.39",
      url: "https://github.com/bkbrahim960-ship-it/BNKHUB-TV-App/releases/download/v1.1.39/BNKHUB-TV-Universal.apk",
      recommended: true,
    },
  ] as AppAsset[],
};

export const MOBILE_APP_INFO = {
  name: "BNKhub Android",
  packageId: "com.cinemaos.app",
  version: "1.0.0.8",
  releaseDate: "2026-12-31",
  minAndroidVersion: "Android 7.0 (API 24)",
  supportedPlatforms: ["Android Smartphones", "Android Tablets"],
  permissions: [
    "INTERNET",
    "ACCESS_NETWORK_STATE",
    "ACCESS_WIFI_STATE",
    "POST_NOTIFICATIONS",
    "FOREGROUND_SERVICE",
    "FOREGROUND_SERVICE_MEDIA_PLAYBACK",
  ],
  assets: [
    {
      key: "m-arm64",
      abi: "arm64-v8a",
      size: "65.7 MB",
      version: "1.0.0.8",
      url: "https://github.com/bkbrahim960-ship-it/BNKHUB-Mobile/releases/download/v1.0.0.8/BNKHUB-1.0.0.8-arm64-v8a.apk",
    },
    {
      key: "m-armeabi",
      abi: "armeabi-v7a",
      size: "62.7 MB",
      version: "1.0.0.8",
      url: "https://github.com/bkbrahim960-ship-it/BNKHUB-Mobile/releases/download/v1.0.0.8/BNKHUB-1.0.0.8-armeabi-v7a.apk",
    },
    {
      key: "m-universal",
      abi: "Universal · All ABIs",
      size: "179.0 MB",
      version: "1.0.0.8",
      url: "https://github.com/bkbrahim960-ship-it/BNKHUB-Mobile/releases/download/v1.0.0.8/BNKHUB-1.0.0.8-universal.apk",
      recommended: true,
    },
  ] as AppAsset[],
};

/** Privacy-conscious analytics events (no PII collected). */
export function trackAppEvent(
  event:
    | "app_page_visit"
    | "app_download_click"
    | "app_download_failure"
    | "app_platform_select"
    | "ios_pwa_guide_view",
  props: Record<string, string | number | boolean>
) {
  try {
    track(event, props);
  } catch {
    // Ignore analytics errors on non-Vercel hosts or ad-blocked clients
  }
}
