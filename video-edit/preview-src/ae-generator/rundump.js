const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
(async () => {
  const br = await chromium.launch(); const pg = await br.newPage({ viewport: { width: 1080, height: 1920 } });
  const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto('file://' + path.resolve(__dirname, 'index.html')); await pg.addScriptTag({ path: path.resolve(__dirname, 'dump.js') });
  await pg.evaluate(() => window.renderAt(0));
  const R = {};
  const caps = await pg.evaluate(() => ITEMS.map((it, i) => it.el.parentElement.id === 'caps' ? [i, it.win[0] + 0.5] : null).filter(Boolean));
  caps.forEach(([i, t]) => R[i] = t);
  const set = (a, b, t) => { for (let i = a; i <= b; i++) R[i] = t; };
  set(40, 41, 2.0); R[42] = 2.5; R[43] = 4.0; R[44] = 4.0; R[45] = 3.2; set(46, 48, 3.6); R[49] = 4.0; R[50] = 5.85; R[51] = 6.6; set(52, 56, 7.5);
  R[57] = 16.6; set(58, 61, 18.2); R[62] = 21; R[63] = 21; R[64] = 21.98; R[65] = 23.0; R[66] = 24.3; R[67] = 26.2; R[68] = 26.0; R[69] = 27.0;
  R[70] = 33; R[71] = 34.1; R[72] = 33.5; R[73] = 35.6; R[74] = 35.7; R[75] = 37.3; R[76] = 40.45; R[77] = 42.8; set(78, 80, 43.5); set(81, 84, 31.4); R[85] = 30.0; R[86] = 31.75; R[87] = 40.6;
  const res = await pg.evaluate(r => window.__dump(r), R);
  fs.writeFileSync(path.resolve(__dirname, 'dump.json'), JSON.stringify(res));
  console.log('items', res.length, 'prims', res.reduce((a, b) => a + b.prims.length, 0), errs);
  await br.close();
})();
