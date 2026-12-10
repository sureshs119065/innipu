import { ImageResponse } from "next/og";

export function GET(req: Request) {
  const title = (new URL(req.url).searchParams.get("title") || "INIPPU").slice(0, 80);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, background: "#080d1f", color: "#FFF0CC" }}>
        <div style={{ fontSize: 48, color: "#F7C948" }}>INIPPU</div>
        <div style={{ fontSize: 80, lineHeight: 1.1 }}>{title}</div>
        <div style={{ fontSize: 32 }}>South Indian sweets, made with real ghee</div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
