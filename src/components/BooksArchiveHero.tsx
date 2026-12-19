"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Book } from "@/data/books";
import { normalizeCategory } from "@/lib/categories";

/**
 * BooksArchiveHero — curved archive shelf for the Books section only.
 * Mechanics adapted from Hamza's "curved VHS archive" prompt, rebuilt with
 * Mindora's real books, burgundy/gold/cream identity and existing detail
 * flow (onOpen = Store's selectBook, which opens the Flipbook modal).
 * One requestAnimationFrame loop drives the arc, spring, tilt and ruler dot.
 */

const COPIES = 3;

function shortTitle(title: string): string {
  const head = title.split(/\s+[–—]\s+/)[0].trim();
  return head.length >= 12 ? head : title;
}
const mod = (n: number, m: number) => ((n % m) + m) % m;
const smooth = (t: number) => t * t * (3 - 2 * t);

type Geom = { H: number; ws: number; d: number; gap: number; U: number; xs: number[] };

function makeGeom(vw: number, vh: number): Geom {
  const mobile = vw < 768;
  const H = mobile
    ? Math.min(0.55 * vw, 0.35 * vh, 300)
    : Math.min(0.43 * vh, 0.34 * vw, 410);
  const U = H * (mobile ? 0.95 : 1.25);
  const xs: number[] = [0];
  let acc = 0;
  for (let u = 0; u < 3 * U; u += 2) {
    acc += 2 / (1 + Math.pow(u / U, 1.6));
    xs.push(acc);
  }
  return { H, ws: H * 0.17, d: H * 0.75, gap: H * 0.035, U, xs };
}

function tapeStyle(v: number, s: number, g: Geom, total: number, lift: number) {
  let r = mod(v - s, total);
  if (r >= total / 2) r -= total;
  const B = Math.abs(r) < 1 ? (r + Math.sin(Math.PI * r) / Math.PI) / 2 : Math.sign(r) * 0.5;
  const u = r * (g.ws + g.gap) + (g.d - g.ws + 1.4 * g.gap) * B;
  if (Math.abs(u) > g.U * 1.95) return null;
  const o = smooth(Math.max(0, 1 - Math.abs(r)));
  const sc = 1 / (1 + Math.pow(Math.abs(u) / g.U, 1.6));
  const k = 1 / sc;
  const P = 1400;
  const z = P * (1 - k) + o * g.H * 0.1;
  const idx = Math.min(g.xs.length - 1, Math.round(Math.abs(u) / 2));
  const x = Math.sign(u) * g.xs[idx] * k;
  const y = (g.H * 0.5 * (1 - sc) * 0.42 + o * g.H * 0.012 - lift * g.H * 0.05) * k;
  const rotY = Math.sign(u) * Math.min(1, Math.abs(u) / g.U) * 26 * (1 - o) - 90 * o;
  return {
    r, o, sc,
    transform: `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px) rotateY(${rotY.toFixed(2)}deg)`,
    zIndex: Math.round(3000 + z),
    shadeSp: Math.min(0.6, o * 0.55 + (1 - sc) * 0.32),
    shadeCv: (1 - o) * 0.82,
  };
}

export default function BooksArchiveHero({
  books,
  onOpen,
}: {
  books: Book[];
  onOpen: (book: Book) => void;
}) {
  const N = books.length;
  const total = N * COPIES;
  const startIdx = Math.min(1, N - 1);
  const startS = N + startIdx;

  const sectionRef = useRef<HTMLElement>(null);
  const shelfRef = useRef<HTMLDivElement>(null);
  const tapeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dotRef = useRef<HTMLSpanElement>(null);
  const ringRef = useRef<HTMLButtonElement>(null);

  const state = useRef({
    s: startS, T: startS, dragging: false, dragMoved: false,
    tiltX: 0, tiltY: 0, mx: 0, my: 0, pointerIn: false,
    hoverV: -1, lifts: new Array(total).fill(0),
    geom: makeGeom(1280, 800), reduced: false, last: 0, wheelTimer: 0 as unknown as ReturnType<typeof setTimeout>,
  });

  const [geom, setGeom] = useState<Geom>(() => makeGeom(1280, 800));
  const [caption, setCaption] = useState({ idx: startIdx, prev: -1, dir: 1, key: 0 });
  const captionIdx = useRef(startIdx);

  const tapes = useMemo(
    () => Array.from({ length: total }, (_, v) => ({ v, book: books[v % N] })),
    [books, N, total]
  );

  useEffect(() => {
    const st = state.current;
    st.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const resize = () => {
      const g = makeGeom(window.innerWidth, window.innerHeight);
      st.geom = g;
      setGeom(g);
    };
    resize();
    window.addEventListener("resize", resize);

    let raf = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, st.last ? (now - st.last) / 1000 : 0.016);
      st.last = now;
      const g = st.geom;

      // spring toward target (instant for reduced motion)
      if (st.reduced) st.s = st.T;
      else {
        const k = st.dragging ? 18 : 5.2;
        st.s += (st.T - st.s) * (1 - Math.exp(-k * dt));
      }
      if (Math.abs(st.s - startS) > N * 4) {
        const shift = Math.round((st.s - startS) / N) * N;
        st.s -= shift; st.T -= shift;
      }

      // active book -> caption swap
      const active = mod(Math.round(st.s), N);
      if (active !== captionIdx.current) {
        const dir = Math.sign(st.T - st.s) || 1;
        const prev = captionIdx.current;
        captionIdx.current = active;
        setCaption((c) => ({ idx: active, prev, dir, key: c.key + 1 }));
      }

      // cover tilt
      const shelf = shelfRef.current;
      let tX = 0, tY = 0;
      if (shelf && st.pointerIn && !st.reduced) {
        const rect = shelf.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const onCover =
          Math.abs(st.mx - cx) < 0.55 * g.d &&
          Math.abs(st.my - cy) < 0.55 * g.H &&
          Math.abs(st.T - st.s) < 0.3;
        if (onCover) {
          tY = ((st.mx - cx) / (0.55 * g.d)) * 8;
          tX = -((st.my - cy) / (g.H / 2)) * 5;
        } else {
          tY = ((st.mx - cx) / rect.width) * 4;
        }
      }
      const ease = 1 - Math.exp(-7 * dt);
      st.tiltX += (tX - st.tiltX) * ease;
      st.tiltY += (tY - st.tiltY) * ease;

      // tapes
      for (let v = 0; v < total; v++) {
        const el = tapeRefs.current[v];
        if (!el) continue;
        let r = mod(v - st.s, total);
        if (r >= total / 2) r -= total;
        const liftTarget = v === st.hoverV && Math.abs(r) > 0.5 && !st.reduced ? 1 : 0;
        st.lifts[v] += (liftTarget - st.lifts[v]) * (1 - Math.exp(-12 * dt));
        const t = tapeStyle(v, st.s, g, total, st.lifts[v]);
        if (!t) { el.style.display = "none"; continue; }
        el.style.display = "";
        const tilt = t.o > 0.01
          ? ` rotateX(${(st.tiltX * t.o).toFixed(2)}deg)`
          : "";
        const rotYExtra = t.o > 0.01 ? st.tiltY * t.o : 0;
        el.style.transform = tilt
          ? t.transform.replace(/rotateY\(([-\d.]+)deg\)/, (_m, a) => `rotateX(${(st.tiltX * t.o).toFixed(2)}deg) rotateY(${(parseFloat(a) + rotYExtra).toFixed(2)}deg)`)
          : t.transform;
        el.style.zIndex = String(t.zIndex);
        el.style.setProperty("--shade-sp", t.shadeSp.toFixed(3));
        el.style.setProperty("--shade-cv", t.shadeCv.toFixed(3));
      }

      // ruler dot (jumps at the wrap halfway point)
      if (dotRef.current && N > 1) {
        let p = mod(st.s, N);
        if (p > N - 0.5) p = 0;
        const left = (Math.min(p, N - 1) / (N - 1)) * 100;
        dotRef.current.style.left = `${left}%`;
      }
      // flip ring scale
      if (ringRef.current) {
        const rs = st.reduced ? 1 : smooth(Math.max(0, 1 - Math.abs(st.T - st.s) * 3));
        ringRef.current.style.transform = `scale(${rs.toFixed(3)})`;
        ringRef.current.style.pointerEvents = rs > 0.5 ? "auto" : "none";
      }
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [N, total]);

  useEffect(() => {
    if (caption.prev < 0) return;
    const t = setTimeout(() => setCaption((c) => ({ ...c, prev: -1 })), 750);
    return () => clearTimeout(t);
  }, [caption.key, caption.prev]);

  const step = (dir: number) => { state.current.T = Math.round(state.current.T) + dir; };
  const goTo = (idx: number) => {
    const st = state.current;
    const cur = mod(Math.round(st.T), N);
    let diff = idx - cur;
    if (diff > N / 2) diff -= N;
    if (diff < -N / 2) diff += N;
    st.T = Math.round(st.T) + diff;
  };
  const openActive = () => onOpen(books[captionIdx.current]);

  const onPointerDown = (e: React.PointerEvent) => {
    const st = state.current;
    st.dragging = true; st.dragMoved = false;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    (st as unknown as { x0: number; T0: number }).x0 = e.clientX;
    (st as unknown as { x0: number; T0: number }).T0 = st.T;
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const st = state.current;
    st.mx = e.clientX; st.my = e.clientY; st.pointerIn = true;
    const target = (e.target as HTMLElement).closest("[data-v]") as HTMLElement | null;
    st.hoverV = target ? Number(target.dataset.v) : -1;
    if (!st.dragging) return;
    const dx = e.clientX - (st as unknown as { x0: number }).x0;
    if (Math.abs(dx) > 5) st.dragMoved = true;
    if (st.dragMoved) {
      const g = st.geom;
      st.T = (st as unknown as { T0: number }).T0 - dx / (g.ws + g.gap);
    }
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const st = state.current;
    const wasDrag = st.dragMoved;
    st.dragging = false;
    if (wasDrag) { st.T = Math.round(st.T); return; }
    const target = (e.target as HTMLElement).closest("[data-v]") as HTMLElement | null;
    if (!target) return;
    const v = Number(target.dataset.v);
    let r = mod(v - st.s, total);
    if (r >= total / 2) r -= total;
    if (Math.abs(r) < 0.5) openActive();
    else st.T = Math.round(st.T + r);
  };
  const onWheel = (e: React.WheelEvent) => {
    // Horizontal wheel / trackpad swipe scrubs the shelf; vertical wheel
    // is left alone so the page keeps scrolling normally.
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    const st = state.current;
    const g = st.geom;
    st.T += (e.deltaX / (g.ws + g.gap)) * 0.5;
    clearTimeout(st.wheelTimer);
    st.wheelTimer = setTimeout(() => { st.T = Math.round(st.T); }, 160);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
    else if (e.key === "Enter") { e.preventDefault(); openActive(); }
  };

  if (N === 0) return null;
  const book = books[caption.idx];
  const prevBook = caption.prev >= 0 ? books[caption.prev] : null;
  const cat = normalizeCategory(book.category, "Reading");
  const title = shortTitle(book.title);

  const captionLines = (b: Book, cls: string, key: string) => (
    <div key={key} className={cls} aria-hidden={cls.includes("bah-cap-old") || undefined}>
      <div className="bah-mask">
        <span className="bah-line bah-title" style={{ fontSize: shortTitle(b.title).length > 34 ? undefined : undefined }}>
          {shortTitle(b.title)}
        </span>
      </div>
      <div className="bah-mask">
        <span className="bah-line bah-sub">{b.subtitle}</span>
      </div>
      <div className="bah-mask bah-mask-rule"><span className="bah-line bah-rule" /></div>
      <div className="bah-mask">
        <span className="bah-line bah-meta">
          {normalizeCategory(b.category, "Reading").toUpperCase()} — ${b.price.toFixed(2)} · {b.pagesCount} PAGES
        </span>
      </div>
    </div>
  );

  return (
    <section
      ref={sectionRef}
      className="bah"
      aria-label="MindoraCraft Books"
      style={{ "--bah-H": `${geom.H}px`, "--bah-ws": `${geom.ws}px`, "--bah-d": `${geom.d}px` } as React.CSSProperties}
    >
      <style>{`
        .bah{position:relative;overflow:hidden;background:linear-gradient(180deg,#FAF6EE 0%,#F6EDDC 55%,#F1E4CC 100%)}
        .bah :focus-visible{outline:2px solid #5C0E1E;outline-offset:3px;border-radius:6px}
        .bah-kanji{position:absolute;top:6%;z-index:0;writing-mode:vertical-rl;font-family:var(--font-playfair),Georgia,serif;font-weight:800;
          font-size:min(17vh,11vw);line-height:1.04;letter-spacing:.06em;pointer-events:none;user-select:none;
          color:transparent;-webkit-background-clip:text;background-clip:text;
          background-image:radial-gradient(circle at 50% 50%,rgba(92,14,30,.5) 0 36%,transparent 42%),linear-gradient(rgba(176,138,79,.30),rgba(176,138,79,.30));
          background-size:3px 3px,100% 100%}
        .bah-kanji-l{left:1.6vw}.bah-kanji-r{right:1.6vw;top:3%}
        .bah-top{position:relative;z-index:5;display:flex;justify-content:space-between;gap:16px;padding:18px 20px 0;
          font-size:10.5px;font-weight:700;letter-spacing:.22em;text-transform:uppercase;color:#5C0E1E}
        .bah-top .gold{color:#8a6a35}
        .bah-shelf{position:relative;z-index:2;height:calc(var(--bah-H) + 72px);perspective:1400px;perspective-origin:50% 50%;
          touch-action:pan-y;cursor:grab;outline-offset:-4px}
        .bah-shelf:active{cursor:grabbing}
        .bah-stage{position:absolute;left:50%;top:50%;width:0;height:0;transform-style:preserve-3d}
        .bah-tape{position:absolute;left:0;top:0;width:0;height:0;transform-style:preserve-3d;will-change:transform}
        .bah-face{position:absolute;top:calc(var(--bah-H) / -2);height:var(--bah-H);backface-visibility:hidden;border-radius:3px;overflow:hidden}
        .bah-face::after{content:"";position:absolute;inset:0;background:#140a06;pointer-events:none}
        .bah-sp{width:var(--bah-ws);left:calc(var(--bah-ws) / -2);transform:translateZ(calc(var(--bah-d) / 2));
          box-shadow:inset 3px 0 6px rgba(43,33,28,.45),inset -3px 0 6px rgba(43,33,28,.45)}
        .bah-sp::after{opacity:var(--shade-sp,0)}
        .bah-cv{width:var(--bah-d);left:calc(var(--bah-d) / -2);transform:rotateY(90deg) translateZ(calc(var(--bah-ws) / 2));
          box-shadow:0 34px 60px -30px rgba(43,20,10,.65)}
        .bah-cv::after{opacity:var(--shade-cv,0)}
        .bah-spine-bg{position:absolute;inset:0;background-size:cover;background-position:center;
          filter:saturate(.85) sepia(.25)}
        .bah-spine-veil{position:absolute;inset:0;background:linear-gradient(90deg,rgba(43,10,16,.72),rgba(92,14,30,.42) 45%,rgba(43,10,16,.72)),
          repeating-linear-gradient(0deg,rgba(255,248,235,.05) 0 2px,transparent 2px 5px)}
        .bah-spine-title{position:absolute;inset:8% 0 14%;display:flex;align-items:center;justify-content:center;
          writing-mode:vertical-rl;font-family:var(--font-playfair),Georgia,serif;font-weight:700;
          font-size:calc(var(--bah-H) * .042);letter-spacing:.08em;color:#F7EDD8;text-align:center;
          text-shadow:0 1px 4px rgba(0,0,0,.8);overflow:hidden;white-space:nowrap;text-overflow:ellipsis;padding:6px 0}
        .bah-spine-brand{position:absolute;left:0;right:0;bottom:4%;text-align:center;font-size:calc(var(--bah-H) * .026);
          font-weight:700;letter-spacing:.18em;color:#E4C98C;text-shadow:0 1px 3px rgba(0,0,0,.8)}
        .bah-spine-top{position:absolute;left:18%;right:18%;top:3.5%;height:1px;background:rgba(228,201,140,.85)}
        .bah-cover-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
        .bah-cover-frame{position:absolute;inset:0;border:1px solid rgba(92,14,30,.35);border-radius:3px;
          box-shadow:inset 6px 0 14px -6px rgba(43,33,28,.55)}
        .bah-shadow{position:absolute;left:50%;top:calc(50% + var(--bah-H) * .47);transform:translateX(-50%);
          width:min(96vw,calc(var(--bah-H) * 3.4));height:calc(var(--bah-H) * .26);pointer-events:none;
          background:radial-gradient(50% 50% at 50% 40%,rgba(62,36,16,.34),rgba(62,36,16,.12) 55%,transparent 72%)}
        .bah-ring{position:absolute;z-index:6;width:46px;height:46px;border-radius:999px;border:1.5px solid #B08A4F;
          background:rgba(250,246,238,.92);color:#5C0E1E;display:flex;align-items:center;justify-content:center;
          box-shadow:0 10px 24px -10px rgba(92,14,30,.55);cursor:pointer;
          left:calc(50% - var(--bah-d) / 2 - 10px);top:calc(50% + var(--bah-H) * .34)}
        .bah-ring:hover{background:#5C0E1E;color:#F7EDD8}
        .bah-caption{position:relative;z-index:5;text-align:center;padding:2px 64px 0;min-height:158px}
        .bah-cap-stack{position:relative;max-width:680px;margin:0 auto;min-height:156px}
        .bah-cap-old{position:absolute;inset:0;pointer-events:none}
        .bah-mask{overflow:hidden}
        .bah-line{display:block}
        .bah-cap-new .bah-line{animation:bah-in .65s cubic-bezier(.2,.8,.2,1) both}
        .bah-cap-old .bah-line{animation:bah-out .65s cubic-bezier(.2,.8,.2,1) both}
        .bah-cap-new .bah-mask:nth-child(2) .bah-line,.bah-cap-old .bah-mask:nth-child(2) .bah-line{animation-delay:.05s}
        .bah-cap-new .bah-mask:nth-child(3) .bah-line,.bah-cap-old .bah-mask:nth-child(3) .bah-line{animation-delay:.1s}
        .bah-cap-new .bah-mask:nth-child(4) .bah-line,.bah-cap-old .bah-mask:nth-child(4) .bah-line{animation-delay:.15s}
        @keyframes bah-in{from{transform:translateY(calc(var(--bah-dir,1) * 108%))}to{transform:translateY(0)}}
        @keyframes bah-out{from{transform:translateY(0)}to{transform:translateY(calc(var(--bah-dir,1) * -108%))}}
        .bah-title{font-family:var(--font-playfair),Georgia,serif;font-weight:700;color:#5C0E1E;
          font-size:clamp(26px,3.4vw,44px);line-height:1.12;letter-spacing:-.01em;
          display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
        .bah-sub{margin-top:7px;font-size:11px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:#8a6a35;
          white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .bah-mask-rule{display:flex;justify-content:center;margin:11px 0 9px}
        .bah-rule{width:34px;height:2px;background:#B08A4F}
        .bah-meta{font-size:12px;font-weight:600;letter-spacing:.14em;color:#2B211C}
        .bah-cta{margin-top:13px;display:flex;justify-content:center;gap:10px;flex-wrap:wrap}
        .bah-btn{min-height:44px;padding:10px 22px;border-radius:999px;font-size:14px;font-weight:600;cursor:pointer;
          background:#5C0E1E;color:#FAF8F5;border:1px solid #5C0E1E;transition:transform .2s,background .2s}
        .bah-btn:hover{background:#7A1628;transform:translateY(-1px)}
        .bah-btn-ghost{background:transparent;color:#5C0E1E;border-color:rgba(92,14,30,.4)}
        .bah-btn-ghost:hover{background:rgba(92,14,30,.08)}
        .bah-arrow{position:absolute;top:26px;z-index:6;width:46px;height:46px;border-radius:999px;cursor:pointer;
          border:1px solid rgba(176,138,79,.7);background:rgba(250,246,238,.9);color:#5C0E1E;
          display:flex;align-items:center;justify-content:center;transition:background .2s,color .2s}
        .bah-arrow:hover{background:#5C0E1E;color:#F7EDD8}
        .bah-arrow-l{left:max(10px,calc(50% - 430px))}
        .bah-arrow-r{right:max(10px,calc(50% - 430px))}
        .bah-trust{position:relative;z-index:5;text-align:center;margin-top:14px;font-size:11px;font-weight:600;
          letter-spacing:.18em;text-transform:uppercase;color:rgba(43,33,28,.62)}
        .bah-ruler{position:relative;z-index:5;margin:16px 20px 22px;height:46px}
        .bah-ruler-line{position:absolute;left:0;right:0;top:12px;height:1px;background:rgba(92,14,30,.55)}
        .bah-ticks{position:absolute;inset:0;display:flex;justify-content:space-between}
        .bah-tick{position:relative;width:44px;height:46px;background:none;border:0;cursor:pointer;padding:0}
        .bah-tick::before{content:"";position:absolute;left:50%;top:6px;width:1px;height:13px;background:rgba(92,14,30,.75)}
        .bah-tick span{position:absolute;left:0;right:0;top:24px;text-align:center;font-size:9.5px;font-weight:600;
          letter-spacing:.1em;color:rgba(92,14,30,.75)}
        .bah-tick[aria-current="true"] span{color:#5C0E1E}
        .bah-dot{position:absolute;top:12px;width:11px;height:11px;border-radius:999px;background:#5C0E1E;
          border:2px solid #B08A4F;transform:translate(-50%,-50%);pointer-events:none;box-shadow:0 2px 8px rgba(92,14,30,.5)}
        @media (max-width:767px){
          .bah-kanji{font-size:15vw;opacity:.75}
          .bah-caption{padding:2px 56px 0;min-height:168px}
          .bah-arrow{top:20px}
          .bah-top{padding:14px 16px 0;font-size:8.5px;letter-spacing:.13em;white-space:nowrap}
          .bah-cap-stack{min-height:124px}
          .bah-ruler{margin:12px 8px 18px}
          .bah-tick{width:36px}
        }
        @media (prefers-reduced-motion:reduce){
          .bah-cap-new .bah-line,.bah-cap-old .bah-line{animation:none}
          .bah-btn,.bah-arrow{transition:none}
        }
      `}</style>

      <span className="bah-kanji bah-kanji-l" aria-hidden>MINDORA</span>
      <span className="bah-kanji bah-kanji-r" aria-hidden>BOOKS</span>

      <h1 className="sr-only">Beautiful books, made to enjoy.</h1>
      <p className="sr-only">
        Creative PDF books from MindoraCraft — colouring, puzzles, kids activities and reading.
        Download in seconds, print at home or enjoy on your iPad.
      </p>

      <div className="bah-top" aria-hidden>
        <span>Mindora <span className="gold">—</span> Books Archive</span>
        <span className="gold">Instant PDF Download</span>
      </div>

      <div
        ref={shelfRef}
        className="bah-shelf"
        role="group"
        tabIndex={0}
        aria-label={`Book shelf. Use left and right arrow keys to browse ${N} books, Enter to flip inside the selected book. Currently showing ${book.title}, ${cat}, $${book.price.toFixed(2)}.`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={() => { state.current.pointerIn = false; state.current.hoverV = -1; }}
        onWheel={onWheel}
        onKeyDown={onKeyDown}
      >
        <div className="bah-shadow" aria-hidden />
        <div className="bah-stage" aria-hidden>
          {tapes.map(({ v, book: b }) => {
            const init = tapeStyle(v, startS, geom, total, 0);
            return (
              <div
                key={v}
                data-v={v}
                ref={(el) => { tapeRefs.current[v] = el; }}
                className="bah-tape"
                style={{
                  display: init ? undefined : "none",
                  transform: init?.transform,
                  zIndex: init?.zIndex,
                  ["--shade-sp" as string]: init?.shadeSp ?? 0,
                  ["--shade-cv" as string]: init?.shadeCv ?? 0,
                } as React.CSSProperties}
              >
                <div className="bah-face bah-sp">
                  <div className="bah-spine-bg" style={{ backgroundImage: `url(${b.coverImage})` }} />
                  <div className="bah-spine-veil" />
                  <span className="bah-spine-top" />
                  <span className="bah-spine-title">{shortTitle(b.title)}</span>
                  <span className="bah-spine-brand">MINDORA</span>
                </div>
                <div className="bah-face bah-cv">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="bah-cover-img" src={b.coverImage} alt="" draggable={false} />
                  <span className="bah-cover-frame" />
                </div>
              </div>
            );
          })}
        </div>
        <button
          ref={ringRef}
          type="button"
          className="bah-ring"
          aria-label={`Flip inside ${book.title}`}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => { e.stopPropagation(); openActive(); }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
            <path d="M12 5c-2-1.6-4.8-2-8-2v16c3.2 0 6 .4 8 2 2-1.6 4.8-2 8-2V3c-3.2 0-6 .4-8 2z" />
            <path d="M12 5v16" />
          </svg>
        </button>
      </div>

      <div className="bah-caption" style={{ "--bah-dir": caption.dir } as React.CSSProperties}>
        <button type="button" className="bah-arrow bah-arrow-l" aria-label="Previous book" onClick={() => step(-1)}>
          <svg width="24" height="12" viewBox="0 0 24 12" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
            <path d="M6 1L1 6l5 5M1 6h22" />
          </svg>
        </button>
        <div className="bah-cap-stack" aria-live="polite">
          {prevBook && captionLines(prevBook, "bah-cap-old", `old-${caption.key}`)}
          {captionLines(book, "bah-cap-new", `new-${caption.key}`)}
        </div>
        <div className="bah-cta">
          <button type="button" className="bah-btn" onClick={openActive} aria-label={`Flip inside ${book.title}`}>
            Flip inside — ${book.price.toFixed(2)}
          </button>
          <Link href={`/book/${book.id}`} className="bah-btn bah-btn-ghost" aria-label={`View details for ${book.title}`}>
            View details
          </Link>
        </div>
        <button type="button" className="bah-arrow bah-arrow-r" aria-label="Next book" onClick={() => step(1)}>
          <svg width="24" height="12" viewBox="0 0 24 12" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
            <path d="M18 1l5 5-5 5M23 6H1" />
          </svg>
        </button>
      </div>

      <p className="bah-trust" aria-hidden>Instant PDF · Print at home · Secure checkout</p>

      <div className="bah-ruler" role="group" aria-label="Jump to a book">
        <div className="bah-ruler-line" aria-hidden />
        <div className="bah-ticks">
          {books.map((b, i) => (
            <button
              key={b.id}
              type="button"
              className="bah-tick"
              aria-label={`Show ${b.title}`}
              aria-current={i === caption.idx ? "true" : undefined}
              onClick={() => goTo(i)}
            >
              <span>{String(i + 1).padStart(2, "0")}</span>
            </button>
          ))}
        </div>
        <span ref={dotRef} className="bah-dot" aria-hidden style={{ left: `${(startIdx / Math.max(1, N - 1)) * 100}%` }} />
      </div>
    </section>
  );
}
