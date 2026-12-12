// ---------- engine: every move is one segment [t0, t1, from, to, ease] (= 2 keyframes) ----------
const E = {
  lin: t => t,
  o: t => 1 - Math.pow(1 - t, 3),
  i: t => t * t * t,
  io: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  ox: t => t >= 1 ? 1 : 1 - Math.pow(2, -10 * t),
  ob: t => { const c1 = 1.6, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
};
function A(segs, t) {
  if (!segs || !segs.length) return undefined;
  if (t < segs[0][0]) return segs[0][2];
  let v;
  for (const s of segs) {
    if (t >= s[0]) {
      if (t >= s[1]) v = s[3];
      else { const p = (t - s[0]) / (s[1] - s[0]); v = s[2] + (s[3] - s[2]) * E[s[4] || 'o'](p); }
    }
  }
  return v;
}
const ITEMS = [];
const $ = id => document.getElementById(id);
function mk(parent, html) {
  const d = document.createElement('div'); d.innerHTML = html.trim();
  const el = d.firstElementChild; (typeof parent === 'string' ? $(parent) : parent).appendChild(el); return el;
}
// tracks: x,y,s,r,o,b ; win: [ta,tb] visibility ; fn: custom(t, el)
function T(el, tr, win, fn) { ITEMS.push({ el, tr, win, fn, d0: el.style.display }); return el; }
function apply(t) {
  for (const it of ITEMS) {
    const { el, tr, win, fn, d0 } = it;
    if (win && (t < win[0] || t >= win[1])) { el.style.display = 'none'; continue; }
    el.style.display = d0;
    const x = A(tr.x, t) || 0, y = A(tr.y, t) || 0, s = A(tr.s, t), r = A(tr.r, t) || 0;
    el.style.transform = `translate(${x}px,${y}px) rotate(${r}deg) scale(${s === undefined ? 1 : s})`;
    if (tr.o) el.style.opacity = A(tr.o, t);
    if (tr.b) { const b = A(tr.b, t); el.style.filter = b > 0.05 ? `blur(${b}px)` : 'none'; }
    if (fn) fn(t, el);
  }
}
const lerp = (a, b, p) => a + (b - a) * Math.max(0, Math.min(1, p));
const prog = (t, a, b, e = 'lin') => E[e](Math.max(0, Math.min(1, (t - a) / (b - a))));

// ---------- icons ----------
const SV = {
  inbox: '<svg viewBox="0 0 24 24"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13L22 12v7H2v-7z"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>',
  form: '<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>',
  meta: '<svg viewBox="0 0 24 24"><path d="M3 15c0-4 2-8 4.5-8C10 7 12 12 12 12s2 5 4.5 5S21 15 21 13s-1-6-4-6c-2.5 0-4.5 5-4.5 5s-2 5-4.5 5S3 17 3 15z"/></svg>',
  google: '<svg viewBox="0 0 24 24"><path d="M20 12.2h-8v3.6h4.6A5.5 5.5 0 1 1 15.4 7.6l2.6-2.6A9 9 0 1 0 21 12.2z"/></svg>',
  scale: '<svg viewBox="0 0 24 24"><path d="M12 3v18M7 21h10M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg>',
  chart: '<svg viewBox="0 0 24 24"><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg>',
  cal: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  bolt: '<svg viewBox="0 0 24 24"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>',
};
const ico = (k, st = '') => `<div class="ico" style="${st}">${SV[k]}</div>`;
const svgSty = (k, st) => SV[k].replace('<svg', `<svg style="${st}"`);
// dashed-path helper: returns fn that sets draw fraction
function drawPath(p) { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; return f => p.style.strokeDashoffset = L * (1 - f); }

// =============== FOOTAGE (FOOTAGE_PRE) ===============
const FREEZE = 610; // last clean frame before the 2nd black section (20.33s)
const ftc = $('ftc'), ft = $('ft');
const shade = mk('ftc', '<div class="shade"></div>');
T(shade, { o: [[0, .01, 0, 0], [1.0, 1.25, 0, 1], [2.85, 3.05, 1, 0, 'i']] });
const FT = {
  s: [[0, 1.0, 1.12, 1, 'o'], [1.0, 3.13, 1, 1.06, 'io'], [7.90, 8.40, 1.10, 1, 'o'], [10.1, 14.4, 1, 1.06, 'io'], [20.05, 20.40, 1.06, 0.8222, 'io'],
      [27.33, 27.62, 1.32, 1, 'o'], [27.62, 31.8, 1, 1.07, 'io'], [40.77, 41.2, 1.15, 1, 'o'], [41.2, 43.72, 1, 1.03, 'io'], [43.72, 45.94, 1.03, 1.08, 'io']],
  x: [[0, .01, 0, 0], [27.33, 27.62, -160, 0, 'o']],
  y: [[0, .01, 0, 0], [20.40, 20.80, 0, -308, 'io'], [27.33, 27.331, 0, 0]],
  b: [[0, .01, 0, 0], [27.33, 27.55, 12, 0, 'o']],
  dark: [[0, .01, 1, 1], [17.30, 17.45, 1, .5, 'o'], [18.35, 18.55, .5, 1, 'io'], [42.95, 43.10, 1, .5, 'o'], [43.65, 43.80, .5, 1, 'io']],
};
function footageAt(t) {
  const hidden = (t >= 3.13 && t < 7.90) || (t >= 20.80 && t < 27.33) || (t >= 31.80 && t < 40.77);
  ftc.style.display = hidden ? 'none' : '';
  const s = A(FT.s, t), x = A(FT.x, t), y = A(FT.y, t);
  ftc.style.transform = `translate(${x}px,${y}px) scale(${s})`;
  const b = A(FT.b, t);
  ft.style.filter = `brightness(${A(FT.dark, t)})` + (b > .05 ? ` blur(${b}px)` : '');
  if (t >= 20.05 && t < 27.33) {
    const ins = A([[20.05, 20.40, 0, 733.7, 'io']], t), rad = A([[20.05, 20.40, 0, 39, 'io']], t);
    ftc.style.clipPath = `inset(${ins}px 0px ${ins}px 0px round ${rad}px)`;
  } else ftc.style.clipPath = 'none';
  let f = Math.round(t * 30); if (t >= 20.37 && t < 27.33) f = FREEZE; f = Math.min(1377, f);
  return f;
}

// =============== CAPTIONS ===============
const CAPS = [
  [0.00, 1.00, '<em style="font-size:110px">Attorneys,</em>', 1250],
  [3.20, 3.68, 'Leads fall', 1330], [3.68, 4.92, 'through the <em>cracks,</em>', 1330],
  [4.94, 5.88, 'follow-up is <em>slow,</em>', 1330], [5.90, 6.54, 'and your firm', 1330], [6.56, 7.88, '<em>blends in</em> online.', 1330],
  [7.96, 8.58, 'Your competitors', 1270], [8.60, 9.90, 'aren’t <em>better</em> attorneys.', 1270],
  [9.92, 11.48, 'They just respond <em>faster,</em>', 900], [11.52, 12.32, 'look <em>sharper,</em>', 900],
  [12.36, 13.14, 'and stay <em>in front</em>', 900], [13.16, 14.56, 'of clients before you do.', 900],
  [14.64, 15.44, 'The good news is,', 900], [15.46, 16.56, 'we can <em>fix that</em>', 900], [16.58, 17.32, 'in person.', 900],
  [18.52, 19.12, 'I’ll <em>rebuild</em>', 1270], [19.14, 20.66, 'the front end of <em>your firm</em> with', 1270],
  [20.68, 21.96, '<em>cinematic</em> video,', 1330], [22.00, 23.48, 'high-performing <em>ads,</em>', 1330],
  [23.52, 24.46, 'premium <em>branding,</em>', 1330], [24.48, 25.60, 'and a digital presence', 1400], [25.62, 27.30, 'that actually <em>converts.</em>', 1400],
  [27.36, 27.90, 'I’ll <em>launch</em>', 1270], [27.92, 29.02, '<em>targeted</em> campaigns', 1270], [29.04, 30.42, 'across <em>Meta,</em>', 1270],
  [30.44, 31.06, '<em>Google,</em>', 1270], [31.08, 31.80, 'and <em>SEO,</em>', 1270],
  [32.12, 32.68, 'and install', 1330], [32.70, 34.18, '<em>automated</em> intake systems', 1330], [34.20, 35.82, 'that respond <em>instantly,</em>', 1330],
  [35.86, 36.72, 'book <em>consultations</em>', 1330], [36.74, 37.66, 'automatically,', 1330], [37.70, 38.82, 'and track <em>every lead</em>', 1330],
  [38.84, 40.72, 'from contact to <em>close.</em>', 1330],
  [40.80, 41.40, 'Then,', 1270], [41.44, 42.34, 'I manage and <em>scale</em>', 1270], [42.36, 42.84, 'everything', 1270],
  [43.72, 44.92, 'until you’ve <em>generated</em>', 1270], [44.94, 46.5, 'at least <em>one</em>', 1270],
];
for (const [a, b, h, top] of CAPS) {
  const el = mk('caps', `<div class="cap" style="top:${top}px">${h}</div>`);
  T(el, { o: [[a, a + .17, 0, 1, 'o'], [b - .07, b, 1, 0, 'i']], s: [[a, a + .2, .85, 1, 'ox']], b: [[a, a + .17, 20, 0, 'o']] }, [a - .01, b]);
}

// =============== S02 BIG TITLE: LOSING CASES ===============
{
  const w1 = mk('titles', '<div class="big" style="top:1180px"><div class="l1">Losing</div></div>');
  const w2 = mk('titles', '<div class="big" style="top:1322px"><div class="l1">Cases</div></div>');
  const w3 = mk('titles', '<div class="big" style="top:1470px"><div class="l2"><em>you should be closing</em></div></div>');
  const out = [2.62, 2.90];
  T(w1, { y: [[1.10, 1.38, 90, 0, 'ox'], [out[0], out[1], 0, 420, 'i']], o: [[1.10, 1.30, 0, 1], [out[0], out[1], 1, 0, 'i']] }, [1.05, 3.13]);
  T(w2, { y: [[1.38, 1.66, 90, 0, 'ox'], [out[0] + .03, out[1], 0, 420, 'i']], o: [[1.38, 1.58, 0, 1], [out[0] + .03, out[1], 1, 0, 'i']] }, [1.33, 3.13]);
  T(w3, { b: [[1.88, 2.15, 20, 0, 'o']], o: [[1.88, 2.10, 0, 1], [out[0] + .06, out[1], 1, 0, 'i']], y: [[1.88, 2.15, 30, 0, 'o'], [out[0] + .06, out[1], 0, 420, 'i']] }, [1.85, 3.13]);
}

// =============== GAP 1 ===============
const leadHTML = (icon, t, s, top, extra = '') => `<div class="card" style="top:${top}px;left:110px;width:860px;padding:34px 40px;${extra}">
<div class="row">${ico(icon)}<div style="flex:1"><div class="ttl" style="font-size:40px">${t}</div><div class="lbl" style="font-size:28px;margin-top:4px">${s}</div></div><span class="pill red" style="font-size:24px;padding:8px 18px">Unanswered</span></div></div>`;
T($('g1'), {}, [3.13, 7.90]);
T($('g1bgimg'), { s: [[3.13, 7.90, 1, 1.05, 'lin']] });
// Transition 1: card launched from palm (overlay layer, crosses the cut)
{
  const tr = mk('ovl', leadHTML('inbox', 'New inquiry', 'Personal injury · 2:14 PM', 260));
  T(tr, { x: [[2.93, 3.40, -390, 0, 'io']], y: [[2.93, 3.40, 1224, 0, 'io']], s: [[2.93, 3.40, .45, 1, 'io']], o: [[2.93, 3.01, 0, 1]], r: [[2.93, 3.40, -8, 0, 'io']] }, [2.93, 3.40]);
}
const g1c = mk('g1in', '<div class="L" style="-webkit-mask-image:linear-gradient(180deg,#000 0,#000 868px,transparent 900px);mask-image:linear-gradient(180deg,#000 0,#000 868px,transparent 900px)"></div>');
{
  const l1 = mk(g1c, leadHTML('inbox', 'New inquiry', 'Personal injury · 2:14 PM', 260));
  const l2 = mk(g1c, leadHTML('phone', 'Missed call', 'Unknown number · 4:52 PM', 450));
  const l3 = mk(g1c, leadHTML('form', 'Web form', 'Family law · 9:03 PM', 640));
  const fall = (t0, rot) => ({ y: [t0, t0 + .72, 0, 980, 'i'], r: [t0, t0 + .72, 0, rot, 'i'] });
  let f = fall(4.24, 6); T(l1, { y: [f.y], r: [f.r] }, [3.40, 5.0]);
  f = fall(4.12, -8); T(l2, { y: [[3.22, 3.52, 260, 0, 'ox'], f.y], r: [[0, .01, 0, 0], f.r], o: [[3.22, 3.45, 0, 1]] }, [3.2, 5.0]);
  f = fall(4.00, 9); T(l3, { y: [[3.36, 3.66, 260, 0, 'ox'], f.y], r: [[0, .01, 0, 0], f.r], o: [[3.36, 3.58, 0, 1]] }, [3.3, 5.0]);
  const crack = mk('g1in', '<svg class="ab" style="left:0;top:820px;overflow:visible" width="1080" height="120" viewBox="0 0 1080 120"><path d="M-10 60 L160 48 L230 80 L340 40 L420 72 L540 30 L610 70 L720 44 L800 86 L900 50 L1090 66" stroke="#F2A54A" stroke-width="5" fill="none" stroke-linejoin="round" style="filter:drop-shadow(0 0 12px #F2A54A)"/></svg>');
  const d = drawPath(crack.querySelector('path'));
  T(crack, { o: [[3.5, 3.55, 0, 1], [4.85, 5.05, 1, 0, 'i']] }, [3.5, 5.1], t => d(prog(t, 3.52, 3.98, 'io')));
}
// follow-up card
{
  const c = mk('g1in', `<div class="card" style="top:430px;left:110px;width:860px;padding:48px">
<div class="row" style="justify-content:space-between"><div class="row" style="gap:20px">${ico('clock')}<div class="ttl" style="font-size:40px">Follow-up</div></div><span class="pill red">Pending</span></div>
<div class="lbl" style="margin-top:44px">Lead waiting for a reply</div>
<div class="tm" style="font-size:150px;font-weight:800;letter-spacing:-6px;margin-top:6px;font-variant-numeric:tabular-nums">47:12:09</div>
<div class="bar" style="margin-top:30px;height:22px"><i style="width:4%;background:var(--red)"></i></div>
<div class="row" style="justify-content:space-between;margin-top:16px;font-size:26px;color:var(--muted)"><span>Contacted</span><span>0 of 1</span></div></div>`);
  const tm = c.querySelector('.tm'), bar = c.querySelector('.bar i');
  T(c, { y: [[4.90, 5.20, 220, 0, 'ox'], [5.80, 6.02, 0, -260, 'i']], o: [[4.90, 5.12, 0, 1], [5.82, 6.02, 1, 0, 'i']] }, [4.88, 6.05], t => {
    const s = Math.floor(lerp(169890, 169929, (t - 4.95) / .9)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60;
    tm.textContent = `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
    bar.style.width = lerp(4, 9, prog(t, 5.0, 5.8, 'io')) + '%';
  });
}
// search + results
{
  const sb = mk('g1in', `<div class="card" style="top:150px;left:90px;width:900px;padding:26px 34px;border-radius:999px"><div class="row" style="gap:20px">${ico('search', 'width:64px;height:64px;border-radius:999px')}<span style="font-size:36px;font-weight:500"><span class="q"></span><span class="cur" style="color:var(--amber)">|</span></span></div></div>`);
  const q = sb.querySelector('.q'), cur = sb.querySelector('.cur'), Q = 'lawyer near me';
  T(sb, { y: [[5.90, 6.15, -250, 0, 'ox'], [7.66, 7.90, 0, -420, 'i']], o: [[5.90, 6.08, 0, 1]] }, [5.88, 7.90], t => {
    q.textContent = Q.slice(0, Math.floor(lerp(0, Q.length, (t - 5.98) / .52)));
    cur.style.opacity = (Math.floor(t * 3) % 2) ? 1 : 0;
  });
  for (let i = 0; i < 5; i++) {
    const mine = i === 2;
    const r = mk('g1in', `<div class="card" style="top:${330 + i * 150}px;left:90px;width:900px;padding:28px 32px">
<div class="row" style="gap:22px"><div class="ico ic" style="width:70px;height:70px">${SV.scale}</div><div style="flex:1"><div class="skel" style="width:${[62, 54, 48, 58, 51][i]}%;height:26px"></div><div class="skel" style="width:${[88, 80, 84, 76, 82][i]}%;margin-top:14px;height:16px"></div></div></div></div>`);
    const ic = r.querySelector('.ic');
    const a = 6.10 + i * .07;
    T(r, { y: [[a, a + .32, 70, 0, 'ox']], o: [[a, a + .22, 0, 1]], x: [[0, .01, 0, 0], [7.62 + i * .02, 7.90, 0, i % 2 ? 1300 : -1300, 'i']] }, [a, 7.90], (t, el) => {
      const p = mine ? prog(t, 6.95, 7.45, 'io') : 1; // your row: amber -> same as others
      el.style.borderColor = `rgba(${Math.round(lerp(242, 255, p))},${Math.round(lerp(165, 214, p))},${Math.round(lerp(74, 180, p))},${lerp(.75, .13, p)})`;
      el.style.boxShadow = `0 40px 100px rgba(0,0,0,.55),0 0 ${lerp(60, 0, p)}px rgba(242,165,74,${lerp(.35, 0, p)})`;
      ic.style.opacity = lerp(1, .45, p); ic.style.filter = `grayscale(${p})`;
    });
  }
}

// =============== S03–S05: YOU vs COMPETITOR (overlay) ===============
{
  const rows = [['Legal skill', 91, 91, 96], ['Response speed', 22, 94, 98], ['Brand look', 35, 90, 97], ['Visibility', 28, 92, 96]];
  let inner = '';
  rows.forEach(([n], i) => {
    inner += `<div class="rw" style="overflow:hidden;${i ? 'height:0;' : ''}"><div style="padding-top:26px"><div style="font-size:30px;font-weight:600">${n}</div>
<div class="row" style="gap:16px;margin-top:12px"><span style="width:150px;font-size:24px;color:var(--amber2)">You</span><div class="bar" style="flex:1"><i class="by" style="width:0"></i></div></div>
<div class="row" style="gap:16px;margin-top:10px"><span style="width:150px;font-size:24px;color:var(--muted)">Competitor</span><div class="bar" style="flex:1"><i class="m bt" style="width:0"></i></div></div></div></div>`;
  });
  const c = mk('ovl', `<div class="card" style="bottom:80px;left:90px;width:900px;padding:36px 44px;transform-origin:50% 100%">
<div class="row" style="justify-content:space-between"><div class="ttl" style="font-size:38px">You <span class="serif" style="font-size:44px">vs.</span> Competitor</div><span class="pill lead" style="opacity:0">You lead</span></div>${inner}</div>`);
  const rw = [...c.querySelectorAll('.rw')], by = [...c.querySelectorAll('.by')], bt = [...c.querySelectorAll('.bt')], lead = c.querySelector('.lead');
  const RH = 156, rowIn = [null, 10.62, 11.58, 12.70];
  T(c, { y: [[8.00, 8.35, 300, 0, 'ox']], s: [[0, .01, 1, 1], [16.95, 17.25, 1, .9, 'i']], o: [[8.00, 8.25, 0, 1], [16.95, 17.25, 1, 0, 'i']] }, [7.98, 17.3], t => {
    rows.forEach(([, you, them, fix], i) => {
      const a = i ? rowIn[i] : 8.25;
      if (i) { rw[i].style.height = lerp(0, RH, prog(t, a, a + .25, 'o')) + 'px'; rw[i].style.opacity = prog(t, a, a + .25); }
      const g = prog(t, a + .18, a + .68, 'o');
      by[i].style.width = lerp(0, you, g) + (prog(t, 15.85, 16.30, 'o') * (fix - you)) + '%';
      bt[i].style.width = lerp(0, them, g) + '%';
    });
    const lp = prog(t, 16.10, 16.35, 'ob'); lead.style.opacity = prog(t, 16.10, 16.25); lead.style.transform = `scale(${lp})`;
  });
}

// =============== S06: 30 DAYS ===============
{
  const ring = mk('titles', `<svg class="ab" style="left:190px;top:610px;overflow:visible" width="700" height="700" viewBox="0 0 700 700"><circle cx="350" cy="350" r="320" stroke="rgba(255,230,200,.12)" stroke-width="14" fill="none"/><circle class="rr" cx="350" cy="350" r="320" stroke="#F2A54A" stroke-width="14" fill="none" stroke-linecap="round" transform="rotate(-90 350 350)" style="filter:drop-shadow(0 0 16px rgba(242,165,74,.8))"/></svg>`);
  const d = drawPath(ring.querySelector('.rr'));
  const inj = mk('titles', '<div class="big" style="top:520px"><div class="l2"><em>In just</em></div></div>');
  const num = mk('titles', '<div class="big" style="top:760px;text-shadow:0 0 40px rgba(242,165,74,.55),0 0 90px rgba(242,165,74,.25)"><div class="l1 n" style="font-size:330px;letter-spacing:-14px;font-variant-numeric:tabular-nums">30</div></div>');
  const days = mk('titles', '<div class="big" style="top:1060px;text-shadow:0 0 40px rgba(242,165,74,.5)"><div class="l1" style="font-size:110px;letter-spacing:4px">Days</div></div>');
  const out = [18.30, 18.50], W = [17.30, 18.50];
  const outT = (a) => ({ s: [[a, a + .25, .9, 1, 'ox'], [out[0], out[1], 1, 1.12, 'i']], o: [[a, a + .18, 0, 1], [out[0], out[1], 1, 0, 'i']], b: [[a, a + .2, 14, 0], [out[0], out[1], 0, 10, 'i']] });
  T(ring, { ...outT(17.62) }, W, t => d(prog(t, 17.70, 18.30, 'io')));
  T(inj, outT(17.38), W);
  const nEl = num.querySelector('.n');
  T(num, outT(17.70), W, t => nEl.textContent = Math.round(lerp(0, 30, prog(t, 17.72, 18.06, 'o'))));
  T(days, outT(18.00), W);
}

// =============== GAP 2 ===============
T($('g2bg'), {}, [20.05, 27.33]);
const g2 = $('g2'); T(g2, { x: [[0, .01, 0, 0], [27.08, 27.33, 0, 1400, 'i']], b: [[0, .01, 0, 0], [27.08, 27.33, 0, 14, 'i']] }, [20.40, 27.33]);
{
  // video card (receives the shrinking footage at 20.80)
  const v = mk(g2, `<div class="card" style="top:440px;left:70px;width:940px;padding:26px;transform-origin:50% 0">
<div class="slot" style="height:372px;border-radius:26px;overflow:hidden;position:relative"><div class="si" style="position:absolute;inset:0;background:url(ft/${String(FREEZE).padStart(5, '0')}.jpg) center/888px auto no-repeat"></div>
<div class="pb" style="position:absolute;left:50%;top:50%;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:999px;background:rgba(14,8,7,.55);border:2px solid rgba(255,230,200,.3);display:flex;align-items:center;justify-content:center">${svgSty('play', 'width:52px;height:52px;fill:#F6EADB;stroke:none;margin-left:8px')}</div></div>
<div class="meta2"><div class="row" style="justify-content:space-between;margin-top:30px;padding:0 14px"><div class="ttl" style="font-size:40px">Cinematic video</div><span class="pill">Brand film</span></div>
<div class="bar" style="margin:26px 14px 10px;height:12px"><i class="pg" style="width:0"></i></div></div></div>`);
  const si = v.querySelector('.si'), pb = v.querySelector('.pb'), m2 = v.querySelector('.meta2'), pg = v.querySelector('.pg');
  T(v, { y: [[0, .01, 0, 0], [22.00, 22.35, 0, -130, 'o'], [23.52, 23.87, -130, -230, 'o'], [24.48, 24.75, -230, -600, 'i']], s: [[0, .01, 1, 1], [22.00, 22.35, 1, .9, 'o'], [23.52, 23.87, .9, .82, 'o']], o: [[0, .01, 1, 1], [22.00, 22.35, 1, .5], [23.52, 23.87, .5, .25], [24.48, 24.70, .25, 0, 'i']] }, [20.40, 24.8], (t, el) => {
    const bo = prog(t, 20.40, 20.75, 'o');
    el.style.background = `linear-gradient(180deg,rgba(62,34,25,${.86 * bo}),rgba(26,15,12,${.92 * bo}))`;
    el.style.borderColor = `rgba(255,214,180,${.13 * bo})`; el.style.boxShadow = bo > .01 ? `0 40px 100px rgba(0,0,0,${.55 * bo})` : 'none';
    si.style.opacity = t >= 20.80 ? 1 : 0;
    m2.style.opacity = prog(t, 20.62, 20.90); m2.style.transform = `translateY(${lerp(30, 0, prog(t, 20.62, 20.95, 'o'))}px)`;
    pg.style.width = lerp(0, 46, prog(t, 20.85, 21.95, 'io')) + '%';
    const ps = prog(t, 20.80, 21.02, 'ob'); pb.style.transform = `scale(${ps})`; pb.style.opacity = prog(t, 20.80, 20.92);
  });
  // ads card
  const a = mk(g2, `<div class="card" style="top:430px;left:70px;width:940px;padding:44px;transform-origin:50% 0">
<div class="row" style="justify-content:space-between"><div class="row" style="gap:20px">${ico('chart')}<div class="ttl" style="font-size:40px">Ad campaign</div></div><span class="pill">● Live</span></div>
<svg width="852" height="300" viewBox="0 0 852 300" style="margin-top:30px;overflow:visible"><defs><linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2A54A" stop-opacity=".45"/><stop offset="1" stop-color="#F2A54A" stop-opacity="0"/></linearGradient></defs>
<path class="fl" d="M0 260 C120 250 180 230 260 210 S420 190 500 140 S700 60 852 30 L852 300 L0 300Z" fill="url(#ga)"/><path class="ln" d="M0 260 C120 250 180 230 260 210 S420 190 500 140 S700 60 852 30" stroke="#F2A54A" stroke-width="6" fill="none" stroke-linecap="round"/><circle class="dt" cx="852" cy="30" r="12" fill="#FFC98A" style="filter:drop-shadow(0 0 10px #F2A54A)"/></svg>
<div class="row" style="justify-content:space-between;margin-top:20px;font-size:26px;color:var(--muted)"><span>Reach</span><span>Clicks</span><span>Inquiries</span></div></div>`);
  const dl = drawPath(a.querySelector('.ln')), fl = a.querySelector('.fl'), dt = a.querySelector('.dt');
  T(a, { y: [[22.00, 22.38, 520, 0, 'ox'], [23.52, 23.87, 0, -130, 'o'], [24.48, 24.75, -130, -600, 'i']], s: [[0, .01, 1, 1], [23.52, 23.87, 1, .9, 'o']], o: [[22.00, 22.25, 0, 1], [23.52, 23.87, 1, .5], [24.48, 24.70, .5, 0, 'i']] }, [21.98, 24.8], t => {
    dl(prog(t, 22.20, 22.95, 'io')); fl.style.opacity = prog(t, 22.55, 22.95); dt.style.opacity = prog(t, 22.88, 22.98);
  });
  // brand card
  const b = mk(g2, `<div class="card" style="top:430px;left:70px;width:940px;padding:44px;transform-origin:50% 0">
<div class="row" style="justify-content:space-between"><div class="ttl" style="font-size:40px">Brand kit</div><span class="pill">Premium</span></div>
<div class="row" style="margin-top:36px;gap:30px"><div style="width:250px;height:250px;border-radius:36px;background:linear-gradient(160deg,#3B1512,#1A0E0B);border:2px solid rgba(242,165,74,.4);display:flex;align-items:center;justify-content:center">${svgSty('scale', 'width:130px;height:130px;stroke:#F2A54A;fill:none;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round')}</div>
<div style="flex:1"><div style="font-family:'Instrument Serif';font-size:130px;line-height:1">Aa <span style="font-family:Inter;font-weight:800;font-size:96px;letter-spacing:-4px">Aa</span></div>
<div class="row" style="gap:16px;margin-top:22px">${['#F2A54A', '#7A3222', '#3B1512', '#F6EADB'].map(c => `<i class="sw" style="display:block;width:86px;height:86px;border-radius:22px;background:${c};border:2px solid #ffffff1a"></i>`).join('')}</div></div></div></div>`);
  const sws = [...b.querySelectorAll('.sw')], icPaths = [...b.querySelectorAll('svg path')].map(drawPath);
  T(b, { y: [[23.52, 23.90, 520, 0, 'ox'], [24.48, 24.75, 0, -600, 'i']], o: [[23.52, 23.77, 0, 1], [24.48, 24.70, 1, 0, 'i']] }, [23.50, 24.8], t => {
    sws.forEach((s, i) => { const a0 = 23.80 + i * .07; s.style.transform = `scale(${prog(t, a0, a0 + .22, 'ob')})`; });
    icPaths.forEach(f => f(prog(t, 23.62, 24.15, 'io')));
  });
  // site card + click
  const site = mk(g2, `<div class="card" style="top:250px;left:180px;width:720px;height:1020px;padding:0;overflow:hidden;border-radius:56px">
<div style="height:440px;background:radial-gradient(ellipse at 50% 0%,rgba(242,165,74,.4),transparent 70%),#1d100c;padding:60px 50px">
<div class="skel" style="width:40%;height:18px"></div><div class="skel" style="width:85%;height:40px;margin-top:60px;background:rgba(255,230,200,.22)"></div><div class="skel" style="width:65%;height:40px;margin-top:18px;background:rgba(255,230,200,.22)"></div><div class="skel" style="width:75%;height:18px;margin-top:34px"></div></div>
<div style="padding:50px"><div class="btn" style="border-radius:999px;background:var(--amber);color:#1a0e0b;font-size:40px;font-weight:700;text-align:center;padding:34px 0">Book a consultation</div>
<div class="skel" style="width:90%;margin-top:60px"></div><div class="skel" style="width:70%;margin-top:22px"></div><div class="skel" style="width:80%;margin-top:22px"></div></div></div>`);
  const btn = site.querySelector('.btn');
  T(site, { y: [[24.50, 24.92, 700, 0, 'ox']], o: [[24.50, 24.75, 0, 1]] }, [24.48, 27.4], t => {
    const sc = A([[26.34, 26.42, 1, .94, 'o'], [26.42, 26.56, .94, 1, 'o']], t); btn.style.transform = `scale(${sc})`;
    const g = prog(t, 26.36, 26.60, 'o'); btn.style.boxShadow = `0 0 ${lerp(10, 70, g)}px rgba(242,165,74,${lerp(.25, .7, g)}),0 0 ${lerp(20, 150, g)}px rgba(242,165,74,${lerp(.1, .3, g)})`;
  });
  const cursor = mk(g2, '<div class="ab" style="left:900px;top:1350px;width:0;height:0"><svg width="64" height="80" viewBox="0 0 64 80" style="position:absolute;left:-6px;top:-4px;filter:drop-shadow(0 6px 10px rgba(0,0,0,.5))"><path d="M4 4 L4 64 L20 50 L32 76 L44 70 L32 46 L54 46 Z" fill="#F6EADB" stroke="#1a0e0b" stroke-width="3" stroke-linejoin="round"/></svg></div>');
  T(cursor, { x: [[25.40, 26.30, 0, -340, 'io']], y: [[25.40, 26.30, 0, -550, 'io']], o: [[25.35, 25.55, 0, 1]], s: [[0, .01, 1, 1], [26.32, 26.40, 1, .85], [26.40, 26.50, .85, 1]] }, [25.35, 27.4]);
  const toast = mk(g2, `<div class="card" style="top:1060px;left:140px;width:800px;padding:28px 34px"><div class="row" style="gap:20px">${ico('check', 'width:70px;height:70px')}<div><div class="ttl" style="font-size:36px">Consultation booked</div><div class="lbl" style="font-size:24px">just now</div></div></div></div>`);
  T(toast, { y: [[26.55, 26.88, 80, 0, 'ox']], o: [[26.55, 26.78, 0, 1]] }, [26.53, 27.4]);
}

// =============== S08: META / GOOGLE / SEO (overlay) ===============
const INITS = [];
INITS.push(() => {
  const row = mk('ovl', '<div class="ab" style="top:1450px;left:0;right:0;display:flex;justify-content:center;gap:22px"></div>');
  const P = [['meta', 'Meta', 29.64], ['google', 'Google', 30.44], ['search', 'SEO', 31.26]].map(([k, n, a]) => {
    const p = mk(row, `<div class="card" style="position:relative;padding:22px 30px;border-radius:999px;display:flex;align-items:center;gap:18px">${ico(k, 'width:66px;height:66px;border-radius:999px')}<span style="font-size:34px;font-weight:600">${n}</span></div>`);
    return { p, a };
  });
  row.style.display = 'flex';
  const C = P.map(({ p }) => { const r = p.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  const HX = 540, HY = 1520;
  P.forEach(({ p, a }, i) => {
    T(p, { s: [[a, a + .26, 0, 1, 'ob'], [31.45, 31.75, 1, .15, 'i']], o: [[a, a + .1, 0, 1]], x: [[0, .01, 0, 0], [31.45, 31.75, 0, HX - C[i][0], 'i']], y: [[0, .01, 0, 0], [31.45, 31.75, 0, HY - C[i][1], 'i']] });
  });
  T(row, {}, [29.6, 31.8]);
  const br = mk('ovl', '<svg class="ab" style="left:0;top:0;overflow:visible" width="300" height="150" viewBox="0 0 300 150"><g stroke="#F2A54A" stroke-width="5" fill="none" stroke-linecap="round" style="filter:drop-shadow(0 0 8px rgba(242,165,74,.6))"><path d="M4 40V4h40M256 4h40v36M296 110v36h-40M44 146H4v-36"/></g></svg>');
  const bx = c => c[0] - 150, by = c => c[1] - 75;
  T(br, { x: [[0, .01, bx(C[0]), bx(C[0])], [30.44, 30.68, bx(C[0]), bx(C[1]), 'io'], [31.26, 31.48, bx(C[1]), bx(C[2]), 'io']], y: [[0, .01, by(C[0]), by(C[0])]], s: [[27.95, 28.25, 1.4, 1, 'ox']], o: [[27.95, 28.12, 0, 1], [31.42, 31.56, 1, 0, 'i']] }, [27.95, 31.6]);
  // merge dot → becomes the intake core in Gap 3
  const dot = mk('ovl', `<div class="ab" style="left:${HX - 40}px;top:${HY - 40}px;width:80px;height:80px;border-radius:999px;background:radial-gradient(circle,#FFE2B8 0,#F2A54A 45%,rgba(242,165,74,0) 72%);box-shadow:0 0 60px rgba(242,165,74,.8)"></div>`);
  T(dot, { s: [[31.55, 31.75, .3, 1, 'o'], [31.95, 32.30, 1, 3, 'i']], o: [[31.55, 31.70, 0, 1], [32.10, 32.35, 1, 0, 'i']], y: [[0, .01, 0, 0], [31.80, 32.25, 0, 610 - HY, 'io']] }, [31.55, 32.4]);
});

// =============== GAP 3 ===============
T($('g3'), {}, [31.80, 40.77]);
{
  let ticks = ''; for (let i = 0; i < 60; i++) ticks += `<line class="tk" x1="350" y1="18" x2="350" y2="${i % 5 ? 48 : 64}" stroke-width="4" transform="rotate(${i * 6} 350 350)"/>`;
  const core = mk('g3in', `<div class="ab" style="left:190px;top:260px;width:700px;height:700px">
<svg class="tr" width="700" height="700" viewBox="0 0 700 700" style="position:absolute;inset:0">${ticks}</svg>
<svg width="700" height="700" viewBox="0 0 700 700" style="position:absolute;inset:0"><circle cx="350" cy="350" r="230" fill="rgba(59,21,18,.6)" stroke="rgba(242,165,74,.4)" stroke-width="3"/></svg>
<div style="position:absolute;left:200px;top:200px;width:300px;height:300px;border-radius:999px;display:flex;align-items:center;justify-content:center;box-shadow:0 0 60px rgba(242,165,74,.45),0 0 140px rgba(242,165,74,.2)">${svgSty('inbox', 'width:150px;height:150px;stroke:#FFC98A;fill:none;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round')}</div></div>`);
  const tks = [...core.querySelectorAll('.tk')], trs = core.querySelector('.tr');
  T(core, { s: [[32.00, 32.45, .3, 1, 'ox'], [34.20, 34.45, 1, .2, 'i']], o: [[32.00, 32.30, 0, 1], [34.25, 34.45, 1, 0, 'i']] }, [31.98, 34.5], t => {
    trs.style.transform = `rotate(${lerp(0, 40, prog(t, 31.95, 34.45))}deg)`; trs.style.transformOrigin = '350px 350px';
    const n = Math.round(lerp(0, 60, prog(t, 32.30, 34.0, 'io')));
    tks.forEach((k, i) => k.setAttribute('stroke', i < n ? 'rgba(255,201,138,.95)' : 'rgba(255,201,138,.2)'));
  });
  const tg = mk('g3in', `<div class="card" style="top:1030px;left:190px;width:700px;padding:30px 40px;border-radius:999px"><div class="row" style="justify-content:space-between"><span style="font-size:36px;font-weight:600">Automated intake</span>
<div class="trk" style="width:130px;height:70px;border-radius:999px;position:relative"><i class="kn" style="position:absolute;right:7px;top:7px;width:56px;height:56px;border-radius:999px;background:#fff"></i></div></div></div>`);
  const trk = tg.querySelector('.trk'), kn = tg.querySelector('.kn');
  T(tg, { y: [[32.40, 32.70, 150, 0, 'ox']], o: [[32.40, 32.62, 0, 1], [34.15, 34.35, 1, 0, 'i']] }, [32.38, 34.4], t => {
    const p = prog(t, 32.80, 33.00, 'io'); kn.style.transform = `translateX(${lerp(-60, 0, p)}px)`;
    trk.style.background = `rgba(${Math.round(lerp(90, 242, p))},${Math.round(lerp(70, 165, p))},${Math.round(lerp(60, 74, p))},1)`;
    trk.style.boxShadow = `0 0 ${lerp(0, 30, p)}px rgba(242,165,74,.5)`;
  });
  // respond instantly
  const ch = mk('g3in', `<div class="card" style="top:300px;left:70px;width:940px;padding:44px">
<div class="row" style="justify-content:space-between"><div class="row" style="gap:20px">${ico('bolt')}<div class="ttl" style="font-size:40px">New inquiry</div></div><span class="pill rp">Replied</span></div>
<div class="bi" style="margin-top:40px;background:rgba(255,230,200,.08);border-radius:34px 34px 34px 10px;padding:30px 34px;font-size:32px;width:80%;line-height:1.35">I was in a car accident last week. Do I have a case?</div>
<div class="bo" style="margin:26px 0 0 auto;background:var(--amber);color:#1a0e0b;border-radius:34px 34px 10px 34px;padding:30px 34px;font-size:32px;width:84%;line-height:1.35;font-weight:500">Thanks for reaching out. Pick a time for a free consultation →</div>
<div class="rl row" style="justify-content:flex-end;gap:12px;margin-top:20px;font-size:26px;color:var(--amber2)">${svgSty('check', 'width:32px;height:32px;stroke:#FFC98A;fill:none;stroke-width:3')} Replied in 4 sec</div></div>`);
  const bi = ch.querySelector('.bi'), bo = ch.querySelector('.bo'), rl = ch.querySelector('.rl'), rp = ch.querySelector('.rp');
  T(ch, { y: [[34.30, 34.62, 320, 0, 'ox'], [35.78, 35.98, 0, -250, 'i']], o: [[34.30, 34.52, 0, 1], [35.78, 35.98, 1, 0, 'i']] }, [34.28, 36.0], t => {
    [[bi, 34.55], [bo, 34.90], [rl, 35.10]].forEach(([el, a]) => { el.style.opacity = prog(t, a, a + .2); el.style.transform = `translateY(${lerp(40, 0, prog(t, a, a + .3, 'ox'))}px)`; });
    rp.style.opacity = prog(t, 35.10, 35.25); rp.style.transform = `scale(${prog(t, 35.10, 35.32, 'ob')})`;
  });
  const rsp = mk('g3in', `<div class="card" style="top:980px;left:250px;width:580px;padding:26px 34px"><div class="row" style="justify-content:space-between"><span class="lbl">Response time</span><span style="font-size:44px;font-weight:800;color:var(--amber2);position:relative;white-space:nowrap"><span class="old" style="color:var(--muted);font-weight:500;font-size:32px;margin-right:12px;position:relative">47 hrs<i class="st" style="position:absolute;left:-4px;top:50%;height:3px;background:var(--red);width:0"></i></span><span class="ins">Instant</span></span></div></div>`);
  const st = rsp.querySelector('.st'), ins = rsp.querySelector('.ins');
  T(rsp, { y: [[35.00, 35.25, 120, 0, 'ox'], [35.78, 35.98, 0, -250, 'i']], o: [[35.00, 35.20, 0, 1], [35.78, 35.98, 1, 0, 'i']] }, [34.98, 36.0], t => {
    st.style.width = lerp(0, 110, prog(t, 35.30, 35.50, 'io')) + '%';
    ins.style.opacity = prog(t, 35.42, 35.58); ins.style.display = 'inline-block'; ins.style.transform = `scale(${lerp(.6, 1, prog(t, 35.42, 35.62, 'ob'))})`;
  });
  // calendar
  const ON = [[0, 1], [1, 3], [1, 0], [2, 2], [3, 4], [3, 1], [4, 3], [0, 4], [2, 0]];
  let cells = '';
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
    const k = ON.findIndex(([a, b]) => a === r && b === c);
    cells += `<div style="height:112px;border-radius:20px;background:rgba(255,230,200,.06);position:relative">${k >= 0 ? `<div class="sl" data-k="${k}" style="position:absolute;inset:0;border-radius:20px;background:linear-gradient(160deg,#F2A54A,#c9772f);color:#1a0e0b;box-shadow:0 0 30px rgba(242,165,74,.35);font-size:22px;font-weight:700;padding:16px">Consult</div>` : ''}</div>`;
  }
  const cal = mk('g3in', `<div class="card" style="top:300px;left:70px;width:940px;padding:44px">
<div class="row" style="justify-content:space-between"><div class="row" style="gap:20px">${ico('cal')}<div class="ttl" style="font-size:40px">This week</div></div><span class="pill"><span class="cnt">0</span>&nbsp;booked</span></div>
<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:14px;margin-top:34px;font-size:26px;color:var(--muted);text-align:center">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map(d => `<span>${d}</span>`).join('')}</div>
<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:14px;margin-top:16px">${cells}</div></div>`);
  const sls = [...cal.querySelectorAll('.sl')], cnt = cal.querySelector('.cnt');
  T(cal, { y: [[35.82, 36.12, 320, 0, 'ox'], [37.58, 37.80, 0, -250, 'i']], o: [[35.82, 36.05, 0, 1], [37.58, 37.80, 1, 0, 'i']] }, [35.80, 37.82], t => {
    sls.forEach(s => { const k = +s.dataset.k, a = 36.05 + k * .115; s.style.transform = `scale(${prog(t, a, a + .22, 'ob')})`; s.style.opacity = prog(t, a, a + .08); });
    cnt.textContent = Math.round(lerp(0, 9, prog(t, 36.05, 37.10)));
  });
  // pipeline
  const ST = ['Contact', 'Consult', 'Retained', 'Closed'];
  const pipe = mk('g3in', `<div class="card" style="top:300px;left:150px;width:780px;padding:56px 60px">
<div class="lbl" style="margin-bottom:40px">Lead journey</div>
<div style="position:relative"><div style="position:absolute;left:45px;top:48px;width:6px;height:450px;background:rgba(255,230,200,.1);border-radius:3px"><div class="lf" style="width:6px;height:0;background:#F2A54A;border-radius:3px;box-shadow:0 0 14px rgba(242,165,74,.7)"></div></div>
${ST.map((n, i) => `<div class="row" style="gap:30px;margin-top:${i ? 54 : 0}px;position:relative"><div class="nd" style="width:96px;height:96px;border-radius:999px;flex:none;display:flex;align-items:center;justify-content:center;border:3px solid rgba(255,230,200,.15);background:#1d100c">${svgSty('check', 'width:50px;height:50px;fill:none;stroke-width:3;stroke-linecap:round;stroke-linejoin:round')}</div><div class="ttl nt" style="font-size:${i === 3 ? 48 : 40}px;color:var(--muted)">${n}</div></div>`).join('')}</div></div>`);
  const lf = pipe.querySelector('.lf'), nds = [...pipe.querySelectorAll('.nd')], nts = [...pipe.querySelectorAll('.nt')];
  const TN = [38.10, 38.83, 39.55, 40.28];
  T(pipe, { y: [[37.66, 37.98, 320, 0, 'ox']], o: [[37.66, 37.90, 0, 1], [40.50, 40.70, 1, 0, 'i']] }, [37.64, 40.77], t => {
    lf.style.height = lerp(0, 450, prog(t, 38.10, 40.28)) + 'px';
    nds.forEach((n, i) => {
      const p = prog(t, TN[i], TN[i] + .2, 'o'), last = i === 3;
      n.style.transform = `scale(${t >= TN[i] ? lerp(.8, 1, prog(t, TN[i], TN[i] + .25, 'ob')) : 1})`;
      n.style.borderColor = p > 0 ? `rgba(242,165,74,${p})` : 'rgba(255,230,200,.15)';
      n.style.background = last ? `rgba(242,165,74,${p})` : `rgba(242,165,74,${.2 * p})`;
      n.querySelector('svg').style.stroke = last ? '#1a0e0b' : '#FFC98A'; n.querySelector('svg').style.opacity = p;
      n.style.boxShadow = last && p > 0 ? `0 0 ${60 * p}px rgba(242,165,74,.6),0 0 ${140 * p}px rgba(242,165,74,.25)` : 'none';
      nts[i].style.color = p > .5 ? (last ? '#FFC98A' : '#F6EADB') : '#B39A86';
    });
  });
  // zoom-through clone of the Closed node
  INITS.push(() => {
    const r = nds[3].getBoundingClientRect();
    const z = mk('g3in', `<div class="ab" style="left:${r.left}px;top:${r.top}px;width:96px;height:96px;border-radius:999px;background:#F2A54A;display:flex;align-items:center;justify-content:center;box-shadow:0 0 60px rgba(242,165,74,.6),0 0 140px rgba(242,165,74,.25)">${svgSty('check', 'width:50px;height:50px;fill:none;stroke:#1a0e0b;stroke-width:3;stroke-linecap:round;stroke-linejoin:round')}</div>`);
    T(z, { s: [[40.50, 40.77, 1, 9, 'i']], o: [[40.58, 40.77, 1, 0, 'i']], x: [[40.50, 40.77, 0, 540 - (r.left + 48), 'i']], y: [[40.50, 40.77, 0, 900 - (r.top + 48), 'i']] }, [40.50, 40.77]);
  });
}

// =============== S09: GROWTH + 4 MONTHS ===============
{
  const g = mk('ovl', `<div class="card" style="top:1430px;left:90px;width:900px;padding:36px 44px">
<div class="row" style="justify-content:space-between"><div class="ttl" style="font-size:38px">Growth</div><span class="pill">Scaling</span></div>
<svg width="812" height="200" viewBox="0 0 812 200" style="margin-top:20px;overflow:visible"><path class="ln" d="M0 180 C150 170 260 150 380 120 S600 50 812 14" stroke="#F2A54A" stroke-width="6" fill="none" stroke-linecap="round"/><circle class="dt" cx="812" cy="14" r="11" fill="#FFC98A" style="filter:drop-shadow(0 0 10px #F2A54A)"/></svg></div>`);
  const d = drawPath(g.querySelector('.ln')), dt = g.querySelector('.dt');
  T(g, { y: [[41.45, 41.80, 300, 0, 'ox'], [42.85, 43.05, 0, 300, 'i']], o: [[41.45, 41.70, 0, 1], [42.85, 43.05, 1, 0, 'i']] }, [41.43, 43.06], t => { d(prog(t, 42.05, 42.75, 'io')); dt.style.opacity = prog(t, 42.70, 42.80); });
  const f = mk('titles', '<div class="big" style="top:640px"><div class="l2"><em>for</em></div></div>');
  const n = mk('titles', '<div class="big" style="top:740px;text-shadow:0 0 40px rgba(242,165,74,.55),0 0 90px rgba(242,165,74,.25)"><div class="l1" style="font-size:330px;letter-spacing:-14px">4</div></div>');
  const m = mk('titles', '<div class="big" style="top:1060px;text-shadow:0 0 40px rgba(242,165,74,.5)"><div class="l1" style="font-size:110px;letter-spacing:4px">Months</div></div>');
  const W = [42.90, 43.80], out = [43.60, 43.78];
  const tr = a => ({ s: [[a, a + .22, .9, 1, 'ox']], o: [[a, a + .16, 0, 1], [out[0], out[1], 1, 0, 'i']], b: [[a, a + .18, 14, 0], [out[0], out[1], 0, 12, 'i']] });
  T(f, tr(42.92), W); T(n, tr(43.10), W); T(m, tr(43.32), W);
}

// dust drift (all dust layers)
const DUST = [...document.querySelectorAll('.dust')];

// ---------- frame entry ----------
let zoomDone = false;
window.renderAt = async (t) => {
  if (!zoomDone) { await document.fonts.ready; INITS.forEach(f => f()); zoomDone = true; }
  const f = footageAt(t);
  apply(t);
  DUST.forEach((d, i) => d.style.backgroundPosition = `${20 + t * 4}px ${40 - t * 14}px, ${60 - t * 3}px ${10 - t * 22}px`);
  const src = `ft/${String(f).padStart(5, '0')}.jpg`;
  if (ftc.style.display !== 'none' && !ft.src.endsWith(src)) { ft.src = src; await ft.decode(); }
  return f;
};
