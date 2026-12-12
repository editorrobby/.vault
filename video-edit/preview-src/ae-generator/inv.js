const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const br = await chromium.launch(); const pg = await br.newPage({ viewport: { width: 1080, height: 1920 } });
  await pg.goto('file://' + path.resolve(__dirname, 'index.html')); await pg.evaluate(() => window.renderAt(0));
  const r = await pg.evaluate(() => ITEMS.map((it, i) => [i, (it.el.closest('#stage > div, #ftc') || {}).id, it.win ? it.win.join('-') : '', it.el.tagName, (it.el.className && it.el.className.baseVal !== undefined ? it.el.className.baseVal : it.el.className) || '', it.el.textContent.replace(/\s+/g, ' ').trim().slice(0, 50), Object.keys(it.tr).join(','), !!it.fn]));
  r.forEach(x => console.log(x.join(' | '))); await br.close();
})();
