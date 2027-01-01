import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Download, X } from "lucide-react";

const STORAGE_KEY = "bnkhub_app_promo_seen";

export function AppPromoModal() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    // لا تظهر النافذة على صفحة التحميل نفسها.
    if (location.pathname === "/download") {
      setOpen(false);
      return;
    }

    // مرة واحدة فقط في كل جلسة متصفح.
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
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-promo-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeModal();
      }}
    >
      <div className="relative w-full max-w-[620px] overflow-hidden rounded-2xl border border-white/10 bg-[#0d0d12] shadow-[0_24px_80px_rgba(0,0,0,.75)]">
        <button
          type="button"
          onClick={closeModal}
          aria-label="إغلاق"
          className="absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/70 text-white transition hover:scale-105 hover:bg-black"
        >
          <X className="h-5 w-5" />
        </button>

        <img
          src="/promo-ad.jpg"
          alt="تطبيق BNKHUB متاح الآن"
          className="block h-auto max-h-[70vh] w-full object-contain"
        />

        <div className="flex justify-center border-t border-white/8 bg-[#0d0d12] p-4">
          <button
            type="button"
            onClick={() => {
              closeModal();
              navigate("/download");
            }}
            className="flex min-w-[210px] items-center justify-center gap-2 rounded-xl bg-white px-7 py-3.5 text-sm font-black text-black shadow-[0_0_22px_rgba(255,255,255,.24)] transition hover:scale-[1.03] active:scale-[0.98]"
          >
            <Download className="h-5 w-5" />
            تحميل التطبيق
          </button>
        </div>
      </div>
    </div>
  );
}
