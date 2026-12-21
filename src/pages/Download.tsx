import { useState } from "react";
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
const APK_SIZE = "184.8 MB";
const APK_ABI = "Universal · All ABIs";
// BNKHUB Mobile (phones & tablets) — only the UNIVERSAL APK is published.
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
  const deviceLabel: Record<string, string> = {
    tv: isAr ? "Android TV · Fire TV · TV Box" : "Android TV · Fire TV · TV Box",
    ios: isAr ? "iPhone (iOS)" : "iPhone (iOS)",
    tablet: isAr ? "Tablette" : "Tablette",
    phone: isAr ? "Smartphone" : "Smartphone",
    desktop: isAr ? "Desktop" : "Desktop",
    unknown: isAr ? "جهاز غير معروف" : "Unknown",
  };
  const detectedLabel = deviceLabel[device] ?? (isAr ? "جهاز غير معروف" : "Unknown");
  const [copiedTarget, setCopiedTarget] = useState<string | null>(null);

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

  const platforms = [
    {
      icon: Tv,
      title: isAr ? "Android TV · Fire TV · TV Box" : "Android TV · Fire TV · TV Box",
      note: isAr ? `الإصدار ${APP_VERSION} متوفر` : `Version ${APP_VERSION} disponible`,
      available: true,
    },
    {
      icon: Smartphone,
      title: isAr ? "الهاتف (Android)" : "Smartphone (Android)",
      note: isAr ? `الإصدار ${MOBILE_APP_VERSION} متوفر` : `Version ${MOBILE_APP_VERSION} disponible`,
      available: true,
    },
    {
      icon: Tablet,
      title: isAr ? "الجهاز اللوحي (Android)" : "Tablette (Android)",
      note: isAr ? `الإصدار ${MOBILE_APP_VERSION} متوفر` : `Version ${MOBILE_APP_VERSION} disponible`,
      available: true,
    },
    {
      icon: Apple,
      title: isAr ? "iPhone (iOS)" : "iPhone (iOS)",
      note: isAr ? "تثبيت PWA" : "PWA install",
      available: true,
    },
  ];

  return (
    <Layout>
      <div className="container py-8 md:py-14" dir={isAr ? "rtl" : "ltr"}>
        <div className="mx-auto max-w-3xl space-y-8">
          {/* Hero */}
          <section className="relative overflow-hidden rounded-3xl border border-border bg-card/60 backdrop-blur-2xl px-6 py-10 md:px-12 md:py-14 text-center">
            <div className="pointer-events-none absolute -top-28 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-accent/20 blur-[110px]" />

            <div className="relative space-y-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-foreground/80">
                <Tv className="h-3.5 w-3.5 text-accent" />
                {isAr
                  ? `الإصدار الرسمي ${APP_VERSION} · Android TV`
                  : `Version officielle ${APP_VERSION} · Android TV`}
              </span>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-3.5 py-1.5 text-xs font-medium text-foreground/80">
                  <Tv className="h-4 w-4 text-accent" />
                  {isAr ? "Android TV · Fire TV · TV Box" : "Android TV · Fire TV · TV Box"}
                </span>
                <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-3.5 py-1.5 text-xs font-medium text-foreground/80">
                  <Smartphone className="h-4 w-4 text-accent" />
                  {isAr ? "هاتف" : "Smartphone"}
                </span>
                <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-3.5 py-1.5 text-xs font-medium text-foreground/80">
                  <Tablet className="h-4 w-4 text-accent" />
                  {isAr ? "جهاز لوحي" : "Tablet"}
                </span>
              </div>

              <h1 className="font-display text-3xl font-black leading-[1.15] tracking-tight text-foreground md:text-5xl">
                {isAr ? (
                  <>
                    تطبيق <span className="text-accent">BNKHUB</span> على تلفازك
                  </>
                ) : (
                  <>
                    <span className="text-accent">BNKHUB</span> sur votre téléviseur
                  </>
                )}
              </h1>

              <p className="mx-auto max-w-xl text-sm leading-relaxed text-muted-foreground md:text-base">
                {isAr
                  ? "واجهة مخصّصة للتلفاز والريموت مع مزامنة حسابك. حمّل النسخة الشاملة مباشرة، أو أدخل كود Downloader على التلفاز."
                  : "Interface pensée pour TV et télécommande avec synchronisation de compte. Téléchargez l'APK ou utilisez le code Downloader."}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <a
                  href={UNIVERSAL_APK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative inline-flex items-center gap-2 overflow-hidden rounded-xl bg-white px-8 py-4 text-sm font-black text-black shadow-[0_0_20px_rgba(255,255,255,0.3)] transition-all duration-300 hover:scale-105 hover:bg-gray-100 hover:shadow-[0_0_30px_rgba(255,255,255,0.5)] active:scale-95"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]" />
                  <DownloadIcon className="h-5 w-5 transition-transform group-hover:-translate-y-1" />
                  {isAr ? "تحميل APK مباشرة" : "Télécharger l'APK"}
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

              <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  {isAr ? "رسمي وموقّع" : "Officiel et signé"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  {isAr ? "بدون إعلانات" : "Sans publicité"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <HardDrive className="h-4 w-4 text-accent" />
                  {APK_SIZE}
                </span>
              </div>
            </div>
          </section>

          {/* Vos appareils / Your devices */}
          <section className="space-y-6">
            <div className="mx-auto max-w-md space-y-1 text-center">
              <h2 className="font-display text-2xl font-bold text-foreground">
                {isAr ? "اختر جهازك" : "Choose your device"}
              </h2>
              <p className="text-sm text-muted-foreground">
                {isAr
                  ? "واحدة نسخة Universal تعمل على جميع الأجهزة."
                  : "One universal APK version that works on every device."}
              </p>
              <p className="text-xs text-muted-foreground/80">
                {isAr
                  ? `تم التعرف على جهازك كـ ${detectedLabel}`
                  : `Detected device: ${detectedLabel}`}
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              <div className="rounded-3xl border border-accent/40 bg-accent/[0.06] p-6 shadow-accent">
                <div className="flex items-start gap-4">
                  <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-accent/30 bg-accent/15">
                    <Tv className="h-7 w-7 text-accent" />
                  </div>
                  <div className="min-w-0 space-y-2">
                    <h3 className="font-display text-xl font-bold text-foreground">
                      {isAr ? "Android TV · Fire TV · TV Box" : "Android TV · Fire TV · TV Box"}
                    </h3>
                    <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-accent-foreground">
                      {isAr ? "الإصدار الرسمي" : "Official version"}
                    </span>
                    <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
                      {isAr
                        ? "النسخة الشاملة (Universal APK) تعمل على التلفاز والجهاز التلفازي."
                        : "The universal APK version works on TV boxes and streaming devices."}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background/60 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                        <Cpu className="h-3.5 w-3.5 text-accent" />
                        {APK_ABI}
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background/60 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                        <HardDrive className="h-3.5 w-3.5 text-accent" />
                        {APK_SIZE}
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background/60 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                        v{APP_VERSION}
                      </span>
                    </div>
                  </div>
                </div>
                <a
                  href={UNIVERSAL_APK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-black shadow-lg transition-colors hover:bg-gray-200 md:w-auto"
                >
                  <DownloadIcon className="h-4 w-4" />
                  {isAr ? "تحميل النسخة" : "Télécharger la version"}
                </a>
              </div>

              <div className="rounded-3xl border border-accent/40 bg-accent/[0.06] p-6 shadow-accent">
                <div className="flex items-start gap-4">
                  <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-accent/30 bg-accent/15">
                    <Smartphone className="h-7 w-7 text-accent" />
                  </div>
                  <div className="min-w-0 space-y-2">
                    <h3 className="font-display text-xl font-bold text-foreground">
                      {isAr ? "النسخة للهواتف والتابلت" : "Version for phones & tablets"}
                    </h3>
                    <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-accent-foreground">
                      {isAr ? "النسخة الوحيدة" : "Only version"}
                    </span>
                    <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
                      {isAr
                        ? "نسخة واحدة شاملة (Universal APK) تعمل على الهاتف والأجهزة اللوحية."
                        : "A single universal APK version that works on smartphones and Android tablets."}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background/60 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                        <Cpu className="h-3.5 w-3.5 text-accent" />
                        {APK_ABI}
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background/60 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                        <HardDrive className="h-3.5 w-3.5 text-accent" />
                        {MOBILE_UNIVERSAL_SIZE}
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background/60 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                        v{MOBILE_APP_VERSION}
                      </span>
                    </div>
                  </div>
                </div>
                <a
                  href={MOBILE_UNIVERSAL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-black shadow-lg transition-colors hover:bg-gray-200 md:w-auto"
                >
                  <DownloadIcon className="h-4 w-4" />
                  {isAr ? "تحميل النسخة للهواتف والتابلت" : "Télécharger la version mobile"}
                </a>
              </div>

              <div className="rounded-3xl border border-accent/40 bg-accent/[0.06] p-6 shadow-accent">
                <div className="flex items-start gap-4">
                  <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-accent/30 bg-accent/15">
                    <Apple className="h-7 w-7 text-accent" />
                  </div>
                  <div className="min-w-0 space-y-2">
                    <h3 className="font-display text-xl font-bold text-foreground">
                      {isAr ? "iPhone (iOS)" : "iPhone (iOS)"}
                    </h3>
                    <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-accent-foreground">
                      {isAr ? "تثبيت PWA" : "PWA install"}
                    </span>
                    <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
                      {isAr
                        ? "لا يوجد APK لأiOS — ثبّت التطبيق عبر إضافة إلى الشاشة الرئيسية (Add to Home Screen)."
                        : "No APK for iOS — install the app via Add to Home Screen."}
                    </p>
                    <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
                      {t("install_ios_howto")}
                    </p>
                    <ol className="space-y-1.5 pt-1">
                      <li className="flex items-start gap-2 text-[11px] leading-snug text-muted-foreground">
                        <span className="font-display text-[11px] font-bold text-accent">
                          {t("install_ios_step1")}
                        </span>
                      </li>
                      <li className="flex items-start gap-2 text-[11px] leading-snug text-muted-foreground">
                        <span className="font-display text-[11px] font-bold text-accent">
                          {t("install_ios_step2")}
                        </span>
                      </li>
                      <li className="flex items-start gap-2 text-[11px] leading-snug text-muted-foreground">
                        <span className="font-display text-[11px] font-bold text-accent">
                          {t("install_ios_step3")}
                        </span>
                      </li>
                    </ol>
                  </div>
                </div>
              </div>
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

              <div className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-border bg-background/60 px-3 py-2.5">
                <span className="truncate font-mono text-xs text-foreground/85 select-all">{DOWNLOAD_SHORT_URL}</span>
                <button
                  type="button"
                  onClick={() => copyText("short", DOWNLOAD_SHORT_URL)}
                  aria-label={isAr ? "نسخ الرابط" : "Copier le lien"}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white/[0.08] px-2.5 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-white/[0.15]"
                >
                  {copiedTarget === "short" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>

              <div className="flex flex-col items-center gap-2">
                <div className="rounded-2xl bg-white p-3 shadow-lg">
                  <QRCodeSVG value={DOWNLOAD_SHORT_URL} size={124} level="M" />
                </div>
                <span className="text-[11px] font-medium text-muted-foreground">
                  {isAr ? "امسح الرمز بهاتفك" : "Scanner avec votre téléphone"}
                </span>
              </div>
            </div>
          </section>

          {/* Compatible devices / Compatible devices */}
          <section className="flex flex-wrap items-center justify-center gap-2">
            {platforms.map((p) => (
              <span
                key={p.title}
                className="inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-4 py-2 text-xs font-medium text-foreground/80"
              >
                <p.icon className="h-4 w-4 text-accent" />
                {p.title}
              </span>
            ))}
          </section>

        </div>
      </div>
    </Layout>
  );
}

