import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Card } from "@/components/admin/ui";
import { ProductImporter } from "@/components/admin/ProductImporter";
import { requireAdmin } from "@/lib/auth";

export default async function ImportProducts() {
  await requireAdmin();
  return (
    <div className="space-y-4">
      <Link href="/admin/products" className="inline-flex min-h-touch items-center gap-1 text-base font-medium text-silk-700"><ChevronLeft size={20} aria-hidden /> Products</Link>
      <h1 className="font-display text-4xl font-extrabold">Import products</h1>
      <Card>
        <ProductImporter />
      </Card>
      <Card title="Columns">
        <ul className="space-y-1 text-base text-ink/80">
          <li><strong>slug</strong>, <strong>name</strong>: the web address and the title. The slug picks the product to update if it already exists.</li>
          <li><strong>flavor</strong> (optional): mysore-pak, palkova, halwa, laddu or petti. Leave blank for other sweets.</li>
          <li><strong>type</strong>: pack or tin. <strong>town</strong>, <strong>origin_shop</strong>, <strong>description</strong>: optional text.</li>
          <li><strong>ingredients</strong>, <strong>allergens</strong>, <strong>dietary</strong>: separate items with commas inside quotes.</li>
          <li><strong>shelf_life_days</strong>: days the sweet stays good. <strong>is_active</strong>: yes shows it in the shop, no hides it.</li>
          <li><strong>sku</strong>, <strong>label</strong>, <strong>weight_g</strong>, <strong>price</strong>, <strong>mrp</strong>, <strong>gst_rate</strong>: one row per size. Prices are in rupees.</li>
          <li><strong>stock</strong> (optional): packs ready to sell. It adds one batch dated today. Change stock later in Stock &amp; batches.</li>
          <li><strong>images</strong> (optional): https image links separated by |. Photos you choose by file name are used first.</li>
        </ul>
      </Card>
    </div>
  );
}
