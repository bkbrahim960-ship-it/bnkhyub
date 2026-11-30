/**
 * BNKhub — Notification Service (Capacitor Push + Web/PWA Local Notifications)
 * Handles permissions, native push registration, local notifications,
 * and automatic checks for new episodes on followed/watched series.
 */
import { Capacitor } from "@capacitor/core";
import { PushNotifications } from "@capacitor/push-notifications";
import { toast } from "sonner";
import { getSeriesDetails } from "./tmdb";
import { getRecentHistory } from "./watchHistory";
import { getUserFavorites } from "./favorites";

const PREF_KEY = "bnkhub_notifications_enabled";
const NOTIFIED_KEY = "bnkhub_notified_episodes";
const LAST_CHECK_KEY = "bnkhub_last_notif_check";
const CHECK_INTERVAL_MS = 1000 * 60 * 60 * 6; // 6 hours

export interface LocalNotificationPayload {
  title: string;
  body: string;
  url?: string;
  icon?: string;
  tag?: string;
}

export const isNotificationsSupported = (): boolean => {
  if (typeof window === "undefined") return false;
  return Capacitor.isNativePlatform() || "Notification" in window;
};

export const isNotificationsEnabled = (): boolean => {
  if (typeof window === "undefined") return false;
  const saved = localStorage.getItem(PREF_KEY);
  if (Capacitor.isNativePlatform()) {
    return saved === "1";
  }
  if ("Notification" in window) {
    return Notification.permission === "granted" && saved !== "0";
  }
  return false;
};

export const setNotificationsEnabledPref = (enabled: boolean): void => {
  if (typeof window === "undefined") return;
  localStorage.setItem(PREF_KEY, enabled ? "1" : "0");
};

/**
 * Request permission for notifications (Native Capacitor or Browser Web Notifications).
 */
export const requestNotificationPermission = async (): Promise<boolean> => {
  if (!isNotificationsSupported()) return false;

  if (Capacitor.isNativePlatform()) {
    try {
      let perm = await PushNotifications.checkPermissions();
      if (perm.receive === "prompt") {
        perm = await PushNotifications.requestPermissions();
      }
      const granted = perm.receive === "granted";
      if (granted) {
        await PushNotifications.register();
        setNotificationsEnabledPref(true);
      }
      return granted;
    } catch (err) {
      console.error("[Notifications] Capacitor permission error:", err);
      return false;
    }
  }

  if ("Notification" in window) {
    try {
      const permission = await Notification.requestPermission();
      const granted = permission === "granted";
      setNotificationsEnabledPref(granted);
      return granted;
    } catch (err) {
      console.error("[Notifications] Web permission error:", err);
      return false;
    }
  }

  return false;
};

/**
 * Initialize Capacitor push listeners if running on a native device.
 */
export const initNotifications = async (): Promise<void> => {
  if (typeof window === "undefined") return;

  if (Capacitor.isNativePlatform()) {
    try {
      const perm = await PushNotifications.checkPermissions();
      if (perm.receive === "granted") {
        await PushNotifications.register();
      }

      PushNotifications.addListener("registration", (token) => {
        localStorage.setItem("bnkhub_push_token", token.value);
      });

      PushNotifications.addListener("registrationError", (err) => {
        console.warn("[Push] Registration error:", err);
      });

      PushNotifications.addListener("pushNotificationReceived", (notification) => {
        toast.info(notification.title || "BNKhub", {
          description: notification.body,
        });
      });

      PushNotifications.addListener("pushNotificationActionPerformed", (action) => {
        const url = action.notification?.data?.url;
        if (url && typeof window !== "undefined") {
          window.location.href = url;
        }
      });
    } catch (err) {
      console.warn("[Push] Init skipped:", err);
    }
  }
};

/**
 * Display a local notification via Service Worker (preferred for PWA),
 * Browser Notification API, and/or in-app toast.
 */
export const sendLocalNotification = async ({
  title,
  body,
  url = "/",
  icon = "/icon.png",
  tag,
}: LocalNotificationPayload): Promise<boolean> => {
  if (typeof window === "undefined") return false;

  // Always show an in-app toast if the user is actively viewing the app
  toast.info(title, { description: body });

  if (!isNotificationsEnabled()) return false;

  try {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && "showNotification" in reg) {
        await reg.showNotification(title, {
          body,
          icon,
          badge: "/icon.png",
          tag,
          data: { url },
        });
        return true;
      }
    }

    if ("Notification" in window && Notification.permission === "granted") {
      const notif = new Notification(title, { body, icon, tag });
      notif.onclick = () => {
        window.focus();
        if (url) window.location.href = url;
      };
      return true;
    }
  } catch (err) {
    console.warn("[Notifications] Local show failed:", err);
  }

  return false;
};

const getNotifiedMap = (): Record<string, string> => {
  try {
    const raw = localStorage.getItem(NOTIFIED_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const saveNotifiedMap = (map: Record<string, string>) => {
  try {
    localStorage.setItem(NOTIFIED_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
};

/**
 * Checks the user's watched / favorite TV series for newly aired episodes
 * (within the last 14 days) and sends a local notification once per episode.
 */
export const checkNewEpisodesAndFavorites = async (
  userId: string,
  lang: string = "ar"
): Promise<void> => {
  if (typeof window === "undefined" || !navigator.onLine) return;
  if (!isNotificationsEnabled()) return;

  const lastCheck = Number(localStorage.getItem(LAST_CHECK_KEY) || "0");
  if (Date.now() - lastCheck < CHECK_INTERVAL_MS) return;

  localStorage.setItem(LAST_CHECK_KEY, String(Date.now()));

  try {
    const [history, favorites] = await Promise.all([
      getRecentHistory(userId, 15).catch(() => []),
      getUserFavorites(userId).catch(() => []),
    ]);

    const tvIds = new Set<number>();
    favorites.filter((f) => f.media_type === "tv").forEach((f) => tvIds.add(f.tmdb_id));
    history.filter((h) => h.media_type === "tv").forEach((h) => tvIds.add(h.tmdb_id));

    const targetIds = Array.from(tvIds).slice(0, 5);
    if (targetIds.length === 0) return;

    const notified = getNotifiedMap();
    const tmdbLocale = lang === "ar" ? "ar-SA" : lang === "fr" ? "fr-FR" : "en-US";
    const fourteenDaysAgo = Date.now() - 1000 * 60 * 60 * 24 * 14;

    for (const id of targetIds) {
      try {
        const details: any = await getSeriesDetails(id, tmdbLocale);
        const lastEp = details?.last_episode_to_air;
        if (!lastEp || !lastEp.air_date) continue;

        const airTime = new Date(lastEp.air_date).getTime();
        if (Number.isNaN(airTime) || airTime < fourteenDaysAgo) continue;

        const epKey = `tv-${id}-S${lastEp.season_number}E${lastEp.episode_number}`;
        if (notified[epKey]) continue;

        notified[epKey] = new Date().toISOString();
        saveNotifiedMap(notified);

        const title =
          lang === "ar"
            ? `حلقة جديدة من ${details.name}`
            : lang === "fr"
            ? `Nouvel épisode de ${details.name}`
            : `New episode of ${details.name}`;

        const body =
          lang === "ar"
            ? `الموسم ${lastEp.season_number} • الحلقة ${lastEp.episode_number}${lastEp.name ? ` — ${lastEp.name}` : ""}`
            : `S${lastEp.season_number}E${lastEp.episode_number}${lastEp.name ? ` — ${lastEp.name}` : ""}`;

        await sendLocalNotification({
          title,
          body,
          url: `/series/${id}`,
          tag: epKey,
        });
      } catch {
        // Skip single series error
      }
    }
  } catch (err) {
    console.warn("[Notifications] Episode check failed:", err);
  }
};
