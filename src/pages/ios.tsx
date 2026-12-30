/* eslint-disable */
import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Layout } from "@/components/layout/Layout";
import { SEO } from "@/components/SEO";
import { useLanguage } from "@/context/LanguageContext";
import { X, Check, Share, Download as DownloadIcon, Apple, HardDrive } from "lucide-react";

const APP_VERSION = "1.1.21";

export default function IOSBookmark() {
  const { lang, t } = useLanguage();
  const isAr = lang === "ar";
  const [copied, setCopied] = useState(false);

  const steps = [
    {
      title: isAr
        ? "افتح قائمة المشاركة (Share)"
        : "Open the Share menu",
      body: isAr
        ? "اضغط على أيقونة المشاركة في شريط الأدوات السفلي"
        : "Tap the Share button in the bottom toolbar",
    },
    {
      title: isAr
        ? "اختر «إضافة إلى الشاشة الرئيسية»"
        : "Choose \"Add to Home Screen\"",
      body: isAr
        ? "من قائمة الخيارات المعروضة"
        : "From the displayed options",
    },
    {
      title: isAr
        ? "اضغط \"إضافة\" في الأعلى"
        : "Tap \"Add\" at the top",
      body: isAr
        ? " لحفظ الأيقونة على سطح المكتب"
        : " to save the icon to the home screen",
    },
  ];

  return (
    <Layout>
      <SEO
        rawTitle="BNKhub iOS – Install Web App on iPhone | BNKhub"
        description="Install BNKhub on iPhone and iPad using Safari Add to Home Screen (PWA)."
        path="/ios"
        locale={isAr ? "ar_DZ" : "fr_FR"}
      />
      <div className="container py-8 md:py-14" dir={isAr ? "rtl" : "ltr"}>
        <div className="mx-auto max-w-3xl space-y-8">
          {/* Header */}
          <section className="relative overflow-hidden rounded-3xl border border-border bg-card/60 backdrop-blur-2xl px-6 py-10 md:px-12 md:py-14 text-center">
            <div className="pointer-events-none absolute -top-28 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-accent/20 blur-[110px]" />

            <div className="relative space-y-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-foreground/80">
                <Apple className="h-3.5 w-3.5 text-accent" />
                {isAr ? "iPhone (iOS)" : "iPhone (iOS)"}
              </span>

              <h1 className="font-display text-3xl font-black leading-[1.15] tracking-tight text-foreground md:text-5xl">
                {isAr ? "BNKHUB على iPhone" : "BNKHUB on iPhone"}
              </h1>

              <p className="mx-auto max-w-xl text-sm leading-relaxed text-muted-foreground md:text-base">
                {isAr
                  ? "اتبع الخطوات أدناه لتثبيت التطبيق على جهاز iPhone الخاص بك."
                  : "Follow the steps below to install the app on your iPhone."}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <a
                  href="/download"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-black shadow-lg transition-colors hover:bg-gray-200"
                >
                  <DownloadIcon className="h-4 w-4" />
                  {isAr ? "العودة إلى التحميل" : "Back to Download"}
                </a>
              </div>
            </div>
          </section>

          {/* Steps */}
          <section className="space-y-6">
            <h2 className="font-display text-2xl font-bold text-foreground text-center">
              {isAr ? "خطوات إضافة BNKHUB إلى الشاشة الرئيسية" : "Steps to add BNKHUB to Home Screen"}
            </h2>

            <ol className="space-y-6 md:space-y-4">
              {steps.map((step, index) => (
                <li key={index} className="p-4 rounded-xl bg-surface-card border border-border backdrop-blur-xl">
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0">
                      <div className="rounded-xl bg-accent/15 flex items-center justify-center min-w-8 min-h-8">
                        {index + 1}
                        <Apple className="h-3 w-3 text-accent-foreground shrink-0" />
                      </div>
                    </div>
                    <div className="flex-1">
                      <h3 className="font-display font-semibold text-lg text-foreground mb-1">
                        {step.title}
                      </h3>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        {step.body}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ol>

            {/* Manual instructions */}
            <div className="p-4 rounded-xl bg-surface-card border border-border backdrop-blur-xl">
              <h3 className="font-display font-semibold text-lg text-foreground mb-2">
                {isAr ? "ملاحظات هامة" : "Important Notes"}
              </h3>
              <ul className="text-[11px] text-muted-foreground space-y-1">
                <li>
                  {isAr
                    ? "التطبيق متوفر كنسخة ويب (PWA) وليس كتطبيق متجر فعلي."
                    : "The app is available as a web (PWA) version, not a native App Store app."}
                </li>
                <li>
                  {isAr
                    ? "يجب أن يكون سفاري مفتوحاً، وقد تطلب iOS تأكيد التثبيت مجدداً في كل جلسة."
                    : "Safari must be open, and iOS may require re-confirming installation each session."}
                </li>
                <li>
                  {isAr
                    ? "يمكنك أيضاً إضافة الرابط يدوياً من إعدادات iOS: 설정 → الرئيسية → إضافة صفحة ويب."
                    : "You can also manually add the link from iOS Settings: Settings → Home → Add Web Page."}
                </li>
              </ul>
            </div>

            {/* QR Code for easy access */}
            <div className="p-4 rounded-xl bg-surface-card border border-border backdrop-blur-xl text-center">
              <h3 className="font-display font-semibold text-lg text-foreground mb-3">
                {isAr ? "رمز QR سريع" : "Quick QR Code"}
              </h3>
              <div className="relative">
                <QRCodeSVG value="/download" size={124} level="M" className="mx-auto" />
                <p className="text-[11px] text-muted-foreground mt-2">
                  {isAr ? "اسحبه لضغط الرابط" : "Scan to open download page"}
                </p>
              </div>
            </div>
          </section>

          {/* Back to Download */}
          <section className="mt-8 pt-8 border-t border-border bg-card/60 backdrop-blur-xl text-center">
            <a
              href="/download"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-black shadow-lg transition-colors hover:bg-gray-200"
            >
              <DownloadIcon className="h-4 w-4" />
              {isAr ? "العودة إلى صفحة التحميل" : "Back to Download Page"}
            </a>
          </section>
        </div>
      </div>
    </Layout>
  );
}

/* eslint-enable */
