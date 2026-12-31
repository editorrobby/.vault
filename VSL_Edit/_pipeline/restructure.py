"""Turn the approved flat timeline (spec.json) into a scene-based project (spec_scenes.json):
MAIN -> one precomp per scene (each with its own footage + audio) -> element precomps.
Every layer is trimmed to the time it is actually on screen; all times are scene-relative."""
import json, copy, re
S = '/tmp/claude-0/s/158348601118/scratchpad'
FPS = 30
spec = json.load(open(S + '/build/spec.json'))
C = spec['comps']
MAINL = C['MAIN']['layers']
W, H = 1080, 1920

def f(t): return round(t * FPS) / FPS

def shift(obj, dt):
    """Shift every time in a layer (in/out/start + keyframes) by dt. Nested comps are untouched."""
    if isinstance(obj, dict):
        out = {}
        for k, v in obj.items():
            if k in ('in', 'out') and isinstance(v, (int, float)):
                out[k] = f(v + dt)
            elif k == 'start' and isinstance(v, (int, float)):
                out[k] = round(v + dt, 6)   # exact: keeps source frames + audio in sync
            elif k == 'k' and isinstance(v, list):
                out[k] = [[f(t + dt), val, e] for t, val, e in v]
            else:
                out[k] = shift(v, dt)
        return out
    if isinstance(obj, list):
        return [shift(x, dt) for x in obj]
    return obj

def K(*keys): return {'k': [[f(t), v, e] for t, v, e in keys]}

def by_name(name):
    return next(l for l in MAINL if l['name'] == name)

def trim_comp(cid, dur):
    """Element precomp: duration = what is seen; clip inner layers to it."""
    c = C[cid]
    c['dur'] = f(dur)
    keep = []
    for L in c['layers']:
        if L['in'] >= c['dur'] - 1e-6:
            continue
        L['out'] = min(L['out'], c['dur'])
        keep.append(L)
    c['layers'] = keep

# ------------------------------------------------------------------ footage (cut list) per scene
EDIT = {l['name'][:4].strip(): l for l in C['EDIT']['layers']}   # S01..S05a/b
src_in = {k: l['src_in'] for k, l in EDIT.items()}
names = {k: l['name'] for k, l in EDIT.items()}
WIDE_POS, PUNCH_POS = [558, 960], [567, 900]

def footage(key, t0, t1, pos, scale, blur=None):
    t0, t1 = f(t0), f(t1)
    s_in = EDIT[key]['src_in'] if key != 'S05b' else EDIT['S05b']['src_in']
    L = dict(type='footage', name='FOOTAGE ' + names[key], src='MAIN', src_in=s_in,
             start=round(t0 - s_in, 6), **{'in': t0, 'out': t1}, audio=True,
             tr=dict(anchor=[360, 640], position=pos, scale=K(*[(t, [v, v], e) for t, v, e in scale])), fx=[])
    if blur:
        L['fx'].append(dict(type='blur', repeat=True, blurriness=K(*blur)))
    return L

E = {k: (l['in'], l['out']) for k, l in EDIT.items()}
FOOT = {
    'S01': footage('S01', 0, E['S01'][1], PUNCH_POS, [(0, 205.2, 'out'), (.45, 180.4, 'lin'), (E['S01'][1], 186, 'lin')],
                   blur=[(0, 40, 'out'), (.45, 0, 'lin')]),
    'S02': footage('S02', *E['S02'], WIDE_POS, [(E['S02'][0], 155, 'lin'), (7.56, 156.7, 'in'), (7.76, 175.9, 'lin')],
                   blur=[(7.56, 0, 'in'), (7.76, 60, 'lin')]),
    'S03': footage('S03', *E['S03'], PUNCH_POS, [(9.98, 201.8, 'out'), (10.24, 180.9, 'lin'), (E['S03'][1], 186, 'lin')],
                   blur=[(9.98, 60, 'out'), (10.24, 0, 'lin')]),
    'S04': footage('S04', *E['S04'], WIDE_POS, [(E['S04'][0], 155, 'lin'), (E['S04'][1], 160, 'lin')]),
    'S05a': footage('S05a', *E['S05a'], PUNCH_POS, [(E['S05a'][0], 180, 'lin'), (E['S05a'][1], 186, 'lin')]),
    'S05b': footage('S05b', E['S05b'][0], 26.50, WIDE_POS, [(E['S05b'][0], 155, 'lin'), (26.22, 159.8, 'in'), (26.42, 175.8, 'lin')],
                    blur=[(26.22, 0, 'in'), (26.42, 60, 'lin')]),
}

# growth card: end its exit on the scene cut (13.10) instead of 13.12
g = by_name('CARD_Growth')

def caps(a, b):
    return [l for l in MAINL if re.match(r'CAP(\d\d)', l['name']) and a <= int(l['name'][3:5]) <= b]

# ------------------------------------------------------------------ scenes (absolute start, end)
SCENES = [
    ('SC01', 'SC01_Hook_OnlineBusiness', 0, E['S01'][1],
     [FOOT['S01'], by_name('CARD_Browser')] + caps(1, 4) + [by_name('TITLE pill'), by_name('TITLE line1'), by_name('TITLE line2')]),
    ('SC02', 'SC02_Topic_VSLs', E['S02'][0], 10.24,
     [FOOT['S02']] + caps(5, 5) + [by_name('FS_VSL_Fullscreen')]),
    ('SC03', 'SC03_Proof_OurSuccess', E['S03'][0], E['S03'][1],
     [FOOT['S03'], g] + caps(6, 8)),
    ('SC04', 'SC04_OneFormat_TheVSL', E['S04'][0], 19.46,
     [FOOT['S04'], by_name('CARD_VSL_Player')] + caps(9, 11)),
    ('SC05', 'SC05_Definition_PainPoints', E['S05a'][0], 26.50,
     [FOOT['S05a'], FOOT['S05b'], by_name('CARD_Checklist')] + caps(12, 18)),
]

new = {}
# element precomps (trimmed to what is seen), renamed with their scene
ELEM = {'CARD_BROWSER': ('SC01_CARD_Browser', 'CARD_Browser'), 'FS_VSL': ('SC02_FS_VSL_Fullscreen', 'FS_VSL_Fullscreen'),
        'CARD_GROWTH': ('SC03_CARD_Growth', 'CARD_Growth'), 'CARD_PLAYER': ('SC04_CARD_VSL_Player', 'CARD_VSL_Player'),
        'CARD_CHECK': ('SC05_CARD_Checklist', 'CARD_Checklist')}
for cid, (nm, lname) in ELEM.items():
    L = by_name(lname) if lname != 'CARD_Growth' else g
    trim_comp(cid, L['out'] - L['in'])
    c = C[cid]; c['name'] = nm; c['folder'] = 'elements'
    new[cid] = c

main_layers = []
for sid, nm, a, b, layers in SCENES:
    a = f(a)
    b = f(max(b, max(L['out'] for L in layers)))   # scene lasts until its last visible element
    lay = []
    for L in layers:
        L2 = shift(copy.deepcopy(L), -a)
        L2['in'] = max(0, L2['in']); L2['out'] = min(L2['out'], f(b - a))
        lay.append(L2)
    new[sid] = dict(name=nm, w=W, h=H, dur=f(b - a), layers=lay, folder='scenes')
    main_layers.append(dict(type='precomp', name=nm, comp=sid, start=a, **{'in': a, 'out': b},
                            tr=dict(anchor=[540, 960], position=[540, 960]), fx=[]))

# outro scene = old FS_END contents; its fade/scale-in stays on the scene layer in MAIN
fe = by_name('FS_END_Outro')
C['FS_END']['name'] = 'SC06_Outro_VSL'; C['FS_END']['folder'] = 'scenes'
trim_comp('FS_END', fe['out'] - fe['in'])
new['SC06'] = C['FS_END']
sc06 = copy.deepcopy(fe); sc06['name'] = 'SC06_Outro_VSL'; sc06['comp'] = 'SC06'
main_layers.append(sc06)

# stacking (bottom -> top): an earlier scene sits above the next one where its graphics overhang the cut
order = ['SC05', 'SC04', 'SC03', 'SC02', 'SC01', 'SC06']
main_layers = sorted(main_layers, key=lambda l: order.index(l['comp']))
new['MAIN'] = dict(name='VSL_Reel_MAIN', w=W, h=H, dur=C['MAIN']['dur'], layers=main_layers, folder='main')

# dependency order for building: elements -> scenes -> main
# every layer starts on its first visible frame (no hidden head)
for c in new.values():
    for L in c['layers']:
        heads = []
        op = L.get('tr', {}).get('opacity')
        if isinstance(op, dict) and op['k'][0][1] == 0: heads.append(op['k'][0][0])
        sc = L.get('tr', {}).get('scale')
        if isinstance(sc, dict) and 0 in sc['k'][0][1]: heads.append(sc['k'][0][0])
        if L['type'] == 'shape':
            tes = [g.get('trimEnd') for g in L['groups']]
            if all(isinstance(t, dict) and t['k'][0][1] == 0 for t in tes): heads.append(max(t['k'][0][0] for t in tes))
        if heads and max(heads) > L['in']:
            L['in'] = max(heads)
spec2 = dict(spec)
spec2['comps'] = {k: new[k] for k in list(ELEM) + ['SC01', 'SC02', 'SC03', 'SC04', 'SC05', 'SC06', 'MAIN']}
json.dump(spec2, open(S + '/build/spec_scenes.json', 'w'), indent=1)

# report
for k, c in spec2['comps'].items():
    print(f"{c['name']:30s} dur {c['dur']:6.3f}s  layers {len(c['layers'])}")
    for L in c['layers']:
        if L['out'] > c['dur'] + 1e-6 or L['in'] < -1e-6:
            print('   !! out of range', L['name'], L['in'], L['out'])
