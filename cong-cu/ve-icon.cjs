// Vẽ lại ba biểu tượng của app vào docs/. Chạy: NODE_PATH=/opt/node22/lib/node_modules node cong-cu/ve-icon.cjs
const { chromium } = require('playwright');
const path = require('path');
const ve = (day) => {
  const k = day ? 0.78 : 1; // bản maskable phải chừa lề cho máy cắt tròn
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%">
  <defs><clipPath id="c"><rect width="512" height="512" rx="${day ? 0 : 112}"/></clipPath>
  <pattern id="o" width="64" height="64" patternUnits="userSpaceOnUse"><path d="M64 0H0V64" fill="none" stroke="#fff" stroke-opacity=".08" stroke-width="3"/></pattern></defs>
  <g clip-path="url(#c)"><rect width="512" height="512" fill="#1D4A3A"/><rect width="512" height="512" fill="url(#o)"/>
  ${day ? '' : '<rect y="462" width="512" height="50" fill="#9A6B3F"/>'}
  <g transform="translate(${256 - 256 * k} ${(day ? 256 : 238) - 256 * k}) scale(${k})" fill="none" stroke-linecap="round">
  <path d="M318 318 418 418" stroke="#F4F3EA" stroke-width="54"/><circle cx="218" cy="218" r="112" stroke="#F4F3EA" stroke-width="40"/>
  <path d="M178 178 258 258M258 178 178 258" stroke="#FFD75E" stroke-width="36"/></g></g></svg>`;
};
(async () => {
  const b = await chromium.launch();
  for (const [ten, co, day] of [['icon-192', 192, false], ['icon-512', 512, false], ['icon-512-day', 512, true]]) {
    const p = await b.newPage({ viewport: { width: co, height: co } });
    await p.setContent(`<body style="margin:0;height:100vh">${ve(day)}`);
    await p.screenshot({ path: path.join(__dirname, '..', 'docs', ten + '.png'), omitBackground: true });
    await p.close();
  }
  await b.close();
})();
