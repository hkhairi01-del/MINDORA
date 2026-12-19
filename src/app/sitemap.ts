import type { MetadataRoute } from "next";
import { BOOKS } from "@/data/books";

const SITE_URL = "https://mindora.premium-product.com";

// Dynamic sitemap: home + every book/crochet product page from the catalog.
// No lastModified: we have no per-product update dates, and a build-time
// date on every URL would be misleading to Google.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    ...BOOKS.map((book) => ({
      url: `${SITE_URL}/book/${encodeURIComponent(book.id)}`,
      changeFrequency: "monthly" as const,
      priority: 0.9,
      images: [
        book.coverImage.startsWith("http")
          ? book.coverImage
          : `${SITE_URL}${book.coverImage}`,
      ],
    })),
  ];
}
