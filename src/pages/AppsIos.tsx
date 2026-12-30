import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { SEO } from "@/components/SEO";
import { useLanguage } from "@/context/LanguageContext";
import { SITE_ORIGIN, trackAppEvent } from "@/lib/appReleases";
import { Apple, CheckCircle2, Smartphone, Tv } from "lucide-react";

export default function AppsIos() {
  const { lang } = useLanguage();
  const isAr = lang === "ar";

  useEffect(() => {
    trackAppEvent("ios_pwa_guide_view", { page: "/apps/ios" });
  }, []);

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "BNKhub", item: `${SITE_ORIGIN}/` },
      { "@type": "ListItem", position: 2, name: "Apps", item: `${SITE_ORIGIN}/apps` },
      { "@type": "ListItem", position: 3, name: "BNKhub iOS", item: `${SITE_ORIGIN}/apps/ios` },
    ],
  };

  return (
    <Layout>
      <SEO
        rawTitle="BNKhub iOS – Safari Web App Guide for iPhone & iPad | BNKhub"
        description="Use BNKhub on iPhone and iPad via the official Safari Web App (PWA) Add to Home Screen guide."
        path="/apps/ios"
        locale={isAr ? "ar_DZ" : "fr_FR"}
        keywords="BNKhub iOS, BNKhub iPhone, BNKhub PWA, BNKhub Safari"
        schema={breadcrumbSchema}
      />

      <div className="container py-10 md:py-16 max-w-3xl space-y-8" dir={isAr ? "rtl" : "ltr"}>
        <header className="rounded-3xl border border-border bg-card/60 backdrop-blur-2xl p-6 md:p-10 text-center space-y-4">
          <span className="inline-flex items-center gap-2 rounded-full bg-accent/15 px-3.5 py-1.5 text-xs font-semibold text-accent">
            <Apple className="h-4 w-4" />
            iPhone & iPad · Safari PWA
          </span>
          <h1 className="font-display text-3xl md:text-4xl font-black text-foreground">
            {isAr ? "BNKhub على iPhone و iPad" : "BNKhub for iOS (Safari Web App)"}
          </h1>
          <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
            {isAr
              ? "لا يوجد تطبيق متجر App Store حالياً؛ يعمل BNKhub على iOS كتطبيق ويب تقدمي (PWA) عبر متصفح Safari."
              : "BNKhub does not currently have a native App Store release. On iPhone and iPad, install BNKhub as a full-screen Safari Web App (PWA)."}
          </p>
        </header>

        <section className="rounded-2xl border border-border bg-card/60 p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-foreground">
            {isAr ? "خطوات التثبيت على iOS" : "How to Install on iPhone / iPad"}
          </h2>
          <ol className="space-y-3 text-sm text-muted-foreground">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-accent mt-0.5 shrink-0" />
              <span>{isAr ? "افتح موقع www.bnkhub.ro.to في متصفح Safari." : "Open https://www.bnkhub.ro.to/ in Safari."}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-accent mt-0.5 shrink-0" />
              <span>{isAr ? "اضغط على زر المشاركة (Share) في الأسفل." : "Tap the Share button in the Safari toolbar."}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-accent mt-0.5 shrink-0" />
              <span>{isAr ? "اختر «إضافة إلى الشاشة الرئيسية» ثم اضغط «إضافة»." : "Select \"Add to Home Screen\" and tap \"Add\"."}</span>
            </li>
          </ol>
        </section>

        <nav className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <Link to="/apps" className="text-accent hover:underline">
            ← {isAr ? "جميع التطبيقات" : "All BNKhub Apps"}
          </Link>
          <div className="flex items-center gap-4">
            <Link to="/apps/android" className="inline-flex items-center gap-1.5 text-accent hover:underline">
              <Smartphone className="h-4 w-4" />
              Android
            </Link>
            <Link to="/apps/tv" className="inline-flex items-center gap-1.5 text-accent hover:underline">
              <Tv className="h-4 w-4" />
              Smart TV
            </Link>
          </div>
        </nav>
      </div>
    </Layout>
  );
}
