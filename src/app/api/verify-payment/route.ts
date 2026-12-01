import { NextResponse } from "next/server";
import Stripe from "stripe";
import { priceOrder } from "@/lib/pricing";
import { BOOK_DOWNLOADS } from "@/server/book-downloads";
import { lookupPromo } from "@/server/promos";
import { sendDownloadEmail } from "@/server/email";

// The only place PDF links leave the server, and only after Stripe confirms payment.
export async function GET(req: Request) {
  const url = new URL(req.url), q = url.searchParams;
  const id = q.get("payment_intent");
  const key = process.env.STRIPE_SECRET_KEY;
  if (!id) return NextResponse.json({ paid: false }, { status: 400 });
  const stripe = key ? new Stripe(key) : null;
  let spec = "", promoCode = q.get("promo"), paidTotal: number | null = null, emailed = false;
  let buyer: { email: string; name?: string } | null = null;
  try {
    if (!stripe) {
      // Demo mode only (no Stripe key): accept demo_ ids. Demo never sends email.
      if (!id.startsWith("demo_")) return NextResponse.json({ paid: false }, { status: 400 });
      spec = q.get("items") ?? "";
    } else {
      const pi = await stripe.paymentIntents.retrieve(id, { expand: ["latest_charge"] });
      if (pi.status !== "succeeded") return NextResponse.json({ paid: false }, { status: 402 });
      spec = pi.metadata.items ?? "";
      promoCode = pi.metadata.promo || null;
      paidTotal = (pi.amount_received || pi.amount) / 100;
      emailed = pi.metadata.emailed === "1";
      const charge = pi.latest_charge as Stripe.Charge | null;
      const email = pi.receipt_email ?? charge?.billing_details?.email;
      if (email && !emailed && q.get("notify") === "1" && process.env.RESEND_API_KEY) buyer = { email, name: charge?.billing_details?.name ?? undefined };
    }
  } catch {
    return NextResponse.json({ paid: false }, { status: 400 });
  }
  const order = priceOrder(spec.split(",").filter(Boolean).map((s) => {
    const [bid, n] = s.split(":");
    return { id: bid, qty: Number(n) || 1 };
  }), lookupPromo(promoCode)?.rate ?? 0);
  const books = order.lines.map(({ book, qty }) => ({
    id: book.id, title: book.title, coverImage: book.coverImage, accent: book.accent, qty,
    pdfDownloadUrl: BOOK_DOWNLOADS[book.id] ?? "",
  }));

  if (stripe && buyer) { // email once: claim the order first, release the claim if sending fails
    try {
      await stripe.paymentIntents.update(id, { metadata: { emailed: "1" } });
      emailed = await sendDownloadEmail({ to: buyer.email, name: buyer.name, books, origin: url.origin });
      if (!emailed) await stripe.paymentIntents.update(id, { metadata: { emailed: "" } });
    } catch { emailed = false; }
  }
  return NextResponse.json({ paid: true, total: paidTotal ?? order.total, emailed, books });
}
