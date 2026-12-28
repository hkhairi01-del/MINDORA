import * as wp from "web-push";
// Phone push for Hamza (like Atelier): VAPID keys from env or generated once and
// kept in Upstash Redis (light metadata only); subscriptions saved only via
// admin-password API. Private key never reaches browser.
const webpush: any = wp;
export type PushSub = { endpoint: string; keys: { p256dh: string; auth: string } };
const URL_ = process.env.UPSTASH_REDIS_REST_URL || "";
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || "";
async function redis(cmd: (string | number)[]): Promise<any> {
  if (!URL_ || !TOKEN) return null;
  const r = await fetch(URL_, { method: "POST", headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" }, body: JSON.stringify(cmd) }).catch(() => null);
  if (!r?.ok) return null;
  return (await r.json().catch(() => null))?.result ?? null;
}
export async function getVapidKeys() {
  const pub = process.env.VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  if (pub && priv) return { publicKey: pub, privateKey: priv };
  const existing = await redis(["GET", "mindora:vapid"]);
  if (existing) { try { const v = JSON.parse(existing); if (v.publicKey && v.privateKey) return v; } catch {} }
  const keys = webpush.generateVAPIDKeys();
  await redis(["SET", "mindora:vapid", JSON.stringify(keys), "NX"]);
  const again = await redis(["GET", "mindora:vapid"]);
  return again ? JSON.parse(again) : keys;
}
export async function savePushSub(sub: PushSub) { await redis(["HSET", "mindora:push_subs", sub.endpoint, JSON.stringify(sub.keys)]); }
export async function removePushSub(ep: string) { await redis(["HDEL", "mindora:push_subs", ep]); }
export async function listPushSubs(): Promise<PushSub[]> {
  const flat = await redis(["HGETALL", "mindora:push_subs"]);
  if (!Array.isArray(flat)) return [];
  const out: PushSub[] = [];
  for (let i = 0; i + 1 < flat.length; i += 2) { try { out.push({ endpoint: flat[i], keys: JSON.parse(flat[i + 1]) }); } catch {} }
  return out;
}
export async function recordOrder(order: Record<string, unknown>) {
  await redis(["LPUSH", "mindora:orders", JSON.stringify(order)]);
  await redis(["LTRIM", "mindora:orders", 0, 49]);
}
export async function listOrders(): Promise<any[]> {
  const rows = await redis(["LRANGE", "mindora:orders", 0, 49]);
  if (!Array.isArray(rows)) return [];
  return rows.map((r: string) => { try { return JSON.parse(r); } catch { return null; } }).filter(Boolean);
}
export async function claimOnce(key: string): Promise<boolean> {
  const r = await redis(["SET", `mindora:seen:${key}`, "1", "NX", "EX", 60 * 60 * 24 * 30]);
  return r === "OK" || !URL_; // if Redis unset, don't block alerts
}
export async function sendAdminPush(payload: { title: string; body: string; url?: string; tag?: string }) {
  try {
    const subs = await listPushSubs();
    if (!subs.length) return { sent: 0, failed: 0, devices: 0 };
    const keys = await getVapidKeys();
    webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:mindoracraft@premium-product.com", keys.publicKey, keys.privateKey);
    const data = JSON.stringify({ ...payload, icon: "/api/icon?size=512", badge: "/api/icon?size=96" });
    let sent = 0, failed = 0;
    await Promise.all(subs.map(async (sub) => {
      try { await webpush.sendNotification(sub, data, { TTL: 86400, urgency: "high", timeout: 10000 }); sent++; }
      catch (e: any) { failed++; if (e?.statusCode === 404 || e?.statusCode === 410) await removePushSub(sub.endpoint).catch(() => {}); }
    }));
    return { sent, failed, devices: subs.length };
  } catch (e) { console.error("admin push failed", e); return { sent: 0, failed: 0, devices: 0 }; }
}
