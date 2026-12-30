import fs from "node:fs";
import path from "node:path";

const RECIPES_IMG_DIR = path.join(process.cwd(), "public", "images", "recipes");
const OUT_FILE = path.join(process.cwd(), "src", "data", "recipeImageManifest.ts");
const ALLOWED_EXT = new Set([".jpg", ".jpeg", ".png", ".webp"]);

function main() {
  const entries = fs.existsSync(RECIPES_IMG_DIR)
    ? fs.readdirSync(RECIPES_IMG_DIR, { withFileTypes: true })
    : [];

  const allFiles = entries
    .filter((e) => e.isFile())
    .map((e) => e.name)
    .filter((name) => ALLOWED_EXT.has(path.extname(name).toLowerCase()))
    .sort((a, b) => a.localeCompare(b));

  const fallbackFile =
    allFiles.find((name) => /^fallback\./i.test(name)) ?? "fallback.jpg";

  const imageFiles = allFiles.filter((name) => !/^fallback\./i.test(name));

  const content = `// Otomatik üretildi: scripts/syncRecipeImages.mjs
// public/images/recipes klasöründeki mevcut görselleri (.jpg/.png/.webp) listeler.

export const RECIPE_IMAGE_FALLBACK = "/images/recipes/${fallbackFile}";

export const RECIPE_IMAGE_FILES: string[] = [
${imageFiles.map((name) => `  "/images/recipes/${name}",`).join("\n")}
];
`;

  fs.writeFileSync(OUT_FILE, content, "utf8");
  console.log(
    `[syncRecipeImages] ${imageFiles.length} tarif görseli tarandı, fallback: /images/recipes/${fallbackFile}`
  );
}

main();
