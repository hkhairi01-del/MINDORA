import type { MetadataRoute } from "next";
import { BOOKS } from "@/data/books";

const SITE_URL = "https://mindora.premium-product.com";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: SITE_URL,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
    ...BOOKS.map((book) => ({
      url: `${SITE_URL}/?book=${encodeURIComponent(book.id)}`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}