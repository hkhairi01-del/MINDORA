import "./globals.css";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Fraunces, Instrument_Sans } from "next/font/google";
import { BOOKS } from "@/data/books";
import PageTracker from "@/components/PageTracker";

const display = Fraunces({ subsets: ["latin"], variable: "--font-fraunces" });
const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument" });

const SITE_URL = "https://mindora.premium-product.com";

const BASE_KEYWORDS = [
  "MINDORA BOOKS",
  "printable PDF books",
  "digital coloring books",
  "printable activity books for kids",
  "large print puzzle books",
  "instant download PDF books",
];

const ALL_KEYWORDS = Array.from(
  new Set([
    ...BASE_KEYWORDS,
    ...BOOKS.flatMap((b) => b.keywords ?? []),
  ])
);

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "MINDORA BOOKS | Printable PDF books",
    template: "%s | MINDORA BOOKS",
  },
  description:
    "Coloring, cooking, story and puzzle books. Instant PDF download, print unlimited copies.",
  keywords: ALL_KEYWORDS,
  other: {
    "p:domain_verify": "f747de3b4befe2743438badb1f9fddc9",
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "MINDORA BOOKS",
    title: "MINDORA BOOKS | Printable PDF books",
    description:
      "Coloring, cooking, story and puzzle books. Instant PDF download, print unlimited copies.",
    images: [
      {
        url: "/logo.jpg",
        width: 1200,
        height: 630,
        alt: "MINDORA BOOKS — Printable PDF books",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "MINDORA BOOKS | Printable PDF books",
    description:
      "Coloring, cooking, story and puzzle books. Instant PDF download, print unlimited copies.",
    images: ["/logo.jpg"],
  },
};

const catalogJsonLd = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "MINDORA BOOKS Printable PDF Catalog",
  url: SITE_URL,
  itemListElement: BOOKS.map((book, index) => ({
    "@type": "ListItem",
    position: index + 1,
    item: {
      "@type": "Book",
      name: book.title,
      description: book.description,
      image: `${SITE_URL}${book.coverImage}`,
      url: `${SITE_URL}/?book=${encodeURIComponent(book.id)}`,
      numberOfPages: book.pagesCount,
      bookFormat: "https://schema.org/EBook",
      ...(book.keywords && book.keywords.length > 0
        ? { keywords: book.keywords.join(", ") }
        : {}),
      offers: {
        "@type": "Offer",
        price: book.price,
        priceCurrency: "USD",
        availability: "https://schema.org/InStock",
      },
    },
  })),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html suppressHydrationWarning lang="en">
      <body suppressHydrationWarning className={`${display.variable} ${sans.variable}`}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(catalogJsonLd) }}
        />
        <Suspense fallback={null}>
          <PageTracker />
        </Suspense>
        {children}
      </body>
    </html>
  );
}