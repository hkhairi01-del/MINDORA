import "./globals.css";
import type { Metadata } from "next";
import Script from "next/script";
import { Suspense } from "react";
import { Playfair_Display, Montserrat } from "next/font/google";
import { BOOKS } from "@/data/books";
import PageTracker from "@/components/PageTracker";
import { digitalShippingDetails, merchantReturnPolicy } from "@/lib/product-schema";

const display = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", weight: ["500","600","700","800"] });
const sans = Montserrat({ subsets: ["latin"], variable: "--font-montserrat", weight: ["400","500","600","700"] });

const SITE_URL = "https://mindora.premium-product.com";
const META_PIXEL_ID =
  process.env.NEXT_PUBLIC_META_PIXEL_ID || "30056262167298949";

const BASE_KEYWORDS = [
  "MindoraCraft",
  "MINDORA BOOKS",
  "crochet patterns PDF",
  "amigurumi crochet pattern",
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

const SITE_TITLE = "Crochet Patterns & Printable PDF Books | MindoraCraft";
const SITE_DESCRIPTION =
  "Original crochet pattern PDFs from MindoraCraft plus printable coloring, puzzle and kids activity books from MINDORA BOOKS. Instant PDF download, print at home or use on your tablet.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: "%s | MindoraCraft",
  },
  description: SITE_DESCRIPTION,
  keywords: ALL_KEYWORDS,
  alternates: { canonical: SITE_URL },
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "MINDORA", statusBarStyle: "default" },
  icons: { apple: [{ url: "/api/icon?size=180", sizes: "180x180", type: "image/png" }] },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  // Google Search Console HTML-tag verification: set the code Google gives
  // you as NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION in Vercel, then redeploy.
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } }
    : {}),
  other: {
    "p:domain_verify": "f747de3b4befe2743438badb1f9fddc9",
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "MindoraCraft",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: "/logo.jpg",
        width: 1200,
        height: 630,
        alt: "MindoraCraft — Crochet patterns & printable PDF books",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/logo.jpg"],
  },
};

const catalogJsonLd = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "MindoraCraft Crochet Patterns & Printable PDF Books",
  url: SITE_URL,
  itemListElement: BOOKS.map((book, index) => ({
    "@type": "ListItem",
    position: index + 1,
    item: {
      "@type": "Product",
      name: book.title,
      description: book.description,
      image: book.coverImage.startsWith("http") ? book.coverImage : `${SITE_URL}${book.coverImage}`,
      url: `${SITE_URL}/book/${encodeURIComponent(book.id)}`,
      sku: book.id,
      category: book.category,
      brand: { "@type": "Brand", name: book.category === "Crochet" ? "MindoraCraft" : "MINDORA BOOKS" },
      ...(book.keywords && book.keywords.length > 0
        ? { keywords: book.keywords.join(", ") }
        : {}),
      offers: {
        "@type": "Offer",
        url: `${SITE_URL}/book/${encodeURIComponent(book.id)}`,
        price: book.price.toFixed(2),
        priceCurrency: "USD",
        availability: "https://schema.org/InStock",
        hasMerchantReturnPolicy: merchantReturnPolicy,
        shippingDetails: digitalShippingDetails,
      },
    },
  })),
};

// Organization + WebSite identity. No SearchAction: the store has no
// search UI or search query parameter (only ?buy= / ?book=), so claiming
// one would point Google at a URL that does not search anything.
// Logo/socials/email are the ones already shown in the site footer.
const siteJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "MindoraCraft",
      alternateName: "MINDORA BOOKS",
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/brand/mindoracraft-logo.svg`,
        width: 512,
        height: 512,
      },
      email: "mindoracraft@premium-product.com",
      sameAs: [
        "https://www.facebook.com/Mindoracraft",
        "https://www.instagram.com/mindoracraft_",
        "https://www.tiktok.com/@mindoracraft",
        "https://www.pinterest.com/mindoracraftt",
      ],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: "MindoraCraft",
      alternateName: "MINDORA BOOKS",
      url: SITE_URL,
      inLanguage: "en",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
  ],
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
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd) }}
        />
        <Suspense fallback={null}>
          <PageTracker />
        </Suspense>
        {children}
      </body>
    </html>
  );
}