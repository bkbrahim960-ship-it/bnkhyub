import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles, Play, RefreshCw, X, Star, Film, Tv, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { useSettings } from "@/context/SettingsContext";
import { tmdbLang } from "@/services/i18n";
import { IMG } from "@/services/tmdb";
import { pickSmartRecommendation, SmartPickResult } from "@/services/smartPicker";
import { toast } from "sonner";

export const SmartPickButton = () => {
  const { user } = useAuth();
  const { lang, dir } = useLanguage();
  const { kidsMode } = useSettings();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SmartPickResult | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const seenIdsRef = useRef<Set<number>>(new Set());

  const handlePick = async () => {
    setLoading(true);
    try {
      const picked = await pickSmartRecommendation(
        user?.id || "guest",
        tmdbLang(lang),
        kidsMode,
        seenIdsRef.current
      );

      if (!picked) {
        // Reset seen list once and retry if pool exhausted
        if (seenIdsRef.current.size > 0) {
          seenIdsRef.current.clear();
          const retry = await pickSmartRecommendation(user?.id || "guest", tmdbLang(lang), kidsMode);
          if (retry) {
            seenIdsRef.current.add(retry.id);
            setResult(retry);
            setModalOpen(true);
            return;
          }
        }
        toast.error(lang === "ar" ? "تعذر العثور على اقتراح حالياً" : "Aucune suggestion trouvée");
        return;
      }

      seenIdsRef.current.add(picked.id);
      setResult(picked);
      setModalOpen(true);
    } catch {
      toast.error(lang === "ar" ? "حدث خطأ أثناء البحث عن اقتراح" : "Erreur lors de la recherche");
    } finally {
      setLoading(false);
    }
  };

  const watchNow = () => {
    if (!result) return;
    setModalOpen(false);
    navigate(result.mediaType === "tv" ? `/series/${result.id}` : `/movie/${result.id}`);
  };

  const reasonText =
    result && (lang === "ar" ? result.reasonAr : lang === "fr" ? result.reasonFr : result.reasonEn);

  return (
    <>
      {/* Home Page Smart Picker Trigger */}
      <div className="w-full px-3 sm:px-4 md:px-5 lg:px-4 xl:px-5 mb-2">
        <button
          type="button"
          onClick={handlePick}
          disabled={loading}
          className="group w-full relative overflow-hidden rounded-2xl border border-accent/30 bg-gradient-to-r from-accent/15 via-surface-card/80 to-accent/10 hover:border-accent/60 px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-4 transition-all duration-300 shadow-[0_8px_30px_-10px_hsl(var(--accent)/0.3)] hover:shadow-[0_12px_40px_-8px_hsl(var(--accent)/0.45)] active:scale-[0.99] disabled:opacity-70"
        >
          <div className="flex items-center gap-3 sm:gap-4 text-start min-w-0">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-accent/20 border border-accent/40 flex items-center justify-center text-accent shrink-0 group-hover:scale-110 transition-transform">
              {loading ? (
                <Loader2 className="w-5 h-5 sm:w-6 sm:h-6 animate-spin" />
              ) : (
                <Sparkles className="w-5 h-5 sm:w-6 sm:h-6" />
              )}
            </div>
            <div className="min-w-0">
              <p className="font-display font-bold text-sm sm:text-base md:text-lg text-white truncate">
                {loading
                  ? lang === "ar"
                    ? "جاري تحليل ذوقك واختيار الأنسب..."
                    : "Analyse de vos goûts en cours..."
                  : lang === "ar"
                  ? "اختر لي فيلماً أو مسلسلاً تلقائياً"
                  : lang === "fr"
                  ? "Trouve-moi un film ou une série automatiquement"
                  : "Pick a Movie or Series for Me"}
              </p>
              <p className="text-[11px] sm:text-xs text-white/60 truncate">
                {lang === "ar"
                  ? "اقتراح ذكي بناءً على سجل مشاهداتك ومفضلتك"
                  : lang === "fr"
                  ? "Recommandation intelligente selon votre historique et vos favoris"
                  : "Smart match based on your watch history & favorites"}
              </p>
            </div>
          </div>

          <span className="shrink-0 inline-flex items-center gap-1.5 px-3.5 sm:px-5 py-2 rounded-full bg-accent text-accent-foreground font-bold text-xs sm:text-sm shadow-glow group-hover:scale-105 transition-transform">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{lang === "ar" ? "اقترح الآن" : lang === "fr" ? "Découvrir" : "Pick"}</span>
          </span>
        </button>
      </div>

      {/* Result Modal */}
      {modalOpen && result && (
        <div
          dir={dir}
          className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in"
        >
          <div className="relative w-full max-w-2xl bg-surface-card border border-accent/30 rounded-3xl overflow-hidden shadow-[0_25px_80px_-15px_hsl(var(--accent)/0.45)] animate-scale-in">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              aria-label="Close"
              className="absolute top-4 end-4 z-20 p-2 rounded-full bg-black/60 hover:bg-black/85 text-white border border-white/15 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Backdrop Header */}
            <div className="relative aspect-video sm:aspect-[21/9] w-full bg-black overflow-hidden">
              {(result.backdropPath || result.posterPath) && (
                <img
                  src={
                    IMG.backdrop(result.backdropPath, "w780") ||
                    IMG.poster(result.posterPath, "w500") ||
                    ""
                  }
                  alt={result.title}
                  className="w-full h-full object-cover object-top"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-surface-card via-surface-card/45 to-transparent" />

              <div className="absolute bottom-3 start-4 end-4 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-accent text-accent-foreground text-[11px] font-bold">
                  {result.mediaType === "tv" ? <Tv className="w-3 h-3" /> : <Film className="w-3 h-3" />}
                  {result.mediaType === "tv"
                    ? lang === "ar" ? "مسلسل" : "Série"
                    : lang === "ar" ? "فيلم" : "Film"}
                </span>
                {result.year && (
                  <span className="px-2.5 py-1 rounded-full bg-black/65 border border-white/15 text-[11px] font-bold text-white">
                    {result.year}
                  </span>
                )}
                {result.rating > 0 && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/65 border border-white/15 text-[11px] font-bold text-amber-400">
                    <Star className="w-3 h-3 fill-current" /> {result.rating.toFixed(1)}
                  </span>
                )}
              </div>
            </div>

            {/* Body */}
            <div className="p-5 sm:p-7">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{reasonText}</span>
              </div>

              <h3 className="font-display text-2xl sm:text-3xl font-bold text-white mb-2">
                {result.title}
              </h3>

              {result.genres.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {result.genres.map((g) => (
                    <span
                      key={g}
                      className="px-2.5 py-0.5 rounded-md bg-white/5 border border-white/10 text-[11px] text-white/75"
                    >
                      {g}
                    </span>
                  ))}
                </div>
              )}

              <p className="text-xs sm:text-sm text-white/70 leading-relaxed line-clamp-3 mb-6">
                {result.overview ||
                  (lang === "ar" ? "اضغط للمشاهدة واكتشاف التفاصيل." : "Cliquez pour regarder.")}
              </p>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={watchNow}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-accent hover:bg-accent/90 text-accent-foreground font-bold text-sm shadow-glow transition-all active:scale-95"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{lang === "ar" ? "شاهد الآن" : lang === "fr" ? "Regarder" : "Watch Now"}</span>
                </button>

                <button
                  type="button"
                  onClick={handlePick}
                  disabled={loading}
                  className="inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-white font-semibold text-sm transition-all disabled:opacity-60"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
                  <span>{lang === "ar" ? "اقترح غيره" : lang === "fr" ? "Autre choix" : "Pick Another"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
