"use client";
import { useEffect, useMemo, useState } from "react";
import { BOOKS, type Book } from "@/data/books";
import { CROCHET_CATEGORY, DEFAULT_CATEGORIES, categorySlug, isCrochetCategory, normalizeCategory, sameCategory, uniqueCategories } from "@/lib/categories";

type AdminSection = "dashboard" | "books" | "crochet" | "categories" | "category" | "add" | "seo" | "analytics";

const inp =
  "w-full min-w-0 rounded-xl border border-ink/15 bg-white px-4 py-3 text-sm outline-none focus:border-gold";

type SeoCheck = {
  label: string;
  points: number;
  maxPoints: number;
  ok: boolean;
  tip: string;
};

type SeoReport = {
  score: number;
  checks: SeoCheck[];
  keywords: string[];
  pinTitle: string;
  pinDescription: string;
};

type PeriodStats = {
  views: number;
  humans: number;
  checkouts: number;
  sales: number;
  revenue: number;
};

type AnalyticsData = {
  totalViews: number;
  todayViews: number;
  countries: { name: string; count: number }[];
  books: { name: string; count: number }[];
  pages: { name: string; count: number }[];
  totalCheckouts?: number;
  checkoutBooks?: { name: string; count: number }[];
  humanViews?: number;
  suspectedBots?: number;
  humanBooks?: { name: string; count: number }[];
  sources?: { name: string; count: number }[];
  humanSources?: { name: string; count: number }[];
  totalSales?: number;
  totalRevenue?: number;
  saleBooks?: { name: string; count: number }[];
  periods?: {
    today: Partial<PeriodStats>;
    yesterday: Partial<PeriodStats>;
    sevenDays: Partial<PeriodStats>;
    oneMonth: Partial<PeriodStats>;
  };
};

const CATEGORY_US_BANK: Record<string, string[]> = {
  Crochet: [
    "crochet pattern pdf",
    "amigurumi crochet pattern download",
    "crochet pattern book pdf",
    "easy crochet patterns printable",
    "instant download crochet pdf",
  ],
  Coloring: [
    "printable coloring book pdf",
    "adult coloring pages pdf",
    "kids coloring sheets printable",
    "us letter coloring pages pdf",
    "mindfulness coloring book download",
    "instant download coloring pdf",
    "color at home or ipad pdf",
  ],
  Puzzles: [
    "printable puzzle book pdf",
    "large print word search pdf",
    "brain games printable pdf",
    "activity puzzle sheets us letter",
    "screen free puzzle book pdf",
    "mind sharp printable puzzles",
    "instant download puzzle pdf",
  ],
  Activities: [
    "printable activity book for kids pdf",
    "screen free kids activities printable",
    "homeschool activity workbook pdf",
    "us letter kids activity sheets",
    "preschool kindergarten printable pdf",
    "kids learning worksheets download",
    "instant download kids activity pdf",
  ],
  Reading: [
    "printable story book pdf",
    "kids reading book pdf download",
    "practical self improvement pdf book",
    "us letter reading workbook pdf",
    "instant download pdf book",
    "home and tablet reading pdf",
    "guided reading printable pages",
  ],
  Cooking: [
    "printable recipe book pdf",
    "meal planner and recipes pdf",
    "kitchen printable guide pdf",
    "us letter recipe workbook",
    "instant download cooking pdf",
    "home cooking printable pages",
    "customizable recipe sheets pdf",
  ],
};

function extractTopicPhrases(title: string, subtitle: string, category: string): string[] {
  const text = `${title} ${subtitle}`.toLowerCase();
  const phrases: string[] = [];

  const rules: [RegExp, string][] = [
    [/new year/i, "new years eve printable book"],
    [/vintage|nostalgia|retro/i, "vintage printable book pdf"],
    [/large print/i, "large print printable pdf"],
    [/word search/i, "word search puzzle pdf"],
    [/screen-?free|scavenger|maze/i, "screen free activities pdf"],
    [/alphabet|abc|tracing|letter/i, "letter tracing printable pdf"],
    [/detective|mystery|cipher|spy/i, "kids mystery puzzle pdf"],
    [/focus|procrastination|habit|deep work|clarity/i, "deep focus and habits pdf"],
    [/life skills|confidence|independence|responsib/i, "kids life skills printable pdf"],
    [/ages?\s*3\s*[-–]\s*7|ages?\s*3\s*[-–]\s*6|preschool|kindergarten/i, "early learning printable pdf"],
  ];

  for (const [rx, phrase] of rules) {
    if (rx.test(text)) phrases.push(phrase);
  }

  const catLower = (category || "activities").toLowerCase();
  phrases.push(`${catLower} printable pdf 8.5 x 11`);
  return phrases;
}

function buildSmartKeywords(params: {
  title: string;
  subtitle: string;
  category: string;
  pagesCount: number;
  existingKeywords: string[];
}): string[] {
  const catKey =
    DEFAULT_CATEGORIES.find((c) => c.toLowerCase() === params.category.trim().toLowerCase()) ??
    "Activities";
  const bank = CATEGORY_US_BANK[catKey] ?? CATEGORY_US_BANK.Activities;
  const topicPhrases = extractTopicPhrases(params.title, params.subtitle, params.category);
  const audiencePhrase = /kid|child|ages?\s*\d|preschool|kindergarten/i.test(
    `${params.title} ${params.subtitle}`
  )
    ? "kids printable pdf us letter"
    : "adult printable pdf us letter";

  const combined = [
    ...params.existingKeywords,
    ...topicPhrases,
    ...bank,
    audiencePhrase,
    `${params.pagesCount} page printable pdf download`,
  ];

  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of combined) {
    const cleaned = raw.replace(/\s+/g, " ").trim();
    const key = cleaned.toLowerCase();
    if (!cleaned || cleaned.length < 7 || cleaned.split(/\s+/).length < 2) continue;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(cleaned);
    }
    if (out.length >= 9) break;
  }
  return out;
}

function subtitleOkCheck(subtitle: string): boolean {
  return subtitle.length >= 20 && subtitle.length <= 140;
}

function evaluateStrictSeo(params: {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  pagesCount: number;
  description: string;
  highlights: string[];
  keywords: string[];
  hasCover: boolean;
  previewsLength: number;
}): SeoReport {
  const title = params.title.trim();
  const subtitle = params.subtitle.trim();
  const category = params.category.trim() || "Activities";
  const desc = params.description.trim();
  const hl = params.highlights.map((h) => h.trim()).filter(Boolean);
  const cleanKw = Array.from(
    new Map(
      params.keywords
        .map((k) => k.replace(/\s+/g, " ").trim())
        .filter((k) => k.length >= 7 && k.split(/\s+/).length >= 2)
        .map((k) => [k.toLowerCase(), k])
    ).values()
  );

  const checks: SeoCheck[] = [];

  const titleOk = title.length >= 15 && title.length <= 95;
  const subtitleOk = subtitle.length >= 20 && subtitleOkCheck(subtitle);
  const titlePts = (titleOk ? 10 : 0) + (subtitleOk ? 10 : 0);
  checks.push({
    label: "Title & Subtitle",
    points: titlePts,
    maxPoints: 20,
    ok: titlePts === 20,
    tip: !titleOk
      ? "Title should be 15–95 characters and clear."
      : "Subtitle should be 20–140 characters stating audience & format.",
  });

  const descLenOk = desc.length >= 110;
  const hasLetterOrPdf = /pdf|8\.5|11|letter|print|download/i.test(`${desc} ${subtitle}`);
  const descPts = (descLenOk ? 15 : desc.length >= 60 ? 8 : 0) + (hasLetterOrPdf ? 10 : 0);
  checks.push({
    label: "Description & Format Intent",
    points: descPts,
    maxPoints: 25,
    ok: descPts === 25,
    tip: !descLenOk
      ? "Write at least 110 characters describing what is inside and who it helps."
      : "Mention US Letter (8.5\" x 11\"), printable PDF, or instant download.",
  });

  const kwCountOk = cleanKw.length >= 7;
  const kwNoDupes = params.keywords.filter(Boolean).length === cleanKw.length;
  const kwPts = (kwCountOk ? 15 : cleanKw.length >= 4 ? 8 : 0) + (kwNoDupes ? 10 : 0);
  checks.push({
    label: "US Search Keywords (7+ Unique)",
    points: kwPts,
    maxPoints: 25,
    ok: kwPts === 25,
    tip: !kwCountOk
      ? "Add at least 7 distinct multi-word US search keywords."
      : "Remove duplicate or single-word keywords.",
  });

  const hlOk = hl.length >= 3;
  const mediaOk = params.hasCover && params.previewsLength >= 2;
  const mediaPts = (hlOk ? 8 : 0) + (mediaOk ? 7 : 0);
  checks.push({
    label: "Highlights & Book Visuals",
    points: mediaPts,
    maxPoints: 15,
    ok: mediaPts === 15,
    tip: !hlOk
      ? "Add at least 3 highlights (one per line)."
      : "Include a cover image and at least 2 preview pages.",
  });

  const slugOk = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(params.id.trim());
  const pinTitle = `${title || `${category} Book`} — Printable PDF (${params.pagesCount || 24} Pages)`.slice(
    0,
    100
  );
  const pinOk = slugOk && pinTitle.length <= 100 && title.length >= 10;
  const pinPts = (slugOk ? 7 : 0) + (pinOk ? 8 : 0);
  checks.push({
    label: "Book URL Slug & Pin Title",
    points: pinPts,
    maxPoints: 15,
    ok: pinPts === 15,
    tip: !slugOk
      ? "Book ID must use lowercase letters, numbers, and hyphens only."
      : "Ensure a clear book title so the Pin title stays under 100 chars.",
  });

  const score = checks.reduce((acc, c) => acc + c.points, 0);
  const smartKw = buildSmartKeywords({
    title,
    subtitle,
    category,
    pagesCount: params.pagesCount,
    existingKeywords: cleanKw,
  });

  const pinDescription = `${
    subtitle || `${title} printable ${category.toLowerCase()} book.`
  } Formatted for US Letter (8.5" x 11") with ${
    params.pagesCount || 24
  } pages — instant PDF download to print at home or use on your iPad. Available on MINDORA BOOKS.`;

  return {
    score,
    checks,
    keywords: smartKw,
    pinTitle,
    pinDescription,
  };
}

async function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const maxW = 1100;
      const scale = Math.min(1, maxW / img.width);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("Canvas error"));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
      URL.revokeObjectURL(url);
      resolve(dataUrl.split(",")[1]);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Failed to read image"));
    };
    img.src = url;
  });
}

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<AdminSection>("dashboard");
  const [sectionCategory, setSectionCategory] = useState<string>("");
  const [password, setPassword] = useState("");
  const [booksList, setBooksList] = useState<Book[]>(BOOKS);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [id, setId] = useState("");
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [category, setCategory] = useState<string>("Coloring");
  const [price, setPrice] = useState("8.99");
  const [originalPrice, setOriginalPrice] = useState("14.99");
  const [pagesCount, setPagesCount] = useState("24");
  const [accent, setAccent] = useState("#C2410C");
  const [driveUrl, setDriveUrl] = useState("");
  const [description, setDescription] = useState("");
  const [highlights, setHighlights] = useState("");
  const [keywords, setKeywords] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [previewFiles, setPreviewFiles] = useState<File[]>([]);
  const [backCoverFile, setBackCoverFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok?: boolean; text: string; link?: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [period, setPeriod] = useState<"today" | "yesterday" | "sevenDays" | "oneMonth">("today");

  useEffect(() => {
    setBooksList(BOOKS);
    const readUrl = () => {
      const q = new URLSearchParams(window.location.search);
      const sec = q.get("section") as AdminSection | null;
      const valid: AdminSection[] = ["dashboard","books","crochet","categories","category","add","seo","analytics"];
      if (sec && valid.includes(sec)) setActiveTab(sec);
      setSectionCategory(q.get("category") ?? "");
      const cat = q.get("addCategory");
      if (sec === "add" && cat) setCategory(normalizeCategory(cat));
    };
    readUrl();
    window.addEventListener("popstate", readUrl);
    return () => window.removeEventListener("popstate", readUrl);
  }, []);

  function navigate(section: AdminSection, opts?: { category?: string; addCategory?: string }) {
    setActiveTab(section);
    if (opts?.category !== undefined) setSectionCategory(opts.category);
    if (opts?.addCategory) setCategory(normalizeCategory(opts.addCategory));
    const q = new URLSearchParams({ section });
    if (section === "category" && opts?.category) q.set("category", opts.category);
    if (section === "add" && opts?.addCategory) q.set("addCategory", categorySlug(opts.addCategory));
    window.history.pushState(null, "", `/admin?${q.toString()}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (section === "analytics" && password && !analytics) fetchAnalytics();
  }

  // Defaults (incl. Crochet) + every category already used by a listing.
  // Typing a brand-new name in the field below creates that category.
  const allCategories = useMemo(
    () => uniqueCategories([...DEFAULT_CATEGORIES, ...booksList.map((b) => b.category)]),
    [booksList]
  );

  const crochetListings = useMemo(() => booksList.filter((b) => isCrochetCategory(b.category)), [booksList]);
  const bookListings = useMemo(() => booksList.filter((b) => !isCrochetCategory(b.category)), [booksList]);
  const usedCategories = useMemo(() => uniqueCategories(booksList.map((b) => b.category)), [booksList]);
  const categoryListings = useMemo(
    () => booksList.filter((b) => categorySlug(b.category) === sectionCategory),
    [booksList, sectionCategory]
  );
  const categoryName = usedCategories.find((c) => categorySlug(c) === sectionCategory) ?? normalizeCategory(sectionCategory.replace(/-/g, " "), "");

  const activeCategory = normalizeCategory(category, "Activities");
  const parsedPages = Math.max(1, Number(pagesCount) || 24);
  const parsedHighlights = useMemo(
    () => highlights.split("\n").map((s) => s.trim()).filter(Boolean),
    [highlights]
  );
  const parsedKeywords = useMemo(
    () => keywords.split(",").map((s) => s.trim()).filter(Boolean),
    [keywords]
  );

  const existingBookMatch = useMemo(
    () => booksList.find((b) => b.id === (editingId || id.trim())),
    [booksList, editingId, id]
  );

  const liveSeo = useMemo(
    () =>
      evaluateStrictSeo({
        id,
        title,
        subtitle,
        category: activeCategory,
        pagesCount: parsedPages,
        description,
        highlights: parsedHighlights,
        keywords: parsedKeywords,
        hasCover: Boolean(coverFile || existingBookMatch?.coverImage),
        previewsLength:
          previewFiles.length > 0 ? previewFiles.length : existingBookMatch?.previewPages?.length ?? 0,
      }),
    [
      id,
      title,
      subtitle,
      activeCategory,
      parsedPages,
      description,
      parsedHighlights,
      parsedKeywords,
      coverFile,
      previewFiles.length,
      existingBookMatch,
    ]
  );

  const catalogAudit = useMemo(
    () =>
      booksList.map((b) => {
        const rep = evaluateStrictSeo({
          id: b.id,
          title: b.title,
          subtitle: b.subtitle,
          category: b.category,
          pagesCount: b.pagesCount,
          description: b.description,
          highlights: b.highlights ?? [],
          keywords: b.keywords ?? [],
          hasCover: Boolean(b.coverImage),
          previewsLength: b.previewPages?.length ?? 0,
        });
        return { book: b, report: rep };
      }),
    [booksList]
  );

  function copyText(text: string, key: string) {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
  }

  async function fetchAnalytics() {
    if (!password) {
      setMsg({ text: "Kteb Admin Password lfoq awalan bach t-chouf l-Analytics." });
      return;
    }
    setLoadingAnalytics(true);
    setMsg(null);
    try {
      const res = await fetch("/api/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load analytics");
      setAnalytics(data);
    } catch (err: unknown) {
      setMsg({ text: err instanceof Error ? err.message : "Error loading analytics" });
    } finally {
      setLoadingAnalytics(false);
    }
  }

  function autoGenerateMissingCurrent() {
    const cleanTitle = title.trim() || "MINDORA Printable Book";
    const cleanCategory = activeCategory || "Activities";
    const smartKw = buildSmartKeywords({
      title: cleanTitle,
      subtitle,
      category: cleanCategory,
      pagesCount: parsedPages,
      existingKeywords: parsedKeywords,
    });

    const nextSubtitle =
      subtitle.trim().length >= 20
        ? subtitle.trim()
        : `Printable ${cleanCategory} PDF Book — US Letter (8.5" x 11") Instant Download`;

    const nextDesc =
      description.trim().length >= 110 && /pdf|8\.5|11|letter|print|download/i.test(description)
        ? description.trim()
        : `${
            description.trim() ? `${description.trim()} ` : ""
          }Includes ${parsedPages} printable pages formatted for US Letter (8.5" x 11"). Instant PDF download — print unlimited copies at home or use on your iPad.`;

    const defaultHl = [
      `${parsedPages} printable pages`,
      `US Letter (8.5" x 11") instant PDF`,
      "Print unlimited copies at home or iPad",
    ];
    const nextHl = Array.from(new Set([...parsedHighlights, ...defaultHl])).slice(0, 4);

    setSubtitle(nextSubtitle);
    setDescription(nextDesc);
    setHighlights(nextHl.join("\n"));
    setKeywords(smartKw.join(", "));
    setMsg({ ok: true, text: "Missing SEO fields auto-completed for US search." });
  }

  async function saveSeoDirectlyForBook(book: Book) {
    if (!password) {
      setMsg({ text: "Kteb Admin Password lfoq awalan bach y-t-s-a-v-e-l f GitHub." });
      navigate("add");
      return;
    }

    const rep = evaluateStrictSeo({
      id: book.id,
      title: book.title,
      subtitle: book.subtitle,
      category: book.category,
      pagesCount: book.pagesCount,
      description: book.description,
      highlights: book.highlights ?? [],
      keywords: book.keywords ?? [],
      hasCover: Boolean(book.coverImage),
      previewsLength: book.previewPages?.length ?? 0,
    });

    const nextSubtitle =
      book.subtitle?.trim().length >= 20
        ? book.subtitle.trim()
        : `Printable ${book.category} PDF Book — US Letter (8.5" x 11") Instant Download`;

    const nextDesc =
      book.description?.trim().length >= 110 &&
      /pdf|8\.5|11|letter|print|download/i.test(book.description)
        ? book.description.trim()
        : `${
            book.description?.trim() ? `${book.description.trim()} ` : ""
          }Includes ${book.pagesCount} printable pages formatted for US Letter (8.5" x 11"). Instant PDF download — print unlimited copies at home or use on your iPad.`;

    const defaultHl = [
      `${book.pagesCount} printable pages`,
      `US Letter (8.5" x 11") instant PDF`,
      "Print unlimited copies at home or iPad",
    ];
    const nextHl = Array.from(new Set([...(book.highlights ?? []), ...defaultHl])).slice(0, 4);
    const nextKw = rep.keywords;

    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/admin/manage-book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "edit",
          password,
          id: book.id,
          title: book.title,
          subtitle: nextSubtitle,
          category: book.category,
          price: String(book.price),
          originalPrice: String(book.originalPrice),
          pagesCount: String(book.pagesCount),
          accent: book.accent || "#C2410C",
          description: nextDesc,
          highlights: nextHl,
          keywords: nextKw,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save SEO");

      setBooksList((prev) =>
        prev.map((item) =>
          item.id === book.id
            ? {
                ...item,
                subtitle: nextSubtitle,
                description: nextDesc,
                highlights: nextHl,
                keywords: nextKw,
              }
            : item
        )
      );
      setMsg({ ok: true, text: `SEO saved for "${book.title}". Wait ~1 min for Vercel build.` });
    } catch (err: unknown) {
      setMsg({ text: err instanceof Error ? err.message : "Error" });
    } finally {
      setBusy(false);
    }
  }

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!editingId && !id) {
      setId(
        val
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "")
      );
    }
  };

  function resetForm() {
    setEditingId(null);
    setId("");
    setTitle("");
    setSubtitle("");
    setCategory("Coloring");
    setPrice("8.99");
    setOriginalPrice("14.99");
    setPagesCount("24");
    setAccent("#C2410C");
    setDriveUrl("");
    setDescription("");
    setHighlights("");
    setKeywords("");
    setCoverFile(null);
    setPreviewFiles([]);
    setBackCoverFile(null);
  }

  function startEdit(book: Book) {
    setEditingId(book.id);
    setId(book.id);
    setTitle(book.title);
    setSubtitle(book.subtitle);
    setCategory(normalizeCategory(book.category, "Reading"));
    setPrice(String(book.price));
    setOriginalPrice(String(book.originalPrice));
    setPagesCount(String(book.pagesCount));
    setAccent(book.accent || "#C2410C");
    setDriveUrl("");
    setDescription(book.description);
    setHighlights((book.highlights ?? []).join("\n"));
    setKeywords((book.keywords ?? []).join(", "));
    setCoverFile(null);
    setPreviewFiles([]);
    setBackCoverFile(null);
    navigate("add");
    setMsg({ text: `Editing "${book.title}". Beddel li bghiti w wrrek Save Changes.` });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(book: Book) {
    if (!password) return setMsg({ text: "Kteb Admin Password lfoq awalan qbel ma t-mseh." });
    if (!confirm(`Mtiqqen bghiti t-mseh "${book.title}"?`)) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/admin/manage-book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete", password, id: book.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed");
      setBooksList((prev) => prev.filter((b) => b.id !== book.id));
      if (editingId === book.id) resetForm();
      setMsg({ ok: true, text: `"${book.title}" t-mseh! Tsena dqiqa bma y-sali Vercel Build.` });
    } catch (err: unknown) {
      setMsg({ text: err instanceof Error ? err.message : "Error" });
    } finally {
      setBusy(false);
    }
  }

  async function publish(e: React.FormEvent) {
    e.preventDefault();
    const finalCategory = normalizeCategory(category, "");
    if (!finalCategory) return setMsg({ text: "Kteb smiya dyal l-Category jdida." });
    if (!editingId && !coverFile) return setMsg({ text: "Khtar taswira dyal l-Cover awalan." });

    setBusy(true);
    setMsg(null);
    try {
      const coverBase64 = coverFile ? await compressImage(coverFile) : undefined;
      const previewsBase64 =
        previewFiles.length > 0
          ? await Promise.all(previewFiles.map((f) => compressImage(f)))
          : undefined;
      const backCoverBase64 = backCoverFile ? await compressImage(backCoverFile) : undefined;
      const hl = highlights.split("\n").map((s) => s.trim()).filter(Boolean);
      const kw = keywords.split(",").map((s) => s.trim()).filter(Boolean);

      const endpoint = editingId ? "/admin/manage-book" : "/api/admin/add-book";
      const payload = editingId
        ? {
            action: "edit",
            password,
            id,
            title,
            subtitle,
            category: finalCategory,
            price,
            originalPrice,
            pagesCount,
            accent,
            ...(driveUrl ? { driveUrl } : {}),
            description,
            highlights: hl,
            keywords: kw,
            ...(coverBase64 ? { coverBase64 } : {}),
            ...(previewsBase64 ? { previewsBase64 } : {}),
            ...(backCoverBase64 ? { backCoverBase64 } : {}),
          }
        : {
            password,
            id,
            title,
            subtitle,
            category: finalCategory,
            price,
            originalPrice,
            pagesCount,
            accent,
            driveUrl,
            description,
            highlights: hl,
            keywords: kw,
            coverBase64,
            previewsBase64,
            ...(backCoverBase64 ? { backCoverBase64 } : {}),
          };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error");

      setMsg({
        ok: true,
        text: editingId
          ? "L-ktab t-beddel! Tsena dqiqa bma y-salii Vercel Build."
          : "L-ktab t-zad! Tsena dqiqa bma y-salii Vercel Build w ghadi yban f site.",
        link: data.adsLink,
      });
      resetForm();
    } catch (err: unknown) {
      setMsg({ text: err instanceof Error ? err.message : "Error" });
    } finally {
      setBusy(false);
    }
  }

  const scoreBadge =
    liveSeo.score >= 90
      ? "bg-emerald-600 text-white"
      : liveSeo.score >= 70
      ? "bg-amber-500 text-white"
      : "bg-red-600 text-white";

  const humanSourceMap = useMemo(() => {
    const map = new Map<string, number>();
    (analytics?.humanSources ?? []).forEach((s) => map.set(s.name, s.count));
    return map;
  }, [analytics?.humanSources]);

  const activePeriodStats = useMemo<PeriodStats>(() => {
    if (!analytics) {
      return { views: 0, humans: 0, checkouts: 0, sales: 0, revenue: 0 };
    }
    const raw = analytics.periods?.[period];
    if (raw) {
      return {
        views: Number(raw.views ?? 0),
        humans: Number(raw.humans ?? 0),
        checkouts: Number(raw.checkouts ?? 0),
        sales: Number(raw.sales ?? 0),
        revenue: Number(raw.revenue ?? 0),
      };
    }
    if (period === "today") {
      return {
        views: Number(analytics.todayViews ?? 0),
        humans: Number(analytics.humanViews ?? 0),
        checkouts: Number(analytics.totalCheckouts ?? 0),
        sales: Number(analytics.totalSales ?? 0),
        revenue: Number(analytics.totalRevenue ?? 0),
      };
    }
    return { views: 0, humans: 0, checkouts: 0, sales: 0, revenue: 0 };
  }, [analytics, period]);

  const renderListing = ({ book, report }: (typeof catalogAudit)[number]) => (
    <article key={book.id} className="glass flex items-center justify-between gap-2 rounded-2xl p-3">
      <div className="flex min-w-0 items-center gap-3">
        <a href={`/book/${book.id}`} target="_blank" rel="noreferrer" aria-label={`Open ${book.title} on the storefront`}>
          <img src={book.coverImage} alt={book.title} className="h-14 w-11 shrink-0 rounded-lg border border-gold/40 object-cover" />
        </a>
        <div className="min-w-0">
          <a href={`/book/${book.id}`} target="_blank" rel="noreferrer" className="block truncate text-sm font-semibold text-burgundy hover:underline">{book.title}</a>
          <p className="truncate text-xs text-ink/60">
            ${book.price} · {book.pagesCount}p · {normalizeCategory(book.category)} ·{" "}
            <span className={report.score >= 90 ? "font-semibold text-emerald-700" : "font-semibold text-amber-700"}>{report.score}% SEO</span>
          </p>
          <a href={`/book/${book.id}`} target="_blank" rel="noreferrer" className="text-[11px] font-medium text-gold hover:underline">/book/{book.id} ↗</a>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap justify-end gap-1.5">
        {report.score < 100 && (
          <button type="button" disabled={busy} onClick={() => saveSeoDirectlyForBook(book)} className="rounded-full border border-emerald-600 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-600 hover:text-white">Fix SEO</button>
        )}
        <button type="button" disabled={busy} onClick={() => startEdit(book)} className="rounded-full border border-gold px-2.5 py-1 text-xs font-medium text-burgundy hover:bg-gold hover:text-white">Edit</button>
        <button type="button" disabled={busy} onClick={() => handleDelete(book)} className="rounded-full border border-red-300 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-600 hover:text-white">Del</button>
      </div>
    </article>
  );
  const auditFor = (list: Book[]) => catalogAudit.filter(({ book }) => list.some((b) => b.id === book.id));

  const navItems: { section: AdminSection; label: string; count?: number }[] = [
    { section: "dashboard", label: "Dashboard" },
    { section: "books", label: "Books", count: bookListings.length },
    { section: "crochet", label: "Crochet", count: crochetListings.length },
    { section: "categories", label: "Categories", count: usedCategories.length },
    { section: "add", label: editingId ? "Edit listing" : "Add listing" },
    { section: "seo", label: `SEO ${liveSeo.score}%` },
    { section: "analytics", label: "Analytics" },
  ];

  return (
    <main className="mx-auto grid w-full max-w-6xl gap-5 overflow-x-hidden px-4 py-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:py-10">
      <aside className="overflow-hidden rounded-3xl bg-burgundy text-cream shadow-xl lg:sticky lg:top-6 lg:self-start">
        <div className="flex items-center gap-3 border-b border-gold/30 p-4">
          <img src="/brand/mindoracraft-logo.svg" alt="MindoraCraft logo" className="h-12 w-12 rounded-full border border-gold object-cover" />
          <div className="min-w-0">
            <p className="font-display text-lg leading-tight">MINDORA</p>
            <p className="text-[10px] uppercase tracking-[0.22em] text-gold">Books · Crochet · Admin</p>
          </div>
        </div>
        <nav aria-label="Admin sections" className="flex gap-1 overflow-x-auto p-2 lg:flex-col lg:overflow-visible">
          {navItems.map((item) => (
            <a
              key={item.section}
              href={`/admin?section=${item.section}`}
              onClick={(e) => { e.preventDefault(); navigate(item.section); }}
              aria-current={activeTab === item.section || (item.section === "categories" && activeTab === "category") ? "page" : undefined}
              className={`flex shrink-0 items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition hover:bg-white/10 ${
                activeTab === item.section || (item.section === "categories" && activeTab === "category") ? "bg-gold text-burgundy" : "text-cream"
              }`}
            >
              <span>{item.label}</span>
              {item.count !== undefined && <span className="rounded-full bg-black/20 px-2 py-0.5 text-[11px] font-bold">{item.count}</span>}
            </a>
          ))}
        </nav>
        <div className="hidden border-t border-gold/30 p-4 text-xs lg:block">
          <p className="mb-2 uppercase tracking-widest text-gold">Storefront</p>
          <a href="/#books" className="block py-1 hover:underline">Books page ↗</a>
          <a href="/#crochet" className="block py-1 hover:underline">Crochet page ↗</a>
          <a href="/" className="block py-1 hover:underline">Home ↗</a>
        </div>
      </aside>
      <div className="min-w-0">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">MindoraCraft studio</p><h1 className="truncate font-display text-3xl text-burgundy">MINDORA Admin</h1>
          <p className="mt-1 truncate text-sm text-ink/60">
            {editingId ? `Editing: ${id}` : "Zid, beddel wla mseh ktob direct men tel."}
          </p>
        </div>
        {editingId && (
          <button
            type="button"
            onClick={resetForm}
            className="shrink-0 rounded-full border border-ink/20 px-3 py-1.5 text-xs"
          >
            Cancel Edit
          </button>
        )}
      </div>

      {/* Password bar always accessible */}
      <div className="glass mt-5 rounded-2xl p-4">
        <label className="mb-1 block text-xs font-semibold">Admin Password</label>
        <input
          type="password"
          required
          className={inp}
          placeholder="Mot de passe dyalk"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>

      {msg && (
        <div
          className={`mt-4 rounded-2xl p-3 text-sm ${
            msg.ok ? "bg-green-50 text-green-900" : "bg-red-50 text-red-900"
          }`}
        >
          <p className="font-medium">{msg.text}</p>
          {msg.link && (
            <div className="mt-2 flex items-center gap-2">
              <input
                readOnly
                value={msg.link}
                className="w-full min-w-0 rounded-lg border bg-white px-2 py-1 text-xs"
              />
              <button
                type="button"
                onClick={() => navigator.clipboard.writeText(msg.link!)}
                className="shrink-0 rounded-lg bg-ink px-3 py-1 text-xs text-white"
              >
                Copy
              </button>
            </div>
          )}
        </div>
      )}

      {activeTab === "dashboard" && (
        <section className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { label: "Books listings", value: bookListings.length, href: "/admin?section=books", sec: "books" as AdminSection },
              { label: "Crochet listings", value: crochetListings.length, href: "/admin?section=crochet", sec: "crochet" as AdminSection },
              { label: "Categories", value: usedCategories.length, href: "/admin?section=categories", sec: "categories" as AdminSection },
              { label: "Total listings", value: booksList.length, href: "/admin?section=categories", sec: "categories" as AdminSection },
            ].map((c) => (
              <a key={c.label} href={c.href} onClick={(e) => { e.preventDefault(); navigate(c.sec); }} className="glass book-card rounded-3xl p-4">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-gold">{c.label}</p>
                <p className="mt-1 font-display text-3xl font-bold text-burgundy">{c.value}</p>
              </a>
            ))}
          </div>
          <div className="glass rounded-3xl p-5">
            <h2 className="font-display text-xl text-burgundy">Visitors & sales</h2>
            {analytics ? (
              <p className="mt-2 text-sm text-ink/70">Total views <strong>{analytics.totalViews}</strong> · Today <strong>{analytics.todayViews}</strong> · Sales <strong>{analytics.totalSales ?? 0}</strong> — details f Analytics.</p>
            ) : (
              <p className="mt-2 text-sm text-ink/70">Dkhel Admin Password w ftah Analytics bach tchouf chhal men wahed dkhol site. Ma kayn ta ra9m inventé.</p>
            )}
            <a href="/admin?section=analytics" onClick={(e) => { e.preventDefault(); navigate("analytics"); }} className="btn mt-3">Open Analytics</a>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <a href="/admin?section=add" onClick={(e) => { e.preventDefault(); navigate("add"); }} className="glass book-card rounded-3xl p-5"><h3 className="font-display text-lg text-burgundy">+ Add a Book</h3><p className="text-sm text-ink/60">Listing jdid f Books.</p></a>
            <a href="/admin?section=add&addCategory=crochet" onClick={(e) => { e.preventDefault(); navigate("add", { addCategory: CROCHET_CATEGORY }); }} className="glass book-card rounded-3xl p-5"><h3 className="font-display text-lg text-burgundy">+ Add Crochet</h3><p className="text-sm text-ink/60">Category Crochet m3ammra automatiquement.</p></a>
          </div>
        </section>
      )}

      {activeTab === "books" && (
        <section className="mt-4 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div><h2 className="font-display text-2xl text-burgundy">Books ({bookListings.length})</h2><p className="text-sm text-ink/60">Ghir ktoba — Crochet ma kaynch hna.</p></div>
            <a href="/#books" className="text-sm font-semibold text-gold hover:underline">View Books on site ↗</a>
          </div>
          {uniqueCategories(bookListings.map((b) => b.category)).map((cat) => (
            <div key={cat} className="space-y-2">
              <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-gold">{cat}<span className="gold-rule flex-1" /><a href={`/admin?section=category&category=${categorySlug(cat)}`} onClick={(e) => { e.preventDefault(); navigate("category", { category: categorySlug(cat) }); }} className="normal-case tracking-normal hover:underline">open category →</a></h3>
              {auditFor(bookListings.filter((b) => sameCategory(b.category, cat))).map(renderListing)}
            </div>
          ))}
          {bookListings.length === 0 && <p className="glass rounded-3xl p-6 text-sm">No book listings yet.</p>}
        </section>
      )}

      {activeTab === "crochet" && (
        <section className="mt-4 space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div><h2 className="font-display text-2xl text-burgundy">Crochet ({crochetListings.length})</h2><p className="text-sm text-ink/60">Ghir listings dyal category Crochet — ktoba ma kayninch hna.</p></div>
            <a href="/#crochet" className="text-sm font-semibold text-gold hover:underline">View Crochet on site ↗</a>
          </div>
          {auditFor(crochetListings).map(renderListing)}
          {crochetListings.length === 0 && (
            <div className="glass rounded-3xl p-6 text-center">
              <img src="/brand/crochet-scene-2.svg" alt="MindoraCraft crochet concept artwork" className="mx-auto aspect-[16/9] w-full max-w-md rounded-2xl object-cover" />
              <p className="mt-3 font-display text-xl text-burgundy">No crochet listings yet</p>
              <p className="text-xs text-ink/55">Concept artwork — machi photo dyal produit l bi3.</p>
              <a href="/admin?section=add&addCategory=crochet" onClick={(e) => { e.preventDefault(); navigate("add", { addCategory: CROCHET_CATEGORY }); }} className="btn mt-4">Add first Crochet listing</a>
            </div>
          )}
        </section>
      )}

      {activeTab === "categories" && (
        <section className="mt-4 space-y-3">
          <h2 className="font-display text-2xl text-burgundy">Categories</h2>
          <p className="text-sm text-ink/60">Kol category 3ndha link dyalha. Category jdida men Add listing ghadi tban hna automatiquement.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {allCategories.map((cat) => {
              const count = booksList.filter((b) => sameCategory(b.category, cat)).length;
              return (
                <a key={cat} href={`/admin?section=category&category=${categorySlug(cat)}`} onClick={(e) => { e.preventDefault(); navigate("category", { category: categorySlug(cat) }); }} className="glass book-card rounded-3xl p-5">
                  <p className="font-display text-xl text-burgundy">{cat}</p>
                  <p className="text-sm text-ink/60">{count} listing{count === 1 ? "" : "s"}{isCrochetCategory(cat) ? " · separate Crochet section" : ""}</p>
                  <p className="mt-2 text-xs font-semibold text-gold">/admin?section=category&category={categorySlug(cat)}</p>
                </a>
              );
            })}
          </div>
        </section>
      )}

      {activeTab === "category" && (
        <section className="mt-4 space-y-3">
          <a href="/admin?section=categories" onClick={(e) => { e.preventDefault(); navigate("categories"); }} className="text-sm font-semibold text-gold hover:underline">← All categories</a>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 className="font-display text-2xl text-burgundy">{categoryName} ({categoryListings.length})</h2>
            <a href={isCrochetCategory(categoryName) ? "/#crochet" : "/#books"} className="text-sm font-semibold text-gold hover:underline">View on site ↗</a>
          </div>
          {auditFor(categoryListings).map(renderListing)}
          {categoryListings.length === 0 && (
            <div className="glass rounded-3xl p-6 text-center">
              <p className="font-display text-xl text-burgundy">No listings in {categoryName} yet</p>
              <a href={`/admin?section=add&addCategory=${categorySlug(categoryName)}`} onClick={(e) => { e.preventDefault(); navigate("add", { addCategory: categoryName }); }} className="btn mt-4">Add listing in {categoryName}</a>
            </div>
          )}
        </section>
      )}

      {/* ADD / EDIT LISTING */}
      {activeTab === "add" && (
        <form onSubmit={publish} className="glass mt-4 space-y-4 rounded-3xl p-5">
          <div>
            <h2 className="font-display text-2xl text-burgundy">{editingId ? "Edit listing" : isCrochetCategory(category) ? "Add Crochet listing" : "Add listing"}</h2>
            <p className="text-sm text-ink/60">{isCrochetCategory(category) ? "Ghadi yban f Crochet bo7do, machi m3a ktoba." : "Khtar Category — Crochet kaymchi l blasto bo7do, w category jdida katban automatiquement."}</p>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Book Title</label>
            <input
              required
              className={inp}
              placeholder="Ex: Cozy Autumn Coloring Book"
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Folder / Book ID (bla espaces)</label>
            <input
              required
              disabled={Boolean(editingId)}
              className={inp}
              placeholder="Ex: cozy-autumn"
              value={id}
              onChange={(e) => setId(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Subtitle</label>
            <input
              className={inp}
              placeholder="Ex: 30 Relaxing Pages for Adults & Teens"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0">
              <label className="mb-1 block text-xs font-semibold" htmlFor="category-input">Category</label>
              <input
                id="category-input"
                className={inp}
                list="category-options"
                placeholder="Crochet, Coloring… wla kteb category jdida"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                onBlur={(e) => setCategory(normalizeCategory(e.target.value, ""))}
                autoComplete="off"
              />
              <datalist id="category-options">
                {allCategories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
              <p className="mt-1 text-[11px] leading-snug text-ink/55">Khtar men list (Crochet kayn) wla kteb smiya jdida — ghadi tzad bo7dha f site.</p>
            </div>
            <div className="min-w-0">
              <label className="mb-1 block text-xs font-semibold">Pages Count</label>
              <input
                type="number"
                required
                className={inp}
                value={pagesCount}
                onChange={(e) => setPagesCount(e.target.value)}
              />
            </div>
          </div>


          <div className="grid grid-cols-3 gap-3">
            <div className="min-w-0">
              <label className="mb-1 block text-xs font-semibold">Price ($)</label>
              <input
                type="number"
                step="0.01"
                required
                className={inp}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </div>
            <div className="min-w-0">
              <label className="mb-1 block text-xs font-semibold">Old Price ($)</label>
              <input
                type="number"
                step="0.01"
                required
                className={inp}
                value={originalPrice}
                onChange={(e) => setOriginalPrice(e.target.value)}
              />
            </div>
            <div className="min-w-0">
              <label className="mb-1 block text-xs font-semibold">Color</label>
              <input
                type="color"
                className="h-[46px] w-full rounded-xl border border-ink/15 bg-white p-1"
                value={accent}
                onChange={(e) => setAccent(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Google Drive PDF Link {editingId && "(khallih khawi ila ma-bghitich t-beddlo)"}
            </label>
            <input
              required={!editingId}
              className={inp}
              placeholder="Paste lien dyal Google Drive hna"
              value={driveUrl}
              onChange={(e) => setDriveUrl(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Description</label>
            <textarea
              rows={3}
              className={inp}
              placeholder="Wasf sghir dyal l-ktab..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Highlights (ikhtiyari — kol point f ster)
            </label>
            <textarea
              rows={3}
              className={inp}
              placeholder={"30 relaxing pages\nPrintable 8.5 x 11 PDF\nPrint unlimited copies"}
              value={highlights}
              onChange={(e) => setHighlights(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              SEO Keywords / Tags (ferreqhom b fasila ,)
            </label>
            <textarea
              rows={2}
              className={inp}
              placeholder="Ex: printable coloring book, relaxing pdf, adult coloring pages, cozy autumn"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Cover Image — Front {editingId ? "(ikhtiyari ila bghiti t-beddlo)" : "(Darouri)"}
            </label>
            <input
              type="file"
              accept="image/*"
              required={!editingId}
              onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)}
              className="w-full text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Preview Pages — Images west l-ktab (khtar 3 wla 4 tsawer)
            </label>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => setPreviewFiles(Array.from(e.target.files ?? []))}
              className="w-full text-sm"
            />
            {previewFiles.length > 0 && (
              <p className="mt-1 text-xs text-ink/60">{previewFiles.length} pages selected</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Back Cover Image — Nihaya dyal l-ktab (ikhtiyari)
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setBackCoverFile(e.target.files?.[0] ?? null)}
              className="w-full text-sm"
            />
          </div>

          <button disabled={busy} className="btn-gold w-full">
            {busy ? "Saving to GitHub..." : editingId ? "Save Changes" : isCrochetCategory(category) ? "Publish Crochet listing" : "Publish listing"}
          </button>
        </form>
      )}

      {/* TAB 2: SMART SEO SCORE & PINS */}
      {activeTab === "seo" && (
        <section className="glass mt-4 space-y-4 rounded-3xl p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-xl">Strict SEO Score (US)</h2>
              <p className="text-xs text-ink/60">
                100% requires strong copy, 7+ US keywords, format & slug
              </p>
            </div>
            <span className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-bold ${scoreBadge}`}>
              {liveSeo.score}%
            </span>
          </div>

          <div className="h-2.5 w-full overflow-hidden rounded-full bg-ink/10">
            <div
              className={`h-full transition-all duration-300 ${
                liveSeo.score >= 90
                  ? "bg-emerald-600"
                  : liveSeo.score >= 70
                  ? "bg-amber-500"
                  : "bg-red-600"
              }`}
              style={{ width: `${liveSeo.score}%` }}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={autoGenerateMissingCurrent}
              className="rounded-xl bg-ink px-3.5 py-2 text-xs font-semibold text-white"
            >
              Auto-Generate Missing SEO
            </button>
            <button
              type="button"
              onClick={() => setKeywords(liveSeo.keywords.join(", "))}
              className="rounded-xl border border-ink/20 bg-white px-3.5 py-2 text-xs font-semibold"
            >
              Use Smart US Keywords
            </button>
          </div>

          <div className="space-y-1.5">
            {liveSeo.checks.map((c) => (
              <div key={c.label} className="rounded-xl bg-white/85 px-3 py-2 text-xs">
                <div className="flex items-center justify-between font-semibold">
                  <span>{c.label}</span>
                  <span className={c.ok ? "text-emerald-700" : "text-amber-700"}>
                    {c.points}/{c.maxPoints}
                  </span>
                </div>
                {!c.ok && <p className="mt-0.5 text-ink/70">{c.tip}</p>}
              </div>
            ))}
          </div>

          <div className="space-y-2 rounded-2xl border border-ink/10 bg-white/85 p-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold">Pinterest Pin Title</span>
              <button
                type="button"
                onClick={() => copyText(liveSeo.pinTitle, "pinTitle")}
                className="rounded-md bg-ink/10 px-2 py-0.5 font-medium"
              >
                {copiedKey === "pinTitle" ? "Copied" : "Copy"}
              </button>
            </div>
            <p className="break-words text-ink/80">{liveSeo.pinTitle}</p>

            <div className="flex items-center justify-between pt-1">
              <span className="font-semibold">Pinterest Pin Description</span>
              <button
                type="button"
                onClick={() => copyText(liveSeo.pinDescription, "pinDesc")}
                className="rounded-md bg-ink/10 px-2 py-0.5 font-medium"
              >
                {copiedKey === "pinDesc" ? "Copied" : "Copy"}
              </button>
            </div>
            <p className="break-words text-ink/80">{liveSeo.pinDescription}</p>

            <div className="flex items-center justify-between pt-1">
              <span className="font-semibold">US Search Keywords</span>
              <button
                type="button"
                onClick={() => copyText(liveSeo.keywords.join(", "), "pinKw")}
                className="rounded-md bg-ink/10 px-2 py-0.5 font-medium"
              >
                {copiedKey === "pinKw" ? "Copied" : "Copy"}
              </button>
            </div>
            <p className="break-words text-ink/80">{liveSeo.keywords.join(", ")}</p>
          </div>
        </section>
      )}

      {/* TAB 4: REAL-TIME ANALYTICS */}
      {activeTab === "analytics" && (
        <section className="glass mt-4 space-y-4 rounded-3xl p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-display text-2xl text-burgundy">Analytics — Visitors</h2>
              <p className="text-xs text-ink/60">Real data men Upstash Redis — chhal dkhol, menin jaw, w chnou chafou.</p>
            </div>
            <button
              type="button"
              disabled={loadingAnalytics}
              onClick={fetchAnalytics}
              className="btn shrink-0 !px-4 !py-2 text-xs"
            >
              {loadingAnalytics ? "Loading..." : "Refresh"}
            </button>
          </div>

          {!analytics ? (
            <p className="rounded-2xl bg-white/80 p-4 text-xs text-ink/70">
              Kteb Admin Password lfoq w wrrek 3la <strong>Refresh</strong> bach t-chouf z-ziyarat,
              d-dowal, w l-ktoba li t-chafo.
            </p>
          ) : (
            <>
              {/* Period Switcher: Today / Yesterday / 7 Days / 1 Month */}
              <div className="rounded-2xl bg-white/90 p-3.5">
                <div className="mb-2.5 grid grid-cols-4 gap-1 rounded-xl bg-ink/5 p-1 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setPeriod("today")}
                    className={`rounded-lg py-1.5 transition ${
                      period === "today" ? "bg-burgundy text-white" : "text-ink/70"
                    }`}
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => setPeriod("yesterday")}
                    className={`rounded-lg py-1.5 transition ${
                      period === "yesterday" ? "bg-burgundy text-white" : "text-ink/70"
                    }`}
                  >
                    Yesterday
                  </button>
                  <button
                    type="button"
                    onClick={() => setPeriod("sevenDays")}
                    className={`rounded-lg py-1.5 transition ${
                      period === "sevenDays" ? "bg-burgundy text-white" : "text-ink/70"
                    }`}
                  >
                    7 Days
                  </button>
                  <button
                    type="button"
                    onClick={() => setPeriod("oneMonth")}
                    className={`rounded-lg py-1.5 transition ${
                      period === "oneMonth" ? "bg-burgundy text-white" : "text-ink/70"
                    }`}
                  >
                    1 Month
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="min-w-0 rounded-xl bg-ink/[0.03] p-3">
                    <p className="truncate text-[11px] text-ink/60">Period Views</p>
                    <p className="mt-1 font-display text-lg font-bold">{activePeriodStats.views}</p>
                  </div>
                  <div className="min-w-0 rounded-xl bg-ink/[0.03] p-3">
                    <p className="truncate text-[11px] text-ink/60">Period Human Engaged</p>
                    <p className="mt-1 font-display text-lg font-bold text-emerald-700">
                      {activePeriodStats.humans}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="min-w-0 rounded-2xl bg-white/90 p-3">
                  <p className="truncate text-[11px] text-ink/60">Total Views</p>
                  <p className="mt-1 font-display text-xl font-bold">{analytics.totalViews}</p>
                </div>
                <div className="min-w-0 rounded-2xl bg-white/90 p-3">
                  <p className="truncate text-[11px] text-ink/60">Period Views</p>
                  <p className="mt-1 font-display text-xl font-bold text-emerald-700">
                    {activePeriodStats.views}
                  </p>
                </div>
                <div className="min-w-0 rounded-2xl bg-white/90 p-3">
                  <p className="truncate text-[11px] text-ink/60">Period Checkouts</p>
                  <p className="mt-1 font-display text-xl font-bold text-amber-700">
                    {activePeriodStats.checkouts}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="min-w-0 rounded-2xl bg-white/90 p-3.5">
                  <p className="truncate text-[11px] text-ink/60">Period Sales</p>
                  <p className="mt-1 font-display text-xl font-bold text-emerald-700">
                    {activePeriodStats.sales}
                  </p>
                </div>
                <div className="min-w-0 rounded-2xl bg-white/90 p-3.5">
                  <p className="truncate text-[11px] text-ink/60">Period Revenue ($)</p>
                  <p className="mt-1 font-display text-xl font-bold text-ink">
                    ${activePeriodStats.revenue.toFixed(2)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="min-w-0 rounded-2xl bg-white/90 p-3.5">
                  <p className="truncate text-[11px] text-ink/60">Period Human Engaged</p>
                  <p className="mt-1 font-display text-xl font-bold text-emerald-700">
                    {activePeriodStats.humans}
                  </p>
                </div>
                <div className="min-w-0 rounded-2xl bg-white/90 p-3.5">
                  <p className="truncate text-[11px] text-ink/60">Suspected Bots</p>
                  <p className="mt-1 font-display text-xl font-bold text-red-700">
                    {analytics.suspectedBots ?? 0}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-white/90 p-4 text-xs">
                <p className="mb-2 font-semibold">Traffic Sources</p>
                {!analytics.sources || analytics.sources.length === 0 ? (
                  <p className="text-ink/50">No traffic source data yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {analytics.sources.map((s) => {
                      const engagedCount = humanSourceMap.get(s.name) ?? 0;
                      return (
                        <div
                          key={s.name}
                          className="flex items-center justify-between border-b border-ink/5 pb-1 last:border-0"
                        >
                          <span className="font-medium">{s.name}</span>
                          <span className="shrink-0 font-bold">
                            {s.count} visits
                            {engagedCount > 0 && (
                              <span className="ml-1.5 text-emerald-700">
                                ({engagedCount} human)
                              </span>
                            )}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-white/90 p-4 text-xs">
                <p className="mb-2 font-semibold">Top Countries</p>
                {analytics.countries.length === 0 ? (
                  <p className="text-ink/50">No country data yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {analytics.countries.map((c) => (
                      <div
                        key={c.name}
                        className="flex items-center justify-between border-b border-ink/5 pb-1 last:border-0"
                      >
                        <span className="font-medium">{c.name}</span>
                        <span className="font-bold">{c.count}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-white/90 p-4 text-xs">
                <p className="mb-2 font-semibold">Human Engaged Books</p>
                {!analytics.humanBooks || analytics.humanBooks.length === 0 ? (
                  <p className="text-ink/50">No engaged book views yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {analytics.humanBooks.map((b) => {
                      const found = booksList.find((item) => item.id === b.name);
                      return (
                        <div
                          key={b.name}
                          className="flex items-center justify-between border-b border-ink/5 pb-1 last:border-0"
                        >
                          {found ? <a href={`/book/${found.id}`} target="_blank" rel="noreferrer" className="truncate pr-2 font-medium text-burgundy hover:underline">{found.title} ↗</a> : <span className="truncate pr-2 font-medium">{b.name}</span>}
                          <span className="shrink-0 font-bold text-emerald-700">
                            {b.count} engaged
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-white/90 p-4 text-xs">
                <p className="mb-2 font-semibold">Most Viewed Books (All)</p>
                {analytics.books.length === 0 ? (
                  <p className="text-ink/50">No book views yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {analytics.books.map((b) => {
                      const found = booksList.find((item) => item.id === b.name);
                      return (
                        <div
                          key={b.name}
                          className="flex items-center justify-between border-b border-ink/5 pb-1 last:border-0"
                        >
                          {found ? <a href={`/book/${found.id}`} target="_blank" rel="noreferrer" className="truncate pr-2 font-medium text-burgundy hover:underline">{found.title} ↗</a> : <span className="truncate pr-2 font-medium">{b.name}</span>}
                          <span className="shrink-0 font-bold">{b.count} views</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-white/90 p-4 text-xs">
                <p className="mb-2 font-semibold">Top Checkout Books</p>
                {!analytics.checkoutBooks || analytics.checkoutBooks.length === 0 ? (
                  <p className="text-ink/50">No checkout clicks yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {analytics.checkoutBooks.map((b) => {
                      const found = booksList.find((item) => item.id === b.name);
                      return (
                        <div
                          key={b.name}
                          className="flex items-center justify-between border-b border-ink/5 pb-1 last:border-0"
                        >
                          {found ? <a href={`/book/${found.id}`} target="_blank" rel="noreferrer" className="truncate pr-2 font-medium text-burgundy hover:underline">{found.title} ↗</a> : <span className="truncate pr-2 font-medium">{b.name}</span>}
                          <span className="shrink-0 font-bold">{b.count} clicks</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {analytics.saleBooks && analytics.saleBooks.length > 0 && (
                <div className="rounded-2xl bg-white/90 p-4 text-xs">
                  <p className="mb-2 font-semibold">Top Sold Books</p>
                  <div className="space-y-1.5">
                    {analytics.saleBooks.map((b) => {
                      const found = booksList.find((item) => item.id === b.name);
                      return (
                        <div
                          key={b.name}
                          className="flex items-center justify-between border-b border-ink/5 pb-1 last:border-0"
                        >
                          {found ? <a href={`/book/${found.id}`} target="_blank" rel="noreferrer" className="truncate pr-2 font-medium text-burgundy hover:underline">{found.title} ↗</a> : <span className="truncate pr-2 font-medium">{b.name}</span>}
                          <span className="shrink-0 font-bold text-emerald-700">
                            {b.count} sold
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      )}
      </div>
    </main>
  );
}
