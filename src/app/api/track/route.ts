import { NextRequest, NextResponse } from "next/server";
import { casablancaDay } from "@/lib/analytics-periods";
import { BOOKS } from "@/data/books";
import { isCrochetCategory } from "@/lib/categories";

const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;

const BOT_UA_REGEX =
  /(bot|crawl|spider|slurp|facebookexternalhit|pinterest|headlesschrome|phantomjs|selenium|puppeteer|playwright|curl|wget|python-requests|python-urllib|axios|go-http-client|node-fetch|undici|postman|insomnia|ahrefs|semrush|mjbot|dotbot|bingpreview|duckduckbot|yandexbot|baiduspider|applebot)/i;

function detectBot(req: NextRequest): boolean {
  const ua = (req.headers.get("user-agent") || "").trim();
  if (!ua || ua.length < 10) return true;
  if (BOT_UA_REGEX.test(ua)) return true;

  const secFetchDest = req.headers.get("sec-fetch-dest");
  const secFetchMode = req.headers.get("sec-fetch-mode");
  if (!secFetchDest && !secFetchMode && !/mozilla|safari|chrome|firefox|edge/i.test(ua)) {
    return true;
  }

  return false;
}

async function redisPipeline(commands: (string | number)[][]) {
  if (!REDIS_URL || !REDIS_TOKEN || commands.length === 0) return;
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
    const rawSource = typeof body.source === "string" ? body.source.trim().slice(0, 40) : "Direct";
    const source = rawSource || "Direct";

    if (path.startsWith("/admin") || body.isAdmin === true) {
      return NextResponse.json({ ok: true, skipped: true });
    }

    if (event === "heartbeat") {
      const visitorId = String(body.visitorId || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
      if (!visitorId || detectBot(req)) return NextResponse.json({ ok: true, skipped: true });
      const country = (req.headers.get("x-vercel-ip-country") || req.headers.get("cf-ipcountry") || "").toUpperCase().slice(0, 2);
      let city = "";
      try { city = decodeURIComponent(req.headers.get("x-vercel-ip-city") || ""); } catch { city = ""; }
      const lat = req.headers.get("x-vercel-ip-latitude") || "";
      const lng = req.headers.get("x-vercel-ip-longitude") || "";
      const book = bookId ? BOOKS.find((b) => b.id === bookId) : undefined;
      const kind = book ? (isCrochetCategory(book.category) ? "crochet" : "books") : "site";
      const now = Date.now();
      await redisPipeline([
        ["ZADD", "mindora:live", now, visitorId],
        ["ZREMRANGEBYSCORE", "mindora:live", 0, now - 90000],
        ["HSET", `mindora:live:${visitorId}`, "country", country, "city", city.slice(0, 60),
         "lat", lat, "lng", lng, "path", path, "kind", kind, "lastSeen", String(now)],
        ["EXPIRE", `mindora:live:${visitorId}`, 120],
      ]);
      return NextResponse.json({ ok: true, event: "heartbeat" });
    }

    const isBot = detectBot(req);
    const today = casablancaDay();

    if (event === "checkout_click") {
      const commands: (string | number)[][] = [
        ["INCR", "mindora:checkouts:total"],
        ["INCR", `mindora:checkouts:day:${today}`],
      ];
      if (bookId) {
        commands.push(["ZINCRBY", "mindora:checkout_books", 1, bookId]);
        commands.push(["ZINCRBY", `mindora:checkout_books:day:${today}`, 1, bookId]);
      }
      if (!isBot) {
        commands.push(["INCR", "mindora:human_checkouts:total"]);
        commands.push(["INCR", `mindora:human_checkouts:day:${today}`]);
        if (bookId) {
          commands.push(["ZINCRBY", "mindora:human_checkout_books", 1, bookId]);
          commands.push(["ZINCRBY", `mindora:human_checkout_books:day:${today}`, 1, bookId]);
        }
      }
      await redisPipeline(commands);
      return NextResponse.json({ ok: true, event: "checkout_click", isBot });
    }

    if (
      event === "payment_form_shown" ||
      event === "pay_clicked" ||
      event === "payment_error"
    ) {
      if (isBot) {
        return NextResponse.json({ ok: true, event, ignoredBot: true });
      }
      await redisPipeline([
        ["INCR", `mindora:funnel:${event}:total`],
        ["INCR", `mindora:funnel:${event}:day:${today}`],
      ]);
      return NextResponse.json({ ok: true, event });
    }

    if (event === "engaged") {
      if (isBot) {
        return NextResponse.json({ ok: true, event: "engaged", ignoredBot: true });
      }
      const commands: (string | number)[][] = [
        ["INCR", "mindora:humans:total"],
        ["INCR", `mindora:humans:day:${today}`],
      ];
      if (bookId) {
        commands.push(["ZINCRBY", "mindora:human_books", 1, bookId]);
        commands.push(["ZINCRBY", `mindora:human_books:day:${today}`, 1, bookId]);
      }
      if (source && source !== "Internal") {
        commands.push(["ZINCRBY", "mindora:human_sources", 1, source]);
        commands.push(["ZINCRBY", `mindora:human_sources:day:${today}`, 1, source]);
      }
      await redisPipeline(commands);
      return NextResponse.json({ ok: true, event: "engaged" });
    }

    const rawCountry =
      req.headers.get("x-vercel-ip-country") ||
      req.headers.get("cf-ipcountry") ||
      "Unknown";
    const country = rawCountry.toUpperCase();

    const commands: (string | number)[][] = [
      ["INCR", "mindora:views:total"],
      ["INCR", `mindora:views:day:${today}`],
      ["ZINCRBY", "mindora:countries", 1, country],
      ["ZINCRBY", `mindora:countries:day:${today}`, 1, country],
      ["ZINCRBY", "mindora:pages", 1, path],
      ["ZINCRBY", `mindora:pages:day:${today}`, 1, path],
    ];

    if (isBot) {
      commands.push(["INCR", "mindora:bots:total"]);
      commands.push(["INCR", `mindora:bots:day:${today}`]);
    } else {
      commands.push(["ZINCRBY", "mindora:real_countries", 1, country]);
      commands.push(["ZINCRBY", `mindora:real_countries:day:${today}`, 1, country]);
      if (source && source !== "Internal") {
        commands.push(["ZINCRBY", "mindora:sources", 1, source]);
        commands.push(["ZINCRBY", `mindora:sources:day:${today}`, 1, source]);
      }
    }

    if (bookId) {
      commands.push(["ZINCRBY", "mindora:books", 1, bookId]);
      commands.push(["ZINCRBY", `mindora:books:day:${today}`, 1, bookId]);
    }

    await redisPipeline(commands);
    return NextResponse.json({ ok: true, isBot, source });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}