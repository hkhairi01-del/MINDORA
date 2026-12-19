"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Book } from "@/data/books";

/*
 * Crochet scroll film — realistic rebuild. The scene is one photorealistic
 * brand artwork (public/brand/crochet-world.svg, decorative publicity,
 * not a product): cream cable-knit hills, burgundy knitted wave, gold
 * dunes, giant yarn ball. Scroll scrubs a cinematic camera pan/zoom
 * across it (transform only, no video). Hamza's real pattern covers are
 * the products shown in every beat, on mobile too.
 *
 * Dynamic: `books` is the same crochet list the catalog below uses, so
 * admin-added crochet patterns appear automatically at redeploy.
 */

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const easeOut = (k: number) => 1 - Math.pow(1 - k, 3);
const smooth = (k: number) => k * k * (3 - 2 * k);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/* Beat timings in film progress p (0..1): [inFrom, inTo, outFrom, outTo] */
const BEATS: [number, number, number, number][] = [
  [-1, -0.5, 0.15, 0.21],
  [0.24, 0.3, 0.41, 0.46],
  [0.5, 0.56, 0.65, 0.7],
  [0.72, 0.76, 0.815, 0.845],
  [0.86, 0.93, 2, 3],
];

/* Camera keyframes: [p, scale, translateX %, translateY %, object-position x %]
 * hills+yarn ball (left) -> burgundy wave (centre) -> gold dunes (right)
 * -> pull back to the full panorama. */
const CAM: [number, number, number, number, number][] = [
  [0, 1.9, 13, 5, 16],
  [0.24, 1.75, 5, 3, 34],
  [0.46, 1.72, -1, 3, 50],
  [0.62, 1.72, -12, 3, 80],
  [0.76, 1.38, -5, 1, 64],
  [0.9, 1.1, -1, 0, 53],
  [1, 1.03, 0, 0, 50],
];
function camera(p: number) {
  for (let i = 1; i < CAM.length; i++) {
    if (p <= CAM[i][0]) {
      const [p0, ...a] = CAM[i - 1];
      const [p1, ...b] = CAM[i];
      const k = smooth(clamp((p - p0) / (p1 - p0)));
      return a.map((v, j) => lerp(v, b[j], k));
    }
  }
  return CAM[CAM.length - 1].slice(1);
}

function YarnBall({ size, className }: { size: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={className} aria-hidden>
      <defs>
        <radialGradient id="mc-ball" cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#8A2438" />
          <stop offset="55%" stopColor="#5C0E1E" />
          <stop offset="100%" stopColor="#3D0813" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="47" fill="url(#mc-ball)" />
      <g fill="none" strokeLinecap="round">
        <path d="M8 38 Q50 12 92 34" stroke="#B08A4F" strokeWidth="3.4" opacity=".85" />
        <path d="M5 56 Q50 30 95 52" stroke="#F3E7D3" strokeWidth="2.6" opacity=".55" />
        <path d="M12 74 Q52 50 90 70" stroke="#B08A4F" strokeWidth="3" opacity=".7" />
        <path d="M26 8 Q44 50 30 92" stroke="#2A050D" strokeWidth="2.6" opacity=".6" />
        <path d="M52 4 Q66 48 56 96" stroke="#F3E7D3" strokeWidth="2.2" opacity=".4" />
        <path d="M76 12 Q84 52 72 90" stroke="#2A050D" strokeWidth="2.6" opacity=".55" />
      </g>
    </svg>
  );
}

export default function CrochetScrollFilm({
  books,
  onBrowse,
  onOpen,
}: {
  books: Book[];
  onBrowse: () => void;
  onOpen: (b: Book) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const railBallRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const skipRef = useRef<HTMLDivElement>(null);
  const eyebrowRef = useRef<HTMLParagraphElement>(null);
  const lineRefs = useRef<(HTMLSpanElement | null)[][]>([]);
  const fadeRefs = useRef<(HTMLElement | null)[]>([]);
  const groupRefs = useRef<(HTMLDivElement | null)[]>([]);
  const coverRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [reduced, setReduced] = useState(false);

  const amigurumi = useMemo(() => {
    const m = books.filter((b) => /amigurumi/i.test(b.title));
    return (m.length ? m : books).slice(0, 2);
  }, [books]);
  const seasonal = useMemo(() => {
    const m = books.filter((b) => /christmas|halloween|hat|elf|santa/i.test(b.title) && !amigurumi.includes(b));
    return (m.length ? m : books.filter((b) => !amigurumi.includes(b))).slice(0, 2);
  }, [books, amigurumi]);
  const reveal = useMemo(() => books.slice(0, 5), [books]);

  useEffect(() => {
    const isReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReduced(isReduced);

    const apply = (p: number) => {
      const [scale, tx, ty, ox] = camera(p);
      if (imgRef.current) {
        imgRef.current.style.transform = `translate(${tx}%, ${ty}%) scale(${scale})`;
        imgRef.current.style.objectPosition = `${ox}% 62%`;
      }
      if (frameRef.current) frameRef.current.style.opacity = String(seg(p, 0.82, 0.94));

      BEATS.forEach(([inFrom, inTo, outFrom, outTo], bi) => {
        (lineRefs.current[bi] ?? []).forEach((el, n) => {
          if (!el) return;
          const gap = (inTo - inFrom) * 0.18 * n;
          const a = easeOut(seg(p, inFrom + gap, inTo + gap));
          const b = seg(p, outFrom, outTo);
          el.style.transform = `translateY(${((1 - a) - b * b) * 112}%)`;
        });
        const fade = fadeRefs.current[bi];
        if (fade) {
          const a = easeOut(seg(p, inFrom, inTo));
          const b = seg(p, outFrom, outTo);
          fade.style.opacity = String(a * (1 - b));
          fade.style.pointerEvents = a > 0.6 && b < 0.4 ? "auto" : "none";
        }
      });

      /* Beat cover pairs (visible on every size, mobile included) */
      const groups: [number, number, number][] = [
        [0.26, 0.33, 0.44],
        [0.52, 0.59, 0.68],
      ];
      groupRefs.current.forEach((el, i) => {
        if (!el || !groups[i]) return;
        const [from, to, out] = groups[i];
        const a = easeOut(seg(p, from, to));
        const b = seg(p, out, out + 0.05);
        el.style.opacity = String(a * (1 - b));
        el.style.transform = `translateY(${lerp(44, 0, a) - b * 32}px)`;
        el.style.pointerEvents = a > 0.85 && b < 0.2 ? "auto" : "none";
      });

      /* Reveal fan */
      coverRefs.current.forEach((el) => {
        if (!el) return;
        const from = Number(el.dataset.from ?? 0);
        const to = Number(el.dataset.to ?? 1);
        const rot = Number(el.dataset.rot ?? 0);
        const a = easeOut(seg(p, from, to));
        el.style.opacity = String(a);
        el.style.transform = `translateY(${lerp(52, 0, a)}px) rotate(${rot}deg) scale(${lerp(0.92, 1, a)})`;
        el.style.pointerEvents = a > 0.85 ? "auto" : "none";
      });

      if (railBallRef.current)
        railBallRef.current.style.transform = `translateY(${p * 100}%) rotate(${p * 900}deg)`;
      if (railRef.current) railRef.current.style.opacity = String(1 - seg(p, 0.93, 1));
      if (eyebrowRef.current) eyebrowRef.current.style.opacity = String(1 - seg(p, 0.14, 0.2));
      if (skipRef.current) {
        skipRef.current.style.opacity = String(1 - seg(p, 0.8, 0.88));
        skipRef.current.style.pointerEvents = p < 0.8 ? "auto" : "none";
      }
    };

    if (isReduced) {
      apply(1);
      return;
    }

    let raf = 0;
    let current = 0;
    let running = false;
    let last = performance.now();
    const tick = (now: number) => {
      if (!running) return;
      const dt = Math.min(50, now - last);
      last = now;
      const wrap = wrapRef.current;
      if (wrap) {
        const total = wrap.offsetHeight - window.innerHeight;
        const goal = total > 0 ? clamp(-wrap.getBoundingClientRect().top / total) : 0;
        current += (goal - current) * (1 - Math.exp(-dt / 110));
        if (Math.abs(goal - current) < 0.0004) current = goal;
        apply(current);
      }
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !running) {
          running = true;
          last = performance.now();
          raf = requestAnimationFrame(tick);
        } else if (!e.isIntersecting && running) {
          running = false;
          cancelAnimationFrame(raf);
        }
      },
      { rootMargin: "20% 0px" }
    );
    if (wrapRef.current) io.observe(wrapRef.current);
    apply(0);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [books]);

  const line = (beat: number, idx: number) => (el: HTMLSpanElement | null) => {
    if (!lineRefs.current[beat]) lineRefs.current[beat] = [];
    lineRefs.current[beat][idx] = el;
  };
  const fade = (beat: number) => (el: HTMLElement | null) => {
    fadeRefs.current[beat] = el;
  };
  let coverIdx = 0;
  const coverRef = (from: number, to: number, rot: number) => (el: HTMLDivElement | null) => {
    if (el) {
      el.dataset.from = String(from);
      el.dataset.to = String(to);
      el.dataset.rot = String(rot);
    }
    coverRefs.current[coverIdx++] = el;
  };
  coverIdx = 0;

  const pill =
    "mt-3 inline-block max-w-[80vw] rounded-2xl bg-burgundy px-4 py-2.5 text-sm font-semibold leading-snug text-cream shadow-lg shadow-burgundy/30 sm:max-w-md sm:text-base";

  const beatPair = (pair: Book[], group: number, cls: string) =>
    pair.length > 0 && (
      <div
        ref={(el) => {
          groupRefs.current[group] = el;
        }}
        className={`absolute bottom-[19%] z-10 flex items-end gap-3 pr-6 sm:bottom-[14%] sm:gap-4 sm:pr-0 ${cls}`}
        style={{ opacity: 0 }}
      >
        {pair.map((b, i) => (
          <button
            key={b.id}
            type="button"
            onClick={() => onOpen(b)}
            aria-label={`View pattern: ${b.title}, $${b.price}`}
            className={`relative block w-[30vw] max-w-[132px] shrink-0 cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-burgundy sm:w-[168px] sm:max-w-none ${i ? "mb-5" : ""}`}
            style={{ transform: `rotate(${i ? 4 : -4}deg)` }}
          >
            <img
              src={b.coverImage}
              alt=""
              loading="lazy"
              className="aspect-[3/4] w-full rounded-xl border-[3px] border-ivory object-cover shadow-2xl shadow-black/45"
            />
            <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-burgundy px-2.5 py-0.5 text-xs font-bold text-cream shadow-md">
              ${b.price}
            </span>
          </button>
        ))}
      </div>
    );

  return (
    <div ref={wrapRef} className="relative" style={{ height: reduced ? "auto" : "380svh" }}>
      <h1 className="sr-only">MindoraCraft crochet patterns — original amigurumi, hats and seasonal makes, instant PDF download</h1>
      <div
        className={`${reduced ? "relative min-h-[92svh]" : "sticky top-[104px] h-[calc(100svh-152px)] min-h-[500px] sm:top-[68px] sm:h-[calc(100svh-96px)]"} overflow-hidden bg-[#F3E7D3]`}
      >
        {/* Realistic crochet world (decorative brand artwork) */}
        <picture>
          <source media="(max-width: 640px)" srcSet="/brand/crochet-world-mobile.svg" />
          <img
            ref={imgRef}
            src="/brand/crochet-world.svg"
            alt=""
            aria-hidden
            fetchPriority="high"
            decoding="async"
            draggable={false}
            className="absolute inset-0 h-full w-full select-none object-cover will-change-transform"
            style={{ transform: "translate(13%,5%) scale(1.9)", objectPosition: "16% 62%" }}
          />
        </picture>
        {/* legibility scrims: cream sky at top, soft burgundy at bottom */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#FAF3E6]/70 via-transparent to-transparent" aria-hidden />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-burgundy/30 to-transparent" aria-hidden />
        {/* stitched patchwork frame for the pull-back reveal */}
        <div ref={frameRef} className="pointer-events-none absolute inset-3 rounded-[28px] border-[3px] border-burgundy/70 sm:inset-5" style={{ opacity: 0 }} aria-hidden>
          <div className="absolute inset-1.5 rounded-[22px] border-2 border-dashed border-gold/80" />
        </div>

        {/* ---- Type beats ---- */}
        <div className="absolute left-5 right-12 top-[6%] sm:left-12 sm:right-auto sm:top-[9%]">
          <p ref={eyebrowRef} className="text-[11px] font-bold uppercase tracking-[.32em] text-burgundy">
            MindoraCraft · Crochet
          </p>
          <div className="mt-2 font-display font-bold leading-[.95] tracking-tight text-burgundy text-[clamp(40px,7.2vw,104px)] [text-shadow:0_2px_18px_rgba(250,243,230,.85)]">
            <span className="block overflow-hidden pb-[.08em] -mb-[.08em]"><span ref={line(0, 0)} className="block will-change-transform">It starts with</span></span>
            <span className="block overflow-hidden pb-[.1em] -mb-[.1em]"><span ref={line(0, 1)} className="block will-change-transform">one <span className="italic text-[#8A6524]">stitch.</span></span></span>
          </div>
          <div ref={fade(0)}>
            <p className={pill}>Original crochet patterns — instant PDF download.</p>
          </div>
        </div>

        <div className="absolute left-5 right-12 top-[6%] sm:left-[44%] sm:right-16 sm:top-[9%]">
          <div className="font-display font-bold leading-[.95] tracking-tight text-burgundy text-[clamp(42px,8.6vw,132px)] [text-shadow:0_2px_18px_rgba(250,243,230,.9)]">
            <span className="block overflow-hidden pb-[.1em] -mb-[.1em]"><span ref={line(1, 0)} className="block will-change-transform">Amigurumi.</span></span>
          </div>
          <div ref={fade(1)} style={{ opacity: 0 }}>
            <p className={pill}>Cute characters to crochet, gift and keep.</p>
          </div>
        </div>
        {beatPair(amigurumi, 0, "left-5 sm:left-[7%]")}

        <div className="absolute left-5 right-12 top-[6%] sm:left-12 sm:right-auto sm:top-[9%]">
          <div className="font-display font-bold leading-[.95] tracking-tight text-burgundy text-[clamp(42px,8vw,122px)] [text-shadow:0_2px_18px_rgba(250,243,230,.9)]">
            <span className="block overflow-hidden pb-[.08em] -mb-[.08em]"><span ref={line(2, 0)} className="block will-change-transform">Seasonal</span></span>
            <span className="block overflow-hidden pb-[.1em] -mb-[.1em]"><span ref={line(2, 1)} className="block will-change-transform italic text-[#8A6524]">makes.</span></span>
          </div>
          <div ref={fade(2)} style={{ opacity: 0 }}>
            <p className={pill}>Hats, holiday friends and cosy little projects.</p>
          </div>
        </div>
        {beatPair(seasonal, 1, "right-2 sm:right-[8%]")}

        <div className="absolute inset-x-0 top-[14%] px-8 text-center sm:top-[18%]">
          <div className="font-display font-bold italic leading-none tracking-tight text-burgundy text-[clamp(52px,9vw,132px)] [text-shadow:0_3px_26px_rgba(250,243,230,.95)]">
            <span className="block overflow-hidden pb-[.12em] -mb-[.12em]"><span ref={line(3, 0)} className="block will-change-transform">Wait…</span></span>
          </div>
          <div ref={fade(3)} style={{ opacity: 0 }}>
            <p className={pill}>Every landscape is made of stitches.</p>
          </div>
        </div>

        {/* final beat */}
        <div className="absolute inset-x-0 top-[6%] px-5 sm:top-[8%] sm:px-12">
          <div className="flex items-start justify-between font-display font-bold leading-[.95] tracking-tight text-burgundy text-[clamp(36px,8vw,118px)] [text-shadow:0_2px_18px_rgba(250,243,230,.9)]">
            <span className="block overflow-hidden pb-[.1em] -mb-[.1em]"><span ref={line(4, 0)} className="block will-change-transform">One</span></span>
            <span className="block overflow-hidden pb-[.1em] -mb-[.1em]"><span ref={line(4, 1)} className="block will-change-transform">pattern<span className="text-[#8A6524]">.</span></span></span>
          </div>
        </div>

        {reveal.length > 0 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-[25%] z-10 flex items-end justify-center px-4 pr-10 sm:bottom-[18%] sm:pr-4">
            {reveal.map((b, i) => {
              const mid = (reveal.length - 1) / 2;
              const rot = (i - mid) * 6;
              return (
                <div
                  key={b.id}
                  ref={coverRef(0.84 + i * 0.015, 0.92 + i * 0.015, rot)}
                  className="relative shrink-0"
                  style={{ opacity: 0, marginLeft: i ? "-1rem" : 0, zIndex: 10 - Math.abs(i - mid) }}
                >
                  <button
                    type="button"
                    onClick={() => onOpen(b)}
                    aria-label={`View pattern: ${b.title}, $${b.price}`}
                    className="block w-[clamp(64px,15vw,168px)] cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-burgundy"
                  >
                    <img
                      src={b.coverImage}
                      alt=""
                      loading={i === Math.round(mid) ? "eager" : "lazy"}
                      className="aspect-[3/4] w-full rounded-xl border-[3px] border-ivory object-cover shadow-2xl shadow-black/45 transition duration-300 hover:-translate-y-2"
                    />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        <div ref={fade(4)} className="absolute inset-x-0 bottom-[4%] z-10 flex flex-col items-center gap-2.5 px-5 text-center" style={{ opacity: 0 }}>
          <p className="max-w-[86vw] rounded-2xl bg-burgundy px-4 py-2.5 text-sm font-semibold leading-snug text-cream shadow-lg shadow-burgundy/30 sm:text-base">
            {books.length > 0
              ? `The whole world, stitch by stitch — ${books.length} pattern${books.length === 1 ? "" : "s"} ready to download.`
              : "Our first original crochet patterns are being prepared with care."}
          </p>
          {books.length > 0 ? (
            <button type="button" onClick={onBrowse} className="btn min-h-[52px] border-2 border-burgundy px-8 text-base shadow-xl shadow-burgundy/35" style={{ background: "#FAF8F5", color: "#5C0E1E" }}>
              Browse patterns
            </button>
          ) : (
            <div className="flex flex-wrap justify-center gap-2 text-xs font-semibold">
              {[["Facebook", "https://www.facebook.com/Mindoracraft"], ["Instagram", "https://www.instagram.com/mindoracraft_"], ["TikTok", "https://www.tiktok.com/@mindoracraft"], ["Pinterest", "https://www.pinterest.com/mindoracraftt"]].map(([label, href]) => (
                <a key={label} href={href} target="_blank" rel="noreferrer" className="rounded-full border border-gold/60 bg-white/85 px-4 py-2 text-burgundy transition hover:bg-burgundy hover:text-ivory">{label}</a>
              ))}
            </div>
          )}
        </div>

        {/* progress rail */}
        <div ref={railRef} className="pointer-events-none absolute right-2.5 top-1/2 z-10 h-[34vh] w-7 -translate-y-1/2 sm:right-6" aria-hidden>
          <div className="absolute left-1/2 top-0 h-full w-[2px] -translate-x-1/2 rounded bg-burgundy/40" />
          <div ref={railBallRef} className="absolute left-1/2 top-0 -ml-[11px] h-[22px] w-[22px] will-change-transform" style={{ marginTop: -11 }}>
            <YarnBall size={22} className="h-full w-full drop-shadow" />
          </div>
        </div>

        {books.length > 0 && (
          <div ref={skipRef} className="absolute bottom-[4%] left-5 z-10 sm:left-12">
            <button
              type="button"
              onClick={onBrowse}
              className="flex min-h-[44px] items-center gap-2 rounded-full border border-burgundy/40 bg-ivory/95 px-4 py-2 text-sm font-bold text-burgundy shadow-md transition hover:bg-burgundy hover:text-ivory"
            >
              Skip to patterns
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
                <path d="M12 4v16m0 0 6-6m-6 6-6-6" />
              </svg>
            </button>
            <p className="mt-2 rounded-full bg-burgundy/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[.2em] text-cream">Scroll the story</p>
          </div>
        )}
      </div>
    </div>
  );
}

/*
 * Thick burgundy thread that draws itself down the crochet catalog,
 * just ahead of the reader, behind the product cards.
 */
export function CrochetCatalogThread() {
  const ref = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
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
      const xR = w - Math.max(14, w * 0.03);
      const xL = Math.max(14, w * 0.03);
      const pts: [number, number][] = [[xR, 0]];
      const legs = Math.max(2, Math.round(h / 520));
      for (let i = 1; i <= legs; i++) {
        pts.push([i % 2 ? xL : xR, (h / legs) * i]);
      }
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
      const path = pathRef.current;
      if (!path || !d) return;
      const len = path.getTotalLength();
      const rect = el.getBoundingClientRect();
      const drawn = reduced ? 1 : clamp((window.innerHeight * 0.72 - rect.top) / Math.max(1, rect.height));
      path.style.strokeDasharray = `${len}`;
      path.style.strokeDashoffset = `${len * (1 - drawn)}`;
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };

    build();
    const ro = new ResizeObserver(() => build());
    ro.observe(el);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d === ""]);

  useEffect(() => {
    const el = ref.current;
    const path = pathRef.current;
    if (!el || !path || !d) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const len = path.getTotalLength();
    const rect = el.getBoundingClientRect();
    const drawn = reduced ? 1 : clamp((window.innerHeight * 0.72 - rect.top) / Math.max(1, rect.height));
    path.style.strokeDasharray = `${len}`;
    path.style.strokeDashoffset = `${len * (1 - drawn)}`;
  }, [d, size]);

  return (
    <div ref={ref} className="pointer-events-none absolute inset-0 overflow-hidden" style={{ zIndex: 0 }} aria-hidden>
      {size.w > 0 && (
        <svg className="h-full w-full" viewBox={`0 0 ${size.w} ${size.h}`} preserveAspectRatio="none">
          <path ref={pathRef} d={d} fill="none" stroke="#5C0E1E" strokeLinecap="round"
            strokeWidth={Math.max(4, size.w * 0.005)} opacity=".32" />
          <path d={d} fill="none" stroke="#B08A4F" strokeLinecap="round"
            strokeWidth={Math.max(1.6, size.w * 0.002)} opacity=".4" strokeDasharray="1 12" />
        </svg>
      )}
    </div>
  );
}
