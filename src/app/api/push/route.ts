import { NextResponse } from "next/server";
import { getVapidKeys, savePushSub, removePushSub, listPushSubs, sendAdminPush, listOrders } from "@/server/push";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Admin-only (same ADMIN_PASSWORD as panel): GET public key+devices+orders,
// POST save subscription / {action:'test'}, DELETE remove.
function isAdmin(req: Request, body?: any) {
  const expected = process.env.ADMIN_PASSWORD;
  const given = req.headers.get("x-admin-password") || body?.password || "";
  return !!expected && given === expected;
}
export async function GET(req: Request) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const keys = await getVapidKeys(); const subs = await listPushSubs();
  return NextResponse.json({ publicKey: keys.publicKey, devices: subs.length, orders: await listOrders() });
}
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  if (!isAdmin(req, body)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (body.action === "test") {
    const r = await sendAdminPush({ title: "MINDORA — New order", body: "Test notification — order alerts are working 🎉", url: "/admin?section=orders", tag: "test" });
    return NextResponse.json({ ok: r.sent > 0, ...r, error: r.devices === 0 ? "No device enabled yet — tap Enable on your phone first." : r.sent === 0 ? "Push could not be delivered." : undefined });
  }
  const sub = body.subscription;
  if (!sub?.endpoint || !sub?.keys?.p256dh || !sub?.keys?.auth) return NextResponse.json({ error: "Invalid subscription" }, { status: 400 });
  await savePushSub({ endpoint: String(sub.endpoint), keys: { p256dh: String(sub.keys.p256dh), auth: String(sub.keys.auth) } });
  return NextResponse.json({ ok: true, devices: (await listPushSubs()).length });
}
export async function DELETE(req: Request) {
  const body = await req.json().catch(() => ({}));
  if (!isAdmin(req, body)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (body.endpoint) await removePushSub(String(body.endpoint));
  return NextResponse.json({ ok: true });
}
