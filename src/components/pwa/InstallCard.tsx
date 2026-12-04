/**
 * BNKhub — Carte d'installation PWA.
 * Apparaît à l'entrée du site : un bouton « Télécharger » installe l'app
 * directement (desktop / Android via beforeinstallprompt, iOS via instructions).
 */
import { useEffect, useState } from "react";
import { Share, Plus, Download, X } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { useInstallPWA } from "@/hooks/useInstallPWA";

const SESSION_KEY = "bnkhub_install_card_dismissed";

export const InstallCard = () => {
  const { t } = useLanguage();
  const { platform, installed, canInstallNative, triggerInstall } = useInstallPWA();
  const [open, setOpen] = useState(false);
  const [showSteps, setShowSteps] = useState(false);

  useEffect(() => {
    if (installed || sessionStorage.getItem(SESSION_KEY)) return;
    const timer = setTimeout(() => setOpen(true), 1800);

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
    // Pas de prompt natif → afficher les instructions adaptées à la plateforme.
    setShowSteps(true);
  };

  if (!open || installed) return null;

  const isIOS = platform === "ios";
  const buttonLabel = platform === "desktop" ? t("install_desktop") : t("install_android");

  return (
    <div className="fixed z-[95] inset-x-3 bottom-24 md:inset-x-auto md:end-6 md:bottom-6 md:w-[22rem] animate-fade-in">
      <div className="relative bg-surface-elevated/95 backdrop-blur-md border border-accent-subtle rounded-2xl p-4 shadow-glow">
        <button
          onClick={dismiss}
          className="absolute top-3 end-3 text-muted-foreground hover:text-foreground transition-colors"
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

        <button
          onClick={onDownload}
          className="mt-3 w-full bg-gradient-accent text-accent-foreground font-semibold py-2.5 rounded-xl shadow-accent hover:scale-[1.02] active:scale-[0.98] transition-transform duration-300 ease-luxe"
        >
          {buttonLabel}
        </button>

        {showSteps && (
          isIOS ? (
            <ol className="mt-3 space-y-2">
              <Step num={1} icon={<Share className="w-4 h-4" />} text={t("install_ios_step1")} />
              <Step num={2} icon={<Plus className="w-4 h-4" />} text={t("install_ios_step2")} />
              <Step num={3} icon={<span className="text-accent">✓</span>} text={t("install_ios_step3")} />
            </ol>
          ) : (
            <p className="mt-3 text-[11px] text-muted-foreground text-center leading-snug">
              {t("install_manual")}
            </p>
          )
        )}
      </div>
    </div>
  );
};

const Step = ({ num, icon, text }: { num: number; icon: React.ReactNode; text: string }) => (
  <li className="flex items-center gap-3 bg-surface-card rounded-xl px-3 py-2 border border-border">
    <span className="w-6 h-6 rounded-full bg-gradient-accent text-accent-foreground font-display text-xs flex items-center justify-center shrink-0">
      {num}
    </span>
    <span className="text-foreground/90 text-[11px] flex-1 leading-snug">{text}</span>
    <span className="text-accent shrink-0">{icon}</span>
  </li>
);
