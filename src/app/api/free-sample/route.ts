import { NextResponse } from "next/server";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export async function POST(req: Request) {
  try {
    const { email, bookTitle, sampleUrl } = await req.json();
    const cleanEmail = String(email ?? "").trim();

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    const key = process.env.RESEND_API_KEY;
    if (!key) {
      return NextResponse.json({ error: "Email service is not configured yet." }, { status: 500 });
    }

    const title = String(bookTitle || "MINDORA BOOKS Sample Pack").trim();
    const downloadHref = String(sampleUrl || "https://mindora.premium-product.com").trim();
    const fromAddr = process.env.EMAIL_FROM ?? "MINDORA BOOKS <support@premium-product.com>";

    const html = `
      <div style="background:#FAF8F5;padding:32px 16px">
        <div style="max-width:560px;margin:auto;background:#fff;border-radius:16px;padding:32px;font-family:Arial,sans-serif;color:#111827">
          <p style="letter-spacing:.25em;font:600 14px Georgia,serif">MINDORA <span style="color:#C2410C">BOOKS</span></p>
          <h1 style="font:400 26px Georgia,serif">Your 3 free sample pages are ready</h1>
          <p style="color:#4b5563">Here is your free preview for <b>${esc(title)}</b>. Print them at home or open them on your iPad.</p>
          <p style="margin:24px 0">
            <a href="${esc(downloadHref)}" style="background:#111827;color:#fff;text-decoration:none;padding:12px 22px;border-radius:999px;font:600 14px Arial,sans-serif">Download Free Sample</a>
          </p>
          <p style="margin-top:24px;color:#6b7280;font-size:13px">
            Ready for the full book? Take 20% off with code <b style="color:#C2410C">MINDORA20</b>.
          </p>
        </div>
      </div>
    `;

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddr,
        to: cleanEmail,
        subject: `Your free sample pages — ${title}`,
        html,
      }),
    });

    if (!res.ok) {
      return NextResponse.json({ error: "Could not send sample email right now." }, { status: 502 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}