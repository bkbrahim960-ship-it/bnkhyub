import { ArrowLeftRight, CheckCircle2, Server } from "lucide-react";

interface ServerSwitcherProps {
  sourceIndex: number;
  onSelect: (index: number) => void;
  lang: string;
}

/**
 * Mobile-friendly server selector with clear switching indicators.
 * Order: S1 VidRift (default), S2 CinemaOS (sandboxed), S3 Vidly Pro.
 */
export const ServerSwitcher = ({ sourceIndex, onSelect, lang }: ServerSwitcherProps) => {
  const servers = [
    { id: "S1", name: "VidRift", badge: "4K · AR" },
    { id: "S2", name: "CinemaOS", badge: lang === "ar" ? "سريع" : "Rapide" },
    { id: "S3", name: "Vidly Pro", badge: "Multi · 4K" },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/90">
          <span className="p-1.5 rounded-lg bg-accent/20 text-accent shrink-0">
            <ArrowLeftRight className="w-3.5 h-3.5" />
          </span>
          <span>{lang === "ar" ? "تغيير سيرفر التشغيل" : "Changer de serveur de lecture"}</span>
        </div>
        <span className="text-[10px] sm:text-[11px] text-white/60 bg-white/5 border border-white/10 px-2.5 py-0.5 rounded-full">
          {lang === "ar" ? "إذا لم يعمل سيرفر، اختر آخر" : "Si un serveur ne fonctionne pas, essayez un autre"}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-2.5">
        {servers.map((srv, i) => {
          const active = sourceIndex === i;
          return (
            <button
              key={srv.id}
              type="button"
              onClick={() => onSelect(i)}
              className={`group relative flex items-center justify-between px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl border text-start transition-all duration-300 ${
                active
                  ? "bg-accent/20 border-accent text-white shadow-[0_0_25px_hsl(var(--accent)/0.35)] sm:scale-[1.01]"
                  : "bg-black/35 border-white/10 text-white/75 hover:border-accent/40 hover:bg-white/[0.06] hover:text-white active:scale-[0.99]"
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {active ? (
                  <CheckCircle2 className="w-4 h-4 text-accent shrink-0 animate-pulse" />
                ) : (
                  <Server className="w-4 h-4 text-white/40 group-hover:text-accent/80 shrink-0 transition-colors" />
                )}
                <div className="min-w-0">
                  <div className="text-xs font-extrabold tracking-wide truncate">
                    {srv.id} · {srv.name}
                  </div>
                  <div className="text-[10px] text-white/55 truncate">
                    {active
                      ? (lang === "ar" ? "نشط الآن" : "Serveur actif")
                      : (lang === "ar" ? "اضغط للتبديل" : "Cliquer pour changer")}
                  </div>
                </div>
              </div>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ms-2 ${
                  active
                    ? "bg-accent/30 border-accent/50 text-white"
                    : "bg-white/5 border-white/10 text-white/55 group-hover:text-white/85"
                }`}
              >
                {srv.badge}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
