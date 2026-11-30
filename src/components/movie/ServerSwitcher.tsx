import { CheckCircle2, Server } from "lucide-react";

interface ServerSwitcherProps {
  sourceIndex: number;
  onSelect: (index: number) => void;
  lang: string;
}

/**
 * Compact single-row server switcher — always fits in one line.
 * Order: S1 VidRift (default), S2 CinemaOS, S3 Vidly Pro.
 */
export const ServerSwitcher = ({ sourceIndex, onSelect, lang }: ServerSwitcherProps) => {
  const servers = [
    { id: "S1", name: "VidRift" },
    { id: "S2", name: "CinemaOS" },
    { id: "S3", name: "Vidly" },
  ];

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {/* BNKhub label */}
      <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-white/60 shrink-0 select-none">
        <img src="/icon.png" alt="BNKhub" className="w-4 h-4 rounded-[4px]" />
        <span className="hidden sm:inline">BNKhub</span>
      </div>

      <div className="w-px h-5 bg-white/10 shrink-0 hidden sm:block" />

      {/* Server pills — always one row */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {servers.map((srv, i) => {
          const active = sourceIndex === i;
          return (
            <button
              key={srv.id}
              type="button"
              onClick={() => onSelect(i)}
              className={`group inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl border text-[11px] sm:text-xs font-bold transition-all duration-200 whitespace-nowrap ${
                active
                  ? "bg-accent/20 border-accent text-white shadow-[0_0_18px_hsl(var(--accent)/0.3)]"
                  : "bg-black/30 border-white/10 text-white/60 hover:border-accent/40 hover:text-white/90 active:scale-95"
              }`}
            >
              {active ? (
                <CheckCircle2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-accent shrink-0" />
              ) : (
                <Server className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-white/35 group-hover:text-accent/70 shrink-0 transition-colors" />
              )}
              <span>{srv.name}</span>
            </button>
          );
        })}
      </div>

      {/* Hint */}
      <span className="text-[9px] sm:text-[10px] text-white/40 ms-auto shrink-0 hidden sm:inline">
        {lang === "ar" ? "إذا لم يعمل سيرفر، جرب آخر" : "Essayez un autre si ça ne marche pas"}
      </span>
    </div>
  );
};
