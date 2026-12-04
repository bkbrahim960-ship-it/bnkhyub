/**
 * BNKhub — Hook d'installation PWA.
 * Détecte iOS/Android/Desktop + événement beforeinstallprompt.
 */
import { useEffect, useState } from "react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export type Platform = "ios" | "android" | "desktop";

export const detectPlatform = (): Platform => {
  if (typeof navigator === "undefined") return "desktop";
  const ua = navigator.userAgent;
  if (/iPad|iPhone|iPod/.test(ua)) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "desktop";
};

const INSTALLED_KEY = "bnkhub_pwa_installed";

/** هل يعمل التطبيق كمثبَّت (standalone) على الجهاز؟ */
export const isStandalone = (): boolean => {
  if (typeof window === "undefined") return false;
  const modes = ["standalone", "minimal-ui", "fullscreen", "window-controls-overlay"];
  const displayStandalone = modes.some((m) => window.matchMedia(`(display-mode: ${m})`).matches);
  // iOS
  // @ts-ignore
  const iosStandalone = window.navigator.standalone === true;
  return displayStandalone || iosStandalone;
};

/** هل سُجِّل تثبيت التطبيق سابقاً في هذا المتصفح؟ */
export const wasInstalled = (): boolean => {
  try {
    return localStorage.getItem(INSTALLED_KEY) === "1";
  } catch {
    return false;
  }
};

/** تسجيل أن التطبيق أُضيف إلى المكتبة/الشاشة الرئيسية. */
export const markInstalled = () => {
  try {
    localStorage.setItem(INSTALLED_KEY, "1");
  } catch {
    /* ignore */
  }
};

export const useInstallPWA = () => {
  const [platform] = useState<Platform>(() => detectPlatform());
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState<boolean>(() => isStandalone() || wasInstalled());

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setPromptEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      markInstalled();
      setInstalled(true);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const triggerInstall = async () => {
    if (!promptEvent) return false;
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    setPromptEvent(null);
    const accepted = choice.outcome === "accepted";
    if (accepted) {
      markInstalled();
      setInstalled(true);
    }
    return accepted;
  };

  return {
    platform,
    installed,
    canInstallNative: !!promptEvent,
    triggerInstall,
  };
};
