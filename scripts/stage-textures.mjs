// Makes small, fast-loading copies of the home-page star products for the 3D stage.
// Run after you change a stage photo:  npm run stage-textures
// Reads public/images/products/<slug>.webp, writes public/images/stage/<slug>.webp (640px)
// and public/images/stage/thumb/<slug>.webp (96px, for the small picker buttons).
import sharp from "sharp";
import { readFileSync, mkdirSync } from "node:fs";

const src = readFileSync(new URL("../src/lib/home-stage.ts", import.meta.url), "utf8");
const slugs = [...src.matchAll(/slug:\s*"([a-z0-9-]+)"/g)].map((m) => m[1]);
mkdirSync(new URL("../public/images/stage/thumb/", import.meta.url), { recursive: true });

for (const slug of slugs) {
  const from = new URL(`../public/images/products/${slug}.webp`, import.meta.url);
  const to = new URL(`../public/images/stage/${slug}.webp`, import.meta.url);
  const info = await sharp(from.pathname).resize(640, 640, { fit: "inside", withoutEnlargement: true }).webp({ quality: 80, alphaQuality: 85, effort: 5 }).toFile(to.pathname);
  const thumb = new URL(`../public/images/stage/thumb/${slug}.webp`, import.meta.url);
  const t = await sharp(from.pathname).resize(96, 96, { fit: "inside" }).webp({ quality: 78, alphaQuality: 85 }).toFile(thumb.pathname);
  console.log(`${slug}: ${(info.size / 1024).toFixed(0)} KB, thumb ${(t.size / 1024).toFixed(1)} KB`);
}
