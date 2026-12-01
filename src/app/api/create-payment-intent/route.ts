import { NextResponse } from "next/server";
import Stripe from "stripe";
import { priceOrder } from "@/lib/pricing";
import { lookupPromo } from "@/server/promos";

export async function POST(req: Request) {
  const key = process.env.STRIPE_SECRET_KEY;
  try {
    const { items, promo: code, quoteOnly } = await req.json();
    const promo = lookupPromo(code); // validated here, never on the client
    const order = priceOrder(Array.isArray(items) ? items : [], promo?.rate ?? 0);
    if (!order.count) return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
    const quote = {
      total: order.total,
      promo: promo && { code: promo.code, percent: Math.round(promo.rate * 100) },
      promoError: typeof code === "string" && code.trim() && !promo ? "That code isn't valid." : null,
    };
    if (!key || quoteOnly) return NextResponse.json({ demo: !key, ...quote });
    const pi = await new Stripe(key).paymentIntents.create({
      amount: Math.round(order.total * 100),
      currency: "usd",
      automatic_payment_methods: { enabled: true },
      metadata: { items: order.lines.map((l) => `${l.book.id}:${l.qty}`).join(","), promo: promo?.code ?? "" },
    });
    return NextResponse.json({ clientSecret: pi.client_secret, ...quote });
  } catch {
    return NextResponse.json({ error: "Could not start payment" }, { status: 500 });
  }
}
