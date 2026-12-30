import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { SEO } from "@/components/SEO";
import { useLanguage } from "@/context/LanguageContext";
import {
  DOWNLOADER_CODE,
  SITE_ORIGIN,
  TV_APP_INFO,
  TV_REPO,
  trackAppEvent,
} from "@/lib/appReleases";
import { CheckCircle2, Download, HardDrive, ShieldCheck, Smartphone, Tv } from "lucide-react";

export default function AppsTv() {
  const { lang } = useLanguage();
  const isAr = lang === "ar";
  const tvAsset = TV_APP_INFO.assets[0];

  useEffect(() => {
    trackAppEvent("app_page_visit", { page: "/apps/tv" });
  }, []);

  const tvAppSchema = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: TV_APP_INFO.name,
    operatingSystem: "Android TV, Google TV, Fire TV (Android 7.0+)",
    applicationCategory: "EntertainmentApplication",
    softwareVersion: TV_APP_INFO.version,
    datePublished: TV_APP_INFO.releaseDate,
    downloadUrl: tvAsset.url,
    publisher: {
      "@type": "Organization",
      name: "BNKhub",
      url: `${SITE_ORIGIN}/`,
    },
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "BNKhub", item: `${SITE_ORIGIN}/` },
      { "@type": "ListItem", position: 2, name: "Apps", item: `${SITE_ORIGIN}/apps` },
      { "@type": "ListItem", position: 3, name: "BNKhub TV", item: `${SITE_ORIGIN}/apps/tv` },
    ],
  };

  return (
    <Layout>
      <SEO
        rawTitle="BNKhub TV – Official Smart TV Application"
        description="Discover BNKhub TV, the official television application for exploring movies and TV shows on compatible Android TV, Google TV, and Fire TV devices."
        path="/apps/tv"
        locale={isAr ? "ar_DZ" : "fr_FR"}
        keywords="BNKhub TV, BNKhub Smart TV, BNKhub TV App, BNKhub Android TV, BNKhub Google TV, BNKhub APK TV, Download BNKhub TV"
        schema={[tvAppSchema, breadcrumbSchema]}
      />

      <div className="container py-10 md:py-16 max-w-4xl space-y-8" dir={isAr ? "rtl" : "ltr"}>
        <header className="rounded-3xl border border-border bg-card/60 backdrop-blur-2xl p-6 md:p-10 space-y-5">
          <div className="flex items-center gap-4">
            <img
              src="/icon.png"
              alt="BNKhub TV Official Logo"
              width={64}
              height={64}
              className="h-16 w-16 rounded-2xl shadow-accent"
            />
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-3 py-1 text-xs font-semibold text-accent">
                <Tv className="h-3.5 w-3.5" />
                Android TV · Google TV · Fire TV
              </span>
              <h1 className="mt-2 font-display text-2xl md:text-4xl font-black text-foreground">
                BNKhub TV — v{TV_APP_INFO.version}
              </h1>
            </div>
          </div>

          <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
            {isAr
              ? "تطبيق BNKhub TV المصمم خصيصاً لشاشات التلفاز وأجهزة Android TV و Google TV و Fire TV مع تنقل كامل بالريموت كنترول."
              : "Dedicated BNKhub television application built for Android TV, Google TV, Fire TV, and Android TV Boxes with full D-pad remote support."}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl border border-border bg-white/[0.03] p-3">
              <div className="text-muted-foreground">Version</div>
              <div className="font-bold text-foreground mt-0.5">v{TV_APP_INFO.version}</div>
            </div>
            <div className="rounded-xl border border-border bg-white/[0.03] p-3">
              <div className="text-muted-foreground">File Size</div>
              <div className="font-bold text-foreground mt-0.5">{tvAsset.size}</div>
            </div>
            <div className="rounded-xl border border-border bg-white/[0.03] p-3">
              <div className="text-muted-foreground">Package ID</div>
              <div className="font-bold text-foreground mt-0.5 truncate">{TV_APP_INFO.packageId}</div>
            </div>
            <div className="rounded-xl border border-border bg-white/[0.03] p-3">
              <div className="text-muted-foreground">Min Android</div>
              <div className="font-bold text-foreground mt-0.5">{TV_APP_INFO.minAndroidVersion}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <a
              href={tvAsset.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackAppEvent("app_download_click", {
                  platform: "tv",
                  abi: tvAsset.abi,
                  version: tvAsset.version,
                })
              }
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-6 py-3 text-sm font-bold text-white shadow-accent hover:opacity-90 transition"
            >
              <Download className="h-4 w-4" />
              <span>{isAr ? `تحميل BNKhub TV (v${TV_APP_INFO.version})` : `Download BNKhub TV APK (v${TV_APP_INFO.version})`}</span>
            </a>
            <span className="inline-flex items-center gap-2 rounded-xl border border-border bg-white/5 px-4 py-3 text-xs font-semibold text-foreground">
              <HardDrive className="h-4 w-4 text-accent" />
              Downloader Code: <strong>{DOWNLOADER_CODE}</strong>
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Release repository:{" "}
            <a href={TV_REPO} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
              GitHub Releases (BNKHUB-TV-App)
            </a>
          </p>
        </header>

        <section className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-border bg-card/60 p-6 space-y-3">
            <h2 className="font-display text-xl font-bold text-foreground">
              {isAr ? "الأنظمة المدعومة" : "Supported TV Platforms"}
            </h2>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {TV_APP_INFO.supportedPlatforms.map((plat) => (
                <li key={plat} className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-accent shrink-0" />
                  <span>{plat}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground/80 pt-1">
              {isAr
                ? "ملاحظة: التطبيق مخصص لأجهزة Android TV / Google TV / Fire TV ولا يدعم أنظمة Tizen أو webOS أو Apple TV."
                : "Note: Built for Android-based TV devices (Android TV, Google TV, Fire TV). Not compatible with Samsung Tizen, LG webOS, or tvOS."}
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card/60 p-6 space-y-3">
            <h2 className="font-display text-xl font-bold text-foreground flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-accent" />
              {isAr ? "تثبيت سريع عبر Downloader" : "Quick Install via Downloader"}
            </h2>
            <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
              <li>{isAr ? `افتح تطبيق Downloader على التلفاز وأدخل الكود ${DOWNLOADER_CODE}.` : `Open Downloader on your TV and enter code ${DOWNLOADER_CODE}.`}</li>
              <li>{isAr ? "انتظر اكتمال تحميل ملف BNKhub TV Universal APK." : "Wait for the Universal APK download to finish 100%."}</li>
              <li>{isAr ? "اضغط Install وأعطِ صلاحية التثبيت لتطبيق Downloader." : "Select Install and allow unknown apps if prompted."}</li>
            </ol>
          </div>
        </section>

        <nav className="flex flex-wrap items-center justify-between gap-3 pt-2 text-sm">
          <Link to="/apps" className="text-accent hover:underline">
            ← {isAr ? "جميع التطبيقات" : "All BNKhub Apps"}
          </Link>
          <Link to="/apps/android" className="inline-flex items-center gap-1.5 text-accent hover:underline">
            <Smartphone className="h-4 w-4" />
            {isAr ? "تطبيق الهاتف (BNKhub Android)" : "BNKhub Android App →"}
          </Link>
        </nav>
      </div>
    </Layout>
  );
}
