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
    <article className="group flex flex-col sm:flex-row gap-3.5 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm hover:border-emerald-300 hover:shadow-card-hover transition">
      <div
        className={`relative shrink-0 overflow-hidden rounded-xl bg-slate-100 border border-slate-200/80 ${
          compact ? "h-16 w-16" : "h-40 w-full sm:h-28 sm:w-32"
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
            className="absolute max-w-none object-cover transition-transform duration-300 group-hover:scale-105"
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
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        )}
        {!compact && (
          <span className="absolute bottom-2 left-2 rounded-lg bg-[#0B1324]/85 backdrop-blur-sm px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-300 shadow-sm">
            {recipe.caloriesKcal} kcal
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1 flex flex-col justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-800">
              {recipe.mealType} · {recipe.code}
            </span>
            {compact && (
              <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                {recipe.caloriesKcal} kcal
              </span>
            )}
          </div>
          <h4 className="text-sm sm:text-[15px] font-bold text-slate-900 leading-snug">
            {recipe.title}
          </h4>
          <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
            <span className="font-semibold text-slate-700">Malzemeler:</span>{" "}
            {recipe.ingredientsSummary}
          </p>
        </div>

        {!compact && (
          <div className="grid grid-cols-3 gap-1.5 pt-1 text-[11px] font-mono">
            <div className="rounded-lg bg-emerald-50/90 border border-emerald-200/70 px-2 py-1 text-center">
              <span className="text-emerald-700 font-sans text-[10px] block leading-none">
                Protein
              </span>
              <strong className="text-emerald-900 font-bold">{recipe.proteinG}g</strong>
            </div>
            <div className="rounded-lg bg-sky-50/90 border border-sky-200/70 px-2 py-1 text-center">
              <span className="text-sky-700 font-sans text-[10px] block leading-none">
                Karb
              </span>
              <strong className="text-sky-900 font-bold">{recipe.carbsG}g</strong>
            </div>
            <div className="rounded-lg bg-amber-50/90 border border-amber-200/70 px-2 py-1 text-center">
              <span className="text-amber-700 font-sans text-[10px] block leading-none">
                Yağ
              </span>
              <strong className="text-amber-900 font-bold">{recipe.fatG}g</strong>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
