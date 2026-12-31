"""Compare the flattened (mock-built) AE timeline against the source data: windows + absolute key times."""
import json, re, sys, collections
FPS = 30
js = open(sys.argv[1] if len(sys.argv) > 1 else 'Build_Figma_Edit.jsx').read()
D = json.loads(re.search(r'var DATA = (\{.*?\});\n', js).group(1))
F = json.load(open('aeexport/flat.json'))
import math
snap = lambda t: round(math.floor(t * FPS + 0.5) / FPS, 4)
def isKF(v): return isinstance(v, list) and v and isinstance(v[0], list) and len(v[0]) >= 2 and isinstance(v[0][0], (int, float))
def ktimes(pr, keys):
    s = set()
    for k in keys:
        v = pr.get(k)
        if k == 'num' and v: v = v['k']
        if isKF(v): s |= {snap(x[0]) for x in v}
    return s
def base(nm):
    m = re.search(r'#\d+', nm)
    return m.group(0) if m else re.sub(r' \((cont\.|enters early)\)$', '', re.sub(r'^S\d\d ', '', nm))
def union(ws):
    ws = sorted(ws); out = []
    for a, b in ws:
        if out and a <= out[-1][1] + 1e-4: out[-1][1] = max(out[-1][1], b)
        else: out.append([a, b])
    return [[round(a, 3), round(b, 3)] for a, b in out]
by = collections.defaultdict(list)
for l in F['layers']: by[(l['comp'], base(l['name']))].append(l)
bad = []; n_ok = 0
def lkeys(ls, skip=()):
    s = set()
    for l in ls:
        for p, t in l['keys'].items():
            if any(x in p for x in skip): continue
            s |= {round(x, 4) for x in t}
    return s
def check(n, comps):
    global n_ok
    ls = [l for c in comps for l in by.get((c, base(n['n'])), []) if '[glass' not in l['name']]
    if not ls: bad.append(('missing', n['n'], comps[:2])); return
    w = union([(l['a'], l['b']) for l in ls]); exp = [[round(n['fa'] / FPS, 3), round(n['fb'] / FPS, 3)]]
    if w != exp: bad.append(('window', n['n'], w, exp))
    ex = ktimes(n['pr'], [k for k in n['pr'] if n['k'] == 'leaf' or k not in ('w', 'h', 'rad', 'bg', 'num')])
    got = lkeys(ls)
    if got != ex: bad.append(('keys', n['n'], sorted(got), sorted(ex)))
    else: n_ok += 1
    if n['k'] == 'pre':
        own = [p for p in n['prims'] if p['t'] == 'rect' and p['own']]
        if own and any(isKF(n['pr'].get(k)) for k in ('w', 'h', 'rad', 'bg')):
            cl = [l for l in by.get((n['n'], 'Card'), [])]
            g2, e2 = lkeys(cl), ktimes(n['pr'], ('w', 'h', 'rad', 'bg'))
            if g2 != e2: bad.append(('card keys', n['n'], sorted(g2), sorted(e2)))
        if 'num' in n['pr']:
            g3 = lkeys([l for l in F['layers'] if l['comp'] == n['n']])
            if not ktimes(n['pr'], ('num',)) <= g3: bad.append(('inner counter', n['n']))
        for k in n['kids']:
            if k: check(k, [n['n']])
scomps = [l['name'] for l in F['layers'] if l['path'] == 'MAIN']
for n in D['tops']:
    if not n.get('caps'): check(n, scomps)
# scenes in main
for sc in D['scenes']:
    l = [x for x in F['layers'] if x['path'] == 'MAIN' and x['name'].startswith(sc['c'])][0]
    if [round(l['a'], 3), round(l['b'], 3)] != [round(sc['f0'] / FPS, 3), round(sc['f1'] / FPS, 3)]: bad.append(('scene', sc['c'], l['a'], l['b']))
# captions
cw = [l for l in F['layers'] if 'Captions' in l['comp']]
for c in D['caps']:
    ls = [l for l in cw if l['name'] == c['txt'] and snap(c['t0']) in lkeys([l])]
    w = union([(l['a'], l['b']) for l in ls])
    if w != [[round(c['fa'] / FPS, 3), round(c['fb'] / FPS, 3)]]: bad.append(('caption', c['txt'], w, c['fa'] / FPS, c['fb'] / FPS))
    if lkeys(ls) != {snap(c['t0']), snap(c['t0'] + 0.2)}: bad.append(('caption keys', c['txt'], sorted(lkeys(ls))))
# footage
for c in D['clips']:
    ls = [l for l in F['layers'] if re.search(r'cut %02d ' % c['n'], l['name'])]
    w = union([(l['a'], l['b']) for l in ls])
    if w != [[round(c['fa'] / FPS, 3), round(c['fb'] / FPS, 3)]]: bad.append(('cut window', c['n'], w))
    for l in ls:
        if abs(l['st'] - (c['t0'] - c['src'])) > 1e-6: bad.append(('cut sync', c['n'], l['st'], c['t0'] - c['src']))
    ex = ktimes({'y': c['y'], 'b': c['bl'], 's': c['sc']}, 'ysb')
    if lkeys(ls) != ex: bad.append(('cut keys', c['n'], sorted(lkeys(ls)), sorted(ex)))
# voice
vs = [l for l in F['layers'] if 'VOICE' in l['name']]
if union([(l['a'], l['b']) for l in vs]) != [[0, 45.0]] or any(abs(l['st']) > 1e-6 for l in vs): bad.append(('voice', union([(l['a'], l['b']) for l in vs])))
print('nodes ok', n_ok, 'captions', len(D['caps']), 'clips', len(D['clips']), 'voice layers', len(vs), '| problems', len(bad))
for b in bad[:25]: print(' ', b)
