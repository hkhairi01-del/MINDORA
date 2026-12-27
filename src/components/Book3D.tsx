"use client";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import type { Book } from "@/data/books";

type B = Pick<Book, "coverImage" | "accent" | "title">;

// CSS 3D book: cover, back, visible spine, paper-edge thickness, tilt on hover/touch.
export default function Book3D({ book, w = 170, onClick, float }: { book: B; w?: number; onClick?: () => void; float?: boolean }) {
  const h = w * 1.3, d = Math.max(12, w * 0.09);
  const x = useMotionValue(0);
  const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-36, -2]), { stiffness: 140, damping: 14 });
  const dark = `linear-gradient(rgba(0,0,0,.3),rgba(0,0,0,.3)), ${book.accent}`;
  return (
    <motion.div
      role={onClick ? "button" : "img"} aria-label={onClick ? `Open ${book.title}` : `${book.title} cover`} tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => e.key === "Enter" && onClick?.()}
      animate={float ? { y: [0, -12, 0] } : undefined} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
      className="relative cursor-pointer" style={{ perspective: 1000, width: w, height: h }}
      onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); x.set((e.clientX - r.left) / r.width - 0.5); }}
      onPointerLeave={() => x.set(0)} onClick={onClick}>
      <div className="absolute -bottom-5 left-3 -right-2 h-4 rounded-full bg-black/30 blur-lg" />
      <motion.div className="relative" style={{ rotateY, transformStyle: "preserve-3d", width: w, height: h }}>
        <div className="absolute inset-0" style={{ transform: `translateZ(${d / 2}px)`, borderRadius: "2px 6px 6px 2px",
          background: `linear-gradient(105deg,rgba(255,255,255,.35),transparent 30%,rgba(0,0,0,.14)), linear-gradient(90deg,rgba(0,0,0,.3),transparent 6%), url("${book.coverImage}") center/cover` }} />
        <div className="absolute inset-0" style={{ transform: `translateZ(${-d / 2}px)`, background: dark }} />
        <div className="absolute top-0" style={{ left: -d / 2, width: d, height: h, transform: "rotateY(-90deg)", background: dark }} />
        <div className="absolute top-0" style={{ right: -d / 2, width: d, height: h, transform: "rotateY(90deg)", background: "repeating-linear-gradient(90deg,#fff 0 1px,#e9e2d4 1px 2px)" }} />
      </motion.div>
    </motion.div>
  );
}
