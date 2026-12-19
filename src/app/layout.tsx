import "./globals.css";
import type { Metadata } from "next";
import Script from "next/script";
import { Suspense } from "react";
import { Playfair_Display, Montserrat } from "next/font/google";
import { BOOKS } from "@/data/books";
import PageTracker from "@/components/PageTracker";

const display = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", weight: ["500","600","700","800"] });
const sans = Montserrat({ subsets: ["latin"], variable: "--font-montserrat", weight: ["400","500","600","700"] });

const SITE_URL = "https://mindora.premium-product.com";
const META_PIXEL_ID =
  process.env.NEXT_PUBLIC_META_PIXEL_ID || "30056262167298949";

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
      <head>
        <Script id="meta-pixel-base" strategy="afterInteractive">
          {`
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${META_PIXEL_ID}');
            fbq('track', 'PageView');
          `}
        </Script>
      </head>
      <body suppressHydrationWarning className={`${display.variable} ${sans.variable}`}>
        <noscript>
          <img
            height="1"
            width="1"
            style={{ display: "none" }}
            src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`}
            alt=""
          />
        </noscript>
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