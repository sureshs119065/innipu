import { describe, expect, it } from "vitest";
import { TEMPLATE_ROWS, buildDrafts, matchImageFiles, parseCsv, toCsv } from "@/lib/import/products";

const header = TEMPLATE_ROWS[0];
const row = (o: Record<string, string>) => header.map((h) => o[h] ?? "");
const csv = (...rows: Record<string, string>[]) => [header, ...rows.map(row)];
const base = { slug: "pan-candy", name: "Pan Candy", shelf_life_days: "180", sku: "PC-300", label: "300 g", weight_g: "300", price: "120", mrp: "150", gst_rate: "5" };

describe("csv", () => {
  it("round-trips quotes, commas and line breaks", () => {
    const rows = [["a", 'b "q", c', "line1\nline2"], ["1", "", "3"]];
    expect(parseCsv(toCsv(rows))).toEqual(rows);
  });
  it("ignores a BOM and blank lines", () => {
    expect(parseCsv("\uFEFFa,b\r\n\r\n1,2\r\n")).toEqual([["a", "b"], ["1", "2"]]);
  });
});

describe("buildDrafts", () => {
  it("accepts the template sample once prices are filled in", () => {
    const rows = structuredClone(TEMPLATE_ROWS);
    const h = rows[0];
    rows[1][h.indexOf("price")] = "120";
    rows[1][h.indexOf("mrp")] = "150";
    rows[1][h.indexOf("gst_rate")] = "5";
    const { drafts } = buildDrafts(rows);
    expect(drafts[0].errors).toEqual([]);
    expect(drafts[0].data?.ingredients).toEqual(["sugar", "pan flavour"]);
    expect(drafts[0].data?.shelf_life_days).toBe(180);
    expect(drafts[0].data?.flavor).toBeNull();
  });
  it("flags blank prices instead of treating them as zero", () => {
    const { drafts } = buildDrafts(csv({ ...base, price: "" }));
    expect(drafts[0].data).toBeNull();
    expect(drafts[0].errors.join(" ")).toContain("price");
  });
  it("groups several sizes of one product", () => {
    const { drafts } = buildDrafts(csv(base, { slug: "pan-candy", sku: "PC-500", label: "500 g", weight_g: "500", price: "190", mrp: "230", gst_rate: "5" }));
    expect(drafts).toHaveLength(1);
    expect(drafts[0].data?.variants).toHaveLength(2);
  });
  it("rejects a SKU reused by another product and MRP below price", () => {
    const dup = buildDrafts(csv(base, { ...base, slug: "other", name: "Other" }));
    expect(dup.drafts[1].errors.join(" ")).toContain("already used");
    const low = buildDrafts(csv({ ...base, mrp: "100" }));
    expect(low.drafts[0].errors.join(" ")).toContain("MRP");
  });
  it("reports missing columns", () => {
    expect(buildDrafts([["slug", "name"], ["a", "b"]]).fileErrors[0]).toContain("Missing columns");
  });
});

describe("matchImageFiles", () => {
  it("matches numbered files and prefers the longest slug", () => {
    const m = matchImageFiles(["pan-candy", "pan-candy-2"], ["pan-candy-2.webp", "Pan-Candy-1.PNG", "pan-candy_3.jpg", "random.png"]);
    expect(m.get("pan-candy")?.map((x) => x.name)).toEqual(["Pan-Candy-1.PNG", "pan-candy_3.jpg"]);
    expect(m.get("pan-candy-2")?.map((x) => x.name)).toEqual(["pan-candy-2.webp"]);
  });
});
