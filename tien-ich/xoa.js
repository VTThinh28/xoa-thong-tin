// Chạy trong trang myactivity.google.com. Chỉ làm khi phần nền xác nhận đang có lệnh xóa thật, còn thầy tự mở trang này thì đứng yên.
(async () => {
  const cho = (ms) => new Promise((r) => setTimeout(r, ms));
  const thay = (e) => e.getClientRects().length > 0;
  const chu = (e) => (e.textContent || '').trim();
  const hoi = (m) => chrome.runtime.sendMessage(m).catch(() => null);
  const ma = (location.hash.match(/^#aio-xoa=([0-9a-f]{32})$/) || [])[1] || '';
  const v = await hoi({ viec: 'hoi', ma });
  if (!v || !v.lam) return;

  // ---- Bảng báo cho thầy; tên cửa sổ để app All in One đọc
  let ten = 'AIO dang';
  setInterval(() => { if (document.title !== ten) document.title = ten; }, 300); document.title = ten;
  const bang = document.createElement('div');
  bang.attachShadow({ mode: 'open' }).innerHTML = `<style>
    div.nen{position:fixed;inset:0;z-index:2147483647;background:#F1F5F9;display:flex;align-items:center;justify-content:center;font:15px/1.5 "Segoe UI",Roboto,sans-serif;color:#0F172A}
    div.the{background:#fff;border:2px solid #94A3B8;border-radius:14px;padding:24px 28px;max-width:400px;margin:16px}
    b{display:block;font-size:18px;margin-bottom:6px} span{color:#475569}</style>
    <div class="nen"><div class="the"><b id="a">Đang xóa thông tin tìm kiếm</b><span id="b">Thầy đừng đóng cửa sổ này, xong tự đóng.</span></div></div>`;
  const ghi = (a, b) => { bang.shadowRoot.getElementById('a').textContent = a; bang.shadowRoot.getElementById('b').textContent = b; };
  document.documentElement.appendChild(bang);
  const NOI = ['Đang xóa trên Google, mọi dịch vụ.', 'Đang xem lại Google Tìm kiếm.', 'Đang xem lại Google Maps.', 'Đang xem lại YouTube.'];
  ghi('Đang xóa thông tin tìm kiếm', (v.u ? 'Đang xem tài khoản Google thứ ' + (v.u + 1) + '.' : NOI[v.i]) + ' Thầy đừng đóng cửa sổ này, xong tự đóng.');
  const LOI = { dangnhap: 'Chrome chưa đăng nhập Google nên chưa xóa được phần Google.', google: 'Chưa bấm xóa được trên trang của Google.', cho: 'Trang của Google chờ lâu quá.', chrome: 'Chưa xóa được lịch sử Chrome.' };
  const ket = (r) => {
    ten = r.tt === 'xong' ? 'AIO xong' : 'AIO loi ' + r.ct;
    if (r.tt === 'xong') ghi('Đã xóa xong', 'Google, Maps, YouTube và lịch sử Chrome đã sạch. Đăng nhập vẫn giữ nguyên.');
    else ghi('Xóa chưa hết', r.ct.split(',').map((k) => LOI[k] || '').join(' '));
  };
  chrome.runtime.onMessage.addListener((m) => { if (m && m.het) ket(m); });

  // ---- Tìm nút theo chữ (tiếng Việt, tiếng Anh)
  const XOA = /^(xo[áà]|x[óò]a|delete)$/i, HET = /^(từ trước đến nay|mọi lúc|toàn bộ thời gian|tất cả thời gian|all time)$/i, TIEP = /^(tiếp|tiếp theo|tiếp tục|next)$/i;
  const nut = (goc, mau) => [...goc.querySelectorAll('button,[role=button]')].filter((e) => thay(e) && mau.test(chu(e)));
  const tat = (e) => e.disabled || e.getAttribute('aria-disabled') === 'true';
  const hop = () => [...document.querySelectorAll('[role=dialog],[aria-modal=true]')].filter((d) => thay(d) && d.getAttribute('aria-label') !== 'navigational drawer' && d.querySelector('button'));
  const doi = async (f, giay) => { for (let i = 0; i < giay * 4; i++) { const r = f(); if (r) return r; await cho(250); } return null; };

  async function lam() {
    const chuaVao = () => document.querySelector('a[href*="accounts.google.com/ServiceLogin"],a[href*="accounts.google.com/AccountChooser"],a[href*="accounts.google.com/v3/signin"]');
    const b = await doi(() => nut(document, XOA).filter((e) => !e.closest('[role=dialog]'))[0], 15);
    if (!b) return chuaVao() ? 'dangnhap' : 'loi';
    await cho(1200);
    if (tat(b)) return 'trong';
    b.click();
    const m = await doi(() => [...document.querySelectorAll('[role=menuitem],[role=option],[role=menuitemradio],[role=dialog] button,[role=dialog] li')].find((e) => thay(e) && (HET.test(chu(e)) || e.getAttribute('jsname') === 'faTIrc')), 6);
    if (!m) return 'loi';
    m.click();
    for (let i = 0; i < 6; i++) {
      const d = await doi(() => hop().find((x) => nut(x, XOA).length || nut(x, TIEP).length), i ? 4 : 10);
      if (!d) return i ? 'xoa' : (hop().length ? 'trong' : 'loi');   // hộp chỉ có nút Đóng: Google báo không có gì để xóa
      const x = nut(d, XOA).filter((e) => !tat(e)).pop();
      if (x) {
        x.click();
        // chờ hộp hỏi biến mất, hoặc đổi thành hộp báo đã xóa
        const xong = await doi(() => !d.isConnected || !thay(d) || !nut(d, XOA).length, 60);
        await cho(1500);
        return xong ? 'xoa' : 'loi';
      }
      const t = nut(d, TIEP).filter((e) => !tat(e)).pop();
      if (t) { t.click(); await cho(900); } else await cho(500);
    }
    return 'loi';
  }
  const u = +((location.pathname.match(/^\/u\/(\d+)\//) || [])[1] || 0);
  let kq = 'trong';
  if (u === v.u) try { kq = await lam(); } catch (e) { kq = 'loi'; }   // không có tài khoản thứ hai thì Google đưa về tài khoản đầu: bỏ qua
  const r = await hoi({ viec: 'xongTrang', kq, u });
  if (r && r.toi) location.replace(r.toi); else if (r && r.het) ket(r);
})();
