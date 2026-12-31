"""Turn export.json (+ cut list) into a self-contained After Effects ExtendScript that rebuilds the edit."""
import json, math, re, sys, collections

D = json.load(open('aeexport/export.json'))
CUTS = json.load(open('cuts.json'))
OUT = sys.argv[1]
CHECK = len(sys.argv) > 2 and sys.argv[2] == 'check'

FONTS = {('Inter', 400): 'Inter-Regular', ('Inter', 500): 'Inter-Medium', ('Inter', 600): 'Inter-SemiBold', ('Inter', 650): 'Inter-Bold',
         ('Inter', 700): 'Inter-Bold', ('Inter', 800): 'Inter-ExtraBold', ('Inter', 900): 'Inter-Black',
         ('Archivo', 600): 'Archivo-SemiBold', ('Archivo', 700): 'Archivo-Bold', ('Archivo', 800): 'Archivo-ExtraBold', ('Archivo', 900): 'Archivo-Black'}
V = json.load(open('aeexport/visibility.json'))     # frame ranges where each layer is actually seen
FPS = 30
def fr(t): return int(math.ceil(t * FPS - 1e-6))   # first frame at/after t (cuts land on this frame)
# scenes = one visual idea each; boundaries sit on the footage cuts
SC_T = [0, 4.88, 11.48, 12.44, 15.16, 21.52, 22.76, 24.2, 31.2, 35.88, 39.68, 42.64, 45.0]
SCENE_NAMES = ['Hook', 'Funding', 'Collaboration', 'Pitch deck', 'Old tools - bottleneck', 'Problem', 'Solution', 'Cloud platform - real-time',
               'Remote work', 'Pivotal tool', 'Freemium', 'Adoption']
SCENES = [(SC_T[i], 'S%02d' % (i + 1)) for i in range(len(SCENE_NAMES))]

def scene_of(t):
    c = 'S01'
    for t0, n in SCENES:
        if t + 0.05 >= t0: c = n
    return c

def isKF(v): return isinstance(v, list) and v and isinstance(v[0], list)
def r2(v): return round(v, 2) if isinstance(v, float) else v
def mapv(v, f):
    if isKF(v): return [[k[0], f(k[1])] + k[2:] for k in v]
    return f(v)

# ---------- svg path -> AE shape ----------
def parse_path(d):
    toks = re.findall(r'[MLCSQHVZmlcsqhvz]|-?\d*\.?\d+(?:e-?\d+)?', d)
    i = 0; cmd = None; cur = (0, 0); start = (0, 0); prev_c2 = None
    subs = []; segs = None
    def num():
        nonlocal i; v = float(toks[i]); i += 1; return v
    while i < len(toks):
        if re.match(r'[A-Za-z]', toks[i]): cmd = toks[i]; i += 1
        if cmd == 'M':
            cur = (num(), num()); start = cur; segs = {'pts': [cur], 'out': [(0, 0)], 'in': [(0, 0)], 'closed': False}; subs.append(segs); cmd = 'L'; prev_c2 = None
        elif cmd == 'L':
            p = (num(), num()); segs['pts'].append(p); segs['in'].append((0, 0)); segs['out'].append((0, 0)); cur = p; prev_c2 = None
        elif cmd in 'CSQ':
            if cmd == 'C': c1 = (num(), num()); c2 = (num(), num()); p = (num(), num())
            elif cmd == 'S':
                c1 = (2 * cur[0] - prev_c2[0], 2 * cur[1] - prev_c2[1]) if prev_c2 else cur; c2 = (num(), num()); p = (num(), num())
            else:
                q = (num(), num()); p = (num(), num())
                c1 = (cur[0] + 2 / 3 * (q[0] - cur[0]), cur[1] + 2 / 3 * (q[1] - cur[1])); c2 = (p[0] + 2 / 3 * (q[0] - p[0]), p[1] + 2 / 3 * (q[1] - p[1]))
            segs['out'][-1] = (c1[0] - cur[0], c1[1] - cur[1])
            segs['pts'].append(p); segs['in'].append((c2[0] - p[0], c2[1] - p[1])); segs['out'].append((0, 0))
            prev_c2 = c2; cur = p
        elif cmd in 'Zz': segs['closed'] = True; cmd = None
        else: raise ValueError('unsupported ' + str(cmd))
    return [{'v': [[r2(a), r2(b)] for a, b in s['pts']], 'i': [[r2(a), r2(b)] for a, b in s['in']], 'o': [[r2(a), r2(b)] for a, b in s['out']], 'c': s['closed']} for s in subs]

# ---------- prims ----------
def fx_from_shadows(shadows):
    """box/text shadows -> list of effect descriptors"""
    fx = []
    for s in shadows:
        c = s['c']; white = c[0] > 230 and c[1] > 230 and c[2] > 230
        if s['x'] == 0 and s['y'] == 0:
            if white: fx.append({'t': 'halo', 'c': c[:3], 'a': c[3], 'soft': s['b'] * 1.6})
            elif s['b'] >= 28: fx.append({'t': 'glow', 'c': c[:3], 'a': c[3], 'soft': s['b']})
            else: fx.append({'t': 'shadow', 'c': c[:3], 'a': c[3], 'dist': 0, 'soft': s['b'] * 1.6})
        else:
            fx.append({'t': 'shadow', 'c': c[:3], 'a': c[3], 'dist': math.hypot(s['x'], s['y']), 'dir': 180 if s['y'] >= 0 else 0, 'soft': s['b'] * 1.2})
    # keep it light: at most one drop shadow + one glow per layer
    out = []; seen = set()
    for f in fx:
        if f['t'] in seen: continue
        seen.add(f['t']); out.append(f)
    return out

def conv_prim(p):
    t = p['type']
    if t == 'text':
        font = FONTS.get((p['family'], p['weight'])) or FONTS[(p['family'], min([w for f, w in FONTS if f == p['family']], key=lambda w: abs(w - p['weight'])))]
        bx = p['x'] + p['w'] / 2 if p['align'] == 'center' else p['x']
        return {'t': 'text', 'txt': p['text'], 'font': font, 'size': r2(p['size']), 'col': p['color'][:3], 'alpha': p['color'][3], 'trk': round(p['ls'] * 1000),
                'al': p['align'], 'ref': [r2(bx), r2(p['base'])], 'fx': fx_from_shadows(p['shadows']), 'num': p.get('num', False), 't0': p.get('t0')}
    if t == 'image':
        return {'t': 'img', 'id': p['id'], 'ref': [r2(p['x']), r2(p['y'])], 'w': p['w'], 'h': p['h']}
    if t == 'path':
        return {'t': 'path', 'subs': parse_path(p['d']), 'off': [r2(p['x']), r2(p['y'])], 'col': p['stroke'][:3], 'alpha': p['stroke'][3], 'sw': p['sw'],
                'cap': p['cap'], 'trim': p['trim'], 'ref': [0, 0]}
    if t == 'rect':
        g = None
        if p['grad'] and len(p['grad']['stops']) >= 2:
            a = math.radians(p['grad']['angle']); dx, dy = math.sin(a), -math.cos(a)
            g = {'c1': p['grad']['stops'][0][:3], 'c2': p['grad']['stops'][-1][:3], 's': [0.5 - dx / 2, 0.5 - dy / 2], 'e': [0.5 + dx / 2, 0.5 + dy / 2]}
        return {'t': 'rect', 'own': p['own'], 'x': r2(p['x']), 'y': r2(p['y']), 'w': r2(p['w']), 'h': r2(p['h']), 'rad': r2(p['rad']),
                'fill': p['bg'], 'grad': g, 'bd': ({'w': p['border']['w'], 'c': p['border']['c'][:3], 'a': p['border']['c'][3], 'dash': p['border']['dashed']} if p['border'] else None),
                'fx': fx_from_shadows(p['shadows']), 'glass': p['glass'], 'dots': p['dots'], 'blob': p['blob'], 'blur': p['blur'], 'ref': [0, 0]}
    raise ValueError(t)

# ---------- layer tree ----------
L = D['layers']
for l in L: l['kids'] = []
for l in L:
    if l['parent'] is not None: L[l['parent']]['kids'].append(l['i'])

def label(l):
    for p in l['prims']:
        if p['type'] == 'text': return p['text'][:28]
    for k in l['kids']:
        s = label(L[k])
        if s: return s
    return ''

def eff_in(l):
    while l['tin'] < 0 and l['parent'] is not None: l = L[l['parent']]
    return max(0, l['tin'])

def props(l):
    P = l['P']; o = {}
    if 'x' in P: o['x'] = P['x']
    if 'y' in P: o['y'] = P['y']
    s = P.get('s', 1); sx = P.get('sx', 1); sy = P.get('sy', 1)
    if isKF(s): o['sc'] = mapv(s, lambda v: [r2(v * 100 * (sx if not isKF(sx) else 1)), r2(v * 100 * (sy if not isKF(sy) else 1))])
    elif isKF(sx): o['sc'] = mapv(sx, lambda v: [r2(v * 100 * s), r2(100 * s)])
    elif isKF(sy): o['sc'] = mapv(sy, lambda v: [r2(100 * s), r2(v * 100 * s)])
    elif s != 1 or sx != 1 or sy != 1: o['sc'] = [s * sx * 100, s * sy * 100]
    if 'r' in P: o['rot'] = P['r']
    if 'o' in P: o['op'] = mapv(P['o'], lambda v: r2(v * 100))
    if 'blur' in P and (isKF(P['blur']) or P['blur'] > 0): o['blur'] = mapv(P['blur'], lambda v: r2(v * 2.2))
    for k in ('w', 'h', 'rad', 'bg'):
        if k in P and isKF(P[k]): o[k] = P[k]
    if 'ls' in P and isKF(P['ls']): o['ls'] = mapv(P['ls'], lambda v: round(v * 1000))
    if 'trim' in P and isKF(P['trim']): o['trim'] = mapv(P['trim'], lambda v: r2(v * 100))
    if 'num' in P and isKF(P['num']):
        a, b = P['num'][0][1], P['num'][-1][1]
        o['num'] = {'k': [[P['num'][0][0], 0] + P['num'][0][2:], [P['num'][-1][0], 100]], 'a': a, 'b': b, 'kind': l['numKind']}
    return o

NID = [0]
NAMES = {82: 'Cutaway - old tools (dot canvas)', 102: 'Cutaway - cloud platform (dot canvas)', 141: 'Cutaway - pricing (tile morphs to full screen)',
         147: 'Adoption card', 0: 'Figma file pill (3 editing now)', 4: 'Selection box 900 x 250', 5: 'Glass panel',
         134: 'Remote work growth chart card', 98: 'Real-time collaboration toggle', 7: 'Funding raised card', 10: 'One single problem pill',
         11: 'Design teams worldwide map', 139: 'Figma tile (pen icon)', 77: 'Star close-up frame'}
def main_scene(fa, fb):
    best, code = -1, 'S01'
    for i, (t0, c) in enumerate(SCENES):
        f0, f1 = fr(t0), fr(SC_T[i + 1]); ov = min(fb, f1) - max(fa, f0)
        if ov > best: best, code = ov, c
    return code
def node(l, top=False, pa=None):
    vis = V['layers'][l['i']]
    if not vis: return None
    fa, fb = vis[0], vis[1]
    if pa: fa, fb = max(fa, pa[0]), min(fb, pa[1])
    if fb <= fa: return None
    prims = [conv_prim(p) for p in l['prims']]
    if 'ls' in l['P'] and isKF(l['P']['ls']):
        for p in prims:
            if p['t'] == 'text': p['trk'] = 0
    kids = [node(L[k], pa=(fa, fb)) for k in l['kids']]
    kids = [k for k in kids if k]
    cnt = collections.Counter(k['n'] for k in kids); seen = collections.Counter()
    for k in kids:
        if cnt[k['n']] > 1: seen[k['n']] += 1; k['n'] = '%s %02d' % (k['n'], seen[k['n']])
    if not prims and not kids: return None
    allpaths = prims and all(p['t'] == 'path' for p in prims)
    kind = 'leaf' if (not kids and (len(prims) == 1 or allpaths)) else 'pre'
    pad = 0 if (l['ovf'] or l['w'] >= 1000) else 160
    sc = main_scene(fa, fb)
    lab = NAMES.get(l['i']) or label(l)
    cls = l['cls'].replace('solid', '').replace('row', '').strip()
    nm = f"{sc} {lab or cls or ('Group' if kind == 'pre' else prims[0]['t'].capitalize())}".strip()
    NID[0] += 1
    if CHECK: nm += ' #%d' % (NID[0])
    return {'id': NID[0], 'n': nm, 'k': kind, 'fa': fa, 'fb': fb, 'o': [r2(l['w'] * l['ax'] / 100), r2(l['h'] * l['ay'] / 100)], 'w': l['w'], 'h': l['h'],
            'pad': pad, 'ovf': l['ovf'], 'glass': any(p['t'] == 'rect' and p['own'] and p['glass'] for p in prims), 'pr': props(l), 'prims': prims, 'kids': kids}

tops = []; caps = []
for l in L:
    if l['parent'] is not None: continue
    if l['isCap']:
        # flatten words to absolute stage coords
        ox, oy = l['w'] * l['ax'] / 100, l['h'] * l['ay'] / 100
        x, y = l['P']['x'], l['P']['y']
        for j, p in enumerate(l['prims']):
            c = conv_prim(p)
            c['ref'] = [r2(x - ox + c['ref'][0]), r2(y - oy + c['ref'][1])]
            w = V['words'].get('%d:%d' % (l['i'], j))
            if not w: continue
            c['fa'], c['fb'] = w[0], w[1]
            caps.append(c)
        if not any(t.get('caps') for t in tops): tops.append({'caps': True})
        continue
    n = node(l, True)
    if n: tops.append(n)

SEG = [[0,4.88,1.00,1.06,540,760],[4.88,11.48,1.14,1.17,540,700],[11.48,12.44,1.86,1.72,680,1350,-140,-390],[12.44,15.16,1.00,1.04,540,800],[15.16,21.52,1,1,540,960],[21.52,22.76,1.20,1.23,540,640],[22.76,24.20,1.00,1.03,540,800],[24.20,31.20,1,1,540,960],[31.20,35.88,1.05,1.10,540,760],[35.88,39.68,1.16,1.21,540,700],[39.68,42.64,1,1,540,960],[42.64,45.0,1.00,1.05,540,800]]
FOOTY = [[0,0],[24.0,0,'io'],[24.36,-1300],[31.19,-1300,'hold'],[31.2,0]]
FOOTB = [[0,0],[24.0,0,'io'],[24.36,10],[31.19,10,'hold'],[31.2,0],[39.5,0,'in'],[39.7,6],[42.63,6,'hold'],[42.64,0]]
def sub(K, a, b):
    """only the keys that shape the curve inside [a,b] (seconds)"""
    i = max([k for k in range(len(K)) if K[k][0] <= a] or [0]); j = min([k for k in range(len(K)) if K[k][0] >= b] or [len(K) - 1])
    S = K[i:j + 1]
    if all(k[1] == S[0][1] for k in S): return S[0][1]
    return [list(k) for k in S]
# visible footage frames -> runs
ff = set(V['footGaps']); runs = []; cur = None
for f in range(1350):
    if f in ff: cur = cur or [f, f]; cur[1] = f + 1
    elif cur: runs.append(cur); cur = None
if cur: runs.append(cur)
clips = []; t = 0.0
for ci, (a, b) in enumerate(CUTS):
    d = b - a; t0, t1 = t, t + d; t += d
    sg = [g for g in SEG if t0 + 0.001 >= g[0] and t0 < g[1]][-1]
    for ra, rb in runs:
        fa, fb = max(ra, fr(t0)), min(rb, fr(t1))
        if fb <= fa: continue
        ox, oy, tx, ty = sg[4], sg[5], (sg[6] if len(sg) > 6 else 0), (sg[7] if len(sg) > 7 else 0)
        k0, k1 = max(t0, sg[0]), min(t1, sg[1])
        u0, u1 = (k0 - sg[0]) / (sg[1] - sg[0]), (k1 - sg[0]) / (sg[1] - sg[0])
        s0, s1 = sg[2] + (sg[3] - sg[2]) * u0, sg[2] + (sg[3] - sg[2]) * u1
        sc = [[round(k0, 3), [r2(s0 * 100)] * 2, 'soft'], [round(k1, 3), [r2(s1 * 100)] * 2]] if abs(s1 - s0) > 1e-4 else [r2(s0 * 100)] * 2
        y = sub(FOOTY, fa / FPS, fb / FPS); y = mapv(y, lambda v: r2(oy + ty + v))
        bl = sub(FOOTB, fa / FPS, fb / FPS); bl = mapv(bl, lambda v: r2(v * 2.2 / s0))
        clips.append({'n': ci + 1, 'src': a, 't0': round(t0, 4), 'fa': fa, 'fb': fb, 'an': [ox, oy], 'x': ox + tx, 'y': y, 'sc': sc, 'bl': bl})
scenes = []
for i, nm in enumerate(SCENE_NAMES):
    scenes.append({'c': 'S%02d' % (i + 1), 'n': nm, 'f0': fr(SC_T[i]), 'f1': fr(SC_T[i + 1])})
DATA = {'tops': tops, 'caps': caps, 'clips': clips, 'images': [im['id'] for im in D['images']], 'scenes': scenes}

tpl = open('builder_template.jsx').read()
js = tpl.replace('/*__DATA__*/', 'var DATA = ' + json.dumps(DATA, separators=(',', ':')) + ';')
open(OUT, 'w').write(js)

def count(n):
    if not n or n.get('caps'): return (0, 0)
    c, l = (1 if n['k'] == 'pre' else 0), (1 if n['k'] == 'leaf' else len(n['prims']))
    for k in n['kids']:
        a, b = count(k); c += a; l += b
    return c, l
cs = [count(n) for n in tops]
for sc in scenes:
    ins = [n['n'] for n in tops if not n.get('caps') and n['fa'] < sc['f1'] and n['fb'] > sc['f0']]
    cl = [c['n'] for c in clips if c['fa'] < sc['f1'] and c['fb'] > sc['f0']]
    print(sc['c'], sc['n'].ljust(28), '%.2f-%.2f' % (sc['f0'] / FPS, sc['f1'] / FPS), 'cuts', cl, 'graphics', len(ins), [x for x in ins if not x.startswith(sc['c'])])
print('top layers', len(tops), 'precomps', sum(a for a, b in cs), 'inner layers', sum(b for a, b in cs), 'caption words', len(caps), 'bytes', len(js))
