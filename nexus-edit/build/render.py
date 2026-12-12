"""Preview renderer: draws edit_spec.json frame by frame (same layers and
keyframes as the After Effects build) and encodes the MP4.

usage: python3 render.py FOOTAGE.mp4 OUT.mp4 [--from N --to N] [--workers 4]
"""
import argparse
import json
import math
import os
import subprocess
import sys
from functools import lru_cache
from multiprocessing import Process

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import FPS, W, H, font, hex2rgb, value_at  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
SPEC = json.load(open(os.path.join(HERE, "edit_spec.json")))
COMPS = SPEC["comps"]
SS = 3  # shape supersampling


# ---------------------------------------------------------------- rasters
def _rgba(hexc, a=255):
    return hexc and (*hex2rgb(hexc), int(a))


@lru_cache(maxsize=4096)
def text_raster(text, fname, size, color, tracking, just, nvis):
    """Return (img, ox, oy, ink_l, ink_r). Layer origin: baseline; x=0 at the
    advance centre (just c) or line start (just l), like AE point text."""
    f = font(fname, size)
    trk = tracking * size / 1000.0
    adv = [f.getlength(ch) + trk for ch in text]
    total = sum(adv) - (trk if text else 0)
    x0 = -total / 2.0 if just == "c" else 0.0
    asc, desc = f.getmetrics()
    pad = 8
    xs, x = [], x0
    for a in adv:
        xs.append(x)
        x += a
    l = int(math.floor(x0)) - pad - size // 2
    r = int(math.ceil(x0 + total)) + pad + size // 2
    t, b = -asc - pad, desc + pad
    img = Image.new("RGBA", (r - l, b - t), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    col = _rgba(color)
    if tracking:
        for ch, cx in list(zip(text, xs))[:nvis]:
            d.text((cx - l, -t), ch, font=f, fill=col, anchor="ls")
    else:
        d.text((x0 - l, -t), text[:nvis], font=f, fill=col, anchor="ls")
    # ink extents of the FULL text (anchor uses the final text, as in AE)
    full = Image.new("L", img.size, 0)
    fd = ImageDraw.Draw(full)
    if tracking:
        for ch, cx in zip(text, xs):
            fd.text((cx - l, -t), ch, font=f, fill=255, anchor="ls")
    else:
        fd.text((x0 - l, -t), text, font=f, fill=255, anchor="ls")
    bb = full.getbbox() or (0, 0, 1, 1)
    return img, l, t, bb[0] + l, bb[2] + l


def shape_points_trim(pts, pct):
    if pct >= 100:
        return pts
    segs = [math.dist(a, b) for a, b in zip(pts, pts[1:])]
    total = sum(segs)
    goal = total * max(0.0, pct) / 100.0
    out = [pts[0]]
    acc = 0.0
    for (a, b), s in zip(zip(pts, pts[1:]), segs):
        if acc + s >= goal:
            f = (goal - acc) / s if s else 0
            out.append((a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f))
            return out
        out.append(b)
        acc += s
    return out


def shape_raster(L, t):
    kind = L["kind"]
    sw = L.get("sw") or 0
    pad = int(sw) + 6
    if kind in ("rect", "ellipse"):
        w, h = L["size"]
        l, tp, r, b = -w / 2 - pad, -h / 2 - pad, w / 2 + pad, h / 2 + pad
    else:
        xs = [p[0] for p in L["pts"]]
        ys = [p[1] for p in L["pts"]]
        l, tp, r, b = min(xs) - pad, min(ys) - pad, max(xs) + pad, max(ys) + pad
    l, tp = math.floor(l), math.floor(tp)
    r, b = math.ceil(r), math.ceil(b)
    img = Image.new("RGBA", ((r - l) * SS, (b - tp) * SS), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    P = lambda x, y: ((x - l) * SS, (y - tp) * SS)
    fill = _rgba(L.get("fill"), 255 * L.get("fill_op", 100) / 100.0) if L.get("fill") else None
    stroke = _rgba(L.get("stroke")) if L.get("stroke") and sw else None
    if kind == "rect":
        w, h = L["size"]
        box = [P(-w / 2, -h / 2), P(w / 2, h / 2)]
        rad = min(L.get("round", 0), w / 2, h / 2) * SS
        if fill:
            d.rounded_rectangle(box, radius=rad, fill=fill)
        if stroke:
            o = sw / 2 * SS
            box2 = [(box[0][0] - o, box[0][1] - o), (box[1][0] + o, box[1][1] + o)]
            d.rounded_rectangle(box2, radius=rad + o, outline=stroke, width=int(sw * SS))
    elif kind == "ellipse":
        w, h = L["size"]
        box = [P(-w / 2, -h / 2), P(w / 2, h / 2)]
        if fill:
            d.ellipse(box, fill=fill)
        if stroke:
            o = sw / 2 * SS
            d.ellipse([(box[0][0] - o, box[0][1] - o), (box[1][0] + o, box[1][1] + o)],
                      outline=stroke, width=int(sw * SS))
    else:
        pts = [tuple(p) for p in L["pts"]]
        if L.get("closed") and fill:
            d.polygon([P(*p) for p in pts], fill=fill)
        if stroke:
            trim = value_at(L["trim"], t) if L.get("trim") is not None else 100
            if trim > 0.01:
                pp = shape_points_trim(pts + ([pts[0]] if L.get("closed") else []), trim)
                sp = [P(*p) for p in pp]
                wd = int(sw * SS)
                if len(sp) > 1:
                    d.line(sp, fill=stroke, width=wd, joint="curve")
                for (x, y) in (sp[0], sp[-1]):
                    d.ellipse([x - wd / 2, y - wd / 2, x + wd / 2, y + wd / 2], fill=stroke)
    img = img.resize((r - l, b - tp), Image.LANCZOS)
    return img, l, tp


_static_shape_cache = {}


def get_shape(L, t):
    if L.get("trim") and isinstance(L["trim"], dict):
        return shape_raster(L, t)
    key = id(L)
    if key not in _static_shape_cache:
        _static_shape_cache[key] = shape_raster(L, t)
    return _static_shape_cache[key]


_solid_cache = {}


def get_solid(L):
    key = id(L)
    if key not in _solid_cache:
        w, h = L["w"], L["h"]
        rp = L.get("ramp")
        if rp:
            yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
            sx, sy = rp["start"]
            ex, ey = rp["end"]
            rad = math.hypot(ex - sx, ey - sy)
            f = np.clip(np.hypot(xx - sx, yy - sy) / rad, 0, 1)[..., None]
            c0 = np.array(hex2rgb(rp["c0"]), np.float32)
            c1 = np.array(hex2rgb(rp["c1"]), np.float32)
            rgb = c0 + (c1 - c0) * f
            rgb += np.random.default_rng(1).uniform(-0.8, 0.8, rgb.shape)  # anti-banding
            arr = np.dstack([np.clip(rgb, 0, 255).astype(np.uint8), np.full((h, w), 255, np.uint8)])
            img = Image.fromarray(arr, "RGBA")
        else:
            img = Image.new("RGBA", (w, h), _rgba(L["color"]))
        _solid_cache[key] = img
    return _solid_cache[key], 0, 0


# ---------------------------------------------------------------- effects
def blur_img(img, amount, repeat_edges=False):
    if amount <= 0.3:
        return img
    rad = amount * 0.45
    pm = img.convert("RGBa")
    if repeat_edges:
        return pm.filter(ImageFilter.GaussianBlur(rad)).convert("RGBA")
    return pm.filter(ImageFilter.GaussianBlur(rad)).convert("RGBA")


def glow_img(img, radius, exposure):
    a = np.asarray(img.convert("RGBa")).astype(np.float32)
    pm = img.convert("RGBa")
    acc = np.zeros_like(a)
    for frac, wgt in ((0.12, 0.55), (0.35, 0.35), (1.0, 0.25)):
        acc += np.asarray(pm.filter(ImageFilter.GaussianBlur(radius * frac * 0.5))).astype(np.float32) * wgt
    g = acc * exposure * 1.6
    out = a.copy()
    out[..., :3] = a[..., :3] + g[..., :3]
    out[..., 3] = np.maximum(a[..., 3], np.minimum(255, g[..., 3]))
    out[..., :3] = np.minimum(out[..., :3], out[..., 3:4])
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGBa").convert("RGBA")


def pad_img(img, ox, oy, p):
    if p <= 0:
        return img, ox, oy
    n = Image.new("RGBA", (img.width + 2 * p, img.height + 2 * p), (0, 0, 0, 0))
    n.paste(img, (p, p))
    return n, ox - p, oy - p


# ---------------------------------------------------------------- compositing
def as_xy(v):
    return (v, v) if not isinstance(v, (list, tuple)) else (v[0], v[1])


def layer_raster(L, t, ctx):
    ty = L["type"]
    if ty == "text":
        if L.get("counter"):
            c = L["counter"]
            v = int(round(value_at(c["k"], t)))
            shown = c["prefix"] + "{:,}".format(v) + c["suffix"]
            final = c["prefix"] + "{:,}".format(int(c["final"])) + c["suffix"]
        else:
            shown = final = L["text"]
        nvis = len(shown)
        if L.get("reveal") is not None:
            nvis = int(math.floor(len(shown) * value_at(L["reveal"], t) / 100.0 + 1e-6))
        img, ox, oy, _, _ = text_raster(shown, L["font"], L["size"], L["color"], L["tracking"], L["just"], nvis)
        _, _, _, il, ir = text_raster(final, L["font"], L["size"], L["color"], L["tracking"], L["just"], len(final))
        anchor = ((il + ir) / 2.0 if L["just"] == "c" else il, L["ay"])
        return img, ox, oy, anchor
    if ty == "shape":
        img, ox, oy = get_shape(L, t)
        return img, ox, oy, None
    if ty == "solid":
        img, ox, oy = get_solid(L)
        return img, ox, oy, None
    if ty == "footage":
        return ctx["frame"], 0, 0, None
    if ty == "precomp":
        sub = COMPS[L["comp"]]
        return render_comp(sub, t - L["start"], ctx), 0, 0, None
    return None, 0, 0, None


def composite(dst, L, t, ctx):
    if L["type"] == "audio":
        return
    if not (L["in"] - 1e-6 <= t < L["out"] - 1e-6):
        return
    tr = L["tr"]
    op = value_at(tr["opacity"], t)
    if op <= 0.2:
        return
    sx, sy = as_xy(value_at(tr["scale"], t))
    if abs(sx) < 0.05 or abs(sy) < 0.05:
        return
    img, ox, oy, auto_anchor = layer_raster(L, t, ctx)
    if img is None:
        return
    anchor = tr["anchor"] if tr.get("anchor") is not None else auto_anchor
    px, py = value_at(tr["position"], t)
    rot = math.radians(value_at(tr["rotation"], t) or 0)
    fx = L.get("fx", {})
    rep = L.get("repeat_edges", False)
    b = value_at(fx["blur"], t) if fx.get("blur") is not None else 0
    g = fx.get("glow")
    if (b > 0.3 or g) and not rep:
        img, ox, oy = pad_img(img, ox, oy, int(b * 1.4 + (g["radius"] * 0.9 if g else 0)) + 2)
    if b > 0.3:
        img = blur_img(img, b, rep)
    if g:
        img = glow_img(img, g["radius"], g["exposure"])

    # layer point -> comp: P + R*S*(X - A)
    c, s = math.cos(rot), math.sin(rot)
    a11, a12 = c * sx / 100, -s * sy / 100
    a21, a22 = s * sx / 100, c * sy / 100
    ax, ay = anchor
    corners = []
    for u, v in ((0, 0), (img.width, 0), (0, img.height), (img.width, img.height)):
        X, Y = u + ox - ax, v + oy - ay
        corners.append((px + a11 * X + a12 * Y, py + a21 * X + a22 * Y))
    bx0 = max(0, int(math.floor(min(p[0] for p in corners))))
    by0 = max(0, int(math.floor(min(p[1] for p in corners))))
    bx1 = min(dst.width, int(math.ceil(max(p[0] for p in corners))))
    by1 = min(dst.height, int(math.ceil(max(p[1] for p in corners))))
    if bx1 <= bx0 or by1 <= by0:
        return
    ident = abs(a11 - 1) < 1e-6 and abs(a22 - 1) < 1e-6 and abs(a12) < 1e-9 and abs(a21) < 1e-9
    offx, offy = px - ax + ox, py - ay + oy
    if ident and abs(offx - round(offx)) < 1e-3 and abs(offy - round(offy)) < 1e-3:
        src = img.crop((bx0 - int(round(offx)), by0 - int(round(offy)),
                        bx1 - int(round(offx)), by1 - int(round(offy))))
    else:
        det = a11 * a22 - a12 * a21
        i11, i12, i21, i22 = a22 / det, -a12 / det, -a21 / det, a11 / det
        # out (x,y) -> comp (x+bx0, y+by0) -> layer X -> raster (X + A - o)
        cx0, cy0 = bx0 - px, by0 - py
        data = (i11, i12, i11 * cx0 + i12 * cy0 + ax - ox,
                i21, i22, i21 * cx0 + i22 * cy0 + ay - oy)
        src = img.convert("RGBa").transform((bx1 - bx0, by1 - by0), Image.AFFINE, data,
                                            resample=Image.BICUBIC).convert("RGBA")
    if op < 99.8:
        a = src.getchannel("A").point(lambda v: int(v * op / 100.0 + 0.5))
        src.putalpha(a)
    dst.alpha_composite(src, dest=(bx0, by0))


def render_comp(cm, t, ctx, bg=None):
    dst = Image.new("RGBA", (cm["w"], cm["h"]), bg or (0, 0, 0, 0))
    for L in reversed(cm["layers"]):
        composite(dst, L, t, ctx)
    return dst


# ---------------------------------------------------------------- driver
def frames_from(footage, n0):
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", footage, "-vf", "fps=30,format=rgb24",
                          "-f", "rawvideo", "-"], stdout=subprocess.PIPE)
    fw, fh = 720, 1280
    n = 0
    last = None
    while True:
        buf = p.stdout.read(fw * fh * 3)
        if len(buf) < fw * fh * 3:
            break
        if n >= n0:
            last = Image.frombuffer("RGB", (fw, fh), buf, "raw", "RGB", 0, 1).convert("RGBA")
            yield last
        n += 1
    while True:  # hold last frame if the audio runs longer
        yield last


def worker(footage, out, n0, n1):
    main = COMPS[SPEC["main"]]
    bg = (*hex2rgb(SPEC["bg"]), 255)
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
                            "-s", "%dx%d" % (W, H), "-r", str(FPS), "-i", "-", "-c:v", "libx264",
                            "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", out],
                           stdin=subprocess.PIPE)
    src = frames_from(footage, n0)
    for n in range(n0, n1):
        ctx = {"frame": next(src)}
        img = render_comp(main, n / FPS, ctx, bg)
        enc.stdin.write(img.convert("RGB").tobytes())
        if n % 150 == 0:
            print("frame", n, flush=True)
    enc.stdin.close()
    enc.wait()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("footage")
    ap.add_argument("out")
    ap.add_argument("--from", dest="f0", type=int, default=0)
    ap.add_argument("--to", dest="f1", type=int, default=int(round(SPEC["dur"] * FPS)))
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--still", type=int, default=None)
    a = ap.parse_args()
    if a.still is not None:
        src = frames_from(a.footage, a.still)
        img = render_comp(COMPS[SPEC["main"]], a.still / FPS, {"frame": next(src)},
                          (*hex2rgb(SPEC["bg"]), 255))
        img.convert("RGB").save(a.out)
        return
    tmp = a.out + ".parts"
    os.makedirs(tmp, exist_ok=True)
    n = a.f1 - a.f0
    step = math.ceil(n / a.workers)
    procs, parts = [], []
    for i in range(a.workers):
        s, e = a.f0 + i * step, min(a.f1, a.f0 + (i + 1) * step)
        if s >= e:
            break
        part = os.path.join(tmp, "p%02d.mp4" % i)
        parts.append(part)
        pr = Process(target=worker, args=(a.footage, part, s, e))
        pr.start()
        procs.append(pr)
    for pr in procs:
        pr.join()
    lst = os.path.join(tmp, "list.txt")
    open(lst, "w").write("".join("file '%s'\n" % p for p in parts))
    t0 = a.f0 / FPS
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst,
                    "-ss", str(t0), "-t", str(n / FPS), "-i", a.footage,
                    "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                    "-movflags", "+faststart", "-t", str(n / FPS), a.out], check=True)
    print("wrote", a.out)


if __name__ == "__main__":
    main()
