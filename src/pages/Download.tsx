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
  Info,
  Layers,
  QrCode,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tablet,
  Tv,
} from "lucide-react";

const RELEASE_BASE =
  "https://github.com/bkbrahim960-ship-it/bnkhyub/releases/download/tv-v1.1.5";
const DOWNLOAD_SHORT_URL = "https://bnk-huub.vercel.app/tv";
const DOWNLOADER_CODE = "7052962";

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
    descAr: "الأخف والأسرع لمعظم أجهزة Android TV وTV Box وMi Box وFire TV الحديثة (64-bit).",
    descFr: "La plus rapide et légère pour la majorité des Android TV, TV Box et Fire TV récents (64-bit).",
    size: "69.1 MB",
    arch: "ARM64 · 64-bit",
    url: `${RELEASE_BASE}/BNKHUB-TV-1.1.5-arm64-v8a.apk`,
    recommended: true,
  },
  {
    id: "armv7",
    titleAr: "النسخة القديمة (armeabi-v7a)",
    titleFr: "Version Classique (armeabi-v7a)",
    descAr: "مخصّصة لأجهزة التلفاز وTV Box الأقدم التي تعمل بمعمارية 32-bit.",
    descFr: "Conçue pour les anciens téléviseurs et boîtiers TV fonctionnant en architecture 32-bit.",
    size: "65.8 MB",
    arch: "ARMv7 · 32-bit",
    url: `${RELEASE_BASE}/BNKHUB-TV-1.1.5-armeabi-v7a.apk`,
  },
  {
    id: "universal",
    titleAr: "النسخة الشاملة (Universal APK)",
    titleFr: "Version Universelle (Universal APK)",
    descAr: "تعمل على جميع الأجهزة بدون استثناء — اخترها إذا لم تكن متأكدًا من نوع معالج جهازك.",
    descFr: "Compatible avec tous les appareils sans exception — idéale si vous ne connaissez pas votre processeur.",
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
      <div className="container py-8 md:py-14 space-y-12" dir={isAr ? "rtl" : "ltr"}>
        {/* Hero Section with Glassmorphic Multi-Device Showcase */}
        <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#09090d]/85 backdrop-blur-2xl p-6 md:p-11 shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
          <div className="pointer-events-none absolute -top-28 -right-20 h-80 w-80 rounded-full bg-[#d927bc]/20 blur-[110px]" />
          <div className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-[#9e188b]/15 blur-[100px]" />

          <div className="relative grid gap-10 lg:grid-cols-12 items-center">
            {/* Left / Text + Prominent Downloader Code */}
            <div className="lg:col-span-6 space-y-6 text-center lg:text-start">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.06] backdrop-blur-md border border-white/10 text-xs font-semibold text-white/90">
                <Sparkles className="w-3.5 h-3.5 text-[#ff5ce1]" />
                <span>{isAr ? "مركز تحميل BNKHUB الرسمي · v1.1.5" : "Centre de téléchargement officiel BNKHUB · v1.1.5"}</span>
              </div>

              <h1 className="font-display text-3xl md:text-5xl font-black tracking-tight text-white leading-[1.15]">
                {isAr ? (
                  <>
                    تطبيق <span className="text-[#ff5ce1]">BNKHUB</span> بين يديك
                  </>
                ) : (
                  <>
                    L&apos;application <span className="text-[#ff5ce1]">BNKHUB</span> sur vos écrans
                  </>
                )}
              </h1>

              <p className="text-sm md:text-base text-white/65 max-w-xl mx-auto lg:mx-0 leading-relaxed">
                {isAr
                  ? "متوفر الآن رسميًا لأجهزة Android TV وTV Box بجميع النسخ، مع دعم التحميل السريع عبر كود Downloader."
                  : "Disponible officiellement pour Android TV et TV Box dans toutes les versions, avec installation rapide via code Downloader."}
              </p>

              {/* Highlighted Downloader Code Box */}
              <div className="inline-flex flex-wrap items-center justify-center lg:justify-start gap-3 p-2.5 pr-4 rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-[#d927bc]/35 shadow-[0_0_30px_rgba(217,39,188,0.14)]">
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-medium text-white/65">
                    {isAr ? "كود Downloader:" : "Code Downloader :"}
                  </span>
                  <span className="font-mono text-xl md:text-2xl font-black tracking-[0.18em] text-[#ff5ce1] select-all">
                    {DOWNLOADER_CODE}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => copyText("hero-code", DOWNLOADER_CODE)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#d927bc] hover:bg-[#e835cb] text-white text-xs font-bold transition-all"
                >
                  {copiedTarget === "hero-code" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedTarget === "hero-code" ? (isAr ? "تم النسخ" : "Copié") : (isAr ? "نسخ الكود" : "Copier")}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-1">
                <a
                  href="#tv-versions"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#d927bc] hover:bg-[#e835cb] text-white font-bold text-sm transition-all shadow-[0_8px_28px_rgba(217,39,188,0.35)]"
                >
                  <DownloadIcon className="w-4 h-4" />
                  <span>{isAr ? "اختر نسخة التلفاز" : "Choisir la version TV"}</span>
                </a>
                <span className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white/75 backdrop-blur-md">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>{isAr ? "موقّع ورسمي · بدون إعلانات" : "Officiel & signé · Sans pub"}</span>
                </span>
              </div>
            </div>

            {/* Right / Modern Glassmorphic Multi-Device Composition */}
            <div className="lg:col-span-6 relative flex items-center justify-center py-6" dir="ltr">
              <div className="relative w-full max-w-[490px] h-[290px] md:h-[320px] flex items-center justify-center">
                {/* Ambient glow behind devices */}
                <div className="absolute inset-x-10 top-6 bottom-10 rounded-full bg-gradient-to-tr from-[#9e188b]/25 via-[#d927bc]/20 to-transparent blur-3xl" />

                {/* 1. Glassmorphic Smart TV (Center Back) */}
                <div className="relative z-10 w-[84%] flex flex-col items-center">
                  <div className="w-full aspect-[16/9.6] rounded-2xl p-[1.5px] bg-gradient-to-b from-white/30 via-[#d927bc]/45 to-white/10 shadow-[0_25px_60px_rgba(0,0,0,0.85)]">
                    <div className="relative w-full h-full rounded-[14px] overflow-hidden bg-gradient-to-br from-[#150819] via-[#0a0a10] to-[#050508] backdrop-blur-2xl flex flex-col justify-between p-4">
                      {/* Top mini glass bar */}
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[10px] font-bold text-emerald-300">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          Android TV · v1.1.5
                        </span>
                        <span className="font-black text-xs tracking-wider text-white">
                          BNK<span className="text-[#ff5ce1]">hub</span>
                        </span>
                      </div>

                      {/* Center TV UI preview */}
                      <div className="flex flex-col items-center justify-center gap-1.5 my-auto">
                        <div className="px-4 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 backdrop-blur-md">
                          <span className="text-xl md:text-2xl font-black tracking-tight text-white">
                            BNK<span className="text-[#ff5ce1]">hub</span>
                          </span>
                        </div>
                        <span className="text-[10px] tracking-[0.22em] uppercase text-white/45">
                          Streaming Sans Limites
                        </span>
                      </div>

                      {/* Mini glass poster cards row */}
                      <div className="grid grid-cols-4 gap-2 opacity-75">
                        <div className="h-6 rounded-md bg-gradient-to-r from-[#d927bc]/35 to-white/10 border border-white/10" />
                        <div className="h-6 rounded-md bg-white/[0.06] border border-white/10" />
                        <div className="h-6 rounded-md bg-white/[0.06] border border-white/10" />
                        <div className="h-6 rounded-md bg-white/[0.06] border border-white/10" />
                      </div>
                    </div>
                  </div>
                  {/* Sleek TV stand */}
                  <div className="w-10 h-4 bg-gradient-to-b from-white/20 to-white/5 border-x border-white/10" />
                  <div className="w-32 h-1.5 rounded-full bg-gradient-to-r from-transparent via-[#d927bc]/70 to-transparent" />
                </div>

                {/* 2. Glassmorphic Phone (Bottom Left Floating) */}
                <div className="absolute left-1 md:left-2 bottom-2 z-20 w-[104px] md:w-[116px] rounded-[20px] p-[1px] bg-gradient-to-b from-white/30 to-white/5 shadow-[0_18px_40px_rgba(0,0,0,0.8)]">
                  <div className="rounded-[19px] bg-[#0e0e14]/80 backdrop-blur-xl p-2.5 flex flex-col items-center justify-between h-[176px] md:h-[190px]">
                    <div className="w-8 h-1 rounded-full bg-white/20" />
                    <div className="flex flex-col items-center gap-2 text-center">
                      <div className="w-9 h-9 rounded-xl bg-white/[0.06] border border-white/10 flex items-center justify-center text-white/70">
                        <Smartphone className="w-4 h-4" />
                      </div>
                      <span className="text-[11px] font-bold text-white/85">Mobile</span>
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-[9px] font-semibold text-amber-300">
                        {isAr ? "قريبًا" : "Bientôt"}
                      </span>
                    </div>
                    <div className="w-6 h-1 rounded-full bg-white/15" />
                  </div>
                </div>

                {/* 3. Glassmorphic Tablet (Bottom Right Floating) */}
                <div className="absolute right-1 md:right-2 bottom-3 z-20 w-[132px] md:w-[148px] rounded-[18px] p-[1px] bg-gradient-to-b from-white/25 to-white/5 shadow-[0_18px_40px_rgba(0,0,0,0.8)]">
                  <div className="rounded-[17px] bg-[#0e0e14]/80 backdrop-blur-xl p-3 flex flex-col items-center justify-between h-[156px] md:h-[168px]">
                    <div className="w-2 h-2 rounded-full bg-white/20" />
                    <div className="flex flex-col items-center gap-2 text-center">
                      <div className="w-9 h-9 rounded-xl bg-white/[0.06] border border-white/10 flex items-center justify-center text-white/70">
                        <Tablet className="w-4 h-4" />
                      </div>
                      <span className="text-[11px] font-bold text-white/85">Tablet</span>
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-[9px] font-semibold text-amber-300">
                        {isAr ? "غير متوفرة بعد" : "Bientôt"}
                      </span>
                    </div>
                    <div className="w-8 h-1 rounded-full bg-white/15" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Platform Availability Glass Cards */}
        <section className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/[0.05] backdrop-blur-xl p-6 space-y-3">
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-[#d927bc]/15 border border-[#d927bc]/30 text-[#ff5ce1] flex items-center justify-center">
                <Tv className="w-5 h-5" />
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {isAr ? "متوفر الآن" : "Disponible"}
              </span>
            </div>
            <h2 className="font-display text-lg font-bold text-white">Android TV &amp; TV Box</h2>
            <p className="text-xs text-white/65 leading-relaxed">
              {isAr
                ? "النسخة الرسمية v1.1.5 جاهزة للتثبيت على التلفاز وأجهزة البث مع دعم الريموت والمزامنة."
                : "Version officielle v1.1.5 prête pour TV et boîtiers Android avec télécommande et synchronisation."}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-xl p-6 space-y-3">
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-white/[0.06] border border-white/10 text-white/65 flex items-center justify-center">
                <Smartphone className="w-5 h-5" />
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 text-xs font-bold">
                <Clock className="w-3.5 h-3.5" />
                {isAr ? "غير متوفرة بعد · قريبًا" : "Bientôt disponible"}
              </span>
            </div>
            <h2 className="font-display text-lg font-bold text-white/90">
              {isAr ? "الهاتف الذكي (Android / iOS)" : "Smartphone (Android / iOS)"}
            </h2>
            <p className="text-xs text-white/55 leading-relaxed">
              {isAr
                ? "نسخة الهاتف قيد التطوير حاليًا؛ يمكنك المشاهدة مباشرة من متصفح الهاتف في الأثناء."
                : "La version mobile est en cours de préparation ; utilisez le site web depuis votre navigateur."}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-xl p-6 space-y-3">
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-white/[0.06] border border-white/10 text-white/65 flex items-center justify-center">
                <Tablet className="w-5 h-5" />
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 text-xs font-bold">
                <Clock className="w-3.5 h-3.5" />
                {isAr ? "غير متوفرة بعد · قريبًا" : "Bientôt disponible"}
              </span>
            </div>
            <h2 className="font-display text-lg font-bold text-white/90">
              {isAr ? "الجهاز اللوحي (Tablet)" : "Tablette (Android / iPad)"}
            </h2>
            <p className="text-xs text-white/55 leading-relaxed">
              {isAr
                ? "ستتوفر نسخة الأجهزة اللوحية بالتزامن مع إطلاق تطبيق الهاتف قريبًا."
                : "La version tablette arrivera en même temps que l'application mobile."}
            </p>
          </div>
        </section>

        {/* Downloader Code (7052962) + QR Card */}
        <section className="rounded-3xl border border-[#d927bc]/30 bg-white/[0.03] backdrop-blur-2xl p-6 md:p-8 shadow-[0_12px_45px_rgba(0,0,0,0.45)]">
          <div className="grid gap-8 md:grid-cols-[1fr_auto] items-center">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#d927bc]/15 border border-[#d927bc]/30 text-[#ff5ce1] text-xs font-bold">
                <QrCode className="w-3.5 h-3.5" />
                <span>{isAr ? "التحميل السريع على التلفاز عبر Downloader" : "Téléchargement rapide via Downloader"}</span>
              </div>

              <h2 className="font-display text-2xl font-bold text-white">
                {isAr ? "أدخل الكود 7052962 في تطبيق Downloader" : "Entrez le code 7052962 dans Downloader"}
              </h2>

              <p className="text-xs md:text-sm text-white/65 leading-relaxed max-w-2xl">
                {isAr
                  ? "على جهاز Android TV أو Fire TV، افتح تطبيق Downloader وأدخل الكود الرقمي أو الرابط المختصر لفتح هذه الصفحة مباشرة وتحميل النسخة المناسبة:"
                  : "Sur Android TV ou Fire TV, ouvrez l'application Downloader et entrez le code numérique ou le lien court pour accéder directement à cette page :"}
              </p>

              <div className="flex flex-wrap items-center gap-3">
                {/* Big Downloader Code Pill */}
                <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-black/55 border border-[#d927bc]/40">
                  <span className="text-xs text-white/55">{isAr ? "الكود:" : "Code :"}</span>
                  <span className="font-mono text-2xl font-black tracking-[0.2em] text-[#ff5ce1] select-all">
                    {DOWNLOADER_CODE}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText("code", DOWNLOADER_CODE)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#d927bc] text-white text-xs font-bold hover:bg-[#e835cb] transition-all"
                  >
                    {copiedTarget === "code" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedTarget === "code" ? (isAr ? "نُسخ" : "Copié") : (isAr ? "نسخ" : "Copier")}</span>
                  </button>
                </div>

                {/* Short URL Pill */}
                <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-black/45 border border-white/15">
                  <span className="font-mono text-xs text-white/85 select-all">{DOWNLOAD_SHORT_URL}</span>
                  <button
                    type="button"
                    onClick={() => copyText("short", DOWNLOAD_SHORT_URL)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 text-white text-xs font-semibold hover:bg-white/20 transition-all"
                  >
                    {copiedTarget === "short" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedTarget === "short" ? (isAr ? "نُسخ" : "Copié") : (isAr ? "نسخ" : "Copier")}</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center gap-2 justify-self-center">
              <div className="p-3 rounded-2xl bg-white shadow-xl">
                <QRCodeSVG value={DOWNLOAD_SHORT_URL} size={136} level="M" />
              </div>
              <span className="text-[11px] text-white/60 font-medium">
                {isAr ? "امسح الرمز بهاتفك" : "Scanner avec votre téléphone"}
              </span>
            </div>
          </div>
        </section>

        {/* Android TV APK Download Cards */}
        <section id="tv-versions" className="space-y-6">
          <div>
            <h2 className="font-display text-2xl md:text-3xl font-bold text-white">
              {isAr ? "اختر نسخة Android TV المناسبة لجهازك" : "Choisissez votre version Android TV"}
            </h2>
            <p className="text-sm text-white/60 mt-1">
              {isAr
                ? "جميع النسخ رسمية وموقّعة لنظام Android TV (الإصدار v1.1.5)."
                : "Toutes les versions sont officielles et signées pour Android TV (v1.1.5)."}
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {TV_VARIANTS.map((v) => (
              <div
                key={v.id}
                className={`relative flex flex-col justify-between rounded-2xl p-6 border backdrop-blur-xl transition-all duration-300 ${
                  v.recommended
                    ? "border-[#d927bc]/55 bg-gradient-to-b from-[#d927bc]/12 to-white/[0.03] shadow-[0_0_35px_rgba(217,39,188,0.16)]"
                    : "border-white/10 bg-white/[0.03] hover:border-white/25"
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/65">
                      <Cpu className="w-3.5 h-3.5 text-[#ff5ce1]" />
                      {v.arch}
                    </span>
                    {v.recommended && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#d927bc] text-white text-[11px] font-bold">
                        {isAr ? v.badgeAr : v.badgeFr}
                      </span>
                    )}
                  </div>

                  <h3 className="font-display text-lg font-bold text-white">
                    {isAr ? v.titleAr : v.titleFr}
                  </h3>

                  <p className="text-xs text-white/65 leading-relaxed">
                    {isAr ? v.descAr : v.descFr}
                  </p>
                </div>

                <div className="pt-6 mt-6 border-t border-white/10 space-y-3">
                  <div className="flex items-center justify-between text-xs text-white/60">
                    <span className="inline-flex items-center gap-1">
                      <HardDrive className="w-3.5 h-3.5" />
                      {isAr ? "الحجم" : "Taille"}
                    </span>
                    <span className="font-bold text-white">{v.size}</span>
                  </div>

                  <a
                    href={v.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
                      v.recommended
                        ? "bg-[#d927bc] text-white hover:bg-[#e835cb] shadow-[0_8px_24px_rgba(217,39,188,0.3)]"
                        : "bg-white/10 text-white hover:bg-[#d927bc] hover:text-white"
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

        {/* How to install on TV */}
        <section className="rounded-2xl border border-white/10 bg-white/[0.02] backdrop-blur-xl p-6 md:p-8 space-y-5">
          <div className="flex items-center gap-2.5">
            <Layers className="w-5 h-5 text-[#ff5ce1]" />
            <h2 className="font-display text-xl font-bold text-white">
              {isAr ? "طريقة التثبيت على التلفاز" : "Comment installer sur votre TV"}
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-3 text-sm">
            <div className="rounded-xl bg-white/[0.03] border border-white/10 p-4 space-y-1.5">
              <span className="text-xs font-bold text-[#ff5ce1]">01</span>
              <p className="font-semibold text-white">
                {isAr ? "افتح Downloader وأدخل 7052962" : "Ouvrez Downloader (code 7052962)"}
              </p>
              <p className="text-xs text-white/60 leading-relaxed">
                {isAr
                  ? "أو حمّل ملف arm64-v8a مباشرة من هذه الصفحة وانقله عبر USB أو Send Files to TV."
                  : "Ou téléchargez arm64-v8a depuis cette page via USB ou Send Files to TV."}
              </p>
            </div>
            <div className="rounded-xl bg-white/[0.03] border border-white/10 p-4 space-y-1.5">
              <span className="text-xs font-bold text-[#ff5ce1]">02</span>
              <p className="font-semibold text-white">
                {isAr ? "اختر النسخة المناسبة" : "Choisissez votre version"}
              </p>
              <p className="text-xs text-white/60 leading-relaxed">
                {isAr
                  ? "ابدأ بنسخة arm64-v8a؛ وإذا لم يقبلها جهازك، اختر النسخة الشاملة Universal."
                  : "Commencez par arm64-v8a ; en cas d'incompatibilité, choisissez Universal."}
              </p>
            </div>
            <div className="rounded-xl bg-white/[0.03] border border-white/10 p-4 space-y-1.5">
              <span className="text-xs font-bold text-[#ff5ce1]">03</span>
              <p className="font-semibold text-white">
                {isAr ? "ثبّت واستمتع بالمشاهدة" : "Installez et profitez"}
              </p>
              <p className="text-xs text-white/60 leading-relaxed">
                {isAr
                  ? "اسمح بالتثبيت من المصادر غير المعروفة عند الطلب، ثم افتح BNKHUB."
                  : "Autorisez les sources inconnues si demandé, puis lancez BNKHUB."}
              </p>
            </div>
          </div>

          <p className="text-xs text-white/50 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-[#ff5ce1]" />
            <span>
              {isAr
                ? "ملاحظة: التطبيق مجاني ومفتوح المصدر (GPL-3.0) ومخصّص لشاشات التلفاز."
                : "Note : L'application est gratuite, open-source (GPL-3.0) et optimisée pour TV."}
            </span>
          </p>
        </section>
      </div>
    </Layout>
  );
}
