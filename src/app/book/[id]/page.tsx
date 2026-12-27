import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BOOKS } from "@/data/books";
import Book3D from "@/components/Book3D";
import BookDetailEnhancements from "@/components/BookDetailEnhancements";
import { digitalShippingDetails, merchantReturnPolicy } from "@/lib/product-schema";

const SITE = "https://mindora.premium-product.com";

function metaDescription(book: (typeof BOOKS)[number]): string {
  const clean = book.description.replace(/\s+/g, " ").trim();
  const base = clean.length >= 80 ? clean : `${book.subtitle}. ${clean}`;
  if (base.length <= 160) return base;
  const cut = base.slice(0, 157);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

export function generateStaticParams() {
  return BOOKS.map((b) => ({ id: b.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const book = BOOKS.find((b) => b.id === id);
  if (!book) return { title: "Book Not Found | MINDORA BOOKS" };

  const url = `${SITE}/book/${book.id}`;
  const img = book.coverImage.startsWith("http") ? book.coverImage : `${SITE}${book.coverImage}`;

  const description = metaDescription(book);
  const brand = book.category === "Crochet" ? "MindoraCraft" : "MINDORA BOOKS";

  return {
    title: { absolute: `${book.title} | ${brand}` },
    description,
    keywords: book.keywords,
    alternates: { canonical: url },
    openGraph: {
      title: book.title,
      description,
      url,
      siteName: brand,
      type: "website",
      images: [{ url: img, alt: book.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: book.title,
      description,
      images: [img],
    },
    other: {
      "product:price:amount": book.price.toFixed(2),
      "product:price:currency": "USD",
      "product:availability": "in stock",
    },
  };
}

export default async function BookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const book = BOOKS.find((b) => b.id === id);
  if (!book) notFound();

  const img = book.coverImage.startsWith("http") ? book.coverImage : `${SITE}${book.coverImage}`;
  const brand = book.category === "Crochet" ? "MindoraCraft" : "MINDORA BOOKS";
  // Honest Product schema: real name/description/image/price only.
  // No aggregateRating/review — we have no verified reviews to publish.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: book.title,
    description: book.description.replace(/\s+/g, " ").trim(),
    image: [img],
    url: `${SITE}/book/${book.id}`,
    sku: book.id,
    category: book.category,
    brand: { "@type": "Brand", name: brand },
    offers: {
      "@type": "Offer",
      url: `${SITE}/book/${book.id}`,
      priceCurrency: "USD",
      price: book.price.toFixed(2),
      availability: "https://schema.org/InStock",
      hasMerchantReturnPolicy: merchantReturnPolicy,
      shippingDetails: digitalShippingDetails,
      seller: { "@type": "Organization", name: brand, url: SITE },
    },
  };
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE },
      {
        "@type": "ListItem",
        position: 2,
        name: book.category,
        // Real category views on the home page (Store.tsx: #crochet / #books),
        // keeping Books and Crochet separate instead of duplicating Home.
        item: `${SITE}/#${book.category === "Crochet" ? "crochet" : "books"}`,
      },
      { "@type": "ListItem", position: 3, name: book.title, item: `${SITE}/book/${book.id}` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <div className="flex justify-center pt-10">
        <Book3D book={book} w={190} float />
      </div>
      {/* Server-rendered product content: this is the text Google indexes.
          Previously the page had no <h1> and no description at all. */}
      <main className="mx-auto mt-8 max-w-2xl px-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-black/50">
          {brand} · {book.category} · Instant PDF Download
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold leading-tight text-burgundy sm:text-4xl">
          {book.title}
        </h1>
        {book.subtitle && (
          <p className="mt-3 text-base font-medium text-black/70">{book.subtitle}</p>
        )}
        <div className="mt-5 space-y-4 text-[15px] leading-relaxed text-black/80">
          {book.description.split(/\n{2,}/).map((para, i) => (
            <p key={i} className="whitespace-pre-line">{para}</p>
          ))}
        </div>
        {book.highlights.length > 0 && (
          <>
            <h2 className="mt-8 font-display text-xl font-semibold">What&apos;s Included</h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[15px] text-black/80">
              {book.highlights.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          </>
        )}
        <h2 className="mt-8 font-display text-xl font-semibold">Product Details</h2>
        <ul className="mt-3 space-y-1.5 text-[15px] text-black/80">
          <li>Format: {book.format} (digital download, no physical item shipped)</li>
          <li>Pages: {book.pagesCount}</li>
          <li>Category: {book.category}</li>
          <li>Price: ${book.price.toFixed(2)} USD</li>
          <li>Delivery: instant PDF download after checkout</li>
        </ul>
      </main>
      <BookDetailEnhancements book={book} allBooks={BOOKS} />
    </>
  );
}