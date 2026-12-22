/* eslint-disable */
import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Layout } from "@/components/layout/Layout";
import { useLanguage } from "@/context/LanguageContext";
import { useDeviceType } from "@/hooks/useDeviceType";
import {
  Apple,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Download as DownloadIcon,
  HardDrive,
  Layers,
  Monitor,
  QrCode,
  ShieldCheck,
  Smartphone,
  Tv,
  type LucideIcon,
} from "lucide-react";

/* ============================ Release data ============================ */
const TV_REPO = "https://github.com/bkbrahim960-ship-it/BNKHUB-TV-App/releases";
const MOBILE_REPO = "https://github.com/bkbrahim960-ship-it/BNKHUB-Mobile/releases";
const DESKTOP_REPO = "https://github.com/cinema-os/CinemaOS-Desktop/releases";

const TV_VERSION = "1.1.20";
const MOBILE_VERSION = "1.0.0.2";
const DESKTOP_VERSION = "1.0.20";
const DESKTOP_APP = "CinemaOS";

const DOWNLOAD_SHORT_URL = "https://bnk-huub.vercel.app/tv";
const DOWNLOADER_CODE = "6697345";

type Asset = {
  key: string;
  abi: string;
  size: string;
  url: string;
  version: string;
  recommended?: boolean;
};

/** TV — the latest release ships a single universal build; the stable alias always points to the newest one. */
const TV_ASSETS: Asset[] = [
  {
    key: "tv-universal",
    abi: "Universal · All ABIs",
    size: "184.8 MB",
    version: TV_VERSION,
    url: "https://github.com/bkbrahim960-ship-it/BNKHUB-TV-App/releases/latest/download/BNKHUB-TV-Universal.apk",
    recommended: true,
  },
];

/** Phones & tablets — three builds: arm64-v8a, armeabi-v7a and universal. */
const MOBILE_ASSETS: Asset[] = [
  {
    key: "m-arm64",
    abi: "arm64-v8a",
    size: "62.6 MB",
    version: MOBILE_VERSION,
    url: `https://github.com/bkbrahim960-ship-it/BNKHUB-Mobile/releases/download/v${MOBILE_VERSION}/BNKHUB-${MOBILE_VERSION}-arm64-v8a.apk`,
  },
  {
    key: "m-armeabi",
    abi: "armeabi-v7a",
    size: "59.6 MB",
    version: MOBILE_VERSION,
    url: `https://github.com/bkbrahim960-ship-it/BNKHUB-Mobile/releases/download/v${MOBILE_VERSION}/BNKHUB-${MOBILE_VERSION}-armeabi-v7a.apk`,
  },
  {
    key: "m-universal",
    abi: "Universal · All ABIs",
    size: "175.7 MB",
    version: MOBILE_VERSION,
    url: `https://github.com/bkbrahim960-ship-it/BNKHUB-Mobile/releases/download/v${MOBILE_VERSION}/BNKHUB-${MOBILE_VERSION}-universal.apk`,
    recommended: true,
  },
];

/** Desktop — macOS (Apple silicon / Intel) and Windows. */
const DESKTOP_ASSETS: Asset[] = [
  {
    key: "d-mac-arm",
    abi: "macOS · Apple silicon",
    size: "196.9 MB",
    version: DESKTOP_VERSION,
    url: `https://github.com/cinema-os/CinemaOS-Desktop/releases/download/v${DESKTOP_VERSION}/CinemaOS-macOS-arm64-${DESKTOP_VERSION}.dmg`,
  },
  {
    key: "d-mac-x64",
    abi: "macOS · Intel",
    size: "202.4 MB",
    version: DESKTOP_VERSION,
    url: `https://github.com/cinema-os/CinemaOS-Desktop/releases/download/v${DESKTOP_VERSION}/CinemaOS-macOS-x86_64-${DESKTOP_VERSION}.dmg`,
  },
  {
    key: "d-win",
    abi: "Windows · x64",
    size: "201.8 MB",
    version: DESKTOP_VERSION,
    url: `https://github.com/cinema-os/CinemaOS-Desktop/releases/download/v${DESKTOP_VERSION}/CinemaOS-Windows-x64-${DESKTOP_VERSION}.msi`,
  },
];

export default function Download() {
  const { lang } = useLanguage();
  const isAr = lang === "ar";
  const device = useDeviceType();

  const [arch, setArch] = useState<{ architecture?: string; bitness?: string }>({});
  const [copiedTarget, setCopiedTarget] = useState<string | null>(null);

  // Best-effort CPU/OS detection (Chromium exposes User-Agent Client Hints).
  useEffect(() => {
    const uad = (navigator as any)?.userAgentData;
    if (uad?.getHighEntropyValues) {
      uad
        .getHighEntropyValues(["architecture", "bitness"])
        .then((v: any) => setArch({ architecture: v.architecture, bitness: v.bitness }))
        .catch(() => {});
    }
  }, []);

  const pickMobile = (): Asset => {
    if (arch.bitness === "64") return MOBILE_ASSETS[0];
    if (arch.bitness === "32") return MOBILE_ASSETS[1];
    return MOBILE_ASSETS[2];
  };
  const pickDesktop = (): Asset => {
    const ua = typeof navigator === "undefined" ? "" : navigator.userAgent;
    if (/Windows/i.test(ua)) return DESKTOP_ASSETS[2];
    if (/Mac/i.test(ua)) return arch.architecture === "x86" ? DESKTOP_ASSETS[1] : DESKTOP_ASSETS[0];
    return DESKTOP_ASSETS[2];
  };

  const mobilePick = pickMobile();
  const desktopPick = pickDesktop();
  const tvPick = TV_ASSETS[0];

  const detectedLabel: Record<string, string> = {
    tv: isAr ? "التلفاز · Android TV" : "TV · Android TV",
    ios: "iPhone (iOS)",
    tablet: isAr ? "الجهاز اللوحي (Android)" : "Tablette (Android)",
    phone: isAr ? "الهاتف (Android)" : "Smartphone (Android)",
    desktop: isAr ? "الحاسوب" : "Ordinateur",
    unknown: isAr ? "غير معروف" : "Inconnu",
  };

  // Top button — auto-detects the best build for the current device.
  const hero: Asset & { cta: string } =
    device === "ios"
      ? { key: "ios", abi: "iOS PWA", size: "PWA", version: "", url: "/ios", cta: isAr ? "التثبيت على iPhone" : "Installer sur iPhone" }
      : device === "tv"
        ? { ...tvPick, cta: isAr ? `تحميل نسخة التلفاز v${TV_VERSION}` : `Télécharger TV v${TV_VERSION}` }
        : device === "phone" || device === "tablet"
          ? { ...mobilePick, cta: isAr ? `تحميل نسخة الهاتف · ${mobilePick.abi}` : `Télécharger mobile · ${mobilePick.abi}` }
          : { ...desktopPick, cta: isAr ? `تحميل نسخة الحاسوب · ${desktopPick.abi}` : `Télécharger desktop · ${desktopPick.abi}` };

  const cards: {
    key: string;
    icon: LucideIcon;
    title: string;
    badge: string;
    desc: string;
    assets: Asset[];
    primary: Asset;
    cta: string;
  }[] = [
    {
      key: "mobile",
      icon: Smartphone,
      title: isAr ? "الهاتف والجهاز اللوحي (Android)" : "Smartphone & Tablette (Android)",
      badge: `v${MOBILE_VERSION}`,
      desc: isAr
        ? "ثلاث نسخ: arm64-v8a و armeabi-v7a والنسخة الشاملة — يتم اختيار المناسبة لمعالج جهازك."
        : "Trois versions : arm64-v8a, armeabi-v7a et universelle — la bonne est choisie pour votre processeur.",
      assets: MOBILE_ASSETS,
      primary: mobilePick,
      cta: isAr ? `تحميل · ${mobilePick.abi}` : `Télécharger · ${mobilePick.abi}`,
    },
    {
      key: "tv",
      icon: Tv,
      title: isAr ? "التلفاز · Android TV · Fire TV · TV Box" : "TV · Android TV · Fire TV · TV Box",
      badge: `v${TV_VERSION}`,
      desc: isAr
        ? "النسخة الشاملة (Universal) تعمل على جميع أجهزة التلفاز والأجهزة الذكية."
        : "La version universelle fonctionne sur tous les téléviseurs et boîtiers TV.",
      assets: TV_ASSETS,
      primary: tvPick,
      cta: isAr ? "تحميل نسخة التلفاز" : "Télécharger pour la TV",
    },
    {
      key: "ios",
      icon: Apple,
      title: "iPhone (iOS)",
      badge: isAr ? "تثبيت PWA" : "PWA",
      desc: isAr
        ? "لا يوجد APK لـ iOS — ثبّت التطبيق عبر إضافة الموقع إلى الشاشة الرئيسية."
        : "Pas d'APK pour iOS — installez via « Ajouter à l'écran d'accueil ».",
      assets: [],
      primary: { key: "ios", abi: "iOS", size: "PWA", version: "", url: "/ios" },
      cta: isAr ? "التثبيت على iPhone" : "Installer sur iPhone",
    },
    {
      key: "desktop",
      icon: Monitor,
      title: isAr ? `الحاسوب · ${DESKTOP_APP} (macOS · Windows)` : `Ordinateur · ${DESKTOP_APP} (macOS · Windows)`,
      badge: `v${DESKTOP_VERSION}`,
      desc: isAr
        ? "تطبيق سطح المكتب — يتم اختيار النسخة المناسبة لنظامك تلقائياً."
        : "Application desktop — la version de votre système est choisie automatiquement.",
      assets: DESKTOP_ASSETS,
      primary: desktopPick,
      cta: isAr ? `تحميل · ${desktopPick.abi}` : `Télécharger · ${desktopPick.abi}`,
    },
  ];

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
      title: isAr ? "حمّل النسخة المناسبة لجهازك" : "Téléchargez la version adaptée",
      body: isAr
        ? "اضغط زر التحميل — يتم التعرف على جهازك واختيار النسخة الصحيحة تلقائياً."
        : "Appuyez sur le bouton : votre appareil est détecté et la bonne version est choisie automatiquement.",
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
          {/* Hero */}
          <section className="relative overflow-hidden rounded-3xl border border-border bg-card/60 backdrop-blur-2xl px-6 py-10 md:px-12 md:py-14 text-center">
            <div className="pointer-events-none absolute -top-28 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-accent/20 blur-[110px]" />

            <div className="relative space-y-6">
              <span className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-foreground/80">
                <Monitor className="h-3.5 w-3.5 text-accent" />
                {isAr
                  ? `الإصدارات الرسمية · TV v${TV_VERSION} · Mobile v${MOBILE_VERSION} · ${DESKTOP_APP} v${DESKTOP_VERSION}`
                  : `Versions officielles · TV v${TV_VERSION} · Mobile v${MOBILE_VERSION} · ${DESKTOP_APP} v${DESKTOP_VERSION}`}
              </span>

              <h1 className="font-display text-3xl font-black leading-[1.15] tracking-tight text-foreground md:text-5xl">
                {isAr ? (
                  <>
                    تطبيق <span className="text-accent">BNKHUB</span> على كل أجهزتك
                  </>
                ) : (
                  <>
                    <span className="text-accent">BNKHUB</span> sur tous vos appareils
                  </>
                )}
              </h1>

              <p className="mx-auto max-w-xl text-sm leading-relaxed text-muted-foreground md:text-base">
                {isAr
                  ? "التلفاز، الهاتف، الجهاز اللوحي والحاسوب — كل النسخ في مكان واحد. زر واحد يتعرّف على جهازك ويحمّل النسخة المناسبة تلقائياً."
                  : "TV, mobile, tablette et ordinateur — toutes les versions au même endroit. Un seul bouton détecte votre appareil et télécharge la bonne version."}
              </p>

              <p className="text-xs text-muted-foreground/80">
                {isAr
                  ? `تم التعرّف على جهازك: ${detectedLabel[device] ?? detectedLabel.unknown}`
                  : `Appareil détecté : ${detectedLabel[device] ?? detectedLabel.unknown}`}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <a
                  href={hero.url}
                  target={hero.url.startsWith("/") ? undefined : "_blank"}
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-7 py-3.5 text-sm font-black text-black shadow-[0_0_20px_rgba(255,255,255,0.3)] transition-all duration-300 hover:scale-105 hover:bg-gray-100 active:scale-95"
                >
                  <DownloadIcon className="h-5 w-5" />
                  {hero.cta}
                </a>
                <a
                  href="#downloader"
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-white/[0.03] px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:border-accent/40 hover:text-accent"
                >
                  <QrCode className="h-4 w-4" />
                  {isAr ? "التحميل عبر Downloader" : "Via Downloader"}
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
                  {hero.size}
                </span>
              </div>
            </div>
          </section>

          {/* Device cards */}
          <section className="space-y-6">
            <div className="mx-auto max-w-md space-y-1 text-center">
              <h2 className="font-display text-2xl font-bold text-foreground">
                {isAr ? "اختر جهازك" : "Choisissez votre appareil"}
              </h2>
              <p className="text-sm text-muted-foreground">
                {isAr
                  ? "كل بطاقة تعرض النسخ المتاحة مع زر تحميل ذكي."
                  : "Chaque carte liste les versions disponibles avec un bouton intelligent."}
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              {cards.map((c) => (
                <div
                  key={c.key}
                  className="flex flex-col rounded-3xl border border-accent/40 bg-accent/[0.06] p-6 shadow-accent"
                >
                  <div className="flex items-start gap-4">
                    <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-accent/30 bg-accent/15">
                      <c.icon className="h-7 w-7 text-accent" />
                    </div>
                    <div className="min-w-0 space-y-2">
                      <h3 className="font-display text-lg font-bold text-foreground">{c.title}</h3>
                      <span className="inline-block rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-accent-foreground">
                        {c.badge}
                      </span>
                      <p className="text-xs leading-relaxed text-muted-foreground">{c.desc}</p>
                    </div>
                  </div>

                  {c.assets.length > 1 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {c.assets.map((a) => (
                        <a
                          key={a.key}
                          href={a.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                            a.key === c.primary.key
                              ? "border-accent/60 bg-accent/15 text-accent"
                              : "border-border bg-background/60 text-muted-foreground hover:border-accent/40 hover:text-accent"
                          }`}
                        >
                          <Cpu className="h-3.5 w-3.5" />
                          {a.abi} · {a.size}
                        </a>
                      ))}
                    </div>
                  )}

                  <a
                    href={c.primary.url}
                    target={c.key === "ios" ? undefined : "_blank"}
                    rel="noopener noreferrer"
                    className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-black shadow-lg transition-colors hover:bg-gray-200"
                  >
                    <DownloadIcon className="h-4 w-4" />
                    {c.cta}
                  </a>
                </div>
              ))}
            </div>
          </section>

          {/* All releases */}
          <section className="flex flex-wrap items-center justify-center gap-2 text-xs">
            {[
              { label: isAr ? "كل إصدارات التلفاز" : "Toutes les versions TV", url: TV_REPO },
              { label: isAr ? "كل إصدارات الهاتف" : "Toutes les versions mobile", url: MOBILE_REPO },
              { label: isAr ? `كل إصدارات ${DESKTOP_APP}` : `Toutes les versions ${DESKTOP_APP}`, url: DESKTOP_REPO },
            ].map((l) => (
              <a
                key={l.url}
                href={l.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-4 py-2 font-medium text-foreground/80 transition-colors hover:border-accent/40 hover:text-accent"
              >
                {l.label}
              </a>
            ))}
          </section>

          {/* Steps + Downloader */}
          <section className="grid gap-6 md:grid-cols-5">
            <div className="rounded-3xl border border-border bg-card/60 p-6 backdrop-blur-xl md:col-span-3">
              <div className="mb-5 flex items-center gap-2">
                <Layers className="h-4 w-4 text-accent" />
                <h3 className="font-display text-lg font-bold text-foreground">
                  {isAr ? "خطوات التثبيت" : "Étapes d'installation"}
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
        </div>
      </div>
    </Layout>
  );
}
/* eslint-enable */
