import "./globals.css";
import { Fraunces, Instrument_Sans } from "next/font/google";

const display = Fraunces({ subsets: ["latin"], variable: "--font-fraunces" });
const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument" });

export const metadata = {
  title: "MINDORA BOOKS | Printable PDF books",
  description: "Coloring, cooking, story and puzzle books. Instant PDF download, print unlimited copies.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html suppressHydrationWarning lang="en">
      <body suppressHydrationWarning className={`${display.variable} ${sans.variable}`}>{children}</body>
    </html>
  );
}
