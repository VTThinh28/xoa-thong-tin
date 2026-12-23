// Thử app như người dùng trên màn hình điện thoại. Cần máy chủ: cd docs && python3 -I -m http.server 8766 --bind 127.0.0.1
// NODE_PATH=/opt/node22/lib/node_modules node thu/thu.cjs [thư mục lưu ảnh]
const { chromium } = require('playwright');
const GOC = process.env.BASE || 'http://127.0.0.1:8766/';
const ANH = process.argv[2];
let hong = 0;
const dung = (ten, x) => { console.log((x ? 'ok   ' : 'HỎNG ') + ten); if (!x) hong++; };
const UA = 'Mozilla/5.0 (Linux; Android 16; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36';
(async () => {
  const proxy = process.env.VIA_PROXY ? { server: process.env.HTTPS_PROXY } : undefined;
  const b = await chromium.launch({ proxy });
  const c = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: UA, locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh' });
  // Không mở trang Google thật lúc thử
  await c.route(/google\.com/, (r) => r.fulfill({ contentType: 'text/html', body: '<title>gia</title>' }));
  const p = await c.newPage(); p.setDefaultTimeout(5000);
  const loi = [];
  p.on('pageerror', (e) => loi.push(String(e)));
  p.on('console', (m) => { if (m.type() === 'error') loi.push(m.text()); });
  const chup = async (ten, full) => { if (ANH) { await p.waitForTimeout(150); await p.screenshot({ path: `${ANH}/${ten}.png`, fullPage: !!full }); } };
  const tran = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

  await p.goto(GOC); await p.evaluate(() => document.fonts.ready);
  dung('mở trang đầu', await p.isVisible('#batDau'));
  dung('ba chỗ chọn sẵn', (await p.textContent('#batDau')).includes('3 chỗ'));
  dung('chưa xóa lần nào', (await p.textContent('#lanCuoi')) === 'Chưa xóa lần nào');
  await p.waitForTimeout(1300);
  dung('trang đầu không tràn ngang', await tran());
  await chup('1-trang-dau', true);

  await p.click('#batDau');
  dung('vào chỗ 1 trong 3', (await p.textContent('#viTri')) === 'Chỗ 1 trong 3');
  await chup('2-google');
  const [tab] = await Promise.all([c.waitForEvent('page'), p.click('#cacNut .nutChinh')]);
  dung('mở đúng trang Google', tab.url() === 'https://myactivity.google.com/myactivity'); await tab.close();
  await p.waitForTimeout(500);
  dung('mở xong hiện nút Đã xóa', (await p.textContent('#cacNut .nutChinh')).startsWith('Đã xóa xong'));
  await chup('3-google-da-mo');
  await p.reload();
  dung('app bị tắt giữa chừng, mở lại đúng chỗ', (await p.textContent('#viTri')) === 'Chỗ 1 trong 3' && (await p.textContent('#cacNut .nutChinh')).startsWith('Đã xóa xong'));
  await p.click('#cacNut .nutChinh');
  dung('sang Chrome', (await p.textContent('#tenBuoc')) === 'Chrome');
  dung('Chrome không có nút mở', (await p.locator('#cacNut a').count()) === 0);
  await chup('4-chrome', true);
  await p.click('#cacNut .nutChinh');
  dung('sang Samsung Internet', (await p.textContent('#tenBuoc')) === 'Samsung Internet');
  const h = await p.getAttribute('#cacNut a', 'href');
  dung('link Samsung đúng dạng', /^intent:\/\/vtthinh28\.github\.io\/xoa-thong-tin\/samsung\.html#Intent;scheme=https;package=com\.sec\.android\.app\.sbrowser;S\.browser_fallback_url=https%3A%2F%2F.*khongmo%3Dsamsung;end$/.test(h));
  await chup('5-samsung', true);
  await p.goto(GOC + '?khongmo=samsung');
  dung('máy không có app: vẫn giữ lượt, có lời nhắn', (await p.textContent('#viTri')) === 'Chỗ 3 trong 3' && (await p.textContent('#nhac')).startsWith('Không mở được'));
  dung('địa chỉ đã gọn lại', !p.url().includes('khongmo'));
  await p.click('#cacNut button:has-text("Bỏ qua")');
  dung('trang xong đếm đúng', (await p.textContent('#tieuDeXong')) === 'Đã xóa 2 chỗ' && (await p.textContent('#dsXong')).includes('Samsung Internet, chưa xóa'));
  await chup('6a-dang-lau'); await p.waitForTimeout(2200); await chup('6-xong');
  await p.click('#veDau'); await p.waitForTimeout(200);
  dung('về trang đầu, ghi ngày giờ', /^Lần xóa gần nhất: hôm nay, \d+g\d\d$/.test(await p.textContent('#lanCuoi')));

  await p.click('#dsChinh .moMuc >> nth=2');
  dung('xóa riêng một chỗ', (await p.textContent('#viTri')) === 'Xóa riêng một chỗ');
  await p.goBack(); await p.waitForTimeout(100);
  dung('nút lùi của máy về trang đầu', await p.isVisible('#trangDau'));

  await p.fill('#tenApp', '  Shopee '); await p.click('#themApp button');
  dung('thêm app tự gõ', (await p.textContent('#dsKhac')).includes('Shopee') && (await p.textContent('#batDau')).includes('4 chỗ'));
  await p.fill('#tenApp', 'tiktok'); await p.press('#tenApp', 'Enter');
  dung('gõ app đã có thì chỉ đánh dấu', (await p.locator('#dsKhac li').count()) === 6 && (await p.textContent('#batDau')).includes('5 chỗ'));
  await p.fill('#tenApp', '<img src=x onerror=alert(1)>'); await p.press('#tenApp', 'Enter');
  dung('tên lạ hiện như chữ thường', (await p.locator('#dsKhac img').count()) === 0);
  for (const ten of ['<img', 'Shopee']) { await p.click(`#dsKhac .moMuc:has-text("${ten}")`); if (ten === 'Shopee') await chup('7-tu-them'); await p.click('#boApp'); await p.waitForTimeout(150); }
  dung('bỏ app tự thêm', (await p.locator('#dsKhac li').count()) === 5);
  for (let i = 0; i < 5; i++) {
    await p.click(`#dsKhac .moMuc >> nth=${i}`);
    dung('không tràn ngang: ' + await p.textContent('#tenBuoc'), await tran());
    await chup('8-khac-' + i, true);
    await p.click('#dong'); await p.waitForTimeout(100);
  }
  for (const o of await p.locator('.oTich input:checked').all()) await p.locator('.oTich input:checked').first().click();
  dung('bỏ hết dấu thì nút khóa lại', await p.isDisabled('#batDau'));
  await p.reload(); dung('nhớ dấu chọn', await p.isDisabled('#batDau'));
  await p.locator('.oTich input').first().click();
  for (const d of await p.locator('summary').all()) await d.click();
  dung('mở phần cuối không tràn ngang', await tran()); await chup('9-phan-cuoi', true);

  await p.goto(GOC + 'samsung.html'); dung('trang Samsung báo khi mở nhầm trình duyệt', await p.isVisible('#nhamCho')); await chup('10-trang-samsung');
  await p.goto(GOC); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(800);
  await c.setOffline(true); await p.reload();
  dung('mất mạng vẫn mở được', await p.isVisible('#batDau')); await c.setOffline(false);
  dung('không có lỗi trong trang: ' + loi.join(' | '), loi.filter((x) => !/ERR_INTERNET_DISCONNECTED|Failed to fetch/.test(x)).length === 0);
  await b.close();
  console.log(hong ? hong + ' chỗ hỏng' : 'Tất cả đều ổn'); process.exit(hong ? 1 : 0);
})();
