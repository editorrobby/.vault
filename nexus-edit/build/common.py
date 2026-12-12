"""Shared helpers: fonts, colours, keyframe easing, text metrics.

The same keyframe/ease model is used by the Python preview renderer and the
After Effects script exporter, so the preview matches the AE project.
"""
import os
from functools import lru_cache
from PIL import ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
FONT_DIR = os.path.join(HERE, "..", "fonts")

# PostScript names (what After Effects uses) -> file
FONTS = {
    "Inter-Medium": "Inter-Medium.ttf",
    "Inter-SemiBold": "Inter-SemiBold.ttf",
    "Inter-Bold": "Inter-Bold.ttf",
    "Inter-ExtraBold": "Inter-ExtraBold.ttf",
    "Montserrat-BlackItalic": "Montserrat-BlackItalic.ttf",
    "Montserrat-ExtraBoldItalic": "Montserrat-ExtraBoldItalic.ttf",
    "Montserrat-Bold": "Montserrat-Bold.ttf",
}

FPS = 30
W, H = 1080, 1920


@lru_cache(maxsize=None)
def font(name, size):
    return ImageFont.truetype(os.path.join(FONT_DIR, FONTS[name]), int(round(size)))


def hex2rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


# ---------------------------------------------------------------- easing
# An ease is (out_influence_of_key_A, in_influence_of_key_B) in percent, with
# speed 0 on both keys -> exactly AE's "Easy Ease" family. None = linear.
SNAP = (12, 88)      # quick start, long soft settle (pop-ins)
SMOOTH = (55, 55)    # ease in-out (slow pushes)
ACCEL = (70, 12)     # speeds up into the cut (zoom-through outs)
LINEAR = None


def _bez(p1, p2, s):
    return 3 * (1 - s) ** 2 * s * p1 + 3 * (1 - s) * s * s * p2 + s ** 3


def ease_progress(x, ease):
    if ease is None:
        return x
    x1, x2 = ease[0] / 100.0, 1 - ease[1] / 100.0
    lo, hi = 0.0, 1.0
    for _ in range(40):
        mid = (lo + hi) / 2
        if _bez(x1, x2, mid) < x:
            lo = mid
        else:
            hi = mid
    s = (lo + hi) / 2
    return _bez(0.0, 1.0, s)


def K(*pairs, e=SNAP):
    """Keyframed property: K((t0, v0), (t1, v1), ..., e=ease)."""
    return {"k": [[float(t), v] for t, v in pairs], "e": e}


def seg_ease(e, i):
    """e is one ease for every segment, or a list with one ease per segment."""
    if isinstance(e, (list, tuple)) and e and (e[0] is None or isinstance(e[0], (list, tuple))):
        return e[min(i, len(e) - 1)]
    return e


def is_k(p):
    return isinstance(p, dict) and "k" in p


def lerp(a, b, f):
    if isinstance(a, (list, tuple)):
        return [x + (y - x) * f for x, y in zip(a, b)]
    return a + (b - a) * f


def value_at(p, t):
    if not is_k(p):
        return p
    ks = p["k"]
    if t <= ks[0][0]:
        return ks[0][1]
    if t >= ks[-1][0]:
        return ks[-1][1]
    for i, ((t0, v0), (t1, v1)) in enumerate(zip(ks, ks[1:])):
        if t0 <= t <= t1:
            f = (t - t0) / (t1 - t0) if t1 > t0 else 1
            return lerp(v0, v1, ease_progress(f, seg_ease(p["e"], i)))
    return ks[-1][1]


def shift(p, dt):
    if not is_k(p):
        return p
    return {"k": [[t + dt, v] for t, v in p["k"]], "e": p["e"]}


# ---------------------------------------------------------------- text
def text_ink_box(text, fname, size, tracking=0):
    """Ink bbox of the text drawn with baseline at y=0 and x=0 at the left."""
    f = font(fname, size)
    if not tracking:
        return f.getbbox(text, anchor="ls")
    x = 0
    l = t = 1e9
    r = b = -1e9
    for ch in text:
        bb = f.getbbox(ch, anchor="ls")
        if bb[2] > bb[0]:
            l, t, r, b = min(l, x + bb[0]), min(t, bb[1]), max(r, x + bb[2]), max(b, bb[3])
        x += f.getlength(ch) + tracking * size / 1000.0
    return (l, t, r, b)


def cap_height(fname, size):
    bb = font(fname, size).getbbox("H", anchor="ls")
    return -bb[1]


def text_width(text, fname, size, tracking=0):
    l, _, r, _ = text_ink_box(text, fname, size, tracking)
    return r - l


def fit_size(text, fname, size, max_w, tracking=0):
    s = size
    while s > 10 and text_width(text, fname, s, tracking) > max_w:
        s -= 2
    return s
