"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BOOKS, type Book } from "@/data/books";
import { priceOrder } from "@/lib/pricing";
import Book3D from "./Book3D";
import Flipbook from "./Flipbook";
import Checkout from "./Checkout";

const TABS = ["All", "Coloring", "Puzzles", "Activities", "Reading", "Cooking"] as const;

function autoCategory(b: Book): (typeof TABS)[number] {
  const text = `${b.title} ${b.subtitle} ${b.description}`.toLowerCase();
  if (/\b(cook|cookbook|recipe|recipes|kitchen|baking|meal|chef)\b/.test(text)) return "Cooking";
  if (/\b(activity book|activity bundle|screen-free|quest|scavenger|crafts)\b/.test(text)) return "Activities";
  if (/\b(puzzle|puzzles|word search|sudoku|crossword|brain game|riddle|trivia)\b/.test(text)) return "Puzzles";
  if (/\b(coloring|colouring|mandala|tracing)\b/.test(text)) return "Coloring";
  return "Reading";
}

const reveal = { initial: { opacity: 0, y: 24 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: "-60px" }, transition: { duration: 0.6 } };

const FAQ = [
  ["How fast do I get my PDF?", "Right away. Your download page unlocks the moment payment succeeds."],
  ["Can I print it at home?", "Yes. Print as many copies as you like for personal and classroom use."],
  ["Does it work on an iPad?", "Yes. Open the PDF in GoodNotes, Notability or any PDF app and use an Apple Pencil."],
  ["What if something goes wrong?", "Email us at support@premium-product.com within 14 days if a file won't open or isn't as described, and we'll refund you."],
];

const HOW = [
  { t: "Print at home", d: 'Every book is laid out for US Letter (8.5" x 11"). Print unlimited copies for your family or classroom.',
    art: <svg viewBox="0 0 120 90" fill="none" strokeWidth="2" strokeLinejoin="round"><rect x="30" y="8" width="60" height="30" rx="3" fill="#fff" stroke="#111827" /><rect x="12" y="34" width="96" height="36" rx="8" fill="#F3E3CE" stroke="#111827" /><rect x="28" y="58" width="64" height="26" rx="3" fill="#fff" stroke="#C2410C" /><path d="M38 68h44M38 75h30" stroke="#C2410C" strokeLinecap="round" /></svg> },
  { t: "Use on iPad or any tablet", d: "Open the PDF in GoodNotes, Notability or Apple Books, then color, solve or read with an Apple Pencil.",
    art: <svg viewBox="0 0 120 90" fill="none" strokeWidth="2" strokeLinejoin="round"><rect x="22" y="6" width="76" height="78" rx="9" fill="#fff" stroke="#111827" /><circle cx="60" cy="42" r="18" fill="#F3E3CE" stroke="#C2410C" /><circle cx="60" cy="42" r="8" stroke="#C2410C" /><path d="M96 18l10 52" stroke="#D97706" strokeWidth="4" strokeLinecap="round" /></svg> },
];

const REVIEWS = [
  ["Sarah M.", "The coloring pages print crisply and look amazing. It's my favorite way to unwind in the evening."],
  ["Daniel K.", "The Focused Mind gave me practical systems I actually use every day. Clear, structured, zero fluff."],
  ["Priya R.", "The 3D flip preview sold me. I bought two books for my kids and the 15% bundle discount applied automatically."],
];

const LEGAL: Record<string, { title: string; body: string }> = {
  refund: {
    title: "Refund Policy",
    body: "Because our products are instant-download digital PDFs, all sales are generally final once downloaded. However, if a file fails to open, is corrupted, or isn't as described, email support@premium-product.com within 14 days of purchase with your order details and we will fix it or issue a full refund.",
  },
  privacy: {
    title: "Privacy Policy",
    body: "We only collect the information needed to process your order and deliver your digital books (such as your email address). Payments are securely processed by Stripe—we never see or store your card details. We never sell or share your personal data with third parties.",
  },
  terms: {
    title: "Terms of Service",
    body: "All MINDORA BOOKS PDFs are licensed for personal, family, or single-classroom use. You may print unlimited copies for yourself, your children, or your students. Reselling, redistributing, or uploading our PDF files to public websites is strictly prohibited.",
  },
};

export default function Store() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("All");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [open, setOpen] = useState<Book | null>(null);
  const [rate, setRate] = useState(0);
  const [legal, setLegal] = useState<string | null>(null);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("book");
    if (id) {
      const found = BOOKS.find((b) => b.id === id);
      if (found) setOpen(found);
    }
  }, []);

  const selectBook = (book: Book | null) => {
    setOpen(book);
    const url = new URL(window.location.href);
    if (book) url.searchParams.set("book", book.id);
    else url.searchParams.delete("book");
    window.history.replaceState({}, "", url.toString());
  };

  const setQty = (id: string, q: number) => setCart((c) => { const n = { ...c }; if (q <= 0) delete n[id]; else n[id] = Math.min(q, 10); return n; });
  const add = (id: string) => setQty(id, (cart[id] ?? 0) + 1);
  const items = Object.entries(cart).map(([id, qty]) => ({ id, qty }));
  const order = priceOrder(items, rate);
  const visibleTabs = TABS.filter((t) => t === "All" || BOOKS.some((b) => autoCategory(b) === t));
  const list = BOOKS.filter((b) => tab === "All" || autoCategory(b) === tab);
  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  const buyNow = (id: string) => { if (!cart[id]) setQty(id, 1); jump("checkout"); };

  return (
    <main>
      <div className="bg-ink px-4 py-2 text-center text-xs text-ivory">Instant PDF Download • Buy 2+ Books: Save 15% Today + Unlock 20% OFF Your Next Order!</div>
      <header className="glass sticky top-0 z-30 border-x-0 border-t-0">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
          <a href="#" className="flex items-center gap-2.5" aria-label="MINDORA BOOKS home">
            <img src="/logo.jpg" alt="MINDORA BOOKS" className="h-10 w-10 rounded-xl border border-ink/10 object-cover shadow-sm" />
            <div className="leading-none">
              <span className="block font-display text-base sm:text-lg tracking-[.22em]">MINDORA <span className="text-terra">BOOKS</span></span>
              <span className="mt-0.5 block text-[9px] tracking-[.24em] text-ink/55">THINK · RELAX · DISCOVER</span>
            </div>
          </a>
          <nav className="flex gap-5 text-sm"><a href="#catalog">Shop</a><a href="#faq">FAQ</a><a href="#checkout">Cart ({order.count})</a></nav>
        </div>
      </header>

      <section className="mx
