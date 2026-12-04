"use client";
import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export default function PageTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const engagedSentRef = useRef<string>("");

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;

    const pathMatch = pathname.match(/^\/book\/([^/]+)/);
    const queryBook = searchParams?.get("book") || "";
    const bookId = pathMatch ? decodeURIComponent(pathMatch[1]) : queryBook;
    const visitKey = `${pathname}::${bookId}`;

    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event: "pageview", path: pathname, bookId }),
      keepalive: true,
    }).catch(() => {});

    const sendEngaged = () => {
      if (engagedSentRef.current === visitKey) return;
      engagedSentRef.current = visitKey;

      fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event: "engaged", path: pathname, bookId }),
        keepalive: true,
      }).catch(() => {});
    };

    const onInteract = () => {
      sendEngaged();
      cleanup();
    };

    const timer = setTimeout(() => {
      if (document.visibilityState === "visible" && document.hasFocus()) {
        sendEngaged();
        cleanup();
      }
    }, 3500);

    const cleanup = () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", onInteract);
      window.removeEventListener("pointerdown", onInteract);
      window.removeEventListener("touchstart", onInteract);
      window.removeEventListener("keydown", onInteract);
    };

    window.addEventListener("scroll", onInteract, { passive: true });
    window.addEventListener("pointerdown", onInteract, { passive: true });
    window.addEventListener("touchstart", onInteract, { passive: true });
    window.addEventListener("keydown", onInteract, { passive: true });

    return cleanup;
  }, [pathname, searchParams]);

  return null;
}