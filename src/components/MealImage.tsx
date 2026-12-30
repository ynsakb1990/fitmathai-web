'use client';

import React, { useState } from 'react';

interface MealImageProps {
  mealId: string;
  title: string;
  calories: number;
  imageSrc?: string;
  profileSignature?: string;
}

const PALETTE: Record<string, [string, string]> = {
  b: ['#0f766e', '#115e59'],
  l: ['#0369a1', '#075985'],
  d: ['#4338ca', '#312e81'],
  s: ['#b45309', '#78350f'],
};

export function MealImage({
  mealId,
  title,
  calories,
  imageSrc,
  profileSignature = '',
}: MealImageProps) {
  const [fallbackStep, setFallbackStep] = useState<0 | 1 | 2>(0);
  const prefix = mealId.charAt(0).toLowerCase();
  const [fromColor, toColor] = PALETTE[prefix] ?? ['#1e293b', '#0f172a'];

  const resolvedSrc =
    fallbackStep === 0 && imageSrc
      ? profileSignature && !imageSrc.startsWith('data:')
        ? `${imageSrc}?v=${encodeURIComponent(profileSignature)}`
        : imageSrc
      : fallbackStep === 1
        ? '/images/recipes/fallback.jpg'
        : undefined;

  if (resolvedSrc && fallbackStep < 2) {
    return (
      <div className="relative h-44 w-full overflow-hidden bg-slate-900">
        <img
          key={`${profileSignature}-${mealId}-${fallbackStep}`}
          src={resolvedSrc}
          alt={title}
          loading="lazy"
          onError={() =>
            setFallbackStep((prev) => (prev === 0 ? 1 : 2))
          }
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className="relative flex h-44 w-full items-end overflow-hidden p-4"
      style={{
        background: `linear-gradient(135deg, ${fromColor} 0%, ${toColor} 100%)`,
      }}
    >
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 opacity-20"
        viewBox="0 0 160 160"
        fill="none"
      >
        <circle cx="80" cy="80" r="72" stroke="white" strokeWidth="6" strokeDasharray="10 10" />
        <circle cx="80" cy="80" r="42" fill="white" fillOpacity="0.25" />
      </svg>

      <div className="relative z-10 flex w-full items-end justify-between gap-3">
        <div>
          <span className="inline-block rounded bg-black/30 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-white/90">
            {mealId}
          </span>
          <p className="mt-1 text-base font-bold leading-snug text-white drop-shadow">
            {title}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold text-white">
          {calories} kcal
        </span>
      </div>
    </div>
  );
}
