"use client";
import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

function detectTrafficSource(searchParams: URLSearchParams | null): string {
  const utm = (searchParams?.get("utm_source") || "").trim().toLowerCase();
  if (utm) {
    if (utm.includes("google")) return "Google";
    if (utm.includes("pinterest") || utm === "pin") return "Pinterest";
    if (utm.includes("facebook") || utm === "fb" || utm.includes("meta")) return "Facebook";
    if (utm.includes("tiktok") || utm === "tt") return "TikTok";
    if (utm.includes("instagram") || utm === "ig") return "Instagram";
    if (utm.includes("youtube") || utm === "yt") return "YouTube";
    return utm.charAt(0).toUpperCase() + utm.slice(1, 25);
  }

  const ref = typeof document !== "undefined" ? (document.referrer || "").toLowerCase() : "";
  if (!ref) return "Direct";
  if (ref.includes("mindora.premium-product.com")) return "Internal";
  if (ref.includes("google.")) return "Google";
  if (ref.includes("pinterest.") || ref.includes("pin.it")) return "Pinterest";
  if (ref.includes("facebook.") || ref.includes("fb.com") || ref.includes("l.facebook") || ref.includes("lm.facebook")) return "Facebook";
  if (ref.includes("tiktok.")) return "TikTok";
  if (ref.includes("instagram.") || ref.includes("l.instagram")) return "Instagram";
  if (ref.includes("youtube.") || ref.includes("youtu.be")) return "YouTube";
  if (ref.includes("bing.")) return "Bing";
  if (ref.includes("t.co") || ref.includes("twitter.") || ref.includes("x.com")) return "X (Twitter)";

  try {
    return new URL(ref).hostname.replace(/^www\./, "");
  } catch {
    return "Other";
  }
}

export default function PageTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const engagedSentRef = useRef<string>("");

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;
    try { if (localStorage.getItem("mindora_admin") === "1") return; } catch {}

    const pathMatch = pathname.match(/^\/book\/([^/]+)/);
    const queryBook = searchParams?.get("book") || "";
    const bookId = pathMatch ? decodeURIComponent(pathMatch[1]) : queryBook;
    const source = detectTrafficSource(searchParams);
    const visitKey = `${pathname}::${bookId}`;

    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event: "pageview", path: pathname, bookId, source }),
      keepalive: true,
    }).catch(() => {});

    const sendEngaged = () => {
      if (engagedSentRef.current === visitKey) return;
      engagedSentRef.current = visitKey;

      fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event: "engaged", path: pathname, bookId, source }),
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

    let hbTimer: ReturnType<typeof setInterval> | undefined;
    const cleanup = () => {
      clearTimeout(timer);
      clearInterval(hbTimer);
      window.removeEventListener("scroll", onInteract);
      window.removeEventListener("pointerdown", onInteract);
      window.removeEventListener("touchstart", onInteract);
      window.removeEventListener("keydown", onInteract);
    };

    let visitorId = "";
    try {
      visitorId = sessionStorage.getItem("mindora_vid") || "";
      if (!visitorId) {
        visitorId = Math.random().toString(36).slice(2) + Date.now().toString(36);
        sessionStorage.setItem("mindora_vid", visitorId);
      }
    } catch {}
    const heartbeat = () => {
      if (document.visibilityState !== "visible") return;
      fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event: "heartbeat", path: pathname, bookId, visitorId }),
        keepalive: true,
      }).catch(() => {});
    };
    heartbeat();
    hbTimer = setInterval(heartbeat, 20000);

    window.addEventListener("scroll", onInteract, { passive: true });
    window.addEventListener("pointerdown", onInteract, { passive: true });
    window.addEventListener("touchstart", onInteract, { passive: true });
    window.addEventListener("keydown", onInteract, { passive: true });

    return cleanup;
  }, [pathname, searchParams]);

  return null;
}