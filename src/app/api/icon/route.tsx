import { ImageResponse } from "next/og";
// Framed exact Mindora logo icon at any size (PWA, apple-touch, push icon/badge).
export const runtime = "edge";
export function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const size = Math.min(512, Math.max(48, Number(q.get("size")) || 512));
  const maskable = q.get("maskable") === "1";
  const pad = maskable ? Math.round(size * 0.14) : Math.round(size * 0.02);
  const inner = size - pad * 2;
  const origin = new URL(req.url).origin;
  return new ImageResponse(
    (
      <div style={{ width: size, height: size, display: "flex", background: "#FAF8F5", padding: pad, boxSizing: "border-box" }}>
        <div style={{ display: "flex", width: inner, height: inner, border: `${Math.max(3, size / 64)}px solid #B08A4F`, outline: `${Math.max(2, size / 128)}px solid #5C0E1E`, boxSizing: "border-box" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${origin}/logo.jpg`} width={inner - Math.max(6, size / 32)} height={inner - Math.max(6, size / 32)} alt="MINDORA" />
        </div>
      </div>
    ),
    { width: size, height: size, headers: { "Cache-Control": "public, max-age=86400, immutable" } }
  );
}
