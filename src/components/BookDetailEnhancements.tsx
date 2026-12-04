"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import type { Book } from "@/data/books";

const SITE = "https://mindora.premium-product.com";

export default function BookDetailEnhancements({
  book,
  allBooks,
}: {
  book: Book;
  allBooks: Book[];
}) {
  const [copied, setCopied] = useState(false);
  const [checkoutTracked, setCheckoutTracked] = useState(false);

  const bookUrl = `${SITE}/book/${book.id}`;
  const coverUrl = book.coverImage.startsWith("http")
    ? book.coverImage
    : `${SITE}${book.coverImage}`;

  const pinDescription = encodeURIComponent(
    `${book.title} — ${
      book.subtitle || `${book.category} printable PDF book`
    } formatted for US Letter (8.5" x 11"). Instant PDF download on MINDORA BOOKS.`
  );
  const pinterestHref = `https://www.pinterest.com/pin/create/button/?url=${encodeURIComponent(
    bookUrl
  )}&media=${encodeURIComponent(coverUrl)}&description=${pinDescription}`;

  const relatedBooks = useMemo(() => {
    const others = allBooks.filter((b) => b.id !== book.id);
    const sameCategory = others.filter(
      (b) => b.category?.toLowerCase() === book.category?.toLowerCase()
    );
    const rest = others.filter(
      (b) => b.category?.toLowerCase() !== book.category?.toLowerCase()
    );
    return [...sameCategory, ...rest].slice(0, 3);
  }, [allBooks, book.id, book.category]);

  function handleCopyLink() {
    navigator.clipboard?.writeText(bookUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function handleCheckoutClick() {
    setCheckoutTracked(true);
    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event: "checkout_click",
        path: `/book/${book.id}`,
        bookId: book.id,
      }),
      keepalive: true,
    }).catch(() => {});
    setTimeout(() => setCheckoutTracked(false), 2000);
  }

  return (
    <div className="mx-auto mt-8 max-w-2xl space-y-8 px-4 pb-14">
      <div className="rounded-3xl border border-black/10 bg-white/85 p-5 shadow-sm">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2.5">
            <span className="text-2xl font-bold">${book.price}</span>
            {book.originalPrice > book.price && (
              <span className="text-sm text-black/45 line-through">
                ${book.originalPrice}
              </span>
            )}
          </div>
          <span className="text-xs font-medium text-black/60">
            {book.pagesCount} pages · {book.category}
          </span>
        </div>

        <p className="mt-2 text-xs font-medium text-black/75">
          US Letter (8.5&quot; × 11&quot;) · Instant PDF Download · Print at Home or Use on iPad
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCheckoutClick}
            className="rounded-full bg-black px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
          >
            {checkoutTracked ? "Checkout Click Recorded ✓" : `Get Instant PDF — $${book.price}`}
          </button>

          <a
            href={pinterestHref}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-black/15 bg-white px-4 py-2.5 text-xs font-semibold text-black transition hover:bg-black/5"
          >
            Pin to Pinterest
          </a>

          <button
            type="button"
            onClick={handleCopyLink}
            className="rounded-full border border-black/15 bg-white px-4 py-2.5 text-xs font-semibold text-black transition hover:bg-black/5"
          >
            {copied ? "Link Copied ✓" : "Copy Link"}
          </button>
        </div>
      </div>

      {relatedBooks.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold">You May Also Like</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {relatedBooks.map((item) => (
              <Link
                key={item.id}
                href={`/book/${item.id}`}
                className="group rounded-2xl border border-black/10 bg-white/85 p-3 transition hover:border-black/25"
              >
                <img
                  src={item.coverImage}
                  alt={item.title}
                  className="h-36 w-full rounded-xl object-cover"
                />
                <p className="mt-2.5 line-clamp-1 text-sm font-semibold group-hover:underline">
                  {item.title}
                </p>
                <p className="mt-0.5 text-xs text-black/60">
                  ${item.price} · {item.category}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}