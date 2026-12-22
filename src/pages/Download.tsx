/* eslint-disable */
import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Layout } from "@/components/layout/Layout";
import { useLanguage } from "@/context/LanguageContext";
import {
  Apple,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Download as DownloadIcon,
  HardDrive,
  Layers,
  QrCode,
  ShieldCheck,
  Smartphone,
  Tablet,
  Tv,
} from "lucide-react";
import { useDeviceType } from "@/hooks/useDeviceType";

const APP_VERSION = "1.1.20";
// Always resolves to the newest release's universal APK, so the site needs no edit on each release.
const UNIVERSAL_APK_URL =
  "https://github.com/bkbrahim960-ship-it/BNKHUB-TV-App/releases/latest/download/BNKHUB-TV-Universal.apk";
const DOWNLOAD_SHORT_URL = "https://bnk-huub.vercel.app/tv";
const DOWNLOADER_CODE = "6697345";
const APK_SIZE_UNIVERSAL = "184.8 MB";
const APK_ABI_UNIVERSAL = "Universal · All ABIs";
const APK_SIZE_ARM64 = "65.6 MB";
const APK_ABI_ARM64 = "arm64-v8a";
const APK_SIZE_ARMEABI = "62.5 MB";
const APK_ABI_ARMEABI = "armeabi-v7a";
// BNKHUB Mobile (phones & tablets) — only the UNIVERSAL APK is published by default.
const MOBILE_APP_VERSION = "1.0.0.2";
const MOBILE_UNIVERSAL_URL =
  "https://github.com/bkbrahim960-ship-it/BNKHUB-Mobile/releases/download/v1.0.0.2/BNKHUB-1.0.0.2-universal.apk";
const MOBILE_UNIVERSAL_SIZE = "175.7 MB";
// In-app download page URL.
const SITE_DOWNLOAD_URL = "https://bnk-huub.vercel.app/download";

export default function Download() {
  const { lang, t } = useLanguage();
  const isAr = lang === "ar";
  const device = useDeviceType();

  // Device APK mappings with all 3 versions
  const deviceApks = {
    tv: {
      url: UNIVERSAL_APK_URL,
      abi: APK_ABI_UNIVERSAL,
      size: APK_SIZE_UNIVERSAL,
      label: "Universal · All ABIs",
      recommended: true,
      title: isAr ? "التلفاز (Android TV)" : "TV (Android TV)",
      icon: <Tv className="h-5 w-5 text-accent" />,
      note: isAr
        ? "النسخة الشاملة تعمل على التلفاز و Fire TV و TV Box."
        : "La version universelle fonctionne sur TV, Fire TV et TV Box.",
      text: isAr ? "تحميل نسخة التلفاز" : "Télécharger pour la TV",
    },
    ios: {
      url: "/ios",
      abi: "-",
      size: "-",
      label: "iOS PWA",
      recommended: true,
      title: isAr ? "iPhone (iOS)" : "iPhone (iOS)",
      icon: <Apple className="h-5 w-5 text-accent" />,
      note: isAr
        ? "ثبّت التطبيق على iPhone بإضافته إلى الشاشة الرئيسية."
        : "Installez l'app sur iPhone en l'ajoutant à l'écran d'accueil.",
      text: isAr ? "التثبيت على iPhone" : "Installer sur iPhone",
    },
    tablet: {
      url: MOBILE_UNIVERSAL_URL,
      abi: APK_ABI_UNIVERSAL,
      size: MOBILE_UNIVERSAL_SIZE,
      label: "Universal · All ABIs",
      recommended: true,
      title: isAr ? "الجهاز اللوحي (Android)" : "Tablette (Android)",
      icon: <Tablet className="h-5 w-5 text-accent" />,
      note: isAr
        ? "نسخة شاملة تعمل على الأجهزة اللوحية."
        : "Version universelle pour les tablettes Android.",
      text: isAr ? "تحميل نسخة اللوحي" : "Télécharger pour tablette",
    },
    phone: {
      url: MOBILE_UNIVERSAL_URL,
      abi: APK_ABI_UNIVERSAL,
      size: MOBILE_UNIVERSAL_SIZE,
      label: "Universal · All ABIs",
      recommended: true,
      title: isAr ? "الهاتف (Android)" : "Smartphone (Android)",
      icon: <Smartphone className="h-5 w-5 text-accent" />,
      note: isAr
        ? "نسخة شاملة تعمل على الهواتف."
        : "Version universelle pour les smartphones Android.",
      text: isAr ? "تحميل نسخة الهاتف" : "Télécharger pour smartphone",
    },
    desktop: {
      url: MOBILE_UNIVERSAL_URL,
      abi: APK_ABI_UNIVERSAL,
      size: MOBILE_UNIVERSAL_SIZE,
      label: "Universal · All ABIs",
      recommended: true,
      title: isAr ? "الحاسوب" : "Ordinateur",
      icon: <Tv className="h-5 w-5 text-accent" />,
      note: isAr
        ? "للحاسوب: نزّل ملف APK ثم ثبّته على جهاز Android."
        : "Ordinateur : téléchargez l'APK puis installez-le sur un appareil Android.",
      text: isAr ? "تحميل التطبيق" : "Télécharger l'application",
    },
  };

  // Build array of all APK options showing all 3 versions + device-specific
  const allApkOptions = [
    {
      key: "arm64",
      abi: APK_ABI_ARM64,
      size: APK_SIZE_ARM64,
      title: isAr ? "arm64-v8a" : "arm64-v8a",
      url: "https://github.com/bkbrahim960-ship-it/BNKHUB-Mobile/releases/download/v1.0.0.2/BNKHUB-1.0.0.2-arm64-v8a.apk",
      recommended: false,
    },
    {
      key: "armeabi",
      abi: APK_ABI_ARMEABI,
      size: APK_SIZE_ARMEABI,
      title: isAr ? "armeabi-v7a" : "armeabi-v7a",
      url: "https://github.com/bkbrahim960-ship-it/BNKHUB-Mobile/releases/download/v1.0.0.2/BNKHUB-1.0.0.2-armeabi-v7a.apk",
      recommended: false,
    },
    {
      key: "universal",
      abi: APK_ABI_UNIVERSAL,
      size: APK_SIZE_UNIVERSAL,
      title: isAr ? "Universal" : "Universal",
      url: MOBILE_UNIVERSAL_URL,
      recommended: true,
    },
  ];

  // Determine recommended APK based on detected device
  const detectedDevice = device === "tv"
    ? "tv"
    : device === "ios"
      ? "ios"
      : device === "tablet"
        ? "tablet"
        : device === "phone"
          ? "phone"
          : "desktop";

  const recommendedApk = deviceApks[detectedDevice] || deviceApks.desktop;
  const [downloadInfo, setDownloadInfo] = useState(recommendedApk);
  const [isDeviceDetected, setIsDeviceDetected] = useState(false);
  const [copiedTarget, setCopiedTarget] = useState<string | null>(null);

  useEffect(() => {
    setIsDeviceDetected(true);
  }, []);

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedTarget(key);
      setTimeout(() => setCopiedTarget((prev) => (prev === key ? null : prev)), 2200);
    } catch {
      // Ignore clipboard errors in restricted browsers
    }
  };

  const steps = [
    {
      n: "01",
      title: isAr ? `أدخل الكود ${DOWNLOADER_CODE}` : `Entrez le code ${DOWNLOADER_CODE}`,
      body: isAr
        ? "في تطبيق Downloader على التلفاز، أو افتح هذه الصفحة مباشرة من متصفح التلفاز."
        : "Dans Downloader sur votre TV, ou ouvrez cette page depuis le navigateur TV.",
    },
    {
      n: "02",
      title: isAr ? "حمّل النسخة الشاملة Universal" : "Téléchargez la version Universelle",
      body: isAr
        ? "اختر النسخة الشاملة Universal — تعمل على جميع الأجهزة."
        : "Choisissez la version Universelle — compatible avec tous les appareils.",
    },
    {
      n: "03",
      title: isAr ? "ثبّت التطبيق واستمتع" : "Installez et profitez",
      body: isAr
        ? "اسمح بالتثبيت من المصادر غير المعروفة عند الطلب، ثم افتح BNKHUB."
        : "Autorisez les sources inconnues si demandé, puis lancez BNKHUB.",
    },
  ];

  return (
    <Layout>
      <div className="container py-8 md:py-14" dir={isAr ? "rtl" : "ltr"}>
        <div className="mx-auto max-w-3xl space-y-8">
          {/* Hero section */}
          <section className="relative overflow-hidden rounded-3xl border border-border bg-card/60 backdrop-blur-2xl px-6 py-10 md:px-12 md:py-14 text-center">
            <div className="pointer-events-none absolute -top-28 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-accent/20 blur-[110px]" />

            <div className="relative space-y-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-foreground/80">
                {downloadInfo.icon}
                {downloadInfo.title}
              </span>

              <h1 className="font-display text-3xl font-black leading-[1.15] tracking-tight text-foreground md:text-5xl">
                {isAr ? "BNKHUB" : "BNKHUB"}
              </h1>

              <p className="mx-auto max-w-xl text-sm leading-relaxed text-muted-foreground md:text-base">
                {isAr
                  ? "واجهة مخصّصة للتلفاز والريموت مع مزامنة حسابك. حمّل النسخة المناسبة لجهازك."
                  : "Interface pensée pour TV et télécommande avec synchronisation de compte. Téléchargez la version adaptée à votre appareil."}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <a
                  href={downloadInfo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-black shadow-lg transition-colors hover:bg-gray-200"
                >
                  <DownloadIcon className="h-4 w-4" />
                  {downloadInfo.text}
                </a>
                <a
                  href="#downloader"
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-white/[0.03] px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:border-accent/40 hover:text-accent"
                >
                  <QrCode className="h-4 w-4" />
                  {isAr ? "التحميل عبر Downloader" : "Via Downloader"}
                </a>
                <a
                  href={SITE_DOWNLOAD_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-white/[0.03] px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:border-accent/40 hover:text-accent"
                >
                  <Tv className="h-4 w-4" />
                  {isAr ? "فتح الصفحة على الويب" : "Open the page on the web"}
                </a>
              </div>
            </div>
          </section>

          {/* Device detected info */}
          {isDeviceDetected && (
            <section className="rounded-3xl border border-accent/40 bg-accent/[0.06] p-6 shadow-accent md:p-8">
              <div className="flex items-start gap-4">
                <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-accent/30 bg-accent/15">
                  {downloadInfo.icon}
                </div>
                <div className="min-w-0 space-y-2">
                  <h3 className="font-display text-xl font-bold text-foreground">
                    {isAr ? `جهازك: ${downloadInfo.title}` : `Votre appareil : ${downloadInfo.title}`}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {downloadInfo.note}
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* All APK versions selection */}
          <section className="rounded-3xl border border-accent/40 bg-accent/[0.06] p-6 shadow-accent md:p-8">
            <h2 className="font-display text-xl font-bold text-foreground text-center mb-6">
              {isAr ? "اختر نسخة التطبيق المناسبة لجهازك" : "Choose the app version for your device"}
            </h2>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {allApkOptions.map((option) => (
                <div
                  key={option.key}
                  className={`rounded-xl border ${
                    option.recommended ? "border-accent/80 bg-accent/15" : "border-border bg-white/[0.05]"
                  } p-4 transition-colors hover:scale-[1.02] active:scale-[0.98]`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-display font-medium text-sm text-foreground">
                      {option.title}
                    </span>
                    {option.recommended && (
                      <span className="text-xs text-accent-foreground font-bold">
                        {isAr ? "موصى به" : "Recommended"}
                      </span>
                    )}
                  </div>
                  <div className="text-center text-accent mb-2">
                    <Cpu className="h-4 w-4 mb-1" />
                    <span className="block text-xs font-bold">{option.abi}</span>
                  </div>
                  <div className="text-center text-muted-foreground text-xs mb-1">
                    {option.size}
                  </div>
                  <a
                    href={option.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-black shadow-lg transition-colors hover:bg-gray-200"
                  >
                    <DownloadIcon className="h-3.5 w-3.5" />
                    {isAr ? "تحميل" : "Download"}
                  </a>
                </div>
              ))}
            </div>
          </section>

          {/* Steps + Downloader */}
          <section className="grid gap-6 md:grid-cols-5">
            <div className="rounded-3xl border border-border bg-card/60 p-6 backdrop-blur-xl md:col-span-3">
              <div className="mb-5 flex items-center gap-2">
                <Layers className="h-4 w-4 text-accent" />
                <h3 className="font-display text-lg font-bold text-foreground">
                  {isAr ? "خطوات التثبيت على التلفاز" : "Étapes d'installation sur TV"}
                </h3>
              </div>

              <ol className="space-y-4">
                {steps.map((s) => (
                  <li key={s.n} className="flex gap-4">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-accent/30 bg-accent/10 font-display text-sm font-bold text-accent">
                      {s.n}
                    </span>
                    <div className="space-y-1 pt-0.5">
                      <p className="text-sm font-semibold text-foreground">{s.title}</p>
                      <p className="text-xs leading-relaxed text-muted-foreground">{s.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div
              id="downloader"
              className="flex flex-col items-center gap-5 rounded-3xl border border-border bg-card/60 p-6 text-center backdrop-blur-xl md:col-span-2"
            >
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/15 px-3 py-1 text-[11px] font-bold text-accent">
                  <QrCode className="h-3.5 w-3.5" />
                  {isAr ? "التحميل عبر Downloader" : "Via Downloader"}
                </div>
                <h3 className="font-display text-lg font-bold text-foreground">
                  {isAr ? "أدخل الكود في تطبيق Downloader" : "Entrez le code dans Downloader"}
                </h3>
              </div>

              <div className="flex w-full items-center justify-center gap-3 rounded-2xl border border-accent/40 bg-background/80 px-4 py-3">
                <span className="font-mono text-3xl font-black tracking-[0.2em] text-accent select-all">
                  {DOWNLOADER_CODE}
                </span>
                <button
                  type="button"
                  onClick={() => copyText("code", DOWNLOADER_CODE)}
                  aria-label={isAr ? "نسخ الكود" : "Copier le code"}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-bold text-black transition-colors hover:bg-gray-200"
                >
                  {copiedTarget === "code" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </Layout>
  );
}
/* eslint-enable */
