import { z } from "zod";

/** Bulk product import: CSV parsing, validation and image-name matching. Pure code, runs in the browser and on the server. */

export const MAX_IMAGES = 8;
export const FLAVOR_SLUGS = ["mysore-pak", "palkova", "halwa", "laddu", "petti"] as const;

export const CSV_COLUMNS = [
  "slug", "name", "flavor", "type", "town", "origin_shop", "description", "ingredients", "allergens", "dietary",
  "shelf_life_days", "is_active", "sku", "label", "weight_g", "price", "mrp", "gst_rate", "stock", "images",
] as const;
const REQUIRED = ["slug", "name", "shelf_life_days", "sku", "label", "weight_g", "price", "mrp", "gst_rate"];
const PRODUCT_KEYS = ["name", "flavor", "type", "town", "origin_shop", "description", "ingredients", "allergens", "dietary", "shelf_life_days", "is_active", "images"];
const VARIANT_KEYS = ["sku", "label", "weight_g", "price", "mrp", "gst_rate", "stock"];

// ---------- CSV ----------
/** Reads CSV text: quoted cells, doubled quotes, commas and line breaks inside quotes. */
export function parseCsv(text: string): string[][] {
  const s = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"') {
        if (s[i + 1] === '"') { cur += '"'; i++; } else quoted = false;
      } else cur += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cur); cur = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++;
      row.push(cur); cur = ""; rows.push(row); row = [];
    } else cur += c;
  }
  if (cur !== "" || row.length) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

export function toCsv(rows: string[][]): string {
  const cell = (v: string) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  return rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}

// ---------- validation ----------
const blank = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
const text = (max: number) =>
  z.preprocess((v) => { const s = String(v ?? "").trim(); return s === "" ? null : s; }, z.string().max(max).nullable());
const list = z.preprocess(
  (v) => (typeof v === "string" ? v.split(/[,|]/).map((x) => x.trim().toLowerCase()).filter(Boolean) : (v ?? [])),
  z.array(z.string().max(60)).max(40),
);
const yesNo = z.preprocess((v) => {
  if (typeof v === "boolean") return v;
  const s = String(v ?? "").trim().toLowerCase();
  if (!s || ["yes", "y", "true", "1", "on"].includes(s)) return true;
  if (["no", "n", "false", "0", "off"].includes(s)) return false;
  return v;
}, z.boolean({ invalid_type_error: "use yes or no" }));
const images = z.preprocess(
  (v) => (typeof v === "string" ? v.split(/[|\s]+/).map((x) => x.trim()).filter(Boolean) : (v ?? [])),
  z.array(z.string().url("image links must be full https:// links").startsWith("https://", "image links must start with https://")).max(MAX_IMAGES),
);
const whole = (min: number, max: number) => z.preprocess(blank, z.coerce.number({ invalid_type_error: "enter a number", required_error: "required" }).int("whole number").min(min).max(max));
const money = z.preprocess(blank, z.coerce.number({ invalid_type_error: "enter an amount in rupees", required_error: "required" }).min(0).max(1_000_000));

export const importVariantSchema = z
  .object({
    sku: z.string().trim().regex(/^[A-Za-z0-9_-]{2,40}$/, "letters, numbers, - and _ only (2 to 40)"),
    label: z.string().trim().min(1, "required").max(40),
    weight_g: whole(1, 20000),
    price: money,
    mrp: money,
    gst_rate: z.preprocess(blank, z.coerce.number({ invalid_type_error: "enter a number", required_error: "required" }).min(0).max(28)),
    stock: z.preprocess(blank, z.coerce.number({ invalid_type_error: "enter a number" }).int().min(0).max(100000).default(0)),
  })
  .refine((v) => v.mrp >= v.price, { message: "MRP must be at least the price", path: ["mrp"] });

export const importProductSchema = z.object({
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "lowercase letters, numbers and dashes"),
  name: z.string().trim().min(2, "required").max(100),
  flavor: z.preprocess((v) => { const s = String(v ?? "").trim().toLowerCase(); return s === "" ? null : s; }, z.enum(FLAVOR_SLUGS).nullable()),
  type: z.preprocess((v) => { const s = String(v ?? "").trim().toLowerCase(); return s === "" ? "pack" : s; }, z.enum(["pack", "tin"])),
  town: text(60),
  origin_shop: text(100),
  description: text(2000),
  ingredients: list,
  allergens: list,
  dietary: list,
  shelf_life_days: whole(1, 365),
  is_active: yesNo,
  images,
  variants: z.array(importVariantSchema).min(1).max(12),
});

export const importPayloadSchema = z.array(importProductSchema).min(1).max(100);

export type ImportProduct = z.output<typeof importProductSchema>;
export type Draft = { slug: string; name: string; rows: number[]; data: ImportProduct | null; errors: string[] };

/** Turns CSV rows (first row = header) into one draft per product. A product with several sizes uses several rows. */
export function buildDrafts(rows: string[][]): { drafts: Draft[]; fileErrors: string[] } {
  const fileErrors: string[] = [];
  if (rows.length < 2) return { drafts: [], fileErrors: ["The CSV has no product rows."] };
  const header = rows[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));
  const missing = REQUIRED.filter((c) => !header.includes(c));
  if (missing.length) return { drafts: [], fileErrors: [`Missing column${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}. Download the template to see them all.`] };

  const groups = new Map<string, { nos: number[]; recs: Record<string, string>[] }>();
  rows.slice(1).forEach((r, i) => {
    const rec: Record<string, string> = {};
    header.forEach((h, k) => { rec[h] = (r[k] ?? "").trim(); });
    const slug = rec.slug.toLowerCase();
    if (!slug) { fileErrors.push(`Row ${i + 2}: slug is empty.`); return; }
    const g = groups.get(slug) ?? { nos: [], recs: [] };
    g.nos.push(i + 2);
    g.recs.push(rec);
    groups.set(slug, g);
  });

  const seenSku = new Map<string, string>();
  const drafts: Draft[] = [];
  for (const [slug, g] of groups) {
    const first = (k: string) => g.recs.map((r) => r[k] ?? "").find((v) => v !== "") ?? "";
    const candidate: Record<string, unknown> = { slug };
    for (const k of PRODUCT_KEYS) candidate[k] = first(k);
    candidate.variants = g.recs.map((r) => Object.fromEntries(VARIANT_KEYS.map((k) => [k, r[k] ?? ""])));
    const parsed = importProductSchema.safeParse(candidate);
    const errors: string[] = [];
    if (!parsed.success) {
      for (const i of parsed.error.issues) {
        const vi = i.path[0] === "variants" && typeof i.path[1] === "number" ? i.path[1] : 0;
        const field = String(i.path[i.path.length - 1] ?? "row");
        errors.push(`Row ${g.nos[vi]}: ${field}: ${i.message}`);
      }
    } else {
      parsed.data.variants.forEach((v, vi) => {
        const owner = seenSku.get(v.sku.toLowerCase());
        if (owner) errors.push(`Row ${g.nos[vi]}: sku: ${v.sku} is already used by ${owner} in this file`);
        else seenSku.set(v.sku.toLowerCase(), slug);
      });
    }
    drafts.push({ slug, name: parsed.success ? parsed.data.name : first("name") || slug, rows: g.nos, data: parsed.success && !errors.length ? parsed.data : null, errors });
  }
  return { drafts, fileErrors };
}

// ---------- images ----------
/** Matches file names like `pan-candy-1.webp`, `pan-candy_2.jpg` or `pan-candy.png` to product slugs. The longest matching slug wins. */
export function matchImageFiles(slugs: string[], names: string[]): Map<string, { name: string; n: number }[]> {
  const out = new Map<string, { name: string; n: number }[]>(slugs.map((s) => [s, []]));
  const longestFirst = [...slugs].sort((a, b) => b.length - a.length);
  for (const name of names) {
    const base = name.replace(/\.[^.]+$/, "").trim().toLowerCase();
    for (const slug of longestFirst) {
      let n: number | null = null;
      if (base === slug) n = 1;
      else if (base.startsWith(slug)) {
        const m = /^[-_ ]?(\d{1,2})$/.exec(base.slice(slug.length));
        if (m) n = Number(m[1]);
      }
      if (n !== null) { out.get(slug)?.push({ name, n }); break; }
    }
  }
  for (const list of out.values()) list.sort((a, b) => a.n - b.n || a.name.localeCompare(b.name));
  return out;
}

// ---------- template ----------
export const TEMPLATE_ROWS: string[][] = [
  [...CSV_COLUMNS],
  [
    "pan-candy", "Pan Candy", "", "pack", "", "The Sakthi Retail",
    "Pan-flavoured hard candy in a 300 g jar. Nutrition per 100 g (approx.): energy 384 kcal, carbohydrate 96 g, of which sugars 70 g. Protein, fat, cholesterol and sodium: 0.",
    "sugar, pan flavour", "", "", "180", "yes", "PANCANDY-300", "300 g", "300", "", "", "", "", "",
  ],
];
