import { NextRequest, NextResponse } from "next/server";

const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

function parseZRangeWithScores(arr: unknown): { name: string; count: number }[] {
  if (!Array.isArray(arr)) return [];
  const out: { name: string; count: number }[] = [];
  for (let i = 0; i < arr.length; i += 2) {
    const name = String(arr[i] ?? "");
    const count = Number(arr[i + 1] ?? 0);
    if (name) out.push({ name, count });
  }
  return out;
}

function getLastNDays(daysCount: number): string[] {
  const out: string[] = [];
  const now = Date.now();
  for (let i = 0; i < daysCount; i++) {
    const d = new Date(now - i * 86400000);
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

export async function POST(req: NextRequest) {
  try {
    const { password } = await req.json();
    if (!ADMIN_PASSWORD || password !== ADMIN_PASSWORD) {
      return NextResponse.json({ error: "Invalid password" }, { status: 401 });
    }

    if (!REDIS_URL || !REDIS_TOKEN) {
      return NextResponse.json(
        { error: "Upstash Redis keys are missing in Vercel Environment Variables." },
        { status: 500 }
      );
    }

    const last30Days = getLastNDays(30);
    const today = last30Days[0];
    const yesterday = last30Days[1];
    const last7Days = last30Days.slice(0, 7);

    const viewDayCommands: (string | number)[][] = last30Days.map((day) => [
      "GET",
      `mindora:views:day:${day}`,
    ]);
    const humanDayCommands: (string | number)[][] = last30Days.map((day) => [
      "GET",
      `mindora:humans:day:${day}`,
    ]);

    const baseCommands: (string | number)[][] = [
      ["GET", "mindora:views:total"],
      ["GET", `mindora:views:day:${today}`],
      ["ZREVRANGE", "mindora:countries", 0, 9, "WITHSCORES"],
      ["ZREVRANGE", "mindora:books", 0, 9, "WITHSCORES"],
      ["ZREVRANGE", "mindora:pages", 0, 9, "WITHSCORES"],
      ["GET", "mindora:checkouts:total"],
      ["ZREVRANGE", "mindora:checkout_books", 0, 9, "WITHSCORES"],
      ["GET", "mindora:humans:total"],
      ["GET", "mindora:bots:total"],
      ["ZREVRANGE", "mindora:human_books", 0, 9, "WITHSCORES"],
      ["ZREVRANGE", "mindora:sources", 0, 9, "WITHSCORES"],
      ["ZREVRANGE", "mindora:human_sources", 0, 9, "WITHSCORES"],
      ["GET", "mindora:sales:total"],
      ["GET", "mindora:sales:revenue_cents"],
      ["ZREVRANGE", "mindora:sale_books", 0, 9, "WITHSCORES"],
      ...viewDayCommands,
      ...humanDayCommands,
    ];

    const res = await fetch(`${REDIS_URL}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${REDIS_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(baseCommands),
    });

    const data = await res.json();

    const totalViews = Number(data?.[0]?.result ?? 0);
    const todayViews = Number(data?.[1]?.result ?? 0);
    const countries = parseZRangeWithScores(data?.[2]?.result);
    const books = parseZRangeWithScores(data?.[3]?.result);
    const pages = parseZRangeWithScores(data?.[4]?.result);
    const totalCheckouts = Number(data?.[5]?.result ?? 0);
    const checkoutBooks = parseZRangeWithScores(data?.[6]?.result);
    const humanViews = Number(data?.[7]?.result ?? 0);
    const suspectedBots = Number(data?.[8]?.result ?? 0);
    const humanBooks = parseZRangeWithScores(data?.[9]?.result);
    const sources = parseZRangeWithScores(data?.[10]?.result);
    const humanSources = parseZRangeWithScores(data?.[11]?.result);
    const totalSales = Number(data?.[12]?.result ?? 0);
    const revenueCents = Number(data?.[13]?.result ?? 0);
    const totalRevenue = Number((revenueCents / 100).toFixed(2));
    const saleBooks = parseZRangeWithScores(data?.[14]?.result);

    const viewOffset = 15;
    const humanOffset = 15 + last30Days.length;

    const viewsByDay: Record<string, number> = {};
    const humansByDay: Record<string, number> = {};

    last30Days.forEach((day, idx) => {
      viewsByDay[day] = Number(data?.[viewOffset + idx]?.result ?? 0);
      humansByDay[day] = Number(data?.[humanOffset + idx]?.result ?? 0);
    });

    const periods = {
      today: {
        views: viewsByDay[today] ?? 0,
        humans: humansByDay[today] ?? 0,
      },
      yesterday: {
        views: viewsByDay[yesterday] ?? 0,
        humans: humansByDay[yesterday] ?? 0,
      },
      sevenDays: {
        views: last7Days.reduce((acc, d) => acc + (viewsByDay[d] ?? 0), 0),
        humans: last7Days.reduce((acc, d) => acc + (humansByDay[d] ?? 0), 0),
      },
      oneMonth: {
        views: last30Days.reduce((acc, d) => acc + (viewsByDay[d] ?? 0), 0),
        humans: last30Days.reduce((acc, d) => acc + (humansByDay[d] ?? 0), 0),
      },
    };

    return NextResponse.json({
      totalViews,
      todayViews,
      countries,
      books,
      pages,
      totalCheckouts,
      checkoutBooks,
      humanViews,
      suspectedBots,
      humanBooks,
      sources,
      humanSources,
      totalSales,
      totalRevenue,
      saleBooks,
      periods,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Analytics error" },
      { status: 500 }
    );
  }
}