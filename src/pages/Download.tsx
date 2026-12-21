import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Layout } from "@/components/layout/Layout";
import { useLanguage } from "@/context/LanguageContext";
import {
  Check,
  CheckCircle2,
  Clock,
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

const RELEASE_BASE =
  "https://github.com/bkbrahim960-ship-it/BNKHUB-TV-App/releases/download/v1.1.13";
const DOWNLOAD_SHORT_URL = "https://bnk-huub.vercel.app/tv";
const DOWNLOADER_CODE = "6697345";

interface ApkVariant {
  id: string;
  titleAr: string;
  titleFr: string;
  badgeAr?: string;
  badgeFr?: string;
  descAr: string;
  descFr: string;
  size: string;
  arch: string;
  url: string;
  recommended?: boolean;
}

const TV_VARIANTS: ApkVariant[] = [
  {
    id: "arm64",
    titleAr: "النسخة الحديثة (arm64-v8a)",
    titleFr: "Version Moderne (arm64-v8a)",
    badgeAr: "موصى به",
    badgeFr: "Recommandé",
    descAr: "الأخف والأسرع لمعظم أجهزة Android TV وTV Box وMi Box وFire TV الحديثة.",
    descFr: "La plus rapide et légère pour la majorité des Android TV, TV Box et Fire TV récents.",
    size: "69.1 MB",
    arch: "ARM64 · 64-bit",
    url: `${RELEASE_BASE}/BNKHUB-TV-1.1.13-arm64-v8a.apk`,
    recommended: true,
  },
  {
    id: "armv7",
    titleAr: "النسخة القديمة (armeabi-v7a)",
    titleFr: "Version Classique (armeabi-v7a)",
    descAr: "مخصّصة لأجهزة التلفاز وTV Box الأقدم التي تعمل بمعمارية 32-bit.",
    descFr: "Conçue pour les anciens téléviseurs et boîtiers TV en architecture 32-bit.",
    size: "65.8 MB",
    arch: "ARMv7 · 32-bit",
    url: `${RELEASE_BASE}/BNKHUB-TV-1.1.13-armeabi-v7a.apk`,
  },
  {
    id: "universal",
    titleAr: "النسخة الشاملة (Universal APK)",
    titleFr: "Version Universelle (Universal APK)",
    descAr: "تعمل على جميع الأجهزة بدون استثناء — مناسبة إذا لم تعرف نوع معالج جهازك.",
    descFr: "Compatible avec tous les appareils — idéale si vous ne connaissez pas votre processeur.",
    size: "186.2 MB",
    arch: "Universal · All ABIs",
    url: `${RELEASE_BASE}/BNKHUB-TV-Universal.apk`,
  },
];

export default function Download() {
  const { lang } = useLanguage();
  const isAr = lang === "ar";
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

  return (
    <Layout>
      <div className="container py-8 md:py-14 space-y-10" dir={isAr ? "rtl" : "ltr"}>
        {/* Hero Section */}
        <section className="relative overflow-hidden rounded-3xl border border-border bg-card/70 backdrop-blur-2xl p-6 md:p-12">
          <div className="pointer-events-none absolute -top-24 right-1/4 h-72 w-72 rounded-full bg-accent/15 blur-[110px]" />

          <div className="relative grid gap-10 lg:grid-cols-12 items-center">
            <div className="lg:col-span-6 space-y-6 text-center lg:text-start">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-white/10 text-xs font-semibold text-foreground/80">
                <Tv className="w-3.5 h-3.5 text-accent" />
                <span>{isAr ? "الإصدار الرسمي 1.1.6 · Android TV" : "Version officielle 1.1.6 · Android TV"}</span>
              </div>

              <h1 className="font-display text-3xl md:text-5xl font-black tracking-tight text-foreground leading-[1.15]">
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

              <p className="text-sm md:text-base text-muted-foreground max-w-xl mx-auto lg:mx-0 leading-relaxed">
                {isAr
                  ? "واجهة مخصّصة للتلفاز والريموت مع مزامنة حسابك. حمّل النسخة المناسبة أو أدخل كود Downloader مباشرة."
                  : "Interface pensée pour TV et télécommande avec synchronisation de compte. Téléchargez l'APK ou utilisez le code Downloader."}
              </p>

              {/* Downloader Code Highlight Pill */}
              <div className="inline-flex flex-wrap items-center justify-center lg:justify-start gap-3 p-2.5 px-4 rounded-2xl bg-background/70 backdrop-blur-xl border border-accent/35 shadow-accent">
                <span className="text-xs font-medium text-muted-foreground">
                  {isAr ? "كود Downloader" : "Code Downloader"}
                </span>
                <span className="font-mono text-2xl font-black tracking-[0.18em] text-accent select-all">
                  {DOWNLOADER_CODE}
                </span>
                <button
                  type="button"
                  onClick={() => copyText("hero-code", DOWNLOADER_CODE)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-accent text-accent-foreground text-xs font-bold hover:opacity-90 transition-opacity"
                >
                  {copiedTarget === "hero-code" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedTarget === "hero-code" ? (isAr ? "تم النسخ" : "Copié") : (isAr ? "نسخ" : "Copier")}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3">
                <a
                  href="#tv-versions"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-accent text-accent-foreground font-bold text-sm hover:opacity-90 transition-opacity shadow-accent"
                >
                  <DownloadIcon className="w-4 h-4" />
                  <span>{isAr ? "تحميل نسخة التلفاز" : "Télécharger pour TV"}</span>
                </a>
                <span className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-white/[0.03] border border-border text-xs text-muted-foreground">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>{isAr ? "تطبيق رسمي · بدون إعلانات" : "Officiel · Sans publicité"}</span>
                </span>
              </div>
            </div>

            {/* Modern Glassmorphic Multi-Device Showcase */}
            <div className="lg:col-span-6 flex items-center justify-center py-4" dir="ltr">
              <div className="relative w-full max-w-[470px] h-[280px] md:h-[300px] flex items-center justify-center">
                {/* Soft Accent Glow */}
                <div className="absolute inset-x-14 top-8 bottom-10 rounded-full bg-accent/20 blur-3xl" />

                {/* Smart TV (Center Glass Frame) */}
                <div className="relative z-10 w-[82%] flex flex-col items-center">
                  <div className="w-full aspect-[16/9.4] rounded-2xl border border-white/15 bg-gradient-to-b from-white/[0.08] to-white/[0.02] backdrop-blur-2xl p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.8)]">
                    <div className="relative w-full h-full rounded-[12px] bg-black/90 border border-white/[0.06] flex flex-col items-center justify-center gap-3 overflow-hidden">
                      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/60 to-transparent" />
                      <img src="/logo.png" alt="BNKHUB" className="h-14 md:h-16 w-auto object-contain drop-shadow-[0_0_24px_rgba(193,36,160,0.4)]" />
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[10px] font-semibold text-emerald-300">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        {isAr ? "Android TV · متوفر الآن" : "Android TV · Disponible"}
                      </span>
                    </div>
                  </div>
                  <div className="w-10 h-3.5 bg-white/10 border-x border-white/10" />
                  <div className="w-28 h-1 rounded-full bg-white/20" />
                </div>

                {/* Glass Phone (Left) */}
                <div className="absolute left-1 md:left-2 bottom-2 z-20 w-[96px] md:w-[108px] h-[168px] md:h-[182px] rounded-[20px] border border-white/15 bg-white/[0.05] backdrop-blur-2xl p-2.5 flex flex-col items-center justify-between shadow-[0_20px_40px_rgba(0,0,0,0.75)]">
                  <div className="w-7 h-1 rounded-full bg-white/20" />
                  <div className="flex flex-col items-center gap-1.5 text-center">
                    <Smartphone className="w-5 h-5 text-foreground/70" />
                    <span className="text-[11px] font-semibold text-foreground/85">Mobile</span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-[9px] font-medium text-amber-300">
                      {isAr ? "قريبًا" : "Bientôt"}
                    </span>
                  </div>
                  <div className="w-6 h-1 rounded-full bg-white/15" />
                </div>

                {/* Glass Tablet (Right) */}
                <div className="absolute right-1 md:right-2 bottom-3 z-20 w-[124px] md:w-[138px] h-[148px] md:h-[160px] rounded-[18px] border border-white/15 bg-white/[0.05] backdrop-blur-2xl p-3 flex flex-col items-center justify-between shadow-[0_20px_40px_rgba(0,0,0,0.75)]">
                  <div className="w-1.5 h-1.5 rounded-full bg-white/20" />
                  <div className="flex flex-col items-center gap-1.5 text-center">
                    <Tablet className="w-5 h-5 text-foreground/70" />
                    <span className="text-[11px] font-semibold text-foreground/85">Tablet</span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-[9px] font-medium text-amber-300">
                      {isAr ? "غير متوفرة" : "Bientôt"}
                    </span>
                  </div>
                  <div className="w-8 h-1 rounded-full bg-white/15" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Platform Availability */}
        <section className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-emerald-500/30 bg-card/70 backdrop-blur-xl p-6 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-accent/15 border border-accent/25 text-accent flex items-center justify-center">
                <Tv className="w-5 h-5" />
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-xs font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {isAr ? "متوفر الآن" : "Disponible"}
              </span>
            </div>
            <h2 className="font-display text-base font-bold text-foreground">Android TV &amp; TV Box</h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {isAr
                ? "النسخة الرسمية 1.1.6 جاهزة للتثبيت على التلفاز وأجهزة البث."
                : "Version officielle 1.1.6 prête pour TV et boîtiers Android."}
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card/50 backdrop-blur-xl p-6 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-white/[0.05] border border-border text-muted-foreground flex items-center justify-center">
                <Smartphone className="w-5 h-5" />
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 text-xs font-semibold">
                <Clock className="w-3.5 h-3.5" />
                {isAr ? "غير متوفرة بعد · قريبًا" : "Bientôt"}
              </span>
            </div>
            <h2 className="font-display text-base font-bold text-foreground">
              {isAr ? "الهاتف الذكي (Android / iOS)" : "Smartphone (Android / iOS)"}
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {isAr
                ? "نسخة الهاتف قيد التطوير؛ يمكنك استخدام الموقع من متصفح الهاتف حاليًا."
                : "Version mobile en préparation ; utilisez le site sur votre navigateur."}
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card/50 backdrop-blur-xl p-6 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-white/[0.05] border border-border text-muted-foreground flex items-center justify-center">
                <Tablet className="w-5 h-5" />
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 text-xs font-semibold">
                <Clock className="w-3.5 h-3.5" />
                {isAr ? "غير متوفرة بعد · قريبًا" : "Bientôt"}
              </span>
            </div>
            <h2 className="font-display text-base font-bold text-foreground">
              {isAr ? "الجهاز اللوحي (Tablet)" : "Tablette (Android / iPad)"}
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {isAr
                ? "ستصل نسخة الأجهزة اللوحية بالتوازي مع إصدار الهاتف."
                : "La version tablette arrivera avec l'application mobile."}
            </p>
          </div>
        </section>

        {/* Android TV APK Download Cards */}
        <section id="tv-versions" className="space-y-5">
          <div>
            <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground">
              {isAr ? "اختر نسخة Android TV المناسبة لجهازك" : "Choisissez votre version Android TV"}
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              {isAr
                ? "جميع النسخ رسمية وموقّعة (v1.1.6)."
                : "Toutes les versions sont officielles et signées (v1.1.6)."}
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {TV_VARIANTS.map((v) => (
              <div
                key={v.id}
                className={`flex flex-col justify-between rounded-2xl p-6 border backdrop-blur-xl transition-colors ${
                  v.recommended
                    ? "border-accent/55 bg-accent/[0.08] shadow-accent"
                    : "border-border bg-card/60 hover:border-accent/35"
                }`}
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                      <Cpu className="w-3.5 h-3.5 text-accent" />
                      {v.arch}
                    </span>
                    {v.recommended && (
                      <span className="px-2.5 py-0.5 rounded-full bg-accent text-accent-foreground text-[11px] font-bold">
                        {isAr ? v.badgeAr : v.badgeFr}
                      </span>
                    )}
                  </div>

                  <h3 className="font-display text-lg font-bold text-foreground">
                    {isAr ? v.titleAr : v.titleFr}
                  </h3>

                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {isAr ? v.descAr : v.descFr}
                  </p>
                </div>

                <div className="pt-5 mt-5 border-t border-border space-y-3">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <HardDrive className="w-3.5 h-3.5" />
                      {isAr ? "الحجم" : "Taille"}
                    </span>
                    <span className="font-bold text-foreground">{v.size}</span>
                  </div>

                  <a
                    href={v.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
                      v.recommended
                        ? "bg-accent text-accent-foreground hover:opacity-90 shadow-accent"
                        : "bg-white/[0.06] border border-border text-foreground hover:bg-accent hover:text-accent-foreground hover:border-accent"
                    }`}
                  >
                    <DownloadIcon className="w-4 h-4" />
                    <span>{isAr ? "تحميل APK" : "Télécharger APK"}</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Downloader Code (6697345) + QR + Steps */}
        <section className="rounded-3xl border border-border bg-card/70 backdrop-blur-2xl p-6 md:p-8 space-y-8">
          <div className="grid gap-8 md:grid-cols-[1fr_auto] items-center">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent/15 border border-accent/30 text-accent text-xs font-bold">
                <QrCode className="w-3.5 h-3.5" />
                <span>{isAr ? "التحميل السريع عبر Downloader" : "Téléchargement via Downloader"}</span>
              </div>

              <h2 className="font-display text-2xl font-bold text-foreground">
                {isAr ? `أدخل الكود ${DOWNLOADER_CODE} في تطبيق Downloader` : `Entrez le code ${DOWNLOADER_CODE} dans Downloader`}
              </h2>

              <p className="text-xs md:text-sm text-muted-foreground leading-relaxed max-w-2xl">
                {isAr
                  ? "افتح تطبيق Downloader على Android TV أو Fire TV، ثم أدخل الكود الرقمي أو الرابط المختصر لفتح صفحة التحميل مباشرة:"
                  : "Ouvrez Downloader sur Android TV ou Fire TV, puis saisissez le code numérique ou le lien court ci-dessous :"}
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-background/80 border border-accent/40">
                  <span className="text-xs text-muted-foreground">{isAr ? "الكود:" : "Code :"}</span>
                  <span className="font-mono text-2xl font-black tracking-[0.2em] text-accent select-all">
                    {DOWNLOADER_CODE}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText("code", DOWNLOADER_CODE)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-accent text-accent-foreground text-xs font-bold hover:opacity-90 transition-opacity"
                  >
                    {copiedTarget === "code" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedTarget === "code" ? (isAr ? "نُسخ" : "Copié") : (isAr ? "نسخ" : "Copier")}</span>
                  </button>
                </div>

                <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-background/70 border border-border">
                  <span className="font-mono text-xs text-foreground/85 select-all">{DOWNLOAD_SHORT_URL}</span>
                  <button
                    type="button"
                    onClick={() => copyText("short", DOWNLOAD_SHORT_URL)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.08] text-foreground text-xs font-semibold hover:bg-white/[0.15] transition-colors"
                  >
                    {copiedTarget === "short" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedTarget === "short" ? (isAr ? "نُسخ" : "Copié") : (isAr ? "نسخ" : "Copier")}</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center gap-2 justify-self-center">
              <div className="p-3 rounded-2xl bg-white shadow-lg">
                <QRCodeSVG value={DOWNLOAD_SHORT_URL} size={132} level="M" />
              </div>
              <span className="text-[11px] text-muted-foreground font-medium">
                {isAr ? "امسح الرمز بهاتفك" : "Scanner avec votre téléphone"}
              </span>
            </div>
          </div>

          <div className="pt-6 border-t border-border space-y-4">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-accent" />
              <h3 className="font-display text-lg font-bold text-foreground">
                {isAr ? "خطوات التثبيت على التلفاز" : "Étapes d'installation sur TV"}
              </h3>
            </div>
            <div className="grid gap-4 md:grid-cols-3 text-sm">
              <div className="rounded-xl bg-background/50 border border-border p-4 space-y-1">
                <span className="text-xs font-bold text-accent">01</span>
                <p className="font-semibold text-foreground">
                  {isAr ? `أدخل الكود ${DOWNLOADER_CODE}` : `Entrez le code ${DOWNLOADER_CODE}`}
                </p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {isAr
                    ? "في تطبيق Downloader على التلفاز، أو افتح هذه الصفحة مباشرة من متصفح التلفاز."
                    : "Dans Downloader sur votre TV, ou ouvrez cette page depuis le navigateur TV."}
                </p>
              </div>
              <div className="rounded-xl bg-background/50 border border-border p-4 space-y-1">
                <span className="text-xs font-bold text-accent">02</span>
                <p className="font-semibold text-foreground">
                  {isAr ? "حمّل arm64-v8a أو Universal" : "Téléchargez arm64-v8a ou Universal"}
                </p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {isAr
                    ? "ابدأ بنسخة arm64-v8a، وإذا لم تتوافق مع جهازك اختر النسخة الشاملة Universal."
                    : "Commencez par arm64-v8a, sinon choisissez la version Universelle."}
                </p>
              </div>
              <div className="rounded-xl bg-background/50 border border-border p-4 space-y-1">
                <span className="text-xs font-bold text-accent">03</span>
                <p className="font-semibold text-foreground">
                  {isAr ? "ثبّت التطبيق واستمتع" : "Installez et profitez"}
                </p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {isAr
                    ? "اسمح بالتثبيت من المصادر غير المعروفة عند الطلب، ثم افتح BNKHUB."
                    : "Autorisez les sources inconnues si demandé, puis lancez BNKHUB."}
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
}
