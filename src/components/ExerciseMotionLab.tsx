'use client';

import React, { useEffect, useMemo, useState } from 'react';

export type ExerciseMotionType =
  | 'cardio'
  | 'circuit'
  | 'dips'
  | 'pushup'
  | 'plank'
  | 'stretch'
  | 'row'
  | 'raise'
  | 'bridge'
  | 'walk'
  | 'calf';

interface Props {
  gender: 'male' | 'female';
  motionType: ExerciseMotionType;
  paused?: boolean;
  compact?: boolean;
  onExpand?: () => void;
}

const LABELS: Record<ExerciseMotionType, string> = {
  cardio: 'Kardiyo / Tempolu Adım',
  circuit: 'Devre / Squat',
  dips: 'Üst Gövde / Dips',
  pushup: 'Üst Gövde / Şınav',
  plank: 'Core / Plank',
  stretch: 'Esneklik / Hafif Esneme',
  row: 'Sırt / Direnç Bandı Kürek',
  raise: 'Omuz / Omuz Açış',
  bridge: 'Kalça / Glute Bridge',
  walk: 'Kardiyo / Orta Tempolu Yürüyüş',
  calf: 'Alt Gövde / Baldır',
};

/**
 * Yalnızca public/exercises/ içinde fiziksel olarak var olan animasyon dosyaları.
 * Mevcut olmayan female-*.gif yollarına 404 isteği gönderilmez.
 */
export const EXISTING_MOTION_FILES: Record<ExerciseMotionType, string[]> = {
  cardio: ['/exercises/male-cardio.gif', '/exercises/male-walk.gif'],
  circuit: ['/exercises/male-circuit.gif'],
  dips: ['/exercises/male-dips.gif'],
  pushup: ['/exercises/male-dips.gif'],
  plank: ['/exercises/male-plank.gif'],
  stretch: ['/exercises/male-stretch.gif'],
  row: ['/exercises/male-row.gif'],
  raise: ['/exercises/male-raise.gif'],
  bridge: ['/exercises/male-bridge.gif'],
  walk: ['/exercises/male-walk.gif', '/exercises/male-cardio.gif'],
  calf: ['/exercises/male-circuit.gif'],
};

export function ExerciseMotionLab({
  gender,
  motionType,
  paused = false,
  compact = false,
  onExpand,
}: Props) {
  const candidates = useMemo(() => {
    const list: string[] = [
      ...(EXISTING_MOTION_FILES[motionType] ?? []),
      gender === 'female' ? '/avatars/female.png' : '/avatars/male.png',
    ];
    return Array.from(new Set(list));
  }, [gender, motionType]);

  const [candidateIndex, setCandidateIndex] = useState(0);

  useEffect(() => {
    setCandidateIndex(0);
  }, [candidates]);

  const currentSrc = candidates[candidateIndex] ?? '/avatars/male.png';
  const isFallbackAvatar = currentSrc.startsWith('/avatars/');
  const isSharedDemoModel = gender === 'female' && !isFallbackAvatar;

  const handleError = () => {
    setCandidateIndex((prev) => (prev + 1 < candidates.length ? prev + 1 : prev));
  };

  return (
    <div
      onClick={onExpand}
      className={`relative w-full bg-[#191A22] overflow-hidden flex items-center justify-center border border-white/10 ${
        onExpand ? 'cursor-pointer group' : ''
      } ${compact ? 'min-h-52' : 'min-h-72'}`}
    >
      <img
        key={currentSrc}
        src={currentSrc}
        alt={
          isSharedDemoModel
            ? `${LABELS[motionType]} örnek hareket animasyonu (ortak 3D model)`
            : `${LABELS[motionType]} hareket animasyonu`
        }
        onError={handleError}
        className={`w-full h-full object-contain transition-transform duration-200 group-hover:scale-[1.02] ${
          isFallbackAvatar ? 'max-h-56 p-3' : ''
        }`}
      />

      {isSharedDemoModel && (
        <span className="absolute bottom-2 left-2 rounded-full bg-slate-950/80 border border-white/15 px-2.5 py-0.5 text-[10px] font-medium text-slate-200">
          Ortak 3D hareket gösterimi
        </span>
      )}

      {paused && (
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
          <span className="px-3 py-1 rounded-full bg-slate-950/90 text-white text-xs font-semibold border border-white/15">
            Duraklatıldı
          </span>
        </div>
      )}
    </div>
  );
}
