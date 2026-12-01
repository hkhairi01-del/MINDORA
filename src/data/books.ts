// ─── MINDORA BOOKS CATALOG ─────────────────────────────────────────────
// Add or edit books in the BOOKS array below. Prices are in USD.
// PDF download links live safely on the server in src/server/book-downloads.ts (same book ids).
export type Category = "Coloring" | "Puzzles" | "Activities" | "Reading" | "Cooking";

export interface Book {
  id: string;
  title: string;
  subtitle: string;
  category: Category;
  price: number;
  originalPrice: number;
  pagesCount: number;
  format: string;
  coverImage: string;
  previewPages: string[];
  description: string;
  highlights: string[];
  accent: string;
}

const FMT = 'Printable PDF • 8.5" x 11"';

export const BOOKS: Book[] = [
  {
    id: "midnight-clock",
    title: "The Mystery of the Midnight Clock",
    subtitle: "A Funny New Year's Eve Story & Coloring Book for Kids",
    category: "Reading",
    price: 8.99,
    originalPrice: 14.99,
    pagesCount: 24,
    format: FMT,
    accent: "#1E3A8A",
    coverImage: "/books/midnight-clock/cover.jpg",
    previewPages: [
      "/books/midnight-clock/page-1.jpg",
      "/books/midnight-clock/page-2.jpg",
      "/books/midnight-clock/page-3.jpg",
      "/books/midnight-clock/page-4.jpg",
    ],
    description:
      "Follow our young detective and his starry-eyed orange cat through a snowy New Year's Eve adventure! Blends a funny mystery story with crisp, kid-friendly coloring pages.",
    highlights: [
      "24 story & coloring pages",
      'Printable 8.5" x 11" PDF',
      "Print unlimited copies",
    ],
  },
  {
    id: "nostalgia-coloring",
    title: "The Nostalgia Coloring Book",
    subtitle: "Vintage-Inspired Illustrations to Color, Relax & Enjoy",
    category: "Coloring",
    price: 8.99,
    originalPrice: 14.99,
    pagesCount: 28,
    format: FMT,
    accent: "#92400E",
    coverImage: "/books/nostalgia-coloring/cover.jpg",
    previewPages: [
      "/books/nostalgia-coloring/page-1.jpg",
      "/books/nostalgia-coloring/page-2.jpg",
      "/books/nostalgia-coloring/page-3.jpg",
    ],
    description:
      "Unwind with timeless vintage-inspired portraits and classic illustrations crafted by MINDORA BOOKS for mindful relaxation on paper or iPad.",
    highlights: [
      "28 relaxing vintage pages",
      "Clean single-sided line art",
      "Paper & iPad ready",
    ],
  },
  {
    id: "nostalgia-puzzle",
    title: "The Nostalgia Puzzle & Coloring Book",
    subtitle: "69 Large Print Word Searches, Brain Games & Vintage Coloring",
    category: "Puzzles",
    price: 11.99,
    originalPrice: 19.99,
    pagesCount: 69,
    format: FMT,
    accent: "#1F2937",
    coverImage: "/books/nostalgia-puzzle/cover.jpg",
    previewPages: [
      "/books/nostalgia-puzzle/page-1.jpg",
      "/books/nostalgia-puzzle/page-2.jpg",
      "/books/nostalgia-puzzle/page-3.jpg",
      "/books/nostalgia-puzzle/page-4.jpg",
    ],
    description:
      "Take a nostalgic journey through classic memories with 69 enjoyable large-print word search puzzles, relaxing brain games, and vintage-inspired coloring pages.",
    highlights: [
      "69 puzzles & brain games",
      "Easy-to-read large print",
      "Print unlimited copies",
    ],
  },
  {
    id: "screen-free-quest",
    title: "14-Day Screen-Free Adventure Quest",
    subtitle: "Play, Create, Explore & Grow — Kids Activity Bundle",
    category: "Activities",
    price: 5.99,
    originalPrice: 9.99,
    pagesCount: 19,
    format: FMT,
    accent: "#C2410C",
    coverImage: "/books/screen-free-quest/cover.jpg",
    previewPages: [
      "/books/screen-free-quest/page-1.jpg",
      "/books/screen-free-quest/page-2.jpg",
      "/books/screen-free-quest/page-3.jpg",
      "/books/screen-free-quest/page-4.jpg",
    ],
    description:
      "No screens, all fun! Includes a 14-Day Quest Map, indoor scavenger hunts, pancake mazes, color-by-code dragons, spot-the-difference, and an Official Hero Certificate.",
    highlights: [
      "19 screen-free quest pages",
      "Mazes, crafts & scavenger hunts",
      "Includes printable hero certificate",
    ],
  },
  {
    id: "alphabet-adventure",
    title: "My Alphabet Adventure",
    subtitle: "A-to-Z Tracing & Coloring Book for Kids (Ages 3–6)",
    category: "Coloring",
    price: 5.99,
    originalPrice: 9.99,
    pagesCount: 27,
    format: FMT,
    accent: "#047857",
    coverImage: "/books/alphabet-adventure/cover.jpg",
    previewPages: [
      "/books/alphabet-adventure/page-1.jpg",
      "/books/alphabet-adventure/page-2.jpg",
      "/books/alphabet-adventure/page-3.jpg",
      "/books/alphabet-adventure/page-4.jpg",
    ],
    description:
      "Help little learners master uppercase and lowercase letters A to Z with guided stroke arrows, adorable animals to color, and generous tracing practice lines.",
    highlights: [
      "27 tracing & coloring pages",
      "Perfect for preschool (Ages 3–6)",
      "Print pages as many times as needed",
    ],
  },
  {
    id: "super-detective",
    title: "Super Detective Activity Book",
    subtitle: "Code Breakers, I Spy, Mazes & Mystery Puzzles for Kids",
    category: "Puzzles",
    price: 5.99,
    originalPrice: 9.99,
    pagesCount: 17,
    format: FMT,
    accent: "#B45309",
    coverImage: "/books/super-detective/cover.jpg",
    previewPages: [
      "/books/super-detective/page-1.jpg",
      "/books/super-detective/page-2.jpg",
      "/books/super-detective/page-3.jpg",
      "/books/super-detective/page-4.jpg",
    ],
    description:
      "Become an Official Kid Detective! Packed with secret cipher code breakers, treehouse I Spy scenes, pirate treasure mazes, symmetry drawing, pixel art, and a Master Detective certificate.",
    highlights: [
      "17 detective mission pages",
      "Secret codes, mazes & I Spy",
      "Includes agent badge & certificate",
    ],
  },
  {
    id: "the-focused-mind",
    title: "THE FOCUSED MIND",
    subtitle: "A Practical Guide to Overcoming Procrastination, Building Better Habits & Mastering Deep Focus",
    category: "Reading",
    price: 8.99,
    originalPrice: 14.99,
    pagesCount: 245,
    format: FMT,
    accent: "#C2410C",
    coverImage: "/books/the-focused-mind/cover.jpg",
    previewPages: [
      "/books/the-focused-mind/page-1.jpg",
      "/books/the-focused-mind/page-2.jpg",
      "/books/the-focused-mind/page-3.jpg",
      "/books/the-focused-mind/page-4.jpg",
    ],
    description: "Stop staying busy without making real progress. The Focused Mind is a practical, 9-chapter guide to understanding distraction, breaking the procrastination cycle, mastering digital interruptions, and building a flexible deep-work system that actually fits your everyday life.",
    highlights: [
      "245 pages with 9 practical chapters",
      "Actionable exercises, focus rituals & worksheets",
      "Read on any device or print at home",
    ],
  },
  {
    id: "the-focused-mind-2",
    title: "The Focused Mind 2",
    subtitle: "Mastering Deep Work, Mental Clarity, Resilience & Better Decisions",
    category: "Reading",
    price: 5.99,
    originalPrice: 14.99,
    pagesCount: 361,
    format: FMT,
    accent: "#C2410C",
    coverImage: "/books/the-focused-mind-2/cover.jpg",
    previewPages: [
      "/books/the-focused-mind-2/page-1.jpg",
      "/books/the-focused-mind-2/page-2.jpg",
      "/books/the-focused-mind-2/page-3.jpg",
      "/books/the-focused-mind-2/page-4.jpg",
    ],
    description: "Go beyond basic productivity and master the deeper levels of focus. The Focused Mind 2 is a comprehensive 361-page sequel covering 12 advanced chapters—from staying through cognitive difficulty and clearing mental noise to managing mental energy, building emotional mastery, developing self-trust, and achieving sustainable ambition without burning out.",
    highlights: [
      "361 pages across 12 advanced chapters",
      "Frameworks for deep work, clarity, resilience & decisions",
      "Includes action plans, protocols & weekly reviews",
    ],
  },
];
