import "server-only";
// Promo codes live on the server only. rate = fraction off (0.2 = 20%). Add new codes here.
const PROMOS: Record<string, number> = { MINDORA20: 0.2 };

export function lookupPromo(code: unknown): { code: string; rate: number } | null {
  const c = typeof code === "string" ? code.trim().toUpperCase() : "";
  return PROMOS[c] ? { code: c, rate: PROMOS[c] } : null;
}
