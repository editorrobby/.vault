"""The edit itself: every comp, layer and keyframe.

Times are seconds. Main comp is 1080x1920 @ 30 fps.
Each layer: type, name, in/out (comp-local), tr (anchor/position/scale/rotation/
opacity), fx (blur / glow), plus type-specific data. Keyframed values use
common.K(...) and every move is exactly two keyframes (start -> end).
"""
import json
import os
import re

from common import (FPS, W, H, K, SNAP, SMOOTH, ACCEL, LINEAR, cap_height,
                    fit_size, text_width, text_ink_box)

HERE = os.path.dirname(os.path.abspath(__file__))
FOOTAGE_NAME = "VID_20261212_194927_014.mp4"
DUR = 2242 / FPS  # 74.733 s (length of the audio)

# ------------------------------------------------------------ palette
# Pulled from the footage: near-black navy room, violet LED backlight,
# lavender highlight, and the warm red desk light (rare accent only).
BG = "#07050F"
VIOLET = "#5A2FFC"
VIOLET_DEEP = "#2E168F"
LAV = "#A893FF"
WHITE = "#F4F1FF"
MUTED = "#8F86B3"
RED = "#FF4A3D"
CARD = "#120D24"
CARD_LINE = "#3A2C7A"
TRACK = "#271E4D"

F_CAP = "Inter-Bold"
F_BIG = "Montserrat-BlackItalic"
F_BIG2 = "Montserrat-ExtraBoldItalic"
F_UI = "Inter-SemiBold"
F_UI_B = "Inter-Bold"
F_UI_M = "Inter-Medium"
F_NUM = "Inter-ExtraBold"

# AE label colours
L_FOOT, L_AUDIO, L_CAP, L_CARD, L_SCENE, L_BG, L_SHAPE, L_TEXT = 15, 9, 5, 8, 10, 12, 14, 2

GLOW_SOFT = {"radius": 60, "exposure": 0.22}
GLOW_MIN = {"radius": 40, "exposure": 0.14}


def r2(v):
    if isinstance(v, (list, tuple)):
        return [round(x, 2) for x in v]
    return round(v, 2)


# ------------------------------------------------------------ layer builders
def _tr(anchor=None, position=(W / 2, H / 2), scale=100, rotation=0, opacity=100):
    return {"anchor": anchor, "position": position, "scale": scale,
            "rotation": rotation, "opacity": opacity}


def text_layer(name, text, fname, size, color, pos, t_in, t_out, just="c",
               tracking=0, label=L_TEXT, counter=None, reveal=None, **tr):
    """pos = where the ink centre (just c) or ink left edge (just l) of the
    cap-height middle line sits."""
    shown = text
    if just == "c" and not counter and size > 90:
        size = fit_size(text, fname, size, 980, tracking)
    if counter:
        shown = counter["prefix"] + "{:,}".format(int(counter["final"])) + counter["suffix"]
    l, t, r, b = text_ink_box(shown, fname, size, tracking)
    lay = {
        "type": "text", "name": name, "in": t_in, "out": t_out, "label": label,
        "text": text, "font": fname, "size": size, "color": color,
        "tracking": tracking, "just": just,
        "ay": -cap_height(fname, size) / 2.0,  # anchor y (baseline = 0)
        "tr": _tr(position=pos, **tr), "fx": {},
    }
    if counter:
        lay["counter"] = counter
    if reveal is not None:
        lay["reveal"] = reveal
    return lay


def rect_layer(name, size, pos, t_in, t_out, rnd=0, fill=None, fill_op=100,
               stroke=None, sw=0, label=L_SHAPE, anchor=(0, 0), **tr):
    return {"type": "shape", "kind": "rect", "name": name, "in": t_in, "out": t_out,
            "label": label, "size": list(size), "round": rnd, "fill": fill,
            "fill_op": fill_op, "stroke": stroke, "sw": sw,
            "tr": _tr(anchor=list(anchor), position=pos, **tr), "fx": {}}


def ellipse_layer(name, d, pos, t_in, t_out, fill=None, fill_op=100, stroke=None,
                  sw=0, label=L_SHAPE, **tr):
    return {"type": "shape", "kind": "ellipse", "name": name, "in": t_in, "out": t_out,
            "label": label, "size": [d, d], "fill": fill, "fill_op": fill_op,
            "stroke": stroke, "sw": sw, "tr": _tr(anchor=[0, 0], position=pos, **tr),
            "fx": {}}


def path_layer(name, pts, pos, t_in, t_out, stroke=WHITE, sw=6, closed=False,
               trim=None, fill=None, fill_op=100, label=L_SHAPE, **tr):
    return {"type": "shape", "kind": "path", "name": name, "in": t_in, "out": t_out,
            "label": label, "pts": [list(p) for p in pts], "closed": closed,
            "fill": fill, "fill_op": fill_op, "stroke": stroke, "sw": sw,
            "trim": trim, "tr": _tr(anchor=[0, 0], position=pos, **tr), "fx": {}}


def bg_solid(name, t_in, t_out, start=(540, 260), c0="#3B1BB0", end=(540, 1750), c1=BG):
    return {"type": "solid", "name": name, "in": t_in, "out": t_out, "label": L_BG,
            "w": W, "h": H, "color": BG,
            "ramp": {"start": list(start), "c0": c0, "end": list(end), "c1": c1, "shape": "radial"},
            "tr": _tr(anchor=[W / 2, H / 2]), "fx": {}}


def precomp_layer(name, comp, start, t_in, t_out, label, anchor=None, pos=None, **tr):
    anchor = anchor or [W / 2, H / 2]
    pos = pos or list(anchor)
    return {"type": "precomp", "name": name, "comp": comp, "start": start,
            "in": t_in, "out": t_out, "label": label,
            "tr": _tr(anchor=list(anchor), position=pos, **tr), "fx": {}}


def pop(layer, t, dy=36, s0=None, blur0=14, d=0.27, fade=0.2):
    """Standard reveal: opacity, slide-up, de-blur (and optional scale) -
    two keyframes each."""
    x, y = layer["tr"]["position"]
    layer["tr"]["opacity"] = K((t, 0), (t + fade, 100), e=SMOOTH)
    if dy:
        layer["tr"]["position"] = K((t, [x, y + dy]), (t + d, [x, y]), e=SNAP)
    if s0 is not None:
        layer["tr"]["scale"] = K((t, s0), (t + d + 0.05, 100), e=SNAP)
    if blur0:
        layer["fx"]["blur"] = K((t, blur0), (t + d - 0.04, 0), e=SNAP)
    return layer


def comp(name, dur, layers, label=L_SCENE):
    return {"name": name, "w": W, "h": H, "fps": FPS, "dur": round(dur, 4),
            "layers": layers, "label": label}


# ------------------------------------------------------------ transcript
WORDS = json.load(open(os.path.join(HERE, "words_med.json")))
MOTION = json.load(open(os.path.join(HERE, "motion.json")))


def snap_cut(t, back=0.2, fwd=0.1):
    """Cut on action: move a cut to the strongest movement near t."""
    f0, f1 = int((t - back) * FPS), int((t + fwd) * FPS)
    sm = [sum(MOTION[max(0, i - 1):i + 2]) for i in range(len(MOTION))]
    best = max(range(max(1, f0), min(len(sm) - 1, f1) + 1), key=lambda i: sm[i])
    return best / FPS


# ------------------------------------------------------------ captions
# style | words. Word{n} = one caption word standing for n spoken tokens.
# 'x' pages hide captions (a full-screen graphic owns that moment).
CAPTION_SCRIPT = """
s:MY NAME IS / b:DEVIN JATTEAU
s:AND TODAY I WELCOME YOU TO / b:NEXUS
s:NEXUS IS A
x:5
s:THAT MAKES / b:MILLIONAIRES
b:FAMOUS / s:ON SOCIAL MEDIA
s:NOW, CURRENTLY WE ARE / b:ON THE HUNT
s:FOR SOME FULL-TIME{2} / b:VIDEO EDITORS
s:TO COME CREATE / b:HIGH-QUALITY{2} CONTENT
s:FOR MY OWN / b:SOCIAL MEDIA
s:AND WE ARE LOOKING FOR / b:THE BEST
b:VIDEO EDITOR / s:TO COME JOIN US
s:IN OUR / b:MISSION
s:AND I AM MORE THAN WILLING TO / b:PAY THE BEST
s:TO GET WHO I'M LOOKING FOR
s:AND ON TOP OF US BEING
s:WILLING TO / b:PAY THE BEST
s:IN MY OPINION, PRETTY / r:F*CKING / b:SICK
s:TO WORK WITH US
x:19
s:LAST TIME WE WENT TO / b:DUBAI
s:SO FOR EXAMPLE
s:HERE IS AN EDITOR IN THE / r:F*CKING / b:SKY
s:HERE IS AN EDITOR IN A / b:LAMBO
s:AND HERE IS ME / b:LOOKING SEXY
s:ON A / r:F*CKING / b:COUCH
s:AND ON TOP OF THE / b:EDITOR VACATIONS
s:I MEAN, WE GIVE / b:QUARTERLY BONUSES
s:WE ARE GOING TO BE WORKING WITH / b:THE BEST
b:MEDIA TEAM / s:IN THE WORLD
s:AND / b:BLAH BLAH BLAH
s:NOW, WITH ALL THIS SAID
s:ONE THING THAT I WILL SAY
s:IS THAT IF YOU HAVE EVER / s:SPOKEN WITH ANYONE
s:WHO HAS WORKED WITHIN / b:NEXUS
s:THEN YOU KNOW THAT
x:10
s:ESPECIALLY WITHIN / b:OUR VIDEO EDITING
s:SO IF YOU ARE LOOKING TO / b:GROW
s:NOT ONLY AS JUST LIKE / b:A VIDEO EDITOR
s:BUT THEN ALSO AS JUST LIKE / b:A PERSON
s:AND YOU WANT TO BE AROUND / b:OTHER PEOPLE
s:THAT ARE / b:LIKE THAT
s:AND THEN AS WELL AS / b:JOIN A TEAM
s:OF PEOPLE / b:LIKE THAT
s:THEN
x:7
s:WE TRULY ARE / b:THE BEST
s:AND WE LEAD THE / b:CONTENT INDUSTRY
s:AND WITH THAT
s:WE ARE ONLY LOOKING FOR / b:THE BEST
s:WE OWN / b:THE FINISH LINE
s:AND HOPEFULLY THIS TRIAL EDIT
b:EXCEEDS / s:THAT LINE
"""

CAP_STYLE = {
    "s": {"font": F_CAP, "size": 54, "color": WHITE, "lh": 74, "glow": None},
    "b": {"font": F_BIG, "size": 118, "color": LAV, "lh": 124, "glow": GLOW_MIN},
    "r": {"font": F_BIG, "size": 118, "color": RED, "lh": 124, "glow": GLOW_MIN},
}
CAP_CENTER_Y = 1150
CAP_MAX_W = 960


def build_captions():
    pages = []
    wi = 0
    for raw in CAPTION_SCRIPT.strip().splitlines():
        raw = raw.strip()
        if raw.startswith("x:"):
            n = int(raw[2:])
            pages.append({"skip": True, "t": WORDS[wi]["s"]})
            wi += n
            continue
        lines = []
        for part in raw.split(" / "):
            st, txt = part.split(":", 1)
            words = []
            for tok in txt.split():
                m = re.match(r"(.+)\{(\d+)\}$", tok)
                n = int(m.group(2)) if m else 1
                words.append({"w": m.group(1) if m else tok, "t": WORDS[wi]["s"]})
                wi += n
            lines.append({"style": st, "words": words})
        pages.append({"skip": False, "t": lines[0]["words"][0]["t"], "lines": lines})
    assert wi == len(WORDS), (wi, len(WORDS))

    layers = []
    for pi, pg in enumerate(pages):
        if pg["skip"]:
            continue
        t_out = pages[pi + 1]["t"] if pi + 1 < len(pages) else DUR
        # vertical layout
        lhs = [CAP_STYLE[l["style"]]["lh"] for l in pg["lines"]]
        y = CAP_CENTER_Y - sum(lhs) / 2.0
        for li, line in enumerate(pg["lines"]):
            stl = CAP_STYLE[line["style"]]
            yc = y + lhs[li] / 2.0
            y += lhs[li]
            full = " ".join(w["w"] for w in line["words"])
            size = fit_size(full, stl["font"], stl["size"], CAP_MAX_W)
            space = text_width("H H", stl["font"], size) - text_width("HH", stl["font"], size)
            widths = [text_width(w["w"], stl["font"], size) for w in line["words"]]
            x = W / 2.0 - (sum(widths) + space * (len(widths) - 1)) / 2.0
            for w, ww in zip(line["words"], widths):
                t0 = max(0.0, w["t"] - 0.04)
                lay = text_layer("CAP %02d | %s" % (pi + 1, w["w"]), w["w"], stl["font"], size,
                                 stl["color"], [r2(x + ww / 2.0), r2(yc)], round(t0, 3),
                                 round(t_out, 3), label=L_CAP)
                big = line["style"] != "s"
                pop(lay, t0, dy=30 if not big else 0, s0=70 if big else None,
                    blur0=12, d=0.24)
                if stl["glow"]:
                    lay["fx"]["glow"] = stl["glow"]
                layers.append(lay)
                x += ww + space
    layers.reverse()  # later words on top
    return comp("CAPTIONS", DUR, layers, label=L_CAP), pages


# ------------------------------------------------------------ UI cards
CX = W / 2
CARD_W = 920
LEFT = CX - CARD_W / 2 + 56  # inner left edge


def card_bg(cy, h, d):
    return rect_layer("Card BG", (CARD_W, h), [CX, cy], 0, d, rnd=44, fill=CARD,
                      fill_op=88, stroke=CARD_LINE, sw=2)


def small_label(text, pos, t_in, d, color=MUTED, just="l"):
    return text_layer(text.title() + " Label", text, F_UI, 28, color, pos, t_in, d,
                      just=just, tracking=140)


def check_row(name, text, y, t, d, x=LEFT, size=44):
    """Ring + text; on `t` the ring fills violet and a check draws on."""
    ring = ellipse_layer(name + " Ring", 46, [x + 23, y], 0, d, stroke=LAV, sw=3)
    dot = ellipse_layer(name + " Fill", 46, [x + 23, y], t, d, fill=VIOLET)
    dot["tr"]["scale"] = K((t, 0), (t + 0.25, 100))
    chk = path_layer(name + " Check", [(-10, 1), (-3, 8), (11, -7)], [x + 23, y], t, d,
                     stroke=WHITE, sw=5, trim=K((t + 0.08, 0), (t + 0.3, 100)))
    txt = text_layer(name + " Text", text, F_UI, size, WHITE, [x + 76, y], 0, d, just="l")
    txt["tr"]["opacity"] = K((t, 45), (t + 0.2, 100), e=SMOOTH)
    return [chk, dot, ring, txt]


def card_comp_layer(name, comp_obj, t_in, t_out, cy):
    lay = precomp_layer(name, comp_obj["name"], t_in, t_in, t_out, L_CARD,
                        anchor=[CX, cy], pos=[CX, cy])
    lay["tr"]["position"] = K((t_in, [CX, cy + 90]), (t_in + 0.4, [CX, cy]))
    lay["tr"]["scale"] = K((t_in, 90), (t_in + 0.4, 100))
    lay["tr"]["opacity"] = K((t_in, 0), (t_in + 0.2, 100), (t_out - 0.17, 100), (t_out, 0),
                             e=[SMOOTH, LINEAR, SMOOTH])
    lay["fx"]["blur"] = K((t_in, 16), (t_in + 0.25, 0))
    return lay


def card_hiring(t0, t1):
    d = t1 - t0
    cy, h = 1545, 430
    top = cy - h / 2
    L = []
    pill = rect_layer("Hiring Pill", (250, 58), [LEFT + 125, top + 72], 0, d, rnd=29, fill=VIOLET)
    dot = ellipse_layer("Hiring Dot", 14, [LEFT + 32, top + 72], 0, d, fill=WHITE)
    dot["tr"]["opacity"] = K((0.3, 100), (0.9, 30), e=SMOOTH)
    ptxt = text_layer("Hiring Pill Text", "NOW HIRING", F_UI_B, 26, WHITE, [LEFT + 52, top + 72],
                      0, d, just="l", tracking=100)
    title = text_layer("Role Title", "Full-Time Video Editor", F_UI_B, 60, WHITE,
                       [LEFT, top + 165], 0, d, just="l")
    L += [ptxt, dot, pill, title]
    L += check_row("Row1", "High-quality content", top + 270, 12.04 - t0, d)
    L += check_row("Row2", "Made for social media", top + 350, 13.76 - t0, d)
    L.append(card_bg(cy, h, d))
    return comp("CARD 01 | Now Hiring", d, L, L_CARD), cy


def card_search(t0, t1):
    d = t1 - t0
    cy = 1500
    L = []
    bar = rect_layer("Search Bar", (CARD_W, 124), [CX, cy - 60], 0, d, rnd=62, fill=CARD,
                     fill_op=92, stroke=LAV, sw=3)
    icon_c = ellipse_layer("Search Icon Ring", 34, [LEFT + 12, cy - 66], 0, d, stroke=LAV, sw=5)
    icon_h = path_layer("Search Icon Handle", [(0, 0), (12, 12)], [LEFT + 25, cy - 53], 0, d,
                        stroke=LAV, sw=5)
    q = text_layer("Search Text", "the best video editor", F_UI_M, 48, WHITE,
                   [LEFT + 58, cy - 60], 0, d, just="l",
                   reveal=K((15.52 - t0, 0), (16.44 - t0, 100), e=LINEAR))
    caret = rect_layer("Caret", (4, 56), [LEFT + 58 + text_width("the best video editor", F_UI_M, 48) + 14, cy - 60],
                       16.44 - t0, d, fill=LAV)
    caret["tr"]["opacity"] = K((16.44 - t0, 100), (16.9 - t0, 0), e=LINEAR)
    tj = 16.9 - t0
    res = rect_layer("Result Chip", (640, 104), [CX, cy + 92], tj, d, rnd=52, fill=VIOLET)
    res["tr"]["scale"] = K((tj, 60), (tj + 0.3, 100))
    res["fx"]["glow"] = GLOW_MIN
    rtxt = text_layer("Result Text", "JOIN OUR MISSION  →", F_UI_B, 40, WHITE, [CX, cy + 92],
                      tj, d, tracking=40)
    pop(rtxt, tj + 0.06, dy=0, blur0=8, d=0.22)
    L += [rtxt, res, caret, q, icon_h, icon_c, bar]
    return comp("CARD 02 | Search", d, L, L_CARD), cy


def card_pay(t0, t1):
    d = t1 - t0
    cy, h = 1545, 330
    top = cy - h / 2
    L = []
    lab = small_label("COMPENSATION", [LEFT, top + 62], 0, d)
    big = text_layer("Pay Title", "PAY THE BEST", F_BIG2, 84, LAV, [LEFT, top + 145], 0, d, just="l")
    big["fx"]["glow"] = GLOW_MIN
    tw = CARD_W - 112
    track = rect_layer("Meter Track", (tw, 22), [LEFT + tw / 2, top + 245], 0, d, rnd=11, fill=TRACK)
    tf = 19.68 - t0
    fill = rect_layer("Meter Fill", (tw, 22), [LEFT, top + 245], 0, d, rnd=11, fill=LAV,
                      anchor=(-tw / 2, 0))
    fill["tr"]["scale"] = K((tf, [0, 100]), (tf + 0.9, [100, 100]))
    mx = text_layer("Meter Max", "MAX", F_UI_B, 30, LAV, [LEFT + tw, top + 62], 0, d, just="l",
                    tracking=120)
    mx["tr"]["position"] = [LEFT + tw - text_width("MAX", F_UI_B, 30, 120), top + 62]
    pop(mx, tf + 0.8, dy=14, blur0=6, d=0.2)
    L += [mx, fill, track, big, lab, card_bg(cy, h, d)]
    return comp("CARD 03 | Pay The Best", d, L, L_CARD), cy


def card_growth(t0, t1):
    d = t1 - t0
    cy, h = 1545, 420
    top = cy - h / 2
    L = []
    lab = small_label("AUDIENCE GROWTH", [LEFT, top + 62], 0, d)
    title = text_layer("Growth Title", "Millionaires, made famous", F_UI_B, 50, WHITE,
                       [LEFT, top + 130], 0, d, just="l")
    gx0, gx1 = LEFT, LEFT + CARD_W - 112
    gy0, gy1 = top + 370, top + 190
    grid = []
    for i, gy in enumerate([gy0, (gy0 + gy1) / 2, gy1]):
        grid.append(path_layer("Grid %d" % (i + 1), [(gx0, 0), (gx1, 0)], [0, gy], 0, d,
                               stroke=TRACK, sw=2))
    pts = [(0.0, 0.92), (0.16, 0.8), (0.3, 0.84), (0.46, 0.6), (0.6, 0.64), (0.76, 0.34), (0.88, 0.22), (1.0, 0.0)]
    P = [(gx0 + (gx1 - gx0) * a, gy1 + (gy0 - gy1) * b) for a, b in pts]
    tc = 6.28 - t0
    line = path_layer("Growth Line", P, [0, 0], 0, d, stroke=LAV, sw=7,
                      trim=K((tc, 0), (tc + 1.1, 100)))
    line["fx"]["glow"] = GLOW_MIN
    end = ellipse_layer("Growth Dot", 24, list(P[-1]), tc + 1.05, d, fill=WHITE)
    end["tr"]["scale"] = K((tc + 1.05, 0), (tc + 1.3, 100))
    tag = rect_layer("Famous Tag", (190, 56), [P[-1][0] - 95, P[-1][1] + 62], tc + 1.1, d,
                     rnd=28, fill=VIOLET)
    tagt = text_layer("Famous Tag Text", "FAMOUS", F_UI_B, 26, WHITE, [P[-1][0] - 95, P[-1][1] + 62],
                      tc + 1.1, d, tracking=120)
    pop(tag, tc + 1.1, dy=20, blur0=0, d=0.25)
    pop(tagt, tc + 1.1, dy=20, blur0=0, d=0.25)
    L += [tagt, tag, end, line] + grid + [title, lab, card_bg(cy, h, d)]
    return comp("CARD 04 | Audience Growth", d, L, L_CARD), cy


def card_boarding(t0, t1):
    d = t1 - t0
    cy, h = 1545, 430
    top = cy - h / 2
    L = []
    lab = small_label("BOARDING PASS  ·  TEAM TRIP", [LEFT, top + 62], 0, d)
    perf = path_layer("Perforation", [(LEFT, 0), (LEFT + CARD_W - 112, 0)], [0, top + 110], 0, d,
                      stroke=TRACK, sw=2)
    lx, rx = LEFT, LEFT + CARD_W - 112
    frm = text_layer("From Label", "FROM", F_UI, 26, MUTED, [lx, top + 170], 0, d, just="l", tracking=140)
    code1 = text_layer("From Code", "NXS", F_BIG, 110, WHITE, [lx, top + 255], 0, d, just="l")
    city1 = text_layer("From City", "Nexus HQ", F_UI, 34, MUTED, [lx, top + 340], 0, d, just="l")
    w2 = text_width("DXB", F_BIG, 110)
    to = text_layer("To Label", "TO", F_UI, 26, MUTED, [rx - text_width("TO", F_UI, 26, 140), top + 170],
                    0, d, just="l", tracking=140)
    code2 = text_layer("To Code", "DXB", F_BIG, 110, LAV, [rx - w2, top + 255], 0, d, just="l")
    code2["fx"]["glow"] = GLOW_MIN
    city2 = text_layer("To City", "Dubai", F_UI, 34, MUTED, [rx - text_width("Dubai", F_UI, 34), top + 340],
                       0, d, just="l")
    ax0, ax1, ay = lx + 300, rx - 290, top + 255
    route = path_layer("Route Line", [(ax0, 0), (ax1, 0)], [0, ay], 0, d, stroke=LAV, sw=4,
                       trim=K((0.15, 0), (0.75, 100)))
    plane = ellipse_layer("Route Dot", 22, [ax0, ay], 0, d, fill=WHITE)
    plane["tr"]["position"] = K((0.15, [ax0, ay]), (0.75, [ax1, ay]))
    plane["fx"]["glow"] = GLOW_MIN
    pop(code2, 0.7, dy=0, s0=70, blur0=10, d=0.25)
    L += [plane, route, city2, code2, to, city1, code1, frm, perf, lab, card_bg(cy, h, d)]
    return comp("CARD 05 | Boarding Pass DXB", d, L, L_CARD), cy


def card_examples(t0, t1, times, texts):
    d = t1 - t0
    ys = [1395, 1535, 1675]
    L = []
    for i, (t, txt, y) in enumerate(zip(times, texts, ys)):
        lt = t - t0
        nm = "Example %02d" % (i + 1)
        chip = rect_layer(nm + " Chip", (CARD_W, 116), [CX, y], lt, d, rnd=58, fill=CARD,
                          fill_op=90, stroke=CARD_LINE, sw=2)
        num = ellipse_layer(nm + " Num BG", 72, [LEFT + 26, y], lt, d, fill=VIOLET)
        numt = text_layer(nm + " Num", "%02d" % (i + 1), F_UI_B, 30, WHITE, [LEFT + 26, y], lt, d)
        tx = text_layer(nm + " Text", txt, F_UI, 46, WHITE, [LEFT + 92, y], lt, d, just="l")
        grp = [numt, num, tx, chip]
        for g in grp:
            pop(g, lt, dy=50, blur0=10, d=0.3)
        if i < 2:  # dim when the next one lands
            nt = times[i + 1] - t0
            for g in grp:
                g["tr"]["opacity"] = K((lt, 0), (lt + 0.2, 100), (nt, 100), (nt + 0.25, 45),
                                       e=[SMOOTH, LINEAR, SMOOTH])
        L += grp
    return comp("CARD 06 | Examples", d, L, L_CARD), 1535


def card_perks(t0, t1):
    d = t1 - t0
    cy, h = 1545, 440
    top = cy - h / 2
    L = [small_label("THE PERKS", [LEFT, top + 62], 0, d)]
    L += check_row("Perk1", "Editor vacations", top + 150, 38.64 - t0, d)
    L += check_row("Perk2", "Quarterly bonuses", top + 245, 39.98 - t0, d)
    L += check_row("Perk3", "Best media team in the world", top + 340, 42.20 - t0, d)
    L.append(card_bg(cy, h, d))
    return comp("CARD 07 | Perks", d, L, L_CARD), cy


def card_timeline(t0, t1):
    d = t1 - t0
    cy, h = 1545, 400
    top = cy - h / 2
    L = [small_label("VIDEO EDITING  ·  TIMELINE", [LEFT, top + 62], 0, d)]
    tracks = [(0.00, 0.62, VIOLET), (0.10, 0.88, LAV), (0.22, 0.55, "#3D6BFF"), (0.05, 0.95, RED)]
    tw = CARD_W - 112
    for i, (a, b, col) in enumerate(tracks):
        y = top + 140 + i * 62
        bg = rect_layer("Track %d BG" % (i + 1), (tw, 40), [LEFT + tw / 2, y], 0, d, rnd=10, fill=TRACK)
        w = (b - a) * tw
        clip = rect_layer("Clip %d" % (i + 1), (w, 40), [LEFT + a * tw, y], 0, d, rnd=10, fill=col,
                          fill_op=90 if col != RED else 70, anchor=(-w / 2, 0))
        ts = 0.15 + i * 0.12
        clip["tr"]["scale"] = K((ts, [0, 100]), (ts + 0.5, [100, 100]))
        L += [clip, bg]
    ph_y0, ph_y1 = top + 112, top + 352
    head = path_layer("Playhead", [(0, ph_y0), (0, ph_y1)], [LEFT + 20, 0], 0, d, stroke=WHITE, sw=4)
    head["tr"]["position"] = K((0.2, [LEFT + 20, 0]), (d - 0.2, [LEFT + tw * 0.9, 0]), e=SMOOTH)
    L.insert(0, head)
    L.append(card_bg(cy, h, d))
    return comp("CARD 08 | Editing Timeline", d, L, L_CARD), cy


def card_grow(t0, t1):
    d = t1 - t0
    cy, h = 1545, 380
    top = cy - h / 2
    L = [small_label("LEVEL UP", [LEFT, top + 62], 0, d)]
    tw = CARD_W - 112
    for i, (txt, t) in enumerate([("As a video editor", 57.52), ("As a person", 59.10)]):
        y = top + 140 + i * 120
        lt = t - t0
        tx = text_layer("Grow Row %d Text" % (i + 1), txt, F_UI, 42, WHITE, [LEFT, y], 0, d, just="l")
        trk = rect_layer("Grow Row %d Track" % (i + 1), (tw, 16), [LEFT + tw / 2, y + 52], 0, d,
                         rnd=8, fill=TRACK)
        fl = rect_layer("Grow Row %d Fill" % (i + 1), (tw, 16), [LEFT, y + 52], 0, d, rnd=8, fill=LAV,
                        anchor=(-tw / 2, 0))
        fl["tr"]["scale"] = K((lt, [0, 100]), (lt + 0.8, [100, 100]))
        L += [fl, trk, tx]
    L.append(card_bg(cy, h, d))
    return comp("CARD 09 | Grow", d, L, L_CARD), cy


def card_team(t0, t1):
    d = t1 - t0
    cy = 1560
    L = []
    n, sp = 5, 150
    cols = [VIOLET, "#7A55FF", LAV, "#7A55FF", VIOLET]
    tl = 62.18 - t0
    for i in range(n):
        x = CX + (i - (n - 1) / 2) * sp
        t = tl + i * 0.07
        nm = "Avatar %d" % (i + 1)
        ring = ellipse_layer(nm + " BG", 124, [x, cy], t, d, fill=CARD, stroke=cols[i], sw=4)
        head = ellipse_layer(nm + " Head", 40, [x, cy - 16], t, d, fill=cols[i])
        body = path_layer(nm + " Body", [(-30, 40), (-24, 18), (0, 8), (24, 18), (30, 40)],
                          [x, cy], t, d, stroke=None, sw=0, closed=True, fill=cols[i])
        for g in (body, head, ring):
            g["tr"]["scale"] = K((t, 0), (t + 0.3, 100))
            g["tr"]["anchor"] = [0, 0]
        # scale around the avatar centre: put head/body anchor at avatar centre
        head["tr"]["anchor"] = [0, 16]
        head["tr"]["position"] = [x, cy]
        L += [body, head, ring]
    lab = text_layer("Team Label", "JOIN THE TEAM", F_UI_B, 34, LAV, [CX, cy + 125], tl + 0.3, d, tracking=160)
    pop(lab, tl + 0.3, dy=20, blur0=8)
    L.insert(0, lab)
    return comp("CARD 10 | Team", d, L, L_CARD), cy


def card_leader(t0, t1):
    d = t1 - t0
    cy, h = 1545, 420
    top = cy - h / 2
    L = [small_label("CONTENT INDUSTRY", [LEFT, top + 62], 0, d)]
    tw = CARD_W - 112
    rows = [("1", "NEXUS", 1.0), ("2", "", 0.62), ("3", "", 0.44)]
    for i, (rk, nm, frac) in enumerate(rows):
        y = top + 150 + i * 92
        t = (67.74 - t0) + (2 - i) * 0.08
        hi = i == 0
        rect = rect_layer("Rank %s Bar" % rk, (tw * frac, 70), [LEFT, y], t, d, rnd=20,
                          fill=VIOLET if hi else TRACK, anchor=(-tw * frac / 2, 0))
        rect["tr"]["scale"] = K((t, [0, 100]), (t + 0.45, [100, 100]))
        num = text_layer("Rank %s Num" % rk, rk, F_BIG, 46, WHITE if hi else MUTED, [LEFT + 36, y], t, d)
        pop(num, t + 0.1, dy=0, blur0=6, d=0.2)
        L += [num, rect]
        if nm:
            tx = text_layer("Rank %s Name" % rk, nm, F_BIG, 46, WHITE, [LEFT + 86, y], t, d, just="l")
            pop(tx, t + 0.15, dy=0, blur0=8, d=0.22)
            rect["fx"]["glow"] = GLOW_MIN
            L.insert(0, tx)
    L.append(card_bg(cy, h, d))
    return comp("CARD 11 | Leaderboard", d, L, L_CARD), cy


def card_finish(t0, t1):
    d = t1 - t0
    y = 1580
    L = []
    x0, x1, fx = 110, 970, 680
    track = path_layer("Track Line", [(x0, 0), (x1, 0)], [0, y], 0, d, stroke=TRACK, sw=6,
                       trim=K((0, 0), (0.6, 100)))
    flag = path_layer("Finish Line", [(0, -80), (0, 80)], [fx, y], 0.4, d, stroke=WHITE, sw=8)
    flag["tr"]["scale"] = K((0.4, [100, 0]), (0.7, [100, 100]))
    flag["fx"]["glow"] = GLOW_MIN
    flab = text_layer("Finish Label", "FINISH LINE", F_UI_B, 28, WHITE, [fx, y - 120], 0.64, d, tracking=160)
    pop(flab, 0.64, dy=16, blur0=6)
    te = 73.04 - t0
    pill_w = 250
    pill = rect_layer("Edit Pill", (pill_w, 76), [x0 + pill_w / 2, y], 1.0, d, rnd=38, fill=VIOLET)
    ptx = text_layer("Edit Pill Text", "THIS EDIT", F_UI_B, 30, WHITE, [x0 + pill_w / 2, y], 1.0, d, tracking=120)
    for g in (pill, ptx):
        x_ = g["tr"]["position"][0]
        g["tr"]["opacity"] = K((1.0, 0), (1.2, 100), e=SMOOTH)
        g["tr"]["position"] = K((te, [x_, y]), (te + 0.8, [x_ + (fx + 40 + pill_w / 2) - (x0 + pill_w / 2), y]))
    pill["fx"]["glow"] = GLOW_SOFT
    L += [ptx, pill, flab, flag, track]
    return comp("CARD 12 | Finish Line", d, L, L_CARD), y


# ------------------------------------------------------------ full-screen scenes
def scene_layer(name, comp_obj, T0, T1):
    lay = precomp_layer(name, comp_obj["name"], T0, T0, T1, L_SCENE)
    lay["tr"]["scale"] = K((T0, 115), (T0 + 0.3, 100))
    lay["fx"]["blur"] = K((T0, 22), (T0 + 0.22, 0))
    lay["repeat_edges"] = True
    return lay


def scene_7fig(T0, T1):
    d = T1 - T0
    L = []
    a = text_layer("MULTI", "MULTI", F_UI_B, 64, WHITE, [CX, 700], 0, d, tracking=120)
    pop(a, 0, dy=0, blur0=0, fade=0.07)
    b = text_layer("7-FIGURE", "7-FIGURE", F_BIG, 210, LAV, [CX, 880], 0.24, d)
    pop(b, 0.24, dy=0, s0=78, blur0=18, d=0.3)
    b["fx"]["glow"] = GLOW_SOFT
    c = text_layer("CONTENT COMPANY", "CONTENT COMPANY", F_UI_B, 60, WHITE, [CX, 1060], 0.68, d, tracking=60)
    pop(c, 0.68, dy=24, blur0=10)
    cnt = text_layer("Counter $", "$0", F_NUM, 72, MUTED, [CX, 1250], 0.3, d,
                     counter={"prefix": "$", "suffix": "+", "final": 1000000,
                              "k": K((0.3, 0), (1.2, 1000000))})
    pop(cnt, 0.3, dy=20, blur0=8)
    L += [cnt, c, b, a, bg_solid("BG Gradient", 0, d)]
    return comp("SCENE 01 | Multi 7-Figure", d, L)


def scene_trips(T0, T1):
    d = T1 - T0
    L = []
    t = lambda x: round(x - T0, 3)
    a = text_layer("FOR STARTERS", "FOR STARTERS", F_UI_B, 52, MUTED, [CX, 560], 0, d, tracking=160)
    pop(a, 0, dy=0, blur0=0, fade=0.07)
    b = text_layer("SICK TRIPS", "SICK TRIPS", F_BIG, 170, LAV, [CX, 720], t(26.30), d)
    pop(b, t(26.30), dy=0, s0=78, blur0=16, d=0.3)
    b["fx"]["glow"] = GLOW_SOFT
    c = text_layer("WITH THE EDITING TEAM", "WITH THE EDITING TEAM", F_UI_B, 56, WHITE, [CX, 875], t(26.66), d)
    pop(c, t(26.66), dy=22, blur0=10)
    al = text_layer("AT LEAST", "AT LEAST", F_UI_B, 44, MUTED, [CX, 1040], t(27.36), d, tracking=160)
    pop(al, t(27.36), dy=18, blur0=8)
    n = text_layer("Counter 4X", "0X", F_BIG, 330, WHITE, [CX, 1260], t(27.60), d,
                   counter={"prefix": "", "suffix": "X", "final": 4, "k": K((t(27.60), 0), (t(27.95), 4))})
    pop(n, t(27.60), dy=0, s0=70, blur0=18, d=0.3)
    n["fx"]["glow"] = GLOW_MIN
    py = text_layer("A YEAR", "A YEAR", F_UI_B, 56, LAV, [CX, 1470], t(28.10), d, tracking=200)
    pop(py, t(28.10), dy=22, blur0=10)
    L += [py, n, al, c, b, a, bg_solid("BG Gradient", 0, d)]
    return comp("SCENE 02 | Sick Trips 4X", d, L)


def scene_standards(T0, T1):
    d = T1 - T0
    t = lambda x: round(x - T0, 3)
    L = []
    a = text_layer("WE HAVE THE", "WE HAVE THE", F_UI_B, 56, WHITE, [CX, 640], 0, d, tracking=80)
    pop(a, 0, dy=0, blur0=0, fade=0.07)
    b = text_layer("HIGHEST", "HIGHEST", F_BIG, 200, LAV, [CX, 810], t(51.04), d)
    pop(b, t(51.04), dy=0, s0=78, blur0=18, d=0.3)
    b["fx"]["glow"] = GLOW_SOFT
    c = text_layer("STANDARDS", "STANDARDS", F_BIG, 150, WHITE, [CX, 975], t(51.34), d)
    pop(c, t(51.34), dy=0, s0=82, blur0=14, d=0.3)
    tw = 800
    trk = rect_layer("Bar Track", (tw, 24), [CX, 1180], 0, d, rnd=12, fill=TRACK)
    tf = t(51.5)
    fl = rect_layer("Bar Fill", (tw, 24), [CX - tw / 2, 1180], 0, d, rnd=12, fill=LAV, anchor=(-tw / 2, 0))
    fl["tr"]["scale"] = K((tf, [0, 100]), (tf + 0.8, [100, 100]))
    fl["fx"]["glow"] = GLOW_MIN
    lo = text_layer("Bar Label", "THE STANDARD", F_UI, 28, MUTED, [CX - tw / 2, 1130], 0, d, just="l", tracking=140)
    mx = text_layer("Bar Max", "MAX", F_UI_B, 28, LAV, [CX + tw / 2 - text_width("MAX", F_UI_B, 28, 140), 1130],
                    tf + 0.7, d, just="l", tracking=140)
    pop(mx, tf + 0.7, dy=12, blur0=6, d=0.2)
    e = text_layer("IN EVERYTHING WE DO", "IN EVERYTHING WE DO", F_UI_B, 54, WHITE, [CX, 1330], t(52.04), d)
    pop(e, t(52.04), dy=22, blur0=10)
    L += [e, mx, lo, fl, trk, c, b, a, bg_solid("BG Gradient", 0, d)]
    return comp("SCENE 03 | Highest Standards", d, L)


def scene_team(T0, T1):
    d = T1 - T0
    t = lambda x: round(x - T0, 3)
    L = []
    a = text_layer("THE", "THE", F_UI_B, 56, MUTED, [CX, 720], 0, d, tracking=200)
    pop(a, 0, dy=0, blur0=0, fade=0.07)
    b = text_layer("NEXUS MEDIA", "NEXUS MEDIA", F_BIG, fit_size("NEXUS MEDIA", F_BIG, 150, 940), WHITE,
                   [CX, 880], t(64.66), d)
    pop(b, t(64.66), dy=0, s0=80, blur0=16, d=0.3)
    c = text_layer("TEAM", "TEAM", F_BIG, 200, LAV, [CX, 1060], t(65.16), d)
    pop(c, t(65.16), dy=0, s0=75, blur0=18, d=0.3)
    c["fx"]["glow"] = GLOW_SOFT
    ty = t(65.44)
    pill = rect_layer("For You Pill", (560, 132), [CX, 1270], ty, d, rnd=66, stroke=LAV, sw=4)
    pill["tr"]["scale"] = K((ty, [40, 100]), (ty + 0.35, [100, 100]))
    pill["tr"]["opacity"] = K((ty, 0), (ty + 0.15, 100), e=SMOOTH)
    pill["fx"]["glow"] = GLOW_MIN
    ft = text_layer("IS FOR YOU", "IS FOR YOU", F_UI_B, 66, WHITE, [CX, 1270], ty + 0.12, d, tracking=40)
    pop(ft, ty + 0.12, dy=0, blur0=12, d=0.25)
    L += [ft, pill, c, b, a, bg_solid("BG Gradient", 0, d)]
    return comp("SCENE 04 | Nexus Media Team", d, L)


# ------------------------------------------------------------ footage edit
FOCUS = (540, 560)  # zoom around the face


def foot_xform(z):
    """AE scale/position for zoom z (1 = fill frame) around FOCUS."""
    sc = 150.0 * z
    px = FOCUS[0] + (W / 2 - FOCUS[0]) * z
    py = FOCUS[1] + (H / 2 - FOCUS[1]) * z
    return r2(sc), r2([px, py])


def footage_seg(i, a, b, z0, z1=None, trans_in=False, trans_out=False, push_ease=SMOOTH):
    z1 = z0 if z1 is None else z1
    lay = {"type": "footage", "name": "FOOTAGE %02d" % i, "in": round(a, 3), "out": round(b, 3),
           "label": L_FOOT, "tr": _tr(anchor=[360, 640]), "fx": {}, "repeat_edges": True}
    sk, pk, es = [], [], []
    if trans_in:
        s, p = foot_xform(z0 * 1.25)
        sk.append((a, s)); pk.append((a, p))
        s, p = foot_xform(z0)
        sk.append((a + 0.3, s)); pk.append((a + 0.3, p)); es.append(SNAP)
        lay["fx"]["blur"] = K((a, 22), (a + 0.22, 0))
    else:
        s, p = foot_xform(z0)
        sk.append((a, s)); pk.append((a, p))
    if z1 != z0:
        s, p = foot_xform(z1)
        tz = b - (0.13 if trans_out else 0)
        sk.append((tz, s)); pk.append((tz, p)); es.append(push_ease)
    if trans_out:
        if z1 == z0:
            s, p = foot_xform(z0)
            sk.append((b - 0.13, s)); pk.append((b - 0.13, p)); es.append(LINEAR)
        s, p = foot_xform(z1 * 1.3)
        sk.append((b, s)); pk.append((b, p)); es.append(ACCEL)
        lay["fx"]["blur"] = K((b - 0.13, 0), (b, 24), e=ACCEL)
    if len(sk) == 1:
        lay["tr"]["scale"], lay["tr"]["position"] = sk[0][1], pk[0][1]
    else:
        e = es[0] if len(es) == 1 else es
        lay["tr"]["scale"] = K(*sk, e=e)
        lay["tr"]["position"] = K(*pk, e=e)
    return lay


def build():
    cap_comp, pages = build_captions()
    comps = [cap_comp]
    main = []

    # full-screen scenes (cut on the spoken word)
    scenes = [(4.56, 5.92, scene_7fig), (25.38, 28.84, scene_trips),
              (50.62, 52.96, scene_standards), (64.40, 66.50, scene_team)]
    scene_layers = []
    for T0, T1, fn in scenes:
        c = fn(T0, T1)
        comps.append(c)
        scene_layers.append(scene_layer(c["name"], c, T0, T1))

    # cards (lower area, under the captions)
    cards = [
        (5.92, 8.62, card_growth), (9.96, 14.50, card_hiring), (15.40, 18.50, card_search),
        (18.56, 21.00, card_pay), (28.84, 30.60, card_boarding),
        (30.60, 37.70, lambda a, b: card_examples(a, b, [30.64, 33.10, 35.02],
                                                  ["Editor in the sky", "Editor in a Lambo", "Me on a couch"])),
        (38.10, 44.40, card_perks), (52.96, 55.20, card_timeline), (55.24, 59.42, card_grow),
        (61.58, 63.80, card_team), (67.60, 68.88, card_leader), (70.70, DUR, card_finish),
    ]
    card_layers = []
    for a, b, fn in cards:
        c, cy = fn(a, b)
        comps.append(c)
        lay = card_comp_layer(c["name"], c, a, b, cy)
        if b >= DUR - 0.01:  # last one: no fade out
            lay["tr"]["opacity"] = K((a, 0), (a + 0.2, 100), e=SMOOTH)
        card_layers.append(lay)

    # footage cuts: punch-ins land on movement (cut on action)
    c = {k: snap_cut(k) for k in [8.72, 14.52, 21.04, 30.64, 38.10, 45.36, 55.24, 59.44, 68.90]}
    segs = [
        footage_seg(1, 0.0, 4.56, 1.0, 1.06, trans_out=True),
        footage_seg(2, 5.92, c[8.72], 1.0, trans_in=True),
        footage_seg(3, c[8.72], c[14.52], 1.15),
        footage_seg(4, c[14.52], c[21.04], 1.0),
        footage_seg(5, c[21.04], 25.38, 1.12, trans_out=True),
        footage_seg(6, 28.84, c[30.64], 1.0, trans_in=True),
        footage_seg(7, c[30.64], c[38.10], 1.12, 1.17),
        footage_seg(8, c[38.10], c[45.36], 1.0),
        footage_seg(9, c[45.36], 50.62, 1.15, trans_out=True),
        footage_seg(10, 52.96, c[55.24], 1.0, trans_in=True),
        footage_seg(11, c[55.24], c[59.44], 1.07),
        footage_seg(12, c[59.44], 64.40, 1.15, trans_out=True),
        footage_seg(13, 66.50, c[68.90], 1.0, trans_in=True),
        footage_seg(14, c[68.90], 70.70, 1.15),
        footage_seg(15, 70.70, DUR, 1.0, 1.06),
    ]

    audio = {"type": "audio", "name": "AUDIO | Original VO", "in": 0, "out": DUR, "label": L_AUDIO,
             "tr": _tr(), "fx": {}}
    caps = precomp_layer("CAPTIONS", "CAPTIONS", 0, 0, DUR, L_CAP)

    # top -> bottom
    main = [caps] + card_layers[::-1] + scene_layers[::-1] + segs[::-1] + [audio]
    comps.append(comp("NEXUS_EDIT_MAIN", DUR, main, label=L_SCENE))
    return {"main": "NEXUS_EDIT_MAIN", "comps": {c["name"]: c for c in comps},
            "order": [c["name"] for c in comps], "footage": FOOTAGE_NAME, "dur": DUR,
            "bg": BG, "cuts": c}


def quantize(spec):
    """Snap every time to the 30 fps frame grid (AE does this to layers)."""
    q = lambda t: round(round(float(t) * FPS) / FPS, 5)

    def qp(p):
        if isinstance(p, dict) and "k" in p:
            p["k"] = [[q(t), v] for t, v in p["k"]]
            # drop keys that collapsed onto the same frame
            out = []
            for kv in p["k"]:
                if out and abs(out[-1][0] - kv[0]) < 1e-6:
                    out[-1] = kv
                else:
                    out.append(kv)
            p["k"] = out
    for c in spec["comps"].values():
        c["dur"] = q(c["dur"])
        for L in c["layers"]:
            for k in ("in", "out", "start"):
                if k in L:
                    L[k] = q(L[k])
            for v in L["tr"].values():
                qp(v)
            for v in L["fx"].values():
                qp(v)
            for k in ("trim", "reveal"):
                if isinstance(L.get(k), dict):
                    qp(L[k])
            if L.get("counter"):
                qp(L["counter"]["k"])
    return spec


if __name__ == "__main__":
    s = quantize(build())
    json.dump(s, open(os.path.join(HERE, "edit_spec.json"), "w"), indent=1)
    n = sum(len(c["layers"]) for c in s["comps"].values())
    print("comps", len(s["comps"]), "layers", n, "cuts", s["cuts"])
