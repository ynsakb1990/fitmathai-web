import type { MealType } from "@/data/recipes200";
import { RECIPE_IMAGE_FILES } from "@/data/recipeImageManifest";

const MEAL_PREFIX: Record<MealType, string> = {
  "Kahvaltı": "kahvalti",
  "Ara Öğün": "ara",
  "Öğle": "ogle",
  "Akşam": "aksam",
};

const DEFAULT_MEAL_POOLS: Record<MealType, string[]> = {
  "Kahvaltı": [
    "/images/recipes/kahvalti-sebzeli-omlet.jpg",
    "/images/recipes/kahvalti-nohut-avokado.jpg",
    "/images/recipes/kahvalti-yulaf-kasesi.jpg",
  ],
  "Ara Öğün": [
    "/images/recipes/ara-elma-badem.jpg",
    "/images/recipes/ara-kavrulmus-nohut-meyve.jpg",
    "/images/recipes/ara-kefir-muz-chia.jpg",
  ],
  "Öğle": [
    "/images/recipes/ogle-tavuk-kinoa.jpg",
    "/images/recipes/ogle-mercimek-bulgur.jpg",
    "/images/recipes/ogle-zeytinyagli-pirinc-nohut.jpg",
  ],
  "Akşam": [
    "/images/recipes/aksam-firin-somon.jpg",
    "/images/recipes/aksam-hindi-sebze-sote.jpg",
    "/images/recipes/aksam-zeytinyagli-kuru-fasulye-kabak.jpg",
  ],
};

function getMealPool(mealType: MealType): string[] {
  const prefix = `${MEAL_PREFIX[mealType]}-`;
  const scanned = RECIPE_IMAGE_FILES.filter((url) => {
    const file = url.split("/").pop() ?? "";
    return file.toLowerCase().startsWith(prefix);
  });
  return scanned.length > 0 ? scanned : DEFAULT_MEAL_POOLS[mealType];
}

function hashCode(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i += 1) {
    h = (h * 31 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function getRecipeDisplayImage(params: {
  id: string;
  mealType: MealType;
  image?: string;
  customImages?: Record<string, string>;
}): string {
  const { id, mealType, image, customImages } = params;
  if (customImages?.[id]) return customImages[id];
  if (image && !image.endsWith("kahvalti-sebze-omlet.jpg")) {
    return image;
  }

  const pool = getMealPool(mealType);
  return pool[hashCode(id) % pool.length];
}
