import { NextRequest, NextResponse } from "next/server";
import { casablancaDay } from "@/lib/analytics-periods";

const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
const RESEND_API_KEY = process.env.RESEND_API_KEY;
const EMAIL_FROM = process.env.EMAIL_FROM || "noreply@premium-product.com";
const ALERT_EMAIL_TO = process.env.ALERT_EMAIL_TO || "admin@premium-product.com";
const WEBHOOK_SECRET = process.env.ORDER_WEBHOOK_SECRET;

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

async function sendSaleEmail(params: {
  bookTitle: string;
  bookId: string;
  amount: number;
  country: string;
}) {
  if (!RESEND_API_KEY || !ALERT_EMAIL_TO) return;

  const now = new Date().toISOString();
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: EMAIL_FROM,
      to: [ALERT_EMAIL_TO],
      subject: `New Sale on MINDORA BOOKS: ${params.bookTitle} ($${params.amount.toFixed(2)})`,
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6;">
          <h2>New Confirmed Sale — MINDORA BOOKS</h2>
          <p><strong>Book:</strong> ${params.bookTitle} (${params.bookId})</p>
          <p><strong>Amount:</strong> $${params.amount.toFixed(2)} USD</p>
          <p><strong>Country:</strong> ${params.country}</p>
          <p><strong>Time (UTC):</strong> ${now}</p>
        </div>
      `,
    }),
  }).catch(() => {});
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));

    if (WEBHOOK_SECRET) {
      const providedSecret =
        req.headers.get("x-order-secret") ||
        (typeof body.secret === "string" ? body.secret : "");
      if (providedSecret !== WEBHOOK_SECRET) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    const bookId = typeof body.bookId === "string" ? body.bookId.trim().slice(0, 80) : "unknown-book";
    const bookTitle =
      typeof body.bookTitle === "string" && body.bookTitle.trim()
        ? body.bookTitle.trim().slice(0, 140)
        : bookId;
    const rawAmount = Number(body.amount ?? 0);
    const amount = Number.isFinite(rawAmount) && rawAmount > 0 ? rawAmount : 0;
    const cents = Math.round(amount * 100);
    const country = (
      (typeof body.country === "string" && body.country.trim()) ||
      req.headers.get("x-vercel-ip-country") ||
      "Unknown"
    ).toUpperCase();

    const today = casablancaDay();
    const commands: (string | number)[][] = [
      ["INCR", "mindora:sales:total"],
      ["INCR", `mindora:sales:day:${today}`],
      ["ZINCRBY", "mindora:sale_books", 1, bookId],
      ["ZINCRBY", `mindora:sale_books:day:${today}`, 1, bookId],
    ];

    if (cents > 0) {
      commands.push(["INCRBY", "mindora:sales:revenue_cents", cents]);
      commands.push(["INCRBY", `mindora:sales:revenue_cents:day:${today}`, cents]);
    }

    await redisPipeline(commands);
    await sendSaleEmail({ bookTitle, bookId, amount, country });

    return NextResponse.json({ ok: true, bookId, amount });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}