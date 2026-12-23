// App Xóa Thông Tin. Trên điện thoại: gửi lệnh cho laptop. Trên laptop có tiện ích: hiện mã QR để nối điện thoại.
(() => {
  const $ = (id) => document.getElementById(id);
  const cho = (ms) => new Promise((r) => setTimeout(r, ms));
  const doc = (k) => { try { return localStorage.getItem('xtt.' + k); } catch (e) { return null; } };
  const ghi = (k, v) => { try { if (v === null) localStorage.removeItem('xtt.' + k); else localStorage.setItem('xtt.' + k, v); } catch (e) { /* bộ nhớ bị chặn */ } };
  const gio = (t) => { const d = new Date(t), h = new Date(); const g = d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }); return d.toDateString() === h.toDateString() ? g : g + ' ngày ' + d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }); };
  const LOI = { dangnhap: 'Chrome trên laptop chưa đăng nhập Google nên phần Google chưa xóa.', google: 'Laptop chưa bấm xóa được trên trang của Google.', cho: 'Trang của Google chờ lâu quá.', dong: 'Cửa sổ xóa bị đóng giữa chừng.', chrome: 'Chưa xóa được lịch sử Chrome.' };

  // ---- Khóa: lấy từ mã QR (#k=...), giấu khỏi thanh địa chỉ ngay
  let khoa = doc('khoa'), vuaNoi = false;
  const layTuMa = () => {
    const m = (location.hash.match(/^#k=([A-Za-z0-9_-]{32})$/) || [])[1];
    if (!m) return false;
    history.replaceState(null, '', location.pathname);
    vuaNoi = m !== khoa; khoa = m; ghi('khoa', m); return true;
  };
  layTuMa();
  if (!XTT.hopLe(khoa)) khoa = null;

  const dien = (kieu, a, b) => { $('tt').className = kieu; $('ttA').textContent = a; $('ttB').textContent = b || ''; };
  let dangCho = null;   // lệnh đã gửi, chưa có trả lời cuối: { loai, luc, t }
  try { dangCho = JSON.parse(doc('cho') || 'null'); } catch (e) { /* bỏ */ }
  const luuCho = (v) => { dangCho = v; ghi('cho', v ? JSON.stringify(v) : null); $('xoa').disabled = !!v && v.loai === 'xoa'; };

  function hienCuoi() {
    let c = null; try { c = JSON.parse(doc('cuoi') || 'null'); } catch (e) { /* bỏ */ }
    if (!c) dien('', 'Đã nối với laptop', 'Bấm nút trên là laptop tự xóa.');
    else if (c.tt === 'xong') dien('xong', 'Đã xóa xong lúc ' + gio(c.luc), 'Google, Maps, YouTube và lịch sử Chrome đã sạch.');
    else dien('loi', 'Xóa chưa hết, lúc ' + gio(c.luc), (c.ct || '').split(',').map((k) => LOI[k] || '').join(' ') + ' Thầy thử lại, hoặc xóa ngay ở phần dưới.');
  }
  function ve() {
    $('xa').hidden = !khoa; $('chuanoi').hidden = !!khoa || !$('maqr').hidden; $('go').hidden = !khoa;
    if (khoa) { luuCho(dangCho); if (!dangCho) hienCuoi(); }
  }

  // ---- Chờ laptop trả lời: 3 giây hỏi một lần trong 2 phút đầu, sau đó 20 giây, chỉ khi app đang mở trên màn hình
  let vong = 0;
  async function canh() {
    const so = ++vong;
    while (dangCho && so === vong) {
      const lau = Date.now() - dangCho.luc;
      if (!document.hidden) {
        try {
          const ds = (await XTT.doc(khoa, 'traloi', dangCho.tram)).filter((m) => m.luc >= dangCho.tram);
          for (const m of ds) {
            if (so !== vong || !dangCho) return;
            if (m.loai === 'song' && dangCho.loai === 'chao') { luuCho(null); dien('xong', 'Đã nối với laptop', 'Bấm nút trên là laptop tự xóa.'); return; }
            if (dangCho.loai !== 'xoa') continue;
            if (m.loai === 'dahuy') { luuCho(null); $('huy').hidden = true; dien('', 'Đã hủy lệnh', 'Laptop chưa xóa gì.'); return; }
            if (m.loai === 'dang') { dangCho.dang = true; $('huy').hidden = true; dien('chay', 'Laptop đang xóa', 'Chừng 1 phút là xong. Thầy tắt app này cũng được.'); }
            if (m.loai === 'xong' || m.loai === 'loi') { ghi('cuoi', JSON.stringify({ luc: m.luc, tt: m.loai, ct: m.ct })); luuCho(null); $('huy').hidden = true; hienCuoi(); return; }
          }
        } catch (e) { if (dangCho) dien('chay', 'Đang chờ mạng', 'Điện thoại chưa nối được mạng, app thử lại ngay khi có.'); }
        if (dangCho && !dangCho.dang) {
          if (lau > XTT.HAN) { luuCho(null); $('huy').hidden = true; dien('loi', 'Lệnh đã hết hạn', 'Quá 12 giờ laptop không trả lời. Thầy gửi lại, hoặc xóa ngay ở phần dưới.'); return; }
          if (lau > 75000) dien('chay', dangCho.loai === 'chao' ? 'Laptop chưa trả lời' : 'Đã gửi lệnh, laptop chưa trả lời', 'Laptop có thể đang sleep, tắt, hoặc chưa mở Chrome. ' + (dangCho.loai === 'chao' ? 'Nút xóa vẫn bấm được.' : 'Trong 12 giờ tới laptop mở lên là tự xóa. Cần gấp thì xóa ngay ở phần dưới.'));
        }
      }
      await cho(lau < 120000 ? 3000 : 20000);
    }
  }
  async function guiDi(loai) {
    const luc = Date.now();
    const kq = await XTT.gui(khoa, 'lenh', loai);
    luuCho({ loai, luc, t: kq.t, tram: kq.tram });
    canh();
  }

  $('xoa').onclick = () => $('hoi').showModal();
  $('khong').onclick = () => $('hoi').close();
  $('co').onclick = async () => {
    $('hoi').close(); $('xoa').disabled = true;
    dien('chay', 'Đang gửi lệnh', '');
    try { await guiDi('xoa'); $('huy').hidden = false; dien('chay', 'Đã gửi lệnh cho laptop', 'Laptop nhận trong nửa phút.'); }
    catch (e) { $('xoa').disabled = false; dien('loi', 'Chưa gửi được lệnh', 'Thầy xem lại mạng rồi bấm lại.'); }
  };
  $('huy').onclick = async () => {
    $('huy').disabled = true;
    try { await XTT.gui(khoa, 'lenh', 'huy'); $('huy').hidden = true; luuCho(null); vong++; dien('', 'Đã gửi lệnh hủy', 'Laptop chưa kịp nhận lệnh xóa thì sẽ không xóa.'); }
    catch (e) { dien('loi', 'Chưa hủy được', 'Thầy xem lại mạng rồi bấm lại.'); }
    $('huy').disabled = false;
  };
  $('go').onclick = () => { vong++; khoa = null; ghi('khoa', null); ghi('cho', null); ghi('cuoi', null); dangCho = null; ve(); };

  // ---- Cài app ra màn hình chính
  let loiMoi = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); loiMoi = e; $('cai').hidden = false; });
  window.addEventListener('appinstalled', () => { $('cai').hidden = true; });
  $('cai').onclick = async () => { if (loiMoi) { loiMoi.prompt(); await loiMoi.userChoice; loiMoi = null; $('cai').hidden = true; } };
  window.addEventListener('hashchange', () => { if (layTuMa()) batDau(); });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

  // ---- Trên laptop: xin khóa của tiện ích để hiện mã QR
  const maySanh = !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  window.addEventListener('message', (e) => {
    if (e.source !== window || !e.data || e.data.xtt !== 'khoa' || !XTT.hopLe(e.data.khoa)) return;
    $('qr').innerHTML = XTT.qrSvg(location.origin + location.pathname + '#k=' + e.data.khoa);
    $('maqr').hidden = false; ve();
  });
  async function batDau() {
    ve();
    if (khoa && vuaNoi) { vuaNoi = false; dien('chay', 'Đang chào laptop', 'Laptop trả lời trong nửa phút.'); try { await guiDi('chao'); } catch (e) { dien('loi', 'Chưa nối được', 'Thầy xem lại mạng rồi mở lại app.'); } }
    else if (dangCho) { if (dangCho.loai === 'xoa') { $('huy').hidden = !!dangCho.dang; dien('chay', 'Đã gửi lệnh cho laptop', 'Đang chờ laptop trả lời.'); } canh(); }
    if (maySanh) {
      window.postMessage({ xtt: 'xin-khoa' }, location.origin);
      await cho(1500);
      if ($('maqr').hidden && !khoa) $('chuanoiText').textContent = 'Chrome trên laptop này chưa có tiện ích Xóa thông tin tìm kiếm. Thầy mở app All in One, vào mục đó để cài, rồi tải lại trang này.';
    }
  }
  batDau();
})();
