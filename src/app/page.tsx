import type { Metadata } from "next";
import Store from "@/components/Store";
import { BOOKS } from "@/data/books";

const SITE_URL = "https://mindora.premium-product.com";

export const metadata: Metadata = {
  title: { absolute: "Crochet Patterns & Printable PDF Books | MindoraCraft" },
  description:
    "Shop original MindoraCraft crochet pattern PDFs (cute amigurumi & seasonal makes) and MINDORA BOOKS printable coloring, puzzle and kids activity books. Instant PDF download.",
  alternates: { canonical: SITE_URL },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "MindoraCraft",
    title: "Crochet Patterns & Printable PDF Books | MindoraCraft",
    description:
      "Original crochet pattern PDFs plus printable coloring, puzzle and kids activity books. Instant PDF download.",
    images: [{ url: "/logo.jpg", width: 1200, height: 630, alt: "MindoraCraft — Crochet patterns & printable PDF books" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Crochet Patterns & Printable PDF Books | MindoraCraft",
    description:
      "Original crochet pattern PDFs plus printable coloring, puzzle and kids activity books. Instant PDF download.",
    images: ["/logo.jpg"],
  },
};

export default function Page() {
  return (
    <>
      <Store />
      {/* Server-rendered catalog links: the crochet view is client-side, so
          without this Google sees no internal link to crochet products. */}
      <nav aria-label="All products" className="mx-auto max-w-5xl px-4 pb-12">
        <h2 className="font-display text-2xl font-bold text-burgundy">Shop All Crochet Patterns &amp; PDF Books</h2>
        <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          {BOOKS.map((b) => (
            <li key={b.id}>
              <a className="text-black/75 underline-offset-4 hover:text-burgundy hover:underline" href={`/book/${b.id}`}>
                {b.title} — {b.category} PDF, ${b.price.toFixed(2)}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
