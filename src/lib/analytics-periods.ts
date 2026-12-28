// Period-accurate analytics helpers.
// "Today" is the calendar day in Africa/Casablanca (Hamza's timezone),
// not UTC, so evening visits are not counted on the wrong day.

export const ANALYTICS_TIME_ZONE = "Africa/Casablanca";

const dayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: ANALYTICS_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** YYYY-MM-DD for the given instant in Africa/Casablanca. */
export function casablancaDay(date: Date = new Date()): string {
  return dayFormatter.format(date);
}

/** Shift a YYYY-MM-DD day string by whole days (DST-safe via UTC noon anchor). */
export function shiftDay(day: string, deltaDays: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const anchor = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  anchor.setUTCDate(anchor.getUTCDate() + deltaDays);
  return anchor.toISOString().slice(0, 10);
}

/** Last N Casablanca days, newest first: [today, yesterday, ...]. */
export function lastNDays(daysCount: number, now: Date = new Date()): string[] {
  const today = casablancaDay(now);
  return Array.from({ length: daysCount }, (_, i) => shiftDay(today, -i));
}

export type NamedCount = { name: string; count: number };

export type PeriodBreakdown = {
  days: string[];
  views: number;
  humans: number;
  bots: number;
  checkouts: number;
  sales: number;
  revenue: number;
  countries: NamedCount[];
  sources: NamedCount[];
  humanSources: NamedCount[];
  books: NamedCount[];
  humanBooks: NamedCount[];
  checkoutBooks: NamedCount[];
  saleBooks: NamedCount[];
  pages: NamedCount[];
};

export type DailyAnalytics = {
  viewsByDay: Record<string, number>;
  humansByDay: Record<string, number>;
  botsByDay: Record<string, number>;
  checkoutsByDay: Record<string, number>;
  salesByDay: Record<string, number>;
  revenueCentsByDay: Record<string, number>;
  countriesByDay: Record<string, NamedCount[]>;
  sourcesByDay: Record<string, NamedCount[]>;
  humanSourcesByDay: Record<string, NamedCount[]>;
  booksByDay: Record<string, NamedCount[]>;
  humanBooksByDay: Record<string, NamedCount[]>;
  checkoutBooksByDay: Record<string, NamedCount[]>;
  saleBooksByDay: Record<string, NamedCount[]>;
  pagesByDay: Record<string, NamedCount[]>;
};

function sumDays(days: string[], map: Record<string, number>): number {
  return days.reduce((acc, day) => acc + (map[day] ?? 0), 0);
}

/** Merge per-day ranked lists, summing counts, keeping only the given days. */
export function mergeNamedCounts(
  days: string[],
  byDay: Record<string, NamedCount[]>,
  limit = 10
): NamedCount[] {
  const totals = new Map<string, number>();
  for (const day of days) {
    for (const item of byDay[day] ?? []) {
      if (!item.name) continue;
      totals.set(item.name, (totals.get(item.name) ?? 0) + item.count);
    }
  }
  return [...totals.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, limit);
}

/**
 * Build one period strictly from that period's days. Nothing all-time is
 * mixed in: if a dimension has no per-day data for those days it is empty.
 */
export function buildPeriod(days: string[], daily: DailyAnalytics): PeriodBreakdown {
  return {
    days,
    views: sumDays(days, daily.viewsByDay),
    humans: sumDays(days, daily.humansByDay),
    bots: sumDays(days, daily.botsByDay),
    checkouts: sumDays(days, daily.checkoutsByDay),
    sales: sumDays(days, daily.salesByDay),
    revenue: Number((sumDays(days, daily.revenueCentsByDay) / 100).toFixed(2)),
    countries: mergeNamedCounts(days, daily.countriesByDay),
    sources: mergeNamedCounts(days, daily.sourcesByDay),
    humanSources: mergeNamedCounts(days, daily.humanSourcesByDay),
    // Product/page lists are summed for KPI cards, so they must not be
    // truncated to a top-10 (that made Books + Crochet != All).
    books: mergeNamedCounts(days, daily.booksByDay, 500),
    humanBooks: mergeNamedCounts(days, daily.humanBooksByDay, 500),
    checkoutBooks: mergeNamedCounts(days, daily.checkoutBooksByDay, 500),
    saleBooks: mergeNamedCounts(days, daily.saleBooksByDay, 500),
    pages: mergeNamedCounts(days, daily.pagesByDay, 500),
  };
}

export function buildAllPeriods(daily: DailyAnalytics, now: Date = new Date()) {
  const last30 = lastNDays(30, now);
  return {
    today: buildPeriod([last30[0]], daily),
    yesterday: buildPeriod([last30[1]], daily),
    sevenDays: buildPeriod(last30.slice(0, 7), daily),
    oneMonth: buildPeriod(last30, daily),
  };
}
