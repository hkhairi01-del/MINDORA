"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Book } from "@/data/books";

/*
 * Crochet scroll film — adapted from the "Ravel knitwear scroll film"
 * prompt Hamza supplied, rebuilt for MindoraCraft: no fictional brand,
 * film or product assets. The "film" is a scroll-scrubbed scene drawn in
 * code (SVG crochet landscape, yarn ball + trailing thread) in brand
 * burgundy/gold/cream, with Hamza's real crochet pattern covers.
 *
 * Dynamic: `books` is the same crochet list the catalog below uses
 * (BOOKS filtered by isCrochetCategory), so admin-added crochet patterns
 * appear in the beats/reveal automatically at redeploy.
 */

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const easeOut = (k: number) => 1 - Math.pow(1 - k, 3);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/* Beat timings in film progress p (0..1): [inFrom, inTo, outFrom, outTo] */
const BEATS: [number, number, number, number][] = [
  [-1, -0.5, 0.15, 0.21], // already in at the top
  [0.24, 0.3, 0.41, 0.46],
  [0.5, 0.56, 0.65, 0.7],
  [0.72, 0.76, 0.815, 0.845],
  [0.86, 0.93, 2, 3], // stays
];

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
        <path d="M10 24 Q54 44 92 20" stroke="#2A050D" strokeWidth="2.2" opacity=".45" />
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
  const landRef = useRef<SVGGElement>(null);
  const waveRef = useRef<SVGGElement>(null);
  const dunesRef = useRef<SVGGElement>(null);
  const frameRef = useRef<SVGGElement>(null);
  const ballRef = useRef<HTMLDivElement>(null);
  const threadRef = useRef<SVGPathElement>(null);
  const railBallRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const skipRef = useRef<HTMLDivElement>(null);
  const eyebrowRef = useRef<HTMLParagraphElement>(null);
  const lineRefs = useRef<(HTMLSpanElement | null)[][]>([]);
  const fadeRefs = useRef<(HTMLElement | null)[]>([]);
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
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const isReduced = mq.matches;
    setReduced(isReduced);

    const apply = (p: number) => {
      /* Landscape beats: cream hills -> burgundy wave -> gold dunes -> pull-back */
      const waveIn = easeOut(seg(p, 0.17, 0.33));
      const waveOut = easeOut(seg(p, 0.44, 0.57));
      const dunesIn = easeOut(seg(p, 0.47, 0.62));
      const pull = easeOut(seg(p, 0.7, 0.88));
      if (waveRef.current)
        waveRef.current.style.transform = `translateY(${lerp(560, 0, waveIn) + waveOut * 620}px)`;
      if (dunesRef.current)
        dunesRef.current.style.transform = `translateY(${lerp(580, 0, dunesIn)}px)`;
      if (landRef.current) {
        const s = lerp(1, 0.8, pull);
        landRef.current.style.transform = `translate(${lerp(0, 144, pull)}px, ${lerp(0, -64, pull)}px) scale(${s})`;
      }
      if (frameRef.current) frameRef.current.style.opacity = String(seg(p, 0.74, 0.9));

      /* Yarn ball: rolls left -> right, bouncing, trailing thread behind it */
      const bx = lerp(9, 80, easeOut(seg(p, 0, 0.9)));
      const bounce = Math.abs(Math.sin(p * Math.PI * 5)) * lerp(9, 3, p);
      const baseY = lerp(64, 46, seg(p, 0.2, 0.5)) + seg(p, 0.7, 0.9) * 6;
      if (ballRef.current) {
        ballRef.current.style.left = `${bx}%`;
        ballRef.current.style.top = `${baseY - bounce}%`;
        ballRef.current.style.transform = `translate(-50%,-50%) rotate(${p * 1080}deg) scale(${lerp(1, 0.72, pull)})`;
        ballRef.current.style.opacity = String(1 - seg(p, 0.9, 0.97));
      }
      if (threadRef.current) {
        threadRef.current.style.strokeDasharray = "100";
        threadRef.current.style.strokeDashoffset = `${100 * (1 - clamp(p / 0.92))}`;
        threadRef.current.style.opacity = String(seg(p, 0.005, 0.04) * (0.9 - seg(p, 0.88, 0.98) * 0.55));
      }

      /* Type beats: lines rise in one after another, leave upward together */
      BEATS.forEach(([inFrom, inTo, outFrom, outTo], bi) => {
        const lines = lineRefs.current[bi] ?? [];
        lines.forEach((el, n) => {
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

      /* Real covers: beat pairs, then the reveal fan */
      coverRefs.current.forEach((el) => {
        if (!el) return;
        const from = Number(el.dataset.from ?? 0);
        const to = Number(el.dataset.to ?? 1);
        const out = Number(el.dataset.out ?? 2);
        const rot = Number(el.dataset.rot ?? 0);
        const a = easeOut(seg(p, from, to));
        const b = seg(p, out, out + 0.05);
        el.style.opacity = String(a * (1 - b));
        el.style.transform = `translateY(${lerp(56, 0, a) - b * 40}px) rotate(${rot}deg) scale(${lerp(0.92, 1, a)})`;
        el.style.pointerEvents = el.dataset.click === "1" && a > 0.85 ? "auto" : "none";
      });

      /* Rail ball + skip cue hand off near the end */
      if (railBallRef.current)
        railBallRef.current.style.transform = `translateY(${p * 100}%) rotate(${p * 900}deg)`;
      if (railRef.current) railRef.current.style.opacity = String(1 - seg(p, 0.93, 1));
      if (eyebrowRef.current) eyebrowRef.current.style.opacity = String(1 - seg(p, 0.14, 0.2));
      if (skipRef.current) {
        skipRef.current.style.opacity = String(1 - seg(p, 0.82, 0.9));
        skipRef.current.style.pointerEvents = p < 0.82 ? "auto" : "none";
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
  const coverRef = (from: number, to: number, out: number, rot: number, click = false) =>
    (el: HTMLDivElement | null) => {
      if (el) {
        el.dataset.from = String(from);
        el.dataset.to = String(to);
        el.dataset.out = String(out);
        el.dataset.rot = String(rot);
        el.dataset.click = click ? "1" : "0";
      }
      coverRefs.current[coverIdx++] = el;
    };
  coverIdx = 0;

  const beatCover = (b: Book, from: number, out: number, rot: number, cls: string) => (
    <div key={b.id} ref={coverRef(from, from + 0.06, out, rot)} className={`pointer-events-none absolute ${cls}`} style={{ opacity: 0 }} aria-hidden>
      <img src={b.coverImage} alt="" loading="lazy" className="aspect-[3/4] w-full rounded-xl border-4 border-ivory object-cover shadow-2xl shadow-burgundy/40" />
    </div>
  );

  return (
    <div ref={wrapRef} className="relative" style={{ height: reduced ? "auto" : "380svh" }}>
      <h1 className="sr-only">MindoraCraft crochet patterns — original amigurumi, hats and seasonal makes, instant PDF download</h1>
      <div className={`${reduced ? "relative min-h-[92svh]" : "sticky top-[104px] h-[calc(100svh-152px)] min-h-[500px] sm:top-[68px] sm:h-[calc(100svh-96px)]"} overflow-hidden bg-cream`}>
        {/* ---- Scene (decorative) ---- */}
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden>
          <defs>
            <linearGradient id="mc-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FAF3E6" />
              <stop offset="55%" stopColor="#F3E7D3" />
              <stop offset="100%" stopColor="#EBD9BC" />
            </linearGradient>
            <pattern id="mc-stitch" width="46" height="30" patternUnits="userSpaceOnUse">
              <path d="M4 24 Q14 6 23 24 Q32 6 42 24" fill="none" stroke="#5C0E1E" strokeWidth="2.4" opacity=".28" />
            </pattern>
            <pattern id="mc-stitch-cream" width="46" height="30" patternUnits="userSpaceOnUse">
              <path d="M4 24 Q14 6 23 24 Q32 6 42 24" fill="none" stroke="#F3E7D3" strokeWidth="2.4" opacity=".35" />
            </pattern>
            <pattern id="mc-scallop" width="72" height="36" patternUnits="userSpaceOnUse">
              <path d="M0 8 A18 18 0 0 0 36 8 A18 18 0 0 0 72 8" fill="none" stroke="#B08A4F" strokeWidth="3" opacity=".5" />
            </pattern>
            <radialGradient id="mc-vignette" cx="50%" cy="42%" r="75%">
              <stop offset="62%" stopColor="#5C0E1E" stopOpacity="0" />
              <stop offset="100%" stopColor="#5C0E1E" stopOpacity=".18" />
            </radialGradient>
          </defs>

          <rect width="1440" height="900" fill="url(#mc-sky)" />
          <circle cx="1180" cy="150" r="64" fill="#B08A4F" opacity=".5" />
          <circle cx="1180" cy="150" r="92" fill="none" stroke="#B08A4F" strokeWidth="3" strokeDasharray="2 10" strokeLinecap="round" opacity=".6" />
          <g fill="#FFFDF8" opacity=".85">
            <ellipse cx="240" cy="150" rx="120" ry="34" />
            <ellipse cx="330" cy="128" rx="86" ry="30" />
            <ellipse cx="880" cy="104" rx="104" ry="28" />
          </g>

          <g ref={landRef} style={{ willChange: "transform" }}>
            {/* cream crochet hills */}
            <path d="M0 540 C220 440 420 580 720 500 C1020 420 1220 560 1440 480 L1440 900 L0 900 Z" fill="#E7D3B2" />
            <path d="M0 540 C220 440 420 580 720 500 C1020 420 1220 560 1440 480 L1440 900 L0 900 Z" fill="url(#mc-stitch)" />
            <path d="M0 650 C260 560 480 690 780 620 C1060 555 1240 670 1440 610 L1440 900 L0 900 Z" fill="#DCC096" />
            <path d="M0 650 C260 560 480 690 780 620 C1060 555 1240 670 1440 610 L1440 900 L0 900 Z" fill="url(#mc-stitch)" opacity=".7" />
            <path d="M0 770 C300 700 560 800 900 740 C1160 695 1300 770 1440 730 L1440 900 L0 900 Z" fill="#F3E7D3" />
            <path d="M0 770 C300 700 560 800 900 740 C1160 695 1300 770 1440 730 L1440 900 L0 900 Z" fill="url(#mc-stitch)" opacity=".55" />

            {/* burgundy wave */}
            <g ref={waveRef} style={{ willChange: "transform" }}>
              <path d="M0 470 C180 380 340 540 560 460 C780 380 920 560 1140 470 C1280 415 1370 480 1440 440 L1440 900 L0 900 Z" fill="#5C0E1E" />
              <path d="M0 470 C180 380 340 540 560 460 C780 380 920 560 1140 470 C1280 415 1370 480 1440 440 L1440 900 L0 900 Z" fill="url(#mc-scallop)" />
              <path d="M0 600 C240 520 460 660 740 590 C1000 525 1220 640 1440 580 L1440 900 L0 900 Z" fill="#47101F" />
              <path d="M0 600 C240 520 460 660 740 590 C1000 525 1220 640 1440 580 L1440 900 L0 900 Z" fill="url(#mc-stitch-cream)" />
              <path d="M0 470 C180 380 340 540 560 460 C780 380 920 560 1140 470 C1280 415 1370 480 1440 440" fill="none" stroke="#B08A4F" strokeWidth="5" strokeDasharray="1 14" strokeLinecap="round" />
            </g>

            {/* gold dunes */}
            <g ref={dunesRef} style={{ willChange: "transform" }}>
              <path d="M0 560 C260 460 520 610 840 530 C1120 462 1290 570 1440 520 L1440 900 L0 900 Z" fill="#C9A15E" />
              <path d="M0 560 C260 460 520 610 840 530 C1120 462 1290 570 1440 520 L1440 900 L0 900 Z" fill="url(#mc-stitch)" opacity=".8" />
              <path d="M0 700 C320 620 620 740 960 680 C1200 640 1330 710 1440 675 L1440 900 L0 900 Z" fill="#B08A4F" />
              <path d="M0 700 C320 620 620 740 960 680 C1200 640 1330 710 1440 675 L1440 900 L0 900 Z" fill="url(#mc-stitch-cream)" />
              <path d="M0 560 C260 460 520 610 840 530 C1120 462 1290 570 1440 520" fill="none" stroke="#5C0E1E" strokeWidth="4" strokeDasharray="1 13" strokeLinecap="round" opacity=".7" />
            </g>

            {/* stitch flowers */}
            <g opacity=".9">
              {[
                [180, 700, "#5C0E1E"], [420, 760, "#B08A4F"], [700, 720, "#5C0E1E"],
                [980, 770, "#B08A4F"], [1240, 710, "#5C0E1E"], [560, 650, "#B08A4F"],
              ].map(([cx, cy, fill], i) => (
                <g key={i}>
                  {[0, 72, 144, 216, 288].map((a) => (
                    <ellipse key={a} cx={cx as number} cy={(cy as number) - 13} rx="8" ry="14" fill={fill as string} opacity=".75"
                      transform={`rotate(${a} ${cx} ${cy})`} />
                  ))}
                  <circle cx={cx as number} cy={cy as number} r="6" fill="#F3E7D3" />
                </g>
              ))}
            </g>
          </g>

          {/* patchwork frame for the pull-back reveal */}
          <g ref={frameRef} style={{ opacity: 0 }}>
            <rect x="150" y="190" width="1140" height="570" rx="40" fill="none" stroke="#5C0E1E" strokeWidth="7" />
            <rect x="172" y="212" width="1096" height="526" rx="30" fill="none" stroke="#B08A4F" strokeWidth="4" strokeDasharray="2 14" strokeLinecap="round" />
          </g>

          <rect width="1440" height="900" fill="url(#mc-vignette)" />
        </svg>

        {/* trailing thread */}
        <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <path ref={threadRef} pathLength={100} d="M2 66 C14 52 20 72 32 58 C44 45 50 66 62 54 C72 44 80 52 84 46"
            fill="none" stroke="#5C0E1E" strokeWidth="0.34" strokeLinecap="round" />
        </svg>

        {/* yarn ball */}
        <div ref={ballRef} className="pointer-events-none absolute z-10" style={{ left: "9%", top: "58%", willChange: "transform" }} aria-hidden>
          <div className="h-[clamp(72px,11vw,150px)] w-[clamp(72px,11vw,150px)] drop-shadow-[0_18px_22px_rgba(92,14,30,.45)]">
            <YarnBall size={150} className="h-full w-full" />
          </div>
        </div>

        {/* legibility scrim for type */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-ivory/55 via-transparent to-transparent" aria-hidden />

        {/* ---- Type beats ---- */}
        <div className="absolute left-5 right-14 top-[15%] sm:left-12 sm:right-auto" aria-hidden={false}>
          <p ref={eyebrowRef} className="text-[11px] font-bold uppercase tracking-[.32em] text-burgundy/80">MindoraCraft · Crochet</p>
          <div className="mt-3 font-display font-bold leading-[.95] tracking-tight text-burgundy text-[clamp(42px,7.2vw,104px)]">
            <span className="block overflow-hidden pb-[.08em] -mb-[.08em]"><span ref={line(0, 0)} className="block will-change-transform">It starts with</span></span>
            <span className="block overflow-hidden pb-[.1em] -mb-[.1em]"><span ref={line(0, 1)} className="block will-change-transform">one <span className="italic text-gold">stitch.</span></span></span>
          </div>
          <div ref={fade(0)}>
            <p className="mt-4 inline-block rounded-full bg-ivory/85 px-4 py-2 text-sm font-semibold text-ink/80 shadow-sm sm:text-base">
              Original crochet patterns — instant PDF download.
            </p>
          </div>
        </div>

        <div className="absolute left-5 right-14 top-[16%] sm:left-[46%] sm:right-16">
          <div className="font-display font-bold leading-[.95] tracking-tight text-burgundy text-[clamp(48px,9vw,140px)]">
            <span className="block overflow-hidden pb-[.1em] -mb-[.1em]"><span ref={line(1, 0)} className="block will-change-transform">Amigurumi.</span></span>
          </div>
          <div ref={fade(1)} style={{ opacity: 0 }}>
            <p className="mt-4 inline-block rounded-full bg-burgundy/85 px-4 py-2 text-sm font-semibold text-cream shadow-sm sm:text-base">
              Cute characters to crochet, gift and keep.
            </p>
          </div>
        </div>
        {amigurumi[0] && beatCover(amigurumi[0], 0.26, 0.44, -6, "bottom-[15%] left-[6%] hidden w-[clamp(110px,13vw,180px)] sm:block")}
        {amigurumi[1] && beatCover(amigurumi[1], 0.29, 0.44, 5, "bottom-[22%] left-[19%] hidden w-[clamp(96px,11vw,156px)] md:block")}

        <div className="absolute left-5 right-14 top-[15%] sm:left-12 sm:right-auto">
          <div className="font-display font-bold leading-[.95] tracking-tight text-burgundy text-[clamp(44px,8.4vw,128px)]">
            <span className="block overflow-hidden pb-[.08em] -mb-[.08em]"><span ref={line(2, 0)} className="block will-change-transform">Seasonal</span></span>
            <span className="block overflow-hidden pb-[.1em] -mb-[.1em]"><span ref={line(2, 1)} className="block will-change-transform italic text-gold">makes.</span></span>
          </div>
          <div ref={fade(2)} style={{ opacity: 0 }}>
            <p className="mt-4 inline-block rounded-full bg-ivory/85 px-4 py-2 text-sm font-semibold text-ink/80 shadow-sm sm:text-base">
              Hats, holiday friends and cosy little projects.
            </p>
          </div>
        </div>
        {seasonal[0] && beatCover(seasonal[0], 0.52, 0.68, 6, "bottom-[15%] right-[7%] hidden w-[clamp(110px,13vw,180px)] sm:block")}
        {seasonal[1] && beatCover(seasonal[1], 0.55, 0.68, -5, "bottom-[23%] right-[20%] hidden w-[clamp(96px,11vw,156px)] md:block")}

        <div className="absolute inset-x-0 top-[30%] text-center">
          <div className="font-display font-bold italic leading-none tracking-tight text-burgundy text-[clamp(52px,9vw,132px)] [text-shadow:0_3px_26px_rgba(250,243,230,.9)]">
            <span className="block overflow-hidden pb-[.12em] -mb-[.12em]"><span ref={line(3, 0)} className="block will-change-transform">Wait…</span></span>
          </div>
          <div ref={fade(3)} style={{ opacity: 0 }}>
            <p className="mt-3 inline-block rounded-full bg-ivory/85 px-4 py-2 text-sm font-semibold text-ink/80 shadow-sm sm:text-base">
              Every landscape is made of stitches.
            </p>
          </div>
        </div>

        {/* final beat */}
        <div className="absolute inset-x-0 top-[11%] px-5 sm:px-12">
          <div className="flex items-start justify-between font-display font-bold leading-[.95] tracking-tight text-burgundy text-[clamp(36px,8vw,118px)]">
            <span className="block overflow-hidden pb-[.1em] -mb-[.1em]"><span ref={line(4, 0)} className="block will-change-transform">One</span></span>
            <span className="block overflow-hidden pb-[.1em] -mb-[.1em]"><span ref={line(4, 1)} className="block will-change-transform">pattern<span className="text-gold">.</span></span></span>
          </div>
        </div>

        {/* reveal fan of real covers */}
        {reveal.length > 0 && (
          <div className="absolute inset-x-0 bottom-[24%] z-10 flex items-end justify-center px-4 sm:bottom-[17%]">
            {reveal.map((b, i) => {
              const mid = (reveal.length - 1) / 2;
              const rot = (i - mid) * 6;
              return (
                <div key={b.id} ref={coverRef(0.84 + i * 0.015, 0.92 + i * 0.015, 2, rot, true)}
                  className="relative shrink-0" style={{ opacity: 0, marginLeft: i ? "-1.2rem" : 0, zIndex: 10 - Math.abs(i - mid) }}>
                  <button type="button" onClick={() => onOpen(b)}
                    aria-label={`View pattern: ${b.title}, $${b.price}`}
                    className="block w-[clamp(68px,15vw,168px)] cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-burgundy">
                    <img src={b.coverImage} alt="" loading={i === Math.round(mid) ? "eager" : "lazy"}
                      className="aspect-[3/4] w-full rounded-xl border-4 border-ivory object-cover shadow-2xl shadow-burgundy/45 transition duration-300 hover:-translate-y-2" />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        <div ref={fade(4)} className="absolute inset-x-0 bottom-[4.5%] z-10 flex flex-col items-center gap-3 px-5 text-center" style={{ opacity: 0 }}>
          <p className="rounded-full bg-ivory/88 px-4 py-2 text-sm font-semibold text-ink/85 shadow-sm sm:text-base">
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
                <a key={label} href={href} target="_blank" rel="noreferrer" className="rounded-full border border-gold/60 bg-white/80 px-4 py-2 text-burgundy transition hover:bg-burgundy hover:text-ivory">{label}</a>
              ))}
            </div>
          )}
        </div>

        {/* progress rail */}
        <div ref={railRef} className="pointer-events-none absolute right-3 top-1/2 z-10 h-[34vh] w-7 -translate-y-1/2 sm:right-6" aria-hidden>
          <div className="absolute left-1/2 top-0 h-full w-[2px] -translate-x-1/2 rounded bg-burgundy/35" />
          <div ref={railBallRef} className="absolute left-1/2 top-0 -ml-[11px] h-[22px] w-[22px] will-change-transform" style={{ marginTop: -11 }}>
            <YarnBall size={22} className="h-full w-full drop-shadow" />
          </div>
        </div>

        {/* skip / scroll cue */}
        {books.length > 0 && (
          <div ref={skipRef} className="absolute bottom-[4.5%] left-5 z-10 sm:left-12">
            <button type="button" onClick={onBrowse}
              className="flex min-h-[44px] items-center gap-2 rounded-full border border-burgundy/35 bg-ivory/88 px-4 py-2 text-sm font-bold text-burgundy shadow-sm backdrop-blur transition hover:bg-burgundy hover:text-ivory">
              Skip to patterns
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
                <path d="M12 4v16m0 0 6-6m-6 6-6-6" />
              </svg>
            </button>
            <p className="mt-2 pl-2 text-[11px] font-semibold uppercase tracking-[.22em] text-burgundy/70">Scroll the story</p>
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
