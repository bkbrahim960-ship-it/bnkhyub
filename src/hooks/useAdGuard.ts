/**
 * BNKhub — حرس الإعلانات (Ad Guard).
 *
 * يخفّف الإعلانات المزعجة الصادرة من المشغّلات (iframe من نطاق خارجي):
 *  1) يحجب النوافذ المنبثقة الصادرة من صفحتنا أنفسنا.
 *  2) إذا فتح إعلانٌ تبويباً/نافذة جديدة وسرق التركيز، يعيد المستخدم
 *     فوراً إلى المشغّل.
 *
 * تنبيه مهم: لا يمكن حجب الإعلانات داخل الـiframe إطلاقاً من صفحتنا،
 * لأن المتصفح يمنع الوصول للـDOM في النطاقات المختلفة. لذلك هذا تخفيف
 * فعّال وليس حجباً كاملاً، والحل الكامل الوحيد هو مانع إعلانات على
 * مستوى المتصفح (uBlock Origin / AdGuard / Brave).
 */
import { useEffect } from "react";

/** مهلة اعتبار التفاعل "قريباً" خارج صفحة المشغّل (ميلي ثانية). */
const INTERACTION_WINDOW_MS = 4000;
/** فترة تهدئة بين محاولتي إرجاع متتاليتين (ميلي ثانية). */
const REFOCUS_COOLDOWN_MS = 2000;

export const useAdGuard = () => {
  useEffect(() => {
    if (typeof window === "undefined") return;

    // 1) حجب النوافذ المنبثقة الصادرة من صفحتنا (نسمح فقط بنطاقنا).
    const originalOpen = window.open.bind(window);
    const guardedOpen = ((...args: Parameters<typeof window.open>): Window | null => {
      const rawUrl = args[0];
      try {
        const target = new URL(String(rawUrl ?? ""), window.location.href);
        if (target.origin === window.location.origin) {
          return originalOpen(...args);
        }
      } catch {
        /* عنوان غير صالح → نحجب */
      }
      return null;
    }) as typeof window.open;
    window.open = guardedOpen;

    // 2) إعادة المستخدم إلى المشغّل عند فتح إعلان تبويباً جديداً.
    let lastInteractionAt = 0;
    let cooldownUntil = 0;
    const markInteraction = () => {
      lastInteractionAt = Date.now();
    };

    const onVisibilityChange = () => {
      if (document.visibilityState !== "hidden") return;
      const now = Date.now();
      if (now < cooldownUntil) return;
      // داخل المشغّل: أي إخفاء يُرجّح أنه إعلان منبثق → أعِد المستخدم.
      const onPlayerRoute = window.location.pathname.startsWith("/player/");
      if (!onPlayerRoute && now - lastInteractionAt > INTERACTION_WINDOW_MS) return;
      cooldownUntil = now + REFOCUS_COOLDOWN_MS;
      window.setTimeout(() => {
        try {
          window.focus();
        } catch {
          /* المتصفح قد يرفض طلب التركيز */
        }
      }, 80);
    };

    document.addEventListener("pointerdown", markInteraction, true);
    document.addEventListener("keydown", markInteraction, true);
    document.addEventListener("touchstart", markInteraction, true);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.open = originalOpen;
      document.removeEventListener("pointerdown", markInteraction, true);
      document.removeEventListener("keydown", markInteraction, true);
      document.removeEventListener("touchstart", markInteraction, true);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);
};
