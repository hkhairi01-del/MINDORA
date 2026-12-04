"use client";
import { useEffect, useMemo, useState } from "react";
import { BOOKS, type Book } from "@/data/books";

const DEFAULT_CATEGORIES = ["Coloring", "Puzzles", "Activities", "Reading", "Cooking"];
const inp = "w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-sm outline-none focus:border-gold";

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
  const [password, setPassword] = useState("");
  const [booksList, setBooksList] = useState<Book[]>(BOOKS);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [id, setId] = useState("");
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [category, setCategory] = useState<string>("Coloring");
  const [customCategory, setCustomCategory] = useState("");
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

  useEffect(() => {
    setBooksList(BOOKS);
  }, []);

  const allCategories = useMemo(() => {
    const set = new Set<string>(DEFAULT_CATEGORIES);
    booksList.forEach((b) => {
      if (b.category?.trim()) set.add(b.category.trim());
    });
    return Array.from(set);
  }, [booksList]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!editingId && !id) {
      setId(val.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""));
    }
  };

  function resetForm() {
    setEditingId(null);
    setId("");
    setTitle("");
    setSubtitle("");
    setCategory("Coloring");
    setCustomCategory("");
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
    setCategory(book.category || "Reading");
    setCustomCategory("");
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
    const finalCategory = category === "__custom__" ? customCategory.trim() : category;
    if (!finalCategory) return setMsg({ text: "Kteb smiya dyal l-Category jdida." });
    if (!editingId && !coverFile) return setMsg({ text: "Khtar taswira dyal l-Cover awalan." });

    setBusy(true);
    setMsg(null);
    try {
      const coverBase64 = coverFile ? await compressImage(coverFile) : undefined;
      const previewsBase64 = previewFiles.length > 0 ? await Promise.all(previewFiles.map((f) => compressImage(f))) : undefined;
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

  return (
    <main className="mx-auto max-w-xl px-4 py-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl">MINDORA Admin</h1>
          <p className="mt-1 text-sm text-ink/60">{editingId ? `Editing: ${id}` : "Zid, beddel wla mseh ktob direct men tel."}</p>
        </div>
        {editingId && (
          <button type="button" onClick={resetForm} className="rounded-full border border-ink/20 px-3 py-1.5 text-xs">
            Cancel Edit
          </button>
        )}
      </div>

      <form onSubmit={publish} className="glass mt-6 space-y-4 rounded-3xl p-5">
        <div>
          <label className="mb-1 block text-xs font-semibold">Admin Password</label>
          <input type="password" required className={inp} placeholder="Mot de passe dyalk" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>

        <hr className="border-ink/10" />

        <div>
          <label className="mb-1 block text-xs font-semibold">Book Title</label>
          <input required className={inp} placeholder="Ex: Cozy Autumn Coloring Book" value={title} onChange={(e) => handleTitleChange(e.target.value)} />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold">Folder / Book ID (bla espaces)</label>
          <input required disabled={Boolean(editingId)} className={inp} placeholder="Ex: cozy-autumn" value={id} onChange={(e) => setId(e.target.value)} />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold">Subtitle</label>
          <input className={inp} placeholder="Ex: 30 Relaxing Pages for Adults & Teens" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold">Category</label>
            <select className={inp} value={category} onChange={(e) => setCategory(e.target.value)}>
              {allCategories.map((c) => <option key={c} value={c}>{c}</option>)}
              <option value="__custom__">+ Add New Category...</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Pages Count</label>
            <input type="number" required className={inp} value={pagesCount} onChange={(e) => setPagesCount(e.target.value)} />
          </div>
        </div>

        {category === "__custom__" && (
          <div>
            <label className="mb-1 block text-xs font-semibold">New Category Name</label>
            <input
              required
              className={inp}
              placeholder="Ex: Planners, Kids Stories, Crochet..."
              value={customCategory}
              onChange={(e) => setCustomCategory(e.target.value)}
            />
          </div>
        )}

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold">Price ($)</label>
            <input type="number" step="0.01" required className={inp} value={price} onChange={(e) => setPrice(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Old Price ($)</label>
            <input type="number" step="0.01" required className={inp} value={originalPrice} onChange={(e) => setOriginalPrice(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Color</label>
            <input type="color" className="h-[46px] w-full rounded-xl border border-ink/15 bg-white p-1" value={accent} onChange={(e) => setAccent(e.target.value)} />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold">Google Drive PDF Link {editingId && "(khallih khawi ila ma-bghitich t-beddlo)"}</label>
          <input required={!editingId} className={inp} placeholder="Paste lien dyal Google Drive hna" value={driveUrl} onChange={(e) => setDriveUrl(e.target.value)} />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold">Description</label>
          <textarea rows={3} className={inp} placeholder="Wasf sghir dyal l-ktab..." value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold">Highlights (ikhtiyari — kol point f ster)</label>
          <textarea rows={3} className={inp} placeholder={"30 relaxing pages\nPrintable 8.5 x 11 PDF\nPrint unlimited copies"} value={highlights} onChange={(e) => setHighlights(e.target.value)} />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold">SEO Keywords / Tags (ferreqhom b fasila ,)</label>
          <textarea rows={2} className={inp} placeholder="Ex: printable coloring book, relaxing pdf, adult coloring pages, cozy autumn" value={keywords} onChange={(e) => setKeywords(e.target.value)} />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold">Cover Image — Front {editingId ? "(ikhtiyari ila bghiti t-beddlo)" : "(Darouri)"}</label>
          <input type="file" accept="image/*" required={!editingId} onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)} className="w-full text-sm" />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold">Preview Pages — Images west l-ktab (khtar 3 wla 4 tsawer)</label>
          <input type="file" accept="image/*" multiple onChange={(e) => setPreviewFiles(Array.from(e.target.files ?? []))} className="w-full text-sm" />
          {previewFiles.length > 0 && <p className="mt-1 text-xs text-ink/60">{previewFiles.length} pages selected</p>}
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold">Back Cover Image — Nihaya dyal l-ktab (ikhtiyari)</label>
          <input type="file" accept="image/*" onChange={(e) => setBackCoverFile(e.target.files?.[0] ?? null)} className="w-full text-sm" />
        </div>

        {msg && (
          <div className={`rounded-2xl p-3 text-sm ${msg.ok ? "bg-green-50 text-green-900" : "bg-red-50 text-red-900"}`}>
            <p className="font-medium">{msg.text}</p>
            {msg.link && (
              <div className="mt-2 flex items-center gap-2">
                <input readOnly value={msg.link} className="w-full rounded-lg border bg-white px-2 py-1 text-xs" />
                <button type="button" onClick={() => navigator.clipboard.writeText(msg.link!)} className="shrink-0 rounded-lg bg-ink px-3 py-1 text-xs text-white">Copy</button>
              </div>
            )}
          </div>
        )}

        <button disabled={busy} className="btn-gold w-full">
          {busy ? "Saving to GitHub..." : editingId ? "Save Changes" : "Publish Book"}
        </button>
      </form>

      <section className="mt-8 space-y-3">
        <h2 className="font-display text-xl">Existing Books ({booksList.length})</h2>
        {booksList.map((book) => (
          <div key={book.id} className="glass flex items-center justify-between gap-3 rounded-2xl p-3">
            <div className="flex items-center gap-3 min-w-0">
              <img src={book.coverImage} alt={book.title} className="h-14 w-11 shrink-0 rounded-lg object-cover border border-ink/10" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{book.title}</p>
                <p className="text-xs text-ink/60">${book.price} · {book.pagesCount}p · {book.category}</p>
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <button type="button" disabled={busy} onClick={() => startEdit(book)} className="rounded-full border border-gold px-3 py-1 text-xs font-medium text-terra hover:bg-gold hover:text-white">
                Edit
              </button>
              <button type="button" disabled={busy} onClick={() => handleDelete(book)} className="rounded-full border border-red-300 px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-600 hover:text-white">
                Delete
              </button>
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}