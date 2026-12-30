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
  const hasCatalogSheetFile = Boolean(
    sheet && !customImages?.[recipe.id] && AVAILABLE_CATALOG_SHEETS.includes(sheet.src)
  );
  const resolvedInitial = getRecipeDisplayImage({
    id: recipe.id,
    mealType: recipe.mealType,
    image: recipe.image,
    customImages,
  });
  const [imgSrc, setImgSrc] = useState(resolvedInitial || recipe.fallbackImage);

  useEffect(() => {
    setImgSrc(
      getRecipeDisplayImage({
        id: recipe.id,
        mealType: recipe.mealType,
        image: recipe.image,
        customImages,
      }) || recipe.fallbackImage
    );
  }, [recipe.id, recipe.mealType, recipe.image, recipe.fallbackImage, customImages]);

  return (
    <article className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm hover:border-emerald-300 transition">
      <div
        className={`shrink-0 overflow-hidden rounded-xl bg-slate-100 border border-slate-100 ${
          compact ? "h-16 w-16" : "h-24 w-24 sm:h-28 sm:w-28"
        }`}
      >
        {hasCatalogSheetFile && sheet ? (
          <div
            role="img"
            aria-label={recipe.title}
            className="h-full w-full bg-no-repeat"
            style={{
              backgroundImage: `url("${sheet.src}")`,
              backgroundSize: `${sheet.cols * 100}% ${sheet.rows * 100}%`,
              backgroundPosition: `${
                sheet.cols > 1 ? (sheet.col / (sheet.cols - 1)) * 100 : 0
              }% ${sheet.rows > 1 ? (sheet.row / (sheet.rows - 1)) * 100 : 0}%`,
            }}
          />
        ) : (
          <img
            src={imgSrc}
            alt={recipe.title}
            loading="lazy"
            onError={() => {
              if (imgSrc !== recipe.fallbackImage) {
                setImgSrc(recipe.fallbackImage);
              } else if (imgSrc !== RECIPE_IMAGE_FALLBACK) {
                setImgSrc(RECIPE_IMAGE_FALLBACK);
              }
            }}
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
