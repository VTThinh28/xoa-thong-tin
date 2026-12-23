// Giữ vỏ app để mở được cả khi mạng yếu. Sửa app thì tăng số ở dòng dưới.
const VO = 'xoa-thong-tin-v1';
const TEP = ['./', 'index.html', 'chung.js', 'app.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VO).then((c) => c.addAll(TEP.map((t) => new Request(t, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('xoa-thong-tin-') && x !== VO).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // có mạng thì lấy bản mới, mất mạng hay chờ quá 3 giây thì dùng bản đã giữ
  e.respondWith((async () => {
    const cu = await caches.match(e.request, { ignoreSearch: true });
    const mang = fetch(e.request).then((r) => { if (r.ok) { const b = r.clone(); caches.open(VO).then((c) => c.put(e.request, b)); } return r; });
    if (!cu) return mang;
    return Promise.race([mang.catch(() => cu), new Promise((r) => setTimeout(() => r(cu), 3000))]);
  })());
});
