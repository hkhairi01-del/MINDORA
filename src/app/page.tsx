import type { Metadata } from "next";
import Store from "@/components/Store";
import { BOOKS } from "@/data/books";
import { FAQ_BOOKS } from "@/lib/faq";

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

// FAQPage schema for the FAQ actually rendered on this page. The default
// (server-rendered) view shows the Books FAQ; the Crochet FAQ only appears
// after switching to the #crochet view, so it is deliberately not claimed
// here. Copy is shared with Store.tsx via src/lib/faq.ts.
const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ_BOOKS.map(([question, answer]) => ({
    "@type": "Question",
    name: question,
    acceptedAnswer: { "@type": "Answer", text: answer },
  })),
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <Store />
      {/* Server-rendered catalog links: the crochet view is client-side, so
          without this Google sees no internal link to crochet products. */}
      <nav aria-label="All products" className="sr-only">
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
