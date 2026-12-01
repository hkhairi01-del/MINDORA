import { BOOKS } from "@/data/books";
export type CartItem = { id: string; qty: number };
export const BUNDLE_RATE = 0.15; // 15% off when the cart holds 2+ books
const r2 = (n: number) => Math.round(n * 100) / 100;

// Totals for the cart UI and the server. promoRate (0.2 = 20%) must come from the server's promo table.
// The promo applies after the bundle discount.
export function priceOrder(items: CartItem[], promoRate = 0) {
  const lines = items.flatMap((i) => {
    const book = BOOKS.find((b) => b.id === i.id);
    const qty = Math.min(Math.floor(i.qty) || 0, 10);
    return book && qty > 0 ? [{ book, qty }] : [];
  });
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const subtotal = r2(lines.reduce((s, l) => s + l.book.price * l.qty, 0));
  const bundle = count >= 2 ? r2(subtotal * BUNDLE_RATE) : 0;
  const promo = r2((subtotal - bundle) * promoRate);
  return { lines, count, subtotal, bundle, promo, total: r2(subtotal - bundle - promo) };
}
