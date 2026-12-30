import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { SEO } from "@/components/SEO";
import { useLanguage } from "@/context/LanguageContext";
import {
  MOBILE_APP_INFO,
  SITE_ORIGIN,
  TV_APP_INFO,
  trackAppEvent,
} from "@/lib/appReleases";
import { ArrowRight, Apple, CheckCircle2, Download, ShieldCheck, Smartphone, Tv } from "lucide-react";

export default function Apps() {
  const { lang } = useLanguage();
  const isAr = lang === "ar";

  useEffect(() => {
    trackAppEvent("app_page_visit", { page: "/apps" });
  }, []);

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "BNKhub", item: `${SITE_ORIGIN}/` },
      { "@type": "ListItem", position: 2, name: "BNKhub Apps", item: `${SITE_ORIGIN}/apps` },
    ],
  };

  const orgSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "BNKhub",
    url: `${SITE_ORIGIN}/`,
    logo: `${SITE_ORIGIN}/icon.png`,
  };

  const platforms = [
    {
      key: "android",
      icon: Smartphone,
      title: "BNKhub Android",
      version: `v${MOBILE_APP_INFO.version}`,
      os: MOBILE_APP_INFO.minAndroidVersion,
      size: "62.7 MB – 179.0 MB",
      to: "/apps/android",
      desc: isAr
        ? "تطبيق BNKhub الرسمي لهواتف وأجهزة Android اللوحية مع نسخ مخصصة لكل معالج (arm64-v8a / armeabi-v7a) ونسخة شاملة."
        : "Application officielle BNKhub pour smartphones et tablettes Android avec versions arm64-v8a, armeabi-v7a et universelle.",
      features: [
        isAr ? "نسخ خفيفة حسب معمارية المعالج" : "Builds optimisés par architecture CPU",
        isAr ? "مزامنة المشاهدة وقائمتي" : "Synchronisation de l'historique et de Ma Liste",
        isAr ? "تشغيل سلس بجودة عالية" : "Lecture fluide en haute qualité",
      ],
    },
    {
      key: "tv",
      icon: Tv,
      title: "BNKhub TV",
      version: `v${TV_APP_INFO.version}`,
      os: `${TV_APP_INFO.minAndroidVersion} (Android TV / Google TV / Fire TV)`,
      size: TV_APP_INFO.assets[0].size,
      to: "/apps/tv",
      desc: isAr
        ? "تطبيق BNKhub المخصص لشاشات التلفاز الذكية (Android TV و Google TV و Fire TV) مع دعم كامل للريموت كنترول."
        : "Application dédiée aux téléviseurs Android TV, Google TV, Fire TV et boîtiers TV avec navigation complète par télécommande.",
      features: [
        isAr ? "واجهة تلفاز مصممة للريموت" : "Interface TV optimisée pour la télécommande",
        isAr ? "نسخة Universal شاملة للتلفاز" : "APK universel compatible tous boîtiers Android TV",
        isAr ? "كود Downloader سريع: 6697345" : "Code Downloader rapide : 6697345",
      ],
    },
    {
      key: "ios",
      icon: Apple,
      title: "BNKhub iOS (Web App)",
      version: "PWA",
      os: "iOS Safari (Add to Home Screen)",
      size: "Web App",
      to: "/apps/ios",
      desc: isAr
        ? "تجربة BNKhub على أجهزة iPhone و iPad عبر تطبيق الويب التقدمي (PWA) من متصفح Safari دون الحاجة لمتجر التطبيقات."
        : "Utilisez BNKhub sur iPhone et iPad via l'application web Safari (PWA) ajoutée à l'écran d'accueil.",
      features: [
        isAr ? "تثبيت فوري من Safari" : "Installation directe depuis Safari",
        isAr ? "بدون تحميل ملفات خارجية" : "Aucun fichier externe requis",
        isAr ? "أيقونة مستقلة بملء الشاشة" : "Icône dédiée en plein écran",
      ],
    },
  ];

  return (
    <Layout>
      <SEO
        rawTitle="BNKhub App – Download Movies & TV Shows App"
        description="Discover the official BNKhub mobile and TV applications. Explore the available versions, download options, supported devices and installation information."
        path="/apps"
        locale={isAr ? "ar_DZ" : "fr_FR"}
        keywords="BNKhub App, BNKhub APK, BNKhub Android App, BNKhub TV App, Download BNKhub"
        schema={[orgSchema, breadcrumbSchema]}
      />

      <div className="container py-10 md:py-16 space-y-10" dir={isAr ? "rtl" : "ltr"}>
        <header className="rounded-3xl border border-border bg-card/60 backdrop-blur-2xl p-6 md:p-12 text-center space-y-5">
          <div className="flex justify-center">
            <img
              src="/icon.png"
              alt="BNKhub official application logo"
              width={72}
              height={72}
              className="h-18 w-18 rounded-2xl shadow-accent"
            />
          </div>
          <h1 className="font-display text-3xl md:text-5xl font-black text-foreground">
            {isAr ? "تطبيقات BNKhub الرسمية" : "BNKhub Apps – Mobile & Smart TV"}
          </h1>
          <p className="mx-auto max-w-2xl text-sm md:text-base text-muted-foreground leading-relaxed">
            {isAr
              ? "اكتشف منظومة تطبيقات BNKhub الرسمية للهواتف والأجهزة اللوحية وشاشات التلفاز الذكية. اختر منصتك للاطلاع على المواصفات الكاملة وروابط التحميل الرسمية."
              : "Discover the official BNKhub applications for Android smartphones, tablets, Android TV, Google TV, and iPhone Web App (PWA)."}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to="/download"
              onClick={() => trackAppEvent("app_platform_select", { platform: "quick_download" })}
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-6 py-3 text-sm font-bold text-white shadow-accent hover:opacity-90 transition"
            >
              <Download className="w-4 h-4" />
              {isAr ? "التحميل السريع (الكشف التلقائي)" : "Quick Download (Auto-detect)"}
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-white/5 px-5 py-3 text-sm font-semibold text-foreground hover:bg-white/10 transition"
            >
              {isAr ? "العودة للموقع الرئيسي" : "Back to BNKhub Home"}
            </Link>
          </div>
        </header>

        <section className="grid gap-6 md:grid-cols-3">
          {platforms.map((p) => {
            const Icon = p.icon;
            return (
              <article
                key={p.key}
                className="flex flex-col justify-between rounded-2xl border border-border bg-card/60 p-6 space-y-5"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-accent/15 text-accent">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-foreground">
                      {p.version}
                    </span>
                  </div>
                  <h2 className="font-display text-2xl font-bold text-foreground">{p.title}</h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">{p.desc}</p>
                  <div className="text-xs text-muted-foreground space-y-1 border-t border-white/10 pt-3">
                    <div><strong>OS:</strong> {p.os}</div>
                    <div><strong>Size:</strong> {p.size}</div>
                  </div>
                  <ul className="space-y-1.5 text-xs text-foreground/90">
                    {p.features.map((f, i) => (
                      <li key={i} className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-accent shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to={p.to}
                  onClick={() => trackAppEvent("app_platform_select", { platform: p.key })}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-black hover:bg-gray-200 transition"
                >
                  <span>{isAr ? "عرض التفاصيل والتحميل" : "View Details & Download"}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </article>
            );
          })}
        </section>

        <section className="rounded-2xl border border-border bg-card/40 p-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-6 w-6 text-accent shrink-0" />
            <p className="text-sm text-muted-foreground">
              {isAr
                ? "جميع ملفات APK الرسمية مستضافة مباشرة على مستودعات GitHub Releases الرسمية لمشروع BNKhub."
                : "All official APK files are distributed directly from the verified BNKhub GitHub Releases repositories."}
            </p>
          </div>
          <Link to="/faq" className="text-sm font-semibold text-accent hover:underline shrink-0">
            {isAr ? "الأسئلة الشائعة (FAQ)" : "Read FAQ"}
          </Link>
        </section>
      </div>
    </Layout>
  );
}
