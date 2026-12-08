#!/usr/bin/env python3
"""
Builds "Sprout" - a simple character animation for Adobe Animate CC.

Outputs (next to this script):
  Sprout_XFL/Sprout.xfl   uncompressed Animate project (open this .xfl in Animate)
  Sprout.fla              the same project zipped into a .fla
  preview/sprout_preview.gif  what the animation looks like

The character (body, arms, legs) is built from graphic symbols, and all
motion uses classic tweens, so everything stays editable in Animate.
"""
import math, os, shutil, zipfile, time
from xml.sax.saxutils import escape

HERE = os.path.dirname(os.path.abspath(__file__))
W, H, FPS, FRAMES = 550, 400, 24, 25          # frame 25 == frame 1 so the loop is seamless

INK = "#3A2A1A"
ORANGE = "#FF9F43"
BELLY = "#FFC98A"
GREEN = "#6BCB77"
STEM = "#3E8E41"
SHOE = "#5A3E2B"

# ---------------------------------------------------------------- geometry
class Path:
    """A closed or open path made of line ('L') and quadratic ('Q') segments, in pixels."""
    def __init__(self, start):
        self.start = start
        self.segs = []
    def line(self, p):
        self.segs.append(("L", p)); return self
    def quad(self, c, p):
        self.segs.append(("Q", c, p)); return self
    def last(self):
        return self.segs[-1][-1] if self.segs else self.start

def _arc(path, cx, cy, rx, ry, a0, a1, rot=0.0, n=None):
    """Append an elliptical arc (degrees, clockwise on screen) as quadratic segments."""
    sweep = a1 - a0
    n = n or max(1, int(math.ceil(abs(sweep) / 45.0)))
    step = math.radians(sweep / n)
    cr, sr = math.cos(math.radians(rot)), math.sin(math.radians(rot))
    def pt(ux, uy):
        return (cx + ux * cr - uy * sr, cy + ux * sr + uy * cr)
    a = math.radians(a0)
    for _ in range(n):
        am = a + step / 2
        k = 1.0 / math.cos(step / 2)
        c = pt(rx * k * math.cos(am), ry * k * math.sin(am))
        a += step
        path.quad(c, pt(rx * math.cos(a), ry * math.sin(a)))

def ellipse(cx, cy, rx, ry, rot=0.0):
    cr, sr = math.cos(math.radians(rot)), math.sin(math.radians(rot))
    p = Path((cx + rx * cr, cy + rx * sr))
    _arc(p, cx, cy, rx, ry, 0, 360, rot, n=8)
    return p

def capsule(length, r):
    """Vertical capsule from (0,0) to (0,length), drawn clockwise."""
    p = Path((r, 0))
    p.line((r, length))
    _arc(p, 0, length, r, r, 0, 180)
    p.line((-r, 0))
    _arc(p, 0, 0, r, r, 180, 360)
    return p

def smile(x0, x1, y, depth):
    p = Path((x0, y))
    p.line((x1, y))
    p.quad(((x0 + x1) / 2, y + 2 * depth), (x0, y))
    return p

class Shape:
    def __init__(self, paths, fill=None, alpha=1.0, stroke=None, weight=0):
        self.paths, self.fill, self.alpha, self.stroke, self.weight = paths, fill, alpha, stroke, weight

# ---------------------------------------------------------------- timeline model
class Key:
    """A keyframe. Holds shapes OR one symbol instance (+ transform + classic tween ease)."""
    def __init__(self, index, shapes=None, symbol=None, x=0, y=0, rot=0, sx=1, sy=1,
                 tween=False, ease=0):
        self.index, self.shapes, self.symbol = index, shapes or [], symbol
        self.x, self.y, self.rot, self.sx, self.sy = x, y, rot, sx, sy
        self.tween, self.ease = tween, ease

class Layer:
    def __init__(self, name, keys, color="#4F80FF"):
        self.name, self.keys, self.color = name, keys, color

class Symbol:
    def __init__(self, name, layers):
        self.name, self.layers = name, layers   # layers listed top -> bottom (like Animate)

def static(name, *shapes, length=1):
    return Layer(name, [Key(0, list(shapes))])

# ---------------------------------------------------------------- the character
def build():
    arm = Symbol("Arm", [
        static("Hand", Shape([ellipse(0, 50, 11, 11)], ORANGE, stroke=INK, weight=3)),
        static("Arm", Shape([capsule(45, 7)], ORANGE, stroke=INK, weight=3)),
    ])
    leg = Symbol("Leg", [
        static("Foot", Shape([ellipse(0, 34, 16, 8)], SHOE, stroke=INK, weight=3)),
        static("Leg", Shape([capsule(30, 7)], ORANGE, stroke=INK, weight=3)),
    ])
    stem = Path((0, -136)); stem.quad((-2, -152), (4, -162))
    body = Symbol("Body", [
        static("Highlights", Shape([ellipse(-17, -90, 2.5, 2.5), ellipse(23, -90, 2.5, 2.5)], "#FFFFFF")),
        static("Pupils", Shape([ellipse(-20, -85, 7, 7), ellipse(20, -85, 7, 7)], "#1E1410")),
        static("Eyes", Shape([ellipse(-22, -88, 13, 16), ellipse(22, -88, 13, 16)], "#FFFFFF", stroke=INK, weight=2)),
        static("Mouth", Shape([smile(-14, 14, -64, 6)], "#C0392B", stroke=INK, weight=2)),
        static("Cheeks", Shape([ellipse(-42, -62, 9, 6), ellipse(42, -62, 9, 6)], "#FF6B6B", alpha=0.55)),
        static("Belly", Shape([ellipse(0, -30, 42, 26)], BELLY)),
        static("Leaves", Shape([ellipse(16, -168, 14, 7, -30), ellipse(-9, -166, 11, 6, 30)], GREEN, stroke=INK, weight=2)),
        static("Body", Shape([ellipse(0, -70, 65, 70)], ORANGE, stroke=INK, weight=3)),
        static("Stem", Shape([stem], stroke=STEM, weight=4)),
    ])
    shadow = Symbol("Shadow", [static("Shadow", Shape([ellipse(0, 0, 55, 10)], "#000000", alpha=0.18))])

    land, air = [0, 12, 24], [6, 18]
    def cycle(symbol, x, y, at_land, at_air, ease_up=0, ease_down=0):
        """Keys every 6 frames alternating land/air poses, classic tweens in between."""
        keys = []
        for i in range(0, FRAMES, 6):
            pose = at_land if i in land else at_air
            going_up = i in land
            kw = dict(x=x, y=y); kw.update(pose)
            keys.append(Key(i, symbol=symbol, tween=i < FRAMES - 1,
                            ease=ease_up if going_up else ease_down, **kw))
        return keys

    # Character: a graphic symbol whose own timeline moves the limbs (origin = between the feet)
    character = Symbol("Character", [
        Layer("Arm R (wave)", cycle("Arm", 56, -100, dict(rot=-125), dict(rot=-165)), "#FF4FFF"),
        Layer("Arm L", cycle("Arm", -56, -100, dict(rot=20), dict(rot=45), 60, -60), "#FF800A"),
        Layer("Body", [Key(0, symbol="Body", x=0, y=-35)], "#4FFF4F"),
        Layer("Leg L", cycle("Leg", -22, -42, dict(rot=0), dict(rot=14), 60, -60), "#9933CC"),
        Layer("Leg R", cycle("Leg", 22, -42, dict(rot=0), dict(rot=-14), 60, -60), "#4FFFFF"),
    ])
    sky = Path((0, 0)).line((W, 0)).line((W, 310)).line((0, 310)).line((0, 0))
    ground = Path((0, 310)).line((W, 310)).line((W, H)).line((0, H)).line((0, 310))
    hill = Path((-40, 312)); _arc(hill, 120, 312, 160, 70, 180, 360); hill.line((-40, 312))
    main = Symbol("Scene 1", [
        Layer("Character", cycle("Character", 275, 312,
                                 dict(sx=1.10, sy=0.90),   # squash on landing
                                 dict(y=242, sx=0.95, sy=1.07),  # stretch at top of hop
                                 80, -80), "#FF4F4F"),
        Layer("Shadow", cycle("Shadow", 275, 314, dict(sx=1.0, sy=1.0), dict(sx=0.6, sy=0.6), 80, -80), "#808080"),
        static("Ground", Shape([ground], "#7BC86C")),
        static("Hill", Shape([hill], "#A8DF8E")),
        static("Sun", Shape([ellipse(470, 70, 34, 34)], "#FFE066")),
        static("Sky", Shape([sky], "#BDE6FF")),
    ])
    symbols = [arm, leg, body, shadow, character]
    return main, symbols

# ---------------------------------------------------------------- XFL writer
def tw(v):  # pixels -> twips string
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
    a = '' if alpha >= 1 else ' alpha="%g"' % alpha
    return '<SolidColor color="%s"%s/>' % (c, a)

def shape_xml(sh, ind):
    p = " " * ind
    x = [p + "<DOMShape>"]
    if sh.fill:
        x.append(p + '  <fills><FillStyle index="1">%s</FillStyle></fills>' % color_xml(sh.fill, sh.alpha))
    if sh.stroke:
        x.append(p + '  <strokes><StrokeStyle index="1"><SolidStroke scaleMode="normal" weight="%g">'
                 '<fill>%s</fill></SolidStroke></StrokeStyle></strokes>' % (sh.weight, color_xml(sh.stroke)))
    x.append(p + "  <edges>")
    for path in sh.paths:
        attrs = []
        if sh.fill: attrs.append('fillStyle1="1"')
        if sh.stroke: attrs.append('strokeStyle="1"')
        x.append(p + '    <Edge %s edges="%s"/>' % (" ".join(attrs), edges_str(path)))
    x.append(p + "  </edges>")
    x.append(p + "</DOMShape>")
    return "\n".join(x)

def matrix(k):
    r = math.radians(k.rot)
    return (k.sx * math.cos(r), k.sx * math.sin(r), -k.sy * math.sin(r), k.sy * math.cos(r), k.x, k.y)

def instance_xml(k, ind, symbol_lengths):
    p = " " * ind
    a, b, c, d, tx, ty = matrix(k)
    first = k.index % symbol_lengths[k.symbol]   # keep looping graphics in sync
    return "\n".join([
        p + '<DOMSymbolInstance libraryItemName="%s" symbolType="graphic" loop="loop" firstFrame="%d">' % (k.symbol, first),
        p + '  <matrix><Matrix a="%.6f" b="%.6f" c="%.6f" d="%.6f" tx="%.2f" ty="%.2f"/></matrix>' % (a, b, c, d, tx, ty),
        p + '  <transformationPoint><Point x="0" y="0"/></transformationPoint>',
        p + "</DOMSymbolInstance>"])

def layer_length(layer):
    return max(k.index for k in layer.keys) + 1

def timeline_xml(sym, ind, symbol_lengths, length):
    p = " " * ind
    x = [p + '<DOMTimeline name="%s">' % escape(sym.name), p + "  <layers>"]
    for li, layer in enumerate(sym.layers):
        cur = ' current="true" isSelected="true"' if li == 0 else ''
        x.append(p + '    <DOMLayer name="%s" color="%s"%s>' % (escape(layer.name), layer.color, cur))
        x.append(p + "      <frames>")
        keys = sorted(layer.keys, key=lambda k: k.index)
        for ki, k in enumerate(keys):
            end = keys[ki + 1].index if ki + 1 < len(keys) else length
            dur = end - k.index
            attrs = 'index="%d"' % k.index
            if dur > 1: attrs += ' duration="%d"' % dur
            if k.tween and ki + 1 < len(keys):
                attrs += ' tweenType="motion" motionTweenSnap="true" keyMode="22017"'
                if k.ease: attrs += ' acceleration="%d"' % k.ease
            else:
                attrs += ' keyMode="9728"'
            x.append(p + "        <DOMFrame %s>" % attrs)
            x.append(p + "          <elements>")
            if k.symbol:
                x.append(instance_xml(k, ind + 12, symbol_lengths))
            for sh in k.shapes:
                x.append(shape_xml(sh, ind + 12))
            x.append(p + "          </elements>")
            x.append(p + "        </DOMFrame>")
        x.append(p + "      </frames>")
        x.append(p + "    </DOMLayer>")
    x.append(p + "  </layers>")
    x.append(p + "</DOMTimeline>")
    return "\n".join(x)

def sym_length(sym):
    return max(layer_length(l) for l in sym.layers) if sym.layers else 1

NS = 'xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns="http://ns.adobe.com/xfl/2008/"'

def write_xfl(main, symbols, out_dir):
    if os.path.exists(out_dir): shutil.rmtree(out_dir)
    os.makedirs(os.path.join(out_dir, "LIBRARY"))
    os.makedirs(os.path.join(out_dir, "META-INF"))
    os.makedirs(os.path.join(out_dir, "bin"))
    now = int(time.time())
    # Animated symbols span the whole loop; static ones are 1 frame and simply loop.
    lengths = {}
    for s in symbols:
        lengths[s.name] = FRAMES if s.name == "Character" else sym_length(s)
    includes = []
    for i, s in enumerate(symbols):
        item_id = "%08x-%08x" % (now, i + 1)
        xml = ['<DOMSymbolItem %s name="%s" itemID="%s" symbolType="graphic" lastModified="%d">' % (NS, s.name, item_id, now),
               "  <timeline>", timeline_xml(s, 4, lengths, lengths[s.name]), "  </timeline>", "</DOMSymbolItem>"]
        with open(os.path.join(out_dir, "LIBRARY", s.name + ".xml"), "w", encoding="utf-8") as f:
            f.write("\n".join(xml) + "\n")
        includes.append('    <Include href="%s.xml" itemIcon="1" loadImmediate="false" itemID="%s" lastModified="%d"/>' % (s.name, item_id, now))
    doc = ['<DOMDocument %s width="%d" height="%d" frameRate="%d" currentTimeline="1" xflVersion="2.97" '
           'creatorInfo="Adobe Animate" platform="Windows" versionInfo="Saved by Animate Windows 19.0" '
           'majorVersion="19" nextSceneIdentifier="2" backgroundColor="#FFFFFF">' % (NS, W, H, FPS),
           "  <symbols>", *includes, "  </symbols>",
           "  <timelines>", timeline_xml(main, 4, lengths, FRAMES), "  </timelines>",
           "</DOMDocument>"]
    with open(os.path.join(out_dir, "DOMDocument.xml"), "w", encoding="utf-8") as f:
        f.write("\n".join(doc) + "\n")
    with open(os.path.join(out_dir, "Sprout.xfl"), "w") as f:
        f.write("PROXY-CS5")
    with open(os.path.join(out_dir, "META-INF", "metadata.xml"), "w") as f:
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n<x:xmpmeta xmlns:x="adobe:ns:meta/"/>\n')
    with open(os.path.join(out_dir, "PublishSettings.xml"), "w") as f:
        f.write(PUBLISH)
    return lengths

PUBLISH = """<flash_profiles>
<flash_profile version="1.0" name="Default" current="true">
  <PublishFormatProperties enabled="true">
    <defaultNames>1</defaultNames>
    <flash>1</flash>
    <html>1</html>
    <gif>0</gif>
    <png>0</png>
    <flashFileName>Sprout.swf</flashFileName>
    <htmlFileName>Sprout.html</htmlFileName>
  </PublishFormatProperties>
</flash_profile>
</flash_profiles>
"""

def write_fla(xfl_dir, fla_path):
    with zipfile.ZipFile(fla_path, "w", zipfile.ZIP_DEFLATED) as z:
        for root, _, files in os.walk(xfl_dir):
            for fn in files:
                full = os.path.join(root, fn)
                rel = os.path.relpath(full, xfl_dir).replace(os.sep, "/")
                z.write(full, rel)

# ---------------------------------------------------------------- preview renderer
def ease_t(t, e):
    return t + (e / 100.0) * t * (1 - t)

def pose_at(layer, frame, length):
    keys = sorted(layer.keys, key=lambda k: k.index)
    cur = keys[0]
    for k in keys:
        if k.index <= frame: cur = k
    i = keys.index(cur)
    if cur.tween and i + 1 < len(keys):
        nxt = keys[i + 1]
        t = ease_t((frame - cur.index) / float(nxt.index - cur.index), cur.ease)
        lerp = lambda a, b: a + (b - a) * t
        return cur, (lerp(cur.x, nxt.x), lerp(cur.y, nxt.y), lerp(cur.rot, nxt.rot), lerp(cur.sx, nxt.sx), lerp(cur.sy, nxt.sy))
    return cur, (cur.x, cur.y, cur.rot, cur.sx, cur.sy)

def mat_mul(m, n):
    a, b, c, d, tx, ty = m; e, f, g, h, ux, uy = n
    return (a*e + c*f, b*e + d*f, a*g + c*h, b*g + d*h, a*ux + c*uy + tx, b*ux + d*uy + ty)

def flatten(path, m, scale):
    a, b, c, d, tx, ty = m
    T = lambda p: ((a*p[0] + c*p[1] + tx) * scale, (b*p[0] + d*p[1] + ty) * scale)
    pts = [T(path.start)]
    cur = path.start
    for s in path.segs:
        if s[0] == "L":
            pts.append(T(s[1])); cur = s[1]
        else:
            c0, p1 = s[1], s[2]
            for j in range(1, 9):
                t = j / 8.0
                pts.append(T(((1-t)**2*cur[0] + 2*(1-t)*t*c0[0] + t*t*p1[0],
                              (1-t)**2*cur[1] + 2*(1-t)*t*c0[1] + t*t*p1[1])))
            cur = p1
    return pts

def render(main, symbols, frame, scale=2):
    from PIL import Image, ImageDraw, ImageColor
    by_name = {s.name: s for s in symbols}
    img = Image.new("RGBA", (W * scale, H * scale), (255, 255, 255, 255))
    def draw_sym(sym, m, fr, length):
        for layer in reversed(sym.layers):            # bottom layer first
            key, (x, y, rot, sx, sy) = pose_at(layer, fr % length, length)
            if key.symbol:
                k = Key(0, x=x, y=y, rot=rot, sx=sx, sy=sy)
                child = by_name[key.symbol]
                clen = FRAMES if child.name == "Character" else 1
                draw_sym(child, mat_mul(m, matrix(k)), fr, clen)
            for sh in key.shapes:
                over = Image.new("RGBA", img.size, (0, 0, 0, 0))
                dr = ImageDraw.Draw(over)
                for path in sh.paths:
                    pts = flatten(path, m, scale)
                    if sh.fill:
                        r, g, b = ImageColor.getrgb(sh.fill)
                        dr.polygon(pts, fill=(r, g, b, int(255 * sh.alpha)))
                    if sh.stroke:
                        r, g, b = ImageColor.getrgb(sh.stroke)
                        w = max(1, int(round(sh.weight * scale * math.sqrt(abs(m[0]*m[3] - m[1]*m[2])))))
                        dr.line(pts, fill=(r, g, b, 255), width=w, joint="curve")
                        for q in (pts[0], pts[-1]):
                            dr.ellipse([q[0]-w/2, q[1]-w/2, q[0]+w/2, q[1]+w/2], fill=(r, g, b, 255))
                img.alpha_composite(over)
    draw_sym(main, (1, 0, 0, 1, 0, 0), frame, FRAMES)
    return img.resize((W, H), Image.LANCZOS).convert("RGB")

def main():
    scene, symbols = build()
    xfl_dir = os.path.join(HERE, "Sprout_XFL")
    write_xfl(scene, symbols, xfl_dir)
    write_fla(xfl_dir, os.path.join(HERE, "Sprout.fla"))
    prev = os.path.join(HERE, "preview"); os.makedirs(prev, exist_ok=True)
    frames = [render(scene, symbols, f) for f in range(FRAMES - 1)]   # skip duplicate last frame
    frames[0].save(os.path.join(prev, "sprout_preview.gif"), save_all=True, append_images=frames[1:],
                   duration=int(1000 / FPS), loop=0)
    frames[6].save(os.path.join(prev, "frame_07_top_of_hop.png"))
    print("done:", xfl_dir)

if __name__ == "__main__":
    main()
