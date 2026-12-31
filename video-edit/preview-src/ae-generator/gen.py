"""Generate the After Effects build script (ExtendScript .jsx) from the measured layout (dump.json)
and the animation timeline used for the approved preview."""
import json, math, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
D = {c['i']: c for c in json.load(open(os.path.join(HERE, 'dump.json')))}
DUR = 45.933
AMBER = [242 / 255, 165 / 255, 74 / 255]
R2 = lambda v: round(v, 2)

# ------------------------------------------------------------------ helpers
def fontspec(fam, weight, style):
    if 'Instrument' in fam:
        return ['Instrument Serif', 'Italic' if style == 'italic' else 'Regular']
    return ['Inter', {400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold', 800: 'ExtraBold', 900: 'Black'}.get(weight, 'Regular')]

def real_segs(segs, mul=1.0, add=0.0):
    """drop the [0,.01,v,v] init helpers; return [[t0,t1,v0,v1],...] with values mapped"""
    out = []
    for s in segs or []:
        t0, t1, v0, v1 = s[0], s[1], s[2], s[3]
        if t1 - t0 <= 0.0105 and v0 == v1:
            continue
        out.append([R2(t0), R2(t1), R2(v0 * mul + add), R2(v1 * mul + add)])
    return out

def static_of(segs, default):
    """value before any real move (the init helper or first 'from')"""
    if not segs: return default
    return segs[0][2]

def shadow_kind(sh):
    if not sh or sh == 'none': return None
    if '242, 165, 74' in sh: return 'glow'
    return 'dark'

def name_for(p):
    c = p.get('cls', '')
    own = c.split(' < ')[0] if c else ''
    t = p['type']
    if t == 'text':
        return 'TXT ' + ' '.join(p['lines'])[:28]
    tag = {'card': 'CARD BG', 'ico': 'ICON BG', 'ico.ic': 'ICON BG', 'pill': 'PILL BG', 'pill.red': 'PILL BG', 'pill.lead': 'PILL BG', 'pill.rp': 'PILL BG',
           'skel': 'SKELETON', 'bar': 'BAR TRACK', 'by': 'BAR YOU', 'bt': 'BAR THEM', 'm.bt': 'BAR THEM', 'pg': 'PROGRESS', 'trk': 'TOGGLE TRACK', 'kn': 'TOGGLE KNOB',
           'sl': 'SLOT', 'nd': 'NODE', 'lf': 'LINE FILL', 'ln': 'CHART LINE', 'fl': 'CHART FILL', 'dt': 'CHART DOT', 'rr': 'RING', 'tk': 'TICK', 'st': 'STRIKE',
           'btn': 'BUTTON', 'bi': 'BUBBLE IN', 'bo': 'BUBBLE OUT', 'sw': 'SWATCH', 'pb': 'PLAY BTN', 'cur': 'CURSOR'}
    for k, v in tag.items():
        if own == k or own.startswith(k + '.') or own.endswith('.' + k):
            base = v; break
    else:
        if 'ico' in c and t == 'path': base = 'ICON'
        elif t == 'path': base = 'PATH'
        elif 'bar' in c: base = 'BAR FILL'
        else: base = 'BOX'
    if t == 'path' and ('ico' in c or 'pb' in c) and base not in ('ICON',): base = 'ICON'
    return base

def prim_spec(p):
    """layer spec for one measured primitive (absolute comp coords)"""
    t = p['type']; op = p.get('op', 1)
    if t == 'box':
        fill, fop = None, 0
        if p.get('grad'):
            cs = p['grad'][:2]; fill = [sum(c[k] for c in cs) / len(cs) for k in range(3)]; fop = sum(c[3] for c in cs) / len(cs)
        elif p.get('bg') and p['bg'][3] > 0:
            fill = p['bg'][:3]; fop = p['bg'][3]
        sp = {'k': 'box', 'x': R2(p['x']), 'y': R2(p['y']), 'w': R2(p['w']), 'h': R2(p['h']), 'r': R2(p['rad']),
              'fill': [round(v, 4) for v in fill] if fill else None, 'fop': R2(fop * 100), 'op': R2(op * 100)}
        if p.get('bc'): sp.update(stroke=[round(v, 4) for v in p['bc'][:3]], sop=R2(p['bc'][3] * 100), sw=R2(p['bw']))
        sk = shadow_kind(p.get('shadow'))
        if sk: sp['shadow'] = sk
        sp['cx'], sp['cy'] = R2(p['x'] + p['w'] / 2), R2(p['y'] + p['h'] / 2)
        return sp
    if t == 'path':
        subs = []
        for s in p['subs']:
            subs.append({'c': s['closed'], 'v': [[R2(q['v'][0]), R2(q['v'][1])] for q in s['pts']],
                         'i': [[R2(q['i'][0] - q['v'][0]), R2(q['i'][1] - q['v'][1])] for q in s['pts']],
                         'o': [[R2(q['o'][0] - q['v'][0]), R2(q['o'][1] - q['v'][1])] for q in s['pts']]})
        sp = {'k': 'path', 'subs': subs, 'op': R2(op * 100)}
        if p.get('stroke') and p['stroke'][3] > 0 and p.get('sw', 0) > 0:
            sp.update(stroke=[round(v, 4) for v in p['stroke'][:3]], sop=R2(p['stroke'][3] * 100), sw=R2(p['sw']),
                      cap={'butt': 1, 'round': 2, 'square': 3}.get(p.get('cap'), 1), join={'miter': 1, 'round': 2, 'bevel': 3}.get(p.get('join'), 1))
        if p.get('fill') == 'grad':
            sp.update(fill=AMBER, fop=22)
        elif p.get('fill') and p['fill'][3] > 0:
            sp.update(fill=[round(v, 4) for v in p['fill'][:3]], fop=R2(p['fill'][3] * 100 * (p.get('fop') or 1)))
        if p.get('filter') and 'drop-shadow' in p['filter']: sp['shadow'] = 'glow'
        allp = [q for s in subs for q in s['v']]
        xs, ys = [q[0] for q in allp], [q[1] for q in allp]
        sp['cx'], sp['cy'] = R2((min(xs) + max(xs)) / 2), R2((min(ys) + max(ys)) / 2)
        if p.get('circle'): sp['cx'], sp['cy'] = R2(p['circle']['c'][0]), R2(p['circle']['c'][1])
        return sp
    if t == 'text':
        fam, sty = fontspec(p['family'], p['weight'], p['style'])
        col = p['color']
        sp = {'k': 'text', 'lines': p['lines'], 'font': [fam, sty], 'size': R2(p['size']), 'color': [round(v, 4) for v in col[:3]],
              'track': R2(p['ls'] / p['size'] * 1000), 'lead': R2(p['lead']), 'x': R2(p['x']), 'y': R2(p['base']), 'just': 'L',
              'op': R2(op * col[3] * 100)}
        sk = shadow_kind(p.get('shadow'))
        if sk: sp['shadow'] = 'textglow' if sk == 'glow' else 'textdark'
        sp['cx'] = R2((p['x'] + p['xr']) / 2); sp['cy'] = R2(p['base'] - p['size'] * 0.36)
        return sp
    raise ValueError(t)

def name_layers(specs):
    seen = {}
    for s in specs:
        n = s.get('n') or 'LAYER'
        seen[n] = seen.get(n, 0) + 1
    cnt = {}
    for s in specs:
        n = s.get('n') or 'LAYER'
        if seen[n] > 1:
            cnt[n] = cnt.get(n, 0) + 1; s['n'] = f'{n} {cnt[n]:02d}'

def comp_layers(i):
    """specs for every primitive of component i (DOM order = bottom→top)"""
    specs = []
    for p in D[i]['prims']:
        s = prim_spec(p); s['n'] = name_for(p); s['_p'] = p; specs.append(s)
    return specs

def find(specs, pred, nth=None):
    r = [s for s in specs if pred(s)]
    return r if nth is None else r[nth]

def is_text(t): return lambda s: s['k'] == 'text' and ' '.join(s['lines']).startswith(t)
def has_cls(c): return lambda s: c in (' ' + s['_p'].get('cls', '').replace('.', ' ').replace('<', ' ') + ' ')
def own_cls(c): return lambda s: (s['_p'].get('cls', '').split(' < ')[0].split('.') + ['__'])[0] == c or c in s['_p'].get('cls', '').split(' < ')[0].split('.')

def anim(s, key, segs):
    if segs: s.setdefault('a', {}).setdefault(key, []).extend(segs)

def pop(s, t0, t1, frm=0, to=100, ox=None, oy=None):
    """scale pop around the spec's own centre (or given origin)"""
    s['origin'] = [ox if ox is not None else s['cx'], oy if oy is not None else s['cy']]
    anim(s, 's', [[t0, t1, frm, to]])

def fade(s, t0, t1, a=0, b=1):
    base = s.get('op', 100)
    anim(s, 'o', [[t0, t1, R2(a * base), R2(b * base)]])

def scale_from_edge(s, edge, t0, t1, frm, to):
    """bar growth: scale X (or Y) from the left (or top) edge"""
    if edge == 'left': s['origin'] = [s['x'], s['cy']]; anim(s, 'sx', [[t0, t1, frm, to]])
    else: s['origin'] = [s['cx'], s['y']]; anim(s, 'sy', [[t0, t1, frm, to]])

def item_tracks(i, spec):
    """component-level tracks (x,y,s,r,o,b) and window from the preview timeline"""
    c = D[i]; tr = c['tr']
    spec['origin'] = [R2(c['origin'][0]), R2(c['origin'][1])]
    base_op = spec.get('op', 100)
    for k in ('x', 'y', 'r'):
        if tr.get(k):
            st = static_of(tr[k], 0)
            if st: spec.setdefault('st', {})[k] = R2(st)
            anim(spec, k, real_segs(tr[k]))
    if tr.get('s'):
        st = static_of(tr['s'], 1)
        if st != 1: spec.setdefault('st', {})['s'] = R2(st * 100)
        anim(spec, 's', real_segs(tr['s'], 100))
    if tr.get('o'):
        st = static_of(tr['o'], 1)
        if st != 1: spec.setdefault('st', {})['o'] = R2(st * base_op)
        anim(spec, 'o', [[a, b, R2(v0 * base_op), R2(v1 * base_op)] for a, b, v0, v1 in real_segs(tr['o'])])
    if tr.get('b'):
        anim(spec, 'b', [[a, b, R2(v0 * 2.5), R2(v1 * 2.5)] for a, b, v0, v1 in real_segs(tr['b'])])
    if c.get('win'):
        spec['inp'], spec['outp'] = R2(max(0, c['win'][0])), R2(min(DUR, c['win'][1]))
    return spec

COMPS = []  # built in order; children first

def make_comp(name, specs):
    name_layers(specs)
    for s in specs: s.pop('_p', None)
    COMPS.append({'name': name, 'layers': specs})
    return name

def comp_layer(i, cname, layer_name):
    return item_tracks(i, {'k': 'comp', 'ref': cname, 'n': layer_name, 'op': 100})

# ------------------------------------------------------------------ components
def lead_card(i, cname):
    return make_comp(cname, comp_layers(i))

# --- GAP 1
G1 = []
G1.append({'k': 'gapbg', 'n': 'BG', 'scale': [[3.13, 7.90, 100, 105]], 'drift': [3.13, 7.90], 'inp': 3.13, 'outp': 7.90})
G1.append({'k': 'matte', 'n': 'CRACK_MATTE', 'y1': 884, 'feather': 32})
for i, nm in [(46, 'LEAD_CARD_01 New inquiry'), (47, 'LEAD_CARD_02 Missed call'), (48, 'LEAD_CARD_03 Web form')]:
    cn = lead_card(i, 'G1_' + nm.split(' ')[0])
    l = comp_layer(i, cn, nm); l['matte'] = 'CRACK_MATTE'; G1.append(l)
# crack
s = comp_layers(49)[0]; s['n'] = 'CRACK'; anim(s, 'trim', [[3.52, 3.98, 0, 100]]); item_tracks(49, s); G1.append(s)
# follow-up card
sp = comp_layers(50)
t = find(sp, is_text('47:12'), 0); t['n'] = 'TXT TIMER'; t['slider'] = {'name': 'TIMER', 'keys': [[4.95, 5.85, 169890, 169929]],
    'expr': 'var s=Math.floor(effect("TIMER")("ADBE Slider Control-0001"));var h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;h+":"+(m<10?"0":"")+m+":"+(x<10?"0":"")+x'}
bars = [s for s in sp if s['k'] == 'box' and s.get('fill') and s['fill'][0] > .75 and s['fill'][1] < .45 and s['h'] < 30]
for b in bars: b['n'] = 'BAR FILL'; scale_from_edge(b, 'left', 5.0, 5.8, round(4 / 9 * 100, 2), 100)
G1.append(comp_layer(50, make_comp('G1_CARD_FOLLOWUP', sp), 'CARD_FOLLOWUP'))
# search bar
sp = comp_layers(51)
q = find(sp, is_text('lawyer'), 0); q['n'] = 'TXT QUERY'; anim(q, 'typeStart', [[5.98, 6.50, 0, 100]])
cur = find(sp, is_text('|'), 0); cur['n'] = 'TXT CURSOR'; cur['opExpr'] = 'Math.floor(time*3)%2==0 ? 0 : 100'
cur['st'] = {'x': R2(q['x'] - (cur['x']))}; anim(cur, 'x', [[5.98, 6.50, R2(q['x'] - cur['x']), 0]]); cur['origin'] = [cur['x'], cur['y']]
G1.append(comp_layer(51, make_comp('G1_SEARCH_BAR', sp), 'SEARCH_BAR'))
# result rows
for k, i in enumerate(range(52, 57)):
    sp = comp_layers(i)
    if k == 2:  # your firm: amber edge that fades out = "blends in"
        cb = sp[0]
        hl = dict(k='box', n='YOUR FIRM HIGHLIGHT', x=cb['x'], y=cb['y'], w=cb['w'], h=cb['h'], r=cb['r'], fill=None, fop=0, stroke=AMBER, sop=75, sw=2, op=100, shadow='glow', cx=cb['cx'], cy=cb['cy'], _p={})
        anim(hl, 'o', [[6.95, 7.45, 100, 0]]); sp.append(hl)
    G1.append(comp_layer(i, make_comp(f'G1_RESULT_ROW_{k + 1:02d}', sp), f'RESULT_ROW_{k + 1:02d}' + (' (your firm)' if k == 2 else '')))

# --- VS card (overlay)
sp = comp_layers(57)
box = sp[0]; box['n'] = 'CARD BG'
RH = 156; rowIn = [8.25, 10.62, 11.58, 12.70]
H = box['h']; bottom = box['y'] + H
hs = [H - 3 * RH, H - 2 * RH, H - RH, H]
anim(box, 'rectSize', [[rowIn[k], rowIn[k] + .25, [box['w'], R2(hs[k - 1])], [box['w'], R2(hs[k])]] for k in (1, 2, 3)])
anim(box, 'rectPos', [[rowIn[k], rowIn[k] + .25, [box['cx'], R2(bottom - hs[k - 1] / 2)], [box['cx'], R2(bottom - hs[k] / 2)]] for k in (1, 2, 3)])
box['rectStatic'] = [[box['w'], R2(hs[0])], [box['cx'], R2(bottom - hs[0] / 2)]]
content = {'k': 'null', 'n': 'CONTENT_OFFSET', 'st': {'y': 3 * RH}, 'origin': [0, 0]}
anim(content, 'y', [[rowIn[k], rowIn[k] + .25, (4 - k) * RH, (3 - k) * RH] for k in (1, 2, 3)])
rowtitles = [find(sp, is_text(n), 0) for n in ['Legal skill', 'Response speed', 'Brand look', 'Visibility']]
ys = [r['y'] for r in rowtitles] + [1e9]
VALS = [(91, 91, 96), (22, 94, 98), (35, 90, 97), (28, 92, 96)]
for s in sp[1:]:
    s['parent'] = 'CONTENT_OFFSET'
    yy = s.get('y', s.get('cy'))
    if s['k'] == 'text': yy = s['y']
    row = max([k for k in range(4) if yy >= ys[k] - 40] or [-1])
    if row >= 1:
        fade(s, rowIn[row], rowIn[row] + .25)
    if s['k'] == 'box' and s.get('fill') and s['h'] <= 20:
        a = rowIn[row]
        you, them, fix = VALS[row]
        if abs(s['fill'][1] - 0.647) < .02 and s['fop'] > 50:  # amber = You
            s['n'] = 'BAR YOU'; scale_from_edge(s, 'left', R2(a + .18), R2(a + .68), 0, R2(you / fix * 100)); anim(s, 'sx', [[15.85, 16.30, R2(you / fix * 100), 100]])
        elif abs(s['fill'][0] - 138 / 255) < .02 and s['fop'] > 50:
            s['n'] = 'BAR THEM'; scale_from_edge(s, 'left', R2(a + .18), R2(a + .68), 0, 100)
        else:
            s['n'] = 'BAR TRACK'
lead_pill = find(sp, own_cls('lead'), 0); lt = find(sp, is_text('You lead'), 0)
for s in (lead_pill, lt):
    pop(s, 16.10, 16.35, 0, 100, lead_pill['cx'], lead_pill['cy']); fade(s, 16.10, 16.25)
sp.insert(1, content)
VS = comp_layer(57, make_comp('OVL_VS_CARD', sp), 'VS_CARD (You vs Competitor)')

# --- 30 DAYS
sp = comp_layers(58)
sp[0]['n'] = 'RING TRACK'; sp[1]['n'] = 'RING'; anim(sp[1], 'trim', [[17.70, 18.30, 0, 100]]); sp[1]['deepGlow'] = True; sp[1].pop('shadow', None)
RING = comp_layer(58, make_comp('TITLE_RING_30', sp), 'RING_30')

def title_text(i, nm, counter=None):
    s = comp_layers(i)[0]; s['n'] = nm
    s['just'] = 'C'; s['x'] = R2((s['_p']['x'] + s['_p']['xr']) / 2); s.pop('_p')
    item_tracks(i, s)
    if counter: s['slider'] = counter
    return s

# --- GAP 2
G2C = []
sp = comp_layers(64)
cb = sp[0]; cb['n'] = 'CARD BG'; fade(cb, 20.40, 20.75)
frz = {'k': 'freeze', 'n': 'FOOTAGE_FREEZE (slot)', 't': 20.333, 'cx': 540, 'cy': 652, 'scale': 82.22, 'stripH': 452.5, 'radius': 31.6}
anim(frz, 'o', [[20.79, 20.80, 0, 100]])
sp.insert(1, frz)
for s in sp:
    c = s.get('_p', {}).get('cls', '')
    if 'pb <' in c or c.startswith('pb'):
        s['n'] = 'PLAY BTN' if s['k'] == 'box' else 'PLAY ICON'
        pb = next(x for x in sp if x.get('_p', {}).get('cls', '').startswith('pb') and x['k'] == 'box')
        pop(s, 20.80, 21.02, 0, 100, pb['cx'], pb['cy']); fade(s, 20.80, 20.92)
    elif 'meta2' in c:
        fade(s, 20.62, 20.90); anim(s, 'y', [[20.62, 20.95, 30, 0]]); s.setdefault('st', {})['y'] = 30
        if c.startswith('pg'):
            s['n'] = 'PROGRESS FILL'; scale_from_edge(s, 'left', 20.85, 21.95, 0, 100)
G2C.append(comp_layer(64, make_comp('G2_CARD_VIDEO', sp), 'CARD_VIDEO'))
sp = comp_layers(65)
for s in sp:
    c = s.get('_p', {}).get('cls', '')
    if c.startswith('ln'): s['n'] = 'CHART LINE'; anim(s, 'trim', [[22.20, 22.95, 0, 100]])
    elif c.startswith('fl'): s['n'] = 'CHART FILL'; fade(s, 22.55, 22.95)
    elif c.startswith('dt'): s['n'] = 'CHART DOT'; fade(s, 22.88, 22.98)
G2C.append(comp_layer(65, make_comp('G2_CARD_ADS', sp), 'CARD_ADS'))
sp = comp_layers(66)
sws = [s for s in sp if s.get('_p', {}).get('cls', '').startswith('sw')]
for k, s in enumerate(sws): s['n'] = f'SWATCH {k + 1:02d}'; pop(s, R2(23.80 + k * .07), R2(24.02 + k * .07))
for s in sp:
    if s['k'] == 'path': s['n'] = 'ICON SCALES'; anim(s, 'trim', [[23.62, 24.15, 0, 100]])
G2C.append(comp_layer(66, make_comp('G2_CARD_BRAND', sp), 'CARD_BRAND'))
sp = comp_layers(67)
btn = next(s for s in sp if s.get('_p', {}).get('cls', '').startswith('btn'))
btn['n'] = 'BUTTON'; btn['deepGlow'] = True; btn.pop('shadow', None)
bt = find(sp, is_text('Book a'), 0)
for s in (btn, bt):
    s['origin'] = [btn['cx'], btn['cy']]; anim(s, 's', [[26.34, 26.42, 100, 94], [26.42, 26.56, 94, 100]])
flash = dict(k='box', n='BUTTON GLOW FLASH', x=btn['x'], y=btn['y'], w=btn['w'], h=btn['h'], r=btn['r'], fill=AMBER, fop=100, op=0, blur=60, cx=btn['cx'], cy=btn['cy'], _p={})
anim(flash, 'o', [[26.36, 26.60, 0, 60]]); sp.insert(sp.index(btn), flash)
G2C.append(comp_layer(67, make_comp('G2_CARD_SITE', sp), 'CARD_SITE'))
s = comp_layers(68)[0]; s['n'] = 'CURSOR'; item_tracks(68, s); G2C.append(s)
G2C.append(comp_layer(69, make_comp('G2_TOAST_BOOKED', comp_layers(69)), 'TOAST_BOOKED'))
g2cards = make_comp('GAP_2_CARDS', G2C)
G2 = [{'k': 'gapbg', 'n': 'BG', 'drift': [20.05, 27.33], 'inp': 20.05, 'outp': 27.33}, comp_layer(63, g2cards, 'GAP_2_CARDS (whip out)')]

# --- GAP 3
G3 = [{'k': 'gapbg', 'n': 'BG', 'drift': [31.80, 40.77], 'inp': 31.80, 'outp': 40.77}]
sp = comp_layers(71)
ticks = [s for s in sp if s.get('_p', {}).get('cls', '').startswith('tk')]
rest = [s for s in sp if s not in ticks]
merged = {'k': 'path', 'subs': [sub for t in ticks for sub in t['subs']], 'stroke': [1, 201 / 255, 138 / 255], 'sw': ticks[0]['sw'], 'sop': 20, 'cap': 1, 'join': 1, 'op': 100, 'cx': 540, 'cy': 610}
dim = dict(merged, n='TICKS DIM'); lit = dict(merged, n='TICKS LIT', sop=95, trimSeq=True)
anim(lit, 'trim', [[32.30, 34.0, 0, 100]])
for s in (dim, lit): s['origin'] = [540, 610]; anim(s, 'r', [[31.95, 34.45, 0, 40]])
for s in rest:
    if s['k'] == 'path' and s.get('fill') is None and s.get('stroke'): s['n'] = 'ICON INBOX'; s['deepGlow'] = True
    elif s['k'] == 'path': s['n'] = 'CORE DISC'
CORE = [dim, lit] + rest
G3.append(comp_layer(71, make_comp('G3_INTAKE_CORE', CORE), 'INTAKE_CORE'))
sp = comp_layers(72)
kn = next(s for s in sp if s.get('_p', {}).get('cls', '').startswith('kn')); trk = next(s for s in sp if s.get('_p', {}).get('cls', '').startswith('trk'))
kn['origin'] = [kn['cx'], kn['cy']]; kn['st'] = {'x': -60}; anim(kn, 'x', [[32.80, 33.00, -60, 0]])
anim(trk, 'fillColor', [[32.80, 33.00, [round(90 / 255, 4), round(70 / 255, 4), round(60 / 255, 4)], trk['fill']]])
G3.append(comp_layer(72, make_comp('G3_TOGGLE', sp), 'TOGGLE_AUTOMATED'))
sp = comp_layers(73)
for s in sp:
    c = s.get('_p', {}).get('cls', '')
    for key, a in (('bi', 34.55), ('bo', 34.90), ('rl', 35.10)):
        if c.startswith(key) or (' < ' + key) in c or c.startswith('rl') and key == 'rl':
            fade(s, a, a + .2); anim(s, 'y', [[a, R2(a + .3), 40, 0]]); s.setdefault('st', {})['y'] = 40; break
rp = next(s for s in sp if s.get('_p', {}).get('cls', '').startswith('pill.rp'))
for s in (rp, find(sp, is_text('Replied'), 0)): pop(s, 35.10, 35.32, 0, 100, rp['cx'], rp['cy']); fade(s, 35.10, 35.25)
G3.append(comp_layer(73, make_comp('G3_CARD_CHAT', sp), 'CARD_CHAT'))
sp = comp_layers(74)
st = next(s for s in sp if s.get('_p', {}).get('cls', '').startswith('st')); st['n'] = 'STRIKE'; scale_from_edge(st, 'left', 35.30, 35.50, 0, 100)
ins = find(sp, is_text('Instant'), 0); pop(ins, 35.42, 35.62, 60, 100); fade(ins, 35.42, 35.58)
G3.append(comp_layer(74, make_comp('G3_RESPONSE_TIME', sp), 'RESPONSE_TIME'))
sp = comp_layers(75)
KORD = [0, 7, 2, 1, 8, 3, 5, 4, 6]
cells = [s for s in sp if s['k'] == 'box' and abs(s['h'] - 112) < 1 and not s.get('_p', {}).get('cls', '').startswith('sl')]
slots = [s for s in sp if s['k'] == 'box' and s.get('_p', {}).get('cls', '').startswith('sl')]
slot_txt = [s for s in sp if s['k'] == 'text' and s['lines'] == ['Consult']]
grid = {'k': 'boxes', 'n': 'GRID CELLS', 'boxes': [[c['x'], c['y'], c['w'], c['h'], c['r']] for c in cells], 'fill': cells[0]['fill'], 'fop': cells[0]['fop'], 'op': 100}
for j, (b, tx) in enumerate(zip(slots, slot_txt)):
    k = KORD[j]; a = R2(36.05 + k * .115)
    b['n'] = f'SLOT {k + 1:02d}'; tx['n'] = f'TXT SLOT {k + 1:02d}'
    for s in (b, tx): pop(s, a, R2(a + .22), 0, 100, b['cx'], b['cy']); fade(s, a, R2(a + .08))
cnt = find(sp, is_text('9'), 0); cnt['n'] = 'TXT COUNT'; cnt['slider'] = {'name': 'COUNT', 'keys': [[36.05, 37.10, 0, 9]], 'expr': 'Math.round(effect("COUNT")("ADBE Slider Control-0001"))'}
others = [s for s in sp if s not in cells]
first_cell_idx = sp.index(cells[0])
sp2 = [s for s in sp[:first_cell_idx] if s not in cells] + [grid] + [s for s in sp[first_cell_idx:] if s not in cells]
G3.append(comp_layer(75, make_comp('G3_CARD_CALENDAR', sp2), 'CARD_CALENDAR'))
sp = comp_layers(76)
lf = next(s for s in sp if s.get('_p', {}).get('cls', '').startswith('lf')); lf['n'] = 'LINE FILL'; scale_from_edge(lf, 'top', 38.10, 40.28, 0, 100)
TN = [38.10, 38.83, 39.55, 40.28]
nodes = [s for s in sp if s['k'] == 'box' and s.get('_p', {}).get('cls', '').startswith('nd')]
checks = [s for s in sp if s['k'] == 'path' and 'nd' in s.get('_p', {}).get('cls', '')]
names = [find(sp, is_text(n), 0) for n in ['Contact', 'Consult', 'Retained', 'Closed']]
for k in range(4):
    n, ch, tx = nodes[k], checks[k], names[k]
    n['n'] = f'NODE {k + 1:02d}'; ch['n'] = f'NODE CHECK {k + 1:02d}'; tx['n'] = f'TXT {["CONTACT", "CONSULT", "RETAINED", "CLOSED"][k]}'
    a = TN[k]
    for s in (n, ch): pop(s, a, R2(a + .25), 80, 100, n['cx'], n['cy'])
    al = n['fop'] / 100; card = [44 / 255, 25 / 255, 19 / 255]
    lit_col = [round(n['fill'][j] * al + card[j] * (1 - al), 4) for j in range(3)]
    anim(n, 'fillColor', [[a, R2(a + .2), [29 / 255, 16 / 255, 12 / 255], lit_col]]); n['fop'] = 100
    anim(n, 'strokeColor', [[a, R2(a + .2), [1, 230 / 255, 200 / 255], n['stroke']]])
    fade(ch, a, R2(a + .2))
    tx['fillFx'] = [[a, R2(a + .2), [179 / 255, 154 / 255, 134 / 255], tx['color']]]
    if k == 3: n['deepGlow'] = True; n.pop('shadow', None)
G3.append(comp_layer(76, make_comp('G3_CARD_PIPELINE', sp), 'CARD_PIPELINE'))
G3.append(comp_layer(87, make_comp('G3_CLOSED_ZOOM', comp_layers(87)), 'CLOSED_ZOOM_THROUGH'))

# --- overlay small comps
TR1 = comp_layer(45, make_comp('OVL_TR1_CARD', comp_layers(45)), 'TR1_CARD (from palm)')
PILLS = []
for i, nm in ((81, 'META'), (82, 'GOOGLE'), (83, 'SEO')):
    l = comp_layer(i, make_comp('OVL_PILL_' + nm, comp_layers(i)), 'PILL_' + nm); l['inp'], l['outp'] = 29.6, 31.8; PILLS.append(l)
br = comp_layers(85)[0]; br['n'] = 'TARGET_BRACKET'; item_tracks(85, br)
dot = comp_layers(86)[0]; dot['n'] = 'MERGE_DOT'; dot['fill'] = [1, 205 / 255, 140 / 255]; dot['fop'] = 100; dot['shadow'] = 'glow'; item_tracks(86, dot)
sp = comp_layers(77)
for s in sp:
    c = s.get('_p', {}).get('cls', '')
    if c.startswith('ln'): s['n'] = 'CHART LINE'; anim(s, 'trim', [[42.05, 42.75, 0, 100]])
    elif c.startswith('dt'): s['n'] = 'CHART DOT'; fade(s, 42.70, 42.80)
GROWTH = comp_layer(77, make_comp('OVL_GROWTH_CARD', sp), 'GROWTH_CARD')

# --- titles
TITLES = [title_text(40, 'TITLE LOSING'), title_text(41, 'TITLE CASES'), title_text(42, 'TITLE you should be closing'),
          RING, title_text(59, 'TITLE In just'),
          title_text(60, 'TITLE 30 (counter)', {'name': 'COUNT', 'keys': [[17.72, 18.06, 0, 30]], 'expr': 'Math.round(effect("COUNT")("ADBE Slider Control-0001"))'}),
          title_text(61, 'TITLE DAYS'), title_text(78, 'TITLE for'), title_text(79, 'TITLE 4'), title_text(80, 'TITLE MONTHS')]

# --- captions
CAPS = [
  [0.00, 1.00, '<em110>Attorneys,</em>'],
  [3.20, 3.68, 'Leads fall'], [3.68, 4.92, 'through the <em>cracks,</em>'],
  [4.94, 5.88, 'follow-up is <em>slow,</em>'], [5.90, 6.54, 'and your firm'], [6.56, 7.88, '<em>blends in</em> online.'],
  [7.96, 8.58, 'Your competitors'], [8.60, 9.90, 'aren’t <em>better</em> attorneys.'],
  [9.92, 11.48, 'They just respond <em>faster,</em>'], [11.52, 12.32, 'look <em>sharper,</em>'],
  [12.36, 13.14, 'and stay <em>in front</em>'], [13.16, 14.56, 'of clients before you do.'],
  [14.64, 15.44, 'The good news is,'], [15.46, 16.56, 'we can <em>fix that</em>'], [16.58, 17.32, 'in person.'],
  [18.52, 19.12, 'I’ll <em>rebuild</em>'], [19.14, 20.66, 'the front end of <em>your firm</em> with'],
  [20.68, 21.96, '<em>cinematic</em> video,'], [22.00, 23.48, 'high-performing <em>ads,</em>'],
  [23.52, 24.46, 'premium <em>branding,</em>'], [24.48, 25.60, 'and a digital presence'], [25.62, 27.30, 'that actually <em>converts.</em>'],
  [27.36, 27.90, 'I’ll <em>launch</em>'], [27.92, 29.02, '<em>targeted</em> campaigns'], [29.04, 30.42, 'across <em>Meta,</em>'],
  [30.44, 31.06, '<em>Google,</em>'], [31.08, 31.80, 'and <em>SEO,</em>'],
  [32.12, 32.68, 'and install'], [32.70, 34.18, '<em>automated</em> intake systems'], [34.20, 35.82, 'that respond <em>instantly,</em>'],
  [35.86, 36.72, 'book <em>consultations</em>'], [36.74, 37.66, 'automatically,'], [37.70, 38.82, 'and track <em>every lead</em>'],
  [38.84, 40.72, 'from contact to <em>close.</em>'],
  [40.80, 41.40, 'Then,'], [41.44, 42.34, 'I manage and <em>scale</em>'], [42.36, 42.84, 'everything'],
  [43.72, 44.92, 'until you’ve <em>generated</em>'], [44.94, DUR, 'at least <em>one</em>'],
]
CAP_SPECS = []
for k, (a, b, h) in enumerate(CAPS):
    item = D[k + 1]
    base = min(p['base'] for p in item['prims'] if p['type'] == 'text')
    big = h.startswith('<em110>')
    h = h.replace('<em110>', '<em>')
    plain = ''; ranges = []
    for part in re.split(r'(<em>.*?</em>)', h):
        if not part: continue
        if part.startswith('<em>'):
            w = part[4:-5]; ranges.append([len(plain), len(plain) + len(w)]); plain += w
        else: plain += part
    spec = {'k': 'text', 'n': f'CAP {k + 1:02d}  ' + plain, 'lines': [plain], 'font': ['Inter', 'SemiBold'], 'size': 60, 'color': [246 / 255, 234 / 255, 219 / 255],
            'track': R2(-1 / 60 * 1000), 'lead': 72, 'x': 540, 'y': R2(base), 'just': 'C', 'op': 100, 'shadow': 'textdark',
            'ranges': [[r0, r1, 'Instrument Serif', 'Italic', 110 if big else 76, AMBER, 0] for r0, r1 in ranges], 'centerAnchor': True,
            'inp': R2(max(0, a - .01)), 'outp': R2(min(DUR, b))}
    anim(spec, 'o', [[a, R2(a + .17), 0, 100]] + ([[R2(b - .07), b, 100, 0]] if b < DUR - .1 else []))
    anim(spec, 's', [[a, R2(a + .2), 85, 100]])
    anim(spec, 'b', [[a, R2(a + .17), 50, 0]])
    CAP_SPECS.append(spec)

# ================================================================== scenes
FR = 30
def snap(t): return round(round(t * FR) / FR, 4)
F1 = round(1 / FR, 4)

FTA = {'k': 'ft', 'n': 'FOOTAGE_A (hook)', 'inp': 0, 'outp': 3.13, 'a': {'s': [[0, 1.0, 112, 100], [1.0, 3.13, 100, 106]]}}
FTB = {'k': 'ft', 'n': 'FOOTAGE_B (competitors → T2 shrink)', 'inp': 7.90, 'outp': 20.80, 'freezeAt': 20.333, 'freezeV': 20.3333,
       'a': {'s': [[7.90, 8.40, 110, 100], [10.1, 14.4, 100, 106], [20.05, 20.40, 106, 82.22]], 'y': [[20.40, 20.80, 0, -308]]},
       'maskKeys': [20.05, 20.40, 733.7, 39]}
FTC = {'k': 'ft', 'n': 'FOOTAGE_C (Meta / Google / SEO)', 'inp': 27.33, 'outp': 31.80,
       'a': {'s': [[27.33, 27.62, 132, 100], [27.62, 31.8, 100, 107]], 'x': [[27.33, 27.62, -160, 0]], 'b': [[27.33, 27.55, 30, 0]]}}
FTD = {'k': 'ft', 'n': 'FOOTAGE_D (manage & scale → end)', 'inp': 40.77, 'outp': DUR, 'a': {'s': [[40.77, 41.2, 115, 100], [41.2, 43.72, 100, 103], [43.72, DUR, 103, 108]]}}
DARK1 = {'k': 'solid', 'n': 'ADJ_DARKEN (30 days title)', 'color': [0, 0, 0], 'op': 0, 'a': {'o': [[17.30, 17.45, 0, 50], [18.35, 18.55, 50, 0]]}}
DARK2 = {'k': 'solid', 'n': 'ADJ_DARKEN (4 months title)', 'color': [0, 0, 0], 'op': 0, 'a': {'o': [[42.95, 43.10, 0, 50], [43.65, 43.80, 50, 0]]}}
SHADE = {'k': 'shade', 'n': 'GRAD_SHADE (title legibility)', 'inp': 1.0, 'outp': 3.13, 'a': {'o': [[1.0, 1.25, 0, 75], [2.85, 3.05, 75, 0]]}}

# nominal cut points (frames of the original take): audio is split exactly here, so it never doubles
CUTS = [0, 94 / FR, 237 / FR, 612 / FR, 820 / FR, 954 / FR, 1223 / FR, 1378 / FR]
SCENES = [
    ('S01_HOOK  (Attorneys / losing cases)', [], [FTA, SHADE]),
    ('S02_LEADS_FALL_THROUGH  (motion gfx)', G1, []),
    ('S03_COMPETITORS  (vs card / 30 days)', [], [FTB, DARK1]),
    ('S04_REBUILD_FRONT_END  (video / ads / brand / site)', G2, []),
    ('S05_CAMPAIGNS  (Meta / Google / SEO)', [], [FTC]),
    ('S06_INTAKE_SYSTEMS  (motion gfx)', G3, []),
    ('S07_MANAGE_AND_SCALE  (growth / 4 months)', [], [FTD, DARK2]),
]
FLOAT = [TR1, VS] + PILLS + [br, dot, GROWTH] + TITLES + CAP_SPECS   # placed into the scene where they first appear

import copy
CB = {c['name']: c for c in COMPS}
for c in COMPS: c['layers'] = [copy.deepcopy(x) for x in c['layers']]
for c in COMPS:
    for x in c['layers']: x.pop('_p', None)

def seg_lists(s):
    L = list((s.get('a') or {}).values())
    if s.get('slider'): L.append(s['slider']['keys'])
    if s.get('fillFx'): L.append(s['fillFx'])
    if s['k'] == 'gapbg' and s.get('scale'): L.append(s['scale'])
    return L
def map_times(s, f):
    for L in seg_lists(s):
        for g in L: g[0] = f(g[0]); g[1] = f(g[1])
    for k in ('inp', 'outp', 'freezeAt'):
        if s.get(k) is not None: s[k] = f(s[k])
    if s.get('maskKeys'): s['maskKeys'][0] = f(s['maskKeys'][0]); s['maskKeys'][1] = f(s['maskKeys'][1])
    if s.get('drift'): s['drift'] = [f(s['drift'][0]), f(s['drift'][1])]
def fix_segs(s, where):
    for L in seg_lists(s):
        L.sort(key=lambda g: g[0])
        for j, g in enumerate(L):
            if j and g[0] < L[j - 1][1] - 1e-6: L[j - 1][1] = g[0]
            if g[1] <= g[0] + 1e-6: g[1] = snap(g[0] + F1)
def snap_all(s):
    map_times(s, snap); fix_segs(s, '')

PASSIVE = ('null', 'matte', 'audio')
WARN = []
def win_of(s, lo, hi):
    """global time range in which layer s can actually be seen"""
    if s.get('inp') is not None: lo = max(lo, s['inp'])
    if s.get('outp') is not None: hi = min(hi, s['outp'])
    a = s.get('a') or {}
    for k in ('o', 's', 'sx', 'sy', 'trim', 'typeStart'):
        L = a.get(k)
        if not L or (k == 'o' and s.get('opExpr')): continue
        if abs(L[0][2]) < .01: lo = max(lo, L[0][0])
        if k != 'typeStart' and abs(L[-1][3]) < .01: hi = min(hi, L[-1][1])
    if s['k'] == 'comp':
        child = CB[s['ref']]
        assert 't0' not in child, 'comp used twice: ' + s['ref']
        ws = [w for w in (win_of(cs, lo, hi) for cs in child['layers'] if cs['k'] not in PASSIVE) if w]
        if ws: lo, hi = max(lo, min(w[0] for w in ws)), min(hi, max(w[1] for w in ws))
        child['t0'], child['dur'] = lo, round(hi - lo, 4)
        for cs in child['layers']:
            if cs['k'] in PASSIVE: cs['_w'] = (lo, hi)
            elif cs.get('_w'): cs['_w'] = (max(lo, cs['_w'][0]), min(hi, cs['_w'][1]))
    if hi - lo < F1 - 1e-6:
        WARN.append('never visible: ' + s['n']); s['_w'] = None; return None
    s['_w'] = (lo, hi); return s['_w']

def lerp(g, t):
    u = (t - g[0]) / (g[1] - g[0])
    f = lambda a, b: round(a + (b - a) * u, 4)
    return [f(a, b) for a, b in zip(g[2], g[3])] if isinstance(g[2], list) else f(g[2], g[3])

def localize(layers, t0, dur, where):
    out = []
    for s in layers:
        if s.get('_w') is None: continue
        lo, hi = s['_w']
        map_times(s, lambda t: round(t - t0, 4))
        s['inp'], s['outp'] = round(lo - t0, 4), round(hi - t0, 4)
        if s['k'] == 'comp':
            child = CB[s['ref']]; s['stt'] = round(child['t0'] - t0, 4)
            child['layers'] = localize(child['layers'], child['t0'], child['dur'], child['name'])
        if s['k'] in ('ft', 'audio'): s['stt'] = round(-t0, 4)
        for L in seg_lists(s):
            keep = []
            for g in L:
                if g[1] <= 1e-6 or g[0] >= dur - 1e-6:
                    WARN.append(f'move fully outside comp dropped {where} / {s["n"]}: {g[:2]} (dur {dur})'); continue
                if g[0] < 0: g[2] = lerp(g, 0); g[0] = 0.0
                if g[1] > dur: g[3] = lerp(g, dur); g[1] = dur
                keep.append(g)
            L[:] = keep
        s.pop('_w', None); out.append(s)
    return out

# snap every time to the 30 fps frame grid
for c in COMPS:
    for x in c['layers']: snap_all(x)
SC = []
for k, (name, gap, own) in enumerate(SCENES):
    a, b = CUTS[k], CUTS[k + 1]
    SC.append({'name': name, 'nom': (snap(a), snap(b)), 'layers': [copy.deepcopy(x) for x in gap + own]})
for x in FLOAT:
    x = copy.deepcopy(x); x.pop('_p', None); snap_all(x)
    w = win_of(x, 0, DUR); CB_clear = None
    k = max(j for j, sc in enumerate(SC) if sc['nom'][0] <= w[0] + 1e-6)
    SC[k]['layers'].append(x)
# reset windows computed during assignment (comps are re-evaluated per scene)
for c in COMPS: c.pop('t0', None); c.pop('dur', None)

MAIN = []
for sc in SC:
    for x in sc['layers']: x.pop('_p', None); snap_all(x)
    ws = [win_of(x, 0, DUR) for x in sc['layers'] if x['k'] not in PASSIVE]
    ws = [w for w in ws if w]
    t0, t1 = min(min(w[0] for w in ws), sc['nom'][0]), max(max(w[1] for w in ws), sc['nom'][1])
    dur = round(t1 - t0, 4)
    for x in sc['layers']:
        if x['k'] in PASSIVE: x['_w'] = (t0, t1)
    aud = {'k': 'audio', 'n': 'VO  (original audio, this scene only)', '_w': sc['nom']}
    layers = localize([aud] + sc['layers'], t0, dur, sc['name'])
    name_layers(layers)
    COMPS.append({'name': sc['name'], 'layers': layers, 't0': t0, 'dur': dur, 'scene': True})
    MAIN.append({'k': 'comp', 'ref': sc['name'], 'n': sc['name'].split('  ')[0], 'op': 100, 'stt': t0, 'inp': t0, 'outp': t1})
    print(f'{sc["name"]:52s} {t0:7.3f} → {t1:7.3f}  ({dur:.3f}s)  audio {sc["nom"][0]:.3f}–{sc["nom"][1]:.3f}  layers {len(layers)}')
MAIN.reverse()   # S01 ends up as the top layer; an exiting scene always sits above the one it hands over to

unused = [c['name'] for c in COMPS if 'dur' not in c]
assert not unused, unused
for c in COMPS:
    if not c.get('scene'): print(f'   precomp {c["name"]:24s} {c["t0"]:7.3f} +{c["dur"]:.3f}s  layers {len(c["layers"])}')
print('\n'.join(WARN) or 'no warnings')
DATA = {'dur': DUR, 'comps': [{'name': c['name'], 'dur': c['dur'], 'scene': bool(c.get('scene')), 'layers': c['layers']} for c in COMPS], 'main': MAIN}
lib = open(os.path.join(HERE, 'ae_lib.jsx')).read()
out = lib.replace('/*__DATA__*/', 'var DATA = ' + json.dumps(DATA, ensure_ascii=True, separators=(',', ':')) + ';')
dst = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'Build_Attorney_Ad.jsx')
open(dst, 'w').write(out)
print('comps', len(COMPS), 'layers total', sum(len(c['layers']) for c in COMPS) + len(MAIN), 'bytes', len(out))
