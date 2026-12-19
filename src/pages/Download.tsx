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
  Tablet,
  Tv,
} from "lucide-react";

const RELEASE_BASE =
  "https://github.com/bkbrahim960-ship-it/bnkhyub/releases/download/tv-v1.1.5";
const DOWNLOAD_SHORT_URL = "https://bnk-huub.vercel.app/tv";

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
    arch: "ARM64 (64-bit)",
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
    arch: "ARMv7 (32-bit)",
    url: `${RELEASE_BASE}/BNKHUB-TV-1.1.5-armeabi-v7a.apk`,
  },
  {
    id: "universal",
    titleAr: "النسخة الشاملة (Universal APK)",
    titleFr: "Version Universelle (Universal APK)",
    descAr: "تعمل على جميع الأجهزة بدون استثناء — اخترها إذا لم تكن متأكدًا من نوع معالج جهازك.",
    descFr: "Compatible avec tous les appareils sans exception — idéale si vous ne connaissez pas votre processeur.",
    size: "186.2 MB",
    arch: "Universal (All ABIs)",
    url: `${RELEASE_BASE}/BNKHUB-TV-Universal.apk`,
  },
];

export default function Download() {
  const { lang } = useLanguage();
  const isAr = lang === "ar";
  const [copiedTarget, setCopiedTarget] = useState<string | null>(null);

  const copyUrl = async (key: string, value: string) => {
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
      <div className="container py-10 md:py-16 space-y-14" dir={isAr ? "rtl" : "ltr"}>
        {/* Hero + Multi-device SVG Showcase */}
        <section className="relative overflow-hidden rounded-3xl border border-accent/25 bg-gradient-to-br from-[#140518] via-[#0b060f] to-[#08080c] p-6 md:p-12 shadow-2xl">
          <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-accent/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-fuchsia-600/15 blur-3xl" />

          <div className="relative grid gap-10 lg:grid-cols-2 items-center">
            <div className="space-y-5 text-center lg:text-start">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-accent/15 border border-accent/30 text-accent text-xs font-bold tracking-wide">
                <DownloadIcon className="w-4 h-4" />
                <span>{isAr ? "مركز تحميل BNKHUB · الإصدار 1.1.5" : "Centre de téléchargement BNKHUB · v1.1.5"}</span>
              </div>

              <h1 className="font-display text-3xl md:text-5xl font-black tracking-tight text-white leading-tight">
                {isAr ? (
                  <>
                    تطبيق <span className="text-accent">BNKHUB</span> على أجهزتك
                  </>
                ) : (
                  <>
                    L&apos;application <span className="text-accent">BNKHUB</span> sur vos écrans
                  </>
                )}
              </h1>

              <p className="text-sm md:text-base text-white/70 max-w-xl mx-auto lg:mx-0 leading-relaxed">
                {isAr
                  ? "حمّل النسخة الرسمية لتلفاز Android TV بجميع المعماريات، وتابع حالة توفر نسخ الهاتف والجهاز اللوحي."
                  : "Téléchargez l'application officielle pour Android TV dans toutes les versions, et suivez la disponibilité sur mobile et tablette."}
              </p>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-1">
                <a
                  href="#tv-versions"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-accent text-white font-bold text-sm hover:opacity-90 transition-all shadow-accent"
                >
                  <Tv className="w-4 h-4" />
                  <span>{isAr ? "تحميل نسخة التلفاز الآن" : "Télécharger pour Android TV"}</span>
                </a>
                <span className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-xs text-white/75">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>{isAr ? "موقّع ورسمي · بدون إعلانات" : "Signé & officiel · Sans publicités"}</span>
                </span>
              </div>
            </div>

            {/* Custom Multi-Device Illustration (TV + Tablet + Phone) */}
            <div className="flex items-center justify-center">
              <svg
                viewBox="0 0 560 320"
                className="w-full max-w-[520px] drop-shadow-[0_20px_50px_rgba(217,39,188,0.22)]"
                role="img"
                aria-label="BNKHUB TV, Tablet, and Phone"
              >
                <defs>
                  <linearGradient id="bnkGlowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#ff5ce1" />
                    <stop offset="50%" stopColor="#d927bc" />
                    <stop offset="100%" stopColor="#7c1fa2" />
                  </linearGradient>
                  <linearGradient id="tvScreenBg" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#1b0720" />
                    <stop offset="100%" stopColor="#070209" />
                  </linearGradient>
                </defs>

                {/* Ambient aura */}
                <ellipse cx="280" cy="165" rx="235" ry="120" fill="#d927bc" opacity="0.12" />

                {/* 1. Android TV (Center / Back - Active) */}
                <g transform="translate(115, 22)">
                  <rect
                    x="0"
                    y="0"
                    width="330"
                    height="196"
                    rx="14"
                    fill="#0d0810"
                    stroke="url(#bnkGlowGrad)"
                    strokeWidth="3"
                  />
                  <rect x="10" y="10" width="310" height="176" rx="8" fill="url(#tvScreenBg)" />
                  {/* TV stand */}
                  <rect x="148" y="196" width="34" height="20" fill="#2a1630" />
                  <rect x="110" y="214" width="110" height="7" rx="3.5" fill="url(#bnkGlowGrad)" />

                  {/* Screen content */}
                  <text
                    x="165"
                    y="92"
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="34"
                    fontWeight="900"
                    fontFamily="Outfit, sans-serif"
                    letterSpacing="2"
                  >
                    BNK
                  </text>
                  <path
                    d="M 190 56 A 26 24 0 0 1 242 56"
                    fill="none"
                    stroke="#d927bc"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  <text
                    x="216"
                    y="58"
                    textAnchor="middle"
                    fill="#ff5ce1"
                    fontSize="13"
                    fontWeight="800"
                    fontFamily="Outfit, sans-serif"
                  >
                    hub
                  </text>

                  {/* Available pill on TV */}
                  <rect x="96" y="114" width="138" height="26" rx="13" fill="#10b981" opacity="0.18" stroke="#10b981" strokeWidth="1.2" />
                  <text
                    x="165"
                    y="131"
                    textAnchor="middle"
                    fill="#6ee7b7"
                    fontSize="11"
                    fontWeight="700"
                    fontFamily="Outfit, sans-serif"
                  >
                    {isAr ? "Android TV · متوفر الآن" : "Android TV · Disponible"}
                  </text>
                </g>

                {/* 2. Tablet (Right - Coming Soon) */}
                <g transform="translate(382, 118)">
                  <rect
                    x="0"
                    y="0"
                    width="148"
                    height="174"
                    rx="14"
                    fill="#121018"
                    stroke="#ffffff"
                    strokeOpacity="0.22"
                    strokeWidth="2"
                  />
                  <rect x="10" y="14" width="128" height="146" rx="8" fill="#0b0910" />
                  <circle cx="74" cy="167" r="3" fill="#ffffff" opacity="0.25" />
                  <text
                    x="74"
                    y="78"
                    textAnchor="middle"
                    fill="#ffffff"
                    opacity="0.45"
                    fontSize="16"
                    fontWeight="800"
                    fontFamily="Outfit, sans-serif"
                  >
                    Tablet
                  </text>
                  <rect x="26" y="94" width="96" height="22" rx="11" fill="#f59e0b" opacity="0.16" stroke="#f59e0b" strokeOpacity="0.5" strokeWidth="1" />
                  <text
                    x="74"
                    y="109"
                    textAnchor="middle"
                    fill="#fcd34d"
                    fontSize="10"
                    fontWeight="700"
                    fontFamily="Outfit, sans-serif"
                  >
                    {isAr ? "قريبًا" : "Bientôt"}
                  </text>
                </g>

                {/* 3. Smartphone (Left - Coming Soon) */}
                <g transform="translate(36, 134)">
                  <rect
                    x="0"
                    y="0"
                    width="96"
                    height="164"
                    rx="16"
                    fill="#121018"
                    stroke="#ffffff"
                    strokeOpacity="0.24"
                    strokeWidth="2"
                  />
                  <rect x="8" y="14" width="80" height="136" rx="10" fill="#0b0910" />
                  <rect x="34" y="6" width="28" height="3.5" rx="2" fill="#ffffff" opacity="0.25" />
                  <text
                    x="48"
                    y="74"
                    textAnchor="middle"
                    fill="#ffffff"
                    opacity="0.45"
                    fontSize="13"
                    fontWeight="800"
                    fontFamily="Outfit, sans-serif"
                  >
                    Mobile
                  </text>
                  <rect x="14" y="90" width="68" height="20" rx="10" fill="#f59e0b" opacity="0.16" stroke="#f59e0b" strokeOpacity="0.5" strokeWidth="1" />
                  <text
                    x="48"
                    y="104"
                    textAnchor="middle"
                    fill="#fcd34d"
                    fontSize="9.5"
                    fontWeight="700"
                    fontFamily="Outfit, sans-serif"
                  >
                    {isAr ? "غير متوفر بعد" : "Bientôt"}
                  </text>
                </g>
              </svg>
            </div>
          </div>
        </section>

        {/* Platform Availability Overview */}
        <section className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/[0.06] p-6 space-y-3">
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-accent/20 text-accent flex items-center justify-center">
                <Tv className="w-6 h-6" />
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {isAr ? "متوفر الآن" : "Disponible"}
              </span>
            </div>
            <h2 className="font-display text-lg font-bold text-white">
              Android TV &amp; TV Box
            </h2>
            <p className="text-xs text-white/65 leading-relaxed">
              {isAr
                ? "النسخة الكاملة 1.1.5 جاهزة للتثبيت على التلفاز وأجهزة البث مع دعم الريموت والمزامنة."
                : "Version complète 1.1.5 prête pour TV et boîtiers Android avec télécommande et synchronisation."}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 space-y-3 opacity-85">
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-white/10 text-white/60 flex items-center justify-center">
                <Smartphone className="w-6 h-6" />
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 text-xs font-bold">
                <Clock className="w-3.5 h-3.5" />
                {isAr ? "غير متوفرة بعد · قريبًا" : "Bientôt disponible"}
              </span>
            </div>
            <h2 className="font-display text-lg font-bold text-white/85">
              {isAr ? "الهاتف الذكي (Android / iOS)" : "Smartphone (Android / iOS)"}
            </h2>
            <p className="text-xs text-white/55 leading-relaxed">
              {isAr
                ? "نسخة الهاتف قيد التحضير حاليًا. يمكنك في الأثناء استخدام الموقع مباشرة من متصفح الهاتف."
                : "La version mobile est en préparation. En attendant, utilisez le site web depuis votre navigateur."}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 space-y-3 opacity-85">
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-white/10 text-white/60 flex items-center justify-center">
                <Tablet className="w-6 h-6" />
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 text-xs font-bold">
                <Clock className="w-3.5 h-3.5" />
                {isAr ? "غير متوفرة بعد · قريبًا" : "Bientôt disponible"}
              </span>
            </div>
            <h2 className="font-display text-lg font-bold text-white/85">
              {isAr ? "الجهاز اللوحي (Tablet)" : "Tablette (Android / iPad)"}
            </h2>
            <p className="text-xs text-white/55 leading-relaxed">
              {isAr
                ? "ستصل نسخة الأجهزة اللوحية بالتوازي مع إصدار الهاتف لتجربة متكاملة على كل الشاشات."
                : "La version tablette arrivera avec l'application mobile pour une expérience complète."}
            </p>
          </div>
        </section>

        {/* Android TV APK Download Cards */}
        <section id="tv-versions" className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl md:text-3xl font-bold text-white">
                {isAr ? "اختر نسخة Android TV المناسبة لجهازك" : "Choisissez votre version Android TV"}
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                {isAr
                  ? "جميع النسخ رسمية وموقّعة لنظام Android TV (الإصدار v1.1.5)."
                  : "Toutes les versions sont officielles et signées pour Android TV (v1.1.5)."}
              </p>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {TV_VARIANTS.map((v) => (
              <div
                key={v.id}
                className={`relative flex flex-col justify-between rounded-2xl p-6 border transition-all duration-300 ${
                  v.recommended
                    ? "border-accent/60 bg-gradient-to-b from-accent/15 to-white/[0.03] shadow-[0_0_30px_rgba(217,39,188,0.18)]"
                    : "border-white/10 bg-white/[0.03] hover:border-accent/35"
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/60">
                      <Cpu className="w-3.5 h-3.5 text-accent" />
                      {v.arch}
                    </span>
                    {v.recommended && (
                      <span className="px-2.5 py-0.5 rounded-full bg-accent text-white text-[11px] font-bold">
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
                        ? "bg-accent text-white hover:opacity-90 shadow-accent"
                        : "bg-white/10 text-white hover:bg-accent hover:text-white"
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

        {/* Downloader (AFTVnews) + QR Code Section */}
        <section className="rounded-2xl border border-accent/30 bg-gradient-to-br from-[#130816] via-[#0c0a10] to-[#09090d] p-6 md:p-8">
          <div className="grid gap-8 md:grid-cols-[1fr_auto] items-center">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent/15 border border-accent/30 text-accent text-xs font-bold">
                <QrCode className="w-3.5 h-3.5" />
                <span>{isAr ? "تطبيق Downloader على التلفاز" : "Via l'application Downloader (TV)"}</span>
              </div>

              <h2 className="font-display text-xl md:text-2xl font-bold text-white">
                {isAr
                  ? "التثبيت السريع عبر Downloader"
                  : "Installation rapide avec Downloader"}
              </h2>

              <p className="text-xs md:text-sm text-white/70 leading-relaxed max-w-2xl">
                {isAr
                  ? "افتح تطبيق Downloader على جهاز Android TV أو Fire TV، ثم اكتب الرابط المختصر التالي أو امسح رمز QR لفتح صفحة التحميل مباشرة:"
                  : "Ouvrez l'application Downloader sur votre Android TV ou Fire TV, puis saisissez le lien court ci-dessous ou scannez le QR code :"}
              </p>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-black/50 border border-white/15 font-mono text-xs md:text-sm text-white select-all">
                  <span>{DOWNLOAD_SHORT_URL}</span>
                </div>
                <button
                  type="button"
                  onClick={() => copyUrl("short", DOWNLOAD_SHORT_URL)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-accent text-white text-xs font-bold hover:opacity-90 transition-all"
                >
                  {copiedTarget === "short" ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>
                    {copiedTarget === "short"
                      ? isAr
                        ? "تم النسخ"
                        : "Copié"
                      : isAr
                        ? "نسخ الرابط"
                        : "Copier le lien"}
                  </span>
                </button>
              </div>

              <p className="text-[11px] text-white/50">
                {isAr
                  ? "لإنشاء كود رقمي قصير خاص بـ Downloader: الصق هذا الرابط في go.aftvnews.com واحفظ الرقم الناتج."
                  : "Pour obtenir un code numérique Downloader : collez ce lien sur go.aftvnews.com."}
              </p>
            </div>

            <div className="flex flex-col items-center gap-2 justify-self-center">
              <div className="p-3 rounded-2xl bg-white shadow-lg">
                <QRCodeSVG value={DOWNLOAD_SHORT_URL} size={136} level="M" />
              </div>
              <span className="text-[11px] text-white/60 font-medium">
                {isAr ? "امسح الرمز بهاتفك" : "Scanner avec votre téléphone"}
              </span>
            </div>
          </div>
        </section>

        {/* How to install on TV */}
        <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 md:p-8 space-y-5">
          <div className="flex items-center gap-2.5">
            <Layers className="w-5 h-5 text-accent" />
            <h2 className="font-display text-xl font-bold text-white">
              {isAr ? "طريقة التثبيت على التلفاز" : "Comment installer sur votre TV"}
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-3 text-sm">
            <div className="rounded-xl bg-white/[0.03] border border-white/5 p-4 space-y-1.5">
              <span className="text-xs font-bold text-accent">01</span>
              <p className="font-semibold text-white">
                {isAr ? "حمّل ملف APK المناسب" : "Téléchargez le fichier APK"}
              </p>
              <p className="text-xs text-white/60 leading-relaxed">
                {isAr
                  ? "ابدأ بنسخة arm64-v8a؛ وإذا لم يقبلها جهازك، جرّب النسخة الشاملة Universal."
                  : "Commencez par arm64-v8a ; en cas d'incompatibilité, utilisez la version Universelle."}
              </p>
            </div>
            <div className="rounded-xl bg-white/[0.03] border border-white/5 p-4 space-y-1.5">
              <span className="text-xs font-bold text-accent">02</span>
              <p className="font-semibold text-white">
                {isAr ? "انقل الملف للتلفاز" : "Transférez vers la TV"}
              </p>
              <p className="text-xs text-white/60 leading-relaxed">
                {isAr
                  ? "عبر فلاشة USB، أو تطبيق Send Files to TV، أو افتح هذه الصفحة مباشرة من متصفح التلفاز."
                  : "Par clé USB, Send Files to TV, ou directement depuis le navigateur de votre TV."}
              </p>
            </div>
            <div className="rounded-xl bg-white/[0.03] border border-white/5 p-4 space-y-1.5">
              <span className="text-xs font-bold text-accent">03</span>
              <p className="font-semibold text-white">
                {isAr ? "ثبّت واستمتع بالمشاهدة" : "Installez et profitez"}
              </p>
              <p className="text-xs text-white/60 leading-relaxed">
                {isAr
                  ? "اسمح بالتثبيت من المصادر غير المعروفة عند الطلب، ثم افتح BNKHUB وسجّل بحسابك."
                  : "Autorisez l'installation depuis des sources inconnues si demandé, puis connectez votre compte."}
              </p>
            </div>
          </div>

          <p className="text-xs text-white/50 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-accent" />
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
