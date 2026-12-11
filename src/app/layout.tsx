import { JsonLd } from "@/components/seo/JsonLd";
import { localBusinessLd, organizationLd } from "@/lib/business";
import { ogImage } from "@/lib/seo";
import type { Metadata, Viewport } from "next";
import { Baloo_2, Outfit } from "next/font/google";
import "./globals.css";
import { TopBar } from "@/components/layout/TopBar";
import { BottomNav } from "@/components/layout/BottomNav";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { Analytics } from "@/components/analytics/Analytics";
import { WhatsAppFab } from "@/components/layout/WhatsAppFab";
import { HideOnAdmin } from "@/components/layout/HideOnAdmin";
import { MonkeyMascot } from "@/components/mascot/MonkeyMascot";

const baloo = Baloo_2({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-baloo",
  display: "swap",
});
const outfit = Outfit({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-outfit",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: "Mother Select | South Indian sweets, made with real ghee",
  description:
    "Mysore Pak, Palkova, Halwa and Laddu from the towns that invented them. Real ghee, loud flavor, delivered fresh.",
  openGraph: { siteName: "Mother Select", locale: "en_IN", type: "website", images: [ogImage("Mother Select")] },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#080d1f",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${baloo.variable} ${outfit.variable}`}>
      <body>
        <JsonLd data={organizationLd} />
        {localBusinessLd && <JsonLd data={localBusinessLd} />}
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-full focus:bg-cream focus:px-5 focus:py-3 focus:text-ink"
        >
          Skip to content
        </a>
        <HideOnAdmin><TopBar /></HideOnAdmin>
        <main id="main">{children}</main>
        <HideOnAdmin><Footer /></HideOnAdmin>
        <HideOnAdmin><BottomNav /></HideOnAdmin>
        <CartDrawer />
        <WhatsAppFab />
        <HideOnAdmin><MonkeyMascot /></HideOnAdmin>
        <Analytics />
      </body>
    </html>
  );
}
