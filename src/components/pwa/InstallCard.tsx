/**
 * BNKhub — Carte d'installation PWA.
 * Apparaît à l'entrée du site : un bouton « Télécharger » installe l'app
 * directement (desktop / Android via beforeinstallprompt).
 * Sur iOS, Apple interdit l'installation automatique : un guide compact
 * s'affiche donc directement, avec une flèche vers le bouton Partager.
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Share, Download, X, ArrowDown } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { useInstallPWA } from "@/hooks/useInstallPWA";

const SESSION_KEY = "bnkhub_install_card_dismissed";

export const InstallCard = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { platform, canInstallNative, triggerInstall } = useInstallPWA();
  const [open, setOpen] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const isIOS = platform === "ios";

  useEffect(() => {
    // Session-only: ne pas masquer la carte uniquement parce que l'app est déjà installée.
    // À chaque nouvelle session, elle peut réapparaître une fois.
    if (sessionStorage.getItem(SESSION_KEY)) return;
    const timer = setTimeout(() => setOpen(true), 1200);

    const handleRemote = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === "OK") dismiss();
    };
    window.addEventListener("keydown", handleRemote);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", handleRemote);
    };
  }, [installed]);

  const dismiss = () => {
    sessionStorage.setItem(SESSION_KEY, "true");
    setOpen(false);
  };

  const onDownload = async () => {
    // Prompt natif (desktop Chrome/Edge & Android) → installation directe.
    if (canInstallNative) {
      const accepted = await triggerInstall();
      if (accepted) dismiss();
      return;
    }
    // Pas de prompt natif (iOS/Safari/Chrome desktop limité) : ouvrir la page officielle d'installation.
    navigate("/download");
  };

  if (!open) return null;

  return (
    <div className="fixed z-[95] inset-x-3 bottom-24 md:inset-x-auto md:end-6 md:bottom-6 md:w-[22rem] animate-fade-in">
      <div className="relative rounded-2xl border border-white/15 bg-black/65 p-4 shadow-2xl backdrop-blur-xl">
        <button
          onClick={dismiss}
          className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full border border-white/10 bg-white/[0.07] text-white/70 transition-colors hover:bg-white/[0.14] hover:text-white"
          aria-label="Fermer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 pe-6">
          <div className="w-12 h-12 rounded-xl bg-gradient-accent flex items-center justify-center shadow-accent shrink-0">
            <Download className="w-6 h-6 text-accent-foreground" strokeWidth={2.5} />
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-base text-gradient-accent leading-tight">
              {t("install_title")}
            </h3>
            <p className="text-[11px] text-muted-foreground leading-snug mt-0.5">
              {t("install_subtitle")}
            </p>
          </div>
        </div>

        {isIOS ? (
          <>
            <div className="mt-3 rounded-xl bg-surface-card border border-border px-3.5 py-3">
              <p className="text-[13px] font-semibold text-foreground mb-2.5">
                {t("install_ios_howto")}
              </p>
              <ol className="space-y-2.5">
                <GuideStep num={1} text={t("install_ios_step1")} icon={<Share className="w-4 h-4" />} />
                <GuideStep num={2} text={t("install_ios_step2")} />
                <GuideStep num={3} text={t("install_ios_step3")} />
              </ol>
            </div>
            <button
              onClick={() => navigate("/ios")}
              className="mx-auto mt-3 flex w-full max-w-[15rem] items-center justify-center rounded-xl bg-white py-2.5 text-center font-semibold text-black shadow-lg hover:bg-gray-200"
            >
              {t("install_android")}
            </button>
            <div className="flex justify-center mt-2">
              <ArrowDown className="w-5 h-5 text-accent animate-bounce" />
            </div>
          </>
        ) : (
          <>
            <button
              onClick={onDownload}
              className="mx-auto mt-3 flex w-full max-w-[15rem] items-center justify-center bg-white py-2.5 text-center font-semibold text-black rounded-xl shadow-lg hover:bg-gray-200 hover:scale-[1.02] active:scale-[0.98] transition-transform duration-300 ease-luxe"
            >
              {platform === "desktop" ? t("install_desktop") : t("install_android")}
            </button>

            {showHint && !canInstallNative && (
              <p className="mt-3 text-[11px] text-muted-foreground text-center leading-snug">
                {t("install_manual")}
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
};

const GuideStep = ({ num, text, icon }: { num: number; text: string; icon?: React.ReactNode }) => (
  <li className="flex items-start gap-2.5">
    <span className="w-5 h-5 rounded-full bg-gradient-accent text-accent-foreground font-display text-[11px] flex items-center justify-center shrink-0 mt-0.5">
      {num}
    </span>
    <span className="flex-1 text-[13px] leading-snug text-foreground/90">{text}</span>
    {icon && <span className="text-accent shrink-0 mt-0.5">{icon}</span>}
  </li>
);
