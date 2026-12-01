import "server-only";

type Item = { title: string; qty: number; pdfDownloadUrl: string };
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// Sends the branded download email via Resend. Returns false (and does nothing) if RESEND_API_KEY is unset.
export async function sendDownloadEmail({ to, name, books, origin }: { to: string; name?: string; books: Item[]; origin: string }): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const abs = (u: string) => (/^https?:/.test(u) ? u : origin + u);
  const rows = books.map((b) =>
    `<tr><td style="padding:12px 0;border-bottom:1px solid #eadfce;font:17px Georgia,serif">${esc(b.title)}${b.qty > 1 ? ` × ${b.qty}` : ""}</td>` +
    `<td align="right" style="padding:12px 0;border-bottom:1px solid #eadfce"><a href="${esc(abs(b.pdfDownloadUrl))}" style="background:#111827;color:#fff;text-decoration:none;padding:10px 18px;border-radius:999px;font:600 14px Arial,sans-serif">Download PDF</a></td></tr>`).join("");
  const html = `<div style="background:#FAF8F5;padding:32px 16px"><div style="max-width:560px;margin:auto;background:#fff;border-radius:16px;padding:32px;font-family:Arial,sans-serif;color:#111827">` +
    `<p style="letter-spacing:.25em;font:600 14px Georgia,serif">MINDORA <span style="color:#C2410C">BOOKS</span></p>` +
    `<h1 style="font:400 26px Georgia,serif">Your books are ready${name ? `, ${esc(name.split(" ")[0])}` : ""}</h1>` +
    `<p style="color:#4b5563">Thank you for your order. Download your PDFs below and print as many copies as you like.</p>` +
    `<table width="100%" cellpadding="0" cellspacing="0">${rows}</table>` +
    `<p style="margin-top:24px;color:#6b7280;font-size:13px">Tip: print at 100% scale on letter paper, or open the PDF in GoodNotes on your iPad. Your next order is 20% off with code <b style="color:#C2410C">MINDORA20</b>.</p></div></div>`;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM ?? "MINDORA BOOKS <onboarding@resend.dev>", to, subject: "Your MINDORA BOOKS downloads", html }),
    });
    return res.ok;
  } catch { return false; }
}
