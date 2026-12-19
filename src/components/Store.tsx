"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { AnimatePresence, motion } from "framer-motion";
import { BOOKS, type Book } from "@/data/books";
import { priceOrder } from "@/lib/pricing";
import { CROCHET_CATEGORY, isCrochetCategory, normalizeCategory, sameCategory, uniqueCategories } from "@/lib/categories";
import Book3D from "./Book3D";
import BooksArchiveHero from "./BooksArchiveHero";
import CrochetScrollFilm from "./CrochetScrollFilm";
import LuxuryThread, { YarnBallMark } from "./LuxuryThread";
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

function getCategory(b: Book): string {
  return normalizeCategory(b.category, "Reading");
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
const FAQ_BOOKS = [
  ["How fast do I get my PDF?", "Right away. Your download page unlocks the moment payment succeeds."],
  ["Can I print it at home?", "Yes. Print as many copies as you like for personal and classroom use."],
  ["Does it work on an iPad?", "Yes. Open the PDF in GoodNotes, Notability or any PDF app and use an Apple Pencil."],
  ["What if something goes wrong?", "Email support@premium-product.com within 14 days if a file won't open or isn't as described, and we'll refund you."],
];
const FAQ_CROCHET = [
  ["How do I receive my crochet pattern?", "Crochet patterns are digital PDF downloads. When a pattern is available and your payment succeeds, your download page unlocks right away — no physical item is shipped."],
  ["What skill level do I need?", "Each pattern listing states its skill level before you buy, so you can check whether it suits you. If you are unsure, email us and we will help you decide."],
  ["What materials do I need?", "The materials list (yarn, hook size and notions) is shown on each pattern listing. Materials are not included with the digital pattern."],
  ["Can I print the pattern or use it on iPad?", "Yes. Print the PDF at home for personal use, or open it on an iPad or tablet in any PDF app and tick off rows as you go."],
  ["What if I get stuck or the file will not open?", "Email mindoracraft@premium-product.com and we will help. If a file will not open, is damaged, or is not as described, contact us within 14 days and we will fix it or refund you."],
];
const HOW = [
  { t: "Print at home", d: 'Every book is laid out for US Letter (8.5" x 11"). Print unlimited copies for your family or classroom.',
    art: <svg viewBox="0 0 120 90" fill="none" strokeWidth="2" strokeLinejoin="round"><rect x="30" y="8" width="60" height="30" rx="3" fill="#fff" stroke="#2B211C" /><rect x="12" y="34" width="96" height="36" rx="8" fill="#F3E3CE" stroke="#2B211C" /><rect x="28" y="58" width="64" height="26" rx="3" fill="#fff" stroke="#5C0E1E" /><path d="M38 68h44M38 75h30" stroke="#5C0E1E" strokeLinecap="round" /></svg> },
  { t: "Use on iPad or any tablet", d: "Open the PDF in GoodNotes, Notability or Apple Books, then color, solve or read with an Apple Pencil.",
    art: <svg viewBox="0 0 120 90" fill="none" strokeWidth="2" strokeLinejoin="round"><rect x="22" y="6" width="76" height="78" rx="9" fill="#fff" stroke="#2B211C" /><circle cx="60" cy="42" r="18" fill="#F3E3CE" stroke="#5C0E1E" /><circle cx="60" cy="42" r="8" stroke="#5C0E1E" /><path d="M96 18l10 52" stroke="#B08A4F" strokeWidth="4" strokeLinecap="round" /></svg> },
];
const REVIEWS = [
  ["Sarah M.", "The coloring pages print super crisply and my kids loved the activity bundle. Zero screen time all weekend!"],
  ["Daniel K.", "The Focused Mind is practical with zero fluff. I've already started using the daily focus blocks and shutdown ritual."],
  ["Priya R.", "The 3D flip preview sold me. I grabbed two books and the 15% bundle discount applied automatically at checkout."],
];

export default function Store() {
  const [view, setView] = useState<"books" | "crochet">("books");
  const [tab, setTab] = useState<string>("All");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [open, setOpen] = useState<Book | null>(null);
  const [legal, setLegal] = useState<string | null>(null);
  const [rate, setRate] = useState(0);

  // Filter chips are derived from the actual listings, so any category
  // Hamza adds from the admin panel appears here automatically.
  const bookCategories = useMemo(
    () => uniqueCategories(BOOKS.filter((b) => !isCrochetCategory(b.category)).map(getCategory)),
    []
  );
  const visibleTabs = useMemo(() => ["All", ...bookCategories], [bookCategories]);
  const crochetBooks = useMemo(() => BOOKS.filter((b) => isCrochetCategory(b.category)), []);

  useEffect(() => {
    if (window.location.hash === "#crochet") setView("crochet");
    const params = new URLSearchParams(window.location.search);
    const buyId = params.get("buy");
    if (buyId) {
      const buyBook = BOOKS.find((b) => b.id === buyId);
      if (buyBook) {
        if (isCrochetCategory(buyBook.category)) setView("crochet");
        setCart((c) => ({ ...c, [buyBook.id]: c[buyBook.id] ?? 1 }));
        trackPixel("AddToCart", { content_name: buyBook.title, content_ids: [buyBook.id], content_type: "product", value: buyBook.price, currency: "USD" });
        trackPixel("InitiateCheckout", { value: buyBook.price, currency: "USD", num_items: 1, content_ids: [buyBook.id] });
        const url = new URL(window.location.href);
        url.searchParams.delete("buy");
        url.hash = "checkout";
        window.history.replaceState({}, "", url.toString());
        setTimeout(() => document.getElementById("checkout")?.scrollIntoView({ behavior: "smooth", block: "start" }), 400);
      }
    }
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

  // Mask-slide reveals for the luxury sections below the heroes.
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-lux-reveal]"));
    if (!els.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      els.forEach((el) => el.classList.add("lux-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("lux-in"); io.unobserve(e.target); } }),
      { rootMargin: "0px 0px -60px 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [view, tab]);

  const selectBook = (book: Book | null) => {
    setOpen(book);
    const url = new URL(window.location.href);
    if (book) url.searchParams.set("book", book.id);
    else url.searchParams.delete("book");
    window.history.replaceState({}, "", url.toString());
  };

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
  const list =
    view === "crochet"
      ? crochetBooks
      : BOOKS.filter((b) => !isCrochetCategory(b.category) && (tab === "All" || sameCategory(getCategory(b), tab)));

  const goView = (next: "books" | "crochet") => {
    setView(next);
    if (next === "books") setTab("All");
    window.history.replaceState({}, "", next === "crochet" ? "#crochet" : "#books");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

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

      <div className="bg-burgundy px-4 py-2 text-center text-xs font-medium tracking-wide text-ivory">{view === "crochet" ? "MindoraCraft Crochet Patterns • Original Digital Downloads" : "Instant PDF Download • Buy 2+ Books: Save 15% Today + Unlock 20% OFF Your Next Order!"}</div>
      <header className="glass sticky top-0 z-30 border-x-0 border-t-0">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3">
          <a href="#" onClick={(e) => { e.preventDefault(); goView("books"); }} className="flex min-w-0 items-center gap-3" aria-label="MindoraCraft home">
            <img src="/brand/mindoracraft-logo.svg" alt="MindoraCraft logo" className="h-11 w-11 shrink-0 rounded-full border border-gold/50 object-cover shadow-sm" />
            <span className="leading-tight">
              <span className="block whitespace-nowrap font-display text-xl font-bold tracking-wide text-burgundy sm:text-2xl">Mindora<span className="text-gold">Craft</span></span>
              <span className="block whitespace-nowrap text-[10px] font-medium uppercase tracking-[.18em] text-ink/55">Crochet patterns &amp; creative books</span>
            </span>
          </a>
          <nav aria-label="Main menu" className="flex w-full items-center justify-between gap-4 border-t border-gold/25 pt-2 text-sm font-medium sm:ml-auto sm:w-auto sm:justify-end sm:gap-6 sm:border-t-0 sm:pt-0">
            <button type="button" onClick={() => goView("books")} aria-current={view === "books" ? "page" : undefined} className={view === "books" ? "whitespace-nowrap font-bold text-burgundy underline decoration-gold decoration-2 underline-offset-4" : "whitespace-nowrap hover:text-burgundy"}>Books</button>
            <button type="button" onClick={() => goView("crochet")} aria-current={view === "crochet" ? "page" : undefined} className={view === "crochet" ? "whitespace-nowrap font-bold text-burgundy underline decoration-gold decoration-2 underline-offset-4" : "whitespace-nowrap hover:text-burgundy"}>Crochet</button>
            <button type="button" onClick={() => document.getElementById("faq")?.scrollIntoView({ behavior: "smooth" })} className="whitespace-nowrap hover:text-burgundy">FAQ</button>
            <a href="#checkout" className="whitespace-nowrap hover:text-burgundy" onClick={() => trackPixel("InitiateCheckout", { value: Number(order.total.toFixed(2)), currency: "USD", num_items: order.count })}>Cart ({order.count})</a>
          </nav>
        </div>
      </header>

      {view === "books" ? (
      <section aria-label="MindoraCraft Books">
        {/* Same BOOKS source as the catalog below: admin-added books are
            committed into src/data/books.ts, so they appear in this hero
            shelf (arc, caption, ruler) automatically, non-crochet only. */}
        <BooksArchiveHero
          books={BOOKS.filter((b) => !isCrochetCategory(b.category))}
          onOpen={(b) => selectBook(b)}
        />
        <div className="marquee overflow-hidden bg-burgundy" aria-hidden>
          <div className="lux-stitch-band" />
          <div className="marquee-track flex w-max gap-10 whitespace-nowrap py-3 font-display text-sm font-semibold uppercase tracking-[.25em] text-cream">
            {Array.from({ length: 2 }).map((_, k) => (
              <span key={k} className="flex gap-10">{["Colouring", "Puzzles", "Kids Activities", "Reading", "Instant PDF", "Print at Home", "MindoraCraft"].map((w) => <span key={w}>{w} <span className="text-gold">✦</span></span>)}</span>
            ))}
          </div>
          <div className="lux-stitch-band" />
        </div>
      </section>
      ) : (
      <section aria-label="MindoraCraft Crochet">
        {/* Scroll-film hero, crochet only. Same crochet list as the catalog
            below, so admin-added patterns appear here automatically. */}
        <CrochetScrollFilm
          books={crochetBooks}
          onBrowse={() => document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" })}
          onOpen={(b) => selectBook(b)}
        />
        <div className="marquee overflow-hidden bg-burgundy" aria-hidden>
          <div className="lux-stitch-band" />
          <div className="marquee-track flex w-max gap-10 whitespace-nowrap py-3 font-display text-sm font-semibold uppercase tracking-[.25em] text-cream">
            {Array.from({ length: 2 }).map((_, k) => (
              <span key={k} className="flex gap-10">{["Crochet", "Amigurumi", "Patterns", "Seasonal Makes", "Digital Downloads", "MindoraCraft"].map((w) => <span key={w}>{w} <span className="text-gold">✦</span></span>)}</span>
            ))}
          </div>
          <div className="lux-stitch-band" />
        </div>
      </section>
      )}

      <div className="lux-paper lux-halftone relative overflow-hidden">
        <LuxuryThread />
      {(view === "books" || crochetBooks.length > 0) && (
      <section id="catalog" className="relative mx-auto max-w-6xl scroll-mt-16 px-5 py-14 sm:py-20" style={{ zIndex: 1 }}>
        <div data-lux-reveal className="lux-reveal">
        <p className="lux-eyebrow"><YarnBallMark className="h-7 w-7 shrink-0" />{view === "crochet" ? "MindoraCraft crochet" : "Shop the library"}</p>
        <h2 className="lux-title mt-3">{view === "crochet" ? "Crochet patterns." : "The library."}</h2>
        <p className="mt-3 max-w-xl leading-relaxed text-ink/75">{view === "crochet" ? "Original crochet pattern books and digital downloads from MindoraCraft." : "Colouring, puzzles, activities and reading — every category added from the admin panel appears here automatically."}</p>
        <div className="lux-ruler mt-6" aria-hidden />
        {view === "books" && (
          <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Book categories">
            {visibleTabs.map((t) => (
              <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
                className="lux-chip">{t}</button>
            ))}
          </div>
        )}
        <motion.div key={`${view}-${tab}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((b) => (
            <div key={b.id} className="lux-card flex flex-col items-center p-7 pl-9">
              <div className="lux-cover relative z-[1] mb-8 mt-2"><Book3D book={b} w={150} onClick={() => selectBook(b)} /></div>
              <p className="relative z-[1] text-[11px] font-bold uppercase tracking-[.28em] text-[#7A1628]">{getCategory(b)}</p>
              <Link href={`/book/${b.id}`} className="relative z-[1] transition hover:text-terra">
                <h3 className="mt-1 font-display text-[1.35rem] font-bold leading-snug text-burgundy">{b.title}</h3>
              </Link>
              <p className="relative z-[1] mt-1 text-sm leading-relaxed text-ink/70">{b.subtitle}</p>
              <p className="relative z-[1] mt-2 text-[11px] font-semibold uppercase tracking-[.18em] text-ink/60">{b.format} · {b.pagesCount} pages</p>
              <p className="relative z-[1] mt-3"><span className="font-display text-2xl font-bold text-burgundy">${b.price}</span> <s className="text-sm text-ink/55">${b.originalPrice}</s></p>
              <div className="relative z-[1] mt-5 grid w-full gap-2">
                <div className="flex gap-2">
                  <button onClick={() => add(b.id)} className="lux-btn flex-1 border border-burgundy/50 bg-white/70 text-burgundy hover:bg-burgundy hover:text-ivory">Add to Cart</button>
                  <button onClick={() => buyNow(b.id)} className="lux-btn flex-1 bg-burgundy text-ivory shadow-lg shadow-burgundy/25 hover:bg-[#7A1628]">Get Instant PDF</button>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => selectBook(b)} className="lux-btn flex-1 border border-gold bg-transparent text-ink hover:bg-gold hover:text-white">Flip Inside</button>
                  <Link href={`/book/${b.id}`} className="lux-btn border border-ink/25 px-4 text-ink/80 hover:border-burgundy hover:text-burgundy">Details</Link>
                </div>
              </div>
            </div>
          ))}
        </motion.div>
        {list.length === 0 && (
          <div className="lux-panel mt-8 p-8 text-center">
            <YarnBallMark className="mx-auto h-10 w-10" />
            <p className="relative z-[1] mt-3 font-display text-xl font-bold text-burgundy">Nothing on this shelf yet.</p>
            <p className="relative z-[1] mt-1 text-sm text-ink/70">New pieces are being prepared with care — please check back soon.</p>
          </div>
        )}
        </div>
      </section>
      )}

      {view === "books" && (
      <>
      <section className="relative mx-auto max-w-6xl px-5 py-14" style={{ zIndex: 1 }}>
        <div data-lux-reveal className="lux-reveal">
        <p className="lux-eyebrow"><YarnBallMark className="h-7 w-7 shrink-0" />How it works</p>
        <h2 className="lux-title mt-3">Print at home, or use on iPad.</h2>
        <p className="mt-3 max-w-xl leading-relaxed text-ink/75">One purchase, two ways to enjoy every MINDORA BOOKS PDF.</p>
        <div className="lux-ruler mt-6" aria-hidden />
        </div>
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {HOW.map((h) => (
            <motion.div key={h.t} {...reveal} className="lux-panel flex items-center gap-6 p-7">
              <div className="w-28 shrink-0">{h.art}</div>
              <div className="relative z-[1]"><h3 className="font-display text-xl font-bold text-burgundy">{h.t}</h3><p className="mt-1 text-sm leading-relaxed text-ink/75">{h.d}</p></div>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="relative mx-auto max-w-6xl px-5 py-14" style={{ zIndex: 1 }}>
        <div data-lux-reveal className="lux-reveal">
        <p className="lux-eyebrow"><YarnBallMark className="h-7 w-7 shrink-0" />From our readers</p>
        <h2 className="lux-title mt-3">Readers say.</h2>
        <div className="lux-ruler mt-6" aria-hidden />
        </div>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {REVIEWS.map(([n, t]) => <motion.figure key={n} {...reveal} className="lux-panel p-7"><p aria-hidden className="relative z-[1] font-display text-4xl leading-none text-gold">&ldquo;</p><blockquote className="relative z-[1] mt-1 leading-relaxed text-ink/85">{t}</blockquote><div className="gold-rule relative z-[1] my-4" aria-hidden /><figcaption className="relative z-[1] text-sm font-bold uppercase tracking-[.14em] text-burgundy">{n}</figcaption></motion.figure>)}
        </div>
      </section>

      </>
      )}

      <section id="faq" className="lux-faq relative mx-auto max-w-3xl scroll-mt-16 px-5 py-14 sm:py-20" style={{ zIndex: 1 }} aria-label={view === "crochet" ? "Crochet FAQ" : "Books FAQ"}>
        <div data-lux-reveal className="lux-reveal">
        <p className="lux-eyebrow"><YarnBallMark className="h-7 w-7 shrink-0" />{view === "crochet" ? "MindoraCraft Crochet" : "MindoraCraft Books"}</p>
        <h2 className="lux-title mt-3">{view === "crochet" ? "Crochet questions." : "Quick answers."}</h2>
        <div className="lux-ruler mt-6" aria-hidden />
        </div>
        <div className="mt-4">
          {(view === "crochet" ? FAQ_CROCHET : FAQ_BOOKS).map(([q, a]) => <details key={q} className="py-2"><summary>{q}</summary><p className="pb-4 leading-relaxed text-ink/75">{a}</p></details>)}
        </div>
      </section>
      </div>

      <section id="checkout" className="mx-auto max-w-6xl scroll-mt-16 px-5 py-16">
        <h2 className="mb-6 font-display text-3xl">Your cart</h2>
        <Checkout items={items} setQty={setQty} onRate={setRate} view={view} />
      </section>

      <footer className="lux-footer px-5 pb-24 pt-14 text-center text-sm md:pb-12">
        <div className="lux-stitch-band relative z-[1] mx-auto mb-10 max-w-3xl" aria-hidden />
        <img src="/brand/mindoracraft-logo.svg" alt="MindoraCraft logo" className="relative z-[1] mx-auto mb-4 h-20 w-20 rounded-full border-2 border-gold object-cover shadow-2xl" />
        <p className="relative z-[1] font-display text-2xl font-bold tracking-[.14em] text-cream">MindoraCraft</p>
        <p className="relative z-[1] mt-1 text-[11px] font-semibold tracking-[.28em] text-gold">CROCHET PATTERNS &amp; CREATIVE BOOKS</p>
        <nav aria-label="MindoraCraft social media" className="relative z-[1] mt-7 flex flex-wrap justify-center gap-2 text-xs font-semibold">
          {[["Facebook", "https://www.facebook.com/Mindoracraft"], ["Instagram", "https://www.instagram.com/mindoracraft_"], ["TikTok", "https://www.tiktok.com/@mindoracraft"], ["Pinterest", "https://www.pinterest.com/mindoracraftt"], ["Email", "mailto:mindoracraft@premium-product.com"]].map(([label, href]) => (
            <a key={label} href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="lux-btn relative z-[1] border border-gold/70 bg-white/5 px-5 text-cream hover:bg-gold hover:text-burgundy">{label}</a>
          ))}
        </nav>
        <p className="relative z-[1] mt-6 text-sm text-cream/85">Need help? <a href="mailto:support@premium-product.com" className="font-semibold text-gold underline underline-offset-4 hover:text-cream">support@premium-product.com</a></p>
        <div className="relative z-[1] mt-5 flex flex-wrap justify-center gap-5 text-xs font-semibold text-cream/85">
          <button onClick={() => setLegal("refund")} className="min-h-11 underline underline-offset-4 hover:text-gold">Refund Policy</button>
          <button onClick={() => setLegal("privacy")} className="min-h-11 underline underline-offset-4 hover:text-gold">Privacy Policy</button>
          <button onClick={() => setLegal("terms")} className="min-h-11 underline underline-offset-4 hover:text-gold">Terms of Service</button>
        </div>
        <div className="lux-ruler relative z-[1] mx-auto mt-8 max-w-3xl opacity-70" aria-hidden />
        <p className="relative z-[1] mt-5 text-[11px] font-semibold tracking-[.22em] text-cream/70">© {new Date().getFullYear()} MINDORA BOOKS — THINK · RELAX · DISCOVER</p>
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
            <div><p className="text-xs text-ink/60">{order.count} {order.count === 1 ? "item" : "items"}</p><p className="text-lg font-semibold">${order.total.toFixed(2)}</p></div>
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