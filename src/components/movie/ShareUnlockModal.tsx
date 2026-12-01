import { useState } from "react";
import { Lock, Share2, Copy, Check, Unlock, X, MessageCircle, Send } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { getShareCount, incrementShareCount, REQUIRED_SHARES } from "@/services/episodeLock";
import { toast } from "sonner";

interface ShareUnlockModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUnlocked: () => void;
  seriesTitle?: string;
  seasonNumber?: number;
  episodeNumber?: number;
}

export const ShareUnlockModal = ({
  isOpen,
  onClose,
  onUnlocked,
  seriesTitle,
  seasonNumber,
  episodeNumber,
}: ShareUnlockModalProps) => {
  const { lang, dir } = useLanguage();
  const [shareCount, setShareCount] = useState<number>(() => getShareCount());
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const siteUrl = typeof window !== "undefined" ? window.location.origin : "https://bnk-huub.vercel.app";
  const shareText =
    lang === "ar"
      ? `شاهد أحدث الأفلام والمسلسلات مجاناً وبجودة 4K على BNKhub! 🎬🔥`
      : lang === "fr"
      ? `Regardez les derniers films et séries gratuitement en 4K sur BNKhub ! 🎬🔥`
      : `Watch the latest movies & series for free in 4K on BNKhub! 🎬🔥`;

  const recordShare = () => {
    const next = incrementShareCount();
    setShareCount(next);

    if (next >= REQUIRED_SHARES) {
      toast.success(
        lang === "ar"
          ? "تم فتح الحلقتين الأخيرتين بنجاح! مشاهدة ممتعة 🎉"
          : lang === "fr"
          ? "Épisodes débloqués avec succès ! 🎉"
          : "Episodes unlocked! Enjoy watching 🎉"
      );
      setTimeout(() => {
        onUnlocked();
      }, 450);
    } else {
      const remaining = REQUIRED_SHARES - next;
      toast.info(
        lang === "ar"
          ? `تم احتساب المشاركة (${next}/${REQUIRED_SHARES}) — تبقّى ${remaining} فقط!`
          : `Partage enregistré (${next}/${REQUIRED_SHARES})`
      );
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "BNKhub",
          text: shareText,
          url: siteUrl,
        });
        recordShare();
      } catch {
        // User cancelled native share sheet
      }
    }
  };

  const handleWhatsApp = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${siteUrl}`)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    recordShare();
  };

  const handleTelegram = () => {
    const url = `https://t.me/share/url?url=${encodeURIComponent(siteUrl)}&text=${encodeURIComponent(shareText)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    recordShare();
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${shareText} ${siteUrl}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      recordShare();
    } catch {
      toast.error(lang === "ar" ? "تعذر نسخ الرابط" : "Impossible de copier");
    }
  };

  const progressPct = Math.min(100, (shareCount / REQUIRED_SHARES) * 100);

  return (
    <div dir={dir} className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-md bg-surface-card border border-accent/30 rounded-3xl p-6 sm:p-8 shadow-[0_0_60px_hsl(var(--accent)/0.25)] animate-scale-in">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 end-4 p-2 rounded-full bg-white/5 hover:bg-white/15 text-white/70 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Lock Icon */}
        <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-accent/15 border border-accent/30 flex items-center justify-center text-accent shadow-glow">
          {shareCount >= REQUIRED_SHARES ? (
            <Unlock className="w-8 h-8" />
          ) : (
            <Lock className="w-8 h-8" />
          )}
        </div>

        <h2 className="text-xl sm:text-2xl font-display font-bold text-center text-white mb-2">
          {lang === "ar"
            ? "الحلقتين الأخيرتين مقفلتين 🔒"
            : lang === "fr"
            ? "Épisodes finaux verrouillés 🔒"
            : "Final Episodes Locked 🔒"}
        </h2>

        {seriesTitle && seasonNumber && episodeNumber && (
          <p className="text-xs text-accent font-semibold text-center mb-3">
            {seriesTitle} • {lang === "ar" ? `الموسم ${seasonNumber} - الحلقة ${episodeNumber}` : `S${seasonNumber}E${episodeNumber}`}
          </p>
        )}

        <p className="text-sm text-white/70 text-center leading-relaxed mb-6">
          {lang === "ar"
            ? "لمشاهدة الحلقتين الأخيرتين من كل موسم مجاناً، قم بنشر رابط الموقع مع 3 أشخاص."
            : lang === "fr"
            ? "Pour débloquer les 2 derniers épisodes de chaque saison, partagez le lien du site avec 3 personnes."
            : "To unlock the last 2 episodes of every season for free, share the site link with 3 people."}
        </p>

        {/* Progress Bar & Steps */}
        <div className="mb-6">
          <div className="flex items-center justify-between text-xs font-bold mb-2">
            <span className="text-white/60">
              {lang === "ar" ? "تقدم المشاركة" : "Progression du partage"}
            </span>
            <span className="text-accent">
              {shareCount} / {REQUIRED_SHARES}
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-accent to-accent-light transition-all duration-500 rounded-full"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Share Buttons */}
        <div className="space-y-2.5">
          {typeof navigator !== "undefined" && "share" in navigator && (
            <button
              type="button"
              onClick={handleNativeShare}
              className="w-full flex items-center justify-center gap-2.5 py-3.5 px-4 rounded-xl bg-accent text-accent-foreground font-bold text-sm hover:opacity-95 active:scale-[0.99] transition-all shadow-glow"
            >
              <Share2 className="w-4 h-4" />
              {lang === "ar" ? "مشاركة رابط الموقع الآن" : "Partager le lien du site"}
            </button>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleWhatsApp}
              className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/40 text-[#25D366] font-bold text-xs sm:text-sm transition-all"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp
            </button>

            <button
              type="button"
              onClick={handleTelegram}
              className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#229ED9]/15 hover:bg-[#229ED9]/25 border border-[#229ED9]/40 text-[#229ED9] font-bold text-xs sm:text-sm transition-all"
            >
              <Send className="w-4 h-4" />
              Telegram
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopyLink}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/85 font-semibold text-xs sm:text-sm transition-all"
          >
            {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
            {copied
              ? lang === "ar" ? "تم نسخ الرابط!" : "Lien copié !"
              : lang === "ar" ? "نسخ رابط الموقع للمشاركة" : "Copier le lien du site"}
          </button>
        </div>
      </div>
    </div>
  );
};
