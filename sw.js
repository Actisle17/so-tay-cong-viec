/* Giữ app mở được khi mất mạng. Có mạng thì luôn lấy bản mới nhất. */
const C = 'so-tay-1', F = ['./', 'index.html', 'platform.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'google-apps-script.gs'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(F))) });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C && x.startsWith('so-tay-')).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !(u.origin === location.origin || /(^|\.)(gstatic|googleapis)\.com$|cdnjs\.cloudflare\.com$/.test(u.hostname))) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)) } return r }).catch(async () => (await caches.match(e.request, { ignoreSearch: u.origin === location.origin })) || Response.error()));
});
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => l[0] ? l[0].focus() : clients.openWindow('./'))) });
