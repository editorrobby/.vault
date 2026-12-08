#!/usr/bin/env python3
"""
Builds "Bouncing Balls: Light vs Heavy", an Adobe Animate CC project that shows WEIGHT
through timing, spacing and squash & stretch.

Both balls are the same size and are dropped from the same height. Only the motion is different:

  LIGHT (rubber ball)  floaty timing, loses little height per bounce, bounces many times,
                       strong squash on contact and stretch when moving fast, stops soon
                       after it lands.
  HEAVY (bowling ball) falls faster, hits with a thud and a dust puff, hardly bounces,
                       barely squashes (no stretch: it's rigid), then keeps rolling
                       on its momentum and slowly comes to a stop.

How it's built in Animate:
  * The main timeline moves each ball sideways (linear, then an ease-out roll to a stop).
  * Inside "<Ball> Bounce" the ball goes up and down with classic tweens:
      apex -> ground: Ease -100 (speeds up, like gravity)
      ground -> apex: Ease +100 (slows down at the top)
    With these eases the height follows a real gravity curve (a parabola). Because the
    sideways and up/down motion are on separate timelines, the path is a true arc.
  * Squash on the contact frame, stretch on the frames either side, a round ball at
    the top of each bounce.
  * Inside "<Ball>" the star or finger holes spin as the ball rolls. The shine stays
    still because the light doesn't move.

Every element is on its own layer, both on the main timeline and inside every symbol.
"""
import math, os, shutil, zipfile, time
from xml.sax.saxutils import escape

HERE = os.path.dirname(os.path.abspath(__file__))
W, H, FPS = 800, 450, 24
FRAMES = 120               # about 4 s of action, then a 1 s hold before the loop
FLOOR = 390.0
R = 32.0                   # both balls are the same size
DROP = 265.0               # both are dropped from the same height (ball bottom above floor)

FONT, FONT_BOLD = "ArialMT", "Arial-BoldMT"

# ---------------------------------------------------------------- geometry
class Path:
    def __init__(self, start):
        self.start, self.segs = start, []
    def line(self, p):
        self.segs.append(("L", p)); return self
    def quad(self, c, p):
        self.segs.append(("Q", c, p)); return self

def arc(path, cx, cy, rx, ry, a0, a1, rot=0.0, n=None):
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

def star(cx, cy, r_out, r_in, points=5):
    pts = []
    for i in range(points * 2):
        a = math.radians(-90 + i * 180.0 / points)
        r = r_out if i % 2 == 0 else r_in
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    p = Path(pts[0])
    for q in pts[1:] + [pts[0]]:
        p.line(q)
    return p

def line(p0, p1):
    return Path(p0).line(p1)

class Gradient:
    def __init__(self, kind, matrix, stops):
        self.kind, self.matrix, self.stops = kind, matrix, stops

class Shape:
    def __init__(self, paths, fill=None, alpha=1.0, stroke=None, weight=0):
        self.paths, self.fill, self.alpha, self.stroke, self.weight = paths, fill, alpha, stroke, weight

class Text:
    def __init__(self, x, y, text, size=12, color="#333333", bold=False):
        self.x, self.y, self.text, self.size, self.color, self.bold = x, y, text, size, color, bold

# ---------------------------------------------------------------- timeline model
class Key:
    def __init__(self, index, shapes=None, symbol=None, x=0, y=0, rot=0, sx=1, sy=1, alpha=1.0,
                 tween=False, ease=0, label=None):
        self.index, self.shapes, self.symbol = index, shapes or [], symbol
        self.x, self.y, self.rot, self.sx, self.sy, self.alpha = x, y, rot, sx, sy, alpha
        self.tween, self.ease, self.label = tween, ease, label

class Layer:
    def __init__(self, name, keys, color="#4F80FF", guide=False):
        self.name, self.keys, self.color, self.guide = name, keys, color, guide

class Symbol:
    def __init__(self, name, layers, length=1):
        self.name, self.layers, self.length = name, layers, length   # layers listed top -> bottom

def static(name, *items, color="#4F80FF", guide=False):
    return Layer(name, [Key(0, list(items))], color, guide)

def ease_t(t, e):
    """Animate's classic-tween ease: -100 = ease in (accelerate), +100 = ease out (decelerate)."""
    return t + (e / 100.0) * t * (1 - t)

# ---------------------------------------------------------------- the physics of each ball
class BallSpec:
    def __init__(self, name, first_fall, halves, squash, stretch, x0, speed, roll_frames):
        self.name = name
        self.first_fall = first_fall      # frames for the first drop (fewer = heavier, falls faster)
        self.halves = halves              # frames from ground to apex of each later bounce
        self.squash = squash              # squash on the hardest impact (0.3 = 30 %)
        self.stretch = stretch            # stretch at the fastest speed
        self.x0, self.speed, self.roll_frames = x0, speed, roll_frames

LIGHT = BallSpec("Light Ball", first_fall=15, halves=[11, 8, 6, 4, 3, 2],
                 squash=0.30, stretch=0.14, x0=90.0, speed=2.7, roll_frames=12)
HEAVY = BallSpec("Heavy Ball", first_fall=11, halves=[3, 1],
                 squash=0.06, stretch=0.0, x0=470.0, speed=4.2, roll_frames=71)

def bounce_plan(spec):
    """Keyframes for the up/down motion inside '<Ball> Bounce' (origin = floor contact).
    Returns (keys, contact_frames, landed_frame)."""
    g = 2 * DROP / spec.first_fall ** 2           # px / frame^2, constant for this ball
    vmax = g * spec.first_fall
    keys, contacts = [], []
    f, n = 0, spec.first_fall
    keys.append(dict(f=0, h=DROP, sx=1, sy=1, ease=-100))          # apex of the drop
    rises = spec.halves + [None]
    for n_up in rises:
        h = g / 2 * n * n
        c = f + n
        v = g * n
        st = spec.stretch * v / vmax
        sq = spec.squash * v / vmax
        if n >= 3 and st > 0.01:                                     # stretched just before contact
            keys.append(dict(f=c - 1, h=h - g / 2 * (n - 1) ** 2, sx=1 - 0.7 * st, sy=1 + st, ease=None))
        keys.append(dict(f=c, h=0.0, sx=1 + sq, sy=1 - sq, ease=None, contact=True))
        contacts.append(c)
        if n_up is None:
            keys.append(dict(f=c + 1, h=0.0, sx=1, sy=1, ease=None))   # settled
            return g, keys, contacts, c
        h_up = g / 2 * n_up * n_up
        st_up = spec.stretch * g * n_up / vmax
        if n_up >= 3 and st_up > 0.01:                                # stretched just after contact
            keys.append(dict(f=c + 1, h=h_up - g / 2 * (n_up - 1) ** 2, sx=1 - 0.7 * st_up, sy=1 + st_up, ease=+100))
        else:
            keys[-1]["ease"] = +100                                   # squash -> apex
        keys.append(dict(f=c + n_up, h=h_up, sx=1, sy=1, ease=-100))  # apex
        f, n = c + n_up, n_up

def travel_x(spec, landed, f):
    """Sideways position: steady while bouncing, then an ease-out roll to a stop."""
    x1 = spec.x0 + spec.speed * landed
    dist = spec.speed * spec.roll_frames / 2.0     # ease-out keeps the speed continuous
    if f <= landed:
        return spec.x0 + spec.speed * f
    t = min(1.0, (f - landed) / float(spec.roll_frames))
    return x1 + dist * ease_t(t, +100)

# ---------------------------------------------------------------- build the project
def build_ball(spec, colors):
    g, plan, contacts, landed = bounce_plan(spec)
    stop = landed + spec.roll_frames
    name = spec.name

    # --- '<Ball>' symbol: art around (0,-R), registration point at the bottom of the ball
    spin_keys = []
    for f in list(range(0, stop, 4)) + [stop]:
        ang = math.degrees((travel_x(spec, landed, f) - spec.x0) / R)
        spin_keys.append(Key(f, symbol=colors["spin_symbol"], x=0, y=-R, rot=ang + colors["spin_offset"],
                             tween=f < stop))
    if name == "Light Ball":
        spin_art = Symbol("Star", [static("Star", Shape([star(0, 0, 14, 6)], "#FFD23F", stroke="#C98A00", weight=1.5))])
        layers = [
            static("Shine", Shape([ellipse(-12, -R - 12, 6.5, 10, 40), ellipse(-20, -R - 1, 2.2, 2.2)], "#FFFFFF", alpha=0.75), color="#FFFFFF"),
            Layer("Star (spin)", spin_keys, "#FFCC00"),
            static("Ball", Shape([ellipse(0, -R, R, R)], "#FF5D73", stroke="#9E2235", weight=2.5), color="#FF4F4F"),
        ]
    else:
        spin_art = Symbol("Finger Holes", [static("Holes", Shape(
            [ellipse(-6.5, -13, 4.2, 4.2), ellipse(6.5, -13, 4.2, 4.2), ellipse(0, 3, 5, 5)], "#0B0C10"))])
        layers = [
            static("Shine", Shape([ellipse(-11, -R - 13, 9, 14, 40), ellipse(-20, -R + 1, 2.5, 2.5)], "#FFFFFF", alpha=0.35), color="#FFFFFF"),
            Layer("Finger Holes (spin)", spin_keys, "#9933CC"),
            static("Ball", Shape([ellipse(0, -R, R, R)], "#2E3350", stroke="#11131F", weight=2.5), color="#4F80FF"),
        ]
    ball = Symbol(name, layers, length=FRAMES)

    # --- '<Ball> Bounce' symbol: up/down + squash & stretch, and the shadow on the floor
    ball_keys, shadow_keys = [], []
    for i, k in enumerate(plan):
        tween = k["ease"] is not None and i < len(plan) - 1
        ball_keys.append(Key(k["f"], symbol=name, x=0, y=-k["h"], sx=k["sx"], sy=k["sy"], tween=tween, ease=k["ease"] or 0))
        near = 1 - 0.55 * k["h"] / DROP
        shadow_keys.append(Key(k["f"], symbol="Shadow", x=0, y=0, sx=near * k["sx"], sy=near, alpha=0.35 + 0.65 * near,
                               tween=tween, ease=k["ease"] or 0))
    bounce = Symbol(name + " Bounce", [
        Layer("Ball (bounce, squash & stretch)", ball_keys, colors["layer"]),
        Layer("Shadow", shadow_keys, "#808080"),
    ], length=FRAMES)

    # --- main-timeline travel layer
    x1 = travel_x(spec, landed, landed)
    travel = Layer(name + " (travel)", [
        Key(0, symbol=name + " Bounce", x=spec.x0, y=FLOOR, tween=True),
        Key(landed, symbol=name + " Bounce", x=x1, y=FLOOR, tween=True, ease=+100),
        Key(stop, symbol=name + " Bounce", x=travel_x(spec, landed, stop), y=FLOOR),
    ], colors["layer"])
    return dict(symbols=[spin_art, ball, bounce], travel=travel, contacts=contacts, landed=landed,
                stop=stop, plan=plan, g=g)

def build():
    light = build_ball(LIGHT, dict(spin_symbol="Star", spin_offset=0, layer="#FF4F4F"))
    heavy = build_ball(HEAVY, dict(spin_symbol="Finger Holes", spin_offset=-25, layer="#4F80FF"))

    shadow = Symbol("Shadow", [static("Shadow", Shape([ellipse(0, 0, R, 6)], "#2A2F3A", alpha=0.28))])
    puff = Path((-16, 0)).quad((-24, -10), (-12, -13)).quad((-8, -24), (3, -18)) \
                         .quad((14, -24), (16, -11)).quad((25, -6), (16, 0)).line((-16, 0))
    dust = Symbol("Dust Puff", [static("Dust", Shape([puff], "#D8CBB4", stroke="#B9A988", weight=1.5))])

    # Dust puffs where the heavy ball first hits the floor (main timeline, so they stay put)
    hit = heavy["contacts"][0]
    hit_x = travel_x(HEAVY, heavy["landed"], hit)
    def dust_layer(name, side):
        return Layer(name, [
            Key(0),                                                     # empty until the impact
            Key(hit, symbol="Dust Puff", x=hit_x + side * 22, y=FLOOR + 2, sx=0.35 * side, sy=0.35, alpha=1.0,
                tween=True, ease=+100),
            Key(hit + 12, symbol="Dust Puff", x=hit_x + side * 62, y=FLOOR - 6, sx=1.15 * side, sy=1.0, alpha=0.0),
            Key(hit + 13),                                              # gone
        ], "#C8B48C")

    # Frame labels (shown on the timeline)
    def label_layer(name, info, rolls_text, color):
        keys = [Key(0, label="drop")]
        for i, c in enumerate(info["contacts"]):
            keys.append(Key(c, label=("contact %d - squash" % (i + 1))))
            if c + 1 < info["landed"]:
                keys.append(Key(c + 1, label="bounce %d" % (i + 1)))
        keys.append(Key(info["landed"] + 1, label=rolls_text))
        keys.append(Key(info["stop"], label="stopped"))
        return Layer(name, keys, color)

    # Spacing guides: the ball's centre on every frame (computed from the real timeline)
    def centre_dots(info, spec):
        dots = []
        for f in range(0, info["stop"] + 1):
            x = travel_x(spec, info["landed"], f)
            h, sy = bounce_height(info["plan"], f)
            dots.append(ellipse(x, FLOOR - h - R * sy, 2.5, 2.5))
        return dots

    s = FLOOR / 1638.4
    wall = Shape([rect(0, 0, W, FLOOR)], Gradient("linear", (0, s, -s, 0, W / 2, FLOOR / 2), [(0, "#F3F6FA", 1), (1, "#D5DEE8", 1)]))
    floor = Shape([rect(0, FLOOR, W, H)], "#C9B79C")
    floor_edge = Shape([rect(0, FLOOR, W, FLOOR + 4)], "#A99372")
    divider = Shape([line((W / 2, 70), (W / 2, FLOOR))], stroke="#B4C0CE", weight=2)

    LIGHT_C, HEAVY_C = "#D63A55", "#2E3350"
    main = Symbol("Scene 1", [
        label_layer("Labels: Light", light, "rolls a little", "#FF4F4F"),
        label_layer("Labels: Heavy", heavy, "rolls on (momentum)", "#4F80FF"),
        static("Guide: Light Ball Spacing", Shape(centre_dots(light, LIGHT), "#FF2D95"), color="#FF2D95", guide=True),
        static("Guide: Heavy Ball Spacing", Shape(centre_dots(heavy, HEAVY), "#2B6CB0"), color="#2B6CB0", guide=True),
        static("Title", Text(20, 398, "WEIGHT = TIMING + SPACING + SQUASH & STRETCH", 16, "#5B4A33", True), color="#FF4FFF"),
        static("Caption", Text(20, 421, "Same size, same drop height. Only the motion tells you which ball is heavier.", 11, "#6E5C43"), color="#FF4FFF"),
        static("Heavy Notes", Text(420, 38, "Falls fast, hardly bounces, barely squashes, keeps rolling", 11, "#4A5068"), color="#4F80FF"),
        static("Heavy Label", Text(420, 12, "HEAVY: bowling ball", 18, HEAVY_C, True), color="#4F80FF"),
        static("Light Notes", Text(20, 38, "Floaty timing, high bounces, lots of squash & stretch", 11, "#8A4452"), color="#FF4F4F"),
        static("Light Label", Text(20, 12, "LIGHT: rubber ball", 18, LIGHT_C, True), color="#FF4F4F"),
        dust_layer("Dust Right", +1),
        dust_layer("Dust Left", -1),
        heavy["travel"],
        light["travel"],
        static("Divider", divider, color="#B4C0CE"),
        static("Floor Edge", floor_edge, color="#996633"),
        static("Floor", floor, color="#CC9966"),
        static("Wall", wall, color="#99CCFF"),
    ], length=FRAMES)
    symbols = light["symbols"] + heavy["symbols"] + [shadow, dust]
    return main, symbols, light, heavy

def bounce_height(plan, f):
    """Height of the ball bottom and its vertical scale at frame f, as Animate tweens it."""
    for a, b in zip(plan, plan[1:]):
        if a["f"] <= f < b["f"]:
            if a["ease"] is None: return a["h"], a["sy"]
            t = ease_t((f - a["f"]) / float(b["f"] - a["f"]), a["ease"])
            return a["h"] + (b["h"] - a["h"]) * t, a["sy"] + (b["sy"] - a["sy"]) * t
    return plan[-1]["h"], plan[-1]["sy"]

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
    a, b, c, d, tx, ty = (v + 0.0 for v in matrix(k))   # + 0.0 avoids writing "-0.00"
    out = [p + '<DOMSymbolInstance libraryItemName="%s" symbolType="graphic" loop="loop" firstFrame="%d">'
               % (escape(k.symbol), k.index % lengths[k.symbol]),
           p + '  <matrix><Matrix a="%.6f" b="%.6f" c="%.6f" d="%.6f" tx="%.2f" ty="%.2f"/></matrix>' % (a, b, c, d, tx, ty),
           p + '  <transformationPoint><Point x="0" y="0"/></transformationPoint>']
    if k.alpha < 1:
        out.append(p + '  <color><Color alphaMultiplier="%.3f"/></color>' % k.alpha)
    out.append(p + "</DOMSymbolInstance>")
    return "\n".join(out)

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
        return cur, Key(0, x=L(cur.x, nxt.x), y=L(cur.y, nxt.y), rot=L(cur.rot, nxt.rot), sx=L(cur.sx, nxt.sx),
                        sy=L(cur.sy, nxt.sy), alpha=L(cur.alpha, nxt.alpha))
    return cur, cur

FONT_FILES = {False: "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
              True: "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"}

class Renderer:
    def __init__(self, symbols, scale=2):
        self.by_name = {s.name: s for s in symbols}
        self.scale = scale
        self._grad = {}

    def gradient_image(self, grad, m):
        import numpy as np
        from PIL import Image, ImageColor
        key = (id(grad), m)
        if key in self._grad: return self._grad[key].copy()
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
        self._grad[key] = Image.fromarray(rgba.astype(np.uint8), "RGBA")
        return self._grad[key].copy()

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
                self.draw(img, child, mat_mul(m, matrix(pose)), child_fr, guides, None, alpha_mul * pose.alpha)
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

# ---------------------------------------------------------------- main
def main():
    scene, symbols, light, heavy = build()
    xfl_dir = os.path.join(HERE, "Balls_XFL")
    write_xfl(scene, symbols, xfl_dir, "Balls")
    write_fla(xfl_dir, os.path.join(HERE, "Bouncing_Balls_Weight.fla"))

    for name, info in (("light", light), ("heavy", heavy)):
        assert info["stop"] < FRAMES - 10, "%s ball must stop before the loop" % name
        print("%-5s ball: contacts on frames %s, lands %d, stops %d, g=%.2f px/frame^2"
              % (name, [c + 1 for c in info["contacts"]], info["landed"] + 1, info["stop"] + 1, info["g"]))

    prev = os.path.join(HERE, "preview"); os.makedirs(prev, exist_ok=True)
    Rn = Renderer(symbols)
    frames = [Rn.finish(Rn.frame(scene, f)) for f in range(FRAMES)]
    frames[0].save(os.path.join(prev, "balls_preview.gif"), save_all=True, append_images=frames[1:],
                   duration=int(round(1000 / FPS)), loop=0)

    # Editor-style breakdown: guides on, onion skin of both balls
    img = Rn.frame(scene, FRAMES - 1, guides=True)
    for f in range(0, light["landed"] + 1, 2):
        Rn.draw(img, scene, (1, 0, 0, 1, 0, 0), f, only={"Light Ball (travel)"}, alpha_mul=0.25)
    for f in range(0, heavy["landed"] + 1, 1):
        Rn.draw(img, scene, (1, 0, 0, 1, 0, 0), f, only={"Heavy Ball (travel)"}, alpha_mul=0.25)
    Rn.finish(img).save(os.path.join(prev, "balls_spacing_breakdown.png"))
    print("done:", xfl_dir)

if __name__ == "__main__":
    main()
