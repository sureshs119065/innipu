import { SITE } from "@/lib/seo";

// Set these in the environment. Address, map and LocalBusiness data stay hidden until the street is set.
export const BUSINESS = {
  street: process.env.NEXT_PUBLIC_BUSINESS_STREET ?? "",
  locality: process.env.NEXT_PUBLIC_BUSINESS_LOCALITY ?? "Avinashi",
  district: "Coimbatore region",
  region: "Tamil Nadu",
  pincode: process.env.NEXT_PUBLIC_BUSINESS_PINCODE ?? "",
  phone: process.env.NEXT_PUBLIC_BUSINESS_PHONE ?? "",
  /** schema.org format, e.g. "Mo-Su 09:00-21:00" */
  hours: process.env.NEXT_PUBLIC_BUSINESS_HOURS ?? "",
};

export const fullAddress = [BUSINESS.street, BUSINESS.locality, BUSINESS.region, BUSINESS.pincode].filter(Boolean).join(", ");

export const organizationLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${SITE}/#organization`,
  name: "Mother Select",
  url: SITE,
  logo: `${SITE}/logo.png`,
  ...(BUSINESS.phone ? { telephone: BUSINESS.phone } : {}),
};

export const localBusinessLd = BUSINESS.street
  ? {
      "@context": "https://schema.org",
      "@type": "LocalBusiness",
      "@id": `${SITE}/#store`,
      name: "Mother Select",
      url: SITE,
      image: `${SITE}/og?title=Mother%20Select`,
      parentOrganization: { "@id": `${SITE}/#organization` },
      address: {
        "@type": "PostalAddress",
        streetAddress: BUSINESS.street,
        addressLocality: BUSINESS.locality,
        addressRegion: BUSINESS.region,
        ...(BUSINESS.pincode ? { postalCode: BUSINESS.pincode } : {}),
        addressCountry: "IN",
      },
      ...(BUSINESS.phone ? { telephone: BUSINESS.phone } : {}),
      ...(BUSINESS.hours ? { openingHours: BUSINESS.hours } : {}),
    }
  : null;
