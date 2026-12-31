/*  Build_Attorney_Ad.jsx  —  After Effects 2026 (ExtendScript)
    Builds the full, layered project for the attorney ad edit.

    HOW TO RUN
      1. Install the two free fonts first: Inter + Instrument Serif (see README).
      2. After Effects > File > Scripts > Run Script File…  > choose this file.
      3. When asked, select the ORIGINAL footage video.
    Everything is built as real layers: text = live text layers, graphics = shape layers,
    every move = exactly 2 keyframes (Linear) so you can shape the speed graph yourself.
*/
(function () {
/*__DATA__*/

var W = 1080, H = 1920, FPS = 30, DUR = DATA.dur;
var LOG = [];
function log(s) { LOG.push(s); }
var KIT = KeyframeInterpolationType;

// ------------------------------------------------------------------ fonts
var FONT_CACHE = {};
function norm(s) { return String(s).toLowerCase().replace(/[\s\-_]/g, ""); }
function fontPS(family, style) {
    var key = family + "|" + style;
    if (FONT_CACHE[key]) return FONT_CACHE[key];
    var ps = null, nf = norm(family), ns = norm(style), loose = null;
    try {
        var all = app.fonts.allFonts;
        for (var g = 0; g < all.length && !ps; g++) {
            var grp = all[g];
            for (var f = 0; f < grp.length; f++) {
                var fo = grp[f], fam = norm(fo.familyName), sty = norm(fo.styleName);
                if (sty !== ns) continue;
                if (fam === nf) { ps = fo.postScriptName; break; }
                if (!loose && fam.indexOf(nf) === 0 && /\d+pt$/.test(fam)) loose = fo.postScriptName; // "Inter 18pt" static files
            }
        }
    } catch (e) { }
    if (!ps) ps = loose;
    if (!ps) {
        ps = family.replace(/\s/g, "") + "-" + style.replace(/\s/g, "");
        log("Font not found: " + family + " " + style + "  (tried PostScript name " + ps + ")");
    }
    FONT_CACHE[key] = ps;
    return ps;
}

// ------------------------------------------------------------------ keyframes
function same(a, b) {
    if (a instanceof Array) { for (var i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 1e-4) return false; return true; }
    return Math.abs(a - b) < 1e-4;
}
function keys(prop, segs, map) {
    if (!segs || !segs.length) return;
    var i, k;
    for (i = 0; i < segs.length; i++) {
        prop.setValueAtTime(segs[i][0], map ? map(segs[i][2]) : segs[i][2]);
        prop.setValueAtTime(segs[i][1], map ? map(segs[i][3]) : segs[i][3]);
    }
    for (k = 1; k <= prop.numKeys; k++) { try { prop.setInterpolationTypeAtKey(k, KIT.LINEAR, KIT.LINEAR); } catch (e) { } }
    for (i = 0; i < segs.length - 1; i++) {   // a jump between two moves = hold key
        if (!same(segs[i][3], segs[i + 1][2])) {
            try { prop.setInterpolationTypeAtKey(prop.nearestKeyIndex(segs[i][1]), KIT.LINEAR, KIT.HOLD); } catch (e) { }
        }
    }
}
function c4(c) { return [c[0], c[1], c[2], 1]; }

// ------------------------------------------------------------------ effects
function fxAdd(l, mn) { l.property("ADBE Effect Parade").addProperty(mn); var p = l.property("ADBE Effect Parade"); return p.property(p.numProperties); }
function fxLast(l) { var p = l.property("ADBE Effect Parade"); return p.property(p.numProperties); }
function addShadow(l, kind) {
    var e = fxAdd(l, "ADBE Drop Shadow");
    var glow = (kind === "glow" || kind === "textglow");
    e.name = glow ? "Amber Glow (shadow)" : "Soft Shadow";
    e = fxLast(l);
    var sc = 1; try { sc = (e.property(2).value > 100) ? 2.55 : 1; } catch (x) { }
    var cfg = { dark: [[0, 0, 0], 55, 40, 100], glow: [[0.95, 0.65, 0.29], 55, 0, 40], textdark: [[0, 0, 0], 60, 4, 30], textglow: [[0.95, 0.65, 0.29], 50, 0, 80] }[kind];
    try { e.property(1).setValue(c4(cfg[0])); } catch (x) { }
    try { e.property(2).setValue(cfg[1] * sc); } catch (x) { }
    try { e.property(3).setValue(180); } catch (x) { }
    try { e.property(4).setValue(cfg[2]); } catch (x) { }
    try { e.property(5).setValue(cfg[3]); } catch (x) { }
}
var DEEP_GLOW_OK = null;
function addDeepGlow(l) {
    var names = ["Deep Glow 2", "Deep Glow", "PEDG2", "PEDeepGlow2", "PEDG"], e = null;
    for (var i = 0; i < names.length && !e; i++) { try { e = fxAdd(l, names[i]); } catch (x) { e = null; } }
    if (e) {
        DEEP_GLOW_OK = true; e.name = "Deep Glow 2 (subtle)"; e = fxLast(l);
        try { e.property("Radius").setValue(60); } catch (x) { }
        try { e.property("Exposure").setValue(0.35); } catch (x) { }
        return;
    }
    DEEP_GLOW_OK = false;
    e = fxAdd(l, "ADBE Glo2"); e.name = "Glow (Deep Glow 2 not found)"; e = fxLast(l);
    try { e.property("Glow Threshold").setValue(55); } catch (x) { }
    try { e.property("Glow Radius").setValue(40); } catch (x) { }
    try { e.property("Glow Intensity").setValue(0.6); } catch (x) { }
}
function addBlur(l, edge) {
    var e = fxAdd(l, "ADBE Gaussian Blur 2"); e.name = "Blur"; e = fxLast(l);
    if (edge) { try { e.property(3).setValue(1); } catch (x) { } }
    return e.property(1);
}

// ------------------------------------------------------------------ shapes
function shapeLayer(comp, name) {
    var l = comp.layers.addShape(); l.name = name;
    var t = l.property("ADBE Transform Group");
    t.property("ADBE Anchor Point").setValue([0, 0]); t.property("ADBE Position").setValue([0, 0]);
    return l;
}
function root(l) { return l.property("ADBE Root Vectors Group"); }
function grpN(l, n) { return root(l).property(n).property("ADBE Vectors Group"); }
function newGroup(l, name) { var g = root(l).addProperty("ADBE Vector Group"); g.name = name; return root(l).numProperties; }
function addStroke(l, gi, c, w, op, cap, join) {
    grpN(l, gi).addProperty("ADBE Vector Graphic - Stroke");
    var v = grpN(l, gi), st = v.property(v.numProperties);
    st.property("ADBE Vector Stroke Color").setValue(c4(c));
    st.property("ADBE Vector Stroke Width").setValue(w);
    st.property("ADBE Vector Stroke Opacity").setValue(op);
    try { st.property("ADBE Vector Stroke Line Cap").setValue(cap || 1); st.property("ADBE Vector Stroke Line Join").setValue(join || 1); } catch (e) { }
}
function addFill(l, gi, c, op) {
    grpN(l, gi).addProperty("ADBE Vector Graphic - Fill");
    var v = grpN(l, gi), f = v.property(v.numProperties);
    f.property("ADBE Vector Fill Color").setValue(c4(c));
    f.property("ADBE Vector Fill Opacity").setValue(op);
}
function addRect(l, gi, cx, cy, w, h, r) {
    grpN(l, gi).addProperty("ADBE Vector Shape - Rect");
    var v = grpN(l, gi), rc = v.property(v.numProperties);
    rc.property("ADBE Vector Rect Size").setValue([w, h]);
    rc.property("ADBE Vector Rect Position").setValue([cx, cy]);
    rc.property("ADBE Vector Rect Roundness").setValue(Math.max(0, r));
}
function addEllipse(l, gi, cx, cy, w, h) {
    grpN(l, gi).addProperty("ADBE Vector Shape - Ellipse");
    var v = grpN(l, gi), el = v.property(v.numProperties);
    el.property("ADBE Vector Ellipse Size").setValue([w, h]);
    el.property("ADBE Vector Ellipse Position").setValue([cx, cy]);
}
function addPath(l, gi, sub) {
    grpN(l, gi).addProperty("ADBE Vector Shape - Group");
    var v = grpN(l, gi), p = v.property(v.numProperties);
    var sh = new Shape(); sh.vertices = sub.v; sh.inTangents = sub.i; sh.outTangents = sub.o; sh.closed = sub.c;
    p.property("ADBE Vector Shape").setValue(sh);
}
function rrShape(x0, y0, x1, y1, r) {
    var k = 0.5523 * r, sh = new Shape();
    sh.vertices = [[x0 + r, y0], [x1 - r, y0], [x1, y0 + r], [x1, y1 - r], [x1 - r, y1], [x0 + r, y1], [x0, y1 - r], [x0, y0 + r]];
    sh.inTangents = [[-k, 0], [0, 0], [0, -k], [0, 0], [k, 0], [0, 0], [0, k], [0, 0]];
    sh.outTangents = [[0, 0], [k, 0], [0, 0], [0, k], [0, 0], [-k, 0], [0, 0], [0, -k]];
    sh.closed = true; return sh;
}
function addMask(l, sh, feather, name) {
    l.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
    var mp = l.property("ADBE Mask Parade"), m = mp.property(mp.numProperties);
    if (name) m.name = name;
    m.property("ADBE Mask Shape").setValue(sh);
    if (feather) m.property("ADBE Mask Feather").setValue(feather);
    return m;
}

// ------------------------------------------------------------------ text
function textLayer(comp, s) {
    var l = comp.layers.addText(s.lines.join("\r"));
    l.name = s.n;
    var tp = l.property("ADBE Text Properties").property("ADBE Text Document");
    var td = tp.value;
    try { td.resetCharStyle(); } catch (e) { }
    try { td.resetParagraphStyle(); } catch (e) { }
    try { td.font = fontPS(s.font[0], s.font[1]); } catch (e) { log("Could not set font on " + s.n); }
    td.fontSize = s.size; td.applyFill = true; td.fillColor = s.color; td.applyStroke = false;
    td.tracking = Math.round(s.track);
    if (s.lines.length > 1) { td.autoLeading = false; td.leading = s.lead; }
    td.justification = (s.just === "C") ? ParagraphJustification.CENTER_JUSTIFY : ParagraphJustification.LEFT_JUSTIFY;
    tp.setValue(td);
    if (s.ranges && s.ranges.length) {
        try {
            td = tp.value;
            for (var i = 0; i < s.ranges.length; i++) {
                var r = s.ranges[i], cr = td.characterRange(r[0], r[1]);
                cr.font = fontPS(r[2], r[3]); cr.fontSize = r[4]; cr.fillColor = r[5]; cr.tracking = r[6];
            }
            tp.setValue(td);
        } catch (e) { log("Per-word styling not available (" + s.n + "): " + e); }
    }
    return l;
}

// ------------------------------------------------------------------ transform + anims
function place(l, s, P0, A0) {
    var tg = l.property("ADBE Transform Group"), a = s.a || {}, st = s.st || {};
    var O = s.origin;
    if (s.centerAnchor) {
        var r = l.sourceRectAtTime(l.inPoint, false);
        O = [P0[0] + r.left + r.width / 2, P0[1] + r.top + r.height / 2];
    }
    var anc = A0, pos = P0;
    if (O) { anc = [A0[0] + O[0] - P0[0], A0[1] + O[1] - P0[1]]; pos = [O[0], O[1]]; }
    tg.property("ADBE Anchor Point").setValue(anc);
    var sx = st.x || 0, sy = st.y || 0;
    if (a.x || a.y) {
        tg.property("ADBE Position").dimensionsSeparated = true;
        var px = tg.property("ADBE Position_0"), py = tg.property("ADBE Position_1");
        px.setValue(pos[0] + sx); py.setValue(pos[1] + sy);
        if (a.x) keys(px, a.x, function (v) { return pos[0] + v; });
        if (a.y) keys(py, a.y, function (v) { return pos[1] + v; });
    } else {
        tg.property("ADBE Position").setValue([pos[0] + sx, pos[1] + sy]);
    }
    var sc = tg.property("ADBE Scale");
    if (st.s !== undefined) sc.setValue([st.s, st.s]);
    if (a.s) keys(sc, a.s, function (v) { return [v, v]; });
    if (a.sx) keys(sc, a.sx, function (v) { return [v, 100]; });
    if (a.sy) keys(sc, a.sy, function (v) { return [100, v]; });
    if (a.r) keys(tg.property("ADBE Rotate Z"), a.r);
    var op = tg.property("ADBE Opacity");
    op.setValue(st.o !== undefined ? st.o : (s.op !== undefined ? s.op : 100));
    if (a.o) keys(op, a.o);
    if (s.opExpr) op.expression = s.opExpr;
    if (a.b) keys(addBlur(l, false), a.b);
}
function shapeAnims(l, s) {
    var a = s.a || {}, v = grpN(l, 1);
    if (a.trim) { var tr = v.property("ADBE Vector Filter - Trim"); keys(tr.property("ADBE Vector Trim End"), a.trim); }
    if (s.rectStatic) { var rc0 = v.property("ADBE Vector Shape - Rect"); rc0.property("ADBE Vector Rect Size").setValue(s.rectStatic[0]); rc0.property("ADBE Vector Rect Position").setValue(s.rectStatic[1]); }
    if (a.rectSize) keys(grpN(l, 1).property("ADBE Vector Shape - Rect").property("ADBE Vector Rect Size"), a.rectSize);
    if (a.rectPos) keys(grpN(l, 1).property("ADBE Vector Shape - Rect").property("ADBE Vector Rect Position"), a.rectPos);
    if (a.fillColor) keys(grpN(l, 1).property("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color"), a.fillColor, c4);
    if (a.strokeColor) keys(grpN(l, 1).property("ADBE Vector Graphic - Stroke").property("ADBE Vector Stroke Color"), a.strokeColor, c4);
}
// layer lives only where it is seen: startTime (for footage / precomps) + trimmed in/out
function timing(l, s) {
    if (s.stt !== undefined) l.startTime = s.stt;
    var outFirst = (s.inp !== undefined && s.inp >= l.outPoint);
    if (outFirst && s.outp !== undefined) { try { l.outPoint = s.outp; } catch (e) { log("out point " + s.n + ": " + e); } }
    if (s.inp !== undefined) { try { l.inPoint = s.inp; } catch (e) { log("in point " + s.n + ": " + e); } }
    if (!outFirst && s.outp !== undefined) { try { l.outPoint = s.outp; } catch (e) { log("out point " + s.n + ": " + e); } }
}
function finish(l, s) {
    if (s.shadow) addShadow(l, s.shadow);
    if (s.deepGlow) addDeepGlow(l);
    if (s.blur) { addBlur(l, false).setValue(s.blur); }
}

// ------------------------------------------------------------------ builders
var COMPS = {}, FPRE = null, FOOT = null, MATTES = {};
function bBox(comp, s) {
    var l = shapeLayer(comp, s.n), gi = newGroup(l, "Box"), ins = s.stroke ? s.sw / 2 : 0;
    addRect(l, gi, s.cx, s.cy, s.w - 2 * ins, s.h - 2 * ins, s.r - ins);
    if (s.stroke) addStroke(l, gi, s.stroke, s.sw, s.sop, 1, 1);
    if (s.fill) addFill(l, gi, s.fill, s.fop);
    return l;
}
function bBoxes(comp, s) {
    var l = shapeLayer(comp, s.n), gi = newGroup(l, "Cells");
    for (var i = 0; i < s.boxes.length; i++) { var b = s.boxes[i]; addRect(l, gi, b[0] + b[2] / 2, b[1] + b[3] / 2, b[2], b[3], b[4]); }
    addFill(l, gi, s.fill, s.fop);
    return l;
}
function bPath(comp, s) {
    var l = shapeLayer(comp, s.n), gi = newGroup(l, "Paths");
    for (var i = 0; i < s.subs.length; i++) addPath(l, gi, s.subs[i]);
    if ((s.a && s.a.trim) || s.trimSeq) {
        grpN(l, gi).addProperty("ADBE Vector Filter - Trim");
        if (s.trimSeq) { try { grpN(l, gi).property("ADBE Vector Filter - Trim").property("ADBE Vector Trim Type").setValue(2); } catch (e) { } }
    }
    if (s.stroke) addStroke(l, gi, s.stroke, s.sw, s.sop, s.cap, s.join);
    if (s.fill) addFill(l, gi, s.fill, s.fop);
    return l;
}
function bText(comp, s) {
    var l = textLayer(comp, s);
    var a = s.a || {};
    if (a.typeStart) {
        l.property("ADBE Text Properties").property("ADBE Text Animators").addProperty("ADBE Text Animator");
        var an = l.property("ADBE Text Properties").property("ADBE Text Animators").property(1); an.name = "Typewriter";
        an.property("ADBE Text Selectors").addProperty("ADBE Text Selector");
        an = l.property("ADBE Text Properties").property("ADBE Text Animators").property(1);
        an.property("ADBE Text Animator Properties").addProperty("ADBE Text Opacity");
        an = l.property("ADBE Text Properties").property("ADBE Text Animators").property(1);
        an.property("ADBE Text Animator Properties").property("ADBE Text Opacity").setValue(0);
        keys(an.property("ADBE Text Selectors").property(1).property("ADBE Text Percent Start"), a.typeStart);
    }
    if (s.slider) {
        var e = fxAdd(l, "ADBE Slider Control"); e.name = s.slider.name; e = fxLast(l);
        keys(e.property(1), s.slider.keys);
        l.property("ADBE Text Properties").property("ADBE Text Document").expression = s.slider.expr;
    }
    if (s.fillFx) {
        var f = fxAdd(l, "ADBE Fill"); f.name = "Colour change"; f = fxLast(l);
        var col = null; try { col = f.property("Color"); } catch (x) { col = f.property(3); }
        keys(col, s.fillFx, c4);
    }
    return l;
}
function bSolid(comp, name, col) { return comp.layers.addSolid(col, name, W, H, 1, comp.duration); }
function bGapBg(comp, s) {
    timing(bSolid(comp, "BG_BASE", [14 / 255, 8 / 255, 7 / 255]), s);
    var nul = null;
    if (s.scale) {
        nul = comp.layers.addNull(comp.duration); nul.name = "BG_SCALE"; timing(nul, s);
        nul.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([0, 0]);
        nul.property("ADBE Transform Group").property("ADBE Position").setValue([540, 960]);
        nul.enabled = false;
    }
    var glows = [["BG_GLOW_TOP (ceiling light)", 540, 230, 1260, 868, [0.949, 0.647, 0.29], 33],
                 ["BG_GLOW_RUST", 994, 1498, 1260, 1260, [0.478, 0.196, 0.133], 50],
                 ["BG_GLOW_MAROON", 0, 1056, 980, 980, [0.231, 0.082, 0.071], 75]];
    for (var i = glows.length - 1; i >= 0; i--) {
        var g = glows[i], l = shapeLayer(comp, g[0]), gi = newGroup(l, "Glow"); timing(l, s);
        addEllipse(l, gi, g[1], g[2], g[3], g[4]); addFill(l, gi, g[5], g[6]);
        addBlur(l, false).setValue(260);
        if (nul) l.parent = nul;
    }
    // dust: small warm specks that drift upward (2 keyframes)
    var d = shapeLayer(comp, "DUST"), di = newGroup(d, "Specks"), seed = 7; timing(d, s);
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var k = 0; k < 70; k++) { var sz = 2.4 + rnd() * 2.4; addEllipse(d, di, rnd() * 1080, rnd() * 2100, sz, sz); }
    addFill(d, di, [1, 0.788, 0.541], 45);
    var dp = d.property("ADBE Transform Group").property("ADBE Position");
    keys(dp, [[s.drift[0], s.drift[1], 0, -14 * (s.drift[1] - s.drift[0])]], function (v) { return [0, v]; });
    if (nul && s.scale) {
        keys(nul.property("ADBE Transform Group").property("ADBE Scale"), s.scale, function (v) { return [v, v]; });
    }
}
function bMatte(comp, s) {
    var l = bSolid(comp, s.n, [1, 1, 1]); timing(l, s);
    var sh = new Shape(); sh.vertices = [[-100, -200], [1180, -200], [1180, s.y1], [-100, s.y1]]; sh.closed = true;
    addMask(l, sh, [0, s.feather], "Crack line");
    l.enabled = false; MATTES[s.n] = l;
    return l;
}
function bFreeze(comp, s) {
    var l = comp.layers.add(FPRE); l.name = s.n; timing(l, s);
    l.timeRemapEnabled = true;
    var tr = l.property("ADBE Time Remapping");
    for (var k = 1; k <= tr.numKeys; k++) tr.setValueAtKey(k, s.t);
    var tg = l.property("ADBE Transform Group");
    tg.property("ADBE Anchor Point").setValue([540, 960]);
    tg.property("ADBE Position").setValue([s.cx, s.cy]);
    tg.property("ADBE Scale").setValue([s.scale, s.scale]);
    addMask(l, rrShape(0, 960 - s.stripH / 2, 1080, 960 + s.stripH / 2, s.radius), null, "Slot (cinematic crop)");
    var op = tg.property("ADBE Opacity"); op.setValue(0); keys(op, s.a.o);
    return l;
}
function bFootage(comp, s) {
    var l = comp.layers.add(FPRE); l.name = s.n; timing(l, s);
    var a = s.a || {}, tg = l.property("ADBE Transform Group");
    if (s.freezeAt) {   // freeze frame: one hold key (time = this comp, value = source time)
        l.timeRemapEnabled = true;
        var tr = l.property("ADBE Time Remapping");
        tr.setValueAtTime(s.freezeAt, s.freezeV);
        try { tr.setInterpolationTypeAtKey(tr.nearestKeyIndex(s.freezeAt), KIT.LINEAR, KIT.HOLD); } catch (e) { }
    }
    if (a.s) keys(tg.property("ADBE Scale"), a.s, function (v) { return [v, v]; });
    if (a.x || a.y) {
        tg.property("ADBE Position").dimensionsSeparated = true;
        if (a.x) keys(tg.property("ADBE Position_0"), a.x, function (v) { return 540 + v; });
        if (a.y) keys(tg.property("ADBE Position_1"), a.y, function (v) { return 960 + v; });
    }
    if (a.b) keys(addBlur(l, true), a.b);
    if (s.maskKeys) {
        var mk = s.maskKeys, m = addMask(l, rrShape(0, 0, 1080, 1920, 0), null, "T2 letterbox (cinematic crop)");
        var mp = l.property("ADBE Mask Parade").property(1).property("ADBE Mask Shape");
        keys(mp, [[mk[0], mk[1], 0, 1]], function (f) { return f === 0 ? rrShape(0, 0, 1080, 1920, 0) : rrShape(0, mk[2], 1080, 1920 - mk[2], mk[3]); });
    }
    return l;
}

function buildLayer(comp, s) {
    var l, P0 = [0, 0], A0 = [0, 0];
    switch (s.k) {
        case "box": l = bBox(comp, s); shapeAnims(l, s); break;
        case "boxes": l = bBoxes(comp, s); break;
        case "path": l = bPath(comp, s); shapeAnims(l, s); break;
        case "text": l = bText(comp, s); P0 = [s.x, s.y]; break;
        case "comp": l = comp.layers.add(COMPS[s.ref]); l.name = s.n; P0 = [540, 960]; A0 = [540, 960]; break;
        case "null": l = comp.layers.addNull(comp.duration); l.name = s.n; l.enabled = false; break;
        case "gapbg": bGapBg(comp, s); return null;
        case "matte": return bMatte(comp, s);
        case "freeze": return bFreeze(comp, s);
        case "ft": l = bFootage(comp, s); finish(l, s); return l;   // timing set inside, before time remap
        case "audio": l = comp.layers.add(FOOT); l.name = s.n; timing(l, s); l.enabled = false; l.audioEnabled = true; return l;
        case "solid": l = bSolid(comp, s.n, s.color); P0 = [540, 960]; A0 = [540, 960]; break;
        case "shade":
            l = bSolid(comp, s.n, [10 / 255, 5 / 255, 4 / 255]); P0 = [540, 960]; A0 = [540, 960];
            var sh = new Shape(); sh.vertices = [[-200, 1300], [1280, 1300], [1280, 2300], [-200, 2300]]; sh.closed = true;
            addMask(l, sh, [0, 560], "Bottom fade"); break;
        default: log("Unknown layer kind " + s.k); return null;
    }
    timing(l, s);
    if (s.k === "null") { var t = l.property("ADBE Transform Group"); t.property("ADBE Anchor Point").setValue([0, 0]); t.property("ADBE Position").setValue([0, 0]); }
    else place(l, s, P0, A0);
    finish(l, s);
    if (s.matte && MATTES[s.matte]) { try { l.setTrackMatte(MATTES[s.matte], TrackMatteType.ALPHA); } catch (e) { log("Track matte needs AE 2023+: " + e); } }
    return l;
}
function buildComp(comp, specs) {
    var made = [], byName = {}, i;
    MATTES = {};
    for (i = 0; i < specs.length; i++) {
        var s = specs[i], l = null;
        if (s.k === "null") {  // nulls are keyed after parenting
            var a = s.a; s.a = null; l = buildLayer(comp, s); s.a = a;
        } else l = buildLayer(comp, s);
        if (l) { byName[s.n] = l; made.push([s, l]); }
    }
    for (i = 0; i < made.length; i++) if (made[i][0].parent && byName[made[i][0].parent]) made[i][1].parent = byName[made[i][0].parent];
    for (i = 0; i < made.length; i++) {
        var sp = made[i][0];
        if (sp.k === "null" && sp.a) {
            var tg = made[i][1].property("ADBE Transform Group");
            tg.property("ADBE Position").dimensionsSeparated = true;
            if (sp.a.y) keys(tg.property("ADBE Position_1"), sp.a.y);
            if (sp.a.x) keys(tg.property("ADBE Position_0"), sp.a.x);
        }
    }
}

// ================================================================== RUN
if (parseFloat(app.version) < 23) { alert("Please use After Effects 2023 or newer (built for AE 2026)."); return; }
var ff = File.openDialog("Select the ORIGINAL footage video (the talking-head clip)");
if (!ff) return;
app.beginUndoGroup("Build Attorney Ad");
var proj = app.project || app.newProject();
var top = proj.items.addFolder("ATTORNEY_AD");
var fScn = proj.items.addFolder("01_SCENES"); fScn.parentFolder = top;
var pre = proj.items.addFolder("02_PRECOMPS"); pre.parentFolder = top;
var src = proj.items.addFolder("03_SOURCE"); src.parentFolder = top;
FOOT = proj.importFile(new ImportOptions(ff)); FOOT.parentFolder = src;

FPRE = proj.items.addComp("FOOTAGE_PRE", W, H, 1, DUR, FPS); FPRE.parentFolder = src;
var fl = FPRE.layers.add(FOOT); fl.name = "FOOTAGE (upscaled 150%)"; fl.audioEnabled = false;
fl.property("ADBE Transform Group").property("ADBE Position").setValue([W / 2, H / 2]);
var up = W / FOOT.width * 100; fl.property("ADBE Transform Group").property("ADBE Scale").setValue([up, up]);

for (var c = 0; c < DATA.comps.length; c++) {
    var cd = DATA.comps[c];
    var comp = proj.items.addComp(cd.name, W, H, 1, cd.dur, FPS);   // each comp is only as long as it is seen
    comp.parentFolder = cd.scene ? fScn : pre;
    comp.bgColor = [14 / 255, 8 / 255, 7 / 255];
    COMPS[cd.name] = comp;
    buildComp(comp, cd.layers);
}
var main = proj.items.addComp("ATTORNEY_AD_MAIN", W, H, 1, DUR, FPS);
main.parentFolder = top; main.bgColor = [0, 0, 0];
buildComp(main, DATA.main);
main.openInViewer();
app.endUndoGroup();

var msg = "Built ATTORNEY_AD_MAIN (1080x1920, 30 fps, " + DUR.toFixed(2) + " s).";
msg += "\n7 scene precomps (each with its own audio slice) in 01_SCENES, cards and titles in 02_PRECOMPS.";
if (DEEP_GLOW_OK === false) msg += "\n\nDeep Glow 2 was not found by name, so a built-in Glow was used in the 5 glow layers (search 'Glow (Deep Glow 2 not found)').";
if (LOG.length) msg += "\n\nNotes:\n- " + LOG.slice(0, 12).join("\n- ") + (LOG.length > 12 ? "\n(" + (LOG.length - 12) + " more)" : "");
alert(msg);
})();
