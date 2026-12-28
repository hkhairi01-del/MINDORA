import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MINDORA — Books & Crochet",
    short_name: "MINDORA",
    description: "MindoraCraft crochet patterns & MINDORA printable PDF books. Instant download.",
    start_url: "/admin?section=orders",
    scope: "/",
    display: "standalone",
    background_color: "#FAF8F5",
    theme_color: "#5C0E1E",
    icons: [
      { src: "/api/icon?size=192", sizes: "192x192", type: "image/png" },
      { src: "/api/icon?size=512", sizes: "512x512", type: "image/png" },
      { src: "/api/icon?size=512&maskable=1", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
