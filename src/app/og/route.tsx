import { ImageResponse } from "next/og";

export function GET(req: Request) {
  const url = new URL(req.url);
  const title = (url.searchParams.get("title") || "Mother Select").slice(0, 80);
  const logo = new URL("/logo.png", url).href;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, background: "#4A2779", color: "#FFFFFF" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24, fontSize: 48, color: "#FFFFFF" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} width={110} height={110} alt="" />
          <span>Mother Select</span>
        </div>
        <div style={{ fontSize: 80, lineHeight: 1.1 }}>{title}</div>
        <div style={{ fontSize: 32, color: "#F5A98C" }}>Taste of pure joy</div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
