import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles, Play, RefreshCw, X, Star, Film, Tv, Loader2, Flame, Users } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { useSettings } from "@/context/SettingsContext";
import { tmdbLang } from "@/services/i18n";
import { IMG } from "@/services/tmdb";
import {
  pickSmartRecommendation,
  recordSmartPickAccepted,
  SmartMediaFilter,
  SmartPickResult,
} from "@/services/smartPicker";
import { toast } from "sonner";

const formatVotes = (count: number): string => {
  if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
  return String(count);
};

export const SmartPickButton = () => {
  const { user } = useAuth();
  const { lang, dir } = useLanguage();
  const { kidsMode } = useSettings();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SmartPickResult | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [mediaFilter, setMediaFilter] = useState<SmartMediaFilter>("all");
  const seenIdsRef = useRef<Set<number>>(new Set());

  const handlePick = async (overrideFilter?: SmartMediaFilter) => {
    const activeFilter = overrideFilter ?? mediaFilter;
    setLoading(true);
    try {
      const picked = await pickSmartRecommendation(
        user?.id || "guest",
        tmdbLang(lang),
        kidsMode,
        seenIdsRef.current,
        activeFilter
      );

      if (!picked) {
        if (seenIdsRef.current.size > 0) {
          seenIdsRef.current.clear();
          const retry = await pickSmartRecommendation(
            user?.id || "guest",
            tmdbLang(lang),
            kidsMode,
            new Set(),
            activeFilter
          );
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
    recordSmartPickAccepted(result.genreIds);
    setModalOpen(false);
    navigate(result.mediaType === "tv" ? `/series/${result.id}` : `/movie/${result.id}`);
  };

  const reasonText =
    result && (lang === "ar" ? result.reasonAr : lang === "fr" ? result.reasonFr : result.reasonEn);

  const posterUrl = result?.posterPath ? IMG.poster(result.posterPath, "w342") : null;
  const backdropUrl = result?.backdropPath ? IMG.backdrop(result.backdropPath, "w780") : posterUrl;

  return (
    <>
      {/* Sleek Glassmorphic Smart Picker Trigger */}
      <div className="w-full px-3 sm:px-4 md:px-5 lg:px-4 xl:px-5 mb-3">
        <button
          type="button"
          onClick={() => handlePick()}
          disabled={loading}
          className="group relative w-full overflow-hidden rounded-2xl border border-white/10 hover:border-accent/50 bg-gradient-to-r from-[#110c19]/95 via-[#1b1228]/90 to-[#0e0b14]/95 backdrop-blur-xl px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-3 sm:gap-5 transition-all duration-300 shadow-[0_10px_35px_-15px_hsl(var(--accent)/0.35)] hover:shadow-[0_14px_45px_-10px_hsl(var(--accent)/0.5)] active:scale-[0.99] disabled:opacity-75"
        >
          {/* Subtle top accent shimmer line */}
          <span
            aria-hidden="true"
            className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-accent/60 to-transparent"
          />

          <div className="flex items-center gap-3.5 min-w-0 text-start">
            <div className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-accent/25 to-accent/5 border border-accent/35 flex items-center justify-center text-accent shrink-0 shadow-inner group-hover:scale-105 transition-transform duration-300">
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Sparkles className="w-5 h-5" />
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-display font-bold text-sm sm:text-base md:text-lg text-white truncate">
                  {loading
                    ? lang === "ar"
                      ? "جاري تحليل ذوقك بدقة..."
                      : "Analyse de vos goûts..."
                    : lang === "ar"
                    ? "اختر لي فيلماً أو مسلسلاً يناسب ذوقي"
                    : lang === "fr"
                    ? "Trouve-moi un film ou une série sur mesure"
                    : "Pick a Movie or Series for Me"}
                </p>
              </div>
              <p className="text-[11px] sm:text-xs text-white/60 truncate mt-0.5">
                {lang === "ar"
                  ? "نتائج دقيقة حسب تصنيفاتك المفضلة • تقييم عالٍ وشعبية جماهيرية"
                  : lang === "fr"
                  ? "Sélection précise selon vos genres · Notes élevées & très populaires"
                  : "Matched to your favorite genres · High rating & big fanbase"}
              </p>
            </div>
          </div>

          <span className="shrink-0 inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-full bg-gradient-to-r from-accent to-accent-light text-accent-foreground font-bold text-xs sm:text-sm shadow-glow group-hover:brightness-110 transition-all">
            <Flame className="w-3.5 h-3.5" />
            <span>{lang === "ar" ? "اقترح الآن" : lang === "fr" ? "Découvrir" : "Pick"}</span>
          </span>
        </button>
      </div>

      {/* Luxury Result Modal */}
      {modalOpen && result && (
        <div
          dir={dir}
          className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md animate-fade-in"
        >
          <div className="relative w-full max-w-2xl bg-[#0e0c14] border border-white/15 rounded-3xl overflow-hidden shadow-[0_30px_90px_-15px_hsl(var(--accent)/0.5)] animate-scale-in">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              aria-label="Close"
              className="absolute top-3.5 end-3.5 z-30 p-2 rounded-full bg-black/65 hover:bg-black/90 text-white/80 hover:text-white border border-white/15 backdrop-blur-md transition-colors"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            {/* Backdrop Banner */}
            <div className="relative h-40 sm:h-52 w-full bg-black overflow-hidden">
              {backdropUrl && (
                <img
                  src={backdropUrl}
                  alt=""
                  className="w-full h-full object-cover object-top opacity-75 scale-105"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0e0c14] via-[#0e0c14]/60 to-black/25" />

              {/* Quick Media Filter Pills */}
              <div className="absolute top-3.5 start-4 z-20 flex items-center gap-1.5 p-1 rounded-full bg-black/60 backdrop-blur-md border border-white/10">
                {(["all", "movie", "tv"] as SmartMediaFilter[]).map((f) => (
                  <button
                    key={f}
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setMediaFilter(f);
                      handlePick(f);
                    }}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${
                      mediaFilter === f
                        ? "bg-accent text-accent-foreground shadow-sm"
                        : "text-white/70 hover:text-white"
                    }`}
                  >
                    {f === "all"
                      ? lang === "ar" ? "الكل" : "Tous"
                      : f === "movie"
                      ? lang === "ar" ? "أفلام" : "Films"
                      : lang === "ar" ? "مسلسلات" : "Séries"}
                  </button>
                ))}
              </div>
            </div>

            {/* Content with Floating 2:3 Poster */}
            <div className="relative px-5 sm:px-7 pb-6 sm:pb-7 -mt-20 sm:-mt-24 z-10">
              <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 items-start">
                {posterUrl && (
                  <div className="w-28 sm:w-36 shrink-0 aspect-[2/3] rounded-2xl overflow-hidden border border-white/20 shadow-2xl bg-black">
                    <img
                      src={posterUrl}
                      alt={result.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <div className="flex-1 min-w-0 pt-1 sm:pt-10">
                  {/* Reason Pill */}
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent/15 border border-accent/30 text-[11px] font-semibold text-accent mb-2.5">
                    <Sparkles className="w-3 h-3 shrink-0" />
                    <span className="truncate">{reasonText}</span>
                  </div>

                  <h3 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight mb-2.5">
                    {result.title}
                  </h3>

                  {/* Badges: Type, Year, Rating, Fanbase Votes */}
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/10 text-white text-[11px] font-bold">
                      {result.mediaType === "tv" ? <Tv className="w-3 h-3" /> : <Film className="w-3 h-3" />}
                      {result.mediaType === "tv"
                        ? lang === "ar" ? "مسلسل" : "Série"
                        : lang === "ar" ? "فيلم" : "Film"}
                    </span>

                    {result.year && (
                      <span className="px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-[11px] font-semibold text-white/80">
                        {result.year}
                      </span>
                    )}

                    {result.rating > 0 && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-[11px] font-bold text-amber-400">
                        <Star className="w-3 h-3 fill-current" /> {result.rating.toFixed(1)}
                      </span>
                    )}

                    {result.voteCount > 0 && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[11px] font-semibold text-emerald-300">
                        <Users className="w-3 h-3" /> {formatVotes(result.voteCount)}
                      </span>
                    )}
                  </div>

                  {result.genres.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {result.genres.map((g) => (
                        <span
                          key={g}
                          className="px-2.5 py-0.5 rounded-md bg-white/[0.06] border border-white/10 text-[11px] text-white/75"
                        >
                          {g}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <p className="text-xs sm:text-sm text-white/70 leading-relaxed line-clamp-3 mt-4 mb-6">
                {result.overview ||
                  (lang === "ar" ? "اضغط للمشاهدة واكتشاف التفاصيل." : "Cliquez pour regarder.")}
              </p>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={watchNow}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-gradient-to-r from-accent to-accent-light hover:brightness-110 text-accent-foreground font-bold text-sm shadow-glow transition-all active:scale-95"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{lang === "ar" ? "شاهد الآن" : lang === "fr" ? "Regarder" : "Watch Now"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handlePick()}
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
