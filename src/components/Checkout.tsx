"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  ExpressCheckoutElement,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { priceOrder, type CartItem } from "@/lib/pricing";

const pk = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
const stripePromise = pk ? loadStripe(pk) : null;
const META_PIXEL_ID =
  process.env.NEXT_PUBLIC_META_PIXEL_ID || "30056262167298949";
const money = (n: number) => `$${n.toFixed(2)}`;
const inp =
  "w-full min-w-0 rounded-xl border border-ink/15 bg-white/80 px-4 py-3 outline-none focus:border-gold";
type Buyer = { name: string; email: string };
type CheckoutMeta = {
  value: number;
  currency: "USD";
  contentIds: string[];
  numItems: number;
};

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

function trackInitiateCheckout(meta: CheckoutMeta) {
  if (typeof window === "undefined") return;
  if (typeof window.fbq === "function") {
    window.fbq("track", "InitiateCheckout", {
      value: meta.value,
      currency: meta.currency,
      content_type: "product",
      content_ids: meta.contentIds,
      num_items: meta.numItems,
    });
  }
}

function trackFunnel(event: "payment_form_shown" | "pay_clicked" | "payment_error") {
  fetch("/api/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ event, path: "/" }),
    keepalive: true,
  }).catch(() => {});
}

const Row = ({
  l,
  v,
  big,
  hot,
}: {
  l: string;
  v: string;
  big?: boolean;
  hot?: boolean;
}) => (
  <div
    className={`flex justify-between gap-2 ${
      big ? "mt-2 border-t border-ink/10 pt-2 text-lg font-semibold" : ""
    } ${hot ? "text-terra" : ""}`}
  >
    <span>{l}</span>
    <span className="shrink-0">{v}</span>
  </div>
);

function StripePay({
  buyer,
  total,
  checkoutMeta,
}: {
  buyer: Buyer;
  total: number;
  checkoutMeta: CheckoutMeta;
}) {
  const stripe = useStripe(),
    elements = useElements(),
    router = useRouter();
  const [busy, setBusy] = useState(false),
    [err, setErr] = useState("");
  const [expressAvailable, setExpressAvailable] = useState(false);
  const firedRef = useRef(false);

  useEffect(() => {
    trackFunnel("payment_form_shown");
  }, []);

  async function confirm() {
    if (!stripe || !elements) return;
    if (!firedRef.current) {
      firedRef.current = true;
      trackInitiateCheckout(checkoutMeta);
    }
    trackFunnel("pay_clicked");
    setBusy(true);
    setErr("");
    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: "if_required",
      confirmParams: {
        return_url: `${location.origin}/download`,
        ...(buyer.email ? { receipt_email: buyer.email } : {}),
        payment_method_data: {
          billing_details: {
            ...(buyer.name ? { name: buyer.name } : {}),
            ...(buyer.email ? { email: buyer.email } : {}),
          },
        },
      },
    });
    if (error) {
      firedRef.current = false;
      trackFunnel("payment_error");
      setErr(error.message ?? "Payment failed. Check your details and try again.");
      setBusy(false);
    } else if (paymentIntent?.status === "succeeded") {
      router.push(`/download?payment_intent=${paymentIntent.id}`);
    }
  }

  async function pay(e: React.FormEvent) {
    e.preventDefault();
    await confirm();
  }

  return (
    <form onSubmit={pay} className="w-full min-w-0 space-y-4">
      <div className={expressAvailable ? "" : "hidden"}>
        <ExpressCheckoutElement
          options={{
            buttonType: { applePay: "buy", googlePay: "buy" },
            paymentMethods: { applePay: "auto", googlePay: "auto" },
          }}
          onReady={({ availablePaymentMethods }) =>
            setExpressAvailable(Boolean(availablePaymentMethods))
          }
          onConfirm={() => void confirm()}
          onCancel={() => setBusy(false)}
        />
        {expressAvailable && (
          <p className="my-3 text-center text-xs text-ink/50">or pay by card</p>
        )}
      </div>
      <PaymentElement
        options={{
          fields: { billingDetails: { name: "never", email: "never" } },
          wallets: { applePay: "auto", googlePay: "auto" },
        }}
      />
      {err && (
        <p role="alert" className="text-sm text-terra">
          {err}
        </p>
      )}
      <button
        className="btn w-full"
        disabled={!stripe || busy || !buyer.email}
      >
        {busy ? "Processing…" : `Pay ${money(total)}`}
      </button>
    </form>
  );
}

function DemoPay({
  buyer,
  total,
  spec,
  code,
  checkoutMeta,
}: {
  buyer: Buyer;
  total: number;
  spec: string;
  code: string;
  checkoutMeta: CheckoutMeta;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        trackInitiateCheckout(checkoutMeta);
        setBusy(true);
        setTimeout(
          () =>
            router.push(
              `/download?payment_intent=demo_${Date.now()}&items=${encodeURIComponent(
                spec
              )}&promo=${encodeURIComponent(code)}`
            ),
          900
        );
      }}
    >
      <p className="text-sm font-medium text-terra">Demo mode: no real charge</p>
      <input
        className={inp}
        defaultValue="4242 4242 4242 4242"
        aria-label="Card number"
      />
      <div className="grid grid-cols-2 gap-3">
        <input className={inp} defaultValue="12 / 34" aria-label="Expiry" />
        <input className={inp} defaultValue="123" aria-label="CVC" />
      </div>
      <button className="btn w-full" disabled={busy || !buyer.email}>
        {busy ? "Processing…" : `Pay ${money(total)}`}
      </button>
    </form>
  );
}

export default function Checkout({
  items,
  setQty,
  onRate,
  view: _view = "books",
}: {
  items: CartItem[];
  setQty: (id: string, q: number) => void;
  onRate: (rate: number) => void;
  view?: "books" | "crochet";
}) {
  const [promo, setPromo] = useState<{ code: string; percent: number } | null>(null); // validated by the server
  const [promoInput, setPromoInput] = useState(""),
    [applied, setApplied] = useState(""),
    [promoErr, setPromoErr] = useState("");
  const order = priceOrder(items, promo ? promo.percent / 100 : 0);
  const spec = items.map((i) => `${i.id}:${i.qty}`).join(",");
  const [buyer, setBuyer] = useState<Buyer>({ name: "", email: "" });
  const [secret, setSecret] = useState<string | null>(null);
  const [demo, setDemo] = useState(!pk);

  const checkoutMeta: CheckoutMeta = {
    value: Number(order.total || 0),
    currency: "USD",
    contentIds: items.map((i) => i.id),
    numItems: order.count,
  };

  useEffect(() => {
    // server re-prices the cart (bundle + promo) and creates a fresh PaymentIntent
    if (!order.count) {
      setSecret(null);
      return;
    }
    let live = true;
    setSecret(null);
    fetch("/api/create-payment-intent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items, promo: applied, quoteOnly: !pk }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (!live) return;
        setPromo(d.promo ?? null);
        onRate((d.promo?.percent ?? 0) / 100);
        setPromoErr(d.promoError ?? "");
        if (d.demo || !pk) setDemo(true);
        else {
          setDemo(false);
          setSecret(d.clientSecret ?? null);
        }
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [spec, applied]);

  if (!order.count)
    return (
      <p className="py-10 text-center text-ink/60">
        Your cart is empty. Add an item above to check out.
      </p>
    );

  return (
    <div className="grid w-full gap-6 lg:grid-cols-2">
      <div className="min-w-0 space-y-3">
        {order.lines.map(({ book, qty }) => (
          <div
            key={book.id}
            className="flex flex-wrap items-center gap-3 rounded-2xl bg-white/70 p-3"
          >
            <img
              src={book.coverImage}
              alt=""
              className="h-16 w-12 shrink-0 rounded object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{book.title}</p>
              <p className="text-sm text-ink/60">{money(book.price)}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                aria-label="Fewer"
                onClick={() => setQty(book.id, qty - 1)}
                className="size-8 rounded-full border border-ink/20"
              >
                −
              </button>
              <span className="w-4 text-center">{qty}</span>
              <button
                aria-label="More"
                onClick={() => setQty(book.id, qty + 1)}
                className="size-8 rounded-full border border-ink/20"
              >
                +
              </button>
              <button
                onClick={() => setQty(book.id, 0)}
                className="ml-1 text-xs font-medium text-terra"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
        <div className="space-y-1 rounded-2xl bg-white/70 p-4 text-sm">
          <Row l="Subtotal" v={money(order.subtotal)} />
          {order.bundle > 0 && (
            <Row l="Bundle discount (15%)" v={`−${money(order.bundle)}`} hot />
          )}
          {promo && (
            <Row
              l={`Promo ${promo.code} (${promo.percent}% off)`}
              v={`−${money(order.promo)}`}
              hot
            />
          )}
          <Row l="Total" v={money(order.total)} big />
        </div>
        <details className="rounded-2xl bg-white/70 p-4">
          <summary className="cursor-pointer text-sm font-medium text-ink/70">
            Have a promo code?
          </summary>
        <form
          className="mt-3 flex w-full gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setApplied(promoInput.trim());
          }}
        >
          <input
            className={`${inp} flex-1`}
            placeholder="Promo code"
            value={promoInput}
            onChange={(e) => setPromoInput(e.target.value)}
            aria-label="Promo code"
          />
          <button className="btn shrink-0 !px-5">Apply</button>
        </form>
        {promoErr && (
          <p role="alert" className="mt-2 text-sm text-terra">
            {promoErr}
          </p>
        )}
        </details>
      </div>
      <div
        id="pay"
        className="glass min-w-0 scroll-mt-20 space-y-3 rounded-3xl p-4 sm:p-5"
      >
        <input
          className={inp}
          placeholder="Full name (optional)"
          autoComplete="name"
          value={buyer.name}
          onChange={(e) => setBuyer({ ...buyer, name: e.target.value })}
        />
        <input
          className={inp}
          placeholder="Email for your receipt"
          type="email"
          autoComplete="email"
          value={buyer.email}
          onChange={(e) => setBuyer({ ...buyer, email: e.target.value })}
        />
        <p className="text-center text-xs font-medium text-ink/60">
          Instant PDF download · Secure payment by Stripe · 14-day guarantee
        </p>
        {demo ? (
          <DemoPay
            buyer={buyer}
            total={order.total}
            spec={spec}
            code={promo?.code ?? ""}
            checkoutMeta={checkoutMeta}
          />
        ) : secret && stripePromise ? (
          <Elements
            key={secret}
            stripe={stripePromise}
            options={{
              clientSecret: secret,
              appearance: { variables: { colorPrimary: "#5C0E1E" } },
            }}
          >
            <StripePay
              buyer={buyer}
              total={order.total}
              checkoutMeta={checkoutMeta}
            />
          </Elements>
        ) : (
          <p className="py-6 text-center text-ink/60">Loading secure payment…</p>
        )}
      </div>
    </div>
  );
}