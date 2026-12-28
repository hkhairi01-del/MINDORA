// MINDORA service worker — order push notifications with framed Mindora logo.
// No page caching: store always loads fresh and light.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'MINDORA', {
    body: d.body || 'New order received',
    icon: d.icon || '/api/icon?size=512',
    badge: d.badge || '/api/icon?size=96',
    tag: d.tag || 'order', renotify: true, vibrate: [200, 100, 200],
    data: { url: d.url || '/admin?section=orders' },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/admin?section=orders';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) { if ('focus' in c) { c.navigate(url); return c.focus(); } }
    return clients.openWindow(url);
  }));
});
