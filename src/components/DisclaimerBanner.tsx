import { ShieldAlert } from "lucide-react";

export function DisclaimerBanner() {
  return (
    <div
      role="alert"
      className="w-full bg-[#131D31] border-b border-amber-400/30 text-slate-200"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2 flex items-center justify-center gap-2 text-center text-[11px] sm:text-xs font-medium leading-snug">
        <ShieldAlert className="h-3.5 w-3.5 text-amber-400 shrink-0" />
        <span>
          <strong className="text-amber-300">Bilimsel Prototip Uyarısı:</strong>{" "}
          TÜBİTAK 2204-A eğitsel matematik modelleme projesidir; tıbbi tanı veya
          tedavi yerine geçmez. Sağlık kararları için uzman hekim veya diyetisyene
          başvurunuz.
        </span>
      </div>
    </div>
  );
}
