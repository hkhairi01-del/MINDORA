"use client";
import OrderNotifications from "@/components/OrderNotifications";
import { useEffect, useMemo, useState } from "react";
import { BOOKS, type Book } from "@/data/books";
import LiveMap, { type LiveVisitor } from "@/components/LiveMap";
import { CROCHET_CATEGORY, DEFAULT_BOOK_CATEGORIES, DEFAULT_CATEGORIES, categorySlug, isCrochetCategory, normalizeCategory, sameCategory, uniqueCategories } from "@/lib/categories";

type FormMode = "books" | "crochet";
type AdminSection = "dashboard" | "books" | "crochet" | "categories" | "category" | "add" | "seo" | "analytics" | "orders" | "settings";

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

type NamedCount = { name: string; count: number };

type PeriodStats = {
  days?: string[];
  views: number;
  humans: number;
  bots: number;
  checkouts: number;
  sales: number;
  revenue: number;
  countries: NamedCount[];
  sources: NamedCount[];
  humanSources: NamedCount[];
  books: NamedCount[];
  humanBooks: NamedCount[];
  checkoutBooks: NamedCount[];
  saleBooks: NamedCount[];
  pages: NamedCount[];
};

type AllTimeStats = {
  views: number;
  humans: number;
  bots: number;
  checkouts: number;
  sales: number;
  revenue: number;
  countries: NamedCount[];
  sources: NamedCount[];
  humanSources: NamedCount[];
  books: NamedCount[];
  humanBooks: NamedCount[];
  checkoutBooks: NamedCount[];
  saleBooks: NamedCount[];
  pages: NamedCount[];
};

type OrderRecord = {
  id: string; date: string; email: string; name: string;
  amountCents: number; country: string; downloadSent: boolean;
  items: { id: string; title: string; qty: number; kind: "books" | "crochet" }[];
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
  timeZone?: string;
  today?: string;
  breakdownNote?: string;
  allTime?: AllTimeStats;
  liveVisitors?: LiveVisitor[];
  orders?: OrderRecord[];
  periods?: {
    today: PeriodStats;
    yesterday: PeriodStats;
    sevenDays: PeriodStats;
    oneMonth: PeriodStats;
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
  const audiencePhrase = /crochet/i.test(params.category)
    ? "amigurumi crochet pattern instant download"
    : /kid|child|ages?\s*\d|preschool|kindergarten/i.test(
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
  const isCrochetSeo = /crochet/i.test(params.category);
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
    label: isCrochetSeo ? "Highlights & Listing Photos" : "Highlights & Book Visuals",
    points: mediaPts,
    maxPoints: 15,
    ok: mediaPts === 15,
    tip: !hlOk
      ? "Add at least 3 highlights (one per line)."
      : "Include a cover photo and at least 2 preview photos.",
  });

  const slugOk = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(params.id.trim());
  const pinTitle = (
    isCrochetSeo
      ? `${title || "Crochet Pattern"} — Amigurumi Pattern PDF Instant Download`
      : `${title || `${category} Book`} — Printable PDF (${params.pagesCount || 24} Pages)`
  ).slice(0, 100);
  const pinOk = slugOk && pinTitle.length <= 100 && title.length >= 10;
  const pinPts = (slugOk ? 7 : 0) + (pinOk ? 8 : 0);
  checks.push({
    label: isCrochetSeo ? "Pattern URL Slug & Pin Title" : "Book URL Slug & Pin Title",
    points: pinPts,
    maxPoints: 15,
    ok: pinPts === 15,
    tip: !slugOk
      ? "Book ID must use lowercase letters, numbers, and hyphens only."
      : "Ensure a clear title so the Pin title stays under 100 chars.",
  });

  const score = checks.reduce((acc, c) => acc + c.points, 0);
  const smartKw = buildSmartKeywords({
    title,
    subtitle,
    category,
    pagesCount: params.pagesCount,
    existingKeywords: cleanKw,
  });

  const pinDescription = isCrochetSeo
    ? `${subtitle || `${title} step-by-step crochet pattern.`} ${params.pagesCount || ""}-page PDF pattern with materials list — instant download to print or use on your tablet. Available from MindoraCraft.`
    : `${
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


function useObjectUrls(files: File[]): string[] {
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    const next = files.map((f) => URL.createObjectURL(f));
    setUrls(next);
    return () => next.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);
  return urls;
}

function ImageDropzone(props: {
  label: string;
  hint: string;
  files: File[];
  multiple?: boolean;
  required?: boolean;
  existingUrl?: string;
  onChange: (files: File[]) => void;
}) {
  const previews = useObjectUrls(props.files);
  const inputId = useMemo(
    () => `upload-${props.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    [props.label]
  );
  return (
    <div>
      <label className="mb-1 block text-xs font-semibold" htmlFor={inputId}>{props.label}</label>
      <label
        htmlFor={inputId}
        className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-gold/60 bg-cream/60 px-4 py-5 text-center transition hover:border-burgundy hover:bg-cream"
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-burgundy font-display text-xl text-cream">+</span>
        <span className="text-sm font-semibold text-burgundy">
          {props.files.length > 0 ? "Beddel / zid tsawer" : "Khtar tsawra"}
        </span>
        <span className="text-[11px] leading-snug text-ink/55">{props.hint}</span>
      </label>
      <input
        id={inputId}
        type="file"
        accept="image/*"
        multiple={props.multiple}
        required={props.required && props.files.length === 0 && !props.existingUrl}
        className="sr-only"
        onChange={(e) => {
          const picked = Array.from(e.target.files ?? []);
          if (picked.length === 0) return;
          props.onChange(props.multiple ? [...props.files, ...picked] : [picked[0]]);
          e.target.value = "";
        }}
      />
      {props.files.length === 0 && props.existingUrl && (
        <div className="mt-2 flex items-center gap-3 rounded-xl bg-white/80 p-2">
          <img src={props.existingUrl} alt="" className="h-14 w-12 rounded-lg border border-gold/40 object-cover" />
          <p className="text-xs text-ink/60">Tsawra l7aliya — khtar jdida ila bghiti tbeddelha.</p>
        </div>
      )}
      {props.files.length > 0 && (
        <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {props.files.map((file, i) => (
            <li key={`${file.name}-${i}`} className="relative overflow-hidden rounded-xl border border-gold/40 bg-white">
              {previews[i] && <img src={previews[i]} alt={file.name} className="aspect-[4/5] w-full object-cover" />}
              <p className="truncate px-2 py-1.5 text-[11px] text-ink/70">{file.name}</p>
              <button
                type="button"
                aria-label={`Remove ${file.name}`}
                onClick={() => props.onChange(props.files.filter((_, j) => j !== i))}
                className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-burgundy text-sm font-bold text-white shadow"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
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
  const [formMode, setFormMode] = useState<FormMode>("books");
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
  const [kindFilter, setKindFilter] = useState<"all" | "books" | "crochet">("all");

  // Admin's own visits never count in stats/map.
  useEffect(() => {
    if (password) { try { localStorage.setItem("mindora_admin", "1"); } catch {} }
  }, [password]);

  // Live refresh while panel data sections are open.
  useEffect(() => {
    if (!password || !["dashboard", "analytics", "orders"].includes(activeTab)) return;
    const t = setInterval(() => { fetchAnalytics(); }, 15000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [password, activeTab]);

  useEffect(() => {
    setBooksList(BOOKS);
    const readUrl = () => {
      const q = new URLSearchParams(window.location.search);
      const sec = q.get("section") as AdminSection | null;
      const valid: AdminSection[] = ["dashboard","books","crochet","categories","category","add","seo","analytics","orders","settings"];
      if (sec && valid.includes(sec)) setActiveTab(sec);
      setSectionCategory(q.get("category") ?? "");
      const cat = q.get("addCategory");
      if (sec === "add") {
        // Mode comes from the link, never from whatever category was typed last.
        if (cat && isCrochetCategory(cat)) {
          setFormMode("crochet");
          setCategory(CROCHET_CATEGORY);
          setPrice(""); setOriginalPrice(""); setPagesCount(""); setAccent("#5C0E1E");
        } else {
          setFormMode("books");
          setCategory(cat && categorySlug(cat) !== "books" ? normalizeCategory(cat) : "Coloring");
          setPrice("8.99"); setOriginalPrice("14.99"); setPagesCount("24"); setAccent("#C2410C");
        }
      }
    };
    readUrl();
    window.addEventListener("popstate", readUrl);
    return () => window.removeEventListener("popstate", readUrl);
  }, []);

  function navigate(section: AdminSection, opts?: { category?: string; addCategory?: string; formMode?: FormMode }) {
    setActiveTab(section);
    if (opts?.category !== undefined) setSectionCategory(opts.category);
    let addParam: string | undefined;
    if (section === "add" && !editingId) {
      const mode: FormMode = opts?.formMode ?? (opts?.addCategory && isCrochetCategory(opts.addCategory) ? "crochet" : "books");
      setFormMode(mode);
      if (mode === "crochet") {
        setCategory(CROCHET_CATEGORY);
        addParam = "crochet";
      } else {
        const bookCat = opts?.addCategory && categorySlug(opts.addCategory) !== "books" && !isCrochetCategory(opts.addCategory)
          ? normalizeCategory(opts.addCategory) : "Coloring";
        setCategory(bookCat);
        addParam = opts?.addCategory ? categorySlug(bookCat) : "books";
      }
      applyFreshDefaults(mode);
    }
    const q = new URLSearchParams({ section });
    if (section === "category" && opts?.category) q.set("category", opts.category);
    if (section === "add" && addParam) q.set("addCategory", addParam);
    window.history.pushState(null, "", `/admin?${q.toString()}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
    if ((section === "analytics" || section === "dashboard" || section === "orders") && password && !analytics) fetchAnalytics();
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

  const bookCategories = useMemo(
    () => uniqueCategories([...DEFAULT_BOOK_CATEGORIES, ...bookListings.map((b) => b.category)]),
    [bookListings]
  );
  const formCategories = formMode === "crochet" ? [CROCHET_CATEGORY] : bookCategories;
  const activeCategory = formMode === "crochet" ? CROCHET_CATEGORY : normalizeCategory(category, "Activities");
  const isCrochet = formMode === "crochet";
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

    const crochetMode = formMode === "crochet";
    const nextSubtitle =
      subtitle.trim().length >= 20
        ? subtitle.trim()
        : crochetMode
          ? `${parsedPages}-page step-by-step crochet pattern PDF — instant download`
          : `Printable ${cleanCategory} PDF Book — US Letter (8.5" x 11") Instant Download`;

    const nextDesc =
      description.trim().length >= 110 && /pdf|8\.5|11|letter|print|download/i.test(description)
        ? description.trim()
        : crochetMode
          ? `${
              description.trim() ? `${description.trim()} ` : ""
            }Includes a ${parsedPages}-page step-by-step crochet pattern PDF with materials list and abbreviations. Instant download — print it or follow along on your tablet. Digital pattern only, no physical item will be shipped.`
          : `${
              description.trim() ? `${description.trim()} ` : ""
            }Includes ${parsedPages} printable pages formatted for US Letter (8.5" x 11"). Instant PDF download — print unlimited copies at home or use on your iPad.`;

    const defaultHl = crochetMode
      ? [
          `${parsedPages}-page step-by-step PDF pattern`,
          "Materials list & abbreviations included",
          "Instant download — print or use on tablet",
        ]
      : [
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

  // Crochet listings start clean: no book defaults (8.99 / 14.99 / 24 pages /
  // orange) leaking into a pattern listing. Books keep their usual defaults.
  function applyFreshDefaults(mode: FormMode) {
    if (mode === "crochet") {
      setPrice("");
      setOriginalPrice("");
      setPagesCount("");
      setAccent("#5C0E1E");
    } else {
      setPrice("8.99");
      setOriginalPrice("14.99");
      setPagesCount("24");
      setAccent("#C2410C");
    }
  }

  // Explicit mode switch: only category + untouched defaults change,
  // the other mode's categories are never touched.
  function switchFormMode(mode: FormMode) {
    if (editingId) return;
    setFormMode(mode);
    setCategory(mode === "crochet" ? CROCHET_CATEGORY : "Coloring");
    applyFreshDefaults(mode);
    window.history.pushState(null, "", `/admin?section=add&addCategory=${mode === "crochet" ? "crochet" : "books"}`);
  }

  function resetForm(nextCategory = "Coloring", mode: FormMode = isCrochetCategory(nextCategory) ? "crochet" : "books") {
    setEditingId(null);
    setFormMode(mode);
    setId("");
    setTitle("");
    setSubtitle("");
    setCategory(mode === "crochet" ? CROCHET_CATEGORY : nextCategory);
    applyFreshDefaults(mode);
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
    setFormMode(isCrochetCategory(book.category) ? "crochet" : "books");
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
    setActiveTab("add");
    window.history.pushState(null, "", "/admin?section=add");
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
    const finalCategory = formMode === "crochet" ? CROCHET_CATEGORY : normalizeCategory(category, "");
    if (!finalCategory) return setMsg({ text: "Kteb smiya dyal l-Category jdida." });
    if (formMode === "books" && isCrochetCategory(finalCategory))
      return setMsg({ text: "Had l-form dyal Books — bach tzid Crochet, sta3mel Add Crochet listing." });
    if (!editingId && !coverFile) return setMsg({ text: formMode === "crochet" ? "Khtar Listing Cover Photo awalan." : "Khtar taswira dyal l-Cover awalan." });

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
          ? "Listing t-beddel! Tsena dqiqa bma y-salii Vercel Build."
          : formMode === "crochet"
            ? "Crochet listing t-zad! Tsena dqiqa bma y-salii Vercel Build w ghadi yban f Crochet."
            : "L-ktab t-zad! Tsena dqiqa bma y-salii Vercel Build w ghadi yban f site.",
        link: data.adsLink,
      });
      resetForm(finalCategory, formMode);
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

  const EMPTY_PERIOD: PeriodStats = { days: [], views: 0, humans: 0, bots: 0, checkouts: 0, sales: 0, revenue: 0, countries: [], sources: [], humanSources: [], books: [], humanBooks: [], checkoutBooks: [], saleBooks: [], pages: [] };

  // Strictly the selected period only — never fall back to all-time totals.
  const activePeriodStats = useMemo<PeriodStats>(() => {
    const raw = analytics?.periods?.[period];
    if (!raw) return EMPTY_PERIOD;
    return {
      days: raw.days ?? [],
      views: Number(raw.views ?? 0),
      humans: Number(raw.humans ?? 0),
      bots: Number(raw.bots ?? 0),
      checkouts: Number(raw.checkouts ?? 0),
      sales: Number(raw.sales ?? 0),
      revenue: Number(raw.revenue ?? 0),
      countries: raw.countries ?? [],
      sources: raw.sources ?? [],
      humanSources: raw.humanSources ?? [],
      books: raw.books ?? [],
      humanBooks: raw.humanBooks ?? [],
      checkoutBooks: raw.checkoutBooks ?? [],
      saleBooks: raw.saleBooks ?? [],
      pages: raw.pages ?? [],
    };
  }, [analytics, period]);

  const humanSourceMap = useMemo(() => {
    const map = new Map<string, number>();
    activePeriodStats.humanSources.forEach((src) => map.set(src.name, src.count));
    return map;
  }, [activePeriodStats.humanSources]);

  const periodLabel =
    period === "today" ? "Today" : period === "yesterday" ? "Yesterday" : period === "sevenDays" ? "Last 7 days" : "Last 30 days";
  const periodRange =
    activePeriodStats.days && activePeriodStats.days.length > 0
      ? activePeriodStats.days.length === 1
        ? activePeriodStats.days[0]
        : `${activePeriodStats.days[activePeriodStats.days.length - 1]} → ${activePeriodStats.days[0]}`
      : "";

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

  const kindOf = (bookId: string) => {
    const b = booksList.find((x) => x.id === bookId);
    return b && isCrochetCategory(b.category) ? "crochet" : "books";
  };
  const filterNamed = (list: NamedCount[]) =>
    kindFilter === "all" ? list : list.filter((x) => kindOf(x.name) === kindFilter);
  const sumNamed = (list: NamedCount[]) => filterNamed(list).reduce((a, x) => a + x.count, 0);
  // Views reconciliation: "views" counts every pageview (home, category,
  // product, bots included). Product views are the subset with a bookId.
  // Books + Crochet + other pages must equal page views.
  const sumKind = (list: NamedCount[], kind: "books" | "crochet") =>
    list.filter((x) => kindOf(x.name) === kind).reduce((a, x) => a + x.count, 0);
  const bookProductViews = sumKind(activePeriodStats.books, "books");
  const crochetProductViews = sumKind(activePeriodStats.books, "crochet");
  const otherPageViews = Math.max(0, activePeriodStats.views - bookProductViews - crochetProductViews);
  const liveFiltered = (analytics?.liveVisitors ?? []).filter(
    (v) => kindFilter === "all" || v.kind === kindFilter || v.kind === "site"
  );
  const ordersFiltered = (analytics?.orders ?? []).filter(
    (o) => kindFilter === "all" || o.items.some((i) => i.kind === kindFilter)
  );
  const periodPills = (
    <div className="grid grid-cols-4 gap-1 rounded-xl bg-ink/5 p-1 text-[11px] font-semibold">
      {([["today","Today"],["yesterday","Yesterday"],["sevenDays","7 Days"],["oneMonth","1 Month"]] as const).map(([k,label]) => (
        <button key={k} type="button" onClick={() => setPeriod(k)}
          className={`rounded-lg py-1.5 ${period === k ? "bg-burgundy text-white" : "text-ink/70"}`}>{label}</button>
      ))}
    </div>
  );
  const kindPills = (
    <div className="grid grid-cols-3 gap-1 rounded-xl bg-ink/5 p-1 text-[11px] font-semibold">
      {([["all","All"],["books","Books"],["crochet","Crochet"]] as const).map(([k,label]) => (
        <button key={k} type="button" onClick={() => setKindFilter(k)}
          className={`rounded-lg py-1.5 ${kindFilter === k ? "bg-gold text-burgundy" : "text-ink/70"}`}>{label}</button>
      ))}
    </div>
  );

  const navItems: { section: AdminSection; label: string; count?: number }[] = [
    { section: "dashboard", label: "Dashboard" },
    { section: "books", label: "Books", count: bookListings.length },
    { section: "crochet", label: "Crochet", count: crochetListings.length },
    { section: "categories", label: "Categories", count: usedCategories.length },
    { section: "add", label: editingId ? "Edit listing" : "Add listing" },
    { section: "orders", label: "Orders", count: analytics?.orders?.length },
    { section: "seo", label: `SEO ${liveSeo.score}%` },
    { section: "analytics", label: "Analytics" },
    { section: "settings", label: "Settings" },
  ];

  return (
    <main className="mx-auto grid w-full max-w-6xl gap-5 overflow-x-hidden px-4 py-6 pb-24 lg:grid-cols-[240px_minmax(0,1fr)] lg:py-10 lg:pb-10">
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
            onClick={() => resetForm()}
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
          <div className="glass space-y-2 rounded-3xl p-4">
            {periodPills}
            {kindPills}
            {!analytics && (
              <button type="button" disabled={loadingAnalytics || !password} onClick={fetchAnalytics} className="btn w-full">
                {loadingAnalytics ? "Loading..." : password ? "Load live data" : "Dkhel Admin Password lfou9"}
              </button>
            )}
          </div>
          <LiveMap visitors={liveFiltered} />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { label: kindFilter === "all" ? "Revenue" : "Revenue (all)", value: `$${activePeriodStats.revenue.toFixed(2)}` },
              { label: "Sales", value: String(kindFilter === "all" ? activePeriodStats.sales : sumNamed(activePeriodStats.saleBooks)) },
              { label: "Buy clicks", value: String(kindFilter === "all" ? activePeriodStats.checkouts : sumNamed(activePeriodStats.checkoutBooks)) },
              { label: kindFilter === "all" ? "Page views" : kindFilter === "books" ? "Book views" : "Crochet views", value: String(kindFilter === "all" ? activePeriodStats.views : sumNamed(activePeriodStats.books)) },
            ].map((c) => (
              <div key={c.label} className="glass rounded-3xl p-4">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-gold">{c.label} · {periodLabel}</p>
                <p className="mt-1 font-display text-3xl font-bold text-burgundy">{analytics ? c.value : "—"}</p>
              </div>
            ))}
          </div>
          {analytics && (
            <p className="px-1 text-xs leading-relaxed text-ink/60">
              Page views {activePeriodStats.views} = Books {bookProductViews} + Crochet {crochetProductViews} + other pages {otherPageViews} (home/category).
              Book/Crochet views count product pages only.
            </p>
          )}
          <div className="glass rounded-3xl p-5">
            <h2 className="font-display text-xl text-burgundy">Top products · {periodLabel}</h2>
            {filterNamed(activePeriodStats.humanBooks).length === 0 ? (
              <p className="mt-2 text-sm text-ink/60">—</p>
            ) : (
              <ul className="mt-2 space-y-1.5 text-sm">
                {filterNamed(activePeriodStats.humanBooks).slice(0, 8).map((x) => (
                  <li key={x.name} className="flex justify-between gap-2">
                    <span className="truncate">{booksList.find((b) => b.id === x.name)?.title ?? x.name}</span>
                    <strong>{x.count} engaged</strong>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { label: "Books", value: bookListings.length, sec: "books" as AdminSection },
              { label: "Crochet", value: crochetListings.length, sec: "crochet" as AdminSection },
              { label: "Orders", value: analytics?.orders?.length ?? 0, sec: "orders" as AdminSection },
              { label: "Categories", value: usedCategories.length, sec: "categories" as AdminSection },
            ].map((c) => (
              <a key={c.label} href={`/admin?section=${c.sec}`} onClick={(e) => { e.preventDefault(); navigate(c.sec); }} className="glass book-card rounded-3xl p-4">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-gold">{c.label}</p>
                <p className="mt-1 font-display text-3xl font-bold text-burgundy">{c.value}</p>
              </a>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <a href="/admin?section=add&addCategory=books" onClick={(e) => { e.preventDefault(); navigate("add", { formMode: "books" }); }} className="glass book-card rounded-3xl p-5"><h3 className="font-display text-lg text-burgundy">+ Add a Book</h3></a>
            <a href="/admin?section=add&addCategory=crochet" onClick={(e) => { e.preventDefault(); navigate("add", { addCategory: CROCHET_CATEGORY }); }} className="glass book-card rounded-3xl p-5"><h3 className="font-display text-lg text-burgundy">+ Add Crochet</h3></a>
          </div>
        </section>
      )}

      {activeTab === "orders" && <OrderNotifications password={password} />}

      {activeTab === "books" && (
        <section className="mt-4 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div><h2 className="font-display text-2xl text-burgundy">Books ({bookListings.length})</h2><p className="text-sm text-ink/60">Ghir ktoba — Crochet ma kaynch hna.</p></div>
            <a href="/admin?section=add&addCategory=books" onClick={(e) => { e.preventDefault(); navigate("add", { formMode: "books" }); }} className="btn">+ Add Book</a>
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
            <a href="/admin?section=add&addCategory=crochet" onClick={(e) => { e.preventDefault(); navigate("add", { addCategory: CROCHET_CATEGORY }); }} className="btn">+ Add Crochet</a>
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
            <h2 className="font-display text-2xl text-burgundy">{editingId ? "Edit listing" : isCrochet ? "Add Crochet listing" : "Add Book listing"}</h2>
            <p className="text-sm text-ink/60">{isCrochet ? "Ghadi yban f Crochet bo7do, machi m3a ktoba." : "Ghadi yban f Books bo7do. Khtar category dyal ktoba wla kteb wa7da jdida."}</p>
            {!editingId && (
              <div className="mt-3 grid grid-cols-2 gap-1 rounded-2xl bg-ink/5 p-1" role="tablist" aria-label="Listing type">
                <button type="button" role="tab" aria-selected={!isCrochet} onClick={() => switchFormMode("books")} className={`rounded-xl px-3 py-2 text-sm font-semibold ${!isCrochet ? "bg-burgundy text-cream" : "text-ink/60"}`}>📚 Add Book</button>
                <button type="button" role="tab" aria-selected={isCrochet} onClick={() => switchFormMode("crochet")} className={`rounded-xl px-3 py-2 text-sm font-semibold ${isCrochet ? "bg-burgundy text-cream" : "text-ink/60"}`}>🧶 Add Crochet</button>
              </div>
            )}
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">{isCrochet ? "Pattern Title" : "Book Title"}</label>
            <input
              required
              className={inp}
              placeholder={isCrochet ? "Ex: Santa Cat Amigurumi Crochet Pattern PDF" : "Ex: Cozy Autumn Coloring Book"}
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">{isCrochet ? "Pattern ID (bla espaces)" : "Folder / Book ID (bla espaces)"}</label>
            <input
              required
              disabled={Boolean(editingId)}
              className={inp}
              placeholder={isCrochet ? "Ex: santa-christmas-cat" : "Ex: cozy-autumn"}
              value={id}
              onChange={(e) => setId(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Subtitle</label>
            <input
              className={inp}
              placeholder={isCrochet ? "Ex: 8-page step-by-step amigurumi pattern with hat & beard — instant PDF download" : "Ex: 30 Relaxing Pages for Adults & Teens"}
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
                placeholder={isCrochet ? "Crochet" : "Coloring, Reading… wla kteb category jdida"}
                value={isCrochet ? CROCHET_CATEGORY : category}
                readOnly={isCrochet}
                onChange={(e) => { if (!isCrochet) setCategory(e.target.value); }}
                onBlur={(e) => { if (!isCrochet) setCategory(normalizeCategory(e.target.value, "")); }}
                autoComplete="off"
              />
              <datalist id="category-options">
                {formCategories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
              {isCrochet ? (
                <p className="mt-1 text-[11px] leading-snug text-ink/55">Category Crochet sabit — listing ghadi yban f Crochet bo7do.</p>
              ) : (
                <>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {bookCategories.map((c) => (
                      <button key={c} type="button" onClick={() => setCategory(c)} className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${sameCategory(category, c) ? "border-burgundy bg-burgundy text-cream" : "border-gold/50 text-burgundy"}`}>{c}</button>
                    ))}
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-ink/55">Khtar category dyal ktoba men lfo9, wla kteb smiya jdida — ghadi tzad bo7dha f Books.</p>
                </>
              )}
            </div>
            <div className="min-w-0">
              <label className="mb-1 block text-xs font-semibold">Pages Count</label>
              <input
                type="number"
                required
                min="1"
                placeholder={isCrochet ? "Ex: 8" : "Ex: 24"}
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
                min="0"
                placeholder={isCrochet ? "Ex: 5.99" : "Ex: 8.99"}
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
                min="0"
                placeholder={isCrochet ? "Nafs price ila ma kaynch discount" : "Ex: 14.99"}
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
              placeholder={isCrochet ? "Wasf dyal pattern: chnou ghadi tsawb, niveau, materials, w instant PDF download..." : "Wasf sghir dyal l-ktab..."}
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
              placeholder={isCrochet ? "8-page step-by-step PDF pattern\nMaterials list included\nInstant download — print or use on tablet" : "30 relaxing pages\nPrintable 8.5 x 11 PDF\nPrint unlimited copies"}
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
              placeholder={isCrochet ? "Ex: santa cat crochet pattern, amigurumi pattern pdf, christmas cat crochet, instant download" : "Ex: printable coloring book, relaxing pdf, adult coloring pages, cozy autumn"}
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
            />
          </div>

          <ImageDropzone
            label={isCrochet ? `Listing Cover Photo ${editingId ? "(ikhtiyari ila bghiti t-beddlo)" : "(Darouri)"}` : `Cover Image — Front ${editingId ? "(ikhtiyari ila bghiti t-beddlo)" : "(Darouri)"}`}
            hint={isCrochet ? "Tsawra l-oula li kaychoufha client — high quality, produit bayen mzyan." : "Tsawra l-oula dyal l-ktab — high quality w bayna mzyan."}
            files={coverFile ? [coverFile] : []}
            required={!editingId}
            existingUrl={editingId ? existingBookMatch?.coverImage : undefined}
            onChange={(files) => setCoverFile(files[0] ?? null)}
          />

          <ImageDropzone
            label={isCrochet ? "Pattern Preview Photos (khtar 3 wla 4 tsawer)" : "Preview Pages — Images west l-ktab (khtar 3 wla 4 tsawer)"}
            hint={isCrochet ? "Tsawer men west pattern w details dyal produit bach client yti9 w ydkhol." : "Tsawer men west l-ktab bach client ychouf chnou fih."}
            files={previewFiles}
            multiple
            onChange={setPreviewFiles}
          />

          <ImageDropzone
            label={isCrochet ? "Extra Listing Photo (ikhtiyari)" : "Back Cover Image — Nihaya dyal l-ktab (ikhtiyari)"}
            hint={isCrochet ? "Tsawra zayda dyal produit men angle akhor, ila 3ndek." : "Tsawra dyal nihaya dyal l-ktab, ila 3ndek."}
            files={backCoverFile ? [backCoverFile] : []}
            onChange={(files) => setBackCoverFile(files[0] ?? null)}
          />

          <button disabled={busy} className="btn-gold w-full">
            {busy ? "Saving to GitHub..." : editingId ? "Save Changes" : isCrochet ? "Publish Crochet listing" : "Publish Book listing"}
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

      {activeTab === "orders" && (
        <section className="mt-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-2xl text-burgundy">Orders</h2>
            <button type="button" disabled={loadingAnalytics} onClick={fetchAnalytics} className="btn !px-4 !py-2 text-xs">{loadingAnalytics ? "Loading..." : "Refresh"}</button>
          </div>
          {kindPills}
          {!analytics ? (
            <p className="glass rounded-3xl p-6 text-sm">Dkhel Admin Password w Refresh.</p>
          ) : ordersFiltered.length === 0 ? (
            <p className="glass rounded-3xl p-6 text-sm">0 orders recorded daba. Orders jdad ghadi ybanou hna automatiquement.</p>
          ) : ordersFiltered.map((o) => (
            <article key={o.id} className="glass rounded-2xl p-4 text-sm">
              <div className="flex justify-between gap-2">
                <strong className="text-burgundy">${(o.amountCents / 100).toFixed(2)}</strong>
                <span className="text-xs text-ink/55">{new Date(o.date).toLocaleString("fr-MA", { timeZone: "Africa/Casablanca" })}</span>
              </div>
              <ul className="mt-1 space-y-0.5">
                {o.items.map((i) => (
                  <li key={i.id} className="flex justify-between gap-2">
                    <span className="truncate">{i.title} ×{i.qty}</span>
                    <span className="shrink-0 rounded-full bg-gold/25 px-2 py-0.5 text-[10px] font-bold uppercase text-burgundy">{i.kind}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-1 truncate text-xs text-ink/60">{o.email}{o.country ? ` · ${o.country}` : ""} · Download {o.downloadSent ? "✓ sent" : "—"}</p>
            </article>
          ))}
        </section>
      )}

      {activeTab === "settings" && (
        <section className="mt-4 space-y-3">
          <h2 className="font-display text-2xl text-burgundy">Settings</h2>
          <div className="glass space-y-1 rounded-3xl p-5 text-sm">
            {[
              ["Site", "https://mindora.premium-product.com"],
              ["Gumroad Books", "https://mindorabooksofficial.gumroad.com"],
              ["Pinterest Books", "https://www.pinterest.com/MINDORABOOK/"],
              ["Pinterest Crochet", "https://www.pinterest.com/mindoracraftt/"],
              ["Stripe", "https://dashboard.stripe.com/payments"],
              ["KDP", "https://kdp.amazon.com/bookshelf"],
            ].map(([label, href]) => (
              <a key={label} href={href} target="_blank" rel="noreferrer" className="flex justify-between rounded-xl px-3 py-2.5 font-medium hover:bg-cream">
                <span>{label}</span><span className="text-gold">↗</span>
              </a>
            ))}
          </div>
          <div className="glass rounded-3xl p-5 text-sm">
            <p className="flex justify-between py-1"><span>Analytics / Redis</span><strong>{analytics ? "✓" : "—"}</strong></p>
            <p className="flex justify-between py-1"><span>Live map</span><strong>{analytics ? `${analytics.liveVisitors?.length ?? 0} live` : "—"}</strong></p>
            <p className="flex justify-between py-1"><span>Orders recorded</span><strong>{analytics?.orders?.length ?? "—"}</strong></p>
            <button type="button" disabled={loadingAnalytics || !password} onClick={fetchAnalytics} className="btn mt-3 w-full">{loadingAnalytics ? "Loading..." : "Refresh status"}</button>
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

          {analytics && <>{kindPills}<LiveMap visitors={liveFiltered} /></>}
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

                <p className="text-[11px] leading-snug text-ink/55">
                  {periodLabel}{periodRange ? ` · ${periodRange}` : ""} · Africa/Casablanca — kolchi lte7t ghir dyal had lmoda, bla total.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {[
                  { label: `${periodLabel} page views`, value: String(activePeriodStats.views), cls: "text-ink" },
                  { label: `${periodLabel} human engaged`, value: String(activePeriodStats.humans), cls: "text-emerald-700" },
                  { label: `${periodLabel} suspected bots`, value: String(activePeriodStats.bots), cls: "text-red-700" },
                  { label: `${periodLabel} buy-button clicks`, value: String(activePeriodStats.checkouts), cls: "text-amber-700" },
                  { label: `${periodLabel} sales`, value: String(activePeriodStats.sales), cls: "text-emerald-700" },
                  { label: `${periodLabel} revenue`, value: `$${activePeriodStats.revenue.toFixed(2)}`, cls: "text-ink" },
                ].map((card) => (
                  <div key={card.label} className="min-w-0 rounded-2xl bg-white/90 p-3.5">
                    <p className="text-[11px] font-medium leading-tight text-ink/60">{card.label}</p>
                    <p className={`mt-1 font-display text-xl font-bold ${card.cls}`}>{card.value}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl bg-white/90 p-4 text-xs">
                <p className="mb-2 font-semibold">Traffic Sources — {periodLabel}</p>
                {activePeriodStats.sources.length === 0 ? (
                  <p className="text-ink/50">No traffic sources in this period yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {activePeriodStats.sources.map((s) => {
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
                <p className="mb-2 font-semibold">Top Countries — {periodLabel}</p>
                {activePeriodStats.countries.length === 0 ? (
                  <p className="text-ink/50">No country data in this period yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {activePeriodStats.countries.map((c) => (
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
                <p className="mb-2 font-semibold">Human Engaged Products — {periodLabel}</p>
                {activePeriodStats.humanBooks.length === 0 ? (
                  <p className="text-ink/50">No engaged product views in this period yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {activePeriodStats.humanBooks.slice(0, 10).map((b) => {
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
                <p className="mb-2 font-semibold">Most Viewed Products — {periodLabel}</p>
                {activePeriodStats.books.length === 0 ? (
                  <p className="text-ink/50">No product views in this period yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {activePeriodStats.books.slice(0, 10).map((b) => {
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
                <p className="mb-2 font-semibold">Top Buy-Click Products — {periodLabel}</p>
                {activePeriodStats.checkoutBooks.length === 0 ? (
                  <p className="text-ink/50">No buy-button clicks in this period yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {activePeriodStats.checkoutBooks.slice(0, 10).map((b) => {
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

              {activePeriodStats.saleBooks.length > 0 && (
                <div className="rounded-2xl bg-white/90 p-4 text-xs">
                  <p className="mb-2 font-semibold">Top Sold Products — {periodLabel}</p>
                  <div className="space-y-1.5">
                    {activePeriodStats.saleBooks.slice(0, 10).map((b) => {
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

              <p className="rounded-2xl bg-cream/70 p-3 text-[11px] leading-relaxed text-ink/65">
                Sources, countries w products kayt7asbo b nhar men had l-update l jdid l goddam.
                Ziyarat l9dam kaynin ghir f All-time lte7t — ma kaytzadoch 3la Today wla ay moda.
              </p>

              {analytics.allTime && (
                <div className="rounded-2xl border border-ink/10 bg-white/60 p-4 text-xs">
                  <p className="mb-1 font-semibold text-ink/70">All-time totals (separate — machi dyal lmoda lmkhtara)</p>
                  <p className="leading-relaxed text-ink/60">
                    Views <strong>{analytics.allTime.views}</strong> · Human engaged <strong>{analytics.allTime.humans}</strong> ·
                    Bots <strong>{analytics.allTime.bots}</strong> · Buy-button clicks (human) <strong>{analytics.allTime.checkouts}</strong> ·
                    Sales <strong>{analytics.allTime.sales}</strong> · Revenue <strong>${analytics.allTime.revenue.toFixed(2)}</strong>
                  </p>
                </div>
              )}
            </>
          )}
        </section>
      )}
      </div>
      <nav aria-label="Panel" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-gold/40 bg-burgundy text-cream lg:hidden">
        {([["dashboard","Home"],["books","Books"],["crochet","Crochet"],["orders","Orders"],["seo","SEO"],["settings","Settings"]] as [AdminSection,string][]).map(([sec,label]) => (
          <a key={sec} href={`/admin?section=${sec}`} onClick={(e) => { e.preventDefault(); navigate(sec); }}
            className={`py-3 text-center text-[11px] font-semibold ${activeTab === sec ? "bg-gold text-burgundy" : ""}`}>{label}</a>
        ))}
      </nav>
    </main>
  );
}
