import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { SEO } from "@/components/SEO";
import { useLanguage } from "@/context/LanguageContext";
import {
  MOBILE_APP_INFO,
  MOBILE_REPO,
  SITE_ORIGIN,
  trackAppEvent,
} from "@/lib/appReleases";
import { CheckCircle2, Cpu, Download, HardDrive, ShieldCheck, Smartphone, Tv } from "lucide-react";

export default function AppsAndroid() {
  const { lang } = useLanguage();
  const isAr = lang === "ar";

  useEffect(() => {
    trackAppEvent("app_page_visit", { page: "/apps/android" });
  }, []);

  const appSchema = {
    "@context": "https://schema.org",
    "@type": "MobileApplication",
    name: MOBILE_APP_INFO.name,
    operatingSystem: "Android 7.0+",
    applicationCategory: "EntertainmentApplication",
    softwareVersion: MOBILE_APP_INFO.version,
    datePublished: MOBILE_APP_INFO.releaseDate,
    downloadUrl: MOBILE_APP_INFO.assets[2].url,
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
      { "@type": "ListItem", position: 3, name: "BNKhub Android", item: `${SITE_ORIGIN}/apps/android` },
    ],
  };

  return (
    <Layout>
      <SEO
        rawTitle={`BNKhub Android App (v${MOBILE_APP_INFO.version}) – Official APK Download | BNKhub`}
        description={`Download the official BNKhub Android mobile app APK (v${MOBILE_APP_INFO.version}). Supports arm64-v8a, armeabi-v7a, and universal builds on Android 7.0+.`}
        path="/apps/android"
        locale={isAr ? "ar_DZ" : "fr_FR"}
        keywords="BNKhub APK, BNKhub Android App, Download BNKhub, BNKhub Mobile App, BNKhub APK Latest Version"
        schema={[appSchema, breadcrumbSchema]}
      />

      <div className="container py-10 md:py-16 max-w-4xl space-y-8" dir={isAr ? "rtl" : "ltr"}>
        <header className="rounded-3xl border border-border bg-card/60 backdrop-blur-2xl p-6 md:p-10 space-y-5">
          <div className="flex items-center gap-4">
            <img
              src="/icon.png"
              alt="BNKhub Android App Icon"
              width={64}
              height={64}
              className="h-16 w-16 rounded-2xl shadow-accent"
            />
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-3 py-1 text-xs font-semibold text-accent">
                <Smartphone className="h-3.5 w-3.5" />
                Android Mobile & Tablet
              </span>
              <h1 className="mt-2 font-display text-2xl md:text-4xl font-black text-foreground">
                BNKhub Android App — v{MOBILE_APP_INFO.version}
              </h1>
            </div>
          </div>

          <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
            {isAr
              ? "التطبيق الرسمي لهواتف وأجهزة Android اللوحية لاستكشاف ومشاهدة الأفلام والمسلسلات مع دعم المزامنة والتحميل."
              : "Official BNKhub Android application for smartphones and tablets. Explore movies, series, trailers, and sync your watch progress."}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl border border-border bg-white/[0.03] p-3">
              <div className="text-muted-foreground">Version</div>
              <div className="font-bold text-foreground mt-0.5">v{MOBILE_APP_INFO.version}</div>
            </div>
            <div className="rounded-xl border border-border bg-white/[0.03] p-3">
              <div className="text-muted-foreground">Min Android</div>
              <div className="font-bold text-foreground mt-0.5">{MOBILE_APP_INFO.minAndroidVersion}</div>
            </div>
            <div className="rounded-xl border border-border bg-white/[0.03] p-3">
              <div className="text-muted-foreground">Package ID</div>
              <div className="font-bold text-foreground mt-0.5 truncate">{MOBILE_APP_INFO.packageId}</div>
            </div>
            <div className="rounded-xl border border-border bg-white/[0.03] p-3">
              <div className="text-muted-foreground">Updated</div>
              <div className="font-bold text-foreground mt-0.5">{MOBILE_APP_INFO.releaseDate}</div>
            </div>
          </div>
        </header>

        <section className="rounded-2xl border border-border bg-card/60 p-6 space-y-4">
          <h2 className="font-display text-xl md:text-2xl font-bold text-foreground">
            {isAr ? "ملفات APK الرسمية المتوفرة" : "Official Android APK Builds"}
          </h2>
          <div className="grid gap-3">
            {MOBILE_APP_INFO.assets.map((asset) => (
              <div
                key={asset.key}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4"
              >
                <div className="flex items-center gap-3">
                  <Cpu className="h-5 w-5 text-accent shrink-0" />
                  <div>
                    <div className="font-bold text-foreground text-sm">
                      BNKhub {asset.version} — {asset.abi}
                    </div>
                    <div className="text-xs text-muted-foreground flex items-center gap-2">
                      <HardDrive className="h-3.5 w-3.5" />
                      <span>{asset.size}</span>
                    </div>
                  </div>
                </div>
                <a
                  href={asset.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackAppEvent("app_download_click", {
                      platform: "android",
                      abi: asset.abi,
                      version: asset.version,
                    })
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-white hover:opacity-90 transition"
                >
                  <Download className="h-4 w-4" />
                  <span>{isAr ? "تحميل APK" : "Download APK"}</span>
                </a>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Source:{" "}
            <a href={MOBILE_REPO} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
              GitHub Releases (BNKHUB-Mobile)
            </a>
          </p>
        </section>

        <section className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-border bg-card/60 p-6 space-y-3">
            <h2 className="font-display text-xl font-bold text-foreground">
              {isAr ? "خطوات التثبيت" : "Installation Instructions"}
            </h2>
            <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
              <li>{isAr ? "اختر نسخة arm64-v8a (للهواتف الحديثة) أو Universal." : "Download arm64-v8a for modern phones or the Universal APK."}</li>
              <li>{isAr ? "افتح ملف الـ APK بعد اكتمال التحميل 100%." : "Open the APK file once download reaches 100%."}</li>
              <li>{isAr ? "اسمح بالتثبيت من مصادر غير معروفة عند الطلب." : "Allow installation from unknown sources if prompted."}</li>
            </ol>
          </div>
          <div className="rounded-2xl border border-border bg-card/60 p-6 space-y-3">
            <h2 className="font-display text-xl font-bold text-foreground flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-accent" />
              {isAr ? "الأذونات" : "Declared Permissions"}
            </h2>
            <ul className="space-y-1 text-xs text-muted-foreground">
              {MOBILE_APP_INFO.permissions.map((perm) => (
                <li key={perm} className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-accent shrink-0" />
                  <span>{perm}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <nav className="flex flex-wrap items-center justify-between gap-3 pt-2 text-sm">
          <Link to="/apps" className="text-accent hover:underline">
            ← {isAr ? "جميع التطبيقات" : "All BNKhub Apps"}
          </Link>
          <Link to="/apps/tv" className="inline-flex items-center gap-1.5 text-accent hover:underline">
            <Tv className="h-4 w-4" />
            {isAr ? "تطبيق التلفاز (BNKhub TV)" : "BNKhub Smart TV App →"}
          </Link>
        </nav>
      </div>
    </Layout>
  );
}
