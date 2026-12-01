"use client";
import { useEffect, useState } from "react";
import Script from "next/script";
import { AnimatePresence, motion } from "framer-motion";
import { BOOKS, type Book } from "@/data/books";
import { priceOrder } from "@/lib/pricing";
import Book3D from "./Book3D";
import Flipbook from "./Flipbook";
import Checkout from "./Checkout";

const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "";

type FbqFn = (...args: unknown[]) => void;

function trackPixel(eventName: string, params?: Record<string, unknown>) {
  if (typeof window === "undefined" || !PIXEL_ID) return;
  const fbq = (window as unknown as { fbq?: FbqFn }).fbq;
  if (typeof fbq === "function") {
    if (params) fbq("track", eventName, params);
    else fbq("track", eventName);
  }
}

const TABS = ["All", "Coloring", "Puzzles", "Activities", "Reading", "Cooking"] as const;

function autoCategory(b: Book): (typeof TABS)[number] {
  const text = `${b.title} ${b.subtitle} ${b.description}`.toLowerCase();
  if (/\b(cook|cookbook|recipe|recipes|kitchen|baking|meal|chef)\b/.test(text)) return "Cooking";
  if (/\b(activity book|activity bundle|screen-free|quest|scavenger|crafts)\b/.test(text)) return "Activities";
  if (/\b(puzzle|puzzles|word search|sudoku|crossword|brain game|riddle|trivia)\b/.test(text)) return "Puzzles";
  if (/\b(coloring|colouring|mandala|tracing)\b/.test(text)) return "Coloring";
  return "Reading";
}

const LEGAL: Record<string, { title: string; body: string }> = {
  refund: {
    title: "Refund Policy",
    body: "Because our books are instant digital PDF downloads, all sales are generally final once the file is downloaded. However, if a file will not open, is damaged, or is not as described, email support@premium-product.com within 14 days of purchase and we will fix it or issue a full refund.",
  },
  privacy: {
    title: "Privacy Policy",
    body: "We only collect the information needed to process your order and deliver your digital downloads. Payments are securely processed by Stripe—we never see or store your card details. We never sell or share your email address with third parties.",
  },
  terms: {
    title: "Terms of Service",
    body: "All MINDORA BOOKS digital PDFs are licensed for personal, family, and single-classroom use. You may print unlimited copies for your own use, but redistributing, reselling, or uploading the PDF files publicly is not permitted.",
  },
};

const reveal = { initial: { opacity: 0, y: 24 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: "-60px" }, transition: { duration: 0.6 } };
const FAQ = [
  ["How fast do I get my PDF?", "Right away. Your download page unlocks the moment payment succeeds."],
  ["Can I print it at home?", "Yes. Print as many copies as you like for personal and classroom use."],
  ["Does it work on an iPad?", "Yes. Open the PDF in GoodNotes, Notability or any PDF app and use an Apple Pencil."],
  ["What if something goes wrong?", "Email support@premium-product.com within 14 days if a file won't open or isn't as described, and we'll refund you."],
];
const HOW = [
  { t: "Print at home", d: 'Every book is laid out for US Letter (8.5" x 11"). Print unlimited copies for your family or classroom.',
    art: <svg viewBox="0 0 120 90" fill="none" strokeWidth="2" strokeLinejoin="round"><rect x="30" y="8" width="60" height="30" rx="3" fill="#fff" stroke="#111827" /><rect x="12" y="34" width="96" height="36" rx="8" fill="#F3E3CE" stroke="#111827" /><rect x="28" y="58" width="64" height="26" rx="3" fill="#fff" stroke="#C2410C" /><path d="M38 68h44M38 75h30" stroke="#C2410C" strokeLinecap="round" /></svg> },
  { t: "Use on iPad or any tablet", d: "Open the PDF in GoodNotes, Notability or Apple Books, then color, solve or read with an Apple Pencil.",
    art: <svg viewBox="0 0 120 90" fill="none" strokeWidth="2" strokeLinejoin="round"><rect x="22" y="6" width="76" height="78" rx="9" fill="#fff" stroke="#111827" /><circle cx="60" cy="42" r="18" fill="#F3E3CE" stroke="#C2410C" /><circle cx="60" cy="42" r="8" stroke="#C2410C" /><path d="M96 18l10 52" stroke="#D97706" strokeWidth="4" strokeLinecap="round" /></svg> },
];
const REVIEWS = [
  ["Sarah M.", "The coloring pages print super crisply and my kids loved the activity bundle. Zero screen time all weekend!"],
  ["Daniel K.", "The Focused Mind is practical with zero fluff. I've already started using the daily focus blocks and shutdown ritual."],
  ["Priya R.", "The 3D flip preview sold me. I grabbed two books and the 15% bundle discount applied automatically at checkout."],
];

export default function Store() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("All");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [open, setOpen] = useState<Book | null>(null);
  const [legal, setLegal] = useState<string | null>(null);
  const [rate, setRate] = useState(0);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("book");
    if (id) {
      const found = BOOKS.find((b) => b.id === id);
      if (found) setOpen(found);
    }
    const pi = params.get("payment_intent");
    const status = params.get("redirect_status");
    if (pi && (!status || status === "succeeded")) {
      const purchaseKey = `mindora_px_purchase_${pi}`;
      if (!sessionStorage.getItem(purchaseKey)) {
        sessionStorage.setItem(purchaseKey, "1");
        fetch(`/api/verify-payment?payment_intent=${encodeURIComponent(pi)}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => {
            if (d?.paid) {
              trackPixel("Purchase", {
                value: Number(d.total) || 0,
                currency: "USD",
                content_type: "product",
                contents: Array.isArray(d.books)
                  ? d.books.map((bk: { id: string; qty?: number }) => ({ id: bk.id, quantity: bk.qty ?? 1 }))
                  : [],
              });
            }
          })
          .catch(() => {});
      }
    }
  }, []);

  const selectBook = (book: Book | null) => {
    setOpen(book);
    const url = new URL(window.location.href);
    if (book) url.searchParams.set("book", book.id);
    else url.searchParams.delete("book");
    window.history.replaceState({}, "", url.toString());
  };

  const visibleTabs = TABS.filter((t) => t === "All" || BOOKS.some((b) => autoCategory(b) === t));
  const setQty = (id: string, q: number) => setCart((c) => { const n = { ...c }; if (q <= 0) delete n[id]; else n[id] = Math.min(q, 10); return n; });

  const add = (id: string) => {
    setQty(id, (cart[id] ?? 0) + 1);
    const book = BOOKS.find((b) => b.id === id);
    if (book) {
      trackPixel("AddToCart", {
        content_name: book.title,
        content_ids: [book.id],
        content_type: "product",
        value: book.price,
        currency: "USD",
      });
    }
  };

  const items = Object.entries(cart).map(([id, qty]) => ({ id, qty }));
  const order = priceOrder(items, rate);
  const list = BOOKS.filter((b) => tab === "All" || autoCategory(b) === tab);

  const neededForBundle = Math.max(0, 2 - order.count);
  const bundleUnlocked = order.count >= 2;
  const bundlePct = Math.min(100, Math.round((order.count / 2) * 100));

  const jump = (id: string) => {
    if (id === "checkout" || id === "pay") {
      trackPixel("InitiateCheckout", {
        value: Number(order.total.toFixed(2)),
        currency: "USD",
        num_items: order.count,
        content_ids: items.map((i) => i.id),
      });
    }
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const buyNow = (id: string) => {
    const book = BOOKS.find((b) => b.id === id);
    const nextQty = cart[id] ?? 1;
    if (!cart[id]) setQty(id, 1);
    if (book) {
      trackPixel("AddToCart", {
        content_name: book.title,
        content_ids: [book.id],
        content_type: "product",
        value: book.price,
        currency: "USD",
      });
      trackPixel("InitiateCheckout", {
        value: Number((book.price * nextQty).toFixed(2)),
        currency: "USD",
        num_items: nextQty,
        content_ids: [book.id],
      });
    }
    document.getElementById("checkout")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <main>
      {PIXEL_ID && (
        <>
          <Script id="meta-pixel" strategy="afterInteractive">
            {`!function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${PIXEL_ID}');
            fbq('track', 'PageView');`}
          </Script>
          <noscript>
            <img
              height="1"
              width="1"
              style={{ display: "none" }}
              src={`https://www.facebook.com/tr?id=${PIXEL_ID}&ev=PageView&noscript=1`}
              alt=""
            />
          </noscript>
        </>
      )}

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
          <nav className="flex gap-5 text-sm"><a href="#catalog">Shop</a><a href="#faq">FAQ</a><a href="#checkout" onClick={() => trackPixel("InitiateCheckout", { value: Number(order.total.toFixed(2)), currency: "USD", num_items: order.count })}>Cart ({order.count})</a></nav>
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:grid-cols-2">
        <motion.div {...reveal}>
          <h1 className="font-display text-4xl leading-tight sm:text-6xl">Books you can hold in minutes.</h1>
          <p className="mt-5 max-w-md text-ink/70">Thoughtfully crafted coloring, puzzle, kids activity, and practical reading PDF books. Flip inside in 3D, download in seconds, and print unlimited copies at home or use on your iPad.</p>
          <div className="mt-6 flex flex-wrap gap-2 text-sm">
            {["Instant PDF Download", "Print Unlimited Copies", "Secure Checkout"].map((t) => <span key={t} className="glass rounded-full px-3 py-1">✓ {t}</span>)}
          </div>
          <a href="#catalog" className="btn mt-8">Browse the collection</a>
        </motion.div>
        <div className="flex flex-col items-center gap-8 py-6">
          <Book3D book={BOOKS[0]} w={230} float onClick={() => selectBook(BOOKS[0])} />
          <p className="text-sm text-ink/60">Tap the book to flip inside</p>
        </div>
      </section>

      <section id="catalog" className="mx-auto max-w-6xl scroll-mt-16 px-5 py-12">
        <h2 className="font-display text-3xl">The collection</h2>
        <div className="mt-5 flex flex-wrap gap-2" role="tablist">
          {visibleTabs.map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
              className={`rounded-full border px-4 py-1.5 text-sm transition ${tab === t ? "border-ink bg-ink text-white" : "border-ink/20 hover:border-gold"}`}>{t}</button>
          ))}
        </div>
        <motion.div key={tab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((b) => (
            <div key={b.id} className="glass flex flex-col items-center rounded-3xl p-6 text-center transition hover:-translate-y-1">
              <div className="mb-8 mt-2"><Book3D book={b} w={150} onClick={() => selectBook(b)} /></div>
              <p className="text-xs text-terra">{autoCategory(b)}</p>
              <h3 className="font-display text-xl">{b.title}</h3>
              <p className="text-sm text-ink/60">{b.subtitle}</p>
              <p className="mt-1 text-xs text-ink/50">{b.format}, {b.pagesCount} pages</p>
              <p className="mt-3"><span className="text-xl font-semibold">${b.price}</span> <s className="text-sm text-ink/40">${b.originalPrice}</s></p>
              <div className="mt-4 grid w-full gap-2">
                <div className="flex gap-2">
                  <button onClick={() => add(b.id)} className="flex-1 rounded-full border border-gold py-2 text-sm text-terra transition hover:bg-gold hover:text-white">Add to Cart</button>
                  <button onClick={() => buyNow(b.id)} className="btn-gold flex-1 !px-3 !py-2 text-sm">Buy Now</button>
                </div>
                <button onClick={() => selectBook(b)} className="rounded-full border border-ink/25 py-2 text-sm transition hover:bg-ink hover:text-white">Flip Inside</button>
              </div>
            </div>
          ))}
        </motion.div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-12">
        <h2 className="font-display text-3xl">Print at home or use on iPad</h2>
        <p className="mt-2 max-w-xl text-ink/70">One purchase, two ways to enjoy every MINDORA BOOKS PDF.</p>
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {HOW.map((h) => (
            <motion.div key={h.t} {...reveal} className="glass flex items-center gap-6 rounded-3xl p-6">
              <div className="w-28 shrink-0">{h.art}</div>
              <div><h3 className="font-display text-xl">{h.t}</h3><p className="mt-1 text-sm text-ink/70">{h.d}</p></div>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-12">
        <h2 className="font-display text-3xl">Readers say</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {REVIEWS.map(([n, t]) => <motion.figure key={n} {...reveal} className="glass rounded-2xl p-5"><blockquote className="text-ink/80">{t}</blockquote><figcaption className="mt-3 text-sm font-medium">{n}</figcaption></motion.figure>)}
        </div>
      </section>

      <section id="faq" className="mx-auto max-w-3xl scroll-mt-16 px-5 py-12">
        <h2 className="font-display text-3xl">Quick answers</h2>
        <div className="mt-6 divide-y divide-ink/10">
          {FAQ.map(([q, a]) => <details key={q} className="py-4"><summary className="cursor-pointer font-medium">{q}</summary><p className="mt-2 text-ink/70">{a}</p></details>)}
        </div>
      </section>

      <section id="checkout" className="mx-auto max-w-6xl scroll-mt-16 px-5 py-16">
        <h2 className="mb-4 font-display text-3xl">Your cart</h2>
        <div className="glass mb-6 rounded-2xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-medium text-ink">
              {bundleUnlocked
                ? "✓ 15% Bundle Discount active on your order!"
                : neededForBundle === 2
                  ? "Add 2 books to unlock 15% OFF your bundle"
                  : "Add 1 more book to unlock 15% OFF your bundle"}
            </span>
            <span className="text-xs font-semibold text-terra">{bundlePct}%</span>
          </div>
          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-ink/10">
            <div className="h-full rounded-full bg-terra transition-all duration-300" style={{ width: `${bundlePct}%` }} />
          </div>
        </div>
        <Checkout items={items} setQty={setQty} onRate={setRate} />
      </section>

      <footer className="border-t border-ink/10 px-5 pb-24 pt-10 text-center text-sm text-ink/60 md:pb-10">
        <p className="font-display tracking-[.18em] text-ink">MINDORA BOOKS</p>
        <p className="mt-1 text-xs">Need help? <a href="mailto:support@premium-product.com" className="underline hover:text-terra">support@premium-product.com</a></p>
        <div className="mt-4 flex flex-wrap justify-center gap-4 text-xs">
          <button onClick={() => setLegal("refund")} className="hover:text-terra underline">Refund Policy</button>
          <button onClick={() => setLegal("privacy")} className="hover:text-terra underline">Privacy Policy</button>
          <button onClick={() => setLegal("terms")} className="hover:text-terra underline">Terms of Service</button>
        </div>
        <p className="mt-4 text-xs text-ink/45">© {new Date().getFullYear()} MINDORA BOOKS — THINK · RELAX · DISCOVER</p>
      </footer>

      <div className="hidden md:block">
        <AnimatePresence>
          {order.count > 0 && (
            <motion.a href="#checkout" onClick={() => trackPixel("InitiateCheckout", { value: Number(order.total.toFixed(2)), currency: "USD", num_items: order.count })}
              initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} className="btn fixed bottom-5 right-5 z-40 shadow-xl">
              Cart: {order.count} · ${order.total.toFixed(2)}
            </motion.a>
          )}
        </AnimatePresence>
      </div>
      <AnimatePresence>
        {order.count > 0 && (
          <motion.div initial={{ y: 90 }} animate={{ y: 0 }} exit={{ y: 90 }} style={{ paddingBottom: "calc(.75rem + env(safe-area-inset-bottom))" }}
            className="glass fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 px-4 pt-3 md:hidden">
            <div>
              <p className="text-xs text-ink/60">
                {order.count} {order.count === 1 ? "item" : "items"}{bundleUnlocked ? " · 15% OFF" : ""}
              </p>
              <p className="text-lg font-semibold">${order.total.toFixed(2)}</p>
            </div>
            <button onClick={() => jump("pay")} className="btn-gold">Checkout Now</button>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>{open && <Flipbook key={open.id} book={open} onClose={() => selectBook(null)} onAdd={() => add(open.id)} />}</AnimatePresence>
      <AnimatePresence>
        {legal && LEGAL[legal] && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setLegal(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-3xl bg-ivory p-6 text-left shadow-2xl">
              <h3 className="font-display text-2xl">{LEGAL[legal].title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-ink/75">{LEGAL[legal].body}</p>
              <button onClick={() => setLegal(null)} className="btn mt-6 w-full">Close</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}