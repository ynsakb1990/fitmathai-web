"use client";

import React, { useEffect, useState } from "react";
import type { RecipeItem } from "@/data/recipes200";
import {
  AVAILABLE_CATALOG_SHEETS,
  RECIPE_IMAGE_FALLBACK,
} from "@/data/recipeImageManifest";
import { getRecipeDisplayImage } from "@/lib/recipeImage";

interface Props {
  recipe: RecipeItem;
  compact?: boolean;
  customImages?: Record<string, string>;
}

export function RecipeCard({ recipe, compact = false, customImages }: Props) {
  const sheet = recipe.catalogSheet;
  const [sheetFailed, setSheetFailed] = useState(false);

  const hasCatalogSheetFile = Boolean(
    sheet &&
      !sheetFailed &&
      !customImages?.[recipe.id] &&
      AVAILABLE_CATALOG_SHEETS.includes(sheet.src)
  );

  const resolvedInitial = getRecipeDisplayImage({
    id: recipe.id,
    mealType: recipe.mealType,
    image: recipe.image,
    customImages,
  });
  const fallbackCandidates = Array.from(
    new Set([
      ...(recipe.fallbackChain ?? []),
      recipe.fallbackImage,
      RECIPE_IMAGE_FALLBACK,
      "/images/recipes/fallback.jpg",
    ])
  ).filter(Boolean);

  const [imgSrc, setImgSrc] = useState(resolvedInitial || fallbackCandidates[0]);

  useEffect(() => {
    setSheetFailed(false);
    setImgSrc(
      getRecipeDisplayImage({
        id: recipe.id,
        mealType: recipe.mealType,
        image: recipe.image,
        customImages,
      }) || fallbackCandidates[0]
    );
  }, [
    recipe.id,
    recipe.mealType,
    recipe.image,
    recipe.fallbackImage,
    customImages,
  ]);

  const handleImgError = () => {
    const idx = fallbackCandidates.indexOf(imgSrc);
    if (idx === -1) {
      setImgSrc(fallbackCandidates[0]);
    } else if (idx < fallbackCandidates.length - 1) {
      setImgSrc(fallbackCandidates[idx + 1]);
    }
  };

  return (
    <article className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm hover:border-emerald-300 transition">
      <div
        className={`relative shrink-0 overflow-hidden rounded-xl bg-slate-100 border border-slate-200 ${
          compact ? "h-16 w-16" : "h-24 w-24 sm:h-28 sm:w-28"
        }`}
      >
        {hasCatalogSheetFile && sheet ? (
          <img
            src={sheet.src}
            alt={recipe.title}
            loading="lazy"
            onError={() => {
              setSheetFailed(true);
              setImgSrc(RECIPE_IMAGE_FALLBACK || "/images/recipes/fallback.jpg");
            }}
            className="absolute max-w-none object-cover"
            style={{
              width: `${sheet.cols * 100}%`,
              height: `${sheet.rows * 100}%`,
              left: `${-sheet.col * 100}%`,
              top: `${-sheet.row * 100}%`,
            }}
          />
        ) : (
          <img
            src={imgSrc}
            alt={recipe.title}
            loading="lazy"
            onError={handleImgError}
            className="h-full w-full object-cover"
          />
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[11px] font-medium text-emerald-700">
              {recipe.mealType} · {recipe.code}
            </span>
            <h4 className="text-sm font-semibold text-slate-900 leading-snug truncate">
              {recipe.title}
            </h4>
          </div>
          <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
            {recipe.caloriesKcal} kcal
          </span>
        </div>

        <p className="text-xs text-slate-600 line-clamp-2">
          <span className="font-medium text-slate-700">Malzemeler:</span>{" "}
          {recipe.ingredientsSummary}
        </p>

        {!compact && (
          <div className="flex flex-wrap gap-1.5 pt-0.5 text-[11px] text-slate-600">
            <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-emerald-800">
              P: {recipe.proteinG}g
            </span>
            <span className="rounded-md bg-sky-50 px-1.5 py-0.5 text-sky-800">
              K: {recipe.carbsG}g
            </span>
            <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-amber-800">
              Y: {recipe.fatG}g
            </span>
          </div>
        )}
      </div>
    </article>
  );
}
