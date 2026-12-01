import { X, ExternalLink } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

interface PreRollAdOverlayProps {
  onSkip: () => void;
}

const INSTAGRAM_URL = "https://www.instagram.com/brahim____bnk/";

export const PreRollAdOverlay = ({ onSkip }: PreRollAdOverlayProps) => {
  const { lang, dir } = useLanguage();

  return (
    <div
      dir={dir}
      className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center p-3 sm:p-6"
    >
      {/* Top Bar: Ad Label + Immediate Skip Button */}
      <div className="w-full max-w-lg flex items-center justify-between gap-3 mb-3">
        <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] sm:text-xs font-bold text-white/80">
          {lang === "ar"
            ? "إعلان • اضغط على الصورة للانتقال إلى إنستغرام"
            : lang === "fr"
            ? "Publicité • Cliquez sur l'image pour Instagram"
            : "Ad • Click image to visit Instagram"}
        </span>

        <button
          type="button"
          onClick={onSkip}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-accent hover:bg-accent/90 text-accent-foreground font-bold text-xs sm:text-sm shadow-glow transition-all active:scale-95 cursor-pointer"
        >
          <span>
            {lang === "ar" ? "تخطي الإعلان" : lang === "fr" ? "Passer la pub" : "Skip Ad"}
          </span>
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Clickable Promo Image -> Instagram */}
      <a
        href={INSTAGRAM_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="relative group flex items-center justify-center max-w-lg w-full rounded-2xl overflow-hidden border border-accent/40 shadow-[0_0_50px_hsl(var(--accent)/0.3)] transition-transform duration-300 hover:scale-[1.01] bg-black"
      >
        <img
          src="/promo-ad.jpg"
          alt="BNKhub — @brahim____bnk"
          loading="eager"
          decoding="sync"
          className="w-auto max-w-full h-auto max-h-[76vh] object-contain block mx-auto"
        />
        <div className="absolute bottom-3 inset-x-3 flex items-center justify-center pointer-events-none">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/75 backdrop-blur-md border border-white/15 text-[11px] font-bold text-white opacity-90 group-hover:opacity-100">
            <ExternalLink className="w-3.5 h-3.5 text-accent" />
            @brahim____bnk
          </span>
        </div>
      </a>
    </div>
  );
};
