/**
 * BNKhub — Notification Service (Auto-Enabled + Capacitor Push + Web/PWA Local Notifications)
 * Automatically activates without manual toggle, supports multiple notification types:
 * 1. Short-absence & daily inactivity reminders ("لم تدخل اليوم")
 * 2. Continue watching reminders ("أكمل مشاهدة...")
 * 3. New episode alerts for watched/favorite TV series
 * 4. Daily trending pick recommendations
 */
import { Capacitor } from "@capacitor/core";
import { PushNotifications } from "@capacitor/push-notifications";
import { toast } from "sonner";
import { getSeriesDetails, getTrendingMovies } from "./tmdb";
import { getRecentHistory } from "./watchHistory";
import { getUserFavorites } from "./favorites";
import { supabase } from "@/integrations/supabase/client";

const VAPID_PUBLIC_KEY =
  import.meta.env.VITE_VAPID_PUBLIC_KEY ||
  "BOwUtoFe_mLEKd7-AZVcRJxrI0kogkpkagqq3Sdtjqvj6pzq85UlHIFPyZI8-cvoKrgxDE5kbjiRUnksw5Xipuk";

const PREF_KEY = "bnkhub_notifications_enabled";
const NOTIFIED_KEY = "bnkhub_notified_episodes";
const LAST_CHECK_KEY = "bnkhub_last_notif_check";
const LAST_VISIT_KEY = "bnkhub_last_visit_at";
const LAST_INACTIVITY_NOTIF_KEY = "bnkhub_last_inactivity_notif_at";
const LAST_RESUME_NOTIF_KEY = "bnkhub_last_resume_notif_at";
const LAST_TRENDING_NOTIF_KEY = "bnkhub_last_trending_notif_at";

const CHECK_INTERVAL_MS = 1000 * 60 * 60 * 4; // 4 hours
const SHORT_ABSENCE_MS = 1000 * 60 * 60 * 4; // 4 hours
const INACTIVITY_THRESHOLD_MS = 1000 * 60 * 60 * 20; // 20 hours ("haven't visited today")
const RESUME_REMINDER_MS = 1000 * 60 * 60 * 12; // 12 hours
const TRENDING_REMINDER_MS = 1000 * 60 * 60 * 24; // 24 hours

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

/**
 * Enabled automatically by default unless the user explicitly turned it off ("0").
 */
export const isNotificationsEnabled = (): boolean => {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(PREF_KEY) !== "0";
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
      if (Notification.permission === "granted") {
        setNotificationsEnabledPref(true);
        return true;
      }
      if (Notification.permission === "denied") {
        return false;
      }
      const permission = await Notification.requestPermission();
      const granted = permission === "granted";
      if (granted) setNotificationsEnabledPref(true);
      return granted;
    } catch (err) {
      console.error("[Notifications] Web permission error:", err);
      return false;
    }
  }

  return false;
};

/**
 * Automatically initialize notifications:
 * - On Capacitor: requests & registers push notifications immediately.
 * - On Web/PWA: enables by default and auto-requests browser permission on first user tap/key.
 */
export const initNotifications = async (): Promise<void> => {
  if (typeof window === "undefined") return;

  // Default to enabled on first visit
  if (localStorage.getItem(PREF_KEY) === null) {
    setNotificationsEnabledPref(true);
  }

  if (Capacitor.isNativePlatform()) {
    try {
      let perm = await PushNotifications.checkPermissions();
      if (perm.receive === "prompt" && isNotificationsEnabled()) {
        perm = await PushNotifications.requestPermissions();
      }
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
    return;
  }

  // Web/PWA: auto-request native Notification permission on first user interaction if still "default"
  if ("Notification" in window && Notification.permission === "default" && isNotificationsEnabled()) {
    const autoAsk = () => {
      window.removeEventListener("pointerdown", autoAsk);
      window.removeEventListener("keydown", autoAsk);
      if (Notification.permission === "default" && isNotificationsEnabled()) {
        Notification.requestPermission()
          .then((res) => {
            if (res === "granted") {
              const lang = localStorage.getItem("bnkhub_lang") || "ar";
              syncVisitWithServiceWorker(lang);
              subscribeToWebPush("guest", lang);
            }
          })
          .catch(() => {});
      }
    };
    window.addEventListener("pointerdown", autoAsk, { once: true, passive: true });
    window.addEventListener("keydown", autoAsk, { once: true, passive: true });
  }
};

/**
 * Display a local notification via Service Worker (preferred for PWA),
 * Browser Notification API, and in-app toast.
 */
export const sendLocalNotification = async ({
  title,
  body,
  url = "/",
  icon = "/icon.png",
  tag,
}: LocalNotificationPayload): Promise<boolean> => {
  if (typeof window === "undefined" || !isNotificationsEnabled()) return false;

  // Always show an in-app toast so the user sees it immediately even without OS permission
  toast.info(title, { description: body });

  try {
    if ("serviceWorker" in navigator && Notification.permission === "granted") {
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

  return true;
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
): Promise<boolean> => {
  if (typeof window === "undefined" || !navigator.onLine) return false;
  if (!isNotificationsEnabled()) return false;

  const lastCheck = Number(localStorage.getItem(LAST_CHECK_KEY) || "0");
  if (Date.now() - lastCheck < CHECK_INTERVAL_MS) return false;

  localStorage.setItem(LAST_CHECK_KEY, String(Date.now()));
  let sentAny = false;

  try {
    const [history, favorites] = await Promise.all([
      getRecentHistory(userId, 15).catch(() => []),
      getUserFavorites(userId).catch(() => []),
    ]);

    const tvIds = new Set<number>();
    favorites.filter((f) => f.media_type === "tv").forEach((f) => tvIds.add(f.tmdb_id));
    history.filter((h) => h.media_type === "tv").forEach((h) => tvIds.add(h.tmdb_id));

    const targetIds = Array.from(tvIds).slice(0, 5);
    if (targetIds.length === 0) return false;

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
        sentAny = true;
      } catch {
        // Skip single series error
      }
    }
  } catch (err) {
    console.warn("[Notifications] Episode check failed:", err);
  }

  return sentAny;
};

/**
 * Sends a localized "You haven't visited us today / We miss you" reminder notification.
 */
export const sendInactivityReminder = async (lang: string = "ar"): Promise<boolean> => {
  const title =
    lang === "ar"
      ? "اشتقنا لك في BNKhub! 🎬"
      : lang === "fr"
      ? "Vous nous manquez sur BNKhub ! 🎬"
      : "We miss you on BNKhub! 🎬";

  const body =
    lang === "ar"
      ? "لم تدخل اليوم — أفلام ومسلسلات جديدة وحلقات محدثة بانتظارك!"
      : lang === "fr"
      ? "Vous n'êtes pas passé aujourd'hui — de nouveaux films et séries vous attendent !"
      : "You haven't visited today — new movies & episodes are waiting for you!";

  return sendLocalNotification({
    title,
    body,
    url: "/",
    tag: "bnkhub-daily-reminder",
  });
};

/**
 * Sends a Continue Watching reminder for the user's most recent item.
 */
export const checkContinueWatchingNotification = async (
  userId: string,
  lang: string = "ar"
): Promise<boolean> => {
  if (typeof window === "undefined" || !isNotificationsEnabled()) return false;

  const now = Date.now();
  const lastResumeNotif = Number(localStorage.getItem(LAST_RESUME_NOTIF_KEY) || "0");
  if (now - lastResumeNotif < RESUME_REMINDER_MS) return false;

  const history = await getRecentHistory(userId, 5).catch(() => []);
  if (history.length === 0) return false;

  const latest = history[0];
  const watchedAt = new Date(latest.watched_at).getTime();
  // Remind if watched more than 2 hours ago
  if (Number.isNaN(watchedAt) || now - watchedAt < 1000 * 60 * 60 * 2) return false;

  localStorage.setItem(LAST_RESUME_NOTIF_KEY, String(now));
  const epLabel =
    latest.media_type === "tv" && latest.season_number && latest.episode_number
      ? ` (S${latest.season_number}E${latest.episode_number})`
      : "";

  return sendLocalNotification({
    title: lang === "ar" ? `أكمل مشاهدة ${latest.title} ⏯️` : `Reprendre ${latest.title} ⏯️`,
    body:
      lang === "ar"
        ? `توقفت عند ${latest.title}${epLabel} — اضغط للمتابعة فوراً!`
        : `Reprenez là où vous vous êtes arrêté${epLabel}.`,
    url: latest.media_type === "tv" ? `/series/${latest.tmdb_id}` : `/movie/${latest.tmdb_id}`,
    tag: `bnkhub-resume-${latest.tmdb_id}`,
  });
};

/**
 * Sends a daily trending movie recommendation notification.
 */
export const checkTrendingRecommendationNotification = async (
  lang: string = "ar"
): Promise<boolean> => {
  if (typeof window === "undefined" || !navigator.onLine || !isNotificationsEnabled()) return false;

  const now = Date.now();
  const lastTrendingNotif = Number(localStorage.getItem(LAST_TRENDING_NOTIF_KEY) || "0");
  if (now - lastTrendingNotif < TRENDING_REMINDER_MS) return false;

  try {
    const tmdbLocale = lang === "ar" ? "ar-SA" : lang === "fr" ? "fr-FR" : "en-US";
    const res = await getTrendingMovies(tmdbLocale, 1);
    const top = res?.results?.[0];
    if (!top) return false;

    localStorage.setItem(LAST_TRENDING_NOTIF_KEY, String(now));
    return sendLocalNotification({
      title: lang === "ar" ? `🔥 ترشيح اليوم: ${top.title}` : `🔥 Tendance du jour : ${top.title}`,
      body:
        lang === "ar"
          ? `تقييم ${top.vote_average.toFixed(1)} ★ — شاهده الآن مجاناً على BNKhub!`
          : `Note ${top.vote_average.toFixed(1)} ★ — Regardez-le maintenant sur BNKhub !`,
      url: `/movie/${top.id}`,
      tag: `bnkhub-trending-${top.id}`,
    });
  } catch {
    return false;
  }
};

const urlBase64ToUint8Array = (base64String: string): Uint8Array => {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
};

/**
 * Subscribes the browser to Web Push (VAPID) and saves/updates the subscription
 * in Supabase `push_subscriptions` so notifications can arrive even when the site is closed.
 */
export const subscribeToWebPush = async (
  userId: string = "guest",
  lang: string = "ar"
): Promise<boolean> => {
  if (typeof window === "undefined") return false;
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) return false;
  if (!("Notification" in window) || Notification.permission !== "granted") return false;
  if (!VAPID_PUBLIC_KEY) return false;

  try {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) as BufferSource,
      });
    }

    const json = sub.toJSON();
    if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) return false;

    await (supabase as any).from("push_subscriptions").upsert(
      {
        endpoint: json.endpoint,
        p256dh: json.keys.p256dh,
        auth: json.keys.auth,
        user_id: userId,
        lang,
        last_visit_at: new Date().toISOString(),
      },
      { onConflict: "endpoint" }
    );

    return true;
  } catch (err) {
    console.warn("[WebPush] Subscribe skipped:", err);
    return false;
  }
};

/**
 * Syncs last visit timestamp & language with the Service Worker and registers
 * Periodic Background Sync (when supported by browser/PWA) to notify even if closed.
 */
export const syncVisitWithServiceWorker = async (lang: string = "ar"): Promise<void> => {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

  try {
    const reg = await navigator.serviceWorker.ready;
    const payload = {
      type: "UPDATE_LAST_VISIT",
      timestamp: Date.now(),
      lang,
      enabled: isNotificationsEnabled(),
    };

    if (navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage(payload);
    } else if (reg.active) {
      reg.active.postMessage(payload);
    }

    if ("periodicSync" in reg && isNotificationsEnabled()) {
      try {
        await (reg as any).periodicSync.register("bnkhub-inactivity-check", {
          minInterval: 6 * 60 * 60 * 1000, // 6 hours
        });
      } catch {
        // Permission or browser policy may disallow periodicSync; silent fallback
      }
    }
  } catch {
    // Ignore SW sync errors
  }
};

/**
 * Runs the full smart notification pipeline on visit:
 * 1. Daily inactivity reminder (>= 20h) OR short-absence reminder (>= 4h)
 * 2. Continue watching reminder
 * 3. New episode alerts
 * 4. Daily trending pick
 */
export const recordVisitAndRunSmartNotifications = async (
  userId: string,
  lang: string = "ar"
): Promise<void> => {
  if (typeof window === "undefined") return;

  const now = Date.now();
  const prevVisit = Number(localStorage.getItem(LAST_VISIT_KEY) || "0");
  const lastInactivityNotif = Number(localStorage.getItem(LAST_INACTIVITY_NOTIF_KEY) || "0");

  localStorage.setItem(LAST_VISIT_KEY, String(now));
  syncVisitWithServiceWorker(lang);

  if (!isNotificationsEnabled()) return;

  // Keep Web Push subscription synced in Supabase for background/closed-tab delivery
  subscribeToWebPush(userId, lang);

  let notifiedThisVisit = false;

  if (prevVisit > 0 && now - prevVisit >= INACTIVITY_THRESHOLD_MS && now - lastInactivityNotif >= INACTIVITY_THRESHOLD_MS) {
    localStorage.setItem(LAST_INACTIVITY_NOTIF_KEY, String(now));
    await sendInactivityReminder(lang);
    notifiedThisVisit = true;
  } else if (prevVisit > 0 && now - prevVisit >= SHORT_ABSENCE_MS && now - lastInactivityNotif >= SHORT_ABSENCE_MS) {
    localStorage.setItem(LAST_INACTIVITY_NOTIF_KEY, String(now));
    await sendLocalNotification({
      title: lang === "ar" ? "أهلاً بعودتك إلى BNKhub! 🍿" : "Bon retour sur BNKhub ! 🍿",
      body:
        lang === "ar"
          ? "أفلام ومسلسلات جديدة أُضيفت مؤخراً — استمتع بالمشاهدة!"
          : "De nouveaux films et séries vous attendent !",
      url: "/",
      tag: "bnkhub-welcome-back",
    });
    notifiedThisVisit = true;
  }

  // Delay secondary smart notifications slightly so they don't collide on load
  setTimeout(async () => {
    const epSent = await checkNewEpisodesAndFavorites(userId, lang);
    if (!epSent && !notifiedThisVisit) {
      const resumeSent = await checkContinueWatchingNotification(userId, lang);
      if (!resumeSent) {
        await checkTrendingRecommendationNotification(lang);
      }
    }
  }, 4500);
};
