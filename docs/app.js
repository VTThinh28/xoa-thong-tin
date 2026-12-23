'use strict';
const BAN = '1.0';
const KHOA = 'xoa-thong-tin';           // chung địa chỉ với các app khác trên GitHub nên phải có tên riêng
const HAN_LUOT = 3 * 3600 * 1000;       // lượt xóa bỏ dở quá 3 giờ thì thôi, không hiện lại
const $ = (id) => document.getElementById(id);

/* ---------- Lưu trên máy ---------- */
let kho = { chon: {}, lan: {}, them: [], luot: null };
try {
  const cu = JSON.parse(localStorage.getItem(KHOA));
  if (cu && typeof cu === 'object') kho = {
    chon: cu.chon && typeof cu.chon === 'object' ? cu.chon : {},
    lan: cu.lan && typeof cu.lan === 'object' ? cu.lan : {},
    them: Array.isArray(cu.them) ? cu.them.filter((m) => m && m.id && m.ten) : [],
    luot: cu.luot && Array.isArray(cu.luot.ds) ? cu.luot : null
  };
} catch (e) { /* máy chặn bộ nhớ hoặc dữ liệu hỏng: chạy với mặc định */ }
function luu() { try { localStorage.setItem(KHOA, JSON.stringify(kho)); } catch (e) { /* không lưu được thì thôi */ } }

/* ---------- Tiện ích ---------- */
function tao(the, thuoc, ...con) {
  const e = document.createElement(the);
  for (const [k, v] of Object.entries(thuoc || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'lop') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...con.filter((c) => c !== null && c !== undefined && c !== false));
  return e;
}
const tatCa = () => MUC.concat(kho.them.map(mucTuThem));
const timMuc = (id) => tatCa().find((m) => m.id === id);
const duocChon = (m) => (m.id in kho.chon ? !!kho.chon[m.id] : !!m.san);

function khiNao(ts) {
  const d = new Date(ts), nay = new Date();
  const dau = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const ngay = Math.round((dau(nay) - dau(d)) / 86400000);
  const gio = d.getHours() + 'g' + String(d.getMinutes()).padStart(2, '0');
  if (ngay <= 0) return 'hôm nay, ' + gio;
  if (ngay === 1) return 'hôm qua, ' + gio;
  if (ngay <= 30) return ngay + ' ngày trước';
  return 'ngày ' + d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear();
}

/* ---------- Trang đầu ---------- */
function veTrangDau() {
  const ds = tatCa();
  const cuoi = Math.max(0, ...ds.map((m) => kho.lan[m.id] || 0));
  $('lanCuoi').textContent = cuoi ? 'Lần xóa gần nhất: ' + khiNao(cuoi) : 'Chưa xóa lần nào';
  veNutBatDau();
  for (const [khung, nhom] of [['dsChinh', 'chinh'], ['dsKhac', 'khac']]) {
    $(khung).replaceChildren(...ds.filter((m) => m.nhom === nhom).map(veDong));
  }
}
function veDong(m) {
  const lan = kho.lan[m.id];
  const o = tao('input', { type: 'checkbox', 'aria-label': 'Đưa ' + m.ten + ' vào lượt xóa', onchange: () => { kho.chon[m.id] = o.checked; luu(); veNutBatDau(); } });
  o.checked = duocChon(m);
  return tao('li', {},
    tao('label', { lop: 'oTich' }, o),
    tao('button', { lop: 'moMuc', type: 'button', onclick: () => batDau([m.id]) },
      tao('span', {}, tao('b', {}, m.ten),
        tao('small', { lop: lan && Date.now() - lan < 86400000 ? 'moi' : null }, lan ? 'Đã xóa ' + khiNao(lan) : 'Chưa xóa lần nào'))));
}
// Chỉ vẽ lại nút, giữ nguyên danh sách để ô vừa chạm không mất tiêu điểm
function veNutBatDau() {
  const so = tatCa().filter(duocChon).length, nut = $('batDau');
  nut.disabled = !so;
  nut.replaceChildren(so ? 'Bắt đầu xóa' : 'Chưa chọn chỗ nào', tao('small', {}, so ? so === 1 ? '1 chỗ' : so + ' chỗ, xong chỗ này tới chỗ kia' : 'Đánh dấu ít nhất một ô bên dưới'));
}

/* ---------- Chuyển trang ---------- */
function hien(ten) {
  for (const t of ['trangDau', 'trangBuoc', 'trangXong']) $(t).hidden = t !== ten;
  document.querySelector('meta[name=theme-color]').content = '#1D4A3A';
  window.scrollTo(0, 0);
}
function batDau(ds) {
  kho.luot = { ds, vt: 0, mo: false, kq: {}, luc: Date.now() };
  luu();
  if (!history.state || !history.state.luot) history.pushState({ luot: true }, '');
  veBuoc();
}
function dongLuot() {
  kho.luot = null; luu();
  if (history.state && history.state.luot) history.back(); // popstate vẽ lại trang đầu
  else { veTrangDau(); hien('trangDau'); }
}
window.addEventListener('popstate', () => {
  if (history.state && history.state.luot && kho.luot) return veBuoc();
  if (kho.luot) { kho.luot = null; luu(); }
  veTrangDau(); hien('trangDau');
});

/* ---------- Từng bước ---------- */
let khongMoDuoc = null; // id chỗ vừa bấm mở mà máy không có app
const THUNG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5M14 11v5"/></svg>';

function veBuoc() {
  const l = kho.luot, m = l && timMuc(l.ds[l.vt]);
  if (!m) return dongLuot();
  $('viTri').textContent = l.ds.length > 1 ? 'Chỗ ' + (l.vt + 1) + ' trong ' + l.ds.length : 'Xóa riêng một chỗ';
  $('tenBuoc').textContent = m.ten;
  $('matCon').replaceChildren(tao('dt', {}, 'Sẽ mất'), tao('dd', {}, m.mat), ...(m.con ? [tao('dt', {}, 'Còn giữ'), tao('dd', {}, m.con)] : []));

  const rieng = $('chonRieng');
  rieng.hidden = !m.rieng;
  if (m.rieng) rieng.replaceChildren('Chỉ muốn xóa một thứ thì mở riêng, các nút cần bấm vẫn như trên:',
    tao('div', {}, ...m.rieng.map((r) => tao('a', { lop: 'nutPhu', href: r.link, target: '_blank', rel: 'noopener noreferrer', onclick: daMo }, r.ten))));

  $('tieuDeBuoc').textContent = m.nut ? 'Mở ra rồi bấm lần lượt' : 'Làm lần lượt';
  $('cacBuoc').replaceChildren(...m.buoc.map((b) => {
    if (b.chu) return tao('li', {}, tao('span', {}, b.chu));
    const phim = tao('b', { lop: b.bo ? 'phim bo' : 'phim' }, b.nut);
    if (b.thung) phim.insertAdjacentHTML('afterbegin', THUNG);
    return tao('li', {}, tao('span', {}, phim, b.them ? tao('em', {}, ' ' + b.them) : null));
  }));
  const nhac = khongMoDuoc === m.id ? 'Không mở được ' + m.ten + ' từ đây. Thầy về màn hình chính mở app đó rồi làm theo các bước trên. Máy không cài thì bấm Bỏ qua.' : m.nhac;
  $('nhac').hidden = !nhac;
  $('nhac').textContent = nhac || '';
  $('boApp').hidden = !m.tuThem;
  veNutBuoc(m);
  hien('trangBuoc');
  $('tenBuoc').focus({ preventScroll: true });
}
function veNutBuoc(m) {
  const l = kho.luot, cuoi = l.vt === l.ds.length - 1;
  // Link web mở đè lên app; link intent chuyển sang app khác nên không dùng target
  const web = m.link && m.link.startsWith('https:');
  const nutMo = (lop, chu) => tao('a', { lop, href: m.link, target: web ? '_blank' : null, rel: 'noopener noreferrer', onclick: daMo }, chu);
  const boQua = tao('button', { lop: 'nutChu', type: 'button', onclick: () => tiep(false) }, cuoi && l.ds.length === 1 ? 'Để sau' : 'Bỏ qua chỗ này');
  const daXong = tao('button', { lop: 'nutChinh', type: 'button', onclick: () => tiep(true) }, cuoi ? 'Đã xóa xong' : 'Đã xóa xong, tới chỗ kế');
  const ra = [];
  if (m.nut && !l.mo) {
    if (m.hoi) ra.push(tao('p', {}, m.hoi));
    ra.push(nutMo('nutChinh', m.nut), tao('div', { lop: 'hai' }, boQua));
  } else {
    if (!m.nut) ra.push(tao('p', {}, 'Xóa xong thì quay lại đây bấm:'));
    ra.push(daXong, tao('div', { lop: 'hai' }, m.nut ? nutMo('nutChu', 'Mở lại') : null, boQua));
  }
  $('cacNut').replaceChildren(...ra);
}
function daMo() {
  // Đợi trình duyệt nhận cú chạm rồi mới đổi nút, đổi ngay thì link chưa kịp mở
  setTimeout(() => {
    if (!kho.luot) return;
    kho.luot.mo = true; kho.luot.luc = Date.now(); luu();
    const m = timMuc(kho.luot.ds[kho.luot.vt]);
    if (m) veNutBuoc(m);
  }, 400);
}
function tiep(daXoa) {
  const l = kho.luot, id = l.ds[l.vt];
  l.kq[id] = daXoa;
  if (daXoa) kho.lan[id] = Date.now();
  l.vt += 1; l.mo = false; l.luc = Date.now();
  if (l.vt < l.ds.length) { luu(); veBuoc(); return; }
  luu();
  if (!Object.values(l.kq).some(Boolean)) return dongLuot();
  veXong(l);
}
function veXong(l) {
  const ds = l.ds.map(timMuc).filter(Boolean);
  const xong = ds.filter((m) => l.kq[m.id]), chua = ds.filter((m) => !l.kq[m.id]);
  $('chuLau').textContent = xong.map((m) => m.ten).join(', ');
  $('tieuDeXong').textContent = chua.length ? 'Đã xóa ' + xong.length + ' chỗ' : 'Sạch bảng rồi';
  $('dsXong').replaceChildren(...xong.map((m) => tao('li', {}, '✓ ' + m.ten)), ...chua.map((m) => tao('li', {}, tao('span', {}, '– ' + m.ten + ', chưa xóa'))));
  kho.luot = null; luu();
  hien('trangXong');
  $('tieuDeXong').focus({ preventScroll: true });
}

/* ---------- Nút cố định ---------- */
$('batDau').addEventListener('click', () => batDau(tatCa().filter(duocChon).map((m) => m.id)));
$('dong').addEventListener('click', dongLuot);
$('veDau').addEventListener('click', dongLuot);
$('boApp').addEventListener('click', () => {
  const id = kho.luot && kho.luot.ds[kho.luot.vt];
  kho.them = kho.them.filter((m) => m.id !== id);
  delete kho.chon[id]; delete kho.lan[id];
  dongLuot();
});
$('themApp').addEventListener('submit', (e) => {
  e.preventDefault();
  const o = $('tenApp'), ten = o.value.trim().replace(/\s+/g, ' ');
  if (!ten) return o.focus();
  const trung = tatCa().find((m) => m.ten.toLocaleLowerCase('vi') === ten.toLocaleLowerCase('vi'));
  const id = trung ? trung.id : 'them-' + Date.now();
  if (!trung) kho.them.push({ id, ten });
  kho.chon[id] = true;
  luu(); o.value = ''; o.blur(); veTrangDau();
});

/* ---------- Cài app ---------- */
const dangLaApp = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let moiCai = null;
function veCai() {
  if (dangLaApp) return;
  const samsung = /SamsungBrowser/i.test(navigator.userAgent);
  $('khungCai').hidden = false;
  $('cai').hidden = !moiCai || samsung;
  $('caiChu').textContent = samsung ? 'Thầy mở trang này bằng Chrome rồi hãy cài, vì trang xóa của Google cần chỗ đã đăng nhập sẵn.'
    : moiCai ? 'Cài lên màn hình chính để mở như app.'
    : 'Muốn cài lên màn hình chính: bấm ⋮ của Chrome, chọn Thêm vào màn hình chính.';
}
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); moiCai = e; veCai(); });
window.addEventListener('appinstalled', () => { moiCai = null; $('khungCai').hidden = true; });
$('cai').addEventListener('click', async () => { const m = moiCai; if (!m) return; moiCai = null; m.prompt(); await m.userChoice; veCai(); });

/* ---------- Khởi động ---------- */
$('ban').textContent = BAN;
const khongMo = new URLSearchParams(location.search).get('khongmo');
if (khongMo) {
  // Chrome đưa về đây khi máy không có app cần mở
  history.replaceState(history.state, '', location.pathname);
  if (timMuc(khongMo)) {
    khongMoDuoc = khongMo;
    if (kho.luot && kho.luot.ds[kho.luot.vt] === khongMo) kho.luot.mo = true;
    else kho.luot = { ds: [khongMo], vt: 0, mo: true, kq: {}, luc: Date.now() };
    luu();
  }
}
veTrangDau();
if (kho.luot && kho.luot.vt < kho.luot.ds.length && Date.now() - kho.luot.luc < HAN_LUOT) {
  if (!history.state || !history.state.luot) history.pushState({ luot: true }, '');
  veBuoc();                              // Android tắt app lúc đang xóa bên kia: mở lại đúng chỗ
} else {
  if (kho.luot) { kho.luot = null; luu(); }
  hien('trangDau');
}
setTimeout(veCai, 1200);
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('trangDau').hidden) veTrangDau(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
