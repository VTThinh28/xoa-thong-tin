// Chạy trong trang app Xóa Thông Tin khi mở trên laptop này: trang xin khóa để hiện mã QR cho điện thoại quét.
window.addEventListener('message', async (e) => {
  if (e.source !== window || e.origin !== location.origin || !e.data || e.data.xtt !== 'xin-khoa') return;
  const r = await chrome.runtime.sendMessage({ viec: 'khoa' }).catch(() => null);
  if (r && r.khoa) window.postMessage({ xtt: 'khoa', khoa: r.khoa }, location.origin);
});
