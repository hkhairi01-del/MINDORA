import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/admin/", "/api/", "/download", "/thank-you"],
    },
    sitemap: "https://mindora.premium-product.com/sitemap.xml",
    host: "https://mindora.premium-product.com",
  };
}
