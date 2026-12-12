"""Tiny After-Effects-like compositor used to render the preview.
The spec (JSON) uses AE semantics: layers bottom->top, transform (anchor, position,
scale %, rotation deg, opacity %), keyframes [[t, value, ease]], precomps, parenting,
text layers with a word-reveal range-selector animator, shape layers, a few effects.
"""
import json, math, functools
import skia

FPS = 30

# ---------------------------------------------------------------- easing
def ease(kind, p):
    p = min(1.0, max(0.0, p))
    if kind == 'out':   # strong ease-out (what a speed-graph "pop" would look like)
        return 1 - (1 - p) ** 4
    if kind == 'in':
        return p ** 3
    if kind == 'io':
        return 4 * p ** 3 if p < .5 else 1 - (-2 * p + 2) ** 3 / 2
    return p

def lerp(a, b, p):
    if isinstance(a, (list, tuple)):
        return [x + (y - x) * p for x, y in zip(a, b)]
    return a + (b - a) * p

def ev(prop, t):
    """Evaluate a static value or {'k': [[t, v, ease], ...]}."""
    if isinstance(prop, dict) and 'k' in prop:
        ks = prop['k']
        if t <= ks[0][0]:
            return ks[0][1]
        for (t0, v0, e0), (t1, v1, _) in zip(ks, ks[1:]):
            if t0 <= t < t1:
                return lerp(v0, v1, ease(e0, (t - t0) / (t1 - t0)))
        return ks[-1][1]
    return prop

def color(hexs, a=1.0):
    h = hexs.lstrip('#')
    r, g, b = int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)
    return skia.Color4f(r / 255, g / 255, b / 255, a)

# ---------------------------------------------------------------- fonts / text metrics
FONTS = {}
def load_fonts(fontmap):
    for k, v in fontmap.items():
        FONTS[k] = skia.Typeface.MakeFromFile(v['file'])

def skfont(key, size):
    f = skia.Font(FONTS[key], size)
    f.setSubpixel(True)
    f.setEdging(skia.Font.Edging.kAntiAlias)
    return f

def layout_text(text, fontkey, size, tracking):
    """Returns words [(word, x_start)], width, (top, bottom) relative to baseline,
    line centred on x=0 (AE centre-justified point text)."""
    f = skfont(fontkey, size)
    trk = tracking / 1000.0 * size
    chars = []
    x = 0.0
    for ch in text:
        g = f.textToGlyphs(ch)
        w = f.getWidths(g)[0] if len(g) else 0
        chars.append((ch, x))
        x += w + trk
    width = x - trk if chars else 0
    glyphs = f.textToGlyphs(text)
    bounds = f.getBounds(glyphs)
    top = min(b.top() for b in bounds) if bounds else 0
    bot = max(b.bottom() for b in bounds) if bounds else 0
    # words
    words = []
    cur = None
    for ch, cx in chars:
        if ch == ' ':
            cur = None
            continue
        if cur is None:
            cur = [ch, cx - width / 2, []]
            words.append(cur)
        else:
            cur[0] += ch
        cur[2].append((ch, cx - width / 2))
    return dict(words=words, width=width, top=top, bottom=bot, font=f)

def text_rect(layer):
    L = layout_text(layer['text'], layer['font'], layer['size'], layer.get('tracking', 0))
    return dict(left=-L['width'] / 2, top=L['top'], width=L['width'], height=L['bottom'] - L['top'])

# ---------------------------------------------------------------- footage
class Footage:
    def __init__(self, pattern, fps):
        self.pattern, self.fps = pattern, fps
    @functools.lru_cache(maxsize=8)
    def frame(self, idx):
        data = skia.Data.MakeFromFileName(self.pattern % idx)
        return skia.Image.MakeFromEncoded(data)

# ---------------------------------------------------------------- renderer
class Renderer:
    def __init__(self, spec, footage):
        self.spec = spec
        self.footage = footage  # id -> Footage
        load_fonts(spec['fonts'])
        self.comps = spec['comps']

    def layer_matrix(self, comp, layer, t):
        tr = layer.get('tr', {})
        a = ev(tr.get('anchor', [0, 0]), t)
        p = ev(tr.get('position', [0, 0]), t)
        s = ev(tr.get('scale', [100, 100]), t)
        r = ev(tr.get('rotation', 0), t)
        m = skia.Matrix()
        m.setTranslate(p[0], p[1])
        m.preRotate(r)
        m.preScale(s[0] / 100, s[1] / 100)
        m.preTranslate(-a[0], -a[1])
        if layer.get('parent'):
            par = next(l for l in comp['layers'] if l['name'] == layer['parent'])
            m = skia.Matrix.Concat(self.layer_matrix(comp, par, t), m)
        return m

    def effect_filter(self, layer, t):
        filt = None
        for fx in layer.get('fx', []):
            k = fx['type']
            if k == 'blur':
                b = ev(fx['blurriness'], t)
                if b > 0.05:
                    sig = b / 2.0
                    filt = skia.ImageFilters.Blur(sig, sig, skia.TileMode.kClamp if fx.get('repeat') else skia.TileMode.kDecal, filt)
            elif k == 'shadow':
                c = color(fx['color'], fx['opacity'] / 100)
                ang = math.radians(fx.get('direction', 180) - 90)
                d = fx.get('distance', 0)
                sig = fx['softness'] / 2.5
                filt = skia.ImageFilters.DropShadow(d * math.cos(ang), d * math.sin(ang), sig, sig, c, filt)
            elif k == 'glow':
                # Deep-Glow-ish: two soft blurred copies under the source
                inten = fx.get('intensity', 0.5)
                rad = fx.get('radius', 40)
                src = filt
                def boosted(sig, k_):
                    cm = [1, 0, 0, 0, 0,
                          0, 1, 0, 0, 0,
                          0, 0, 1, 0, 0,
                          0, 0, 0, k_, 0]
                    return skia.ImageFilters.ColorFilter(skia.ColorFilters.Matrix(cm),
                                                         skia.ImageFilters.Blur(sig, sig, skia.TileMode.kDecal, src))
                filt = skia.ImageFilters.Merge([boosted(rad * .25, inten * 1.2), boosted(rad, inten), src])
        return filt

    def render_comp(self, cid, t, canvas):
        comp = self.comps[cid]
        if comp.get('bg'):
            canvas.clear(color(comp['bg']))
        for layer in comp['layers']:
            if layer.get('enabled', True) is False or layer['type'] == 'null':
                continue
            if not (layer['in'] - 1e-6 <= t < layer['out'] - 1e-6):
                continue
            self.draw_layer(comp, layer, t, canvas)

    def draw_layer(self, comp, layer, t, canvas):
        op = ev(layer.get('tr', {}).get('opacity', 100), t) / 100
        if op <= 0.001:
            return
        M = self.layer_matrix(comp, layer, t)
        filt = self.effect_filter(layer, t)
        canvas.save()
        canvas.concat(M)
        paint = skia.Paint()
        paint.setAlphaf(op)
        if filt is not None:
            paint.setImageFilter(filt)
        canvas.saveLayer(None, paint)
        typ = layer['type']
        if typ == 'footage':
            ft = self.footage[layer['src']]
            st = t - layer['start']           # source time
            idx = int(math.floor(st * ft.fps + 1e-4))
            img = ft.frame(idx)
            canvas.drawImage(img, 0, 0, skia.SamplingOptions(skia.CubicResampler.Mitchell()))
        elif typ == 'solid':
            p = skia.Paint(AntiAlias=True)
            ramp = layer.get('ramp')
            if ramp:
                p.setShader(skia.GradientShader.MakeLinear(
                    [skia.Point(*ramp['start']), skia.Point(*ramp['end'])],
                    [color(ramp['c0']).toColor(), color(ramp['c1']).toColor()]))
            else:
                p.setColor4f(color(layer['color']))
            canvas.drawRect(skia.Rect.MakeWH(layer['w'], layer['h']), p)
        elif typ == 'precomp':
            sub = self.comps[layer['comp']]
            surf = skia.Surface(sub['w'], sub['h'])
            self.render_comp(layer['comp'], t - layer['start'], surf.getCanvas())
            canvas.drawImage(surf.makeImageSnapshot(), 0, 0, skia.SamplingOptions(skia.FilterMode.kLinear))
        elif typ == 'text':
            self.draw_text(layer, t, canvas)
        elif typ == 'shape':
            self.draw_shape(layer, t, canvas)
        canvas.restore()
        canvas.restore()

    def draw_text(self, layer, t, canvas):
        L = layout_text(layer['text'], layer['font'], layer['size'], layer.get('tracking', 0))
        f = L['font']
        col = color(layer['color'])
        words = L['words']
        n = len(words)
        rev = layer.get('reveal')
        for i, (w, wx, chars) in enumerate(words):
            vis, dy, blur = 1.0, 0.0, 0.0
            if rev:
                S = ev(rev['start'], t) / 100.0
                amt = min(1.0, max(0.0, (i + 1) - S * n))  # selected amount of word i
                vis = 1 - amt * (1 - rev.get('opacity', 0) / 100)
                dy = amt * rev.get('offsetY', 0)
                blur = amt * rev.get('blur', 0)
            if vis <= 0.001:
                continue
            p = skia.Paint(AntiAlias=True)
            p.setColor4f(skia.Color4f(col.fR, col.fG, col.fB, vis))
            if blur > 0.2:
                lp = skia.Paint()
                lp.setImageFilter(skia.ImageFilters.Blur(blur / 2, blur / 2))
                canvas.saveLayer(None, lp)
            for ch, cx in chars:
                canvas.drawString(ch, cx, dy, f, p)
            if blur > 0.2:
                canvas.restore()

    def draw_shape(self, layer, t, canvas):
        for g in layer['groups']:
            kind = g['kind']
            path = skia.Path()
            if kind == 'rect':
                w, h = g['size']; x, y = g.get('pos', [0, 0]); r = g.get('round', 0)
                path.addRRect(skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(x - w / 2, y - h / 2, w, h), r, r))
            elif kind == 'ellipse':
                w, h = g['size']; x, y = g.get('pos', [0, 0])
                path.addOval(skia.Rect.MakeXYWH(x - w / 2, y - h / 2, w, h))
            elif kind == 'path':
                pts = g['pts']
                path.moveTo(*pts[0])
                for q in pts[1:]:
                    path.lineTo(*q)
                if g.get('closed'):
                    path.close()
            te = ev(g.get('trimEnd', 100), t)
            if te < 100:
                if te <= 0.01:
                    continue
                pm = skia.PathMeasure(path, False)
                seg = skia.Path()
                length = pm.getLength()
                pm.getSegment(0, length * te / 100, seg, True)
                path = seg
            if g.get('fill'):
                p = skia.Paint(AntiAlias=True)
                p.setColor4f(color(g['fill'], g.get('fillOpacity', 100) / 100))
                canvas.drawPath(path, p)
            if g.get('stroke'):
                p = skia.Paint(AntiAlias=True, Style=skia.Paint.kStroke_Style)
                p.setColor4f(color(g['stroke'], g.get('strokeOpacity', 100) / 100))
                p.setStrokeWidth(g.get('strokeW', 2))
                p.setStrokeCap(skia.Paint.kRound_Cap)
                p.setStrokeJoin(skia.Paint.kRound_Join)
                canvas.drawPath(path, p)

    def render_frame(self, t):
        main = self.comps[self.spec['main']]
        surf = skia.Surface(main['w'], main['h'])
        c = surf.getCanvas()
        c.clear(skia.Color4f(0, 0, 0, 1))
        self.render_comp(self.spec['main'], t, c)
        return surf.makeImageSnapshot()
