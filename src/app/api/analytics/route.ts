import { NextRequest, NextResponse } from "next/server";
import {
  ANALYTICS_TIME_ZONE,
  buildAllPeriods,
  casablancaDay,
  lastNDays,
  type DailyAnalytics,
  type NamedCount,
} from "@/lib/analytics-periods";

const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

function parseZRangeWithScores(arr: unknown): NamedCount[] {
  if (!Array.isArray(arr)) return [];
  const out: NamedCount[] = [];
  for (let i = 0; i < arr.length; i += 2) {
    const name = String(arr[i] ?? "");
    const count = Number(arr[i + 1] ?? 0);
    if (name) out.push({ name, count });
  }
  return out;
}

// Per-day sorted-set dimensions. These keys only exist for days after the
// per-day tracking deploy; older days return empty and are never backfilled
// from the all-time sets (that would present all-time data as "today").
const ZSET_DIMENSIONS = [
  ["countriesByDay", "mindora:countries"],
  ["sourcesByDay", "mindora:sources"],
  ["humanSourcesByDay", "mindora:human_sources"],
  ["booksByDay", "mindora:books"],
  ["humanBooksByDay", "mindora:human_books"],
  ["checkoutBooksByDay", "mindora:human_checkout_books"],
  ["saleBooksByDay", "mindora:sale_books"],
  ["pagesByDay", "mindora:pages"],
] as const;

const COUNTER_DIMENSIONS = [
  ["viewsByDay", "mindora:views"],
  ["humansByDay", "mindora:humans"],
  ["botsByDay", "mindora:bots"],
  ["checkoutsByDay", "mindora:human_checkouts"],
  ["salesByDay", "mindora:sales"],
  ["revenueCentsByDay", "mindora:sales:revenue_cents"],
] as const;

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

    const days = lastNDays(30);
    const today = days[0];

    // All-time totals, kept strictly separate from the period breakdowns.
    const allTimeCommands: (string | number)[][] = [
      ["GET", "mindora:views:total"],
      ["GET", "mindora:humans:total"],
      ["GET", "mindora:bots:total"],
      ["GET", "mindora:human_checkouts:total"],
      ["GET", "mindora:sales:total"],
      ["GET", "mindora:sales:revenue_cents"],
      ["ZREVRANGE", "mindora:countries", 0, 9, "WITHSCORES"],
      ["ZREVRANGE", "mindora:sources", 0, 9, "WITHSCORES"],
      ["ZREVRANGE", "mindora:human_sources", 0, 9, "WITHSCORES"],
      ["ZREVRANGE", "mindora:books", 0, 9, "WITHSCORES"],
      ["ZREVRANGE", "mindora:human_books", 0, 9, "WITHSCORES"],
      ["ZREVRANGE", "mindora:human_checkout_books", 0, 9, "WITHSCORES"],
      ["ZREVRANGE", "mindora:sale_books", 0, 9, "WITHSCORES"],
      ["ZREVRANGE", "mindora:pages", 0, 9, "WITHSCORES"],
    ];

    const counterCommands = COUNTER_DIMENSIONS.flatMap(([, prefix]) =>
      days.map((day) => ["GET", `${prefix}:day:${day}`] as (string | number)[])
    );
    const zsetCommands = ZSET_DIMENSIONS.flatMap(([, prefix]) =>
      days.map(
        (day) =>
          ["ZREVRANGE", `${prefix}:day:${day}`, 0, 49, "WITHSCORES"] as (string | number)[]
      )
    );

    const commands = [...allTimeCommands, ...counterCommands, ...zsetCommands];
    const res = await fetch(`${REDIS_URL}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${REDIS_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(commands),
    });
    const data = await res.json();
    const result = (idx: number) => data?.[idx]?.result;

    const allTime = {
      views: Number(result(0) ?? 0),
      humans: Number(result(1) ?? 0),
      bots: Number(result(2) ?? 0),
      checkouts: Number(result(3) ?? 0),
      sales: Number(result(4) ?? 0),
      revenue: Number((Number(result(5) ?? 0) / 100).toFixed(2)),
      countries: parseZRangeWithScores(result(6)),
      sources: parseZRangeWithScores(result(7)),
      humanSources: parseZRangeWithScores(result(8)),
      books: parseZRangeWithScores(result(9)),
      humanBooks: parseZRangeWithScores(result(10)),
      checkoutBooks: parseZRangeWithScores(result(11)),
      saleBooks: parseZRangeWithScores(result(12)),
      pages: parseZRangeWithScores(result(13)),
    };

    const daily = {} as DailyAnalytics;
    let offset = allTimeCommands.length;
    for (const [field] of COUNTER_DIMENSIONS) {
      const map: Record<string, number> = {};
      days.forEach((day, i) => {
        map[day] = Number(result(offset + i) ?? 0);
      });
      daily[field] = map;
      offset += days.length;
    }
    for (const [field] of ZSET_DIMENSIONS) {
      const map: Record<string, NamedCount[]> = {};
      days.forEach((day, i) => {
        map[day] = parseZRangeWithScores(result(offset + i));
      });
      daily[field] = map;
      offset += days.length;
    }

    const periods = buildAllPeriods(daily);

    // Live visitors (heartbeat, 90s window) + recorded orders.
    const now = Date.now();
    const liveRes = await fetch(`${REDIS_URL}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${REDIS_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify([
        ["ZREMRANGEBYSCORE", "mindora:live", 0, now - 90000],
        ["ZRANGE", "mindora:live", 0, -1],
        ["LRANGE", "mindora:orders", 0, 99],
      ]),
    }).then((r) => r.json()).catch(() => null);
    const liveIds: string[] = Array.isArray(liveRes?.[1]?.result) ? liveRes[1].result : [];
    let liveVisitors: unknown[] = [];
    if (liveIds.length) {
      const hashes = await fetch(`${REDIS_URL}/pipeline`, {
        method: "POST",
        headers: { Authorization: `Bearer ${REDIS_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify(liveIds.map((id) => ["HGETALL", `mindora:live:${id}`])),
      }).then((r) => r.json()).catch(() => null);
      liveVisitors = liveIds.map((id, i) => {
        const arr: string[] = hashes?.[i]?.result ?? [];
        const h: Record<string, string> = {};
        for (let k = 0; k < arr.length; k += 2) h[arr[k]] = arr[k + 1];
        const lat = parseFloat(h.lat), lng = parseFloat(h.lng);
        return {
          id, country: h.country || "", city: h.city || "",
          lat: Number.isFinite(lat) ? lat : null,
          lng: Number.isFinite(lng) ? lng : null,
          path: h.path || "/", kind: h.kind || "site",
          lastSeen: Number(h.lastSeen || 0),
        };
      }).filter((v) => now - v.lastSeen < 90000);
    }
    const orders = (Array.isArray(liveRes?.[2]?.result) ? liveRes[2].result : [])
      .map((raw: string) => { try { return JSON.parse(raw); } catch { return null; } })
      .filter(Boolean);

    return NextResponse.json({
      timeZone: ANALYTICS_TIME_ZONE,
      today,
      generatedAt: new Date().toISOString(),
      // Detailed per-period breakdowns (sources/countries/products) are
      // recorded per day from the per-day tracking deploy onward.
      breakdownNote:
        "Period breakdowns use per-day data recorded from the latest analytics update onward; earlier visits remain in the separate all-time totals.",
      periods,
      allTime,
      liveVisitors,
      orders,
      // Legacy top-level fields (dashboard summary only; always all-time
      // except todayViews, which is today's Casablanca day).
      totalViews: allTime.views,
      todayViews: periods.today.views,
      totalCheckouts: allTime.checkouts,
      totalSales: allTime.sales,
      totalRevenue: allTime.revenue,
      humanViews: allTime.humans,
      suspectedBots: allTime.bots,
      countries: allTime.countries,
      books: allTime.books,
      pages: allTime.pages,
      checkoutBooks: allTime.checkoutBooks,
      humanBooks: allTime.humanBooks,
      sources: allTime.sources,
      humanSources: allTime.humanSources,
      saleBooks: allTime.saleBooks,
      casablancaToday: casablancaDay(),
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Analytics error" },
      { status: 500 }
    );
  }
}
