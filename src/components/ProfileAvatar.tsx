import { Gender } from "@/types";

interface ProfileAvatarProps {
  gender: Gender;
  size?: number;
}

/**
 * Cinsiyete göre otomatik değişen, tamamen yerel ve telifsiz SVG profil avatarı.
 */
export function ProfileAvatar({ gender, size = 56 }: ProfileAvatarProps) {
  const isFemale = gender === "kadin";

  return (
    <div
      className={`shrink-0 rounded-2xl p-1 border shadow-sm transition-colors duration-200 ${
        isFemale
          ? "bg-rose-50 border-rose-200"
          : "bg-sky-50 border-sky-200"
      }`}
      title={isFemale ? "Kadın Profil" : "Erkek Profil"}
      aria-label={isFemale ? "Kadın profil avatarı" : "Erkek profil avatarı"}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-hidden="true"
      >
        {/* Arka plan dairesi */}
        <circle
          cx="32"
          cy="32"
          r="30"
          fill={isFemale ? "#FFE4E6" : "#E0F2FE"}
        />

        {isFemale ? (
          <>
            {/* Arka saç */}
            <path
              d="M17 29C17 18.5 23.7 11 32 11C40.3 11 47 18.5 47 29V42C47 45 44.5 46 42 46H22C19.5 46 17 45 17 42V29Z"
              fill="#5C3A21"
            />
            {/* Omuzlar / kıyafet */}
            <path
              d="M13 56C15.5 46.5 22.8 42 32 42C41.2 42 48.5 46.5 51 56"
              fill="#059669"
            />
            <path d="M27 42L32 48L37 42" fill="#FDE6D2" />
            {/* Boyun */}
            <rect x="28" y="36" width="8" height="8" rx="3" fill="#F7C9A9" />
            {/* Yüz */}
            <ellipse cx="32" cy="27" rx="10.5" ry="11.5" fill="#FDE6D2" />
            {/* Ön saç perçemi */}
            <path
              d="M21 25C22.5 18 27 14 33 14C38.5 14 42.5 18 43 24.5C40 21.5 36.5 20 32.5 20C27.5 20 23.8 21.8 21 25Z"
              fill="#5C3A21"
            />
            {/* Gözler */}
            <circle cx="28" cy="27.5" r="1.4" fill="#1E293B" />
            <circle cx="36" cy="27.5" r="1.4" fill="#1E293B" />
            {/* Yanaklar */}
            <circle cx="24.8" cy="31" r="2" fill="#FDA4AF" opacity="0.55" />
            <circle cx="39.2" cy="31" r="2" fill="#FDA4AF" opacity="0.55" />
            {/* Gülümseme */}
            <path
              d="M28.5 32.2C29.5 33.8 34.5 33.8 35.5 32.2"
              stroke="#9F1239"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </>
        ) : (
          <>
            {/* Omuzlar / kıyafet */}
            <path
              d="M11 56C14 45.5 22 41 32 41C42 41 50 45.5 53 56"
              fill="#0F766E"
            />
            <path d="M26 41L32 47.5L38 41" fill="#F8D8BE" />
            {/* Boyun */}
            <rect x="27.5" y="35.5" width="9" height="8" rx="3" fill="#EDBE9B" />
            {/* Kulaklar */}
            <circle cx="21" cy="28" r="2.6" fill="#F2C6A5" />
            <circle cx="43" cy="28" r="2.6" fill="#F2C6A5" />
            {/* Yüz */}
            <ellipse cx="32" cy="27.5" rx="10.5" ry="11.2" fill="#F8D8BE" />
            {/* Kısa saç */}
            <path
              d="M21 25C20.5 16.5 25.5 12 32.5 12C39.2 12 43.8 16.8 43 25C41.5 21.8 38.8 19.5 34.5 19.2C29.5 18.8 25.5 20.5 21 25Z"
              fill="#334155"
            />
            {/* Kaşlar */}
            <path
              d="M25.5 24.8H30M34 24.8H38.5"
              stroke="#334155"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            {/* Gözler */}
            <circle cx="27.8" cy="27.8" r="1.4" fill="#0F172A" />
            <circle cx="36.2" cy="27.8" r="1.4" fill="#0F172A" />
            {/* Gülümseme */}
            <path
              d="M28.3 32.8C29.8 34.4 34.2 34.4 35.7 32.8"
              stroke="#475569"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </>
        )}
      </svg>
    </div>
  );
}
