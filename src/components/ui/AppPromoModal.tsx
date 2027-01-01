import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Download, X } from "lucide-react";

export function AppPromoModal() {
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(() => location.pathname !== "/download");
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const cardRef = useRef<HTMLDivElement>(null);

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

  const handleMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: py * -9, ry: px * 11 });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0 });

  if (!open || location.pathname === "/download") return null;

  const tilted = tilt.rx !== 0 || tilt.ry !== 0;

  return (
    <div
      className="promo-modal-overlay fixed inset-0 z-[100] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="إعلان تطبيق BNKHUB"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) setOpen(false);
      }}
    >
      <div className="promo-card-enter relative w-full max-w-[420px]">
      <div
        ref={cardRef}
        onMouseMove={handleMove}
        onMouseLeave={resetTilt}
        className="promo-card-3d group relative w-full"
        style={{
          transform: `perspective(950px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateZ(${tilted ? 22 : 0}px) scale(${tilted ? 1.03 : 1})`,
          transformStyle: "preserve-3d",
        }}
      >
        {/* هالة زجاجية خلف البطاقة — تزداد عند التحويم */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-4 rounded-[2rem] transition-opacity duration-500 ${tilted ? "opacity-90" : "opacity-55"}`}
          style={{
            background:
              "radial-gradient(60% 50% at 20% 15%, rgba(255,0,190,.38), transparent 70%), radial-gradient(60% 55% at 85% 85%, rgba(150,60,255,.34), transparent 70%)",
            filter: "blur(22px)",
          }}
        />

        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="إغلاق"
          className="absolute -top-3 -right-3 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white shadow-lg backdrop-blur-md transition-all duration-300 hover:scale-110 hover:bg-black/80 hover:border-white/40 active:scale-95"
          style={{ transform: "translateZ(46px)" }}
        >
          <X className="h-5 w-5" />
        </button>

        <div className="promo-glass-frame relative overflow-hidden rounded-3xl">
          <img
            src="/app-promo-card.png"
            alt="تطبيق BNKHUB"
            className="block h-auto w-full select-none transition-transform duration-700 group-hover:scale-[1.025]"
            draggable={false}
          />

          {/* تدرّج سفلي خفيف + انعكاس زجاجي متحرك عند التحويم */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-white/[0.06]" />
          <div className="promo-sheen pointer-events-none absolute inset-y-0 -left-[70%] w-[55%] bg-gradient-to-r from-transparent via-white/[0.16] to-transparent transition-transform duration-1000 ease-out group-hover:translate-x-[300%] skew-x-[-18deg]" />

          <div className="absolute inset-x-0 bottom-0 flex justify-center px-6 pb-6 sm:pb-7">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate("/download");
              }}
              className="promo-download-btn inline-flex min-w-[200px] items-center justify-center gap-2 rounded-xl bg-white px-8 py-3.5 text-sm font-black text-black shadow-[0_10px_28px_rgba(0,0,0,0.45)] transition-all duration-300 hover:scale-105 hover:bg-gray-100 active:scale-95"
              style={{ transform: "translateZ(34px)" }}
            >
              <Download className="h-5 w-5" />
              Télécharger l’application
            </button>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}
