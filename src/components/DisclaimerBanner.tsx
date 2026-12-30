import { AlertTriangle } from "lucide-react";

export function DisclaimerBanner() {
  return (
    <div
      role="alert"
      className="sticky top-0 z-50 w-full bg-amber-50 border-b border-amber-300 text-amber-950 shadow-sm"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2 sm:py-2.5 flex items-center justify-center gap-2 text-center text-xs sm:text-sm font-medium leading-snug">
        <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
        <span>
          <strong>Uyarı:</strong> Eğitsel prototiptir, tıbbi tavsiye değildir.
          Bu uygulama TÜBİTAK 2204-A projesi kapsamında matematiksel modelleme
          amacıyla hazırlanmıştır; gerçek tanı ve tedavi için doktor veya
          diyetisyene danışınız.
        </span>
      </div>
    </div>
  );
}
