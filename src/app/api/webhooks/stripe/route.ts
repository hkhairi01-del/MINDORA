import { NextResponse } from "next/server";
import crypto from "crypto";
import { BOOKS } from "@/data/books";
import { sendDownloadEmail } from "@/server/email";
import { BOOK_DOWNLOADS } from "@/server/book-downloads";
import { casablancaDay } from "@/lib/analytics-periods";
import { isCrochetCategory } from "@/lib/categories";
import { sendAdminPush, claimOnce } from "@/server/push";

export const runtime = "nodejs";

const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL || "";
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || "";
const RESEND_API_KEY = process.env.RESEND_API_KEY || "";
const EMAIL_FROM = process.env.EMAIL_FROM || "noreply@premium-product.com";
const ALERT_EMAIL_TO = process.env.ALERT_EMAIL_TO || "admin@premium-product.com";

function verifyStripeSignature(rawBody: string, sigHeader: string | null, secret: string): boolean {
  if (!sigHeader || !secret) return false;
  const parts = sigHeader.split(",").reduce<Record<string, string[]>>((acc, item) => {
    const [k, v] = item.trim().split("=");
    if (k && v) acc[k] = [...(acc[k] ?? []), v];
    return acc;
  }, {});
  const timestamp = parts.t?.[0];
  const signatures = parts.v1 ?? [];
  if (!timestamp || signatures.length === 0) return false;

  const ageSec = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
  if (!Number.isFinite(ageSec) || ageSec > 300) return false;

  const signedPayload = `${timestamp}.${rawBody}`;
  const expected = crypto.createHmac("sha256", secret).update(signedPayload, "utf8").digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");

  return signatures.some((sig) => {
    const sigBuf = Buffer.from(sig, "utf8");
    return sigBuf.length === expectedBuf.length && crypto.timingSafeEqual(sigBuf, expectedBuf);
  });
}

async function recordSaleInRedis(params: {
  items: Array<{ id: string; qty: number }>;
  amountCents: number;
}) {
  if (!REDIS_URL || !REDIS_TOKEN) return;

  const today = casablancaDay();
  const commands: (string | number)[][] = [
    ["INCR", "mindora:sales:total"],
    ["INCR", `mindora:sales:day:${today}`],
  ];

  if (params.amountCents > 0) {
    commands.push(["INCRBY", "mindora:sales:revenue_cents", params.amountCents]);
    commands.push(["INCRBY", `mindora:sales:revenue_cents:day:${today}`, params.amountCents]);
  }

  for (const it of params.items) {
    if (it.id) {
      commands.push(["ZINCRBY", "mindora:sale_books", Math.max(1, it.qty), it.id]);
      commands.push(["ZINCRBY", `mindora:sale_books:day:${today}`, Math.max(1, it.qty), it.id]);
    }
  }

  await fetch(`${REDIS_URL}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${REDIS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(commands),
  }).catch(() => {});
}

async function sendEtsyStyleOwnerAlert(params: {
  bookSummary: string;
  amountDollars: number;
  country: string;
  customerEmail?: string;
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
      subject: `💰 New Sale on MINDORA — $${params.amountDollars.toFixed(2)}`,
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #111;">
          <img src="https://mindora.premium-product.com/api/icon?size=512" alt="MINDORA" width="120" height="120" style="border:2px solid #B08A4F;border-radius:16px" /><h2>New Confirmed Sale — MINDORA</h2>
          <p><strong>Items:</strong> ${params.bookSummary || "Digital Book Order"}</p>
          <p><strong>Amount:</strong> $${params.amountDollars.toFixed(2)} USD</p>
          <p><strong>Country:</strong> ${params.country}</p>
          ${params.customerEmail ? `<p><strong>Customer Email:</strong> ${params.customerEmail}</p>` : ""}
          <p><strong>Time (UTC):</strong> ${now}</p>
        </div>
      `,
    }),
  }).catch(() => {});
}

export async function POST(req: Request) {
  try {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret) {
      return NextResponse.json({ error: "STRIPE_WEBHOOK_SECRET is not set." }, { status: 500 });
    }

    const rawBody = await req.text();
    const sig = req.headers.get("stripe-signature");

    if (!verifyStripeSignature(rawBody, sig, webhookSecret)) {
      return NextResponse.json({ error: "Invalid Stripe signature." }, { status: 400 });
    }

    const event = JSON.parse(rawBody);
    if (event?.type === "payment_intent.succeeded") {
      const pi = event.data?.object ?? {};
      // Idempotency: Stripe retries must not double-count sales or re-send emails.
      if (REDIS_URL && REDIS_TOKEN && pi.id) {
        const claim = await fetch(
          `${REDIS_URL}/set/${encodeURIComponent(`mindora:webhook:pi:${pi.id}`)}/1/NX/EX/2592000`,
          { headers: { Authorization: `Bearer ${REDIS_TOKEN}` } }
        )
          .then((r) => r.json())
          .catch(() => null);
        if (claim && claim.result === null) {
          return NextResponse.json({ received: true, duplicate: true });
        }
      }
      const email =
        pi.receipt_email ||
        pi.charges?.data?.[0]?.billing_details?.email ||
        pi.metadata?.customer_email ||
        pi.metadata?.email;

      const name =
        pi.shipping?.name ||
        pi.charges?.data?.[0]?.billing_details?.name ||
        pi.metadata?.customer_name ||
        undefined;

      const rawItems = pi.metadata?.items || pi.metadata?.books || "";
      let parsedItems: Array<{ id: string; qty: number }> = [];

      if (typeof rawItems === "string" && rawItems.trim()) {
        try {
          const json = JSON.parse(rawItems);
          if (Array.isArray(json)) {
            parsedItems = json.map((x) => ({
              id: String(x.id),
              qty: Math.max(1, Number(x.qty) || 1),
            }));
          }
        } catch {
          parsedItems = rawItems
            .split(",")
            .map((part: string) => part.trim())
            .filter(Boolean)
            .map((entry: string) => {
              const [id, q] = entry.split(":");
              return { id: id.trim(), qty: Math.max(1, Number(q) || 1) };
            });
        }
      }

      const origin = process.env.NEXT_PUBLIC_SITE_URL || "https://mindora.premium-product.com";
      const booksForEmail = parsedItems
        .map((it) => {
          const b = BOOKS.find((bk) => bk.id === it.id);
          const dl = BOOK_DOWNLOADS[it.id] || `/?book=${encodeURIComponent(it.id)}`;
          return b ? { title: b.title, qty: it.qty, pdfDownloadUrl: dl } : null;
        })
        .filter((x): x is { title: string; qty: number; pdfDownloadUrl: string } => Boolean(x));

      const rawCents = Number(pi.amount_received ?? pi.amount ?? 0);
      const amountCents = Number.isFinite(rawCents) && rawCents > 0 ? Math.round(rawCents) : 0;
      const amountDollars = amountCents / 100;

      const country = String(
        pi.shipping?.address?.country ||
          pi.charges?.data?.[0]?.billing_details?.address?.country ||
          pi.metadata?.country ||
          req.headers.get("x-vercel-ip-country") ||
          "Unknown"
      ).toUpperCase();

      await recordSaleInRedis({
        items: parsedItems,
        amountCents,
      });

      const bookSummary =
        booksForEmail.length > 0
          ? booksForEmail.map((b) => `${b.title} (x${b.qty})`).join(", ")
          : parsedItems.map((i) => `${i.id} (x${i.qty})`).join(", ");

      const firstTime = await claimOnce(String(pi.id || event.id || Date.now()));
      if (firstTime) {
        await sendEtsyStyleOwnerAlert({ bookSummary, amountDollars, country, customerEmail: email ? String(email) : undefined });
        await sendAdminPush({
          title: `💰 New order — $${amountDollars.toFixed(2)}`,
          body: bookSummary || "New paid order on MINDORA",
          url: "/admin?section=orders",
          tag: `order-${pi.id || Date.now()}`,
        });
      }

      let downloadSent = false;
      if (email && booksForEmail.length > 0) {
        await sendDownloadEmail({
          to: String(email),
          name: name ? String(name) : undefined,
          books: booksForEmail,
          origin,
        });
        downloadSent = true;
      }

      // Order record for panel Orders section (future orders only).
      if (REDIS_URL && REDIS_TOKEN) {
        const order = {
          id: String(pi.id || ""),
          date: new Date().toISOString(),
          email: email ? String(email) : "",
          name: name ? String(name) : "",
          amountCents,
          country,
          downloadSent,
          items: parsedItems.map((it) => {
            const b = BOOKS.find((bk) => bk.id === it.id);
            return {
              id: it.id,
              title: b?.title || it.id,
              qty: it.qty,
              kind: b && isCrochetCategory(b.category) ? "crochet" : "books",
            };
          }),
        };
        await fetch(`${REDIS_URL}/pipeline`, {
          method: "POST",
          headers: { Authorization: `Bearer ${REDIS_TOKEN}`, "Content-Type": "application/json" },
          body: JSON.stringify([
            ["LPUSH", "mindora:orders", JSON.stringify(order)],
            ["LTRIM", "mindora:orders", 0, 499],
          ]),
        }).catch(() => {});
      }
    }

    return NextResponse.json({ received: true });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Webhook error" },
      { status: 400 }
    );
  }
}