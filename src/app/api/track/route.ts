import { NextRequest, NextResponse } from "next/server";

const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;

async function redisPipeline(commands: (string | number)[][]) {
  if (!REDIS_URL || !REDIS_TOKEN) return;
  await fetch(`${REDIS_URL}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${REDIS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(commands),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const event = typeof body.event === "string" ? body.event : "pageview";
    const path = typeof body.path === "string" ? body.path.slice(0, 120) : "/";
    const bookId = typeof body.bookId === "string" ? body.bookId.slice(0, 80) : "";

    if (path.startsWith("/admin")) {
      return NextResponse.json({ ok: true, skipped: true });
    }

    if (event === "checkout_click") {
      const commands: (string | number)[][] = [
        ["INCR", "mindora:checkouts:total"],
      ];
      if (bookId) {
        commands.push(["ZINCRBY", "mindora:checkout_books", 1, bookId]);
      }
      await redisPipeline(commands);
      return NextResponse.json({ ok: true, event: "checkout_click" });
    }

    const rawCountry =
      req.headers.get("x-vercel-ip-country") ||
      req.headers.get("cf-ipcountry") ||
      "Unknown";
    const country = rawCountry.toUpperCase();
    const today = new Date().toISOString().slice(0, 10);

    const commands: (string | number)[][] = [
      ["INCR", "mindora:views:total"],
      ["INCR", `mindora:views:day:${today}`],
      ["ZINCRBY", "mindora:countries", 1, country],
      ["ZINCRBY", "mindora:pages", 1, path],
    ];

    if (bookId) {
      commands.push(["ZINCRBY", "mindora:books", 1, bookId]);
    }

    await redisPipeline(commands);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}