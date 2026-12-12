// usage: node render.js <outdir> <startFrame> <endFrame> [step]  | or: node render.js <outdir> t:1.2,3.4
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const [out, a, b, step] = process.argv.slice(2);
  const br = await chromium.launch();
  const pg = await br.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', e => errs.push(String(e))); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('file://' + path.resolve(__dirname, 'index.html'));
  await pg.evaluate(() => document.fonts.ready);
  let list = [];
  if (a.startsWith('t:')) list = a.slice(2).split(',').map(x => [Math.round(parseFloat(x) * 30), parseFloat(x)]);
  else for (let f = +a; f <= +b; f += (+step || 1)) list.push([f, f / 30]);
  for (const [f, t] of list) {
    await pg.evaluate(t => window.renderAt(t), t);
    const name = a.startsWith('t:') ? `t_${t.toFixed(2)}.jpg` : `${String(f).padStart(5, '0')}.jpg`;
    await pg.screenshot({ path: path.join(out, name), type: 'jpeg', quality: 94 });
  }
  if (errs.length) console.log('ERRORS', errs.slice(0, 5));
  await br.close();
})();
