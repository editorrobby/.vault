// Runs inside edit.html: flattens every layer and exports geometry + keyframes for the AE builder.
window.EXPORT = function () {
  const out = { layers: [], images: [] };
  const isKF = p => Array.isArray(p) && Array.isArray(p[0]);
  const maxv = p => isKF(p) ? Math.max(...p.map(k => k[1])) : p;
  const lastv = p => isKF(p) ? p[p.length - 1][1] : p;
  const firstv = p => isKF(p) ? p[0][1] : p;
  // ---- flat mode
  LAYERS.forEach((o, i) => {
    o.idx = i; const st = o.el.style;
    st.display = o.disp; st.transform = 'none'; st.opacity = 1; st.filter = 'none'; st.clipPath = 'none';
    if (o.w !== undefined) st.width = maxv(o.w) + 'px';
    if (o.h !== undefined) st.height = maxv(o.h) + 'px';
    if (o.bg !== undefined) st.background = rgba(firstv(o.bg));
    if (o.num !== undefined) o.el.querySelector('.num').textContent = o.fmt(lastv(o.num));
    if (o.el.classList.contains('cap')) [...o.el.children].forEach(sp => { sp.style.opacity = 1; sp.style.transform = 'none'; sp.style.filter = 'none'; });
  });
  FOOT.style.display = 'none';
  // ---- helpers
  const pc = s => { const m = (s || '').match(/rgba?\(([^)]+)\)/); if (!m) return [0, 0, 0, 0]; const v = m[1].split(',').map(x => parseFloat(x)); return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1]; };
  const splitTop = s => { const r = []; let d = 0, cur = ''; for (const ch of s) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { r.push(cur.trim()); cur = ''; } else cur += ch; } if (cur.trim()) r.push(cur.trim()); return r; };
  const parseShadows = s => { if (!s || s === 'none') return []; return splitTop(s).map(p => { const c = pc(p); const rest = p.replace(/rgba?\([^)]+\)/, '').trim(); const n = rest.replace('inset', '').trim().split(/\s+/).map(parseFloat); return { c, x: n[0] || 0, y: n[1] || 0, b: n[2] || 0, s: n[3] || 0, inset: /inset/.test(p) }; }); };
  const BR = {};
  const baseRatio = (fam, wt) => {
    const k = fam + wt; if (BR[k]) return BR[k];
    const d = document.createElement('div'); d.style.cssText = `position:absolute;left:0;top:0;font-family:${fam};font-weight:${wt};font-size:100px;line-height:normal;white-space:nowrap`;
    d.innerHTML = 'Hg<span style="display:inline-block;width:0;height:0;vertical-align:baseline"></span>'; document.body.appendChild(d);
    const rg = document.createRange(); rg.setStart(d.firstChild, 0); rg.setEnd(d.firstChild, 2); const tr = rg.getBoundingClientRect();
    const mk = d.querySelector('span').getBoundingClientRect(); BR[k] = { asc: (mk.top - tr.top) / 100, h: tr.height / 100 }; d.remove(); return BR[k];
  };
  function boxPrim(el, R, own, o) {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    const bg = pc(cs.backgroundColor);
    const gi = cs.backgroundImage; let grad = null;
    if (gi && gi.includes('linear-gradient')) { const a = gi.match(/(-?[\d.]+)deg/); grad = { angle: a ? parseFloat(a[1]) : 180, stops: (gi.match(/rgba?\([^)]+\)/g) || []).map(pc) }; }
    const dots = el.classList.contains('dots'), blob = el.classList.contains('blob');
    const bw = parseFloat(cs.borderTopWidth) || 0, bs = cs.borderTopStyle;
    const sh = parseShadows(cs.boxShadow).filter(s => !s.inset);
    const animBg = own && o && o.bg !== undefined;
    if (!(bg[3] > 0 || grad || (bw > 0 && bs !== 'none') || sh.length || dots || animBg)) return null;
    let rad = cs.borderTopLeftRadius; rad = rad.endsWith('%') ? Math.min(r.width, r.height) * parseFloat(rad) / 100 : parseFloat(rad) || 0;
    rad = Math.min(rad, Math.min(r.width, r.height) / 2);
    let blur = 0; if (blob) blur = 90; if (own && o && o.filter) { const m = o.filter.match(/blur\(([\d.]+)px\)/); if (m) blur = parseFloat(m[1]); }
    return { type: 'rect', own: !!own, x: r.left - R.left, y: r.top - R.top, w: r.width, h: r.height, rad, bg, grad, border: bw > 0 && bs !== 'none' ? { w: bw, c: pc(cs.borderTopColor), dashed: bs === 'dashed' } : null,
      shadows: sh, glass: cs.backdropFilter && cs.backdropFilter !== 'none', dots, blob, blur, dotColor: dots ? [46, 51, 53, .16] : null };
  }
  function textPrim(node, R) {
    const raw = node.textContent; if (!raw.trim()) return null;
    const s = raw.search(/\S/), e = raw.replace(/\s+$/, '').length;
    const rg = document.createRange(); rg.setStart(node, s); rg.setEnd(node, e); const rr = rg.getBoundingClientRect();
    const cs = getComputedStyle(node.parentElement);
    const fam = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim(), wt = parseInt(cs.fontWeight), size = parseFloat(cs.fontSize);
    const br = baseRatio(fam, wt);
    const base = rr.top + (rr.height - br.h * size) / 2 + br.asc * size;
    let txt = raw.slice(s, e); if (cs.textTransform === 'uppercase') txt = txt.toUpperCase();
    const ls = parseFloat(cs.letterSpacing);
    return { type: 'text', text: txt, x: rr.left - R.left, y: rr.top - R.top, w: rr.width, h: rr.height, base: base - R.top, family: fam, weight: wt, size,
      color: pc(cs.color), ls: isNaN(ls) ? 0 : ls / size, shadows: parseShadows(cs.textShadow), align: cs.textAlign === 'center' ? 'center' : 'left' };
  }
  function svgPrims(svg, R) {
    const sr = svg.getBoundingClientRect(); const ox = sr.left - R.left, oy = sr.top - R.top;
    const vec = svg.querySelectorAll('path.trim, line').length > 0 && !svg.querySelector('circle');
    if (vec) {
      return [...svg.querySelectorAll('path, line')].map(p => {
        const cs = getComputedStyle(p);
        const d = p.tagName === 'line' ? `M${p.getAttribute('x1')} ${p.getAttribute('y1')} L${p.getAttribute('x2')} ${p.getAttribute('y2')}` : p.getAttribute('d');
        return { type: 'path', x: ox, y: oy, d, stroke: pc(cs.stroke), sw: parseFloat(cs.strokeWidth), cap: cs.strokeLinecap, trim: p.classList.contains('trim') };
      });
    }
    const id = 'img' + String(out.images.length).padStart(2, '0'); svg.setAttribute('data-rid', id); out.images.push({ id, w: sr.width, h: sr.height });
    return [{ type: 'image', id, x: ox, y: oy, w: sr.width, h: sr.height }];
  }
  // ---- walk layers
  LAYERS.forEach(o => {
    const el = o.el, R = el.getBoundingClientRect();
    const prims = [];
    const own = boxPrim(el, R, true, o); if (own) prims.push(own);
    const isCap = el.classList.contains('cap');
    (function walk(node) {
      for (const c of [...node.childNodes]) {
        if (c.nodeType === 3) { const t = textPrim(c, R); if (t) { if (c.parentElement.classList.contains('num')) t.num = true; if (isCap) t.t0 = o.ws[[...el.children].indexOf(c.parentElement)][0] - 0.03; prims.push(t); } }
        else if (c.nodeType === 1) {
          if (c.classList.contains('L')) continue;
          if (c.tagName.toLowerCase() === 'svg') { prims.push(...svgPrims(c, R)); continue; }
          const b = boxPrim(c, R, false); if (b) prims.push(b); walk(c);
        }
      }
    })(el);
    const P = {}; ['x', 'y', 's', 'sx', 'sy', 'r', 'o', 'blur', 'w', 'h', 'rad', 'bg', 'ls', 'trim', 'num'].forEach(k => { if (o[k] !== undefined) P[k] = o[k]; });
    out.layers.push({ i: o.idx, parent: o.parent ? o.parent.idx : null, tin: o.in, tout: o.out, ax: o.ax ?? 50, ay: o.ay ?? 50, w: el.offsetWidth, h: el.offsetHeight,
      ovf: getComputedStyle(el).overflow === 'hidden', cls: el.className.replace(/^L\s*/, ''), isCap, numKind: o.num !== undefined ? (String(o.fmt(12345678)).includes('$') ? 'money' : 'int') : null, P, prims });
  });
  return out;
};
