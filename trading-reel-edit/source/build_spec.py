"""Builds the edit timeline (spec.json). Single source of truth for the MP4 render AND the After Effects JSX."""
import json, sys
from common import measure, hex2rgb

FPS = 30
W, H = 1080, 1920
NFR = 1367
DUR = NFR / FPS
def f(n): return n / FPS          # frame -> seconds
def snap(t): return round(round(t * FPS) / FPS, 5)
F1 = 1 / FPS

# palette sampled from the footage
WHITE = "#F4F6FF"; GRAY = "#9CA3BD"; YELLOW = "#FFC233"; ORANGE = "#FF8A1F"
RED = "#FF3B3B"; CYAN = "#6FE3FF"; BLUE = "#2F7BFF"; CARD = "#0C0E1A"; DARK = "#06070D"

# ease presets (AE influence %, out of first key / in of second key)
EASE = {"out": (12, 88), "in": (75, 12), "inout": (60, 60), "ease": (33.33, 33.33), "lin": (None, None)}

def K(points, ease="out"):
    """points: [(t,v),...]; ease: str or list per segment -> {"k":[[t,v,inInf,outInf],...]}"""
    n = len(points)
    eases = ease if isinstance(ease, list) else [ease] * (n - 1)
    ks = [[snap(t), v, 33.33, 33.33] for t, v in points]
    for a, b in zip(ks, ks[1:]):
        assert b[0] > a[0], ("keys collapse after frame snap", points)
    for j, e in enumerate(eases):
        o, i = EASE[e]
        ks[j][3] = o; ks[j + 1][2] = i
    ks[0][2] = ks[0][2] if eases[0] != "lin" else None
    ks[-1][3] = ks[-1][3] if eases[-1] != "lin" else None
    return {"k": ks}

def comp(name, dur):
    return {"name": name, "w": W, "h": H, "dur": snap(dur), "layers": []}

def layer(name, typ, tin, tout, label=0, **kw):
    d = {"name": name, "type": typ, "in": snap(tin), "out": snap(tout), "label": label, "parent": None,
         "tf": {"anchor": [0, 0], "position": [W / 2, H / 2], "scale": [100, 100], "rotation": 0, "opacity": 100},
         "effects": []}
    d.update(kw)
    return d

LBL_TEXT, LBL_SHAPE, LBL_CARD, LBL_FOOT, LBL_ADJ, LBL_PRE = 11, 8, 13, 4, 5, 15

def text(name, s, font, size, color, pos, tin, tout, align="center", tracking=0, maxw=None, glow=0):
    m = measure(s, font, size, tracking)
    if maxw and (m["ink"][2] - m["ink"][0]) > maxw:
        size = round(size * maxw / (m["ink"][2] - m["ink"][0]), 1)
        m = measure(s, font, size, tracking)
    d = layer(name, "text", tin, tout, LBL_TEXT, text=s, font=font, size=size, color=color, tracking=tracking,
              align=align, ay=round(-m["cap"] / 2, 2), inkw=round(m["ink"][2] - m["ink"][0], 1))
    d["tf"]["position"] = list(pos)
    if glow: d["effects"].append({"type": "glow", "amount": glow})
    return d

def rect(size, pos=(0, 0), r=0, fill=None, stroke=None, trim=None, name="Rect"):
    return {"kind": "rect", "name": name, "size": list(size), "pos": list(pos), "r": r, "fill": fill, "stroke": stroke, "trim": trim}
def ellipse(size, pos=(0, 0), fill=None, stroke=None, trim=None, name="Ellipse"):
    return {"kind": "ellipse", "name": name, "size": list(size), "pos": list(pos), "fill": fill, "stroke": stroke, "trim": trim}
def path(verts, closed=False, fill=None, stroke=None, trim=None, name="Path", it=None, ot=None):
    return {"kind": "path", "name": name, "verts": [list(v) for v in verts], "closed": closed,
            "it": it or [[0, 0]] * len(verts), "ot": ot or [[0, 0]] * len(verts), "fill": fill, "stroke": stroke, "trim": trim}
def FILL(c, o=100): return {"color": c, "opacity": o}
def STROKE(c, w, o=100): return {"color": c, "width": w, "opacity": o}

def shape(name, items, pos, tin, tout, label=LBL_SHAPE, glow=0):
    d = layer(name, "shape", tin, tout, label, items=items)
    d["tf"]["position"] = list(pos)
    if glow: d["effects"].append({"type": "glow", "amount": glow})
    return d

def shadow(l, opacity=60, dist=18, soft=60):
    l["effects"].append({"type": "shadow", "opacity": opacity, "distance": dist, "softness": soft}); return l

def blur(l, v, edge=False):
    l["effects"].append({"type": "blur", "v": v, "edge": edge}); return l

# ---------- reusable animation helpers (always 2 keyframes per move) ----------
def pop_in(l, t, d=0.23, s0=70, fade=0.13, dy=0, dx=0, bl=0, ease="out"):
    tf = l["tf"]
    if s0 != 100:
        tf["scale"] = K([(t, [s0, s0]), (t + d, [100, 100])], ease)
    tf["opacity"] = K([(t, 0), (t + fade, 100)], "ease") if fade else 100
    if dy or dx:
        p = tf["position"]
        tf["position"] = K([(t, [p[0] + dx, p[1] + dy]), (t + d + 0.05, p)], ease)
    if bl:
        blur(l, K([(t, bl), (t + d * 0.8, 0)], "out"))
    return l

def fade_to(l, t0, t1, v0, v1, ease="ease"):
    """append/compose an opacity move (handles existing keys)"""
    op = l["tf"]["opacity"]
    pts = []
    if isinstance(op, dict):
        pts = [(k[0], k[1]) for k in op["k"]]
        eases = []
        for a, b in zip(op["k"], op["k"][1:]):
            eases.append("lin" if a[3] is None else next(n for n, (o, i) in EASE.items() if o == a[3] and i == b[2]))
        pts += [(t0, v0), (t1, v1)]
        eases += ["ease", ease]
        l["tf"]["opacity"] = K(pts, eases)
    else:
        l["tf"]["opacity"] = K([(t0, v0), (t1, v1)], ease)
    return l

def add_keys(prop_val, pts, ease):
    """append a move to an existing animated property"""
    if isinstance(prop_val, dict):
        old = prop_val["k"]
        opts = [(k[0], k[1]) for k in old]
        eases = []
        for a, b in zip(old, old[1:]):
            eases.append("lin" if a[3] is None else next(n for n, (o, i) in EASE.items() if o == a[3] and i == b[2]))
        if abs(pts[0][0] - opts[-1][0]) < 1e-6:
            pts = pts[1:]; eases.append(ease); opts += pts
            return K(opts, eases + [ease] * (len(pts) - 1))
        return K(opts + pts, eases + ["ease"] + [ease] * (len(pts) - 1))
    return K(pts, ease)

def card(name, cx, cy, w, h, tin, tout, r=34, op=84):
    l = shape(name, [rect((w, h), r=r, fill=FILL(CARD, op), stroke=STROKE("#FFFFFF", 2, 12), name="Card BG")], (cx, cy), tin, tout, LBL_CARD)
    return shadow(l, 70, 20, 70)

def check_icon(name, pos, tin, tout, color=CYAN, d=46):
    return shape(name, [ellipse((d, d), fill=FILL(color, 100), name="Circle"),
                        path([(-d*0.22, 0), (-d*0.05, d*0.17), (d*0.24, -d*0.16)], stroke=STROKE(CARD, d*0.11), name="Tick")],
                 pos, tin, tout)

def x_icon(name, pos, tin, tout, color=RED, d=46):
    a = d * 0.17
    return shape(name, [ellipse((d, d), fill=FILL(color, 100), name="Circle"),
                        path([(-a, -a), (a, a)], stroke=STROKE("#FFFFFF", d*0.1), name="X1"),
                        path([(a, -a), (-a, a)], stroke=STROKE("#FFFFFF", d*0.1), name="X2")], pos, tin, tout)

# ======================================================================================
CAPY = 1190
main = comp("MAIN_Trading_Reel", DUR)
caps = comp("PRE_Captions", DUR)
precomps = []

# ---------------------------------------------------------------- FOOTAGE (segments)
# angle cuts (frames): 235, 541, 729, 827, 1121, 1218
B = 150  # 720 -> 1080 fill
segs = [
 # name, a, b, scale keys (frame, value, ease-to-next), blur keys
 ("F01_Front_Hook",        0, 235, [(0, B, "ease"), (231, 157.5, "in"), (235, 170, None)], [(231, 0, "in"), (235, 30, None)]),
 ("F02_Side_Realized",   235, 305, [(235, 172, "out"), (241, B, "ease"), (305, 155, None)], [(235, 30, "out"), (240, 0, None)]),
 ("F03_Side_PunchIn",    305, 372, [(305, 172, "ease"), (372, 176, None)], []),
 ("F04_Side_Fight",      372, 541, [(372, B, "ease"), (537, 161, "in"), (541, 176, None)], [(537, 0, "in"), (541, 30, None)]),
 ("F05_Front_Business",  541, 665, [(541, 178, "out"), (547, B, "ease"), (665, 156, None)], [(541, 30, "out"), (546, 0, None)]),
 ("F06_Front_PunchIn",   665, 729, [(665, 168, "ease"), (725, 171.5, "in"), (729, 186, None)], [(725, 0, "in"), (729, 30, None)]),
 ("F07_Side_InTrading",  729, 768, [(729, 172, "out"), (735, B, "ease"), (768, 154, None)], [(729, 30, "out"), (734, 0, None)]),
 ("F08_Side_ItsYou",     768, 827, [(768, 180, "ease"), (823, 185, "in"), (827, 200, None)], [(823, 0, "in"), (827, 30, None)]),
 ("F09_Front_VS",        827, 923, [(827, 172, "out"), (833, B, "ease"), (923, 155, None)], [(827, 30, "out"), (832, 0, None)]),
 ("F10_Front_Voice",     923, 997, [(923, 168, "ease"), (997, 173, None)], []),
 ("F11_Front_OneMore",   997, 1087, [(997, B, "ease"), (1087, 156, None)], []),
 ("F12_Front_Rules",    1087, 1121, [(1087, 168, "ease"), (1117, 171, "in"), (1121, 186, None)], [(1117, 0, "in"), (1121, 30, None)]),
 ("F13_Side_Battle",    1121, 1218, [(1121, 172, "out"), (1127, B, "ease"), (1214, 164, "in"), (1218, 180, None)], [(1121, 30, "out"), (1126, 0, "lin"), (1214, 0, "in"), (1218, 30, None)]),
 ("F14_Front_NoMentor", 1218, 1303, [(1218, 172, "out"), (1224, B, "ease"), (1303, 156, None)], [(1218, 30, "out"), (1223, 0, None)]),
 ("F15_Front_Reality",  1303, 1367, [(1303, 160, "lin"), (1367, 172, None)], [(1303, 0, "out"), (1323, 14, None)]),
]

def frame_keys(kl):
    pts = [(f(fr), v) for fr, v, e in kl]
    eases = [e for fr, v, e in kl[:-1]]
    return pts, eases

for name, a, b, sk, bk in segs:
    l = layer(name, "footage", f(a), f(b), LBL_FOOT)
    l["tf"]["anchor"] = [360, 640]
    pts, eases = frame_keys(sk)
    l["tf"]["scale"] = K([(t, [v, v]) for t, v in pts], eases)
    if bk:
        bp, be = frame_keys(bk)
        blur(l, K(bp, be), edge=True)
    main["layers"].append(l)

# vignette + dims
vig = layer("ADJ_Vignette", "vignette", 0, DUR, LBL_ADJ, amount=55, feather=520)
main["layers"].append(vig)
dim1 = layer("DIM_Fight", "solid", 12.40, f(541), LBL_ADJ, color=DARK)
dim1["tf"]["opacity"] = K([(12.40, 0), (12.75, 42), (17.92, 42), (f(541), 0)], ["ease", "lin", "ease"])
main["layers"].append(dim1)
dim2 = layer("DIM_Ending", "solid", f(1303), DUR, LBL_ADJ, color=DARK)
dim2["tf"]["opacity"] = K([(f(1303), 0), (f(1323), 52)], "ease")
main["layers"].append(dim2)

# ---------------------------------------------------------------- GFX helper: precomp block
def block(name, t0, t1, enter="pop", exit="fade", exit_t=None):
    t0, t1 = snap(t0), snap(t1)
    c = comp(name, t1 - t0)
    pl = layer(name, "precomp", t0, t1, LBL_PRE, comp=name)
    pl["tf"]["anchor"] = [W / 2, H / 2]
    sc = None; op = None
    d = t1 - t0
    if enter == "pop":
        sc = [(t0, [88, 88]), (t0 + 0.27, [100, 100])]; sce = ["out"]
        op = [(t0, 0), (t0 + 0.13, 100)]; ope = ["ease"]
    else:
        sc = [(t0, [100, 100])]; sce = []
        op = [(t0, 100)]; ope = []
    if exit == "fade":
        te = t1 - 0.17
        sc += [(te, [100, 100]), (t1, [94, 94])]; sce += ["lin" if enter != "pop" else "lin", "in"]
        op += [(te, 100), (t1, 0)]; ope += ["lin", "in"]
    elif exit == "zoom":  # rides the zoom-blur camera transition
        te = t1 - 4 / FPS
        sc += [(te, [100, 100]), (t1, [112, 112])]; sce += ["lin", "in"]
        op += [(te, 100), (t1, 0)]; ope += ["lin", "in"]
    # drop leading static key if enter none
    if enter != "pop":
        sc = sc[1:]; op = op[1:]; sce = sce[1:]; ope = ope[1:]
    if len(sc) >= 2: pl["tf"]["scale"] = K(sc, sce)
    if len(op) >= 2: pl["tf"]["opacity"] = K(op, ope)
    precomps.append(c)
    main["layers"].append(pl)
    return c, t0

# ---------------------------------------------------------------- CAPTIONS
cap_chunks = [
 # small, t_small, big, t_big, end, color, glow
 ("IF YOU ASK", 0.00, "MOST PEOPLE", 0.62, 1.48, WHITE, 0),
 ("THEY SAY", 1.50, "SUCCESS", 1.88, 2.33, YELLOW, 0.35),
 ("IN TRADING COMES FROM", 2.34, "HARD WORK", 3.30, 3.86, YELLOW, 0.35),
 ("AND EVERY", 3.88, "FAILURE", 4.66, 4.98, RED, 0.35),
 ("YOU TAKE IS", 5.00, "JUST A PART", 5.62, 6.16, WHITE, 0),
 ("OF THE", 6.18, "PROCESS", 6.46, 7.14, WHITE, 0),
 ("WHICH IS", 7.16, "TRUE.", 7.42, f(235), CYAN, 0.35),
 ("BUT WHAT I", 8.00, "REALIZED", 8.54, 9.02, WHITE, 0),
 ("FROM MY OWN", 9.04, "EXPERIENCE", 9.46, 10.14, WHITE, 0),
 ("SUCCESS IS", 10.16, "NOT JUST", 10.94, 11.26, RED, 0.35),
 ("ABOUT", 11.28, "WORKING HARD", 11.54, 12.40, WHITE, 0),
 ("BECAUSE IF YOU'RE RUNNING", 18.04, "A BUSINESS", 18.98, 19.80, WHITE, 0),
 ("YOU'VE GOT", 19.82, "A TEAM", 20.18, 20.82, WHITE, 0),
 ("YOU'VE GOT", 20.84, "MANAGEMENT", 21.32, 22.14, WHITE, 0),
 ("AND PEOPLE TO HOLD YOU", 22.16, "ACCOUNTABLE", 23.52, 24.28, WHITE, 0),
 ("BUT IN TRADING,", 24.30, "UNFORTUNATELY", 25.12, 25.58, RED, 0.3),
 ("IT'S", 25.60, "YOU.", 26.16, 26.76, CYAN, 0.4),
 ("AND YOU VERSUS", 30.76, "THE VOICE", 32.18, 32.74, YELLOW, 0.35),
 ("THAT TELLS YOU, TAKE", 32.76, "ONE MORE TRADE", 33.58, 34.58, YELLOW, 0.35),
 ("TO CHASE", 34.60, "THE GAMBLE", 35.06, 36.20, RED, 0.35),
 ("TO BREAK", 36.22, "YOUR OWN RULES", 36.50, 37.44, RED, 0.35),
 ("AND UNTIL YOU", 37.46, "WIN THAT", 38.04, 38.46, WHITE, 0),
 (None, 0, "BATTLE WITHIN", 38.46, 39.46, YELLOW, 0.4),
 (None, 0, "NO STRATEGY", 39.48, 40.64, RED, 0.3),
 (None, 0, "NO COURSE", 40.66, 41.64, RED, 0.3),
 (None, 0, "NO MENTOR", 41.66, 42.36, RED, 0.3),
 ("IS GOING TO", 42.38, "SAVE YOU", 42.82, 43.40, WHITE, 0),
]
for i, (sm, ts, bg, tb, te, col, gl) in enumerate(cap_chunks, 1):
    if sm:
        l = text(f"CAP{i:02d}_Small  \"{sm}\"", sm, "Inter-Bold", 44, WHITE, (W / 2, CAPY - 98), ts, te, tracking=60, maxw=900)
        pop_in(l, ts, d=0.25, s0=100, fade=0.15, dy=26)
        l["tf"]["opacity"]["k"][-1][1] = 88
        caps["layers"].append(l)
    l = text(f"CAP{i:02d}_Big  \"{bg}\"", bg, "Anton-Regular", 136, col, (W / 2, CAPY), tb, te, tracking=12, maxw=940, glow=gl)
    pop_in(l, tb, d=0.24, s0=62, fade=0.1, bl=18)
    caps["layers"].append(l)
    if bg == "WORKING HARD":
        w = l["inkw"] + 40
        s = shape("CAP11_Strike_WorkingHard", [path([(-w / 2, 0), (w / 2, 0)], stroke=STROKE(RED, 12),
                  trim={"start": 0, "end": K([(11.98, 0), (12.22, 100)], "out")}, name="Strike")], (W / 2, CAPY + 4), 11.98, te, glow=0.35)
        caps["layers"].append(s)
cl = layer("PRE_Captions", "precomp", 0, DUR, LBL_PRE, comp="PRE_Captions")
cl["tf"]["anchor"] = [W / 2, H / 2]

# ---------------------------------------------------------------- G01 Success = hard work (1.88 - 3.86)
c, T = block("GFX01_SuccessCard", 1.88, 3.86)
cy = 1525
L = c["layers"]
L.append(card("CARD_Success", 540, cy, 780, 240, 0, c["dur"]))
L.append(text("TXT_MostPeopleSay", "MOST PEOPLE SAY", "Inter-Bold", 26, GRAY, (180, cy - 72), 0, c["dur"], align="left", tracking=140))
L.append(text("TXT_HardWork", "Hard work", "Inter-Bold", 44, WHITE, (180, cy - 10), 0, c["dur"], align="left"))
L.append(text("TXT_EqSuccess", "= Success", "Inter-Bold", 44, YELLOW, (900, cy - 10), 0, c["dur"], align="right"))
L.append(shape("SHP_BarTrack", [rect((720, 18), (360, 0), 9, fill=FILL("#FFFFFF", 10))], (180, cy + 62), 0, c["dur"]))
bar = shape("SHP_BarFill", [rect((720, 18), (360, 0), 9, fill=FILL(YELLOW))], (180, cy + 62), 0, c["dur"], glow=0.3)
bar["tf"]["scale"] = K([(0.25, [0, 100]), (3.30 - T, [100, 100])], "inout")
L.append(bar)
ck = check_icon("ICON_Check", (900, cy + 62), 3.30 - T, c["dur"])
pop_in(ck, 3.30 - T, d=0.25, s0=0)
L.append(ck)

# ---------------------------------------------------------------- G02 Trading journey chart (3.88 - 7.83)
c, T = block("GFX02_JourneyChart", 3.88, f(235), exit="zoom")
L = c["layers"]; cy = 1505; D = c["dur"]
L.append(card("CARD_Chart", 540, cy, 840, 360, 0, D))
L.append(text("TXT_ChartTitle", "YOUR TRADING JOURNEY", "Inter-Bold", 26, GRAY, (160, cy - 136), 0, D, align="left", tracking=140))
grid = [path([(-350, y), (350, y)], stroke=STROKE("#FFFFFF", 2, 7), name=f"Grid {i+1}") for i, y in enumerate((-55, 15, 85))]
L.append(shape("SHP_Grid", grid, (540, cy + 20), 0, D))
dd = [(-350, -60), (-305, -35), (-270, -52), (-220, 0), (-185, -16), (-130, 52), (-95, 34), (-55, 92)]
rc = [(-55, 92), (-10, 58), (25, 72), (85, 8), (125, 26), (190, -52), (230, -34), (340, -112)]
p1 = shape("SHP_Drawdown_Red", [path(dd, stroke=STROKE(RED, 7), trim={"start": 0, "end": K([(4.34 - T, 0), (4.95 - T, 100)], "inout")}, name="Drawdown")], (540, cy + 20), 0, D, glow=0.35)
p2 = shape("SHP_Recovery_Cyan", [path(rc, stroke=STROKE(CYAN, 7), trim={"start": 0, "end": K([(5.55 - T, 0), (6.55 - T, 100)], "inout")}, name="Recovery")], (540, cy + 20), 0, D, glow=0.35)
L += [p1, p2]
dot1 = shape("SHP_FailDot", [ellipse((40, 40), fill=FILL(RED, 25)), ellipse((18, 18), fill=FILL(RED))], (540 - 55, cy + 20 + 92), 4.95 - T, D, glow=0.3)
pop_in(dot1, 4.95 - T, d=0.22, s0=0); L.append(dot1)
tg1 = text("TXT_Tag_Failure", "Failure", "Inter-Bold", 30, RED, (540 - 55 + 34, cy + 20 + 100), 4.98 - T, D, align="left")
pop_in(tg1, 4.98 - T, d=0.25, s0=100, dx=-20); L.append(tg1)
dot2 = shape("SHP_ProcessDot", [ellipse((40, 40), fill=FILL(CYAN, 25)), ellipse((18, 18), fill=FILL(CYAN))], (540 + 340, cy + 20 - 112), 6.50 - T, D, glow=0.3)
pop_in(dot2, 6.50 - T, d=0.22, s0=0); L.append(dot2)
tg2 = text("TXT_Tag_Process", "Process", "Inter-Bold", 30, CYAN, (540 + 340 - 30, cy + 20 - 64), 6.48 - T, D, align="right")
pop_in(tg2, 6.48 - T, d=0.25, s0=100, dy=16); L.append(tg2)
badge = shape("SHP_TrueBadge", [rect((172, 58), r=29, fill=FILL(CYAN, 16), stroke=STROKE(CYAN, 3), name="Pill"),
                                 ellipse((34, 34), (-52, 0), fill=FILL(CYAN), name="Tick BG"),
                                 path([(-61, 0), (-55, 6), (-43, -6)], stroke=STROKE(CARD, 4.5), name="Tick")], (812, cy - 136), 7.42 - T, D, glow=0.3)
pop_in(badge, 7.42 - T, d=0.26, s0=40); L.append(badge)
bt = text("TXT_True", "TRUE", "Inter-ExtraBold", 28, CYAN, (812 + 22, cy - 136), 7.42 - T, D, tracking=80)
pop_in(bt, 7.42 - T, d=0.26, s0=40); L.append(bt)
# move true badge text relative: parent to badge so it scales from the pill centre
bt["parent"] = "SHP_TrueBadge"; bt["tf"]["position"] = [22, 0]
bt["tf"]["scale"] = [100, 100]

# ---------------------------------------------------------------- G03 Fight against (12.42 - 18.03)
c, T = block("GFX03_FightAgainst", 12.42, f(541), enter="none", exit="zoom")
L = c["layers"]; D = c["dur"]
sm = text("TXT_ItsThe", "IT'S THE", "Inter-Bold", 44, WHITE, (540, 905), 0, D, tracking=60)
pop_in(sm, 0, d=0.25, s0=100, dy=26); sm["tf"]["opacity"]["k"][-1][1] = 88; L.append(sm)
bg = text("TXT_FightAgainst", "FIGHT AGAINST", "Anton-Regular", 150, WHITE, (540, 1010), 12.90 - T, D, tracking=12, maxw=940)
pop_in(bg, 12.90 - T, d=0.26, s0=62, fade=0.1, bl=18); L.append(bg)
pills = [("01", "YOURSELF", CYAN, 13.66), ("02", "YOUR EGO", YELLOW, 15.30), ("03", "YOUR DESIRES", RED, 17.06)]
for j, (num, lab, col, tp) in enumerate(pills):
    y = 1190 + j * 140
    p = shape(f"SHP_Pill{num}_{lab.replace(' ', '')}", [rect((640, 112), r=56, fill=FILL(col, 14), stroke=STROKE(col, 3), name="Pill"),
               ellipse((72, 72), (-264, 0), fill=FILL(col), name="Number BG")], (540, y), tp - T, D, glow=0.25)
    pop_in(p, tp - T, d=0.3, s0=100, dx=-90)
    L.append(p)
    n = text(f"TXT_Pill{num}_Num", num, "Inter-Black", 30, CARD, (540 - 264, y), tp - T, D)
    pop_in(n, tp - T, d=0.3, s0=100, dx=-90); L.append(n)
    t = text(f"TXT_Pill{num}_{lab.replace(' ', '')}", lab, "Anton-Regular", 64, WHITE, (540 - 196, y), tp - T, D, align="left", tracking=30)
    pop_in(t, tp - T, d=0.3, s0=100, dx=-90); L.append(t)
    if j < 2:  # dim previous pill when the next one lands
        tn = pills[j + 1][3] - T
        for lyr in (p, n, t):
            fade_to(lyr, tn, tn + 0.2, 100, 40)

# ---------------------------------------------------------------- G04 Business vs trading card (18.62 - 25.62)
c, T = block("GFX04_BusinessCard", 18.62, 25.62)
L = c["layers"]; D = c["dur"]; cy = 1515
L.append(card("CARD_Business", 540, cy, 780, 390, 0, D))
brief = shape("ICON_Briefcase", [rect((46, 34), (0, 5), 7, stroke=STROKE(WHITE, 4), name="Case"),
                                 rect((20, 12), (0, -16), 4, stroke=STROKE(WHITE, 4), name="Handle")], (196, cy - 140), 0, D)
L.append(brief)
hb = text("TXT_Header_Business", "BUSINESS", "Inter-ExtraBold", 34, WHITE, (236, cy - 138), 0, D, align="left", tracking=150)
fade_to(hb, 24.36 - T, 24.52 - T, 100, 0); L.append(hb)
ht = text("TXT_Header_Trading", "TRADING", "Inter-ExtraBold", 34, RED, (236, cy - 138), 24.36 - T, D, align="left", tracking=150, glow=0.3)
pop_in(ht, 24.36 - T, d=0.25, s0=100, dy=20); L.append(ht)
L.append(shape("SHP_Divider", [path([(-350, 0), (350, 0)], stroke=STROKE("#FFFFFF", 2, 10))], (540, cy - 92), 0, D))
rows = [("Team", 20.30), ("Management", 21.32), ("Accountability", 23.52)]
for j, (lab, tr) in enumerate(rows):
    y = cy - 22 + j * 82
    t = text(f"TXT_Row_{lab}", lab, "Inter-SemiBold", 42, WHITE, (190, y), tr - T, D, align="left")
    pop_in(t, tr - T, d=0.28, s0=100, dx=-30)
    fade_to(t, 24.45 - T + j * 0.1, 24.65 - T + j * 0.1, 100, 35)
    L.append(t)
    ck = check_icon(f"ICON_Check_{lab}", (890, y), tr - T, D)
    pop_in(ck, tr - T, d=0.25, s0=0); L.append(ck)
    xi = x_icon(f"ICON_X_{lab}", (890, y), 24.45 - T + j * 0.1, D)
    pop_in(xi, 24.45 - T + j * 0.1, d=0.25, s0=0); L.append(xi)

# ---------------------------------------------------------------- G05 YOU vs MIND / EMOTIONS (26.78 - 30.74)
c, T = block("GFX05_YouVersus", 26.78, 30.74)
L = c["layers"]; D = c["dur"]; vy = 1170
you = text("TXT_You", "YOU", "Anton-Regular", 180, CYAN, (215, vy), 0, D, tracking=10, glow=0.35)
pop_in(you, 0, d=0.3, s0=100, dx=-70, bl=14); L.append(you)
vs = shape("SHP_VS_Badge", [ellipse((150, 150), fill=FILL(RED), name="Badge"), ellipse((180, 180), stroke=STROKE(RED, 3, 45), name="Ring")], (452, vy), 27.30 - T, D, glow=0.3)
pop_in(vs, 27.30 - T, d=0.3, s0=0); vs["tf"]["rotation"] = K([(27.30 - T, -25), (27.62 - T, 0)], "out"); L.append(vs)
vt = text("TXT_VS", "VS", "Anton-Regular", 78, WHITE, (0, 0), 27.30 - T, D, tracking=20)
vt["parent"] = "SHP_VS_Badge"; vt["tf"]["opacity"] = K([(27.30 - T, 0), (27.40 - T, 100)], "ease"); L.append(vt)
yr = text("TXT_Your", "YOUR", "Inter-Bold", 40, WHITE, (782, vy - 112), 27.74 - T, D, tracking=120)
pop_in(yr, 27.74 - T, d=0.25, s0=100, dy=20); L.append(yr)
mind = text("TXT_Mind", "MIND", "Anton-Regular", 160, YELLOW, (782, vy), 27.98 - T, 28.95 - T, tracking=10, glow=0.35)
pop_in(mind, 27.98 - T, d=0.28, s0=100, dx=70, bl=14)
mind["tf"]["position"] = add_keys(mind["tf"]["position"], [(28.70 - T, [782, vy]), (28.95 - T, [782, vy - 70])], "in")
fade_to(mind, 28.75 - T, 28.95 - T, 100, 0); L.append(mind)
emo = text("TXT_Emotions", "EMOTIONS", "Anton-Regular", 112, RED, (782, vy), 29.62 - T, D, tracking=10, maxw=370, glow=0.35)
pop_in(emo, 29.62 - T, d=0.28, s0=100, dy=70, bl=14); L.append(emo)

# ---------------------------------------------------------------- G06 Inner voice waveform (31.9 - 33.24)
c, T = block("GFX06_InnerVoice", 31.90, 33.24)
L = c["layers"]; D = c["dur"]; cy = 1500
L.append(card("CARD_Voice", 540, cy, 640, 190, 0, D, r=40))
L.append(text("TXT_InnerVoice", "INNER VOICE", "Inter-Bold", 26, GRAY, (250, cy - 56), 0, D, align="left", tracking=140))
rec = shape("SHP_RecDot", [ellipse((20, 20), fill=FILL(RED))], (830, cy - 56), 0, D, glow=0.4)
rec["tf"]["scale"] = K([(0.1, [60, 60]), (0.6, [110, 110]), (1.1, [60, 60])], ["inout", "inout"]); L.append(rec)
heights = [24, 46, 70, 52, 88, 64, 40, 76, 98, 60, 34, 72, 90, 50, 30, 58, 80, 44, 26, 18]
for j, hgt in enumerate(heights):
    x = 540 - 247 + j * 26
    b_ = shape(f"SHP_WaveBar{j+1:02d}", [rect((12, hgt), r=6, fill=FILL(YELLOW))], (x, cy + 22), 0.1 + j / FPS, D, glow=0.2 if j % 3 == 0 else 0)
    b_["tf"]["scale"] = K([(0.1 + j / FPS, [100, 0]), (0.4 + j / FPS, [100, 100])], "out")
    L.append(b_)

# ---------------------------------------------------------------- G07 Notification + trade button (33.24 - 36.22)
c, T = block("GFX07_OneMoreTrade", 33.24, 36.22, enter="none")
L = c["layers"]; D = c["dur"]; ny = 1440
nc = card("CARD_Notification", 540, ny, 840, 176, 0, D, r=42)
pop_in(nc, 0, d=0.3, s0=100, dy=-70); L.append(nc)
icon = shape("ICON_App", [rect((96, 96), r=26, fill=FILL(RED), name="App BG"),
                          path([(-26, 16), (-6, -4), (6, 8), (26, -14)], stroke=STROKE("#FFFFFF", 7), name="Trend"),
                          path([(12, -14), (26, -14), (26, 0)], stroke=STROKE("#FFFFFF", 7), name="Arrow")], (192, ny), 0, D)
pop_in(icon, 0, d=0.3, s0=100, dy=-70); L.append(icon)
n1 = text("TXT_Notif_Title", "INNER VOICE  ·  now", "Inter-SemiBold", 28, GRAY, (264, ny - 32), 0, D, align="left", tracking=40)
pop_in(n1, 0, d=0.3, s0=100, dy=-70); L.append(n1)
n2 = text("TXT_Notif_Body", "Take one more trade. You'll win it back.", "Inter-Bold", 36, WHITE, (264, ny + 24), 0, D, align="left", maxw=610)
pop_in(n2, 0, d=0.3, s0=100, dy=-70); L.append(n2)
btn = shape("SHP_TradeButton", [rect((380, 116), r=58, fill={"color": K([(35.02 - T, hex2rgb(YELLOW)), (35.24 - T, hex2rgb(RED))], "ease"), "opacity": 100}, name="Button")],
            (540, 1640), 33.56 - T, D, glow=0.3)
pop_in(btn, 33.56 - T, d=0.28, s0=60)
btn["tf"]["scale"] = add_keys(btn["tf"]["scale"], [(34.20 - T, [100, 100]), (34.27 - T, [90, 90]), (34.42 - T, [100, 100])], "out")
L.append(btn)
bt1 = text("TXT_Btn_PlaceTrade", "PLACE TRADE", "Inter-Black", 38, CARD, (0, 0), 33.56 - T, D, tracking=60)
bt1["parent"] = "SHP_TradeButton"; bt1["tf"]["opacity"] = K([(33.56 - T, 0), (33.66 - T, 100)], "ease"); fade_to(bt1, 35.02 - T, 35.16 - T, 100, 0); L.append(bt1)
bt2 = text("TXT_Btn_AllIn", "GO ALL IN", "Inter-Black", 38, "#FFFFFF", (0, 0), 35.10 - T, D, tracking=60)
bt2["parent"] = "SHP_TradeButton"; pop_in(bt2, 35.10 - T, d=0.25, s0=100, dy=18); bt2["tf"]["position"] = K([(35.10 - T, [0, 18]), (35.4 - T, [0, 0])], "out"); L.append(bt2)
rip = shape("SHP_TapRipple", [ellipse((180, 180), stroke=STROKE("#FFFFFF", 5))], (590, 1655), 34.24 - T, 34.75 - T)
rip["tf"]["scale"] = K([(34.24 - T, [10, 10]), (34.70 - T, [100, 100])], "out")
rip["tf"]["opacity"] = K([(34.24 - T, 100), (34.70 - T, 0)], "ease"); L.append(rip)
cur = shape("ICON_Cursor", [path([(0, 0), (0, 64), (16, 50), (28, 76), (40, 70), (28, 46), (48, 46)], closed=True,
                                 fill=FILL("#FFFFFF"), stroke=STROKE(CARD, 4), name="Arrow")], (860, 1830), 33.66 - T, 35.0 - T)
cur["tf"]["position"] = K([(33.66 - T, [880, 1860]), (34.16 - T, [588, 1652])], "inout")
cur["tf"]["scale"] = K([(34.18 - T, [100, 100]), (34.26 - T, [84, 84]), (34.42 - T, [100, 100])], ["out", "out"])
cur["tf"]["opacity"] = K([(33.66 - T, 0), (33.8 - T, 100), (34.75 - T, 100), (34.95 - T, 0)], ["ease", "lin", "ease"])
L.append(cur)

# ---------------------------------------------------------------- G08 Broken rules (36.22 - 37.37)
c, T = block("GFX08_MyRules", 36.22, f(1121), exit="zoom")
L = c["layers"]; D = c["dur"]; cy = 1515
L.append(card("CARD_Rules", 540, cy, 760, 360, 0, D))
L.append(text("TXT_MyRules", "MY RULES", "Inter-ExtraBold", 28, GRAY, (200, cy - 130), 0, D, align="left", tracking=160))
rules = ["1.  Max 2 trades a day", "2.  Always use a stop loss", "3.  No revenge trading"]
for j, r_ in enumerate(rules):
    y = cy - 50 + j * 82; ts = 36.36 + j * 0.2 - T
    t = text(f"TXT_Rule{j+1}", r_, "Inter-SemiBold", 40, WHITE, (200, y), 0, D, align="left")
    fade_to(t, ts, ts + 0.15, 100, 45); L.append(t)
    w = t["inkw"] + 30
    s = shape(f"SHP_Strike{j+1}", [path([(0, 0), (w, 0)], stroke=STROKE(RED, 7), trim={"start": 0, "end": K([(ts, 0), (ts + 0.18, 100)], "out")})],
              (185, y + 2), ts, D, glow=0.3)
    L.append(s)

# ---------------------------------------------------------------- G09 No strategy / course / mentor (39.48 - 43.42)
c, T = block("GFX09_NoSaviour", 39.48, 43.42)
L = c["layers"]; D = c["dur"]; cy = 1520
icons = {
 "STRATEGY": [rect((14, 46), (-24, 6), 3, fill=FILL(RED), name="Candle 1"), path([(-24, -26), (-24, 40)], stroke=STROKE(RED, 4), name="Wick 1"),
              rect((14, 34), (0, -8), 3, fill=FILL(CYAN), name="Candle 2"), path([(0, -36), (0, 20)], stroke=STROKE(CYAN, 4), name="Wick 2"),
              rect((14, 54), (24, -18), 3, fill=FILL(CYAN), name="Candle 3"), path([(24, -54), (24, 18)], stroke=STROKE(CYAN, 4), name="Wick 3")],
 "COURSE": [path([(0, -34), (52, -12), (0, 10), (-52, -12)], closed=True, fill=FILL(WHITE), name="Cap"),
            path([(-30, 2), (-30, 26), (0, 38), (30, 26), (30, 2)], stroke=STROKE(WHITE, 6), name="Band"),
            path([(46, -10), (46, 26)], stroke=STROKE(YELLOW, 5), name="Tassel")],
 "MENTOR": [ellipse((40, 40), (0, -20), fill=FILL(WHITE), name="Head"),
            path([(-38, 40), (38, 40)], closed=True, fill=FILL(WHITE), name="Body", it=[[0, 0], [0, 0]], ot=[[0, -44], [0, 0]])],
}
# fix mentor body as a proper dome
icons["MENTOR"][1] = path([(-40, 42), (40, 42)], closed=True, fill=FILL(WHITE), name="Shoulders", it=[[0, 0], [0, 0]], ot=[[0, 0], [0, 0]])
icons["MENTOR"][1]["verts"] = [[-40, 42], [0, 4], [40, 42]]
icons["MENTOR"][1]["it"] = [[0, 0], [-26, 0], [0, -22]]
icons["MENTOR"][1]["ot"] = [[0, -22], [26, 0], [0, 0]]
for j, (lab, tp, tx) in enumerate([("STRATEGY", 39.48, 39.98), ("COURSE", 40.66, 41.12), ("MENTOR", 41.66, 42.08)]):
    x = 225 + j * 315
    cd = card(f"CARD_{lab}", x, cy, 270, 300, tp - T, D, r=30)
    pop_in(cd, tp - T, d=0.3, s0=80); L.append(cd)
    ic = shape(f"ICON_{lab}", icons[lab], (x, cy - 40), tp - T, D)
    pop_in(ic, tp - T, d=0.3, s0=60); L.append(ic)
    tl = text(f"TXT_Label_{lab}", lab, "Inter-ExtraBold", 30, WHITE, (x, cy + 82), tp - T, D, tracking=120)
    pop_in(tl, tp - T, d=0.3, s0=100, dy=20); L.append(tl)
    for lyr in (cd, ic, tl):
        fade_to(lyr, tx - T, tx + 0.2 - T, 100, 40)
    a = 92
    xs = shape(f"SHP_Slash_{lab}", [path([(-a, -a), (a, a)], stroke=STROKE(RED, 12), trim={"start": 0, "end": K([(tx - T, 0), (tx + 0.16 - T, 100)], "out")}, name="Slash 1"),
                                    path([(a, -a), (-a, a)], stroke=STROKE(RED, 12), trim={"start": 0, "end": K([(tx + 0.1 - T, 0), (tx + 0.26 - T, 100)], "out")}, name="Slash 2")],
               (x, cy - 10), tx - T, D, glow=0.3)
    L.append(xs)

# ---------------------------------------------------------------- G10 Ending title (43.42 - end)
c, T = block("GFX10_RealityOfTrading", f(1303), DUR, enter="none", exit="none")
L = c["layers"]; D = c["dur"]
s1 = text("TXT_AndThats", "AND THAT'S", "Inter-Bold", 48, WHITE, (540, 840), 0, D, tracking=120)
pop_in(s1, 0, d=0.3, s0=100, dy=30); s1["tf"]["opacity"]["k"][-1][1] = 90; L.append(s1)
t1 = text("TXT_TheReality", "THE REALITY", "Anton-Regular", 176, WHITE, (540, 965), 44.02 - T, D, tracking=14, maxw=960, glow=0.25)
pop_in(t1, 44.02 - T, d=0.4, s0=118, fade=0.16, bl=26); L.append(t1)
t2 = text("TXT_OfTrading", "OF TRADING", "Anton-Regular", 176, YELLOW, (540, 1160), 44.50 - T, D, tracking=14, maxw=960, glow=0.4)
pop_in(t2, 44.50 - T, d=0.4, s0=118, fade=0.16, bl=26); L.append(t2)
ln = shape("SHP_Underline", [path([(-230, 0), (230, 0)], stroke=STROKE(YELLOW, 6), trim={"start": 0, "end": K([(44.72 - T, 0), (45.20 - T, 100)], "inout")})], (540, 1290), 44.72 - T, D, glow=0.35)
L.append(ln)
# whole title slow push (precomp layer)
main["layers"][-1]["tf"]["scale"] = K([(f(1303), [100, 100]), (DUR, [104, 104])], "lin")

# captions on top, audio separate
main["layers"].append(cl)
main["layers"].append(layer("AUDIO_Original_Voice", "audio", 0, DUR, 2))

spec = {"fps": FPS, "w": W, "h": H, "frames": NFR, "dur": round(DUR, 4),
        "footage": {"name": "VID_20261212_200227_941.mp4", "w": 720, "h": 1280},
        "main": main["name"], "comps": [main, caps] + precomps}
json.dump(spec, open(sys.argv[1], "w"), indent=1)
print("layers:", sum(len(c["layers"]) for c in spec["comps"]), "comps:", len(spec["comps"]))
