import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Download, X } from "lucide-react";

export function AppPromoModal() {
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(() => location.pathname !== "/download");

  useEffect(() => {
    if (location.pathname === "/download") setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("keydown", handleEscape);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [open]);

  if (!open || location.pathname === "/download") return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-background/80 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="إعلان تطبيق BNKHUB"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) setOpen(false);
      }}
    >
      <div className="relative w-full max-w-[420px]">
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="إغلاق"
          className="absolute -top-3 -right-3 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-lg transition-all duration-300 hover:scale-105 hover:border-accent/50 hover:text-accent active:scale-95"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="relative overflow-hidden rounded-3xl border border-border bg-card shadow-2xl">
          <img
            src="/app-promo-card.png"
            alt="تطبيق BNKHUB"
            className="block h-auto w-full select-none"
            draggable={false}
          />

          <div className="absolute inset-x-0 bottom-0 flex justify-center px-6 pb-6 sm:pb-7">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate("/download");
              }}
              className="inline-flex min-w-[190px] items-center justify-center gap-2 rounded-xl bg-accent px-7 py-3.5 text-sm font-black text-accent-foreground shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition-all duration-300 hover:scale-105 hover:bg-accent/90 active:scale-95"
            >
              <Download className="h-5 w-5" />
              تحميل التطبيق
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
