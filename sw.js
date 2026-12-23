// App đã gỡ: xóa bộ nhớ đệm cũ và tự hủy đăng ký trên máy từng mở trang
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('xoa-thong-tin-')) await caches.delete(k); await self.registration.unregister(); })()));
