/**
 * BNKhub — Header mobile (logo + bouton téléchargement APP).
 * Sur desktop/TV le header est masqué — le logo est dans la sidebar.
 */
import { Link, NavLink } from "react-router-dom";
import { Download } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

export const Header = () => {
  const { lang } = useLanguage();

  return (
    <header className="md:hidden fixed top-0 inset-x-0 z-[100] pt-safe bg-transparent transition-all duration-300">
      <div className="w-full px-4 flex items-center justify-between h-16">
        <Link to="/" className="flex items-center group shrink-0">
          <img
            src="/logo.png"
            alt="BNKhub"
            className="h-28 w-auto object-contain transition-transform duration-300 group-hover:scale-105 drop-shadow-[0_0_30px_rgba(var(--accent-rgb),0.5)] -ml-2"
          />
        </Link>

        <div className="flex items-center gap-2 shrink-0">
          <NavLink
            to="/download"
            className={({ isActive }) =>
              `nav-download-cta group inline-flex items-center gap-1.5 rounded-full bg-white text-[#0b0b10] px-3 py-1.5 text-xs font-extrabold whitespace-nowrap transition-all duration-300 border border-white/90 active:scale-95 ${
                isActive
                  ? "ring-2 ring-accent/80 shadow-[0_0_22px_rgba(255,255,255,0.55),0_0_14px_hsl(var(--accent)/0.45)]"
                  : "shadow-[0_0_18px_rgba(255,255,255,0.34),0_6px_18px_rgba(0,0,0,0.45)]"
              }`
            }
            aria-label={lang === "ar" ? "تحميل التطبيق" : "Télécharger l'application"}
          >
            <span className="relative flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
              <Download className="w-3 h-3 stroke-[2.6]" />
              <span className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 rounded-full bg-accent ring-[1.5px] ring-white animate-pulse" />
            </span>
            <span>APP</span>
          </NavLink>
        </div>
      </div>
    </header>
  );
};
