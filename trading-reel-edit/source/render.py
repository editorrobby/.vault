"""Renders spec.json + footage frames to video (mirrors AE layer semantics)."""
import json, sys, math, subprocess
import numpy as np, cv2, skia
from common import measure, val, hex2rgb

spec = json.load(open(sys.argv[1]))
RAW = sys.argv[2]           # raw bgr24 frames of the footage
OUT = sys.argv[3]
FLIST = [int(x) for x in sys.argv[4].split(",")] if "," in sys.argv[4] else None
F0, F1 = (0, 0) if FLIST else (int(sys.argv[4]), int(sys.argv[5]))
PREVIEW = len(sys.argv) > 6 and sys.argv[6] == "png"
W, H, FPS = spec["w"], spec["h"], spec["fps"]
FW, FH = spec["footage"]["w"], spec["footage"]["h"]
comps = {c["name"]: c for c in spec["comps"]}
frames = np.memmap(RAW, dtype=np.uint8, mode="r").reshape(-1, FH, FW, 3)
EPS = 1e-4

def col(c, a=1.0):
    r, g, b = hex2rgb(c) if isinstance(c, str) else c[:3]
    return skia.Color4f(r, g, b, a)

# ---------- caches
_text = {}
def text_layout(L):
    key = id(L)
    if key not in _text:
        m = measure(L["text"], L["font"], L["size"], L["tracking"])
        l, t, r, b = m["ink"]
        fx = {"center": 0.5, "left": 0.0, "right": 1.0}[L["align"]]
        ax = l + (r - l) * fx
        blob = skia.TextBlob.MakeFromPosTextH(L["text"], m["xs"], 0, m["font"])
        _text[key] = (blob, (ax, L["ay"]))
    return _text[key]

def build_path(it):
    p = skia.Path()
    if it["kind"] == "rect":
        w, h = it["size"]; x, y = it["pos"]
        r = min(it["r"], w / 2, h / 2)
        p.addRRect(skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(x - w / 2, y - h / 2, w, h), r, r))
    elif it["kind"] == "ellipse":
        w, h = it["size"]; x, y = it["pos"]
        p.addOval(skia.Rect.MakeXYWH(x - w / 2, y - h / 2, w, h))
    else:
        v, ti, to = it["verts"], it["it"], it["ot"]
        p.moveTo(*v[0])
        n = len(v)
        segs = n if it["closed"] else n - 1
        for i in range(segs):
            a, b = v[i], v[(i + 1) % n]
            c1 = (a[0] + to[i][0], a[1] + to[i][1]); c2 = (b[0] + ti[(i + 1) % n][0], b[1] + ti[(i + 1) % n][1])
            if c1 == tuple(a) and c2 == tuple(b): p.lineTo(*b)
            else: p.cubicTo(*c1, *c2, *b)
        if it["closed"]: p.close()
    return p

def trimmed(p, s, e):
    if s <= 0 and e >= 100: return p
    if e <= s: return None
    pm = skia.PathMeasure(p, False)
    Lp = pm.getLength()
    d = skia.Path()
    pm.getSegment(Lp * s / 100, Lp * e / 100, d, True)
    return d

def local_matrix(L, t):
    tf = L["tf"]
    a = text_layout(L)[1] if L["type"] == "text" else val(tf["anchor"], t)
    p = val(tf["position"], t); s = val(tf["scale"], t); r = val(tf["rotation"], t)
    m = skia.Matrix.Translate(p[0], p[1])
    m.preRotate(r)
    m.preScale(s[0] / 100, s[1] / 100)
    m.preTranslate(-a[0], -a[1])
    return m

def world_matrix(L, t, byname):
    m = local_matrix(L, t)
    if L.get("parent"):
        pm = world_matrix(byname[L["parent"]], t, byname)
        return skia.Matrix.Concat(pm, m)
    return m

def effect(L, typ):
    for e in L["effects"]:
        if e["type"] == typ: return e
    return None

def layer_paint(L, t, opacity):
    paint = skia.Paint(Alphaf=opacity)
    flt = None
    b = effect(L, "blur")
    if b:
        bv = val(b["v"], t)
        if bv > 0.05: flt = skia.ImageFilters.Blur(bv * 0.5, bv * 0.5)
    sh = effect(L, "shadow")
    if sh:
        flt = skia.ImageFilters.DropShadow(0, sh["distance"], sh["softness"] / 3, sh["softness"] / 3,
                                           skia.Color4f(0, 0, 0, sh["opacity"] / 100).toColor(), flt)
    if flt: paint.setImageFilter(flt)
    return paint

def draw_content(L, t, canvas):
    if L["type"] == "text":
        blob, _ = text_layout(L)
        canvas.drawTextBlob(blob, 0, 0, skia.Paint(Color4f=col(L["color"]), AntiAlias=True))
    elif L["type"] == "shape":
        for it in L["items"]:
            p = build_path(it)
            if it.get("trim"):
                p = trimmed(p, val(it["trim"]["start"], t), val(it["trim"]["end"], t))
                if p is None: continue
            if it.get("fill"):
                fc = val(it["fill"]["color"], t)
                canvas.drawPath(p, skia.Paint(Color4f=col(fc, it["fill"]["opacity"] / 100), AntiAlias=True))
            if it.get("stroke"):
                st = it["stroke"]
                canvas.drawPath(p, skia.Paint(Color4f=col(st["color"], st["opacity"] / 100), AntiAlias=True,
                                              Style=skia.Paint.kStroke_Style, StrokeWidth=st["width"],
                                              StrokeCap=skia.Paint.kRound_Cap, StrokeJoin=skia.Paint.kRound_Join))

def add_glow(A, src, amount):
    """Deep-Glow-ish bloom: blurred copy of the layer added on top (kept subtle)."""
    sm = cv2.resize(src, (W // 4, H // 4), interpolation=cv2.INTER_AREA).astype(np.float32)
    g = 0.6 * cv2.GaussianBlur(sm, (0, 0), 4) + 0.55 * cv2.GaussianBlur(sm, (0, 0), 14)
    g = cv2.resize(g, (W, H), interpolation=cv2.INTER_LINEAR) * (amount * 1.5)
    out = A.astype(np.float32)
    out[..., :3] += g[..., :3]
    out[..., 3] += g[..., 3] * 0.8
    np.clip(out, 0, 255, out=out)
    A[...] = out.astype(np.uint8)

_vig = None
def vignette(amount, feather):
    global _vig
    if _vig is None:
        m = np.zeros((H, W), np.float32)
        cv2.ellipse(m, (W // 2, int(H * 0.47)), (int(W * 0.62), int(H * 0.5)), 0, 0, 360, 1.0, -1)
        m = cv2.GaussianBlur(m, (0, 0), feather / 2.5)
        a = ((1 - m) * amount / 100 * 255).astype(np.uint8)
        arr = np.zeros((H, W, 4), np.uint8); arr[..., 3] = a
        _vig = skia.Image.fromarray(arr, colorType=skia.ColorType.kRGBA_8888_ColorType, alphaType=skia.AlphaType.kPremul_AlphaType)
    return _vig

def active(L, t): return L["in"] - EPS <= t < L["out"] - EPS

def render_comp(c, t, A=None):
    if A is None: A = np.zeros((H, W, 4), np.uint8)
    surf = skia.Surface(A, colorType=skia.ColorType.kRGBA_8888_ColorType, alphaType=skia.AlphaType.kPremul_AlphaType)
    canvas = surf.getCanvas()
    byname = {L["name"]: L for L in c["layers"]}
    for L in c["layers"]:
        if not active(L, t): continue
        op = val(L["tf"]["opacity"], t) / 100
        if L["type"] == "audio" or op <= 0.001: continue
        if L["type"] == "footage":
            n = min(int(round(t * FPS)), frames.shape[0] - 1)
            fr = np.asarray(frames[n])
            s = val(L["tf"]["scale"], t); p = val(L["tf"]["position"], t); a = val(L["tf"]["anchor"], t)
            sx, sy = s[0] / 100, s[1] / 100
            M = np.float32([[sx, 0, p[0] - sx * a[0]], [0, sy, p[1] - sy * a[1]]])
            b = effect(L, "blur")
            if b and val(b["v"], t) > 0.05:  # effect lives in layer space (before scaling)
                fr = cv2.GaussianBlur(fr, (0, 0), val(b["v"], t) * 0.5, borderType=cv2.BORDER_REPLICATE)
            img = cv2.warpAffine(fr, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
            canvas.flush()
            A[..., 0] = img[..., 2]; A[..., 1] = img[..., 1]; A[..., 2] = img[..., 0]; A[..., 3] = 255
            continue
        if L["type"] == "vignette":
            canvas.drawImage(vignette(L["amount"], L["feather"]), 0, 0, skia.SamplingOptions(), skia.Paint(Alphaf=op)); continue
        if L["type"] == "solid":
            canvas.drawRect(skia.Rect.MakeWH(W, H), skia.Paint(Color4f=col(L["color"], op))); continue
        M = world_matrix(L, t, byname)
        glow = effect(L, "glow")
        if L["type"] == "precomp":
            sub = comps[L["comp"]]
            img_arr = render_comp(sub, t - L["in"])
            img = skia.Image.fromarray(img_arr, colorType=skia.ColorType.kRGBA_8888_ColorType, alphaType=skia.AlphaType.kPremul_AlphaType)
            canvas.save(); canvas.concat(M)
            canvas.drawImage(img, 0, 0, skia.SamplingOptions(skia.FilterMode.kLinear), layer_paint(L, t, op))
            canvas.restore()
            continue
        if glow:
            G = np.zeros((H, W, 4), np.uint8)
            gs = skia.Surface(G, colorType=skia.ColorType.kRGBA_8888_ColorType, alphaType=skia.AlphaType.kPremul_AlphaType)
            gc = gs.getCanvas()
            gc.saveLayer(None, layer_paint(L, t, op)); gc.concat(M); draw_content(L, t, gc); gc.restore()
            gs.flushAndSubmit()
            gimg = skia.Image.fromarray(G, colorType=skia.ColorType.kRGBA_8888_ColorType, alphaType=skia.AlphaType.kPremul_AlphaType)
            canvas.drawImage(gimg, 0, 0)
            canvas.flush()
            add_glow(A, G, glow["amount"])
            continue
        canvas.saveLayer(None, layer_paint(L, t, op))
        canvas.concat(M)
        draw_content(L, t, canvas)
        canvas.restore()
    canvas.flush()
    return A

main = comps[spec["main"]]
if PREVIEW:
    for n in (FLIST or range(F0, F1)):
        A = render_comp(main, n / FPS)
        cv2.imwrite(f"{OUT}_{n:04d}.png", cv2.cvtColor(A, cv2.COLOR_RGBA2BGR))
    sys.exit()
ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{W}x{H}", "-r", str(FPS),
                       "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p", OUT], stdin=subprocess.PIPE)
for n in range(F0, F1):
    A = render_comp(main, n / FPS)
    ff.stdin.write(A.tobytes())
ff.stdin.close(); ff.wait()
