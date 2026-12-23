// Lấy bản mới trên mạng trước, mất mạng thì dùng bản đã cất. Đổi tệp nào trong VO thì tăng số ở TEN.
const TEN = 'xoa-thong-tin-v1';
const VO = ['./', 'app.css', 'muc.js', 'app.js', 'samsung.html', 'samsung.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
  ...['be-vietnam-pro-latin-400', 'be-vietnam-pro-vietnamese-400', 'be-vietnam-pro-latin-600', 'be-vietnam-pro-vietnamese-600', 'be-vietnam-pro-latin-700', 'be-vietnam-pro-vietnamese-700', 'patrick-hand-latin-400', 'patrick-hand-vietnamese-400'].map((t) => 'phong/' + t + '-normal.woff2')];

self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(TEN).then((c) => c.addAll(VO.map((u) => new Request(u, { cache: 'reload' }))))); });
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  // Chung địa chỉ với các app khác: chỉ xóa bộ nhớ đệm của riêng app này
  for (const k of await caches.keys()) if (k.startsWith('xoa-thong-tin-') && k !== TEN) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location).pathname)) return;
  const lay = async () => {
    const c = await caches.open(TEN);
    const cat = await c.match(e.request, { ignoreSearch: true });
    if (cat && u.pathname.includes('/phong/')) return cat;
    const mang = fetch(e.request).then((r) => { if (r.ok && !u.search) c.put(e.request, r.clone()); return r; });
    if (!cat) return mang;
    mang.catch(() => {});
    return Promise.race([mang.catch(() => cat), new Promise((x) => setTimeout(() => x(cat), 2500))]);
  };
  e.respondWith(lay());
});
