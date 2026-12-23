// Mã dùng chung cho tiện ích Chrome trên laptop và app Xóa Thông Tin trên điện thoại.
// Hai bên có chung một khóa bí mật (nằm trong mã QR). Lệnh đi qua trạm chuyển tin ntfy.sh, trạm chỉ thấy một lệnh có chữ ký,
// không thấy khóa, không thấy tên, email hay nội dung nào. Không có khóa thì không ra lệnh giả được.
const XTT = (() => {
  const TRAM = 'https://ntfy.sh';
  const HAN = 12 * 3600 * 1000;   // lệnh cũ hơn 12 giờ thì bỏ
  const enc = new TextEncoder();
  const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
  const b64u = (a) => btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  const taoKhoa = () => b64u(crypto.getRandomValues(new Uint8Array(24)));
  const hopLe = (k) => /^[A-Za-z0-9_-]{32}$/.test(k || '');

  async function kenh(khoa) {
    const h = hex(await crypto.subtle.digest('SHA-256', enc.encode('xoa-thong-tin|kenh|' + khoa)));
    return { lenh: 'xtt-' + h.slice(0, 28), traloi: 'xtt-' + h.slice(28, 56) };
  }
  async function ky(khoa, chu) {
    const k = await crypto.subtle.importKey('raw', enc.encode('xoa-thong-tin|ky|' + khoa), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return hex(await crypto.subtle.sign('HMAC', k, enc.encode(chu)));
  }
  const chuKy = (huong, m) => [huong, m.v, m.loai, m.t, m.n, m.ct || ''].join('|');

  // huong: 'lenh' (điện thoại gửi laptop) hoặc 'traloi' (laptop gửi điện thoại)
  async function gui(khoa, huong, loai, ct) {
    const m = { v: 1, loai, t: Date.now(), n: hex(crypto.getRandomValues(new Uint8Array(8))), ct: ct || '' };
    m.k = await ky(khoa, chuKy(huong, m));
    const r = await fetch(TRAM + '/' + (await kenh(khoa))[huong], { method: 'POST', body: JSON.stringify(m) });
    if (!r.ok) throw new Error('tram ' + r.status);
    m.tram = ((await r.json().catch(() => ({}))).time || Math.floor(m.t / 1000)) * 1000;   // giờ của trạm, khỏi lệch vì đồng hồ hai máy khác nhau
    return m;
  }
  // Các tin từ lúc tuMs (giờ của trạm), đã kiểm chữ ký, cũ trước mới sau
  async function doc(khoa, huong, tuMs) {
    const tu = Math.max(Math.floor(tuMs / 1000), Math.floor((Date.now() - HAN) / 1000));
    const r = await fetch(TRAM + '/' + (await kenh(khoa))[huong] + '/json?poll=1&since=' + tu, { cache: 'no-store' });
    if (!r.ok) throw new Error('tram ' + r.status);
    const ra = [];
    for (const dong of (await r.text()).split('\n')) {
      try {
        const g = JSON.parse(dong);
        if (g.event !== 'message') continue;
        const m = JSON.parse(g.message);
        if (m.v !== 1 || typeof m.t !== 'number' || (await ky(khoa, chuKy(huong, m))) !== m.k) continue;
        m.luc = g.time * 1000;
        if (Date.now() - m.luc > HAN) continue;
        ra.push(m);
      } catch (e) { /* tin lạ: bỏ */ }
    }
    return ra;
  }

  // ---- Mã QR (kiểu byte, mức sửa lỗi M, bản 1 đến 10)
  const EC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], KHOI = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
  const soTho = (v) => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; };
  const nhan = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z; };
  function duLieuEc(d, n) {
    const g = new Array(n).fill(0); g[n - 1] = 1; let root = 1;
    for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { g[j] = nhan(g[j], root); if (j + 1 < n) g[j] ^= g[j + 1]; } root = nhan(root, 2); }
    const r = new Array(n).fill(0);
    for (const b of d) { const f = b ^ r.shift(); r.push(0); g.forEach((c, i) => { r[i] ^= nhan(c, f); }); }
    return r;
  }
  function qr(chu) {
    const d = [...enc.encode(chu)];
    let v = 1, sucChua = 0;
    for (; v <= 10; v++) { sucChua = Math.floor(soTho(v) / 8) - EC[v] * KHOI[v]; if (d.length + (v < 10 ? 2 : 3) <= sucChua) break; }
    if (v > 10) throw new Error('chu qua dai');
    const bit = []; const them = (x, n) => { for (let i = n - 1; i >= 0; i--) bit.push((x >>> i) & 1); };
    them(4, 4); them(d.length, v < 10 ? 8 : 16); d.forEach((b) => them(b, 8));
    them(0, Math.min(4, sucChua * 8 - bit.length)); them(0, (8 - (bit.length % 8)) % 8);
    for (let p = 0xec; bit.length < sucChua * 8; p ^= 0xec ^ 0x11) them(p, 8);
    const dl = []; for (let i = 0; i < bit.length; i += 8) dl.push(parseInt(bit.slice(i, i + 8).join(''), 2));
    const tong = Math.floor(soTho(v) / 8), nk = KHOI[v], ngan = nk - (tong % nk), dai = Math.floor(tong / nk), khoi = [];
    for (let i = 0, k = 0; i < nk; i++) { const a = dl.slice(k, k + dai - EC[v] + (i < ngan ? 0 : 1)); k += a.length; const e = duLieuEc(a, EC[v]); if (i < ngan) a.push(null); khoi.push(a.concat(e)); }
    const cuoi = []; for (let i = 0; i < khoi[0].length; i++) khoi.forEach((b) => { if (b[i] !== null) cuoi.push(b[i]); });
    const n = v * 4 + 17, o = Array.from({ length: n }, () => new Array(n).fill(false)), c = Array.from({ length: n }, () => new Array(n).fill(false));
    const dat = (x, y, t) => { o[y][x] = t; c[y][x] = true; };
    for (let i = 0; i < n; i++) { dat(6, i, i % 2 === 0); dat(i, 6, i % 2 === 0); }
    for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const m = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy; if (x >= 0 && x < n && y >= 0 && y < n) dat(x, y, m !== 2 && m !== 4); }
    const vt = []; if (v > 1) { const s = Math.floor(v / 7) + 2, b = Math.ceil((n - 13) / (s * 2 - 2)) * 2; for (let p = n - 7; vt.length < s - 1; p -= b) vt.unshift(p); vt.unshift(6); }
    vt.forEach((a, i) => vt.forEach((b, j) => { if ((i === 0 && j === 0) || (i === 0 && j === vt.length - 1) || (i === vt.length - 1 && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) dat(a + dx, b + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
    const dinhDang = (mat) => { let r = mat; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); const b = ((mat << 10) | r) ^ 0x5412, g = (i) => ((b >>> i) & 1) !== 0;
      for (let i = 0; i <= 5; i++) dat(8, i, g(i)); dat(8, 7, g(6)); dat(8, 8, g(7)); dat(7, 8, g(8)); for (let i = 9; i < 15; i++) dat(14 - i, 8, g(i));
      for (let i = 0; i < 8; i++) dat(n - 1 - i, 8, g(i)); for (let i = 8; i < 15; i++) dat(8, n - 15 + i, g(i)); dat(8, n - 8, true); };
    dinhDang(0);
    if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25); const b = (v << 12) | r; for (let i = 0; i < 18; i++) { const t = ((b >>> i) & 1) !== 0, x = n - 11 + (i % 3), y = Math.floor(i / 3); dat(x, y, t); dat(y, x, t); } }
    let k = 0; for (let p = n - 1; p >= 1; p -= 2) { if (p === 6) p = 5; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const x = p - j, y = ((p + 1) & 2) === 0 ? n - 1 - i : i; if (!c[y][x] && k < cuoi.length * 8) { o[y][x] = ((cuoi[k >>> 3] >>> (7 - (k & 7))) & 1) !== 0; k++; } } }
    const MN = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => ((x * y) % 2) + ((x * y) % 3), (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2];
    const phu = (m) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!c[y][x] && MN[m](x, y) === 0) o[y][x] = !o[y][x]; };
    const cham = () => { let r = 0, den = 0; for (let y = 0; y < n; y++) { let a = 1, b = 1; for (let x = 0; x < n; x++) { if (o[y][x]) den++; if (x) { a = o[y][x] === o[y][x - 1] ? a + 1 : 1; if (a === 5) r += 3; else if (a > 5) r++; b = o[x][y] === o[x - 1][y] ? b + 1 : 1; if (b === 5) r += 3; else if (b > 5) r++; } if (x && y && o[y][x] === o[y - 1][x] && o[y][x] === o[y][x - 1] && o[y][x] === o[y - 1][x - 1]) r += 3; } } return r + Math.floor(Math.abs(den * 20 - n * n * 10) / (n * n)) * 10; };
    let tot = 0, diem = Infinity; for (let m = 0; m < 8; m++) { phu(m); dinhDang(m); const s = cham(); if (s < diem) { diem = s; tot = m; } phu(m); }
    phu(tot); dinhDang(tot); return o;
  }
  function qrSvg(chu) {
    const o = qr(chu), n = o.length; let p = '';
    o.forEach((h, y) => h.forEach((t, x) => { if (t) p += 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z'; }));
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (n + 8) + ' ' + (n + 8) + '" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h' + (n + 8) + 'v' + (n + 8) + 'H0z"/><path fill="#0F172A" d="' + p + '"/></svg>';
  }
  return { TRAM, HAN, taoKhoa, hopLe, kenh, gui, doc, qr, qrSvg };
})();
if (typeof module !== 'undefined') module.exports = XTT;
