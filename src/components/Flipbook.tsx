"use client";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import type { Book } from "@/data/books";
import { paperFlip, sound } from "@/lib/sound";

type Review = { id: string; name: string; rating: number; comment: string; date: string };

const Face = ({ src, side }: { src: string; side: "front" | "back" }) => (
  <div className="absolute inset-0 bg-[#FFFDF8]" style={{
    backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden",
    transform: side === "back" ? "rotateY(180deg)" : undefined,
    backgroundImage: src ? `url("${src}")` : undefined, backgroundSize: "cover", backgroundPosition: "center",
    boxShadow: "0 2px 8px rgba(0,0,0,.2)" }}>
    <div className="absolute inset-0" style={{ background: `linear-gradient(${side === "front" ? "to right" : "to left"},rgba(0,0,0,.28),transparent 14%,transparent 90%,rgba(255,255,255,.28))` }} />
  </div>
);

export default function Flipbook({ book, onClose, onAdd }: { book: Book; onClose: () => void; onAdd: () => void }) {
  const pp = book.previewPages;
  const interiorSheets = Math.ceil(pp.length / 2);
  const sheets: [string, string][] = [[book.coverImage, ""]];

  for (let i = 0; i < interiorSheets; i++) {
    const front = pp[2 * i] ?? "";
    const back = pp[2 * i + 1] ?? "";
    sheets.push([front, back]);
  }

  if (book.backCoverImage) {
    if (pp.length % 2 === 1 && sheets.length > 1) {
      sheets[sheets.length - 1][1] = book.backCoverImage;
    } else {
      sheets.push(["", book.backCoverImage]);
    }
  }

  const N = sheets.length;
  const [f, setF] = useState(0);
  const fr = useRef(0);
  const [muted, setMuted] = useState(sound.muted);

  const [sampleEmail, setSampleEmail] = useState("");
  const [sampleSending, setSampleSending] = useState(false);
  const [sampleStatus, setSampleStatus] = useState<{ ok?: boolean; text: string } | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);

  useEffect(() => {
    fetch(`/api/reviews?bookId=${encodeURIComponent(book.id)}`)
      .then((r) => (r.ok ? r.json() : { reviews: [] }))
      .then((d) => setReviews(Array.isArray(d.reviews) ? d.reviews : []))
      .catch(() => {});
  }, [book.id]);

  const go = (d: number) => {
    const n = Math.max(0, Math.min(N, fr.current + d));
    if (n === fr.current) return;
    fr.current = n; setF(n);
    if (!sound.muted) paperFlip();
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); if (e.key === "Escape") onClose(); };
    addEventListener("keydown", h);
    return () => removeEventListener("keydown", h);
  }, [onClose]);

  async function sendSample(e: React.FormEvent) {
    e.preventDefault();
    setSampleSending(true);
    setSampleStatus(null);
    try {
      const origin = typeof window !== "undefined" ? window.location.origin : "https://mindora.premium-product.com";
      const previewHref = pp[0] ? (/^https?:/.test(pp[0]) ? pp[0] : `${origin}${pp[0]}`) : `${origin}/?book=${encodeURIComponent(book.id)}`;
      const res = await fetch("/api/free-sample", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: sampleEmail, bookTitle: book.title, sampleUrl: previewHref }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not send sample.");
      setSampleStatus({ ok: true, text: "Sent! Check your inbox for your free sample pages + 20% off code MINDORA20." });
      setSampleEmail("");
    } catch (err: unknown) {
      setSampleStatus({ text: err instanceof Error ? err.message : "Error sending sample." });
    } finally {
      setSampleSending(false);
    }
  }

  const label = f === 0 ? "Cover" : f === N ? (book.backCoverImage ? "Back Cover" : "End of preview") : f === 1 ? "Page 1" : `Pages ${2 * f - 2}–${2 * f - 1}`;
  const arrow = "size-10 rounded-full border border-ink/20 transition hover:bg-ink hover:text-white disabled:opacity-30";

  return (
    <motion.div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-ink/70 p-3 backdrop-blur-sm"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div role="dialog" aria-label={`${book.title} preview`} className="glass w-full max-w-3xl rounded-3xl p-4 text-center sm:p-6"
        style={{ background: "#FAF8F5" }} initial={{ scale: 0.92, y: 20 }} animate={{ scale: 1, y: 0 }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between text-left">
          <div><h3 className="font-display text-xl">{book.title}</h3><p className="text-sm text-ink/60">{book.subtitle}</p></div>
          <div className="flex items-center gap-1">
            <button onClick={() => { sound.muted = !sound.muted; setMuted(sound.muted); }} aria-pressed={muted} className="rounded-full border border-ink/20 px-3 py-1 text-sm">{muted ? "🔇 Unmute" : "🔊 Mute"}</button>
            <button onClick={onClose} aria-label="Close preview" className="px-2 text-2xl leading-none">×</button>
          </div>
        </div>
        <motion.div className="relative mx-auto my-8 touch-pan-y select-none" style={{ width: "min(84vw,680px)", aspectRatio: "800/520", perspective: 2000 }}
          onPanEnd={(_, i) => { if (i.offset.x < -40) go(1); else if (i.offset.x > 40) go(-1); }}>
          <motion.div className="absolute inset-0" style={{ transformStyle: "preserve-3d" }}
            animate={{ x: f === 0 ? "-25%" : f === N ? "25%" : "0%" }} transition={{ type: "spring", stiffness: 60, damping: 16 }}>
            {sheets.map(([front, back], k) => (
              <motion.div key={k} className="absolute left-1/2 top-0 h-full w-1/2"
                style={{ transformOrigin: "left center", transformStyle: "preserve-3d", zIndex: k < f ? k : N - k }}
                initial={false} animate={{ rotateY: k < f ? -180 : 0 }} transition={{ type: "spring", stiffness: 55, damping: 14, mass: 1.1 }}>
                <Face src={front} side="front" />
                <Face src={back} side="back" />
              </motion.div>
            ))}
          </motion.div>
          <button aria-label="Previous page" className="absolute left-0 top-0 z-[60] h-full w-1/4 cursor-w-resize" onClick={() => go(-1)} />
          <button aria-label="Next page" className="absolute right-0 top-0 z-[60] h-full w-1/4 cursor-e-resize" onClick={() => go(1)} />
        </motion.div>
        <div className="flex items-center justify-center gap-4 text-sm">
          <button className={arrow} onClick={() => go(-1)} disabled={f === 0} aria-label="Previous">←</button>
          <span className="min-w-36 font-medium">{label}</span>
          <button className={arrow} onClick={() => go(1)} disabled={f === N} aria-label="Next">→</button>
        </div>
        <button className="btn mt-6 w-full sm:w-auto" onClick={() => { onAdd(); onClose(); }}>Add to Cart — ${book.price}</button>

        <form onSubmit={sendSample} className="mx-auto mt-6 max-w-md rounded-2xl border border-ink/10 bg-white/80 p-4 text-left">
          <p className="text-xs font-semibold uppercase tracking-wider text-terra">Free Sample Pages</p>
          <p className="mt-0.5 text-xs text-ink/70">Get free sample pages for <b>{book.title}</b> + 20% off code <b>MINDORA20</b>.</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input type="email" required value={sampleEmail} onChange={(e) => setSampleEmail(e.target.value)} placeholder="you@example.com"
              className="flex-1 rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm outline-none focus:border-gold" />
            <button type="submit" disabled={sampleSending} className="rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-white transition hover:bg-terra disabled:opacity-50">
              {sampleSending ? "Sending..." : "Send Free Sample"}
            </button>
          </div>
          {sampleStatus && (
            <p className={`mt-2 text-xs font-medium ${sampleStatus.ok ? "text-green-700" : "text-red-700"}`}>{sampleStatus.text}</p>
          )}
        </form>

        {reviews.length > 0 && (
          <div className="mx-auto mt-6 max-w-md space-y-3 text-left">
            <p className="text-xs font-semibold uppercase tracking-wider text-terra">Verified Buyer Reviews ({reviews.length})</p>
            {reviews.map((r) => (
              <div key={r.id} className="rounded-2xl border border-ink/10 bg-white/80 p-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-ink">{r.name} <span className="ml-1 rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-medium text-green-800">Verified</span></span>
                  <span className="text-amber-500">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
                </div>
                <p className="mt-1.5 text-ink/80">{r.comment}</p>
              </div>
            ))}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}