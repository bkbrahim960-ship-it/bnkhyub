import { useEffect, useRef } from "react";
import { WifiOff } from "lucide-react";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useLanguage } from "@/context/LanguageContext";
import { toast } from "sonner";

/**
 * Displays a non-intrusive banner when the user goes offline,
 * informing them that cached data & "Continue Watching" remain available.
 */
export const OfflineBanner = () => {
  const isOnline = useOnlineStatus();
  const { lang, dir } = useLanguage();
  const wasOffline = useRef(false);

  useEffect(() => {
    if (!isOnline) {
      wasOffline.current = true;
    } else if (wasOffline.current) {
      wasOffline.current = false;
      toast.success(
        lang === "ar"
          ? "تمت استعادة الاتصال بالإنترنت"
          : lang === "fr"
          ? "Connexion Internet rétablie"
          : "Back online"
      );
    }
  }, [isOnline, lang]);

  if (isOnline) return null;

  return (
    <div
      dir={dir}
      className="fixed top-16 md:top-20 inset-x-0 z-50 flex justify-center px-3 pointer-events-none animate-fade-in"
    >
      <div className="pointer-events-auto flex items-center gap-2.5 px-4 py-2 rounded-full bg-amber-500/15 border border-amber-500/40 backdrop-blur-xl text-amber-200 text-xs sm:text-sm font-medium shadow-lg">
        <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
        <span>
          {lang === "ar"
            ? "وضع عدم الاتصال — يتم عرض آخر ما شاهدت والبيانات المحفوظة"
            : lang === "fr"
            ? "Mode hors ligne — Votre historique et le contenu en cache restent disponibles"
            : "Offline mode — Showing your Watch History & cached content"}
        </span>
      </div>
    </div>
  );
};
