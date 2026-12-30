/**
 * BNKhub — Footer avec signature obligatoire de Brahim Ben Keddache.
 */
import { Link } from "react-router-dom";
import { Download, Smartphone, Tv } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

export const Footer = () => {
  const { lang, t } = useLanguage();
  const isAr = lang === "ar";

  return (
    <footer className="relative mt-24 border-t border-border bg-surface-secondary">
      <div className="container py-12">
        <div className="grid gap-10 md:grid-cols-3 items-start">
          <div>
            <Link to="/" className="flex items-center gap-3 mb-3 group">
              <div className="w-10 h-10 rounded-xl overflow-hidden shadow-accent group-hover:scale-110 transition-transform">
                <img src="/icon.png" alt="BNKhub" className="w-full h-full object-cover" />
              </div>
              <span className="font-display font-bold text-xl">
                BNK<span className="text-accent">hub</span>
              </span>
            </Link>
            <p className="font-decorative text-accent text-lg tracking-wider">
              {t("tagline")}
            </p>
          </div>

          <nav className="text-sm text-muted-foreground space-y-2">
            <h4 className="font-display text-foreground text-base mb-3 uppercase tracking-widest">{t("nav_navigation") || "Navigation"}</h4>
            <Link to="/" className="block hover:text-accent transition-colors">{t("nav_home")}</Link>
            <Link to="/movies" className="block hover:text-accent transition-colors">{t("nav_movies")}</Link>
            <Link to="/series" className="block hover:text-accent transition-colors">{t("nav_series")}</Link>
            <Link to="/my-list" className="block hover:text-accent transition-colors">{t("nav_my_list") || "Ma Liste"}</Link>
          </nav>

          <nav className="text-sm text-muted-foreground space-y-2">
            <h4 className="font-display text-foreground text-base mb-3 uppercase tracking-widest">Juridique</h4>
            <Link to="/privacy" className="block hover:text-accent transition-colors">Confidentialité</Link>
            <Link to="/terms" className="block hover:text-accent transition-colors">Conditions d'Utilisation</Link>
            <Link to="/faq" className="block hover:text-accent transition-colors">FAQ</Link>
          </nav>

          <div className="text-sm text-muted-foreground space-y-2">
            <h4 className="font-display text-foreground text-base mb-3 uppercase tracking-widest">BNKhub</h4>
            <p className="leading-relaxed">Le Cinéma du Monde, Sans Limites. Votre plateforme premium de streaming gratuite.</p>
          </div>
        </div>

        {/* Android TV App Download */}
        <div id="download-tv" className="mt-12 pt-8 border-t border-white/5">
          <div className="max-w-3xl mx-auto rounded-2xl bg-white/[0.03] border border-accent/25 p-6 md:p-8 text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent/15 text-accent text-xs font-semibold">
              <Tv className="w-4 h-4" />
              <span>{isAr ? "تطبيق BNKHUB الرسمي — هواتف وتابلت وتلفاز" : "Application officielle BNKHUB — mobile, tablette et TV"}</span>
            </div>
            <h4 className="font-display text-foreground text-xl md:text-2xl font-bold tracking-wide">
              {isAr ? "حمّل تطبيق BNKHUB على هاتفك أو تلفازك" : "Télécharger BNKHUB sur votre téléphone ou téléviseur"}
            </h4>
            <p className="text-sm text-muted-foreground max-w-xl mx-auto leading-relaxed">
              {isAr
                ? "استمتع بالأفلام والمسلسلات والأنمي على شاشة التلفاز مع دعم الريموت ومزامنة حسابك."
                : "Profitez des films, séries et animés sur votre téléviseur avec navigation télécommande et synchronisation de compte."}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Link
                to="/apps"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-accent text-white hover:opacity-90 transition-all duration-200 text-sm font-bold shadow-accent"
              >
                <Download className="w-4 h-4" />
                <span>{isAr ? "تطبيقات BNKhub الرسمية" : "BNKhub Apps (Android · TV · iOS)"}</span>
              </Link>
              <Link
                to="/apps/android"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 text-foreground hover:bg-white/10 transition text-xs font-semibold"
              >
                Android APK
              </Link>
              <Link
                to="/apps/tv"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 text-foreground hover:bg-white/10 transition text-xs font-semibold"
              >
                Smart TV App
              </Link>
              <Link
                to="/apps/ios"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 text-foreground hover:bg-white/10 transition text-xs font-semibold"
              >
                iOS Web App
              </Link>
            </div>
            <p className="text-xs text-muted-foreground/80 flex items-center justify-center gap-1.5 pt-1">
              <Smartphone className="w-3.5 h-3.5 text-accent/80" />
              <span>
                {isAr
                  ? "متوفر الآن للهواتف والتابلت (Universal APK) ولأجهزة Android TV و Fire TV و TV Box"
                  : "Disponible pour mobile et tablette (Universal APK) ainsi que Android TV, Fire TV et TV Box"}
              </span>
            </p>
          </div>
        </div>

        {/* Advertising & Partnerships */}
        <div className="mt-12 pt-8 border-t border-white/5">
          <div className="max-w-2xl mx-auto text-center space-y-4">
            <h4 className="font-display text-foreground text-lg md:text-xl tracking-wider">
              الإعلانات والشراكات
            </h4>
            <p className="text-sm text-muted-foreground leading-relaxed">
              هل تريد الوصول إلى جمهورنا والترويج لمنتجك أو خدمتك؟ نوفّر مساحات إعلانية مختارة لأصحاب العلامات التجارية والمشاريع الجادة.
            </p>
            <p className="text-sm text-muted-foreground">
              للاستفسار عن التفاصيل والأسعار، تواصل معنا عبر:
            </p>
            <a 
              href="mailto:bnkhub.ads@gmail.com" 
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-accent/10 border border-accent/20 text-accent hover:bg-accent/20 hover:border-accent/40 transition-all duration-300 text-sm font-bold tracking-wide"
            >
              📧 bnkhub.ads@gmail.com
            </a>
          </div>
        </div>

        {/* Signature designer — obligatoire */}
        <div className="mt-12 pt-8 border-t border-white/5 flex flex-col items-center gap-4">
          <p className="text-[11px] uppercase tracking-[0.4em] text-white/50 font-bold">
            {t("footer_credit")}
          </p>
          <div className="relative group flex flex-col items-center gap-3">
            <div className="relative p-5 md:p-7 rounded-2xl bg-white/5 border border-white/10 hover:border-accent/50 transition-all duration-500 hover:scale-105 active:scale-95 group">
              <div className="absolute -inset-4 bg-accent/20 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
              <span className="relative text-2xl md:text-4xl font-display font-black bg-gradient-to-r from-accent via-white to-accent bg-clip-text text-transparent animate-gradient-x tracking-tight">
                Brahim Ben Keddache
              </span>
            </div>
            <p className="text-[10px] md:text-xs text-muted-foreground font-medium flex items-center gap-2">
              <span className="w-8 h-[1px] bg-border" />
              © 2025 BNKhub · {t("footer_rights")}
              <span className="w-8 h-[1px] bg-border" />
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};
