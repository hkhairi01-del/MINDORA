"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Book3D from "@/components/Book3D";

export default function Download() {
  const [qs, setQs] = useState("");
  const [data, setData] = useState<any>(null);
  const [state, setState] = useState<"load" | "ok" | "bad">("load");
  useEffect(() => {
    const q = location.search;
    setQs(q);
    fetch(`/api/verify-payment${q}${q ? "&" : "?"}notify=1`)
      .then(async (r) => { if (!r.ok) throw new Error(); setData(await r.json()); setState("ok"); })
      .catch(() => setState("bad"));
  }, []);

  if (state !== "ok") return (
    <main className="grid min-h-screen place-items-center px-5 text-center">
      <div>
        <h1 className="font-display text-3xl">{state === "load" ? "Checking your payment…" : "We couldn't verify this payment"}</h1>
        {state === "bad" && <><p className="mt-3 text-ink/60">Your downloads unlock after a successful payment.</p><Link href="/#checkout" className="btn mt-6">Back to checkout</Link></>}
      </div>
    </main>
  );
  return (
    <main className="mx-auto max-w-4xl px-5 py-16">
      <h1 className="font-display text-4xl">Your books are ready</h1>
      <p className="mt-2 text-ink/70">Download each PDF below. Keep this page bookmarked in case you need them again.</p>
      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        {data.books.map((b: any) => (
          <div key={b.id} className="glass flex items-center gap-6 rounded-3xl p-6">
            <Book3D book={b} w={110} />
            <div className="flex-1">
              <h2 className="font-display text-xl">{b.title}</h2>
              {b.qty > 1 && <p className="text-sm text-ink/60">Quantity: {b.qty}</p>}
              <a href={b.pdfDownloadUrl} download className="btn mt-3 !px-5 !py-2 text-sm">Download PDF</a>
            </div>
          </div>
        ))}
      </div>
      <div className="glass mt-10 rounded-3xl p-6">
        <h2 className="font-display text-xl">Printing and tablet tips</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-ink/80">
          <li>Print at 100% scale on letter paper (8.5" x 11"). Turn off "fit to page".</li>
          <li>Use 24 lb paper or heavier if you color with markers.</li>
          <li>On iPad, open the PDF in GoodNotes or Notability and draw with an Apple Pencil.</li>
        </ul>
      </div>
      <Link href={`/thank-you${qs}`} className="btn-gold mt-10">Complete & Continue →</Link>
    </main>
  );
}
