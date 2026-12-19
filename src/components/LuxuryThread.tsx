"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Burgundy/gold thread that draws itself down the storefront below the
 * heroes (catalog -> reviews -> FAQ), just ahead of the reader.
 * Decorative only: aria-hidden, pointer-events none, behind content.
 */
export default function LuxuryThread() {
  const ref = useRef<HTMLDivElement>(null);
  const mainRef = useRef<SVGPathElement>(null);
  const goldRef = useRef<SVGPathElement>(null);
  const [d, setD] = useState("");
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;

    const build = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      setSize({ w, h });
      const inset = Math.max(12, Math.min(42, w * 0.035));
      const xR = w - inset;
      const xL = inset;
      const legs = Math.max(3, Math.round(h / 640));
      const pts: [number, number][] = [[xR, 0]];
      for (let i = 1; i <= legs; i++) pts.push([i % 2 ? xL : xR, (h / legs) * i]);
      let path = `M ${pts[0][0]} ${pts[0][1]}`;
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1];
        const [x, y] = pts[i];
        const m = (y - y0) * 0.55;
        path += ` C ${x0} ${y0 + m}, ${x} ${y - m}, ${x} ${y}`;
      }
      setD(path);
    };

    const update = () => {
      const rect = el.getBoundingClientRect();
      const drawn = reduced
        ? 1
        : Math.min(1, Math.max(0, (window.innerHeight * 0.78 - rect.top) / Math.max(1, rect.height)));
      for (const p of [mainRef.current, goldRef.current]) {
        if (!p) continue;
        const len = p.getTotalLength();
        p.style.strokeDasharray = `${len}`;
        p.style.strokeDashoffset = `${len * (1 - drawn)}`;
      }
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };

    build();
    const ro = new ResizeObserver(() => { build(); onScroll(); });
    ro.observe(el);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    const t = setTimeout(update, 60);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [d]);

  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" style={{ zIndex: 0 }}>
      {size.w > 0 && d && (
        <svg width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`} className="block" focusable="false">
          <path ref={mainRef} d={d} fill="none" stroke="#5C0E1E" strokeWidth={3.5} strokeLinecap="round" opacity={0.22} />
          <path ref={goldRef} d={d} fill="none" stroke="#B08A4F" strokeWidth={1.4} strokeLinecap="round" opacity={0.55} />
        </svg>
      )}
    </div>
  );
}

/** Small yarn-ball marker used at section headings. Decorative. */
export function YarnBallMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden focusable="false" className={className}>
      <circle cx="22" cy="24" r="17" fill="#5C0E1E" />
      <path d="M8 18c8 7 20 7 28-1M7 27c9 7 22 6 30-2M12 10c4 10 4 20-1 29M24 7c5 11 4 23-2 34M35 11c3 10 1 21-5 30" fill="none" stroke="#B08A4F" strokeWidth="2" strokeLinecap="round" />
      <path d="M36 36c5 3 7 6 5 9" fill="none" stroke="#5C0E1E" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
