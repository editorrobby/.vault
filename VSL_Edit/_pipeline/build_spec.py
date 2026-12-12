import json, sys, os
sys.path.insert(0, os.path.dirname(__file__))
import engine

S = '/tmp/claude-0/s/158348601118/scratchpad'
FPS = 30
W, H = 1080, 1920
DUR = 28.5

FONTS = {
    'sans_xb': dict(file=S + '/fonts/InterTight-ExtraBold.ttf', ps='InterTight-ExtraBold', label='Inter Tight ExtraBold'),
    'sans_md': dict(file=S + '/fonts/InterTight-Medium.ttf', ps='InterTight-Medium', label='Inter Tight Medium'),
    'serif_it': dict(file=S + '/fonts/InstrumentSerif-Italic.ttf', ps='InstrumentSerif-Italic', label='Instrument Serif Italic'),
}
engine.load_fonts(FONTS)

# palette sampled from the beach footage
NAVY = '#0E1320'    # sweater
PINE = '#1E2B24'    # tree line
SAND = '#EEE9E1'    # sand (cards)
CREAM = '#F5F1EA'   # caption white
TEAL = '#9CCBC3'    # sea (accent on dark)
TEAL_D = '#3E766D'  # sea, deep (accent on light)
TAN = '#A88F6A'     # rock / cap
STONE = '#D9D2C6'   # card details
GREY = '#857E73'

def f(t):  # snap to frame
    return round(t * FPS) / FPS

def K(*keys):
    return {'k': [[f(t), v, e] for t, v, e in keys]}

def text_layer(name, txt, font, size, col, pos, tin, tout, tracking=0, maxw=None,
               reveal=None, fx=None, scale=None, opacity=None, position=None, align='center'):
    while maxw and engine.text_rect(dict(text=txt, font=font, size=size, tracking=tracking))['width'] > maxw:
        size -= 2
    r = engine.text_rect(dict(text=txt, font=font, size=size, tracking=tracking))
    anchor = [r['left'] + r['width'] / 2, r['top'] + r['height'] / 2]
    p = list(pos)
    if align == 'left':     # pos given as left edge x, centre y
        p = [pos[0] + r['width'] / 2, pos[1]]
    tr = dict(anchor=anchor, position=position or p)
    if scale is not None: tr['scale'] = scale
    if opacity is not None: tr['opacity'] = opacity
    L = dict(type='text', name=name, text=txt, font=font, size=size, tracking=tracking,
             color=col, in_=0, tr=tr, fx=fx or [], width=r['width'])
    L['in'], L['out'] = f(tin), f(tout)
    del L['in_']
    if reveal: L['reveal'] = reveal
    L['align'] = align
    return L

def shape_layer(name, groups, tin, tout, anchor=(0, 0), position=(0, 0), scale=None, opacity=None, fx=None, parent=None):
    tr = dict(anchor=list(anchor), position=list(position) if not isinstance(position, dict) else position)
    if scale is not None: tr['scale'] = scale
    if opacity is not None: tr['opacity'] = opacity
    L = dict(type='shape', name=name, groups=groups, tr=tr, fx=fx or [])
    L['in'], L['out'] = f(tin), f(tout)
    if parent: L['parent'] = parent
    return L

def precomp_layer(name, cid, comps, tin, tout, position, scale=None, opacity=None, fx=None, start=None):
    c = comps[cid]
    tr = dict(anchor=[c['w'] / 2, c['h'] / 2], position=position)
    if scale is not None: tr['scale'] = scale
    if opacity is not None: tr['opacity'] = opacity
    return dict(type='precomp', name=name, comp=cid, start=f(tin if start is None else start),
                **{'in': f(tin), 'out': f(tout)}, tr=tr, fx=fx or [])

GLOW = lambda inten=0.45, rad=46: dict(type='glow', intensity=inten, radius=rad)
SHADOW_TXT = dict(type='shadow', color=NAVY, opacity=72, distance=0, direction=180, softness=46)
SHADOW_CARD = dict(type='shadow', color=NAVY, opacity=38, distance=18, direction=180, softness=60)

comps = {}

# =========================================================== EDIT precomp (the cut)
cut = json.load(open(S + '/build/cut.json'))
segs = cut['segs']
WIDE = dict(pos=[558, 960], s0=155, s1=160)
PUNCH = dict(pos=[567, 900], s0=180, s1=186)
# source in, comp in, comp out, framing
plan = [
    (segs[0]['src_in'], segs[0]['out_in'], segs[0]['out_out'], PUNCH, 'S01 era of online business'),
    (segs[1]['src_in'], segs[1]['out_in'], segs[1]['out_out'], WIDE, 'S02 today VSLs'),
    (segs[2]['src_in'], segs[2]['out_in'], segs[2]['out_out'], PUNCH, 'S03 attribute success'),
    (segs[3]['src_in'], segs[3]['out_in'], segs[3]['out_out'], WIDE, 'S04 hinges on one format'),
]
s5 = segs[4]
split = f(20.88)  # same take, re-framed on "but more importantly"
plan.append((s5['src_in'], s5['out_in'], split, PUNCH, 'S05a video sales letter is'))
plan.append((s5['src_in'] + (split - s5['out_in']), split, f(26.70), WIDE, 'S05b more importantly'))

edit_layers = []
for i, (src_in, t0, t1, fr, nm) in enumerate(plan):
    t0, t1 = f(t0), f(t1)
    edit_layers.append(dict(
        type='footage', name=nm, src='MAIN', start=t0 - src_in, src_in=src_in,
        **{'in': t0, 'out': t1},
        tr=dict(anchor=[360, 640], position=fr['pos'],
                scale=K((t0, [fr['s0']] * 2, 'lin'), (t1, [fr['s1']] * 2, 'lin'))),
        audio=True))
comps['EDIT'] = dict(name='EDIT_Footage', w=W, h=H, dur=DUR, layers=edit_layers)

# =========================================================== FS_VSL full-screen (in main at 7.62)
FS1_IN = f(7.62)
def r1(t): return f(t - FS1_IN)   # main time -> precomp time
fs1 = []
fs1.append(dict(type='solid', name='BG gradient', w=W, h=H, color=NAVY,
                ramp=dict(start=[540, 0], end=[540, 1920], c0=NAVY, c1=PINE),
                **{'in': 0, 'out': 3}, tr=dict(anchor=[540, 960], position=[540, 960])))
fs1.append(text_layer('VSL big', 'VSL', 'sans_xb', 330, CREAM, (540, 900), 0, 3, tracking=-30,
                      scale=K((r1(7.66), [118, 118], 'out'), (r1(7.98), [100, 100], 'lin'),
                              (r1(8.96), [100, 100], 'io'), (r1(9.22), [42, 42], 'lin')),
                      position=K((r1(8.96), [540, 900], 'io'), (r1(9.22), [540, 640], 'lin')),
                      opacity=K((r1(7.66), 0, 'out'), (r1(7.86), 100, 'lin')),
                      fx=[GLOW(0.35, 60)]))
for j, (word, wt) in enumerate([('Video', 9.02), ('Sales', 9.20), ('Letters', 9.50)]):
    y = 860 + j * 165
    fs1.append(text_layer(f'Expand {word}', word, 'serif_it', 176, TEAL if j == 0 else CREAM, (540, y), r1(wt), 3,
                          position=K((r1(wt), [540, y + 50], 'out'), (r1(wt + .28), [540, y], 'lin')),
                          opacity=K((r1(wt), 0, 'out'), (r1(wt + .2), 100, 'lin'))))
comps['FS_VSL'] = dict(name='FS_VSL_Fullscreen', w=W, h=H, dur=3, layers=fs1)

# =========================================================== CARD browser ("online business")
cb = []
CW, CH = 720, 440
cb.append(shape_layer('Card bg', [dict(kind='rect', size=[680, 400], pos=[360, 220], round=34, fill=SAND)], 0, 4))
cb.append(shape_layer('Window dots', [dict(kind='ellipse', size=[16, 16], pos=[64 + k * 26, 62], fill=c)
                                      for k, c in enumerate([TEAL_D, TAN, NAVY])], 0, 4))
cb.append(shape_layer('URL pill', [dict(kind='rect', size=[340, 40], pos=[400, 62], round=20, fill='#E1DAD0')], 0, 4))
cb.append(text_layer('URL text', 'yourbrand.com', 'sans_md', 22, GREY, (400, 62), 0, 4))
cb.append(shape_layer('Hero', [dict(kind='rect', size=[600, 160], pos=[360, 180], round=20, fill=NAVY)], 0, 4))
cb.append(text_layer('Hero text', 'online business', 'serif_it', 62, TEAL, (360, 180), 0, 4))
cb.append(shape_layer('Text lines', [dict(kind='rect', size=[330, 16], pos=[225, 300], round=8, fill=STONE),
                                     dict(kind='rect', size=[230, 16], pos=[175, 334], round=8, fill=STONE)], 0, 4))
cb.append(shape_layer('Button', [dict(kind='rect', size=[170, 54], pos=[565, 317], round=27, fill=TEAL_D)], 0, 4))
cb.append(text_layer('Button text', 'Shop now', 'sans_xb', 22, SAND, (565, 317), 0, 4))
comps['CARD_BROWSER'] = dict(name='CARD_Browser', w=CW, h=CH, dur=4, layers=cb)

# =========================================================== CARD growth ("our success / marketing")
cg = []
G_IN = f(10.72)
def rg(t): return f(t - G_IN)
cg.append(shape_layer('Card bg', [dict(kind='rect', size=[660, 380], pos=[350, 210], round=34, fill=SAND)], 0, 4))
cg.append(text_layer('Title', 'Our growth', 'sans_xb', 34, NAVY, (60, 82), 0, 4, align='left'))
cg.append(shape_layer('Pill', [dict(kind='rect', size=[196, 46], pos=[548, 82], round=23, fill=TEAL)], 0, 4))
cg.append(text_layer('Pill text', 'Marketing ↑', 'sans_xb', 22, NAVY, (548, 82), 0, 4))
cg.append(shape_layer('Grid', [dict(kind='path', pts=[[60, y], [640, y]], stroke=STONE, strokeW=2) for y in (170, 245, 320)], 0, 4))
pts = [[70, 318], [150, 300], [225, 306], [305, 262], [385, 248], [460, 196], [540, 172], [622, 128]]
cg.append(shape_layer('Growth line', [dict(kind='path', pts=pts, stroke=TEAL_D, strokeW=8,
                                           trimEnd=K((rg(10.95), 0, 'io'), (rg(12.15), 100, 'lin')))], 0, 4))
cg.append(shape_layer('End dot', [dict(kind='ellipse', size=[26, 26], pos=[0, 0], fill=TEAL_D, stroke=SAND, strokeW=5)], rg(12.05), 4,
                      position=[622, 128], scale=K((rg(12.05), [0, 0], 'out'), (rg(12.30), [100, 100], 'lin'))))
comps['CARD_GROWTH'] = dict(name='CARD_Growth', w=700, h=420, dur=4, layers=cg)

# =========================================================== CARD player ("the VSL")
cp = []
P_IN = f(15.86)
def rp(t): return f(t - P_IN)
cp.append(shape_layer('Card bg', [dict(kind='rect', size=[600, 450], pos=[320, 245], round=36, fill=SAND)], 0, 5))
cp.append(shape_layer('Video area', [dict(kind='rect', size=[556, 300], pos=[320, 172], round=24, fill=NAVY)], 0, 5))
cp.append(text_layer('Video label', 'VSL', 'sans_xb', 26, TEAL, (68, 58), 0, 5, tracking=60, align='left'))
cp.append(shape_layer('Play button', [dict(kind='ellipse', size=[108, 108], pos=[0, 0], fill=SAND),
                                      dict(kind='path', pts=[[-14, -22], [24, 0], [-14, 22]], closed=True, fill=NAVY)],
                      0, 5, position=[320, 172],
                      scale=K((rp(16.0), [0, 0], 'out'), (rp(16.3), [100, 100], 'lin'))))
cp.append(shape_layer('Progress track', [dict(kind='rect', size=[540, 10], pos=[270, 0], round=5, fill=STONE)], 0, 5, position=[50, 360]))
cp.append(shape_layer('Progress fill', [dict(kind='rect', size=[540, 10], pos=[270, 0], round=5, fill=TEAL_D)], 0, 5,
                      position=[50, 360], scale=K((rp(16.1), [0, 100], 'lin'), (rp(19.4), [100, 100], 'lin'))))
cp.append(text_layer('Card title', 'Video Sales Letter', 'sans_xb', 30, NAVY, (50, 412), 0, 5, align='left'))
cp.append(text_layer('Card time', '0:45', 'sans_md', 24, GREY, (568, 412), 0, 5))
comps['CARD_PLAYER'] = dict(name='CARD_VSL_Player', w=640, h=490, dur=5, layers=cp)

# =========================================================== CARD checklist
cc = []
C_IN = f(19.40)
def rc(t): return f(t - C_IN)
cc.append(shape_layer('Card bg', [dict(kind='rect', size=[640, 392], pos=[330, 206], round=36, fill=SAND)], 0, 8))
cc.append(text_layer('Header', 'WHAT A VSL SHOWS', 'sans_xb', 22, GREY, (330, 62), 0, 8, tracking=160))
rows = [('Your services', 20.05), ('Social proof', 22.10), ('Added value', 23.62), ('Their pain points', 25.86)]
for i, (label, tt) in enumerate(rows):
    y = 122 + i * 70
    cc.append(shape_layer(f'Row{i+1} ring', [dict(kind='ellipse', size=[46, 46], pos=[0, 0], stroke=TEAL_D, strokeW=4)], 0, 8, position=[70, y]))
    cc.append(shape_layer(f'Row{i+1} dot', [dict(kind='ellipse', size=[46, 46], pos=[0, 0], fill=TEAL_D)], rc(tt), 8, position=[70, y],
                          scale=K((rc(tt), [40, 40], 'out'), (rc(tt + .22), [100, 100], 'lin'))))
    cc.append(shape_layer(f'Row{i+1} check', [dict(kind='path', pts=[[-10, 1], [-3, 9], [11, -8]], stroke=SAND, strokeW=5,
                                                     trimEnd=K((rc(tt + .08), 0, 'out'), (rc(tt + .32), 100, 'lin')))],
                          rc(tt), 8, position=[70, y]))
    cc.append(text_layer(f'Row{i+1} text', label, 'sans_xb', 36, NAVY, (112, y), rc(tt), 8, align='left',
                         opacity=K((rc(tt), 0, 'out'), (rc(tt + .25), 100, 'lin')),
                         position=None))
    # slide from left: position keys built after anchor known
    L = cc[-1]
    px, py = L['tr']['position']
    L['tr']['position'] = K((rc(tt), [px - 26, py], 'out'), (rc(tt + .3), [px, py], 'lin'))
comps['CARD_CHECK'] = dict(name='CARD_Checklist', w=660, h=412, dur=8, layers=cc)

# =========================================================== FS_END outro
E_IN = f(26.30)
def re_(t): return f(t - E_IN)
fe = []
fe.append(dict(type='solid', name='BG gradient', w=W, h=H, color=NAVY,
               ramp=dict(start=[540, 0], end=[540, 1920], c0=NAVY, c1=PINE),
               **{'in': 0, 'out': 3}, tr=dict(anchor=[540, 960], position=[540, 960])))
fe.append(text_layer('VSL', 'VSL', 'sans_xb', 300, CREAM, (540, 800), re_(26.40), 3, tracking=-30,
                     scale=K((re_(26.40), [86, 86], 'out'), (re_(26.78), [100, 100], 'lin')),
                     opacity=K((re_(26.40), 0, 'out'), (re_(26.62), 100, 'lin')), fx=[GLOW(0.35, 60)]))
fe.append(text_layer('Subline', 'video sales letter', 'serif_it', 104, TEAL, (540, 990), re_(26.62), 3,
                     position=K((re_(26.62), [540, 1030], 'out'), (re_(26.95), [540, 990], 'lin')),
                     opacity=K((re_(26.62), 0, 'out'), (re_(26.85), 100, 'lin'))))
fe.append(shape_layer('Divider', [dict(kind='path', pts=[[-210, 0], [210, 0]], stroke=TAN, strokeW=3,
                                       trimEnd=K((re_(26.90), 0, 'io'), (re_(27.30), 100, 'lin')))], re_(26.90), 3, position=[540, 1100]))
fe.append(text_layer('Recap', 'Services · Social proof · Value · Pain points', 'sans_md', 31, '#BDB6AA', (540, 1162), re_(27.05), 3,
                     maxw=900, opacity=K((re_(27.05), 0, 'out'), (re_(27.35), 100, 'lin'))))
comps['FS_END'] = dict(name='FS_END_Outro', w=W, h=H, dur=3, layers=fe)

# =========================================================== MAIN
main = []
main.append(dict(type='precomp', name='EDIT_Footage', comp='EDIT', start=0, **{'in': 0, 'out': DUR},
                 tr=dict(anchor=[540, 960], position=[540, 960],
                         scale=K((0, [114, 114], 'out'), (.45, [100, 100], 'lin'),
                                 (7.56, [100, 100], 'in'), (7.76, [112, 112], 'lin'),
                                 (9.98, [112, 112], 'out'), (10.24, [100, 100], 'lin'),
                                 (26.22, [100, 100], 'in'), (26.42, [110, 110], 'lin'))),
                 fx=[dict(type='blur', repeat=True, blurriness=K((0, 40, 'out'), (.45, 0, 'lin'),
                                                                 (7.56, 0, 'in'), (7.76, 60, 'lin'),
                                                                 (9.98, 60, 'out'), (10.24, 0, 'lin'),
                                                                 (26.22, 0, 'in'), (26.42, 60, 'lin')))],
                 audio=True))

# cards
def card(name, cid, tin, tout, y=1440):
    return precomp_layer(name, cid, comps, tin, tout, None and 0 or [540, y],
                         scale=K((tin, [72, 72], 'out'), (tin + .34, [100, 100], 'lin'),
                                 (tout - .2, [100, 100], 'in'), (tout, [86, 86], 'lin')),
                         opacity=K((tin, 0, 'out'), (tin + .2, 100, 'lin'), (tout - .2, 100, 'in'), (tout, 0, 'lin')),
                         fx=[SHADOW_CARD])

main.append(card('CARD_Browser', 'CARD_BROWSER', 1.72, 4.50, y=1385))
main.append(card('CARD_Growth', 'CARD_GROWTH', G_IN, 13.12, y=1385))
main.append(card('CARD_VSL_Player', 'CARD_PLAYER', P_IN, 19.46, y=1410))
main.append(card('CARD_Checklist', 'CARD_CHECK', C_IN, 26.30, y=1395))

# captions ---------------------------------------------------------------
YA, YB, YSOLO = 990, 1090, 1050
CAPS = [
    # start, end, A text, A reveal start, A reveal end, B text, B time, glow
    (0.00, 2.45, 'IN THE ERA OF', 0.02, 1.40, 'online business,', 1.66, False),
    (2.45, 3.74, 'ONE OF THE MOST', 2.56, 2.95, 'important things', 3.14, False),
    (3.74, 5.20, 'THAT YOU SHOULD TAKE INTO', 3.74, 4.40, 'consideration', 4.58, False),
    (5.20, 6.42, 'IS HOW DO YOU', 5.20, 5.62, 'market yourself?', 5.82, True),
    (6.42, 7.84, 'AND TODAY I WANTED TO', 6.46, 7.00, 'speak about', 7.16, False),
    (10.10, 11.46, 'I ATTRIBUTE THE', 10.14, 10.62, 'majority', 10.84, False),
    (11.46, 12.32, 'OF OUR', 11.46, 11.58, 'success', 11.66, True),
    (12.32, 13.24, 'TO OUR', 12.32, 12.42, 'marketing efforts', 12.52, False),
    (13.24, 14.66, 'AND THAT MAINLY', 13.24, 13.70, 'hinges on', 14.02, False),
    (14.66, 15.94, None, None, None, 'one format,', 14.66, True),
    (15.94, 16.84, 'THE', 15.94, 15.98, 'VSL.', 16.06, False),
    (16.84, 18.80, 'A VIDEO SALES LETTER IS', 16.84, 17.85, 'a short video', 18.20, False),
    (18.80, 20.66, 'THAT YOU USE TO', 18.80, 19.30, 'describe your services,', 19.46, False),
    (20.66, 21.96, 'BUT MORE', 20.92, 21.12, 'importantly,', 21.36, False),
    (21.96, 22.66, 'THE', 21.96, 22.00, 'social proof', 22.06, True),
    (22.66, 24.08, 'AND HOW YOU CAN', 22.66, 23.30, 'add value', 23.52, False),
    (24.08, 25.60, 'TO YOUR CLIENTS', 24.08, 24.50, 'by understanding', 24.90, False),
    (25.60, 26.32, 'THEIR', 25.60, 25.64, 'pain points.', 25.82, True),
]
cap_layers = []
for n, (t0, t1, A, a0, a1, B, bt, glow) in enumerate(CAPS, 1):
    if A:
        a1 = max(a1, a0 + 0.2)
        cap_layers.append(text_layer(f'CAP{n:02d}A {A.title()}', A, 'sans_xb', 60, CREAM, (540, YA), a0, t1,
                                     tracking=10, maxw=960, fx=[SHADOW_TXT],
                                     reveal=dict(start=K((a0, 0, 'out'), (a1, 100, 'lin')), opacity=0, offsetY=34, blur=8)))
    yb = YB if A else YSOLO
    fx = [SHADOW_TXT] + ([GLOW(0.4, 44)] if glow else [])
    cap_layers.append(text_layer(f'CAP{n:02d}B {B}', B, 'serif_it', 116 if A else 128, TEAL if glow else CREAM, (540, yb), bt, t1,
                                 maxw=800, fx=fx,
                                 scale=K((bt, [78, 78], 'out'), (bt + .22, [100, 100], 'lin')),
                                 opacity=K((bt, 0, 'out'), (bt + .14, 100, 'lin'))))
main.extend(cap_layers)

# hook title (top) --------------------------------------------------------
main.append(shape_layer('TITLE pill', [dict(kind='rect', size=[640, 190], pos=[0, 0], round=40, fill=NAVY, fillOpacity=78)],
                        0.10, 3.72, position=[540, 345],
                        scale=K((0.10, [80, 80], 'out'), (0.42, [100, 100], 'lin')),
                        opacity=K((0.10, 0, 'out'), (0.30, 100, 'lin'), (3.50, 100, 'in'), (3.72, 0, 'lin'))))
main.append(text_layer('TITLE line1', 'THE ONE FORMAT', 'sans_xb', 46, CREAM, (540, 300), 0.18, 3.72, tracking=120,
                       reveal=dict(start=K((0.18, 0, 'out'), (0.52, 100, 'lin')), opacity=0, offsetY=24, blur=6),
                       opacity=K((3.50, 100, 'in'), (3.72, 0, 'lin'))))
main.append(text_layer('TITLE line2', 'behind our success', 'serif_it', 86, TEAL, (540, 378), 0.38, 3.72,
                       position=K((0.38, [540, 404], 'out'), (0.70, [540, 378], 'lin')),
                       opacity=K((0.38, 0, 'out'), (0.58, 100, 'lin'), (3.50, 100, 'in'), (3.72, 0, 'lin')),
                       fx=[GLOW(0.3, 40)]))

# full screens on top
main.append(precomp_layer('FS_VSL_Fullscreen', 'FS_VSL', comps, FS1_IN, f(10.24), [540, 960],
                          scale=K((FS1_IN, [106, 106], 'out'), (FS1_IN + .28, [100, 100], 'lin'),
                                  (10.0, [100, 100], 'in'), (10.24, [106, 106], 'lin')),
                          opacity=K((FS1_IN, 0, 'out'), (FS1_IN + .2, 100, 'lin'), (10.0, 100, 'in'), (10.24, 0, 'lin'))))
main.append(precomp_layer('FS_END_Outro', 'FS_END', comps, E_IN, DUR, [540, 960],
                          scale=K((E_IN, [106, 106], 'out'), (E_IN + .3, [100, 100], 'lin')),
                          opacity=K((E_IN, 0, 'out'), (E_IN + .2, 100, 'lin'))))

comps['MAIN'] = dict(name='VSL_Reel_MAIN', w=W, h=H, dur=DUR, layers=main)

spec = dict(fps=FPS, main='MAIN', fonts=FONTS, comps=comps,
            footage=dict(MAIN=dict(file='VID_20261212_235523_605.mp4', w=720, h=1280, fps=25)),
            palette=dict(NAVY=NAVY, PINE=PINE, SAND=SAND, CREAM=CREAM, TEAL=TEAL, TEAL_D=TEAL_D, TAN=TAN, STONE=STONE, GREY=GREY))
json.dump(spec, open(S + '/build/spec.json', 'w'), indent=1)
print('ok', sum(len(c['layers']) for c in comps.values()), 'layers')
