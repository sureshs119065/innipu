"use client";

/** Last safety net: shown only if the page layout itself fails. It has its own html/body and needs no styles from the site. */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", textAlign: "center", padding: "4rem 1rem" }}>
        <h1>Something went wrong</h1>
        <p>Please try again. Tip: add ?lite=1 to the web address to open the simple version of the site.</p>
        <button type="button" onClick={reset} style={{ padding: "0.75rem 1.5rem", fontSize: "1rem", borderRadius: 999, border: "1px solid #888", cursor: "pointer" }}>
          Try again
        </button>
      </body>
    </html>
  );
}
