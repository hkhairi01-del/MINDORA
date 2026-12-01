"use client";
import { useState } from "react";

const CATEGORIES = ["Coloring", "Puzzles", "Activities", "Reading", "Cooking"] as const;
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
  const [id, setId] = useState("");
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("Coloring");
  const [price, setPrice] = useState("8.99");
  const [originalPrice, setOriginalPrice] = useState("14.99");
  const [pagesCount, setPagesCount] = useState("24");
  const [accent, setAccent] = useState("#C2410C");
  const [driveUrl, setDriveUrl] = useState("");
  const [description, setDescription] = useState("");
  const [highlights, setHighlights] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [previewFiles, setPreviewFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok?: boolean; text: string; link?: string } | null>(null);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!id) {
      setId(val.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""));
    }
  };

  async function publish(e: React.FormEvent) {
    e.preventDefault();
    if (!coverFile) return setMsg({ text: "Khtar taswira dyal l-Cover awalan." });
    setBusy(true);
    setMsg(null);
    try {
      const coverBase64 = await compressImage(coverFile);
      const previewsBase64 = await Promise.all(previewFiles.map((f) => compressImage(f)));
      const hl = highlights
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch("/api/admin/add-book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          password,
          id,
          title,
          subtitle,
          category,
          price,
          originalPrice,
          pagesCount,
          accent,
          driveUrl,
          description,
          highlights: hl,
          coverBase64,
          previewsBase64,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error");

      setMsg({
        ok: true,
        text: "L-ktab t-zad! Tsena dqiqa bma y-salii Vercel Build w ghadi yban f site.",
        link: data.adsLink,
      });
      setId("");
      setTitle("");
      setSubtitle("");
      setDriveUrl("");
      setDescription("");
      setHighlights("");
      setCoverFile(null);
      setPreviewFiles([]);
    } catch (err: unknown) {
      setMsg({ text: err instanceof Error ? err.message : "Error" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-xl px-4 py-10">
      <h1 className="font-display text-3xl">MINDORA Admin</h1>
      <p className="mt-1 text-sm text-ink/60">Zid ktab jdid direct men tel.</p>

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
          <input required className={inp} placeholder="Ex: cozy-autumn" value={id} onChange={(e) => setId(e.target.value)} />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold">Subtitle</label>
          <input className={inp} placeholder="Ex: 30 Relaxing Pages for Adults & Teens" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold">Category</label>
            <select className={inp} value={category} onChange={(e) => setCategory(e.target.value as (typeof CATEGORIES)[number])}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Pages Count</label>
            <input type="number" required className={inp} value={pagesCount} onChange={(e) => setPagesCount(e.target.value)} />
          </div>
        </div>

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
          <label className="mb-1 block text-xs font-semibold">Google Drive PDF Link</label>
          <input required className={inp} placeholder="Paste lien dyal Google Drive hna" value={driveUrl} onChange={(e) => setDriveUrl(e.target.value)} />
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
          <label className="mb-1 block text-xs font-semibold">Cover Image (Darouri)</label>
          <input type="file" accept="image/*" required onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)} className="w-full text-sm" />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold">Preview Pages (khtar 3 wla 4 tsawer)</label>
          <input type="file" accept="image/*" multiple onChange={(e) => setPreviewFiles(Array.from(e.target.files ?? []))} className="w-full text-sm" />
          {previewFiles.length > 0 && <p className="mt-1 text-xs text-ink/60">{previewFiles.length} pages selected</p>}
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
          {busy ? "Uploading to GitHub..." : "Publish Book"}
        </button>
      </form>
    </main>
  );
}
