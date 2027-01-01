import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Download, X } from "lucide-react";

const STORAGE_KEY = "bnkhub_app_promo_seen";

export function AppPromoModal() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (location.pathname === "/download") {
      setOpen(false);
      return;
    }

    if (sessionStorage.getItem(STORAGE_KEY) === "1") {
      setOpen(false);
      return;
    }

    const timer = window.setTimeout(() => setOpen(true), 600);
    return () => window.clearTimeout(timer);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeModal();
    };

    document.addEventListener("keydown", handleEscape);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [open]);

  const closeModal = () => {
    sessionStorage.setItem(STORAGE_KEY, "1");
    setOpen(false);
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-background/80 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-promo-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeModal();
      }}
    >
      <div className="relative w-full max-w-[620px] overflow-hidden rounded-3xl border border-border bg-card/95 shadow-2xl backdrop-blur-2xl">
        <button
          type="button"
          onClick={closeModal}
          aria-label="إغلاق"
          className="absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card/90 text-foreground shadow-lg transition-all duration-300 hover:scale-105 hover:border-accent/50 hover:text-accent active:scale-95"
        >
          <X className="h-5 w-5" />
        </button>

        <h2 id="app-promo-title" className="sr-only">تطبيق BNKHUB متاح الآن</h2>

        <img
          src="/promo-ad.jpg"
          alt="تطبيق BNKHUB متاح الآن"
          className="block h-auto max-h-[65vh] w-full object-contain"
        />

        <div className="flex justify-center border-t border-border px-6 py-5">
          <button
            type="button"
            onClick={() => {
              closeModal();
              navigate("/download");
            }}
            className="inline-flex min-w-[210px] items-center justify-center gap-2 rounded-xl bg-accent px-7 py-3.5 text-sm font-black text-accent-foreground shadow-[0_0_20px_rgba(var(--accent-rgb,255,255,255),0.22)] transition-all duration-300 hover:scale-105 active:scale-95"
          >
            <Download className="h-5 w-5" />
            تحميل التطبيق
          </button>
        </div>
      </div>
    </div>
  );
}
