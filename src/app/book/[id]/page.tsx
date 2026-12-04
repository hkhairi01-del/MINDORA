import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BOOKS } from "@/data/books";
import Book3D from "@/components/Book3D";
import BookDetailEnhancements from "@/components/BookDetailEnhancements";

const SITE = "https://mindora.premium-product.com";

export function generateStaticParams() {
  return BOOKS.map((b) => ({ id: b.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const book = BOOKS.find((b) => b.id === id);
  if (!book) return { title: "Book Not Found | MINDORA BOOKS" };

  const url = `${SITE}/book/${book.id}`;
  const img = book.coverImage.startsWith("http") ? book.coverImage : `${SITE}${book.coverImage}`;

  return {
    title: `${book.title} — Printable PDF | MINDORA BOOKS`,
    description: book.subtitle || book.description.slice(0, 155),
    keywords: book.keywords,
    alternates: { canonical: url },
    openGraph: {
      title: book.title,
      description: book.subtitle || book.description.slice(0, 155),
      url,
      type: "website",
      images: [{ url: img, alt: book.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: book.title,
      description: book.subtitle || book.description.slice(0, 155),
      images: [img],
    },
  };
}

export default async function BookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const book = BOOKS.find((b) => b.id === id);
  if (!book) notFound();

  const img = book.coverImage.startsWith("http") ? book.coverImage : `${SITE}${book.coverImage}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: book.title,
    description: book.subtitle || book.description.slice(0, 200),
    image: [img],
    brand: { "@type": "Brand", name: "MINDORA BOOKS" },
    offers: {
      "@type": "Offer",
      url: `${SITE}/book/${book.id}`,
      priceCurrency: "USD",
      price: book.price,
      availability: "https://schema.org/InStock",
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="flex justify-center pt-10">
        <Book3D book={book} w={190} float />
      </div>
      <BookDetailEnhancements book={book} allBooks={BOOKS} />
    </>
  );
}