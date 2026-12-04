"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

export default function PageTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;

    const match = pathname.match(/^\/book\/([^/]+)/);
    const bookId = match ? decodeURIComponent(match[1]) : "";

    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: pathname, bookId }),
      keepalive: true,
    }).catch(() => {});
  }, [pathname]);

  return null;
}