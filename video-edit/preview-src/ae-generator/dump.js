// Runs inside the page. Measures every component (each T() item) at a rest time and returns
// primitives in absolute 1080x1920 comp coordinates: boxes, text runs, svg paths/ellipses.
window.__dump = async (restTimes) => {
  const stage = document.getElementById('stage');
  ITEMS.forEach((it, i) => it.el.dataset.item = i);
  const rgba = s => { const m = s && s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(',').map(x => parseFloat(x)); return [p[0] / 255, p[1] / 255, p[2] / 255, p.length > 3 ? p[3] : 1]; };
  const firstColor = s => { const m = s && s.match(/rgba?\([^)]+\)|#[0-9a-fA-F]{6}/g); if (!m) return null; return m.map(c => c[0] === '#' ? [parseInt(c.slice(1, 3), 16) / 255, parseInt(c.slice(3, 5), 16) / 255, parseInt(c.slice(5, 7), 16) / 255, 1] : rgba(c)); };
  // ---- svg path parsing -> absolute cubic subpaths ----
  function parseD(d) {
    const toks = d.match(/[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g); let i = 0, cmd = '', x = 0, y = 0, sx = 0, sy = 0, px = 0, py = 0, prev = '';
    const subs = []; let cur = null;
    const num = () => parseFloat(toks[i++]);
    const flag = () => { const t = toks[i]; if (t.length > 1 && /^[01]/.test(t)) { toks[i] = t.slice(1); return +t[0]; } i++; return +t; };
    const start = (X, Y) => { cur = { closed: false, pts: [{ v: [X, Y], i: [X, Y], o: [X, Y] }] }; subs.push(cur); };
    const cubic = (c1x, c1y, c2x, c2y, X, Y) => { const last = cur.pts[cur.pts.length - 1]; last.o = [c1x, c1y]; cur.pts.push({ v: [X, Y], i: [c2x, c2y], o: [X, Y] }); };
    const line = (X, Y) => cubic(x, y, X, Y, X, Y);
    function arc(rx, ry, phi, fa, fs, X, Y) {
      if (rx === 0 || ry === 0) { line(X, Y); return; }
      const rad = phi * Math.PI / 180, cp = Math.cos(rad), sp = Math.sin(rad);
      const dx = (x - X) / 2, dy = (y - Y) / 2, x1 = cp * dx + sp * dy, y1 = -sp * dx + cp * dy;
      rx = Math.abs(rx); ry = Math.abs(ry); let lam = x1 * x1 / (rx * rx) + y1 * y1 / (ry * ry); if (lam > 1) { rx *= Math.sqrt(lam); ry *= Math.sqrt(lam); }
      let num2 = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1; num2 = Math.max(0, num2);
      let co = Math.sqrt(num2 / (rx * rx * y1 * y1 + ry * ry * x1 * x1)); if (fa === fs) co = -co;
      const cxp = co * rx * y1 / ry, cyp = -co * ry * x1 / rx;
      const cx = cp * cxp - sp * cyp + (x + X) / 2, cy = sp * cxp + cp * cyp + (y + Y) / 2;
      const ang = (ux, uy, vx, vy) => { const a = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy); return a; };
      let t1 = ang(1, 0, (x1 - cxp) / rx, (y1 - cyp) / ry), dt = ang((x1 - cxp) / rx, (y1 - cyp) / ry, (-x1 - cxp) / rx, (-y1 - cyp) / ry);
      if (!fs && dt > 0) dt -= 2 * Math.PI; if (fs && dt < 0) dt += 2 * Math.PI;
      const n = Math.ceil(Math.abs(dt) / (Math.PI / 2)), d = dt / n, k = 4 / 3 * Math.tan(d / 4);
      for (let s = 0; s < n; s++) {
        const a1 = t1 + s * d, a2 = a1 + d;
        const P = a => [cx + rx * Math.cos(a) * cp - ry * Math.sin(a) * sp, cy + rx * Math.cos(a) * sp + ry * Math.sin(a) * cp];
        const D = a => [-rx * Math.sin(a) * cp - ry * Math.cos(a) * sp, -rx * Math.sin(a) * sp + ry * Math.cos(a) * cp];
        const p1 = P(a1), p2 = P(a2), d1 = D(a1), d2 = D(a2);
        cubic(p1[0] + k * d1[0], p1[1] + k * d1[1], p2[0] - k * d2[0], p2[1] - k * d2[1], p2[0], p2[1]);
      }
    }
    while (i < toks.length) {
      if (/[a-zA-Z]/.test(toks[i])) cmd = toks[i++];
      const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase();
      const ox = rel ? x : 0, oy = rel ? y : 0;
      if (C === 'M') { x = num() + ox; y = num() + oy; start(x, y); sx = x; sy = y; cmd = rel ? 'l' : 'L'; prev = 'M'; continue; }
      if (C === 'Z') { cur.closed = true; const f = cur.pts[0], l = cur.pts[cur.pts.length - 1]; if (Math.abs(f.v[0] - l.v[0]) < .01 && Math.abs(f.v[1] - l.v[1]) < .01 && cur.pts.length > 1) { f.i = l.i; cur.pts.pop(); } x = sx; y = sy; prev = 'Z'; continue; }
      if (C === 'L') { const X = num() + ox, Y = num() + oy; line(X, Y); x = X; y = Y; }
      else if (C === 'H') { const X = num() + ox; line(X, y); x = X; }
      else if (C === 'V') { const Y = num() + oy; line(x, Y); y = Y; }
      else if (C === 'C') { const a = num() + ox, b = num() + oy, c = num() + ox, e = num() + oy, X = num() + ox, Y = num() + oy; cubic(a, b, c, e, X, Y); px = c; py = e; x = X; y = Y; }
      else if (C === 'S') { const r1x = (prev === 'C' || prev === 'S') ? 2 * x - px : x, r1y = (prev === 'C' || prev === 'S') ? 2 * y - py : y; const c = num() + ox, e = num() + oy, X = num() + ox, Y = num() + oy; cubic(r1x, r1y, c, e, X, Y); px = c; py = e; x = X; y = Y; }
      else if (C === 'Q') { const a = num() + ox, b = num() + oy, X = num() + ox, Y = num() + oy; cubic(x + 2 / 3 * (a - x), y + 2 / 3 * (b - y), X + 2 / 3 * (a - X), Y + 2 / 3 * (b - Y), X, Y); x = X; y = Y; }
      else if (C === 'A') { const rx = num(), ry = num(), ph = num(), fa = flag(), fs = flag(), X = num() + ox, Y = num() + oy; arc(rx, ry, ph, fa, fs, X, Y); x = X; y = Y; }
      else { i++; }
      prev = C;
    }
    return subs;
  }
  const mul = (m, p) => [m.a * p[0] + m.c * p[1] + m.e, m.b * p[0] + m.d * p[1] + m.f];
  function cls(e, root) { const a = []; for (let n = e; n && n !== root.parentElement; n = n.parentElement) { if (n.classList && n.classList.length) a.push([...n.classList].join('.')); } return a.join(' < '); }
  function effOpacity(e, root) { let o = 1; for (let n = e; n && n !== root; n = n.parentElement) o *= parseFloat(getComputedStyle(n).opacity); return o; }

  function dumpSvg(svg, out, root) {
    svg.querySelectorAll('path,circle,line,rect,ellipse').forEach(el => {
      const cs = getComputedStyle(el); if (cs.display === 'none') return;
      const m = el.getScreenCTM(); const sc = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
      const base = { cls: cls(el, root), stroke: rgba(cs.stroke), fill: cs.fill.startsWith('url') ? 'grad' : rgba(cs.fill), sw: parseFloat(cs.strokeWidth) * sc, cap: cs.strokeLinecap, join: cs.strokeLinejoin, op: effOpacity(el, root) * (parseFloat(cs.strokeOpacity) || 1), fop: parseFloat(cs.fillOpacity), filter: cs.filter, dashed: !!el.style.strokeDasharray };
      const tag = el.tagName.toLowerCase();
      if (tag === 'circle' || tag === 'ellipse') {
        const cx = +el.getAttribute('cx'), cy = +el.getAttribute('cy'), r = +(el.getAttribute('r') || el.getAttribute('rx'));
        // transformed circle (assumes rotation/uniform scale) -> convert to path so rotate(-90) start point is kept
        const k = 0.5523 * r, P = (x, y) => mul(m, [x, y]);
        const pts = [[cx + r, cy, 0, k, 0, -k], [cx, cy + r, -k, 0, k, 0], [cx - r, cy, 0, -k, 0, k], [cx, cy - r, k, 0, -k, 0]].map(([x, y, ox, oy, ix, iy]) => ({ v: P(x, y), o: P(x + ox, y + oy), i: P(x + ix, y + iy) }));
        out.push({ type: 'path', subs: [{ closed: true, pts }], circle: { c: P(cx, cy), r: r * sc }, ...base });
      } else if (tag === 'line') {
        const a = mul(m, [+el.getAttribute('x1'), +el.getAttribute('y1')]), b = mul(m, [+el.getAttribute('x2'), +el.getAttribute('y2')]);
        out.push({ type: 'path', subs: [{ closed: false, pts: [{ v: a, i: a, o: a }, { v: b, i: b, o: b }] }], ...base });
      } else if (tag === 'path') {
        const subs = parseD(el.getAttribute('d')).map(s => ({ closed: s.closed, pts: s.pts.map(p => ({ v: mul(m, p.v), i: mul(m, p.i), o: mul(m, p.o) })) }));
        out.push({ type: 'path', subs, ...base });
      }
    });
  }
  function dumpText(node, out, root) {
    const raw = node.textContent; if (!raw.trim()) return;
    const pe = node.parentElement, cs = getComputedStyle(pe);
    const r = document.createRange(); const chars = [];
    for (let k = 0; k < raw.length; k++) { r.setStart(node, k); r.setEnd(node, k + 1); const b = r.getBoundingClientRect(); chars.push({ ch: raw[k], l: b.left, t: Math.round(b.top), w: b.width, r: b.right }); }
    // lines
    const lines = []; let cur = null;
    chars.forEach(c => { if (c.w === 0 && /\s/.test(c.ch)) return; if (!cur || Math.abs(c.t - cur.t) > 4) { cur = { t: c.t, s: '', l: c.l, r: c.r }; lines.push(cur); } cur.s += c.ch; cur.r = Math.max(cur.r, c.r); });
    lines.forEach(L => L.s = L.s.replace(/\s+/g, ' ').trim());
    // baseline via marker
    const mk = document.createElement('span'); mk.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
    const first = raw.search(/\S/); const tn2 = node.splitText(first); pe.insertBefore(mk, tn2); const base = mk.getBoundingClientRect().bottom; mk.remove(); pe.normalize();
    let lh = parseFloat(cs.lineHeight); if (isNaN(lh)) lh = lines.length > 1 ? lines[1].t - lines[0].t : parseFloat(cs.fontSize) * 1.2;
    const tt = cs.textTransform;
    out.push({ type: 'text', cls: cls(pe, root), lines: lines.map(L => tt === 'uppercase' ? L.s.toUpperCase() : L.s), x: lines[0].l, xr: Math.max(...lines.map(L => L.r)), base, lead: lh,
      family: cs.fontFamily, weight: +cs.fontWeight, style: cs.fontStyle, size: parseFloat(cs.fontSize), color: rgba(cs.color), ls: parseFloat(cs.letterSpacing) || 0, shadow: cs.textShadow, op: effOpacity(pe, root), decoration: cs.textDecorationLine });
  }
  function walk(e, out, root) {
    if (e !== root && e.dataset && e.dataset.item !== undefined) return;
    const cs = getComputedStyle(e); if (cs.display === 'none') return;
    if (e.classList && (e.classList.contains('gbg') || e.classList.contains('dust') || e.classList.contains('shade') || e.classList.contains('si') || e.id === 'ft')) return;
    if (e.tagName && e.tagName.toLowerCase() === 'svg') { dumpSvg(e, out, root); return; }
    const b = e.getBoundingClientRect();
    const bg = rgba(cs.backgroundColor), bi = cs.backgroundImage, bw = parseFloat(cs.borderTopWidth) || 0, bc = rgba(cs.borderTopColor);
    const hasBg = (bg && bg[3] > 0) || (bi && bi !== 'none'), hasB = bw > 0 && bc && bc[3] > 0;
    if (b.width > 0 && b.height > 0 && (hasBg || hasB)) {
      out.push({ type: 'box', cls: cls(e, root), x: b.left, y: b.top, w: b.width, h: b.height, rad: Math.min(parseFloat(cs.borderTopLeftRadius) || 0, Math.min(b.width, b.height) / 2),
        bg, grad: bi !== 'none' ? firstColor(bi) : null, bw, bc: hasB ? bc : null, shadow: cs.boxShadow, op: effOpacity(e, root) });
    }
    for (const c of [...e.childNodes]) { if (c.nodeType === 3) dumpText(c, out, root); else if (c.nodeType === 1) walk(c, out, root); }
  }
  const res = [];
  for (let i = 0; i < ITEMS.length; i++) {
    const it = ITEMS[i];
    const tr = restTimes[i]; if (tr === undefined) continue;
    await window.renderAt(tr);
    // neutralize this item and all ancestors so we measure the resting layout
    const saved = [];
    for (let n = it.el; n && n !== stage; n = n.parentElement) { saved.push([n, n.style.transform, n.style.filter, n.style.opacity, n.style.display]); n.style.transform = 'none'; n.style.filter = 'none'; n.style.opacity = '1'; if (n.style.display === 'none') n.style.display = ''; }
    document.getElementById('ftc').style.display = 'none';
    const out = []; walk(it.el, out, it.el);
    const b = it.el.getBoundingClientRect(), cs = getComputedStyle(it.el), to = cs.transformOrigin.split(' ').map(parseFloat);
    let parentItem = null; for (let n = it.el.parentElement; n && n !== stage; n = n.parentElement) if (n.dataset.item !== undefined) { parentItem = +n.dataset.item; break; }
    res.push({ i, rest: tr, parent: parentItem, layerId: (it.el.closest('#stage > div') || {}).id, box: [b.left, b.top, b.width, b.height], origin: [b.left + to[0], b.top + to[1]], tr: it.tr, win: it.win || null, hasFn: !!it.fn, prims: out });
    saved.forEach(([n, a, f, o, d]) => { n.style.transform = a; n.style.filter = f; n.style.opacity = o; n.style.display = d; });
  }
  return res;
};
