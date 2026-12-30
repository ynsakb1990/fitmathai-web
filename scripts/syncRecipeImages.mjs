import fs from "node:fs";
import path from "node:path";

const RECIPES_IMG_DIR = path.join(process.cwd(), "public", "images", "recipes");
const CATALOG_IMG_DIR = path.join(RECIPES_IMG_DIR, "catalog");
const OUT_FILE = path.join(process.cwd(), "src", "data", "recipeImageManifest.ts");
const ALLOWED_EXT = new Set([".jpg", ".jpeg", ".png", ".webp"]);

function listImages(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => e.name)
    .filter((name) => ALLOWED_EXT.has(path.extname(name).toLowerCase()))
    .sort((a, b) => a.localeCompare(b));
}

function main() {
  const allFiles = listImages(RECIPES_IMG_DIR);
  const catalogFiles = listImages(CATALOG_IMG_DIR);

  const fallbackFile =
    allFiles.find((name) => /^fallback\./i.test(name)) ?? "fallback.jpg";

  const imageFiles = allFiles.filter(
    (name) => !/^fallback\./i.test(name) && !/^ara-ogun-\d+-\d+\./i.test(name)
  );
  const rootSheetFiles = allFiles.filter((name) =>
    /^ara-ogun-\d+-\d+\./i.test(name)
  );

  // Hem public/images/recipes hem public/images/recipes/catalog içindeki katalog dosyalarını algıla
  const availableCatalogSheets = [
    ...catalogFiles.map((name) => `/images/recipes/catalog/${name}`),
    ...rootSheetFiles.map((name) => `/images/recipes/${name}`),
    ...imageFiles.map((name) => `/images/recipes/${name}`),
  ];

  const content = `// Otomatik üretildi: scripts/syncRecipeImages.mjs
// public/images/recipes klasöründeki mevcut görselleri (.jpg/.png/.webp) listeler.

export const RECIPE_IMAGE_FALLBACK = "/images/recipes/${fallbackFile}";

export const RECIPE_IMAGE_FILES: string[] = [
${imageFiles.map((name) => `  "/images/recipes/${name}",`).join("\n")}
];

export const AVAILABLE_CATALOG_SHEETS: string[] = [
${availableCatalogSheets.map((p) => `  "${p}",`).join("\n")}
];
`;

  fs.writeFileSync(OUT_FILE, content, "utf8");
  console.log(
    `[syncRecipeImages] ${imageFiles.length} tarif görseli, ${catalogFiles.length} katalog sayfası tarandı, fallback: /images/recipes/${fallbackFile}`
  );
}

main();
