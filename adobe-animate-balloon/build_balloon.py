#!/usr/bin/env python3
"""
Builds "Floating Balloon": an Adobe Animate CC project that demonstrates two of the
12 principles of animation.

  ARCS              The balloon drifts upward along a swinging, curved path, never in
                    straight lines. Keyframes every 4 frames trace the arc, and two guide
                    layers show the path and the spacing (guide layers are not exported).
  SECONDARY ACTION  The primary action is the balloon floating. These support it:
                    - the string trails behind and whips at every turn (follow-through,
                      frame-by-frame, driven by a small rope simulation)
                    - the balloon leans into each swing (tilt)
                    - the rubber skin wobbles (squash and stretch)
                    - the clouds drift slowly in the background

Every element is on its own layer, on the main timeline and inside the Balloon symbol.

Outputs (next to this script):
  Balloon_XFL/Balloon.xfl            uncompressed Animate project
  Floating_Balloon.fla               the same project zipped into an .fla
  preview/balloon_preview.gif        the animation as it plays
  preview/balloon_arc_breakdown.png  an editor-style view: arc guide, spacing and onion skin
"""
import math, os, shutil, zipfile, time
from xml.sax.saxutils import escape

HERE = os.path.dirname(os.path.abspath(__file__))
W, H, FPS = 550, 400, 24
LOOP = 144                 # 6 seconds
FRAMES = LOOP + 1          # last frame repeats frame 1 (balloon is off-stage there)
KEY_STEP = 4               # balloon keyframe spacing on the main timeline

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

def polygon(pts):
    p = Path(pts[0])
    for q in pts[1:] + [pts[0]]:
        p.line(q)
    return p

def smooth_open(pts):
    """Smooth open curve through a list of points (quads through midpoints)."""
    p = Path(pts[0])
    for i in range(1, len(pts) - 1):
        mid = ((pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2)
        p.quad(pts[i], mid)
    p.line(pts[-1])
    return p

def polyline(pts):
    p = Path(pts[0])
    for q in pts[1:]:
        p.line(q)
    return p

class Gradient:
    """Animate gradient. matrix maps the gradient square (-819.2..819.2 px) onto the stage."""
    def __init__(self, kind, matrix, stops):
        self.kind, self.matrix, self.stops = kind, matrix, stops   # stops: (ratio, color, alpha)

class Shape:
    def __init__(self, paths, fill=None, alpha=1.0, stroke=None, weight=0):
        self.paths, self.fill, self.alpha, self.stroke, self.weight = paths, fill, alpha, stroke, weight

# ---------------------------------------------------------------- timeline model
class Key:
    def __init__(self, index, shapes=None, symbol=None, x=0, y=0, rot=0, sx=1, sy=1, tween=False, ease=0):
        self.index, self.shapes, self.symbol = index, shapes or [], symbol
        self.x, self.y, self.rot, self.sx, self.sy = x, y, rot, sx, sy
        self.tween, self.ease = tween, ease

class Layer:
    def __init__(self, name, keys, color="#4F80FF", guide=False):
        self.name, self.keys, self.color, self.guide = name, keys, color, guide

class Symbol:
    def __init__(self, name, layers, length=1):
        self.name, self.layers, self.length = name, layers, length   # layers listed top -> bottom

def static(name, *shapes, color="#4F80FF", guide=False):
    return Layer(name, [Key(0, list(shapes))], color, guide)

def tweened(name, symbol, poses, color, ease=0):
    """poses: list of (frame, dict(x=..,y=..,rot=..,sx=..,sy=..)). Classic tweens between them."""
    keys = []
    for i, (f, pose) in enumerate(poses):
        keys.append(Key(f, symbol=symbol, tween=i < len(poses) - 1, ease=ease, **pose))
    return Layer(name, keys, color)

# ---------------------------------------------------------------- the motion (primary action)
def path_at(f):
    """Balloon centre and tilt at (possibly fractional, possibly negative) frame f.
    It rises steadily while swinging left and right in arcs, dipping a little at
    each end of the swing like a pendulum."""
    t = f / LOOP
    x = 225 + 95 * t + 110 * math.sin(2 * math.pi * 2 * t)
    y = 486 - 646 * t + 14 * math.sin(2 * math.pi * 4 * t - math.pi / 2)
    return x, y

def tilt_at(f):
    """The balloon leans into the swing, a few frames behind the motion (secondary action)."""
    lag = 3
    x0, _ = path_at(f - lag - 0.5)
    x1, _ = path_at(f - lag + 0.5)
    return 1.6 * (x1 - x0)

BALLOON_KEYS = [(f, dict(x=path_at(f)[0], y=path_at(f)[1], rot=tilt_at(f))) for f in range(0, FRAMES, KEY_STEP)]

def balloon_params(f):
    """Exactly what Animate shows: linear classic tweens between the keyframes."""
    if f <= 0:
        x, y = path_at(f); return x, y, tilt_at(f)
    i = min(int(f // KEY_STEP), len(BALLOON_KEYS) - 2)
    (f0, a), (f1, b) = BALLOON_KEYS[i], BALLOON_KEYS[i + 1]
    t = (f - f0) / float(f1 - f0)
    return tuple(a[k] + (b[k] - a[k]) * t for k in ("x", "y", "rot"))

KNOT = (0.0, 70.0)   # where the string is tied, in balloon coordinates

def to_world(params, p):
    x, y, rot = params
    r = math.radians(rot)
    return (x + p[0] * math.cos(r) - p[1] * math.sin(r), y + p[0] * math.sin(r) + p[1] * math.cos(r))

def to_local(params, p):
    x, y, rot = params
    r = math.radians(rot)
    dx, dy = p[0] - x, p[1] - y
    return (dx * math.cos(r) + dy * math.sin(r), -dx * math.sin(r) + dy * math.cos(r))

# ---------------------------------------------------------------- the string (secondary action)
def simulate_string(n=14, length=150.0, substeps=12, preroll=LOOP):
    """Verlet rope tied to the knot. Returns the string's points for every frame,
    in Balloon-symbol coordinates (so they can live on the String layer inside it)."""
    seg = length / (n - 1)
    gravity = 0.90            # px / frame^2
    keep = 0.92               # velocity kept per frame (air drag)
    k0 = to_world(balloon_params(-preroll), KNOT)
    pos = [(k0[0], k0[1] + i * seg) for i in range(n)]
    prev = list(pos)
    dt = 1.0 / substeps
    keep_s = keep ** dt
    out = {}
    f = -preroll
    while f <= LOOP + 1e-9:
        fi = int(round(f))
        if 0 <= fi <= LOOP and abs(f - fi) < 1e-9:
            params = balloon_params(fi)
            out[fi] = [to_local(params, p) for p in pos]
        f += dt
        knot = to_world(balloon_params(f), KNOT)
        new = []
        for (px, py), (qx, qy) in zip(pos, prev):
            vx, vy = (px - qx) * keep_s, (py - qy) * keep_s
            new.append((px + vx, py + vy + gravity * dt * dt))
        prev, pos = pos, new
        for _ in range(25):                       # keep segment lengths
            pos[0] = knot
            for i in range(n - 1):
                (ax, ay), (bx, by) = pos[i], pos[i + 1]
                dx, dy = bx - ax, by - ay
                d = math.hypot(dx, dy) or 1e-6
                corr = (d - seg) / d
                if i == 0:
                    pos[i + 1] = (bx - dx * corr, by - dy * corr)
                else:
                    pos[i] = (ax + dx * corr * 0.5, ay + dy * corr * 0.5)
                    pos[i + 1] = (bx - dx * corr * 0.5, by - dy * corr * 0.5)
        pos[0] = knot
    return out

# ---------------------------------------------------------------- build the project
RED, RED_DARK, RED_INK = "#E63946", "#B5172A", "#7A1520"

def build():
    # --- Balloon parts. All drawn around the balloon's centre (0,0) so they wobble together.
    body_path = Path((0, -58))
    arc(body_path, 0, 0, 48, 58, 270, 360)                 # top -> right side
    body_path.quad((48, 44), (6, 60))                       # right side curves in to the neck
    body_path.line((-6, 60))
    body_path.quad((-48, 44), (-48, 0))                     # neck -> left side
    arc(body_path, 0, 0, 48, 58, 180, 270)                  # left side -> top
    balloon_body = Symbol("Balloon Body", [static("Body", Shape([body_path], RED, stroke=RED_INK, weight=2.5))])
    shade = Symbol("Balloon Shade", [static("Shade", Shape([ellipse(17, 8, 22, 36, 8)], RED_DARK, alpha=0.45))])
    shine = Symbol("Balloon Shine", [static("Shine", Shape(
        [ellipse(-21, -27, 8, 17, 28), ellipse(-9, -47, 3.5, 3.5)], "#FFFFFF", alpha=0.75))])

    knot = Path((0, 54)).line((8, 69)).quad((0, 73), (-8, 69)).line((0, 54))
    strings = simulate_string()
    string_keys = [Key(f, [Shape([smooth_open(strings[f])], stroke="#4A4A4A", weight=1.5)]) for f in range(FRAMES)]

    wide, tall = dict(sx=1.04, sy=0.96), dict(sx=0.97, sy=1.03)
    wobble = [(f, tall if (f // 18) % 2 == 0 else wide) for f in range(0, FRAMES, 18)]
    balloon = Symbol("Balloon", [
        tweened("Shine", "Balloon Shine", wobble, "#FFFFFF"),
        tweened("Shade", "Balloon Shade", wobble, "#9933CC"),
        tweened("Body (wobble)", "Balloon Body", wobble, "#FF4F4F"),
        static("Knot", Shape([knot], RED_DARK, stroke=RED_INK, weight=2), color="#FF800A"),
        Layer("String (follow-through)", string_keys, "#4FFF4F"),
    ], length=FRAMES)

    # --- Background
    cloud_path = Path((-75, 0))
    cloud_path.quad((-98, -30), (-52, -30)).quad((-46, -70), (-5, -55)).quad((22, -88), (50, -45)) \
              .quad((96, -46), (78, 0)).line((-75, 0))
    cloud = Symbol("Cloud", [static("Cloud", Shape([cloud_path], "#FFFFFF", alpha=0.95))])

    s = H / 1638.4
    sky = Shape([polygon([(0, 0), (W, 0), (W, H), (0, H)])],
                Gradient("linear", (0, s, -s, 0, W / 2, H / 2),
                         [(0, "#7FB8F0", 1), (0.7, "#CFE6F7", 1), (1, "#FCE3C4", 1)]))
    g = 120 / 819.2
    glow = Shape([ellipse(455, 75, 120, 120)],
                 Gradient("radial", (g, 0, 0, g, 455, 75), [(0, "#FFF3B0", 0.85), (1, "#FFF3B0", 0)]))
    sun = Shape([ellipse(455, 75, 32, 32)], "#FFE066")

    hills_back = Path((-10, 330)).quad((80, 255), (190, 300)).quad((300, 345), (400, 290)) \
                 .quad((480, 245), (560, 300)).line((560, 410)).line((-10, 410)).line((-10, 330))
    hills_front = Path((-10, 360)).quad((120, 315), (260, 350)).quad((420, 390), (560, 335)) \
                  .line((560, 410)).line((-10, 410)).line((-10, 360))

    # --- Guides (visible while editing, never exported)
    arc_pts = [path_at(f) for f in range(0, FRAMES)]
    arc_guide = Shape([polyline(arc_pts)], stroke="#FF2D95", weight=1.5)
    dots = Shape([ellipse(k[1]["x"], k[1]["y"], 3, 3) for k in BALLOON_KEYS], "#FF2D95")

    main = Symbol("Scene 1", [
        static("Guide: Spacing (keyframes)", dots, color="#FF2D95", guide=True),
        static("Guide: Arc Path", arc_guide, color="#FF2D95", guide=True),
        Layer("Balloon (arcs + tilt)", [Key(f, symbol="Balloon", tween=i < len(BALLOON_KEYS) - 1, **p)
                                         for i, (f, p) in enumerate(BALLOON_KEYS)], "#FF4F4F"),
        tweened("Cloud Front", "Cloud", [(0, dict(x=120, y=110)), (72, dict(x=140, y=110)), (144, dict(x=120, y=110))], "#4FFFFF"),
        static("Hills Front", Shape([hills_front], "#6DBB63"), color="#00AA00"),
        static("Hills Back", Shape([hills_back], "#A3D98F"), color="#66CC66"),
        tweened("Cloud Back", "Cloud", [(0, dict(x=390, y=175, sx=0.6, sy=0.6)), (72, dict(x=380, y=175, sx=0.6, sy=0.6)),
                                        (144, dict(x=390, y=175, sx=0.6, sy=0.6))], "#4F80FF"),
        static("Sun", sun, color="#FFFF00"),
        static("Sun Glow", glow, color="#FFCC00"),
        static("Sky", sky, color="#0099FF"),
    ], length=FRAMES)
    symbols = [balloon_body, shade, shine, balloon, cloud]
    return main, symbols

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
            if k.tween and ki + 1 < len(keys):
                attrs += ' tweenType="motion" motionTweenSnap="true" keyMode="22017"'
                if k.ease: attrs += ' acceleration="%d"' % k.ease
            else:
                attrs += ' keyMode="9728"'
            x.append(p + "        <DOMFrame %s>" % attrs)
            x.append(p + "          <elements>")
            if k.symbol: x.append(instance_xml(k, ind + 12, lengths))
            for sh in k.shapes: x.append(shape_xml(sh, ind + 12))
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
        t = (fr - cur.index) / float(nxt.index - cur.index)
        t = t + (cur.ease / 100.0) * t * (1 - t)
        L = lambda a, b: a + (b - a) * t
        return cur, Key(0, x=L(cur.x, nxt.x), y=L(cur.y, nxt.y), rot=L(cur.rot, nxt.rot), sx=L(cur.sx, nxt.sx), sy=L(cur.sy, nxt.sy))
    return cur, cur

class Renderer:
    def __init__(self, symbols, scale=2):
        self.by_name = {s.name: s for s in symbols}
        self.scale = scale

    def gradient_image(self, grad, m, alpha_mul):
        import numpy as np
        from PIL import Image, ImageColor
        S = self.scale
        inv = mat_inv(mat_mul(m, grad.matrix))
        ys, xs = np.mgrid[0:H * S, 0:W * S].astype(np.float32) / S
        u = inv[0] * xs + inv[2] * ys + inv[4]
        v = inv[1] * xs + inv[3] * ys + inv[5]
        r = (u + 819.2) / 1638.4 if grad.kind == "linear" else np.sqrt(u * u + v * v) / 819.2
        r = np.clip(r, 0, 1)
        stops = grad.stops
        rgba = np.zeros(r.shape + (4,), np.float32)
        ratios = np.array([s[0] for s in stops])
        for ch in range(4):
            vals = np.array([(ImageColor.getrgb(s[1]) + (int(255 * s[2]),))[ch] for s in stops], np.float32)
            rgba[..., ch] = np.interp(r, ratios, vals)
        rgba[..., 3] *= alpha_mul
        return Image.fromarray(rgba.astype(np.uint8), "RGBA")

    def draw_shape(self, img, sh, m, alpha_mul):
        from PIL import Image, ImageDraw, ImageColor
        S = self.scale
        for path in sh.paths:
            pts = flatten(path, m, S)
            if sh.fill is not None:
                if isinstance(sh.fill, Gradient):
                    mask = Image.new("L", img.size, 0)
                    ImageDraw.Draw(mask).polygon(pts, fill=255)
                    grad = self.gradient_image(sh.fill, m, alpha_mul)
                    grad.putalpha(Image.fromarray(
                        (__import__("numpy").asarray(grad.getchannel("A"), dtype="float32") *
                         __import__("numpy").asarray(mask, dtype="float32") / 255).astype("uint8")))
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
            for sh in key.shapes:
                self.draw_shape(img, sh, m, alpha_mul)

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
    xfl_dir = os.path.join(HERE, "Balloon_XFL")
    write_xfl(scene, symbols, xfl_dir, "Balloon")
    write_fla(xfl_dir, os.path.join(HERE, "Floating_Balloon.fla"))

    # The loop must be seamless: balloon and string fully off-stage on the first and last frame.
    strings = simulate_string()
    for f in (0, LOOP):
        params = balloon_params(f)
        ys = [to_world(params, q)[1] for q in strings[f]] + [params[1] - 62, params[1] + 62]
        assert min(ys) > H + 2 or max(ys) < -2, "balloon/string visible on loop frame %d" % f

    prev = os.path.join(HERE, "preview"); os.makedirs(prev, exist_ok=True)
    R = Renderer(symbols)
    frames = [R.finish(R.frame(scene, f)) for f in range(LOOP)]
    frames[0].save(os.path.join(prev, "balloon_preview.gif"), save_all=True, append_images=frames[1:],
                   duration=int(round(1000 / FPS)), loop=0)

    # Editor-style breakdown: guides on, onion-skin ghosts of the balloon along the arc
    img = R.frame(scene, 72, guides=True)
    for f in range(18, 144, 18):
        if f == 72: continue
        R.draw(img, scene, (1, 0, 0, 1, 0, 0), f, only={"Balloon (arcs + tilt)"}, alpha_mul=0.3)
    R.draw(img, scene, (1, 0, 0, 1, 0, 0), 72, only={"Balloon (arcs + tilt)"})
    R.finish(img).save(os.path.join(prev, "balloon_arc_breakdown.png"))
    print("done:", xfl_dir)

if __name__ == "__main__":
    main()
