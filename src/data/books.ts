// ─── MINDORA BOOKS CATALOG ─────────────────────────────────────────────
// Add or edit books in the BOOKS array below. Prices are in USD.
// PDF download links live safely on the server in src/server/book-downloads.ts (same book ids).
export type Category = string;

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
  backCoverImage?: string;
  previewPages: string[];
  description: string;
  highlights: string[];
  keywords?: string[];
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
    format: "Printable PDF • 8.5\" x 11\"",
    pagesCount: 24,
    accent: "#1E3A8A",
    coverImage: "/books/midnight-clock/cover.jpg",
    backCoverImage: "/books/midnight-clock/back-cover.jpg",
    previewPages: [
      "/books/midnight-clock/page-1.jpg",
      "/books/midnight-clock/page-2.jpg",
      "/books/midnight-clock/page-3.jpg",
      "/books/midnight-clock/page-4.jpg",
    ],
    description: "Follow our young detective and his starry-eyed orange cat through a snowy New Year's Eve adventure! Blends a funny mystery story with crisp, kid-friendly coloring pages. Includes 24 printable pages formatted for US Letter (8.5\" x 11\"). Instant PDF download — print unlimited copies at home or use on your iPad.",
    highlights: ["24 story & coloring pages","Printable 8.5\" x 11\" PDF","Print unlimited copies","24 printable pages"],
    keywords: ["new years eve story book for kids","printable kids mystery coloring book","funny bedtime story pdf","kids winter holiday coloring pages","printable story and coloring book pdf","detective story for children","instant download kids book","new years eve printable book","kids mystery puzzle pdf"],
  },
  {
    id: "nostalgia-coloring",
    title: "The Nostalgia Coloring Book",
    subtitle: "Vintage-Inspired Illustrations to Color, Relax & Enjoy",
    category: "Coloring",
    price: 8.99,
    originalPrice: 14.99,
    format: "Printable PDF • 8.5\" x 11\"",
    pagesCount: 28,
    accent: "#92400E",
    coverImage: "/books/nostalgia-coloring/cover.jpg",
    backCoverImage: "/books/nostalgia-coloring/back-cover.jpg",
    previewPages: [
      "/books/nostalgia-coloring/page-1.jpg",
      "/books/nostalgia-coloring/page-2.jpg",
      "/books/nostalgia-coloring/page-3.jpg",
    ],
    description: "Unwind with timeless vintage-inspired portraits and classic illustrations crafted by MINDORA BOOKS for mindful relaxation on paper or iPad. Includes 28 printable pages formatted for US Letter (8.5\" x 11\"). Instant PDF download — print unlimited copies at home or use on your iPad.",
    highlights: ["28 relaxing vintage pages","Clean single-sided line art","Paper & iPad ready","28 printable pages"],
    keywords: ["vintage coloring book pdf","nostalgia coloring pages for adults","relaxing printable coloring book","retro illustrations coloring pdf","adult mindfulness coloring pages","ipad coloring book pdf","instant download coloring book","vintage printable book pdf","coloring printable pdf 8.5 x 11"],
  },
  {
    id: "nostalgia-puzzle",
    title: "The Nostalgia Puzzle & Coloring Book",
    subtitle: "69 Large Print Word Searches, Brain Games & Vintage Coloring",
    category: "Puzzles",
    price: 11.99,
    originalPrice: 19.99,
    format: "Printable PDF • 8.5\" x 11\"",
    pagesCount: 69,
    accent: "#1F2937",
    coverImage: "/books/nostalgia-puzzle/cover.jpg",
    previewPages: [
      "/books/nostalgia-puzzle/page-1.jpg",
      "/books/nostalgia-puzzle/page-2.jpg",
      "/books/nostalgia-puzzle/page-3.jpg",
      "/books/nostalgia-puzzle/page-4.jpg",
    ],
    description: "Take a nostalgic journey through classic memories with 69 enjoyable large-print word search puzzles, relaxing brain games, and vintage-inspired coloring pages.",
    highlights: ["69 puzzles & brain games","Easy-to-read large print","Print unlimited copies"],
    keywords: ["large print word search pdf","nostalgia puzzle book for adults","printable brain games for seniors","vintage coloring and puzzle book","large print activity book pdf","relaxing word search printable","memory games for adults pdf"],
  },
  {
    id: "screen-free-quest",
    title: "14-Day Screen-Free Adventure Quest",
    subtitle: "Play, Create, Explore & Grow — Kids Activity Bundle",
    category: "Activities",
    price: 5.99,
    originalPrice: 9.99,
    format: "Printable PDF • 8.5\" x 11\"",
    pagesCount: 19,
    accent: "#C2410C",
    coverImage: "/books/screen-free-quest/cover.jpg",
    previewPages: [
      "/books/screen-free-quest/page-1.jpg",
      "/books/screen-free-quest/page-2.jpg",
      "/books/screen-free-quest/page-3.jpg",
      "/books/screen-free-quest/page-4.jpg",
    ],
    description: "No screens, all fun! Includes a 14-Day Quest Map, indoor scavenger hunts, pancake mazes, color-by-code dragons, spot-the-difference, and an Official Hero Certificate. Includes 19 printable pages formatted for US Letter (8.5\" x 11\"). Instant PDF download — print unlimited copies at home or use on your iPad.",
    highlights: ["19 screen-free quest pages","Mazes, crafts & scavenger hunts","Includes printable hero certificate","19 printable pages"],
    keywords: ["screen free activities for kids pdf","printable kids activity bundle","indoor scavenger hunt printable","kids mazes and crafts pdf","14 day adventure quest for kids","homeschool screen free printables","boredom busters for kids pdf","screen free activities pdf","activities printable pdf 8.5 x 11"],
  },
  {
    id: "alphabet-adventure",
    title: "My Alphabet Adventure",
    subtitle: "A-to-Z Tracing & Coloring Book for Kids (Ages 3–6)",
    category: "Coloring",
    price: 5.99,
    originalPrice: 9.99,
    format: "Printable PDF • 8.5\" x 11\"",
    pagesCount: 27,
    accent: "#047857",
    coverImage: "/books/alphabet-adventure/cover.jpg",
    previewPages: [
      "/books/alphabet-adventure/page-1.jpg",
      "/books/alphabet-adventure/page-2.jpg",
      "/books/alphabet-adventure/page-3.jpg",
      "/books/alphabet-adventure/page-4.jpg",
    ],
    description: "Help little learners master uppercase and lowercase letters A to Z with guided stroke arrows, adorable animals to color, and generous tracing practice lines.",
    highlights: ["27 tracing & coloring pages","Perfect for preschool (Ages 3–6)","Print pages as many times as needed"],
    keywords: ["alphabet tracing book pdf","printable abc coloring pages","preschool letter tracing workbook","learn to write letters ages 3-6","kindergarten alphabet worksheets pdf","animal alphabet coloring book","homeschool preschool printable"],
  },
  {
    id: "super-detective",
    title: "Super Detective Activity Book",
    subtitle: "Code Breakers, I Spy, Mazes & Mystery Puzzles for Kids",
    category: "Puzzles",
    price: 5.99,
    originalPrice: 9.99,
    format: "Printable PDF • 8.5\" x 11\"",
    pagesCount: 17,
    accent: "#B45309",
    coverImage: "/books/super-detective/cover.jpg",
    previewPages: [
      "/books/super-detective/page-1.jpg",
      "/books/super-detective/page-2.jpg",
      "/books/super-detective/page-3.jpg",
      "/books/super-detective/page-4.jpg",
    ],
    description: "Become an Official Kid Detective! Packed with secret cipher code breakers, treehouse I Spy scenes, pirate treasure mazes, symmetry drawing, pixel art, and a Master Detective certificate. Includes 17 printable pages formatted for US Letter (8.5\" x 11\"). Instant PDF download — print unlimited copies at home or use on your iPad.",
    highlights: ["17 detective mission pages","Secret codes, mazes & I Spy","Includes agent badge & certificate","17 printable pages"],
    keywords: ["detective activity book for kids pdf","printable spy games for kids","kids code breaker puzzles","printable i spy and mazes","mystery puzzle book for children","secret cipher worksheets kids","printable kids brain teasers","screen free activities pdf","kids mystery puzzle pdf"],
  },
  {
    id: "the-focused-mind",
    title: "THE FOCUSED MIND",
    subtitle: "A Practical Guide to Overcoming Procrastination, Building Better Habits & Mastering Deep Focus",
    category: "Reading",
    price: 8.99,
    originalPrice: 14.99,
    format: "Printable PDF • 8.5\" x 11\"",
    pagesCount: 245,
    accent: "#C2410C",
    coverImage: "/books/the-focused-mind/cover.jpg",
    previewPages: [
      "/books/the-focused-mind/page-1.jpg",
      "/books/the-focused-mind/page-2.jpg",
      "/books/the-focused-mind/page-3.jpg",
      "/books/the-focused-mind/page-4.jpg",
    ],
    description: "Stop staying busy without making real progress. The Focused Mind is a practical, 9-chapter guide to understanding distraction, breaking the procrastination cycle, mastering digital interruptions, and building a flexible deep-work system that actually fits your everyday life. Includes 245 printable pages formatted for US Letter (8.5\" x 11\"). Instant PDF download — print unlimited copies at home or use on your iPad.",
    highlights: ["245 pages with 9 practical chapters","Actionable exercises, focus rituals & worksheets","Read on any device or print at home","245 printable pages"],
    keywords: ["overcome procrastination ebook pdf","deep focus guide pdf","productivity workbook for adults","building better habits book","stop distractions focus system","self improvement pdf book","time management and deep work guide","deep focus and habits pdf","reading printable pdf 8.5 x 11"],
  },
  {
    id: "the-focused-mind-2",
    title: "The Focused Mind 2",
    subtitle: "Mastering Deep Work, Mental Clarity, Resilience & Better Decisions",
    category: "Reading",
    price: 5.99,
    originalPrice: 14.99,
    format: "Printable PDF • 8.5\" x 11\"",
    pagesCount: 361,
    accent: "#C2410C",
    coverImage: "/books/the-focused-mind-2/cover.jpg",
    previewPages: [
      "/books/the-focused-mind-2/page-1.jpg",
      "/books/the-focused-mind-2/page-2.jpg",
      "/books/the-focused-mind-2/page-3.jpg",
      "/books/the-focused-mind-2/page-4.jpg",
    ],
    description: "Go beyond basic productivity and master the deeper levels of focus. The Focused Mind 2 is a comprehensive 361-page sequel covering 12 advanced chapters—from staying through cognitive difficulty and clearing mental noise to managing mental energy, building emotional mastery, developing self-trust, and achieving sustainable ambition without burning out. Includes 361 printable pages formatted for US Letter (8.5\" x 11\"). Instant PDF download — print unlimited copies at home or use on your iPad.",
    highlights: ["361 pages across 12 advanced chapters","Frameworks for deep work, clarity, resilience & decisions","Includes action plans, protocols & weekly reviews","361 printable pages"],
    keywords: ["deep work mastery ebook pdf","mental clarity and resilience book","cognitive focus workbook","overcoming burnout productivity guide","better decision making ebook","emotional mastery self help pdf","advanced focus protocols book","deep focus and habits pdf","reading printable pdf 8.5 x 11"],
  },
  {
    id: "i-can-do-it",
    title: "I CAN DO IT! – Kids Independence & Life Skills Activity Book",
    subtitle: "Fun Learning Activities to Build Confidence, Responsibility, Problem-Solving & Everyday Life Skills for Kids Ages 3–7",
    category: "Activities",
    price: 6.99,
    originalPrice: 12.99,
    format: "Printable PDF • 8.5\" x 11\"",
    pagesCount: 72,
    accent: "#01c7fc",
    coverImage: "/books/i-can-do-it/cover.jpg",
    previewPages: [
      "/books/i-can-do-it/page-1.jpg",
      "/books/i-can-do-it/page-2.jpg",
      "/books/i-can-do-it/page-3.jpg",
      "/books/i-can-do-it/page-4.jpg",
      "/books/i-can-do-it/page-5.jpg",
      "/books/i-can-do-it/page-6.jpg",
      "/books/i-can-do-it/page-7.jpg",
    ],
    description: "I CAN DO IT! – A Fun Kids Independence & Life Skills Activity Book\n\nHelp your child build confidence, independence, and essential everyday life skills through fun and engaging learning activities!\n\nI CAN DO IT! is a 72-page educational activity book created for children ages 3–7. It encourages young learners to explore everyday responsibilities, understand their feelings, solve simple problems, and develop confidence through age-appropriate activities.\n\nWHAT YOUR CHILD WILL EXPLORE\n\n✨ Independence & Self-Care – Discover everyday routines and learn to do more independently.\n\n🧩 Problem-Solving Skills – Practice thinking through simple everyday challenges.\n\n💛 Emotional Awareness – Explore feelings and learn how to express them.\n\n🌟 Confidence Building – Encourage positive self-belief and a can-do attitude.\n\n🏡 Everyday Responsibility – Learn about helpful habits, personal responsibility, and daily routines.\n\n🛡️ Safety Awareness – Explore simple, age-appropriate safety concepts.\n\nWHY PARENTS WILL LOVE IT\n\n* Designed for children ages 3–7.\n* 72 pages of educational activities.\n* Encourages independence and responsibility.\n* Supports early learning and problem-solving.\n* Great for preschool, kindergarten, and homeschool activities.\n* A fun way to learn through everyday situations.\n\nPERFECT FOR\n\nPreschoolers, kindergarten learners, parents, caregivers, and homeschool families looking for meaningful educational activities.\n\nGive your child the confidence to try, learn, and say: I CAN DO IT!\n\nStart building everyday life skills one activity at a time! Includes 72 printable pages formatted for US Letter (8.5\" x 11\"). Instant PDF download — print unlimited copies at home or use on your iPad.",
    highlights: ["72 Educational Activity Pages","For Kids Ages 3–7","Build Confidence & Independence","Everyday Life Skills Activities"],
    keywords: ["kids independence activity book pdf","life skills workbook for kids ages 3-7","building confidence activities for kids","preschool emotional awareness worksheets","printable responsibility activities","homeschool life skills pdf","kindergarten problem solving workbook","kids life skills printable pdf","early learning printable pdf"],
  },
];
