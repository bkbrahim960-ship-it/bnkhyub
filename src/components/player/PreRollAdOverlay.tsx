import { X, Instagram, ArrowUpRight, Sparkles } from "lucide-react";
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
      className="fixed inset-0 z-[100] bg-[#060609] flex flex-col items-center justify-center p-4 sm:p-6 overflow-y-auto animate-fade-in"
    >
      {/* Ambient Cinema Radial Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_center,hsl(var(--accent)/0.22)_0%,transparent_65%)]"
      />

      {/* Main Card Wrapper */}
      <div className="relative z-10 w-full max-w-[440px] flex flex-col gap-3 animate-scale-in">
        {/* Top Bar: Sponsor Badge + Instant Skip Button */}
        <div className="flex items-center justify-between gap-3 px-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/10 backdrop-blur-md">
            <Sparkles className="w-3.5 h-3.5 text-accent" />
            <span className="text-[11px] font-semibold tracking-wide text-white/80">
              {lang === "ar"
                ? "رسالة من BNKhub"
                : lang === "fr"
                ? "Sponsorisé · BNKhub"
                : "Sponsored · BNKhub"}
            </span>
          </div>

          <button
            type="button"
            onClick={onSkip}
            className="group inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-accent text-white hover:text-accent-foreground border border-white/20 hover:border-accent backdrop-blur-xl font-bold text-xs sm:text-sm shadow-lg transition-all duration-300 active:scale-95 cursor-pointer"
          >
            <span>
              {lang === "ar" ? "تخطي الإعلان" : lang === "fr" ? "Passer" : "Skip Ad"}
            </span>
            <span className="w-5 h-5 rounded-full bg-white/15 group-hover:bg-black/20 flex items-center justify-center transition-colors">
              <X className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>

        {/* Glassmorphic Ad Container */}
        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="group block rounded-3xl overflow-hidden bg-surface-card/90 border border-white/15 hover:border-accent/60 shadow-[0_25px_80px_-15px_hsl(var(--accent)/0.45)] transition-all duration-500"
        >
          {/* Promo Image */}
          <div className="relative overflow-hidden bg-black">
            <img
              src="/promo-ad.jpg"
              alt="BNKhub — @brahim____bnk"
              loading="eager"
              decoding="sync"
              className="w-full h-auto max-h-[68vh] object-contain block mx-auto transition-transform duration-500 group-hover:scale-[1.02]"
            />
            <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />
          </div>

          {/* Sleek Instagram CTA Footer */}
          <div className="px-4 py-3.5 bg-gradient-to-r from-[#111018] via-[#171222] to-[#111018] border-t border-white/10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888] flex items-center justify-center text-white shrink-0 shadow-md">
                <Instagram className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-white truncate">
                  @brahim____bnk
                </p>
                <p className="text-[11px] text-white/60 truncate">
                  {lang === "ar"
                    ? "اضغط للتواصل أو المتابعة على إنستغرام"
                    : lang === "fr"
                    ? "Cliquez pour nous suivre sur Instagram"
                    : "Click to follow us on Instagram"}
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-accent/15 group-hover:bg-accent text-accent group-hover:text-accent-foreground border border-accent/30 text-[11px] font-bold shrink-0 transition-colors">
              <span>{lang === "ar" ? "فتح" : "Ouvrir"}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </a>
      </div>
    </div>
  );
};
