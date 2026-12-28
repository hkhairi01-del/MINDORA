"use client";
import { useEffect, useState } from "react";
// Admin Orders card: enable phone push (Mindora logo) + recent paid orders.
// iPhone: Add to Home Screen first (iOS 16.4+), open MINDORA icon, Enable.
function b64(base64: string) {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}
export default function OrderNotifications({ password }: { password: string }) {
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  const [devices, setDevices] = useState<number | null>(null);
  const [orders, setOrders] = useState<any[]>([]); const [enabled, setEnabled] = useState(false);
  const headers = { "Content-Type": "application/json", "x-admin-password": password };
  async function refresh() {
    if (!password) return;
    try { const j = await (await fetch("/api/push", { headers })).json();
      if (typeof j.devices === "number") setDevices(j.devices);
      if (Array.isArray(j.orders)) setOrders(j.orders);
    } catch {}
  }
  useEffect(() => { refresh();
    if ("serviceWorker" in navigator && "PushManager" in window)
      navigator.serviceWorker.getRegistration().then(async (reg) => {
        const sub = await reg?.pushManager.getSubscription().catch(() => null); setEnabled(!!sub);
      }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [password]);
  async function enable() {
    setBusy(true); setMsg("");
    try {
      if (!password) { setMsg("Dkhel Admin Password lfoq awalan."); return; }
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        setMsg("Had browser ma kay9belch push. iPhone: Safari → Share → Add to Home Screen, ftah icon MINDORA, dkhel l admin, brek Enable hna."); return;
      }
      const perm = await Notification.requestPermission();
      if (perm !== "granted") { setMsg("Notifications blocked — allow f settings dyal telephone, 3awed Enable."); return; }
      const reg = await navigator.serviceWorker.register("/sw.js"); await navigator.serviceWorker.ready;
      const j = await (await fetch("/api/push", { headers })).json();
      if (!j.publicKey) throw new Error("no key");
      let sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(j.publicKey) });
      const r = await fetch("/api/push", { method: "POST", headers, body: JSON.stringify({ subscription: sub.toJSON() }) });
      const res = await r.json(); if (!r.ok) throw new Error(res.error || "save failed");
      setEnabled(true); setDevices(res.devices);
      setMsg("✓ Had telephone ghadi توصلو notification b logo MINDORA f kola order tkhallas — bhal Shopify. Brek Send test bach tverifi.");
    } catch { setMsg("Ma t9derch Enable f had device. iPhone: Add to Home Screen lowel, ftah men icon MINDORA, login, 3awed Enable."); }
    finally { setBusy(false); }
  }
  async function test() {
    setBusy(true); setMsg("");
    try { const r = await fetch("/api/push", { method: "POST", headers, body: JSON.stringify({ action: "test" }) });
      const j = await r.json(); setMsg(j.ok ? "✓ Test tsifat — chouf telephone dyalek." : (j.error || "Test failed."));
    } catch { setMsg("Test failed."); } finally { setBusy(false); }
  }
  return (
    <section className="mt-4 space-y-4">
      <div className="glass rounded-3xl p-5">
        <div className="flex items-center gap-3">
          <img src="/api/icon?size=192" alt="MINDORA logo" className="h-14 w-14 rounded-2xl border border-gold object-cover" />
          <div>
            <h2 className="font-display text-xl text-burgundy">🔔 Order notifications</h2>
            <p className="text-sm text-ink/60">{devices === null ? "Dkhel Admin Password bach tchouf devices." : `${devices} device(s) enabled`} · kola order tkhallas = push + email b logo.</p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" disabled={busy} onClick={enable} className="btn">{enabled ? "Re-enable on this phone" : "Enable order notifications"}</button>
          <button type="button" disabled={busy} onClick={test} className="rounded-full border border-gold px-4 py-2 text-sm font-medium text-burgundy">Send test notification</button>
          <button type="button" disabled={busy} onClick={refresh} className="rounded-full border border-ink/20 px-4 py-2 text-sm">Refresh orders</button>
        </div>
        {msg && <p className="mt-3 text-sm text-ink/80">{msg}</p>}
      </div>
    </section>
  );
}
