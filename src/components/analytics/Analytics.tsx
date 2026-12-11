"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { Analytics as VercelAnalytics } from "@vercel/analytics/next";

const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

/**
 * Order pages carry a private access token in the URL (?t=...). Anyone holding that link can see the order,
 * so page URLs are sent to analytics WITHOUT the query string.
 */
export function Analytics() {
  const pathname = usePathname();
  useEffect(() => {
    if (!GA_ID) return;
    window.gtag?.("event", "page_view", {
      page_location: `${window.location.origin}${pathname}`,
      page_path: pathname,
      page_title: document.title,
    });
  }, [pathname]);

  return (
    <>
      <VercelAnalytics
        beforeSend={(event) => {
          try {
            const u = new URL(event.url);
            u.search = "";
            return { ...event, url: u.toString() };
          } catch {
            return event;
          }
        }}
      />
      {GA_ID && /^G-[A-Z0-9]+$/.test(GA_ID) && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
          <Script id="ga4" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${GA_ID}',{send_page_view:false});`}
          </Script>
        </>
      )}
    </>
  );
}
