import skia, math
FONT_DIR = "/tmp/claude-0/s/700125541660/scratchpad/fonts"
FONT_FILES = {
 "Anton-Regular": FONT_DIR + "/Anton-Regular.ttf",
 "Inter-Regular": "/usr/share/fonts/opentype/inter/Inter-Regular.otf",
 "Inter-Medium": "/usr/share/fonts/opentype/inter/Inter-Medium.otf",
 "Inter-SemiBold": "/usr/share/fonts/opentype/inter/Inter-SemiBold.otf",
 "Inter-Bold": "/usr/share/fonts/opentype/inter/Inter-Bold.otf",
 "Inter-ExtraBold": "/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf",
 "Inter-Black": "/usr/share/fonts/opentype/inter/Inter-Black.otf",
}
_tf = {}
def typeface(name):
    if name not in _tf: _tf[name] = skia.Typeface.MakeFromFile(FONT_FILES[name])
    return _tf[name]

def measure(text, font, size, tracking=0):
    """glyph ids, x positions (baseline origin at x=0), ink box (l,t,r,b), cap height"""
    f = skia.Font(typeface(font), size)
    f.setSubpixel(True); f.setEdging(skia.Font.Edging.kAntiAlias)
    glyphs = f.textToGlyphs(text)
    widths = f.getWidths(glyphs)
    bounds = f.getBounds(glyphs)
    tr = tracking * size / 1000.0
    xs = []; x = 0.0
    L = T = 1e9; R = B = -1e9
    for g, w, b in zip(glyphs, widths, bounds):
        xs.append(x)
        if b.width() > 0:
            L = min(L, x + b.left()); R = max(R, x + b.right()); T = min(T, b.top()); B = max(B, b.bottom())
        x += w + tr
    cap = f.getMetrics().fCapHeight
    return dict(font=f, glyphs=glyphs, xs=xs, ink=(L, T, R, B), cap=cap, adv=x - tr)

# ---------- keyframe evaluation ----------
def _bez(u, x1, x2):
    # cubic bezier with P0=(0,0) P1=(x1,0) P2=(x2,1) P3=(1,1); solve x(s)=u -> y(s)
    lo, hi = 0.0, 1.0
    s = u
    for _ in range(40):
        x = 3*(1-s)**2*s*x1 + 3*(1-s)*s*s*x2 + s**3
        if abs(x-u) < 1e-6: break
        if x < u: lo = s
        else: hi = s
        s = (lo+hi)/2
    return 3*(1-s)*s*s + s**3

def val(p, t):
    if not (isinstance(p, dict) and "k" in p): return p
    ks = p["k"]
    if t <= ks[0][0]: return ks[0][1]
    if t >= ks[-1][0]: return ks[-1][1]
    for a, b in zip(ks, ks[1:]):
        if a[0] <= t <= b[0]:
            u = (t - a[0]) / (b[0] - a[0]) if b[0] > a[0] else 1
            o, i = a[3], b[2]
            if o is None or i is None: e = u
            else: e = _bez(u, o/100.0, 1 - i/100.0)
            va, vb = a[1], b[1]
            if isinstance(va, (list, tuple)):
                return [x + (y - x)*e for x, y in zip(va, vb)]
            return va + (vb - va)*e
    return ks[-1][1]

def hex2rgb(h):
    h = h.lstrip("#"); return [int(h[i:i+2], 16)/255.0 for i in (0, 2, 4)]
