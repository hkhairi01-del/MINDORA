import "./globals.css";
import type { Metadata } from "next";
import { Fraunces, Instrument_Sans } from "next/font/google";

const display = Fraunces({ subsets: ["latin"], variable: "--font-fraunces" });
const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument" });

const SITE_URL = "https://mindora.premium-product.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "MINDORA BOOKS | Printable PDF books",
    template: "%s | MINDORA BOOKS",
  },
  description:
    "Coloring, cooking, story and puzzle books. Instant PDF download, print unlimited copies.",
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html suppressHydrationWarning lang="en">
      <body suppressHydrationWarning className={`${display.variable} ${sans.variable}`}>
        {children}
      </body>
    </html>
  );
}