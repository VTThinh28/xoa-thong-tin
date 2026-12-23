// Phần chạy nền của tiện ích: nhận lệnh từ app All in One (file lenh.json) hoặc từ điện thoại (trạm chuyển tin),
// mở trang Hoạt động của Google cho xoa.js bấm xóa, rồi xóa lịch sử trong Chrome.
// Không bao giờ đụng tới cookie, mật khẩu, dấu trang, dữ liệu riêng của các trang: đăng nhập và dữ liệu app giữ nguyên.
importScripts('chung.js');

const GOC = 'https://myactivity.google.com/u/';
const TRANG = ['myactivity', 'product/search', 'product/maps', 'product/youtube'];   // trang đầu là mọi dịch vụ, ba trang sau vét lại
const BO_XOA = { history: true, downloads: true, formData: true, cache: true };
const kho = chrome.storage.local, phien = chrome.storage.session;
const diaChi = (v) => GOC + v.u + '/' + TRANG[v.i];

// ---- Một lần xóa: { id, nguon: 'laptop' | 'dienthoai', tab, cua, u, i, lan, da: số chỗ đã xóa, loi: [], tu: giờ bắt đầu }
const layViec = async () => (await phien.get('viec')).viec || null;
const luuViec = (v) => phien.set({ viec: v });

async function batDauTuXa() {
  if (await layViec()) return;
  const v = { id: 'xa' + Date.now(), nguon: 'dienthoai', u: 0, i: 0, lan: 0, da: 0, loi: [], tu: Date.now() };
  const w = await chrome.windows.create({ url: diaChi(v), type: 'popup', width: 560, height: 760, focused: true });
  v.cua = w.id; v.tab = w.tabs && w.tabs[0] ? w.tabs[0].id : 0;
  await luuViec(v);
  await hen();
  baoDienThoai('dang');
}
const hen = () => chrome.alarms.create('quahan', { delayInMinutes: 1.5 });   // mỗi bước không quá 90 giây

// App All in One ghi lenh.json { id, luc } vào thư mục tiện ích rồi mở trang Hoạt động kèm #aio-xoa=<id>.
// Trang web khác không ghi được file đó nên không lừa cho tiện ích xóa được.
async function doiLenh(ma) {
  const r = await fetch(chrome.runtime.getURL('lenh.json') + '?' + Date.now(), { cache: 'no-store' }).catch(() => null);
  const l = r && r.ok ? await r.json().catch(() => null) : null;
  if (!l || l.id !== ma || !/^[0-9a-f]{32}$/.test(ma) || Math.abs(Date.now() - l.luc) > 120000) return null;
  const { daDung } = await kho.get('daDung');
  return daDung === ma ? null : l;
}

chrome.runtime.onMessage.addListener((m, gui, tra) => { xuLy(m, gui).then(tra, (e) => tra({ loi: String(e) })); return true; });
async function xuLy(m, gui) {
  if (gui.id !== chrome.runtime.id || !gui.tab) return {};
  if (m.viec === 'hoi') {
    let v = await layViec();
    if (v && v.tab === gui.tab.id) return { lam: true, id: v.id, u: v.u, i: v.i, lan: v.lan, da: v.da };
    if (v || !m.ma) return { lam: false };
    const l = await doiLenh(m.ma);
    if (!l) return { lam: false };
    await kho.set({ daDung: m.ma });
    v = { id: m.ma, nguon: 'laptop', u: 0, i: 0, lan: 0, da: 0, loi: [], tu: Date.now(), tab: gui.tab.id, cua: gui.tab.windowId };
    await luuViec(v); await hen();
    return { lam: true, id: v.id, u: 0, i: 0, lan: 0, da: 0 };
  }
  if (m.viec === 'xongTrang') {
    const v = await layViec();
    if (!v || v.tab !== gui.tab.id) return {};
    await hen();
    return buocToi(v, m.kq, m.u);
  }
  if (m.viec === 'khoa') {   // trang app Xóa Thông Tin mở trên laptop này: đưa khóa để hiện mã QR
    let { khoa } = await kho.get('khoa');
    if (!XTT.hopLe(khoa)) { khoa = XTT.taoKhoa(); await kho.set({ khoa }); }
    await kho.set({ noi: true, tuTin: (await kho.get('tuTin')).tuTin || Date.now() - 60000 });
    await nghe();
    return { khoa };
  }
  return {};
}

// kq của một trang: 'xoa' vừa bấm xóa xong, 'trong' không có gì để xóa, 'dangnhap' chưa đăng nhập, 'loi' không bấm được
async function buocToi(v, kq, uThat) {
  if (v.u > 0 && uThat !== v.u) return ketThuc(v);   // không có tài khoản Google thứ hai, thứ ba
  if (kq === 'dangnhap') { v.loi.push('dangnhap'); return ketThuc(v); }
  if (kq === 'xoa') {
    v.da++;
    if (v.lan < 1) { v.lan++; await luuViec(v); return { toi: diaChi(v) }; }   // mở lại đúng trang đó xem đã sạch chưa
  } else if (kq === 'loi' && v.i === 0) {
    if (v.lan < 1) { v.lan++; await luuViec(v); return { toi: diaChi(v) }; }
    v.loi.push('google');
  }
  v.lan = 0; v.i++;
  if (v.i >= TRANG.length || v.u > 0) { v.i = 0; v.u++; }   // tài khoản phụ: chỉ cần trang đầu
  if (v.u > 4) return ketThuc(v);
  await luuViec(v);
  return { toi: diaChi(v) };
}

async function ketThuc(v) {
  await chrome.alarms.clear('quahan');
  try { await chrome.browsingData.remove({ since: 0 }, BO_XOA); } catch (e) { v.loi.push('chrome'); }
  const ct = v.loi.length ? v.loi.join(',') : 'du';
  const tt = v.loi.length ? 'loi' : 'xong';
  await kho.set({ lanCuoi: { luc: Date.now(), tt, ct, nguon: v.nguon } });
  await phien.remove('viec');
  baoDienThoai(tt, ct);
  if (v.nguon === 'dienthoai' || !v.loi.length) setTimeout(() => chrome.windows.remove(v.cua).catch(() => {}), 7000);
  return { het: true, tt, ct };
}

chrome.alarms.onAlarm.addListener(async (a) => {
  if (a.name === 'nghe') return nghe();
  if (a.name === 'quahan') {
    const v = await layViec();
    if (!v) return;
    v.loi.push('cho');
    const r = await ketThuc(v);
    chrome.tabs.sendMessage(v.tab, r).catch(() => {});
  }
});
chrome.windows.onRemoved.addListener(async (id) => {   // thầy đóng cửa sổ giữa chừng: phần Chrome vẫn xóa, báo là phần Google chưa xong
  const v = await layViec();
  if (v && v.cua === id) { v.loi.push('dong'); await ketThuc(v); }
});

// ---- Lệnh từ điện thoại
const baoDienThoai = async (loai, ct) => { const { khoa, noi } = await kho.get(['khoa', 'noi']); if (noi) XTT.gui(khoa, 'traloi', loai, ct).catch(() => {}); };
let dangNghe = false;
async function nghe() {
  const { khoa, noi, tuTin, daNhan = [] } = await kho.get(['khoa', 'noi', 'tuTin', 'daNhan']);
  if (!noi) return;
  if (!(await chrome.alarms.get('nghe'))) await chrome.alarms.create('nghe', { periodInMinutes: 0.5 });
  if (dangNghe) return;
  dangNghe = true;
  try {
    const moi = (await XTT.doc(khoa, 'lenh', tuTin || Date.now())).filter((m) => !daNhan.includes(m.n));
    if (!moi.length) return;
    await kho.set({ daNhan: daNhan.concat(moi.map((m) => m.n)).slice(-40), tuTin: moi[moi.length - 1].luc });
    let xoa = false;
    for (const m of moi) { if (m.loai === 'xoa') xoa = true; else if (m.loai === 'huy') xoa = false; }
    if (moi.some((m) => m.loai === 'chao')) await baoDienThoai('song');
    if (xoa) await batDauTuXa(); else if (moi.some((m) => m.loai === 'huy')) await baoDienThoai('dahuy');
  } catch (e) { /* mất mạng: lượt sau hỏi lại */ } finally { dangNghe = false; }
}
chrome.runtime.onStartup.addListener(nghe);
chrome.runtime.onInstalled.addListener(nghe);
nghe();
