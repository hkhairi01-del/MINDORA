"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";

type Bit = { x: number; c: string; d: number; r: number };

export default function ThankYou() {
  const [bits, setBits] = useState<Bit[]>([]);
  const [order, setOrder] = useState<any>(null);
  useEffect(() => {
    const colors = ["#D97706", "#C2410C", "#111827", "#F59E0B"];
    setBits(Array.from({ length: 50 }, () => ({ x: Math.random() * 100, c: colors[Math.floor(Math.random() * 4)], d: 2.5 + Math.random() * 2.5, r: Math.random() * 720 })));
    fetch(`/api/verify-payment${location.search}`).then((r) => (r.ok ? r.json() : null)).then(setOrder).catch(() => {});
  }, []);
  return (
    <main className="grid min-h-screen place-items-center px-5 py-16 text-center">
      {bits.map((b, i) => (
        <motion.span key={i} aria-hidden className="pointer-events-none fixed top-0 h-3 w-2 rounded-sm" style={{ left: `${b.x}%`, background: b.c }}
          initial={{ y: -20, opacity: 1 }} animate={{ y: "105vh", rotate: b.r, opacity: 0.9 }} transition={{ duration: b.d, ease: "easeIn" }} />
      ))}
      <div className="glass w-full max-w-lg rounded-3xl p-8">
        <h1 className="font-display text-4xl">Thank you!</h1>
        <p className="mt-3 text-ink/70">{order?.emailed ? "Your order is complete. We've emailed your download links." : "Your order is complete."}</p>
        {order?.books && (
          <div className="mt-6 rounded-2xl bg-white/70 p-4 text-left text-sm">
            {order.books.map((b: any) => <div key={b.id} className="flex justify-between py-1"><span>{b.title} × {b.qty}</span></div>)}
            <div className="mt-2 flex justify-between border-t border-ink/10 pt-2 font-semibold"><span>Total paid</span><span>${Number(order.total).toFixed(2)}</span></div>
          </div>
        )}
        <div className="mt-6 rounded-2xl border border-dashed border-gold p-5">
          <p className="text-sm text-ink/70">Your next order is 20% off with code</p>
          <p className="mt-1 font-display text-3xl tracking-widest text-terra">MINDORA20</p>
        </div>
        <Link href="/" className="btn mt-8">Back to the store</Link>
      </div>
    </main>
  );
}
