export const CROCHET_CATEGORY = "Crochet";

/** Book categories always offered in the Add Book form, even before a listing uses them. */
export const DEFAULT_BOOK_CATEGORIES = [
  "Coloring",
  "Reading",
  "Puzzles",
  "Activities",
  "Cooking",
];

/** Categories always offered in the admin panel, even before a listing uses them. */
export const DEFAULT_CATEGORIES = [CROCHET_CATEGORY, ...DEFAULT_BOOK_CATEGORIES];

/**
 * Normalise a category typed in the admin panel so the same category is
 * never stored twice with different casing/spacing, e.g.
 * "  crochet   patterns " -> "Crochet Patterns", "COLORING" -> "Coloring".
 */
export function normalizeCategory(raw: unknown, fallback = "Coloring"): string {
  const cleaned = String(raw ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[-_]+/g, " ")
    .trim();
  if (!cleaned) return fallback;
  return cleaned
    .split(" ")
    .map((word) =>
      word.length <= 3 && word === word.toUpperCase()
        ? word
        : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    )
    .join(" ");
}

export function categorySlug(raw: unknown): string {
  return normalizeCategory(raw, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function sameCategory(a: unknown, b: unknown): boolean {
  return categorySlug(a) === categorySlug(b) && categorySlug(a) !== "";
}

export function isCrochetCategory(raw: unknown): boolean {
  return sameCategory(raw, CROCHET_CATEGORY);
}

/** Unique, normalised categories from listings, in first-seen order. */
export function uniqueCategories(values: Iterable<unknown>): string[] {
  const seen = new Map<string, string>();
  for (const value of values) {
    const name = normalizeCategory(value, "");
    if (name && !seen.has(categorySlug(name))) seen.set(categorySlug(name), name);
  }
  return Array.from(seen.values());
}
