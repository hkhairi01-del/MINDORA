"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";

type Bit = { x: number; c: string; d: number; r: number };

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

export default function ThankYou() {
  const [bits, setBits] = useState<Bit[]>([]);
  const [order, setOrder] = useState<any>(null);
  const [sessionId, setSessionId] = useState("");
  const [bookId, setBookId] = useState("");
  const [name, setName] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);
  const [revMsg, setRevMsg] = useState<{ ok?: boolean; text: string } | null>(null);
  const purchaseTracked = useRef(false);

  useEffect(() => {
    const colors = ["#D97706", "#C2410C", "#111827", "#F59E0B"];
    setBits(
      Array.from({ length: 50 }, () => ({
        x: Math.random() * 100,
        c: colors[Math.floor(Math.random() * 4)],
        d: 2.5 + Math.random() * 2.5,
        r: Math.random() * 720,
      }))
    );

    const params = new URLSearchParams(window.location.search);
    const sid = params.get("session_id") || "";
    setSessionId(sid);

    fetch(`/api/verify-payment${window.location.search}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        setOrder(data);
        if (data?.books?.[0]?.id) setBookId(data.books[0].id);

        if (
          data &&
          data.total !== undefined &&
          data.total !== null &&
          !purchaseTracked.current
        ) {
          purchaseTracked.current = true;
          const totalAmount = Number(data.total);
          const contentIds = Array.isArray(data.books)
            ? data.books.map((b: any) => b.id).filter(Boolean)
            : [];

          if (typeof window.fbq === "function" && !Number.isNaN(totalAmount)) {
            window.fbq(
              "track",
              "Purchase",
              {
                value: totalAmount,
                currency: "USD",
                content_type: "product",
                content_ids: contentIds,
                num_items: Array.isArray(data.books)
                  ? data.books.reduce((acc: number, b: any) => acc + Number(b.qty || 1), 0)
                  : 1,
              },
              sid ? { eventID: sid } : undefined
            );
          }
        }
      })
      .catch(() => {});
  }, []);

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setRevMsg(null);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, bookId, name, rating, comment }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit review.");
      setRevMsg({ ok: true, text: "Thank you! Your verified review is now live on the store." });
      setComment("");
    } catch (err: unknown) {
      setRevMsg({ text: err instanceof Error ? err.message : "Error" });
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-5 py-16 text-center">
      {bits.map((b, i) => (
        <motion.span
          key={i}
          aria-hidden
          className="pointer-events-none fixed top-0 h-3 w-2 rounded-sm"
          style={{ left: `${b.x}%`, background: b.c }}
          initial={{ y: -20, opacity: 1 }}
          animate={{ y: "105vh", rotate: b.r, opacity: 0.9 }}
          transition={{ duration: b.d, ease: "easeIn" }}
        />
      ))}
      <div className="glass w-full max-w-lg rounded-3xl p-8">
        <h1 className="font-display text-4xl">Thank you!</h1>
        <p className="mt-3 text-ink/70">
          {order?.emailed
            ? "Your order is complete. We've emailed your download links."
            : "Your order is complete."}
        </p>
        {order?.books && (
          <div className="mt-6 rounded-2xl bg-white/70 p-4 text-left text-sm">
            {order.books.map((b: any) => (
              <div key={b.id} className="flex justify-between py-1">
                <span>
                  {b.title} × {b.qty}
                </span>
              </div>
            ))}
            <div className="mt-2 flex justify-between border-t border-ink/10 pt-2 font-semibold">
              <span>Total paid</span>
              <span>${Number(order.total).toFixed(2)}</span>
            </div>
          </div>
        )}

        {sessionId && order?.books?.length > 0 && (
          <form
            onSubmit={submitReview}
            className="mt-6 rounded-2xl border border-ink/10 bg-white/80 p-5 text-left"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-terra">
              Verified Buyer Review
            </p>
            <p className="mt-0.5 text-xs text-ink/70">
              Loved your purchase? Share a quick review!
            </p>

            {order.books.length > 1 && (
              <select
                value={bookId}
                onChange={(e) => setBookId(e.target.value)}
                className="mt-3 w-full rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm"
              >
                {order.books.map((b: any) => (
                  <option key={b.id} value={b.id}>
                    {b.title}
                  </option>
                ))}
              </select>
            )}

            <div className="mt-3 flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setRating(s)}
                  className={`text-2xl ${s <= rating ? "text-amber-500" : "text-ink/20"}`}
                >
                  ★
                </button>
              ))}
            </div>

            <input
              required
              placeholder="Your name (e.g. Sarah M.)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-3 w-full rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm outline-none focus:border-gold"
            />
            <textarea
              required
              rows={3}
              placeholder="What did you like about this book?"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="mt-2 w-full rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm outline-none focus:border-gold"
            />

            {revMsg && (
              <p
                className={`mt-2 text-xs font-medium ${
                  revMsg.ok ? "text-green-700" : "text-red-700"
                }`}
              >
                {revMsg.text}
              </p>
            )}

            <button
              type="submit"
              disabled={sending}
              className="mt-3 w-full rounded-xl bg-ink px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-terra disabled:opacity-50"
            >
              {sending ? "Submitting..." : "Submit Verified Review"}
            </button>
          </form>
        )}

        <div className="mt-6 rounded-2xl border border-dashed border-gold p-5">
          <p className="text-sm text-ink/70">Your next order is 20% off with code</p>
          <p className="mt-1 font-display text-3xl tracking-widest text-terra">MINDORA20</p>
        </div>
        <Link href="/" className="btn mt-8">
          Back to the store
        </Link>
      </div>
    </main>
  );
}