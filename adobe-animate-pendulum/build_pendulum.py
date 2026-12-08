#!/usr/bin/env python3
"""
Builds "Swinging Pendulum": an Adobe Animate CC project that demonstrates the
SLOW IN AND SLOW OUT principle of animation.

How the principle is used:
  * KEYS at the two extremes of the swing, a BREAKDOWN at the bottom.
  * Leaving an extreme, the tween eases IN (Ease -100), so the pendulum starts slowly
    and speeds up. This is the "slow out".
  * Arriving at the next extreme, the tween eases OUT (Ease +100), so the pendulum
    slows down before it stops. This is the "slow in".
  * Result: drawings bunch up at the ends of the swing and spread out at the bottom,
    where the pendulum moves fastest. The "Spacing" layers show exactly where the bob
    is on every frame.

Every element is on its own layer, both on the main timeline and inside the symbols.

Outputs (next to this script):
  Pendulum_XFL/Pendulum.xfl            uncompressed Animate project
  Swinging_Pendulum.fla                the same project zipped into an .fla
  preview/pendulum_preview.gif         the animation as it plays
  preview/pendulum_spacing_breakdown.png  editor view: onion skin + timing chart
"""
import math, os, shutil, zipfile, time
from xml.sax.saxutils import escape

HERE = os.path.dirname(os.path.abspath(__file__))
W, H, FPS = 550, 400, 24
SWING = 12            # frames from an extreme to the bottom
ANGLE = 35.0          # degrees either side
HOLD = 1              # extra frame held at each extreme (the cushion)
FRAMES = 4 * SWING + 2 * HOLD          # 50 frames; frame 50 == frame 1, so each extreme shows for 2 frames
PIVOT = (275.0, 56.0)
ROD = 230.0           # pivot to centre of the bob
BOB_R = 28.0

FONT = "ArialMT"
FONT_BOLD = "Arial-BoldMT"

# ---------------------------------------------------------------- geometry
class Path:
    def __init__(self, start):
        self.start, self.segs = start, []
    def line(self, p):
        self.segs.append(("L", p)); return self
    def quad(self, c, p):
        self.segs.append(("Q", c, p)); return self

def arc(path, cx, cy, rx, ry, a0, a1, rot=0.0, n=None):
    """Append an elliptical arc (degrees; increasing angle = clockwise on screen)."""
    sweep = a1 - a0
    n = n or max(1, int(math.ceil(abs(sweep) / 45.0)))
    step = math.radians(sweep / n)
    cr, sr = math.cos(math.radians(rot)), math.sin(math.radians(rot))
    pt = lambda ux, uy: (cx + ux * cr - uy * sr, cy + ux * sr + uy * cr)
    a = math.radians(a0)
    for _ in range(n):
        am, k = a + step / 2, 1.0 / math.cos(step / 2)
        c = pt(rx * k * math.cos(am), ry * k * math.sin(am))
        a += step
        path.quad(c, pt(rx * math.cos(a), ry * math.sin(a)))
    return path

def ellipse(cx, cy, rx, ry, rot=0.0):
    cr, sr = math.cos(math.radians(rot)), math.sin(math.radians(rot))
    return arc(Path((cx + rx * cr, cy + rx * sr)), cx, cy, rx, ry, 0, 360, rot, n=8)

def rect(x0, y0, x1, y1):
    return Path((x0, y0)).line((x1, y0)).line((x1, y1)).line((x0, y1)).line((x0, y0))

def capsule(length, r):
    """Vertical capsule from (0,0) to (0,length), clockwise."""
    p = Path((r, 0)).line((r, length))
    arc(p, 0, length, r, r, 0, 180)
    p.line((-r, 0))
    return arc(p, 0, 0, r, r, 180, 360)

def rod_and_bob(rod_r, length, bob_r):
    """One outline around rod + bob (used for the wall shadow, so it has no overlaps)."""
    dy = math.sqrt(bob_r ** 2 - rod_r ** 2)
    a = math.degrees(math.atan2(-dy, rod_r))          # where the rod meets the bob
    p = Path((rod_r, 0)).line((rod_r, length - dy))
    arc(p, 0, length, bob_r, bob_r, a, 180 - a + 360 if a < 0 else 180 - a)
    p.line((-rod_r, 0))
    return arc(p, 0, 0, rod_r, rod_r, 180, 360)

def line(p0, p1):
    return Path(p0).line(p1)

class Gradient:
    def __init__(self, kind, matrix, stops):
        self.kind, self.matrix, self.stops = kind, matrix, stops   # stops: (ratio, color, alpha)

class Shape:
    def __init__(self, paths, fill=None, alpha=1.0, stroke=None, weight=0):
        self.paths, self.fill, self.alpha, self.stroke, self.weight = paths, fill, alpha, stroke, weight

class Text:
    def __init__(self, x, y, text, size=12, color="#333333", bold=False):
        self.x, self.y, self.text, self.size, self.color, self.bold = x, y, text, size, color, bold

# ---------------------------------------------------------------- timeline model
class Key:
    def __init__(self, index, shapes=None, symbol=None, x=0, y=0, rot=0, sx=1, sy=1,
                 tween=False, ease=0, label=None):
        self.index, self.shapes, self.symbol = index, shapes or [], symbol
        self.x, self.y, self.rot, self.sx, self.sy = x, y, rot, sx, sy
        self.tween, self.ease, self.label = tween, ease, label

class Layer:
    def __init__(self, name, keys, color="#4F80FF", guide=False):
        self.name, self.keys, self.color, self.guide = name, keys, color, guide

class Symbol:
    def __init__(self, name, layers, length=1):
        self.name, self.layers, self.length = name, layers, length   # layers listed top -> bottom

def static(name, *items, color="#4F80FF", guide=False):
    return Layer(name, [Key(0, list(items))], color, guide)

# ---------------------------------------------------------------- the swing (slow in / slow out)
# (frame, rotation, ease of the tween that STARTS here, label)
# Animate rotation is clockwise, so +35 swings the bob to the LEFT.
SWING_KEYS = [
    (0,                       +ANGLE, -100, "Key 1 (slow out)"),        # leave left extreme: ease in
    (SWING,                    0.0,   +100, "Breakdown (fastest)"),     # bottom: ease out into the extreme
    (2 * SWING,               -ANGLE, None, "Key 2 (slow in)"),         # arrive right extreme
    (2 * SWING + HOLD,        -ANGLE, -100, "Key 2 (slow out)"),        # leave right extreme
    (3 * SWING + HOLD,         0.0,   +100, "Breakdown (fastest)"),
    (4 * SWING + 2 * HOLD - 1, +ANGLE, None, "Key 1 (slow in)"),
]
# Make the last key land on frame 49 so frames 49 and 0 (loop) form the 2-frame hold on the left
SWING_KEYS[-1] = (FRAMES - 1,) + SWING_KEYS[-1][1:]

def ease_t(t, e):
    """Animate's classic-tween ease: -100 = ease in (accelerate), +100 = ease out (decelerate)."""
    return t + (e / 100.0) * t * (1 - t)

def angle_at(f):
    for (f0, a0, e, _), (f1, a1, _, _) in zip(SWING_KEYS, SWING_KEYS[1:]):
        if f0 <= f <= f1:
            if e is None: return a0
            return a0 + (a1 - a0) * ease_t((f - f0) / float(f1 - f0), e)
    return SWING_KEYS[-1][1]

def bob_pos(angle, length=ROD, pivot=PIVOT):
    r = math.radians(angle)
    return (pivot[0] - length * math.sin(r), pivot[1] + length * math.cos(r))

# ---------------------------------------------------------------- build the project
BRASS, BRASS_DARK, BRASS_INK = "#D9A93A", "#A9801F", "#6B4E12"
WOOD, WOOD_INK = "#7A4E2D", "#4A2E18"
INK = "#5A4632"
ACCENT = "#E4572E"

def build():
    # --- Pendulum symbol (registration point = the pivot)
    pendulum = Symbol("Pendulum", [
        static("Bob Shine", Shape([ellipse(-10, ROD - 10, 6, 10, 35), ellipse(-16, ROD + 3, 2.2, 2.2)], "#FFFFFF", alpha=0.7), color="#FFFFFF"),
        static("Bob Ring", Shape([ellipse(0, ROD, 19, 19)], stroke=BRASS_DARK, weight=2), color="#FF800A"),
        static("Bob", Shape([ellipse(0, ROD, BOB_R, BOB_R)], BRASS, stroke=BRASS_INK, weight=2.5), color="#FFCC00"),
        static("Top Ring", Shape([ellipse(0, 0, 9, 9)], BRASS, stroke=BRASS_INK, weight=2), color="#9933CC"),
        static("Rod", Shape([capsule(ROD, 3.5)], "#B8913F", stroke=BRASS_INK, weight=1.5), color="#4FFF4F"),
    ])
    shadow = Symbol("Pendulum Shadow", [
        static("Shadow", Shape([rod_and_bob(3.5, ROD, BOB_R)], "#3B2A1A", alpha=0.13)),
    ])

    def swing_layer(name, symbol, offset, color):
        keys = []
        for i, (f, a, e, _) in enumerate(SWING_KEYS):
            keys.append(Key(f, symbol=symbol, x=PIVOT[0] + offset[0], y=PIVOT[1] + offset[1], rot=a,
                            tween=e is not None, ease=e or 0))
        return Layer(name, keys, color)

    # --- Spacing marks: where the bob centre is on every frame of one swing
    one_swing = list(range(0, 2 * SWING + 1))
    key_frames = {0, SWING, 2 * SWING}
    inbetween_dots = [ellipse(*bob_pos(angle_at(f)), 3, 3) for f in one_swing if f not in key_frames]
    key_dots = [ellipse(*bob_pos(angle_at(f)), 6, 6) for f in sorted(key_frames)]
    arc_path = Path(bob_pos(+ANGLE))
    # arc from the left extreme (screen angle 90+35) to the right extreme (90-35): counter-clockwise
    arc(arc_path, PIVOT[0], PIVOT[1], ROD, ROD, 90 + ANGLE, 90 - ANGLE, n=4)

    lx, ly = bob_pos(+ANGLE); rx, ry = bob_pos(-ANGLE); bx, by = bob_pos(0)
    spacing_labels = [
        Text(lx - 118, ly - 40, "slow in", 12, ACCENT, True), Text(lx - 118, ly - 25, "slow out", 12, ACCENT, True),
        Text(rx + 40, ry - 40, "slow in", 12, ACCENT, True), Text(rx + 40, ry - 25, "slow out", 12, ACCENT, True),
        Text(bx - 21, by + 30, "fastest", 12, ACCENT, True),
    ]

    # --- Timing chart (guide): ticks spaced like the frames of one swing
    cx0, cx1, cy = 22.0, 162.0, 104.0
    chart = [line((cx0, cy), (cx1, cy))]
    for f in one_swing:
        x = cx0 + (cx1 - cx0) * (ANGLE - angle_at(f)) / (2 * ANGLE)
        h = 9 if f in (0, 2 * SWING) else 7 if f == SWING else 4
        chart.append(line((x, cy - h), (x, cy + h)))
    chart_labels = [Text(cx0 - 4, cy - 34, "TIMING CHART", 10, "#2B6CB0", True),
                    Text(cx0 - 3, cy + 11, "1", 10, "#2B6CB0"), Text((cx0 + cx1) / 2 - 6, cy + 11, "13", 10, "#2B6CB0"),
                    Text(cx1 - 7, cy + 11, "25", 10, "#2B6CB0")]

    # --- Room
    s = 342 / 1638.4
    wall = Shape([rect(0, 0, W, 342)], Gradient("linear", (0, s, -s, 0, W / 2, 171),
                                                 [(0, "#F7EDE0", 1), (1, "#E6D1B5", 1)]))
    floor = Shape([rect(0, 342, W, H)], "#A9744A")
    floor_lines = Shape([line((0, 362), (W, 362)), line((0, 382), (W, 382)),
                         line((140, 342), (140, 362)), line((390, 362), (390, 382)), line((250, 382), (250, H))],
                        stroke="#8C5D38", weight=1.5)
    baseboard = Shape([rect(0, 332, W, 342)], "#8A6440")
    beam = Shape([rect(165, 34, 385, 58)], WOOD, stroke=WOOD_INK, weight=2)
    beam_shadow = Shape([rect(171, 40, 391, 66)], "#3B2A1A", alpha=0.12)
    bolt = Shape([ellipse(PIVOT[0], PIVOT[1], 5, 5)], "#4A4A4A", stroke="#222222", weight=1)

    labels = Layer("Labels", [Key(f, label=lab) for (f, _, _, lab) in SWING_KEYS], "#FF0000")

    main = Symbol("Scene 1", [
        labels,
        static("Guide: Timing Chart Labels", *chart_labels, color="#2B6CB0", guide=True),
        static("Guide: Timing Chart", Shape(chart, stroke="#2B6CB0", weight=1.5), color="#2B6CB0", guide=True),
        static("Title", Text(20, 349, "SLOW IN & SLOW OUT", 18, "#FFF3E0", True), color="#FF4FFF"),
        static("Caption", Text(20, 374, "Close spacing at the ends, wide spacing at the bottom", 11, "#F3DFC6"), color="#FF4FFF"),
        static("Spacing Labels", *spacing_labels, color="#E4572E"),
        static("Pivot Bolt", bolt, color="#808080"),
        swing_layer("Pendulum (eased swing)", "Pendulum", (0, 0), "#FFCC00"),
        swing_layer("Pendulum Shadow", "Pendulum Shadow", (10, 12), "#999999"),
        static("Spacing: Keys & Breakdown", Shape(key_dots, ACCENT, alpha=0.85), color="#E4572E"),
        static("Spacing: In-betweens", Shape(inbetween_dots, ACCENT, alpha=0.6), color="#E4572E"),
        static("Swing Arc", Shape([arc_path], stroke="#C9A98A", weight=1.5), color="#C9A98A"),
        static("Beam", beam, color="#996633"),
        static("Beam Shadow", beam_shadow, color="#999999"),
        static("Floor Lines", floor_lines, color="#663300"),
        static("Floor", floor, color="#996633"),
        static("Baseboard", baseboard, color="#663300"),
        static("Wall", wall, color="#FFE0B2"),
    ], length=FRAMES)
    return main, [pendulum, shadow]

# ---------------------------------------------------------------- XFL writer
def tw(v):
    return str(int(round(v * 20)))

def edges_str(path):
    out = ["!%s %s" % (tw(path.start[0]), tw(path.start[1]))]
    for s in path.segs:
        if s[0] == "L":
            out.append("|%s %s" % (tw(s[1][0]), tw(s[1][1])))
        else:
            out.append("[%s %s %s %s" % (tw(s[1][0]), tw(s[1][1]), tw(s[2][0]), tw(s[2][1])))
    return "".join(out)

def color_xml(c, alpha=1.0):
    return '<SolidColor color="%s"%s/>' % (c, '' if alpha >= 1 else ' alpha="%g"' % alpha)

def fill_xml(fill, alpha):
    if not isinstance(fill, Gradient):
        return color_xml(fill, alpha)
    tag = "LinearGradient" if fill.kind == "linear" else "RadialGradient"
    a, b, c, d, tx, ty = fill.matrix
    x = ['<%s>' % tag, '<matrix><Matrix a="%.6f" b="%.6f" c="%.6f" d="%.6f" tx="%.2f" ty="%.2f"/></matrix>' % (a, b, c, d, tx, ty)]
    for ratio, col, al in fill.stops:
        x.append('<GradientEntry color="%s"%s ratio="%g"/>' % (col, '' if al >= 1 else ' alpha="%g"' % al, ratio))
    x.append('</%s>' % tag)
    return "".join(x)

def shape_xml(sh, ind):
    p = " " * ind
    x = [p + "<DOMShape>"]
    if sh.fill:
        x.append(p + '  <fills><FillStyle index="1">%s</FillStyle></fills>' % fill_xml(sh.fill, sh.alpha))
    if sh.stroke:
        x.append(p + '  <strokes><StrokeStyle index="1"><SolidStroke scaleMode="normal" weight="%g">'
                 '<fill>%s</fill></SolidStroke></StrokeStyle></strokes>' % (sh.weight, color_xml(sh.stroke)))
    x.append(p + "  <edges>")
    for path in sh.paths:
        attrs = (['fillStyle1="1"'] if sh.fill else []) + (['strokeStyle="1"'] if sh.stroke else [])
        x.append(p + '    <Edge %s edges="%s"/>' % (" ".join(attrs), edges_str(path)))
    x.append(p + "  </edges>")
    x.append(p + "</DOMShape>")
    return "\n".join(x)

def text_xml(t, ind):
    p = " " * ind
    face = FONT_BOLD if t.bold else FONT
    width = len(t.text) * t.size * (0.62 if t.bold else 0.56) + 4
    return "\n".join([
        p + '<DOMStaticText width="%.2f" height="%.2f" autoExpand="true" isSelectable="false">' % (width, t.size * 1.15),
        p + '  <matrix><Matrix tx="%.2f" ty="%.2f"/></matrix>' % (t.x, t.y),
        p + '  <textRuns><DOMTextRun><characters>%s</characters>' % escape(t.text),
        p + '    <textAttrs><DOMTextAttrs aliasText="false" size="%g" bitmapSize="%d" face="%s" fillColor="%s"/></textAttrs>'
            % (t.size, int(t.size * 20), face, t.color),
        p + '  </DOMTextRun></textRuns>',
        p + '</DOMStaticText>'])

def matrix(k):
    r = math.radians(k.rot)
    return (k.sx * math.cos(r), k.sx * math.sin(r), -k.sy * math.sin(r), k.sy * math.cos(r), k.x, k.y)

def instance_xml(k, ind, lengths):
    p = " " * ind
    a, b, c, d, tx, ty = matrix(k)
    return "\n".join([
        p + '<DOMSymbolInstance libraryItemName="%s" symbolType="graphic" loop="loop" firstFrame="%d">'
            % (escape(k.symbol), k.index % lengths[k.symbol]),
        p + '  <matrix><Matrix a="%.6f" b="%.6f" c="%.6f" d="%.6f" tx="%.2f" ty="%.2f"/></matrix>' % (a, b, c, d, tx, ty),
        p + '  <transformationPoint><Point x="0" y="0"/></transformationPoint>',
        p + "</DOMSymbolInstance>"])

def timeline_xml(sym, ind, lengths):
    p = " " * ind
    x = [p + '<DOMTimeline name="%s">' % escape(sym.name), p + "  <layers>"]
    for li, layer in enumerate(sym.layers):
        extra = ''
        if layer.guide: extra += ' layerType="guide" locked="true"'
        if li == 0: extra += ' current="true" isSelected="true"'
        x.append(p + '    <DOMLayer name="%s" color="%s"%s>' % (escape(layer.name), layer.color, extra))
        x.append(p + "      <frames>")
        keys = sorted(layer.keys, key=lambda k: k.index)
        for ki, k in enumerate(keys):
            end = keys[ki + 1].index if ki + 1 < len(keys) else sym.length
            attrs = 'index="%d"' % k.index
            if end - k.index > 1: attrs += ' duration="%d"' % (end - k.index)
            if k.label: attrs += ' name="%s" labelType="name"' % escape(k.label)
            if k.tween and ki + 1 < len(keys):
                attrs += ' tweenType="motion" motionTweenSnap="true" keyMode="22017"'
                if k.ease: attrs += ' acceleration="%d"' % k.ease
            else:
                attrs += ' keyMode="9728"'
            x.append(p + "        <DOMFrame %s>" % attrs)
            x.append(p + "          <elements>")
            if k.symbol: x.append(instance_xml(k, ind + 12, lengths))
            for item in k.shapes:
                x.append(text_xml(item, ind + 12) if isinstance(item, Text) else shape_xml(item, ind + 12))
            x.append(p + "          </elements>")
            x.append(p + "        </DOMFrame>")
        x.append(p + "      </frames>")
        x.append(p + "    </DOMLayer>")
    x.append(p + "  </layers>")
    x.append(p + "</DOMTimeline>")
    return "\n".join(x)

NS = 'xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns="http://ns.adobe.com/xfl/2008/"'

def write_xfl(main, symbols, out_dir, doc_name):
    if os.path.exists(out_dir): shutil.rmtree(out_dir)
    for sub in ("LIBRARY", "META-INF", "bin"):
        os.makedirs(os.path.join(out_dir, sub))
    now = int(time.time())
    lengths = {s.name: s.length for s in symbols}
    includes = []
    for i, s in enumerate(symbols):
        item_id = "%08x-%08x" % (now, i + 1)
        xml = ['<DOMSymbolItem %s name="%s" itemID="%s" symbolType="graphic" lastModified="%d">' % (NS, escape(s.name), item_id, now),
               "  <timeline>", timeline_xml(s, 4, lengths), "  </timeline>", "</DOMSymbolItem>"]
        with open(os.path.join(out_dir, "LIBRARY", s.name + ".xml"), "w", encoding="utf-8") as f:
            f.write("\n".join(xml) + "\n")
        includes.append('    <Include href="%s.xml" itemIcon="1" loadImmediate="false" itemID="%s" lastModified="%d"/>'
                        % (escape(s.name), item_id, now))
    doc = ['<DOMDocument %s width="%d" height="%d" frameRate="%d" currentTimeline="1" xflVersion="2.97" '
           'creatorInfo="Adobe Animate" platform="Windows" versionInfo="Saved by Animate Windows 19.0" '
           'majorVersion="19" nextSceneIdentifier="2" backgroundColor="#FFFFFF">' % (NS, W, H, FPS),
           "  <symbols>", *includes, "  </symbols>",
           "  <timelines>", timeline_xml(main, 4, lengths), "  </timelines>", "</DOMDocument>"]
    with open(os.path.join(out_dir, "DOMDocument.xml"), "w", encoding="utf-8") as f:
        f.write("\n".join(doc) + "\n")
    with open(os.path.join(out_dir, doc_name + ".xfl"), "w") as f:
        f.write("PROXY-CS5")
    with open(os.path.join(out_dir, "META-INF", "metadata.xml"), "w") as f:
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n<x:xmpmeta xmlns:x="adobe:ns:meta/"/>\n')
    with open(os.path.join(out_dir, "PublishSettings.xml"), "w") as f:
        f.write('<flash_profiles>\n<flash_profile version="1.0" name="Default" current="true">\n'
                '  <PublishFormatProperties enabled="true">\n    <defaultNames>1</defaultNames>\n'
                '    <flash>1</flash>\n    <html>1</html>\n  </PublishFormatProperties>\n'
                '</flash_profile>\n</flash_profiles>\n')

def write_fla(xfl_dir, fla_path):
    with zipfile.ZipFile(fla_path, "w", zipfile.ZIP_DEFLATED) as z:
        for root, _, files in os.walk(xfl_dir):
            for fn in sorted(files):
                full = os.path.join(root, fn)
                z.write(full, os.path.relpath(full, xfl_dir).replace(os.sep, "/"))

# ---------------------------------------------------------------- preview renderer
def mat_mul(m, n):
    a, b, c, d, tx, ty = m; e, f, g, h, ux, uy = n
    return (a*e + c*f, b*e + d*f, a*g + c*h, b*g + d*h, a*ux + c*uy + tx, b*ux + d*uy + ty)

def mat_inv(m):
    a, b, c, d, tx, ty = m
    det = a * d - b * c
    ia, ib, ic, id_ = d / det, -b / det, -c / det, a / det
    return (ia, ib, ic, id_, -(ia * tx + ic * ty), -(ib * tx + id_ * ty))

def flatten(path, m, scale):
    a, b, c, d, tx, ty = m
    T = lambda p: ((a*p[0] + c*p[1] + tx) * scale, (b*p[0] + d*p[1] + ty) * scale)
    pts, cur = [T(path.start)], path.start
    for s in path.segs:
        if s[0] == "L":
            pts.append(T(s[1])); cur = s[1]
        else:
            c0, p1 = s[1], s[2]
            for j in range(1, 9):
                t = j / 8.0
                pts.append(T(((1-t)**2*cur[0] + 2*(1-t)*t*c0[0] + t*t*p1[0], (1-t)**2*cur[1] + 2*(1-t)*t*c0[1] + t*t*p1[1])))
            cur = p1
    return pts

def active(layer, fr):
    keys = sorted(layer.keys, key=lambda k: k.index)
    cur = keys[0]
    for k in keys:
        if k.index <= fr: cur = k
    i = keys.index(cur)
    if cur.tween and i + 1 < len(keys):
        nxt = keys[i + 1]
        t = ease_t((fr - cur.index) / float(nxt.index - cur.index), cur.ease)
        L = lambda a, b: a + (b - a) * t
        return cur, Key(0, x=L(cur.x, nxt.x), y=L(cur.y, nxt.y), rot=L(cur.rot, nxt.rot), sx=L(cur.sx, nxt.sx), sy=L(cur.sy, nxt.sy))
    return cur, cur

FONT_FILES = {False: "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
              True: "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"}

class Renderer:
    def __init__(self, symbols, scale=2):
        self.by_name = {s.name: s for s in symbols}
        self.scale = scale

    def gradient_image(self, grad, m):
        import numpy as np
        from PIL import Image, ImageColor
        S = self.scale
        inv = mat_inv(mat_mul(m, grad.matrix))
        ys, xs = np.mgrid[0:H * S, 0:W * S].astype(np.float32) / S
        u = inv[0] * xs + inv[2] * ys + inv[4]
        v = inv[1] * xs + inv[3] * ys + inv[5]
        r = (u + 819.2) / 1638.4 if grad.kind == "linear" else np.sqrt(u * u + v * v) / 819.2
        r = np.clip(r, 0, 1)
        ratios = np.array([s[0] for s in grad.stops])
        rgba = np.zeros(r.shape + (4,), np.float32)
        for ch in range(4):
            vals = np.array([(ImageColor.getrgb(s[1]) + (int(255 * s[2]),))[ch] for s in grad.stops], np.float32)
            rgba[..., ch] = np.interp(r, ratios, vals)
        return Image.fromarray(rgba.astype(np.uint8), "RGBA")

    def draw_item(self, img, item, m, alpha_mul):
        from PIL import Image, ImageDraw, ImageColor, ImageFont, ImageChops
        S = self.scale
        if isinstance(item, Text):
            over = Image.new("RGBA", img.size, (0, 0, 0, 0))
            font = ImageFont.truetype(FONT_FILES[item.bold], int(round(item.size * S)))
            x, y = m[0] * item.x + m[2] * item.y + m[4], m[1] * item.x + m[3] * item.y + m[5]
            r, g, b = ImageColor.getrgb(item.color)
            ImageDraw.Draw(over).text(((x + 2) * S, (y + 2) * S), item.text, font=font, fill=(r, g, b, int(255 * alpha_mul)))
            img.alpha_composite(over); return
        sh = item
        for path in sh.paths:
            pts = flatten(path, m, S)
            if sh.fill is not None:
                if isinstance(sh.fill, Gradient):
                    mask = Image.new("L", img.size, 0)
                    ImageDraw.Draw(mask).polygon(pts, fill=255)
                    grad = self.gradient_image(sh.fill, m)
                    grad.putalpha(ImageChops.multiply(grad.getchannel("A"), mask))
                    img.alpha_composite(grad)
                else:
                    over = Image.new("RGBA", img.size, (0, 0, 0, 0))
                    r, g, b = ImageColor.getrgb(sh.fill)
                    ImageDraw.Draw(over).polygon(pts, fill=(r, g, b, int(255 * sh.alpha * alpha_mul)))
                    img.alpha_composite(over)
            if sh.stroke:
                over = Image.new("RGBA", img.size, (0, 0, 0, 0))
                dr = ImageDraw.Draw(over)
                r, g, b = ImageColor.getrgb(sh.stroke)
                col = (r, g, b, int(255 * alpha_mul))
                w = max(1, int(round(sh.weight * S * math.sqrt(abs(m[0] * m[3] - m[1] * m[2])))))
                dr.line(pts, fill=col, width=w, joint="curve")
                for q in (pts[0], pts[-1]):
                    dr.ellipse([q[0] - w / 2, q[1] - w / 2, q[0] + w / 2, q[1] + w / 2], fill=col)
                img.alpha_composite(over)

    def draw(self, img, sym, m, fr, guides=False, only=None, alpha_mul=1.0):
        for layer in reversed(sym.layers):
            if layer.guide and not guides: continue
            if only is not None and layer.name not in only: continue
            key, pose = active(layer, fr)
            if key.symbol:
                child = self.by_name[key.symbol]
                child_fr = (key.index % child.length + fr - key.index) % child.length
                self.draw(img, child, mat_mul(m, matrix(pose)), child_fr, guides, None, alpha_mul)
            for item in key.shapes:
                self.draw_item(img, item, m, alpha_mul)

    def frame(self, main, fr, guides=False):
        from PIL import Image
        img = Image.new("RGBA", (W * self.scale, H * self.scale), (255, 255, 255, 255))
        self.draw(img, main, (1, 0, 0, 1, 0, 0), fr, guides)
        return img

    def finish(self, img):
        from PIL import Image
        return img.resize((W, H), Image.LANCZOS).convert("RGB")

def main():
    scene, symbols = build()
    xfl_dir = os.path.join(HERE, "Pendulum_XFL")
    write_xfl(scene, symbols, xfl_dir, "Pendulum")
    write_fla(xfl_dir, os.path.join(HERE, "Swinging_Pendulum.fla"))

    # Sanity checks on the timing
    assert abs(angle_at(0) - ANGLE) < 1e-9 and abs(angle_at(FRAMES - 1) - ANGLE) < 1e-9
    assert abs(angle_at(2 * SWING) + ANGLE) < 1e-9 and abs(angle_at(2 * SWING + HOLD) + ANGLE) < 1e-9
    steps = [abs(angle_at(f + 1) - angle_at(f)) for f in range(2 * SWING)]
    assert steps[0] < steps[SWING - 1] and steps[-1] < steps[SWING], "spacing must widen toward the bottom"

    prev = os.path.join(HERE, "preview"); os.makedirs(prev, exist_ok=True)
    R = Renderer(symbols)
    frames = [R.finish(R.frame(scene, f)) for f in range(FRAMES)]   # all 50, as Animate plays them
    frames[0].save(os.path.join(prev, "pendulum_preview.gif"), save_all=True, append_images=frames[1:],
                   duration=int(round(1000 / FPS)), loop=0)

    # Editor-style breakdown: guides visible + onion skin of every frame of one swing
    img = R.frame(scene, SWING, guides=True)
    for f in range(0, 2 * SWING + 1):
        if f == SWING: continue
        R.draw(img, scene, (1, 0, 0, 1, 0, 0), f, only={"Pendulum (eased swing)"}, alpha_mul=0.22)
    R.draw(img, scene, (1, 0, 0, 1, 0, 0), SWING, only={"Pendulum (eased swing)", "Pivot Bolt"})
    R.finish(img).save(os.path.join(prev, "pendulum_spacing_breakdown.png"))
    print("done:", xfl_dir)
    print("degrees per frame, one swing:", " ".join("%.1f" % s for s in steps))

if __name__ == "__main__":
    main()
