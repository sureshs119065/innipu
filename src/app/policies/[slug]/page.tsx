import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbLd, pageMeta } from "@/lib/seo";
import { notFound } from "next/navigation";

// DRAFT text. Review with the business owner before launch.
const POLICIES: Record<string, [string, string[]]> = {
  shipping: ["Shipping", ["Most pincodes receive orders in 2 to 5 days.", "We only accept orders that can reach you within the sweet's shelf life.", "Delivery charges are shown at checkout."]],
  refunds: ["Refunds", ["Send a photo of damaged items within 48 hours of delivery.", "We will replace the item or refund you."]],
  privacy: ["Privacy", ["We collect your name, contact details and address to deliver orders.", "Payment and delivery partners receive only what they need.", "Contact us to correct or delete your data."]],
  terms: ["Terms", ["Prices and availability may change before you order.", "Check ingredients and allergens before buying."]],
};

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(POLICIES).map((slug) => ({ slug }));

const DESCRIPTIONS: Record<string, string> = {
  shipping: "Delivery times, shelf life limits and delivery charges for Mother Select sweet orders.",
  refunds: "How to get a replacement or refund for damaged Mother Select sweets.",
  privacy: "What data Mother Select collects, who receives it and how to correct or delete it.",
  terms: "Terms for ordering sweets from Mother Select, including prices, availability and allergens.",
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const policy = POLICIES[slug];
  return policy ? pageMeta(`${policy[0]} policy`, DESCRIPTIONS[slug], `/policies/${slug}`) : {};
}

export default async function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const policy = POLICIES[slug];
  if (!policy) notFound();
  return (
    <article className="mx-auto min-h-[60svh] max-w-2xl px-5 py-12">
      <JsonLd data={breadcrumbLd([["Home", "/"], [policy[0], `/policies/${slug}`]])} />
      <h1 className="mb-6 text-4xl font-extrabold">{policy[0]}</h1>
      {policy[1].map((t) => <p key={t} className="mb-4">{t}</p>)}
    </article>
  );
}
