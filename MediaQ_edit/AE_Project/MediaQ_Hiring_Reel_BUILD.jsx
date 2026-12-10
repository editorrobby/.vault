// MediaQ Hiring Reel – After Effects 2026 build script (generated)
// File > Scripts > Run Script File…  then pick part_1.mp4 and part_2.mp4 when asked.
(function () {
// ---------------------------------------------------------------------------
// helper library (ExtendScript / ES3)
// ---------------------------------------------------------------------------
var W = 1080, H = 1920, FPS = 30;
var WARN = [];
function rgb(c) { return [c[0] / 255, c[1] / 255, c[2] / 255]; }
var NAVY = [6, 18, 31], DEEP = [10, 37, 64], BLUE = [30, 139, 255], CYAN = [95, 208, 255],
    ICE = [232, 244, 255], WHITE = [255, 255, 255], AMBER = [255, 178, 63], INK = [8, 24, 44], BLACK = [0, 0, 0];

function TR(L, n) {
    var m = { pos: "ADBE Position", scale: "ADBE Scale", rot: "ADBE Rotate Z", op: "ADBE Opacity", anc: "ADBE Anchor Point" };
    return L.property("ADBE Transform Group").property(m[n]);
}
function GT(g, n) {
    var m = { pos: "ADBE Vector Position", scale: "ADBE Vector Scale", rot: "ADBE Vector Rotation", op: "ADBE Vector Group Opacity", anc: "ADBE Vector Anchor" };
    return g.property("ADBE Vector Transform Group").property(m[n]);
}
function nd(p) {
    var t = p.propertyValueType;
    if (t == PropertyValueType.TwoD) return 2;
    if (t == PropertyValueType.ThreeD) return 3;
    return 1;
}
function ea(n, sp, inf) { var r = []; for (var i = 0; i < n; i++) r.push(new KeyframeEase(sp, inf)); return r; }

// Exactly 2 keyframes per move. e: "out" (fast→slow), "in" (slow→fast), "inout", "lin", "hold".
// The curves are only a starting point: shape them in the Speed Graph.
function K(p, t1, v1, t2, v2, e) {
    p.setValueAtTime(t1, v1); p.setValueAtTime(t2, v2);
    var a = p.nearestKeyIndex(t1), b = p.nearestKeyIndex(t2);
    if (e == "lin") {
        p.setInterpolationTypeAtKey(a, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
        p.setInterpolationTypeAtKey(b, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
        return;
    }
    if (e == "hold") {
        p.setInterpolationTypeAtKey(a, KeyframeInterpolationType.HOLD, KeyframeInterpolationType.HOLD);
        p.setInterpolationTypeAtKey(b, KeyframeInterpolationType.HOLD, KeyframeInterpolationType.HOLD);
        return;
    }
    var n = nd(p), o1 = 66, i2 = 66;
    if (e == "out") { o1 = 5; i2 = 85; }
    if (e == "in") { o1 = 85; i2 = 5; }
    try {
        p.setTemporalEaseAtKey(a, p.keyInTemporalEase(a), ea(n, 0, o1));
        p.setTemporalEaseAtKey(b, ea(n, 0, i2), p.keyOutTemporalEase(b));
    } catch (err) {}
}
function life(L, a, b) { L.inPoint = a; L.outPoint = b; return L; }
function marker(comp, t, s) { try { comp.markerProperty.setValueAtTime(t, new MarkerValue(s)); } catch (e) {} }

// ----- text (live text layers, never images) -----
var JUST = { c: ParagraphJustification.CENTER_JUSTIFY, l: ParagraphJustification.LEFT_JUSTIFY, r: ParagraphJustification.RIGHT_JUSTIFY };
function txt(comp, name, s, font, size, color, pos, just, a, b, tracking, opacity) {
    var L = comp.layers.addText(s);
    var sp = L.property("ADBE Text Properties").property("ADBE Text Document");
    var td = sp.value;
    td.resetCharStyle();
    td.font = font; td.fontSize = size; td.applyFill = true; td.fillColor = rgb(color); td.applyStroke = false;
    td.justification = JUST[just || "c"]; td.tracking = tracking || 0;
    sp.setValue(td);
    L.name = name;
    TR(L, "pos").setValue(pos);
    if (opacity !== undefined && opacity !== null) TR(L, "op").setValue(opacity);
    life(L, a, b);
    return L;
}
// restyle part of a text layer (accent word in serif etc.) – needs AE 24.3+ CharacterRange
function acc(L, start, end, font, size, color) {
    var sp = L.property("ADBE Text Properties").property("ADBE Text Document");
    var td = sp.value;
    try {
        var r = td.characterRange(start, end);
        r.font = font; r.fontSize = size; r.fillColor = rgb(color);
        sp.setValue(td);
    } catch (err) { WARN.push("Accent styling not applied on '" + L.name + "' (needs AE 24.3+)"); }
}
// anchor at the visual middle of a single line so scale animates from the centre
function midAnchor(L, size) {
    var y = -0.36 * size;
    TR(L, "anc").setValue([0, y]);
    var p = TR(L, "pos").value; TR(L, "pos").setValue([p[0], p[1] + y]);
}
// word-by-word reveal: one animator, 2 keyframes on Range Start
function wordPop(L, t0, t1, dy, blur, basedOn) {
    var an = L.property("ADBE Text Properties").property("ADBE Text Animators").addProperty("ADBE Text Animator");
    an.name = "Word Pop";
    var pr = an.property("ADBE Text Animator Properties");
    pr.addProperty("ADBE Text Position 3D").setValue([0, dy, 0]);
    pr.addProperty("ADBE Text Opacity").setValue(0);
    if (blur) pr.addProperty("ADBE Text Blur").setValue([blur, blur]);
    var sel = an.property("ADBE Text Selectors").addProperty("ADBE Text Selector");
    var adv = sel.property("ADBE Text Range Advanced");
    adv.property("ADBE Text Range Type2").setValue(basedOn || 3);   // 3 = words, 1 = characters
    adv.property("ADBE Text Range Shape").setValue(1);              // square…
    try { adv.property("ADBE Text Selector Smoothness").setValue(100); } catch (e) {}  // …with 100% smoothness
    K(sel.property("ADBE Text Percent Start"), t0, 0, t1, 100, "out");
    return an;
}
function setExpr(p, s) { try { p.expression = s; } catch (err) { WARN.push("Expression failed: " + p.name); } }
function slider(L, name, t1, v1, t2, v2, e) {
    var fx = L.property("ADBE Effect Parade").addProperty("ADBE Slider Control");
    fx.name = name;
    if (t1 === null) fx.property(1).setValue(v1); else K(fx.property(1), t1, v1, t2, v2, e);
    return fx;
}
function fillFX(L, color) {
    var fx = L.property("ADBE Effect Parade").addProperty("ADBE Fill");
    fx.property("ADBE Fill-0002").setValue(rgb(color));
    return fx;
}

// ----- shapes -----
function shp(comp, name, pos, a, b) {
    var L = comp.layers.addShape(); L.name = name;
    TR(L, "pos").setValue(pos); life(L, a, b); return L;
}
function grp(parent, name) {
    var root = parent.property("ADBE Root Vectors Group") || parent.property("ADBE Vectors Group");
    var g = root.addProperty("ADBE Vector Group"); g.name = name; return g;
}
function paintIt(g, fill, fillOp, stroke, sw, sop) {
    var v = g.property("ADBE Vectors Group");
    if (stroke) {
        var s = v.addProperty("ADBE Vector Graphic - Stroke");
        s.property("ADBE Vector Stroke Color").setValue(rgb(stroke));
        s.property("ADBE Vector Stroke Width").setValue(sw);
        s.property("ADBE Vector Stroke Opacity").setValue(sop === undefined ? 100 : sop);
        try { s.property("ADBE Vector Stroke Line Cap").setValue(2); s.property("ADBE Vector Stroke Line Join").setValue(2); } catch (err) {}
    }
    if (fill) {
        var f = v.addProperty("ADBE Vector Graphic - Fill");
        f.property("ADBE Vector Fill Color").setValue(rgb(fill));
        f.property("ADBE Vector Fill Opacity").setValue(fillOp === undefined ? 100 : fillOp);
    }
    return g;
}
function rect(L, name, w, h, r, off, fill, fillOp, stroke, sw, sop) {
    var g = grp(L, name);
    var rc = g.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Rect");
    rc.property("ADBE Vector Rect Size").setValue([w, h]);
    rc.property("ADBE Vector Rect Roundness").setValue(r);
    GT(g, "pos").setValue(off || [0, 0]);
    return paintIt(g, fill, fillOp, stroke, sw, sop);
}
function ell(L, name, w, h, off, fill, fillOp, stroke, sw, sop) {
    var g = grp(L, name);
    var e = g.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Ellipse");
    e.property("ADBE Vector Ellipse Size").setValue([w, h]);
    GT(g, "pos").setValue(off || [0, 0]);
    return paintIt(g, fill, fillOp, stroke, sw, sop);
}
function star(L, name, r, off, fill) {
    var g = grp(L, name);
    var s = g.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Star");
    s.property("ADBE Vector Star Type").setValue(1);
    s.property("ADBE Vector Star Points").setValue(5);
    s.property("ADBE Vector Star Outer Radius").setValue(r);
    s.property("ADBE Vector Star Inner Radius").setValue(r * 0.45);
    GT(g, "pos").setValue(off || [0, 0]);
    return paintIt(g, fill, 100);
}
function mkShape(pts, closed, ins, outs) {
    var s = new Shape(); s.vertices = pts; s.closed = closed;
    var z = []; for (var i = 0; i < pts.length; i++) z.push([0, 0]);
    s.inTangents = ins || z; s.outTangents = outs || z; return s;
}
function pth(L, name, pts, closed, off, fill, fillOp, stroke, sw, sop) {
    var g = grp(L, name);
    var p = g.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Group");
    p.property("ADBE Vector Shape").setValue(mkShape(pts, closed));
    GT(g, "pos").setValue(off || [0, 0]);
    return paintIt(g, fill, fillOp, stroke, sw, sop);
}
function trim(g, s, e, o) {
    var vg = g.property("ADBE Vectors Group");
    vg.addProperty("ADBE Vector Filter - Trim").moveTo(2);   // right under the path, above stroke/fill
    var t = vg.property(2);
    t.property("ADBE Vector Trim Start").setValue(s); t.property("ADBE Vector Trim End").setValue(e);
    if (o !== undefined) t.property("ADBE Vector Trim Offset").setValue(o);
    return t;
}
// moving light on a border = stroke + Trim Paths, Offset animated with 2 linear keys
function borderLight(L, w, h, r, color, sw, a, b, turns) {
    var g = rect(L, "Border Light", w, h, r, [0, 0], null, 0, color, sw, 100);
    var t = trim(g, 0, 22, 0);
    K(t.property("ADBE Vector Trim Offset"), a, 0, b, 360 * turns, "lin");
    return g;
}
function glass(L, w, h, r) {
    rect(L, "Glass Edge", w, h, r, [0, 0], null, 0, WHITE, 2, 28);
    rect(L, "Glass Fill", w, h, r, [0, 0], WHITE, 11);
}

// ----- effects -----
var DG_NAMES = ["Deep Glow 2", "PEDG2", "Deep Glow", "PEDG"];
function glowFX(L, radius, amt) {
    var fxp = L.property("ADBE Effect Parade"), fx = null, i;
    for (i = 0; i < DG_NAMES.length && !fx; i++) {
        try { if (fxp.canAddProperty(DG_NAMES[i])) fx = fxp.addProperty(DG_NAMES[i]); } catch (err) {}
    }
    if (fx) {
        fx.name = "Deep Glow 2 (light)";
        try { fx.property("Radius").setValue(radius); } catch (e1) {}
        try { fx.property("Exposure").setValue(amt); } catch (e2) {}
        return fx;
    }
    if (WARN.join("").indexOf("Deep Glow") < 0) WARN.push("Deep Glow 2 not found – used built-in Glow instead");
    fx = fxp.addProperty("ADBE Glo2"); fx.name = "Glow (swap for Deep Glow 2)";
    try { fx.property("ADBE Glo2-0003").setValue(radius); fx.property("ADBE Glo2-0004").setValue(amt * 1.2); fx.property("ADBE Glo2-0002").setValue(55); } catch (e3) {}
    return fx;
}
function blurFX(L, amount) {
    var fx = L.property("ADBE Effect Parade").addProperty("ADBE Box Blur2");
    fx.property("ADBE Box Blur2-0001").setValue(amount);
    try { fx.property("ADBE Box Blur2-0004").setValue(1); } catch (e) {}  // repeat edge pixels
    return fx;
}
function shadowFX(L, op, dist, soft) {
    var fx = L.property("ADBE Effect Parade").addProperty("ADBE Drop Shadow");
    fx.property("ADBE Drop Shadow-0002").setValue(op * 2.55);
    fx.property("ADBE Drop Shadow-0004").setValue(dist);
    fx.property("ADBE Drop Shadow-0005").setValue(soft);
    return fx;
}
// frosted-glass: blur what is behind the panel, matted by a hidden copy of the panel
function glassBlur(comp, panel, amount) {
    try {
        var m = panel.duplicate(); m.name = panel.name + " [blur matte]";
        var effs = m.property("ADBE Effect Parade"); for (var i = effs.numProperties; i >= 1; i--) effs.property(i).remove();
        var adj = comp.layers.addSolid([1, 1, 1], panel.name + " [backdrop blur]", W, H, 1, comp.duration);
        adj.adjustmentLayer = true; life(adj, panel.inPoint, panel.outPoint);
        blurFX(adj, amount || 26);
        adj.moveAfter(panel); m.moveAfter(adj);
        adj.setTrackMatte(m, TrackMatteType.ALPHA);
        m.enabled = false;
    } catch (err) { WARN.push("Glass blur skipped on " + panel.name); }
}
function matteTo(L, matte) {
    try { L.setTrackMatte(matte, TrackMatteType.ALPHA); } catch (err) { WARN.push("Track matte failed on " + L.name); }
}

// ----- masks -----
var KAP = 0.5523;
function ellShape(cx, cy, rx, ry) {
    return mkShape([[cx, cy - ry], [cx + rx, cy], [cx, cy + ry], [cx - rx, cy]], true,
        [[-rx * KAP, 0], [0, -ry * KAP], [rx * KAP, 0], [0, ry * KAP]],
        [[rx * KAP, 0], [0, ry * KAP], [-rx * KAP, 0], [0, -ry * KAP]]);
}
function rrShape(x, y, w, h, r) {
    var k = r * KAP;
    return mkShape([[x + r, y], [x + w - r, y], [x + w, y + r], [x + w, y + h - r], [x + w - r, y + h], [x + r, y + h], [x, y + h - r], [x, y + r]], true,
        [[-k, 0], [0, 0], [0, -k], [0, 0], [k, 0], [0, 0], [0, k], [0, 0]],
        [[0, 0], [k, 0], [0, 0], [0, k], [0, 0], [-k, 0], [0, 0], [0, -k]]);
}
function addMask(L, shape, feather, inverted, name) {
    var m = L.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
    m.property("ADBE Mask Shape").setValue(shape);
    if (feather) m.property("ADBE Mask Feather").setValue([feather, feather]);
    if (inverted) m.inverted = true;
    if (name) m.name = name;
    return m;
}
function nul(comp, name, pos, a, b) {
    var L = comp.layers.addNull(comp.duration); L.name = name;
    TR(L, "anc").setValue([0, 0]); TR(L, "pos").setValue(pos); life(L, a, b); return L;
}
function kid(L, parent) { L.parent = parent; return L; }

var DUR = 56.8667;

if (!app.project) app.newProject();
app.beginUndoGroup("Build MediaQ Hiring Reel");
var proj = app.project;
alert("MediaQ build\n\nNext, pick your ORIGINAL footage files:\n1) part_1.mp4\n2) part_2.mp4");
var f1 = File.openDialog("Select part_1.mp4 (first half)");
if (!f1) { alert("Cancelled."); return; }
var f2 = File.openDialog("Select part_2.mp4 (second half)");
if (!f2) { alert("Cancelled."); return; }
var root = proj.items.addFolder("MediaQ Hiring Reel");
var fFoot = proj.items.addFolder("01 Footage"); fFoot.parentFolder = root;
var fComp = proj.items.addFolder("02 Comps"); fComp.parentFolder = root;
var fSol = proj.items.addFolder("03 Solids"); fSol.parentFolder = root;
var src1 = proj.importFile(new ImportOptions(f1)); src1.parentFolder = fFoot;
var src2 = proj.importFile(new ImportOptions(f2)); src2.parentFolder = fFoot;
var SRC = { "part_1.mp4": src1, "part_2.mp4": src2 };

// ---------- precomp: both parts joined, repeated line + pauses removed ----------
var cutComp = proj.items.addComp("FOOTAGE CUT (pauses removed)", W, H, 1, DUR, FPS);
cutComp.parentFolder = fComp; cutComp.bgColor = rgb(NAVY);

(function(){ var l = cutComp.layers.add(SRC["part_1.mp4"]); l.name = "Cut 01  (part_1.mp4 0.00-6.17s)"; l.startTime = 0.0; l.inPoint = 0; l.outPoint = 6.167; TR(l,"anc").setValue([540,600]); TR(l,"pos").setValue([540,600]); TR(l,"scale").setValue([100,100]); })();
(function(){ var l = cutComp.layers.add(SRC["part_1.mp4"]); l.name = "Cut 02  (part_1.mp4 6.80-12.37s)"; l.startTime = -0.633; l.inPoint = 6.167; l.outPoint = 11.733; TR(l,"anc").setValue([540,600]); TR(l,"pos").setValue([540,600]); TR(l,"scale").setValue([107,107]); })();
(function(){ var l = cutComp.layers.add(SRC["part_1.mp4"]); l.name = "Cut 03  (part_1.mp4 12.60-15.60s)"; l.startTime = -0.867; l.inPoint = 11.733; l.outPoint = 14.733; TR(l,"anc").setValue([540,600]); TR(l,"pos").setValue([540,600]); TR(l,"scale").setValue([100,100]); })();
(function(){ var l = cutComp.layers.add(SRC["part_1.mp4"]); l.name = "Cut 04  (part_1.mp4 16.10-20.97s)"; l.startTime = -1.367; l.inPoint = 14.733; l.outPoint = 19.6; TR(l,"anc").setValue([540,600]); TR(l,"pos").setValue([540,600]); TR(l,"scale").setValue([107,107]); })();
(function(){ var l = cutComp.layers.add(SRC["part_1.mp4"]); l.name = "Cut 05  (part_1.mp4 21.13-22.03s)"; l.startTime = -1.533; l.inPoint = 19.6; l.outPoint = 20.5; TR(l,"anc").setValue([540,600]); TR(l,"pos").setValue([540,600]); TR(l,"scale").setValue([100,100]); })();
(function(){ var l = cutComp.layers.add(SRC["part_1.mp4"]); l.name = "Cut 06  (part_1.mp4 22.23-22.97s)"; l.startTime = -1.733; l.inPoint = 20.5; l.outPoint = 21.233; TR(l,"anc").setValue([540,600]); TR(l,"pos").setValue([540,600]); TR(l,"scale").setValue([107,107]); })();
(function(){ var l = cutComp.layers.add(SRC["part_1.mp4"]); l.name = "Cut 07  (part_1.mp4 23.30-25.17s)"; l.startTime = -2.067; l.inPoint = 21.233; l.outPoint = 23.1; TR(l,"anc").setValue([540,600]); TR(l,"pos").setValue([540,600]); TR(l,"scale").setValue([100,100]); })();
(function(){ var l = cutComp.layers.add(SRC["part_1.mp4"]); l.name = "Cut 08  (part_1.mp4 25.47-26.33s)"; l.startTime = -2.367; l.inPoint = 23.1; l.outPoint = 23.967; TR(l,"anc").setValue([540,600]); TR(l,"pos").setValue([540,600]); TR(l,"scale").setValue([107,107]); })();
(function(){ var l = cutComp.layers.add(SRC["part_1.mp4"]); l.name = "Cut 09  (part_1.mp4 26.47-31.63s)"; l.startTime = -2.5; l.inPoint = 23.967; l.outPoint = 29.133; TR(l,"anc").setValue([540,600]); TR(l,"pos").setValue([540,600]); TR(l,"scale").setValue([100,100]); })();
(function(){ var l = cutComp.layers.add(SRC["part_2.mp4"]); l.name = "Cut 10  (part_2.mp4 2.17-6.30s)"; l.startTime = 26.967; l.inPoint = 29.133; l.outPoint = 33.267; TR(l,"anc").setValue([540,600]); TR(l,"pos").setValue([540,600]); TR(l,"scale").setValue([107,107]); })();
(function(){ var l = cutComp.layers.add(SRC["part_2.mp4"]); l.name = "Cut 11  (part_2.mp4 6.47-7.67s)"; l.startTime = 26.8; l.inPoint = 33.267; l.outPoint = 34.467; TR(l,"anc").setValue([540,600]); TR(l,"pos").setValue([540,600]); TR(l,"scale").setValue([100,100]); })();
(function(){ var l = cutComp.layers.add(SRC["part_2.mp4"]); l.name = "Cut 12  (part_2.mp4 8.23-11.10s)"; l.startTime = 26.233; l.inPoint = 34.467; l.outPoint = 37.333; TR(l,"anc").setValue([540,600]); TR(l,"pos").setValue([540,600]); TR(l,"scale").setValue([107,107]); })();
(function(){ var l = cutComp.layers.add(SRC["part_2.mp4"]); l.name = "Cut 13  (part_2.mp4 11.30-16.13s)"; l.startTime = 26.033; l.inPoint = 37.333; l.outPoint = 42.167; TR(l,"anc").setValue([540,600]); TR(l,"pos").setValue([540,600]); TR(l,"scale").setValue([100,100]); })();
(function(){ var l = cutComp.layers.add(SRC["part_2.mp4"]); l.name = "Cut 14  (part_2.mp4 16.33-18.80s)"; l.startTime = 25.833; l.inPoint = 42.167; l.outPoint = 44.633; TR(l,"anc").setValue([540,600]); TR(l,"pos").setValue([540,600]); TR(l,"scale").setValue([107,107]); })();
(function(){ var l = cutComp.layers.add(SRC["part_2.mp4"]); l.name = "Cut 15  (part_2.mp4 18.90-23.03s)"; l.startTime = 25.733; l.inPoint = 44.633; l.outPoint = 48.767; TR(l,"anc").setValue([540,600]); TR(l,"pos").setValue([540,600]); TR(l,"scale").setValue([100,100]); })();
(function(){ var l = cutComp.layers.add(SRC["part_2.mp4"]); l.name = "Cut 16  (part_2.mp4 23.50-24.73s)"; l.startTime = 25.267; l.inPoint = 48.767; l.outPoint = 50.0; TR(l,"anc").setValue([540,600]); TR(l,"pos").setValue([540,600]); TR(l,"scale").setValue([107,107]); })();
(function(){ var l = cutComp.layers.add(SRC["part_2.mp4"]); l.name = "Cut 17  (part_2.mp4 24.83-26.17s)"; l.startTime = 25.167; l.inPoint = 50.0; l.outPoint = 51.333; TR(l,"anc").setValue([540,600]); TR(l,"pos").setValue([540,600]); TR(l,"scale").setValue([100,100]); })();
(function(){ var l = cutComp.layers.add(SRC["part_2.mp4"]); l.name = "Cut 18  (part_2.mp4 26.30-27.50s)"; l.startTime = 25.033; l.inPoint = 51.333; l.outPoint = 52.533; TR(l,"anc").setValue([540,600]); TR(l,"pos").setValue([540,600]); TR(l,"scale").setValue([107,107]); })();
(function(){ var l = cutComp.layers.add(SRC["part_2.mp4"]); l.name = "Cut 19  (part_2.mp4 28.07-32.40s)"; l.startTime = 24.467; l.inPoint = 52.533; l.outPoint = 56.867; TR(l,"anc").setValue([540,600]); TR(l,"pos").setValue([540,600]); TR(l,"scale").setValue([100,100]); })();

// grade + vignette live inside the cut so every use of the footage matches
var gr = cutComp.layers.addSolid([1,1,1], "GRADE (adjustment)", W, H, 1, DUR); gr.adjustmentLayer = true;
var bc = gr.property("ADBE Effect Parade").addProperty("ADBE Brightness & Contrast 2");
bc.property("ADBE Brightness & Contrast 2-0001").setValue(-3); bc.property("ADBE Brightness & Contrast 2-0002").setValue(8);
try { var vb = gr.property("ADBE Effect Parade").addProperty("ADBE Vibrance"); vb.property("ADBE Vibrance-0002").setValue(10); } catch (e) {}
var vg = cutComp.layers.addSolid(rgb(NAVY), "VIGNETTE", W, H, 1, DUR);
addMask(vg, ellShape(540, 820, 760, 1100), 700, true, "Vignette");
TR(vg,"op").setValue(55);

// ---------- main comp ----------
var main = proj.items.addComp("MediaQ_Hiring_Reel_MAIN", W, H, 1, DUR, FPS);
main.parentFolder = fComp; main.bgColor = rgb(NAVY);
var voice = main.layers.add(cutComp); voice.name = "VOICE (your audio – 1 layer)"; voice.enabled = false; voice.audioEnabled = true;
voice.label = 11;

marker(main, 0.0, "S01 hook");
marker(main, 1.4, "S02 pill");
marker(main, 3.0, "S03 cards");
marker(main, 6.2, "S04 hiring");
marker(main, 8.95, "S05 best");
marker(main, 11.75, "S06 search");
marker(main, 14.7, "S07 depends");
marker(main, 15.7, "S08 money");
marker(main, 19.6, "S09 factors");
marker(main, 24.0, "S10 resp");
marker(main, 29.15, "S11 r1");
marker(main, 34.42, "S12 r2");
marker(main, 37.32, "S13 r3");
marker(main, 39.55, "S14 r4");
marker(main, 42.18, "S15 r5");
marker(main, 45.35, "S16 editorial");
marker(main, 48.75, "S17 check");
marker(main, 52.5, "S18 card");
marker(main, 55.25, "S19 end");

// ================= BACKGROUNDS =================
var bg = main.layers.addSolid(rgb(NAVY), "S04 | BG Navy", W, H, 1, DUR); life(bg, 6.2, 8.95);
var gl = main.layers.addSolid(rgb(BLUE), "S04 | BG Glow", W, H, 1, DUR); life(gl, 6.2, 8.95); TR(gl,"op").setValue(55);
addMask(gl, ellShape(540, 1500, 700, 700), 600, false, "Glow");
var gc = main.layers.addSolid(rgb(CYAN), "S04 | BG Glow Top", W, H, 1, DUR); life(gc, 6.2, 8.95); TR(gc,"op").setValue(18);
addMask(gc, ellShape(900, 200, 420, 420), 400, false, "Glow");
var S1 = shp(main, "S04 | BG Grid", [0,0], 6.2, 8.95);
TR(S1,"anc").setValue([0,0]); var gv = rect(S1, "Vertical lines", 1.5, 2120, 0, [0, 960.0], ICE, 100);
var rep = gv.property("ADBE Vectors Group").addProperty("ADBE Vector Filter - Repeater"); rep.property("ADBE Vector Repeater Copies").setValue(13); rep.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position").setValue([90,0]);
var gh = rect(S1, "Horizontal lines", 1080, 1.5, 0, [540.0, -90], ICE, 100);
var rep2 = gh.property("ADBE Vectors Group").addProperty("ADBE Vector Filter - Repeater"); rep2.property("ADBE Vector Repeater Copies").setValue(24); rep2.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position").setValue([0,90]);
TR(S1,"op").setValue(3.5);
K(TR(S1,"pos"), 6.2, [0,0], 8.95, [0,55.0], "lin");
var ice = main.layers.addSolid([1,1,1], "S08 | BG Ice", W, H, 1, DUR); life(ice, 15.7, 19.6);
var rp = ice.property("ADBE Effect Parade").addProperty("ADBE Ramp"); rp.property("ADBE Ramp-0001").setValue([540,0]); rp.property("ADBE Ramp-0002").setValue(rgb([246,250,255])); rp.property("ADBE Ramp-0003").setValue([540,1920]); rp.property("ADBE Ramp-0004").setValue(rgb([218,234,255]));
var S2 = shp(main, "S08 | BG Blobs", [0,0], 15.7, 19.6);
TR(S2,"anc").setValue([0,0]); TR(S2,"op").setValue(22);
var bgb = ell(S2, "Blob 1", 660, 660, [200,450], BLUE, 100);
setExpr(GT(bgb,"pos"), "value + [40*Math.sin(time*0.8+0), 30*Math.cos(time*0.7+0)]");
var bgb = ell(S2, "Blob 2", 600, 600, [900,700], CYAN, 100);
setExpr(GT(bgb,"pos"), "value + [40*Math.sin(time*0.8+1), 30*Math.cos(time*0.7+1)]");
var bgb = ell(S2, "Blob 3", 760, 760, [300,1550], BLUE, 100);
setExpr(GT(bgb,"pos"), "value + [40*Math.sin(time*0.8+2), 30*Math.cos(time*0.7+2)]");
var bgb = ell(S2, "Blob 4", 520, 520, [950,1650], [120,170,255], 100);
setExpr(GT(bgb,"pos"), "value + [40*Math.sin(time*0.8+3), 30*Math.cos(time*0.7+3)]");
blurFX(S2, 110);
var bg = main.layers.addSolid(rgb([3,8,15]), "S10 | BG Navy", W, H, 1, DUR); life(bg, 24.0, 29.15);
var gl = main.layers.addSolid(rgb(BLUE), "S10 | BG Glow", W, H, 1, DUR); life(gl, 24.0, 29.15); TR(gl,"op").setValue(55);
addMask(gl, ellShape(540, 2000, 700, 700), 600, false, "Glow");
var gc = main.layers.addSolid(rgb(CYAN), "S10 | BG Glow Top", W, H, 1, DUR); life(gc, 24.0, 29.15); TR(gc,"op").setValue(18);
addMask(gc, ellShape(900, 200, 420, 420), 400, false, "Glow");
var S3 = shp(main, "S10 | BG Grid", [0,0], 24.0, 29.15);
TR(S3,"anc").setValue([0,0]); var gv = rect(S3, "Vertical lines", 1.5, 2120, 0, [0, 960.0], ICE, 100);
var rep = gv.property("ADBE Vectors Group").addProperty("ADBE Vector Filter - Repeater"); rep.property("ADBE Vector Repeater Copies").setValue(13); rep.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position").setValue([90,0]);
var gh = rect(S3, "Horizontal lines", 1080, 1.5, 0, [540.0, -90], ICE, 100);
var rep2 = gh.property("ADBE Vectors Group").addProperty("ADBE Vector Filter - Repeater"); rep2.property("ADBE Vector Repeater Copies").setValue(24); rep2.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position").setValue([0,90]);
TR(S3,"op").setValue(3.5);
K(TR(S3,"pos"), 24.0, [0,0], 29.15, [0,103.0], "lin");
var bg = main.layers.addSolid(rgb(NAVY), "S16 | BG Navy", W, H, 1, DUR); life(bg, 45.35, 48.75);
var gl = main.layers.addSolid(rgb(BLUE), "S16 | BG Glow", W, H, 1, DUR); life(gl, 45.35, 48.75); TR(gl,"op").setValue(55);
addMask(gl, ellShape(540, 2100, 700, 700), 600, false, "Glow");
var gc = main.layers.addSolid(rgb(CYAN), "S16 | BG Glow Top", W, H, 1, DUR); life(gc, 45.35, 48.75); TR(gc,"op").setValue(18);
addMask(gc, ellShape(900, 200, 420, 420), 400, false, "Glow");
var S4 = shp(main, "S16 | BG Grid", [0,0], 45.35, 48.75);
TR(S4,"anc").setValue([0,0]); var gv = rect(S4, "Vertical lines", 1.5, 2120, 0, [0, 960.0], ICE, 100);
var rep = gv.property("ADBE Vectors Group").addProperty("ADBE Vector Filter - Repeater"); rep.property("ADBE Vector Repeater Copies").setValue(13); rep.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position").setValue([90,0]);
var gh = rect(S4, "Horizontal lines", 1080, 1.5, 0, [540.0, -90], ICE, 100);
var rep2 = gh.property("ADBE Vectors Group").addProperty("ADBE Vector Filter - Repeater"); rep2.property("ADBE Vector Repeater Copies").setValue(24); rep2.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position").setValue([0,90]);
TR(S4,"op").setValue(3.5);
K(TR(S4,"pos"), 45.35, [0,0], 48.75, [0,68.0], "lin");
var bg = main.layers.addSolid(rgb(NAVY), "S18 | BG Navy", W, H, 1, DUR); life(bg, 52.5, 56.867);
var gl = main.layers.addSolid(rgb(BLUE), "S18 | BG Glow", W, H, 1, DUR); life(gl, 52.5, 56.867); TR(gl,"op").setValue(55);
addMask(gl, ellShape(540, 1500, 700, 700), 600, false, "Glow");
var gc = main.layers.addSolid(rgb(CYAN), "S18 | BG Glow Top", W, H, 1, DUR); life(gc, 52.5, 56.867); TR(gc,"op").setValue(18);
addMask(gc, ellShape(900, 200, 420, 420), 400, false, "Glow");
var S5 = shp(main, "S18 | BG Grid", [0,0], 52.5, 56.867);
TR(S5,"anc").setValue([0,0]); var gv = rect(S5, "Vertical lines", 1.5, 2120, 0, [0, 960.0], ICE, 100);
var rep = gv.property("ADBE Vectors Group").addProperty("ADBE Vector Filter - Repeater"); rep.property("ADBE Vector Repeater Copies").setValue(13); rep.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position").setValue([90,0]);
var gh = rect(S5, "Horizontal lines", 1080, 1.5, 0, [540.0, -90], ICE, 100);
var rep2 = gh.property("ADBE Vectors Group").addProperty("ADBE Vector Filter - Repeater"); rep2.property("ADBE Vector Repeater Copies").setValue(24); rep2.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position").setValue([0,90]);
TR(S5,"op").setValue(3.5);
K(TR(S5,"pos"), 52.5, [0,0], 56.867, [0,87.334], "lin");
var S6 = shp(main, "S18 | Particles", [0,0], 52.5, 56.867);
TR(S6,"anc").setValue([0,0]);
ell(S6, "p1", 7.222, 7.222, [911.976,1621.29], CYAN, 35);
ell(S6, "p2", 4.19, 4.19, [145.113,621.759], CYAN, 35);
ell(S6, "p3", 6.967, 6.967, [1032.517,205.111], CYAN, 35);
ell(S6, "p4", 5.315, 5.315, [257.002,316.703], CYAN, 35);
ell(S6, "p5", 5.373, 5.373, [254.932,216.878], CYAN, 35);
ell(S6, "p6", 7.826, 7.826, [672.734,1053.494], CYAN, 35);
ell(S6, "p7", 3.906, 3.906, [856.807,1227.699], CYAN, 35);
ell(S6, "p8", 3.825, 3.825, [349.739,128.417], CYAN, 35);
ell(S6, "p9", 6.562, 6.562, [244.842,1854.565], CYAN, 35);
ell(S6, "p10", 6.242, 6.242, [500.048,854.667], CYAN, 35);
ell(S6, "p11", 5.695, 5.695, [617.115,1746.757], CYAN, 35);
ell(S6, "p12", 5.852, 5.852, [488.57,1534.302], CYAN, 35);
ell(S6, "p13", 4.644, 4.644, [512.536,1404.54], CYAN, 35);
ell(S6, "p14", 4.049, 4.049, [279.729,160.359], CYAN, 35);
ell(S6, "p15", 6.197, 6.197, [115.375,684.285], CYAN, 35);
ell(S6, "p16", 4.359, 4.359, [1042.462,1685.951], CYAN, 35);
ell(S6, "p17", 5.741, 5.741, [390.445,923.994], CYAN, 35);
ell(S6, "p18", 4.218, 4.218, [563.743,1778.521], CYAN, 35);
ell(S6, "p19", 7.568, 7.568, [195.766,1099.347], CYAN, 35);
ell(S6, "p20", 3.213, 3.213, [731.296,948.159], CYAN, 35);
ell(S6, "p21", 4.539, 4.539, [978.091,1481.455], CYAN, 35);
ell(S6, "p22", 5.226, 5.226, [178.145,1162.061], CYAN, 35);
ell(S6, "p23", 3.354, 3.354, [1034.866,390.033], CYAN, 35);
ell(S6, "p24", 6.421, 6.421, [998.854,994.963], CYAN, 35);
ell(S6, "p25", 3.367, 3.367, [769.33,1431.474], CYAN, 35);
ell(S6, "p26", 5.254, 5.254, [407.119,852.402], CYAN, 35);
ell(S6, "p27", 7.072, 7.072, [807.075,867.966], CYAN, 35);
ell(S6, "p28", 5.53, 5.53, [700.377,928.191], CYAN, 35);
ell(S6, "p29", 6.658, 6.658, [121.994,1246.847], CYAN, 35);
ell(S6, "p30", 3.73, 3.73, [591.969,174.256], CYAN, 35);
ell(S6, "p31", 4.018, 4.018, [582.208,738.633], CYAN, 35);
ell(S6, "p32", 7.562, 7.562, [13.261,1843.825], CYAN, 35);
ell(S6, "p33", 4.853, 4.853, [83.616,122.464], CYAN, 35);
ell(S6, "p34", 5.02, 5.02, [615.955,1640.659], CYAN, 35);
ell(S6, "p35", 3.741, 3.741, [571.25,1528.06], CYAN, 35);
ell(S6, "p36", 7.39, 7.39, [592.59,241.574], CYAN, 35);
ell(S6, "p37", 3.653, 3.653, [354.997,1491.702], CYAN, 35);
ell(S6, "p38", 7.136, 7.136, [736.565,75.961], CYAN, 35);
ell(S6, "p39", 4.205, 4.205, [690.632,1854.835], CYAN, 35);
ell(S6, "p40", 4.201, 4.201, [226.639,368.755], CYAN, 35);
K(TR(S6,"pos"), 52.5, [0,0], 56.867, [0,-180], "lin");
K(TR(S6,"op"), 52.5, 0, 53.025, 100, "out");

// ================= FOOTAGE (video only) =================
var F7 = main.layers.add(cutComp); F7.name = "S01 | Footage"; F7.audioEnabled = false; life(F7, 0, 1.4);
TR(F7,"anc").setValue([540,600]); TR(F7,"pos").setValue([540,600]); TR(F7,"scale").setValue([100,100]);
K(TR(F7,"scale"), 0, [128,128], 0.55, [100,100], "out");
var F8 = main.layers.add(cutComp); F8.name = "S02 | Footage"; F8.audioEnabled = false; life(F8, 1.4, 3.0);
TR(F8,"anc").setValue([540,600]); TR(F8,"pos").setValue([540,600]); TR(F8,"scale").setValue([100,100]);
K(TR(F8,"scale"), 1.4, [100,100], 3.0, [104,104], "lin");
var F9 = main.layers.add(cutComp); F9.name = "S03 | Footage"; F9.audioEnabled = false; life(F9, 3.0, 6.2);
TR(F9,"anc").setValue([540,600]); TR(F9,"pos").setValue([540,600]); TR(F9,"scale").setValue([100,100]);
K(TR(F9,"scale"), 3.0, [100,100], 6.04, [106,106], "lin");
K(TR(F9,"scale"), 6.04, [106,106], 6.2, [143,143], "in");
// (S03 has two moves: slow push, then a fast push-through into the next scene)
var F10 = main.layers.add(cutComp); F10.name = "S05 | Footage"; F10.audioEnabled = false; life(F10, 8.95, 11.75);
TR(F10,"anc").setValue([540,600]); TR(F10,"pos").setValue([540,600]); TR(F10,"scale").setValue([100,100]);
K(TR(F10,"scale"), 8.95, [120,120], 9.4, [100,100], "out");
K(TR(F10,"scale"), 11.297, [100,100], 11.337, [112,112], "hold");
var F11 = main.layers.add(cutComp); F11.name = "S06 | Footage"; F11.audioEnabled = false; life(F11, 11.75, 14.7);
TR(F11,"anc").setValue([540,600]); TR(F11,"pos").setValue([540,600]); TR(F11,"scale").setValue([100,100]);
K(TR(F11,"scale"), 11.75, [100,100], 14.7, [106,106], "lin");
var F12 = main.layers.add(cutComp); F12.name = "S07 | Footage (B&W)"; F12.audioEnabled = false; life(F12, 14.7, 15.7);
TR(F12,"anc").setValue([540,600]); TR(F12,"pos").setValue([540,600]); TR(F12,"scale").setValue([100,100]);
K(TR(F12,"scale"), 14.7, [132,132], 15.3, [122,122], "out");
F12.property("ADBE Effect Parade").addProperty("ADBE Tint"); var bw = F12.property("ADBE Effect Parade").addProperty("ADBE Brightness & Contrast 2"); bw.property("ADBE Brightness & Contrast 2-0002").setValue(28); bw.property("ADBE Brightness & Contrast 2-0001").setValue(-5);
var F13 = main.layers.add(cutComp); F13.name = "S09 | Footage"; F13.audioEnabled = false; life(F13, 19.6, 24.0);
TR(F13,"anc").setValue([540,600]); TR(F13,"pos").setValue([540,600]); TR(F13,"scale").setValue([100,100]);
K(TR(F13,"scale"), 19.6, [120,120], 20.05, [100,100], "out");
var F14 = main.layers.add(cutComp); F14.name = "S10 | Footage in circle"; F14.audioEnabled = false; life(F14, 27.01, 29.15);
TR(F14,"anc").setValue([540,600]); TR(F14,"pos").setValue([540,1060]); TR(F14,"scale").setValue([72,72]);
var cm = addMask(F14, ellShape(540, 544.444, 416.667, 416.667), 0, false, "Circle");
K(cm.property("ADBE Mask Offset"), 27.01, -416.667, 27.61, 0, "out");
K(cm.property("ADBE Mask Offset"), 28.95, 0, 29.17, 1500, "in");
K(TR(F14,"scale"), 28.95, [72,72], 29.17, [100,100], "in");
K(TR(F14,"pos"), 28.95, [540,1060], 29.17, [540,600], "in");
var F15 = main.layers.add(cutComp); F15.name = "S11 | Footage"; F15.audioEnabled = false; life(F15, 29.15, 34.42);
TR(F15,"anc").setValue([540,600]); TR(F15,"pos").setValue([540,600]); TR(F15,"scale").setValue([100,100]);
var F16 = main.layers.add(cutComp); F16.name = "S12 | Footage"; F16.audioEnabled = false; life(F16, 34.42, 37.32);
TR(F16,"anc").setValue([540,600]); TR(F16,"pos").setValue([540,600]); TR(F16,"scale").setValue([100,100]);
var F17 = main.layers.add(cutComp); F17.name = "S13 | Footage"; F17.audioEnabled = false; life(F17, 37.32, 39.55);
TR(F17,"anc").setValue([540,600]); TR(F17,"pos").setValue([540,600]); TR(F17,"scale").setValue([100,100]);
var F18 = main.layers.add(cutComp); F18.name = "S14 | Footage"; F18.audioEnabled = false; life(F18, 39.55, 42.18);
TR(F18,"anc").setValue([540,600]); TR(F18,"pos").setValue([540,600]); TR(F18,"scale").setValue([100,100]);
var F19 = main.layers.add(cutComp); F19.name = "S15 | Footage"; F19.audioEnabled = false; life(F19, 42.18, 45.35);
TR(F19,"anc").setValue([540,600]); TR(F19,"pos").setValue([540,600]); TR(F19,"scale").setValue([100,100]);
var F20 = main.layers.add(cutComp); F20.name = "S17 | Footage"; F20.audioEnabled = false; life(F20, 48.75, 52.5);
TR(F20,"anc").setValue([540,600]); TR(F20,"pos").setValue([540,600]); TR(F20,"scale").setValue([100,100]);
K(TR(F20,"scale"), 48.75, [122,122], 49.2, [100,100], "out");
var F21 = main.layers.add(cutComp); F21.name = "S18 | Footage card"; F21.audioEnabled = false; life(F21, 52.5, 56.867);
TR(F21,"anc").setValue([540,960]); TR(F21,"pos").setValue([540,960]); TR(F21,"scale").setValue([100,100]);
K(TR(F21,"scale"), 52.5, [100,100], 53.2, [60,60], "inout");
K(TR(F21,"pos"), 52.5, [540,960], 53.2, [540,800], "inout");
K(TR(F21,"scale"), 55.25, [60,60], 56.65, [57.6,57.6], "inout");
addMask(F21, rrShape(0, 0, 1080, 1920, 93), 0, false, "Rounded card"); shadowFX(F21, 50, 30, 80);

// ================= S01 HOOK =================
var T22 = txt(main, "S01 | MediaQ wordmark (behind head)", "MediaQ", "InterDisplay-ExtraBold", 228, WHITE, [540,640], "c", 0, 1.45, 0, null);
acc(T22, 5, 6, "InterDisplay-ExtraBold", 228, CYAN);
midAnchor(T22, 228);
wordPop(T22, 0.62, 1.215, 120, 14, 1);
K(TR(T22,"scale"), 1.12, [100,100], 1.44, [20.18,20.18], "inout");
K(TR(T22,"pos"), 1.12, [540,557.92], 1.44, [540,148.44], "inout");
glowFX(T22, 30, 0.35);
var roto = main.layers.add(cutComp); roto.name = "S01 | SUBJECT CUTOUT (swap Keylight for Roto Brush)"; roto.audioEnabled = false; life(roto, 0.55, 1.24);
TR(roto,"anc").setValue([540,600]); TR(roto,"pos").setValue([540,600]);
try { var kl = roto.property("ADBE Effect Parade").addProperty("Keylight 906"); kl.property("Screen Colour").setValue([0.02,0.36,0.58]); } catch (e) { try { var lk = roto.property("ADBE Effect Parade").addProperty("ADBE Linear Color Key"); lk.property(2).setValue([0.02,0.36,0.58]); } catch (e2) { WARN.push("Add Roto Brush to the SUBJECT CUTOUT layer"); } }
addMask(roto, rrShape(250, 0, 580, 1300, 0), 6, false, "Head area");

// ================= S02 PILL =================
var S23 = shp(main, "S02 | Pill", [540,1180], 1.4, 3.0);
glass(S23, 767.0, 120, 60);
borderLight(S23, 767.0, 120, 60, CYAN, 3, 1.4, 3.0, 1.6);
star(S23, "Star", 22, [-323.5, 0], AMBER);
K(TR(S23,"scale"), 1.42, [0,100], 1.87, [100,100], "out");
glowFX(S23, 16, 0.3); glassBlur(main, S23, 24);
var T24 = txt(main, "S02 | Pill text", "The best content agency", "InterDisplay-Bold", 54, WHITE, [266.5,1198], "l", 1.4, 3.0, 0, null);
acc(T24, 4, 8, "InstrumentSerif-Italic", 70, CYAN);
wordPop(T24, 1.39, 2.57, 40, 8, 3);

// ================= S03 FLOATING CARDS =================
var S25 = shp(main, "S03 | Card Business owners", [210,780], 3.64, 6.2);
glass(S25, 340, 160, 30); TR(S25,"rot").setValue(-4);
shadowFX(S25, 35, 18, 40);
K(TR(S25,"scale"), 3.64, [60,60], 4.19, [100,100], "out");
K(TR(S25,"op"), 3.64, 0, 4.053, 100, "out");
setExpr(TR(S25,"pos"), "value + [0, 9*Math.sin(time*2.1+0)]");
K(TR(S25,"pos"), 3.64, [210,870], 4.19, [210,780], "out");
K(TR(S25,"pos"), 6.04, [210,780], 6.2, [-690,510.0], "in");
var T26 = txt(main, "S03 | Business owners label", "Business owners", "Inter-SemiBold", 26, ICE, [-144,-28], "l", 3.64, 6.2, 0, 75);
kid(T26, S25); TR(T26,"pos").setValue([-144,-28]);
var g27 = grp(S25, "Avatar 1"); GT(g27,"pos").setValue([-120, 25]);
ell(g27, "ring", 54, 54, [0,0], NAVY, 100); ell(g27, "disc", 48, 48, [0,0], BLUE, 100); ell(g27, "head", 16, 16, [0,-8], WHITE, 85); ell(g27, "body", 26, 14, [0,10], WHITE, 85);
K(GT(g27,"scale"), 3.79, [0,0], 4.14, [100,100], "out");
var g28 = grp(S25, "Avatar 2"); GT(g28,"pos").setValue([-74, 25]);
ell(g28, "ring", 54, 54, [0,0], NAVY, 100); ell(g28, "disc", 48, 48, [0,0], CYAN, 100); ell(g28, "head", 16, 16, [0,-8], WHITE, 85); ell(g28, "body", 26, 14, [0,10], WHITE, 85);
K(GT(g28,"scale"), 3.84, [0,0], 4.19, [100,100], "out");
var g29 = grp(S25, "Avatar 3"); GT(g29,"pos").setValue([-28, 25]);
ell(g29, "ring", 54, 54, [0,0], NAVY, 100); ell(g29, "disc", 48, 48, [0,0], AMBER, 100); ell(g29, "head", 16, 16, [0,-8], WHITE, 85); ell(g29, "body", 26, 14, [0,10], WHITE, 85);
K(GT(g29,"scale"), 3.89, [0,0], 4.24, [100,100], "out");
var g30 = grp(S25, "Avatar 4"); GT(g30,"pos").setValue([18, 25]);
ell(g30, "ring", 54, 54, [0,0], NAVY, 100); ell(g30, "disc", 48, 48, [0,0], [130,160,255], 100); ell(g30, "head", 16, 16, [0,-8], WHITE, 85); ell(g30, "body", 26, 14, [0,10], WHITE, 85);
K(GT(g30,"scale"), 3.94, [0,0], 4.29, [100,100], "out");
var g31 = grp(S25, "Avatar 5"); GT(g31,"pos").setValue([64, 25]);
ell(g31, "ring", 54, 54, [0,0], NAVY, 100); ell(g31, "disc", 48, 48, [0,0], [60,200,170], 100); ell(g31, "head", 16, 16, [0,-8], WHITE, 85); ell(g31, "body", 26, 14, [0,10], WHITE, 85);
K(GT(g31,"scale"), 3.99, [0,0], 4.34, [100,100], "out");
var S32 = shp(main, "S03 | Card Growth", [870,745], 4.26, 6.2);
glass(S32, 340, 290, 30); TR(S32,"rot").setValue(5);
shadowFX(S32, 35, 18, 40);
K(TR(S32,"scale"), 4.26, [60,60], 4.81, [100,100], "out");
K(TR(S32,"op"), 4.26, 0, 4.672, 100, "out");
setExpr(TR(S32,"pos"), "value + [0, 9*Math.sin(time*2.1+1.3)]");
K(TR(S32,"pos"), 4.26, [870,835], 4.81, [870,745], "out");
K(TR(S32,"pos"), 6.04, [870,745], 6.2, [1770,295.0], "in");
var T33 = txt(main, "S03 | Growth label", "Growth", "Inter-SemiBold", 26, ICE, [-144,-95], "l", 4.26, 6.2, 0, 75);
kid(T33, S32); TR(T33,"pos").setValue([-144,-95]);
var T34 = txt(main, "S03 | Scale word", "Scale", "InterDisplay-ExtraBold", 60, CYAN, [-144,-25], "l", 4.26, 6.2, 0, null);
kid(T34, S32); TR(T34,"pos").setValue([-144,-25]);
var arw = pth(S32, "Arrow", [[0,18],[30,-12]], false, [36.0, -55], null, 0, CYAN, 6); pth(S32, "Arrow head", [[14,-12],[30,-12],[30,4]], false, [36.0, -55], null, 0, CYAN, 6);
var g35 = rect(S32, "Bar 1", 34, 30.0, 9, [0,0], BLUE, 100); GT(g35,"anc").setValue([0, 15.0]); GT(g35,"pos").setValue([-125, 117]);
K(GT(g35,"scale"), 4.43, [100,0], 4.93, [100,100], "out");
var g36 = rect(S32, "Bar 2", 34, 45.6, 9, [0,0], BLUE, 100); GT(g36,"anc").setValue([0, 22.8]); GT(g36,"pos").setValue([-76, 117]);
K(GT(g36,"scale"), 4.49, [100,0], 4.99, [100,100], "out");
var g37 = rect(S32, "Bar 3", 34, 39.6, 9, [0,0], BLUE, 100); GT(g37,"anc").setValue([0, 19.8]); GT(g37,"pos").setValue([-27, 117]);
K(GT(g37,"scale"), 4.55, [100,0], 5.05, [100,100], "out");
var g38 = rect(S32, "Bar 4", 34, 66.0, 9, [0,0], BLUE, 100); GT(g38,"anc").setValue([0, 33.0]); GT(g38,"pos").setValue([22, 117]);
K(GT(g38,"scale"), 4.61, [100,0], 5.11, [100,100], "out");
var g39 = rect(S32, "Bar 5", 34, 86.4, 9, [0,0], BLUE, 100); GT(g39,"anc").setValue([0, 43.2]); GT(g39,"pos").setValue([71, 117]);
K(GT(g39,"scale"), 4.67, [100,0], 5.17, [100,100], "out");
var g40 = rect(S32, "Bar 6", 34, 120.0, 9, [0,0], BLUE, 100); GT(g40,"anc").setValue([0, 60.0]); GT(g40,"pos").setValue([120, 117]);
K(GT(g40,"scale"), 4.73, [100,0], 5.23, [100,100], "out");
var S41 = shp(main, "S03 | Card Premium", [235,1405], 5.06, 6.2);
glass(S41, 330, 150, 30); TR(S41,"rot").setValue(-3);
shadowFX(S41, 35, 18, 40);
K(TR(S41,"scale"), 5.06, [60,60], 5.61, [100,100], "out");
K(TR(S41,"op"), 5.06, 0, 5.473, 100, "out");
setExpr(TR(S41,"pos"), "value + [0, 9*Math.sin(time*2.1+2.2)]");
K(TR(S41,"pos"), 5.06, [235,1495], 5.61, [235,1405], "out");
K(TR(S41,"pos"), 6.04, [235,1405], 6.2, [-485.0,1945.0], "in");
ell(S41, "Play disc", 88, 88, [-93, 0], BLUE, 100); pth(S41, "Play icon", [[-103,-20],[-103,20],[-71,0]], true, [0,0], WHITE, 100);
var T42 = txt(main, "S03 | Premium label", "Premium content", "Inter-SemiBold", 26, WHITE, [-29,-9], "l", 5.06, 6.2, 0, null);
kid(T42, S41); TR(T42,"pos").setValue([-29,-9]);
star(S41, "Star 1", 12, [-17, 25], AMBER);
star(S41, "Star 2", 12, [13, 25], AMBER);
star(S41, "Star 3", 12, [43, 25], AMBER);
star(S41, "Star 4", 12, [73, 25], AMBER);
star(S41, "Star 5", 12, [103, 25], AMBER);
glassBlur(main, S25, 22);
glassBlur(main, S32, 22);
glassBlur(main, S41, 22);

// ================= S04 NOW HIRING (full screen) =================
var N43 = nul(main, "S04 | Group (scale in / push out)", [540,900], 6.2, 8.95);
K(TR(N43,"scale"), 6.2, [112,112], 6.7, [100,100], "out");
K(TR(N43,"scale"), 8.8, [100,100], 8.95, [170,170], "in");
var S44 = shp(main, "S04 | NOW HIRING chip", [0,-260], 6.2, 8.95);
kid(S44, N43); TR(S44,"pos").setValue([0,-260]);
rect(S44, "Chip", 260.0, 60, 30, [0,0], BLUE, 22, CYAN, 2, 60);
var dot = ell(S44, "Live dot", 16, 16, [-100.0, 0], CYAN, 100); setExpr(GT(dot,"op"), "60 + 40*Math.sin(time*9)");
K(TR(S44,"scale"), 6.25, [0,0], 6.65, [100,100], "out");
var T45 = txt(main, "S04 | NOW HIRING text", "NOW HIRING", "Inter-Bold", 26, CYAN, [-80.0,9], "l", 6.2, 8.95, 115, null);
kid(T45, S44); TR(T45,"pos").setValue([-80.0,9]);
var S46 = shp(main, "S04 | Prompt bar", [0,-105], 6.2, 8.95);
kid(S46, N43); TR(S46,"pos").setValue([0,-105]);
glass(S46, 920, 130, 65); borderLight(S46, 920, 130, 65, CYAN, 3, 6.2, 8.95, 1.2);
ell(S46, "Send", 80, 80, [392, 0], BLUE, 100); pth(S46, "Send arrow", [[0,16],[0,-16]], false, [392,0], null, 0, WHITE, 5); pth(S46, "Send arrow head", [[-13,-3],[0,-16],[13,-3]], false, [392,0], null, 0, WHITE, 5);
K(TR(S46,"scale"), 6.32, [0,100], 6.82, [100,100], "out");
glowFX(S46, 22, 0.35); glassBlur(main, S46, 24);
var T47 = txt(main, "S04 | Typed line", "Looking for full-time editors", "Inter-Medium", 46, WHITE, [-400,-88], "l", 6.2, 8.95, 0, null);
kid(T47, N43); TR(T47,"pos").setValue([-400,-88]);
slider(T47, "Type %", 6.5, 0, 8.637, 100, "lin");
setExpr(T47.property("ADBE Text Properties").property("ADBE Text Document"), "var s=\"Looking for full-time editors\"; var k=effect(\"Type %\")(\"Slider\")/100; var n=Math.round(s.length*k); var c=(k<1||(time*2.2)%1<0.6)?\"|\":\"\"; s.substr(0,n)+c;");
var S48 = shp(main, "S04 | Result card", [0,125], 6.2, 8.95);
kid(S48, N43); TR(S48,"pos").setValue([0,125]);
glass(S48, 920, 250, 40);
K(TR(S48,"pos"), 8.367, [0,205], 8.867, [0,125], "out");
K(TR(S48,"op"), 8.367, 0, 8.742, 100, "out");
var T49 = txt(main, "S04 | Open position", "Open position", "Inter-SemiBold", 26, CYAN, [-410,-63], "l", 6.2, 8.95, 38, null);
kid(T49, S48); TR(T49,"pos").setValue([-410,-63]);
var T50 = txt(main, "S04 | Job title", "Full-time Video Editor", "InterDisplay-Bold", 60, WHITE, [-410,13], "l", 6.2, 8.95, 0, null);
kid(T50, S48); TR(T50,"pos").setValue([-410,13]);
var S51 = shp(main, "S04 | Skill chip 1", [-360.5,69], 6.2, 8.95);
kid(S51, S48); TR(S51,"pos").setValue([-360.5,69]);
rect(S51, "Chip", 99.0, 48, 24, [0,0], ICE, 12);
K(TR(S51,"scale"), 8.487, [0,0], 8.837, [100,100], "out");
var T52 = txt(main, "S04 | Skill Reels", "Reels", "Inter-SemiBold", 24, ICE, [0,8], "c", 6.2, 8.95, 0, null);
kid(T52, S51); TR(T52,"pos").setValue([0,8]);
var S53 = shp(main, "S04 | Skill chip 2", [-208.0,69], 6.2, 8.95);
kid(S53, S48); TR(S53,"pos").setValue([-208.0,69]);
rect(S53, "Chip", 182.0, 48, 24, [0,0], ICE, 12);
K(TR(S53,"scale"), 8.547, [0,0], 8.897, [100,100], "out");
var T54 = txt(main, "S04 | Skill After Effects", "After Effects", "Inter-SemiBold", 24, ICE, [0,8], "c", 6.2, 8.95, 0, null);
kid(T54, S53); TR(T54,"pos").setValue([0,8]);
var S55 = shp(main, "S04 | Skill chip 3", [-47.0,69], 6.2, 8.95);
kid(S55, S48); TR(S55,"pos").setValue([-47.0,69]);
rect(S55, "Chip", 116.0, 48, 24, [0,0], ICE, 12);
K(TR(S55,"scale"), 8.607, [0,0], 8.957, [100,100], "out");
var T56 = txt(main, "S04 | Skill Design", "Design", "Inter-SemiBold", 24, ICE, [0,8], "c", 6.2, 8.95, 0, null);
kid(T56, S55); TR(T56,"pos").setValue([0,8]);
var S57 = shp(main, "S04 | Skill chip 4", [107.5,69], 6.2, 8.95);
kid(S57, S48); TR(S57,"pos").setValue([107.5,69]);
rect(S57, "Chip", 169.0, 48, 24, [0,0], ICE, 12);
K(TR(S57,"scale"), 8.667, [0,0], 9.017, [100,100], "out");
var T58 = txt(main, "S04 | Skill Storytelling", "Storytelling", "Inter-SemiBold", 24, ICE, [0,8], "c", 6.2, 8.95, 0, null);
kid(T58, S57); TR(T58,"pos").setValue([0,8]);
glassBlur(main, S48, 24);

// ================= S05 STARS =================
var S59 = shp(main, "S05 | Stars", [540,300], 10.417, 11.75);
var g60 = grp(S59, "Star 1"); star(g60, "shape", 38, [0,0], AMBER); GT(g60,"pos").setValue([-192, 0]);
K(GT(g60,"scale"), 10.417, [0,0], 10.867, [100,100], "out");
var g61 = grp(S59, "Star 2"); star(g61, "shape", 38, [0,0], AMBER); GT(g61,"pos").setValue([-96, -6]);
K(GT(g61,"scale"), 10.477, [0,0], 10.927, [100,100], "out");
var g62 = grp(S59, "Star 3"); star(g62, "shape", 38, [0,0], AMBER); GT(g62,"pos").setValue([0, -14]);
K(GT(g62,"scale"), 10.537, [0,0], 10.987, [100,100], "out");
var g63 = grp(S59, "Star 4"); star(g63, "shape", 38, [0,0], AMBER); GT(g63,"pos").setValue([96, -6]);
K(GT(g63,"scale"), 10.597, [0,0], 11.047, [100,100], "out");
var g64 = grp(S59, "Star 5"); star(g64, "shape", 38, [0,0], AMBER); GT(g64,"pos").setValue([192, 0]);
K(GT(g64,"scale"), 10.657, [0,0], 11.107, [100,100], "out");
K(TR(S59,"scale"), 11.297, [100,100], 11.337, [112,112], "hold"); glowFX(S59, 16, 0.4);

// ================= S06 SEARCH =================
var S65 = shp(main, "S06 | Search bar", [540,860], 12.614, 14.7);
glass(S65, 920, 120, 60); borderLight(S65, 920, 120, 60, CYAN, 2.5, 11.75, 14.7, 1.0);
ell(S65, "Magnifier ring", 34, 34, [-396, -4], null, 0, ICE, 4); pth(S65, "Magnifier handle", [[0,0],[12,12]], false, [-384, 8], null, 0, ICE, 4);
K(TR(S65,"scale"), 12.614, [70,70], 13.114, [100,100], "out");
K(TR(S65,"op"), 12.614, 0, 12.914, 100, "out");
K(TR(S65,"scale"), 14.534, [100,100], 14.654, [100,100], "lin");
TR(S65,"scale").setValueAtTime(14.574, [96,96]);  // click squash (3rd key on purpose)
shadowFX(S65, 35, 14, 40); glowFX(S65, 14, 0.25); glassBlur(main, S65, 24);
var T66 = txt(main, "S06 | Placeholder", "Search", "Inter-Medium", 42, ICE, [190,874], "l", 12.614, 13.414, 0, 45);
var T67 = txt(main, "S06 | Typed question", "how much does MediaQ pay?", "Inter-Medium", 42, WHITE, [190,874], "l", 13.414, 14.7, 0, null);
slider(T67, "Type %", 13.414, 0, 14.514, 100, "lin");
setExpr(T67.property("ADBE Text Properties").property("ADBE Text Document"), "var s=\"how much does MediaQ pay?\"; var k=effect(\"Type %\")(\"Slider\")/100; var n=Math.round(s.length*k); var c=(k<1||(time*2.2)%1<0.6)?\"|\":\"\"; s.substr(0,n)+c;");
var S68 = shp(main, "S06 | Dropdown", [540,936], 14.464, 14.7);
var ddg = rect(S68, "Panel", 920, 250, 34, [0, 125], WHITE, 14, WHITE, 2, 28);
K(TR(S68,"scale"), 14.464, [100,0], 14.864, [100,100], "out");
glassBlur(main, S68, 24);
ell(S68, "Row icon 1", 24, 24, [-396, 50], null, 0, ICE, 3, 50);
var T69 = txt(main, "S06 | Suggestion 1", "MediaQ editor salary", "Inter-Regular", 32, ICE, [-356,62], "l", 14.464, 14.7, 0, 80);
kid(T69, S68); TR(T69,"pos").setValue([-356,62]);
ell(S68, "Row icon 2", 24, 24, [-396, 120], null, 0, ICE, 3, 50);
var T70 = txt(main, "S06 | Suggestion 2", "MediaQ pay per month", "Inter-Regular", 32, ICE, [-356,132], "l", 14.464, 14.7, 0, 80);
kid(T70, S68); TR(T70,"pos").setValue([-356,132]);
ell(S68, "Row icon 3", 24, 24, [-396, 190], null, 0, ICE, 3, 50);
var T71 = txt(main, "S06 | Suggestion 3", "how to join MediaQ", "Inter-Regular", 32, ICE, [-356,202], "l", 14.464, 14.7, 0, 80);
kid(T71, S68); TR(T71,"pos").setValue([-356,202]);
var S72 = shp(main, "S06 | Cursor", [1100,1150], 14.164, 14.7);
pth(S72, "Arrow", [[0,0],[0,50.6],[13.2,38.5],[23.1,60.5],[31.9,56.1],[22,35.2],[39.6,35.2]], true, [0,0], WHITE, 100, INK, 2.5); shadowFX(S72, 35, 6, 12);
K(TR(S72,"pos"), 14.164, [1100,1150], 14.514, [890,870], "inout");

// ================= S07 IT DEPENDS =================
var T73 = txt(main, "S07 | Well,", "Well,", "InterDisplay-Bold", 56, WHITE, [540,1060], "c", 14.7, 15.7, 0, null);
K(TR(T73,"pos"), 14.7, [540,1090], 15.0, [540,1060], "out");
K(TR(T73,"op"), 14.7, 0, 14.925, 100, "out");
var T74 = txt(main, "S07 | it depends.", "it depends.", "InstrumentSerif-Italic", 170, WHITE, [540,1230], "c", 14.954, 15.7, 0, null);
midAnchor(T74, 170);
K(TR(T74,"scale"), 14.954, [135,135], 15.354, [100,100], "out");
K(TR(T74,"op"), 14.954, 0, 15.254, 100, "out");
glowFX(T74, 22, 0.3);

// ================= S08 MONEY (full screen, light) =================
var N75 = nul(main, "S08 | Group", [540,1000], 15.7, 19.6);
K(TR(N75,"scale"), 15.7, [110,110], 16.15, [100,100], "out");
K(TR(N75,"pos"), 19.46, [540,1000], 19.6, [540,700], "in");
var T76 = txt(main, "S08 | It's anywhere from", "It's anywhere from", "Inter-Medium", 44, INK, [0,-280], "c", 15.7, 19.6, 0, 70);
kid(T76, N75); TR(T76,"pos").setValue([0,-280]);
K(TR(T76,"op"), 15.75, 0, 16.05, 70, "out");
var T77 = txt(main, "S08 | Amount $500 \u2192 $2,000", "$2,000", "InterDisplay-ExtraBold", 230, BLUE, [0,10], "c", 16.574, 19.6, 0, null);
kid(T77, N75); TR(T77,"pos").setValue([0,10]);
midAnchor(T77, 230);
slider(T77, "Amount", 17.954, 500, 18.704, 2000, "inout");
setExpr(T77.property("ADBE Text Properties").property("ADBE Text Document"), "var v=Math.round(effect(\"Amount\")(\"Slider\")/10)*10; \"$\"+v.toString().replace(/\\B(?=(\\d{3})+(?!\\d))/g, \",\");");
K(TR(T77,"scale"), 16.574, [55,55], 17.024, [100,100], "out");
K(TR(T77,"op"), 16.574, 0, 16.912, 100, "out");
var nr = T77.property("ADBE Effect Parade").addProperty("ADBE Ramp"); nr.property("ADBE Ramp-0001").setValue([0,-190]); nr.property("ADBE Ramp-0002").setValue(rgb(BLUE)); nr.property("ADBE Ramp-0003").setValue([0,10]); nr.property("ADBE Ramp-0004").setValue(rgb([12,70,160]));
var S78 = shp(main, "S08 | / month pill", [0,105], 17.704, 19.6);
kid(S78, N75); TR(S78,"pos").setValue([0,105]);
rect(S78, "Pill", 196.0, 66, 33, [0,0], BLUE, 100);
K(TR(S78,"scale"), 17.704, [0,0], 18.104, [100,100], "out");
var T79 = txt(main, "S08 | / month", "/ month", "Inter-SemiBold", 38, WHITE, [0,13], "c", 17.704, 19.6, 0, null);
kid(T79, S78); TR(T79,"pos").setValue([0,13]);
var S80 = shp(main, "S08 | Range slider", [0,300], 16.654, 19.6);
kid(S80, N75); TR(S80,"pos").setValue([0,300]);
rect(S80, "Track", 780, 16, 8, [0,0], INK, 10);
var fillg = rect(S80, "Fill", 780, 16, 8, [0,0], BLUE, 100); GT(fillg,"anc").setValue([-390,0]); GT(fillg,"pos").setValue([-390,0]);
K(GT(fillg,"scale"), 16.654, [0,100], 17.154, [22,100], "out");
K(GT(fillg,"scale"), 17.954, [22,100], 18.704, [100,100], "inout");
K(TR(S80,"op"), 16.654, 0, 17.029, 100, "out");
var S81 = shp(main, "S08 | Slider knob", [-390,300], 16.654, 19.6);
kid(S81, N75); TR(S81,"pos").setValue([-390,300]);
ell(S81, "Knob", 56, 56, [0,0], WHITE, 100, BLUE, 6); glowFX(S81, 14, 0.25);
K(TR(S81,"pos"), 16.654, [-390,300], 17.154, [-218.4,300], "out");
K(TR(S81,"pos"), 17.954, [-218.4,300], 18.704, [390,300], "inout");
var T82 = txt(main, "S08 | $500 label", "$500", "Inter-SemiBold", 32, INK, [-390,370], "l", 16.654, 19.6, 0, 60);
kid(T82, N75); TR(T82,"pos").setValue([-390,370]);
K(TR(T82,"op"), 16.654, 0, 17.029, 60, "out");
var T83 = txt(main, "S08 | $2,000 label", "$2,000", "Inter-SemiBold", 32, INK, [390,370], "r", 17.954, 19.6, 0, 60);
kid(T83, N75); TR(T83,"pos").setValue([390,370]);
K(TR(T83,"op"), 17.954, 0, 18.254, 60, "out");

// ================= S09 FACTOR BARS (under caption) =================
var S84 = shp(main, "S09 | Bar Task", [540,1297], 19.6, 24.0);
var gl_0 = rect(S84, "Glass", 470, 70, 18, [0,0], WHITE, 10, WHITE, 2, 28);
var hi_0 = rect(S84, "Highlight", 470, 70, 18, [0,0], BLUE, 100); GT(hi_0,"op").setValue(0);
var hr_0 = hi_0.property("ADBE Vectors Group").property(1).property("ADBE Vector Rect Size");
K(GT(hi_0,"op"), 20.4, 0, 20.65, 100, "out");
K(hr_0, 20.4, [470,70], 20.65, [560,84], "out");
K(GT(hi_0,"op"), 21.344, 100, 21.594, 35, "out"); K(hr_0, 21.344, [560,84], 21.594, [470,70], "out");
var ck_0 = pth(S84, "Check", [[-11.7,0],[-2.6,9.1],[13,-9.1]], false, [195,0], null, 0, WHITE, 5); var ckt_0 = trim(ck_0, 0, 0);
K(ckt_0.property("ADBE Vector Trim End"), 21.344, 0, 21.594, 100, "out");
K(TR(S84,"pos"), 19.65, [540,1357], 20.1, [540,1297], "out");
K(TR(S84,"op"), 19.65, 0, 19.913, 100, "out");
glassBlur(main, S84, 20);
var T85 = txt(main, "S09 | Task label", "Task", "InterDisplay-Bold", 38, WHITE, [0,14], "c", 19.6, 24.0, 0, null);
kid(T85, S84); TR(T85,"pos").setValue([0,14]);
midAnchor(T85, 38);
K(TR(T85,"scale"), 20.4, [100,100], 20.65, [121,121], "out");
K(TR(T85,"scale"), 21.344, [121,121], 21.594, [100,100], "out");
var S86 = shp(main, "S09 | Bar Experience", [540,1389], 19.6, 24.0);
var gl_1 = rect(S86, "Glass", 470, 70, 18, [0,0], WHITE, 10, WHITE, 2, 28);
var hi_1 = rect(S86, "Highlight", 470, 70, 18, [0,0], CYAN, 100); GT(hi_1,"op").setValue(0);
var hr_1 = hi_1.property("ADBE Vectors Group").property(1).property("ADBE Vector Rect Size");
K(GT(hi_1,"op"), 21.344, 0, 21.594, 100, "out");
K(hr_1, 21.344, [470,70], 21.594, [560,84], "out");
K(GT(hi_1,"op"), 23.364, 100, 23.614, 35, "out"); K(hr_1, 23.364, [560,84], 23.614, [470,70], "out");
var ck_1 = pth(S86, "Check", [[-11.7,0],[-2.6,9.1],[13,-9.1]], false, [195,0], null, 0, WHITE, 5); var ckt_1 = trim(ck_1, 0, 0);
K(ckt_1.property("ADBE Vector Trim End"), 23.364, 0, 23.614, 100, "out");
K(TR(S86,"pos"), 19.73, [540,1449], 20.18, [540,1389], "out");
K(TR(S86,"op"), 19.73, 0, 19.992, 100, "out");
glassBlur(main, S86, 20);
var T87 = txt(main, "S09 | Experience label", "Experience", "InterDisplay-Bold", 38, WHITE, [0,14], "c", 19.6, 24.0, 0, null);
kid(T87, S86); TR(T87,"pos").setValue([0,14]);
midAnchor(T87, 38);
K(TR(T87,"scale"), 21.344, [100,100], 21.594, [121,121], "out");
K(TR(T87,"scale"), 23.364, [121,121], 23.614, [100,100], "out");
var ff = fillFX(T87, WHITE); K(ff.property("ADBE Fill-0002"), 21.464, rgb(WHITE), 21.474, rgb(INK), "hold");
K(ff.property("ADBE Fill-0002"), 23.484, rgb(INK), 23.494, rgb(WHITE), "hold");
var S88 = shp(main, "S09 | Bar Skills", [540,1481], 19.6, 24.0);
var gl_2 = rect(S88, "Glass", 470, 70, 18, [0,0], WHITE, 10, WHITE, 2, 28);
var hi_2 = rect(S88, "Highlight", 470, 70, 18, [0,0], AMBER, 100); GT(hi_2,"op").setValue(0);
var hr_2 = hi_2.property("ADBE Vectors Group").property(1).property("ADBE Vector Rect Size");
K(GT(hi_2,"op"), 23.364, 0, 23.614, 100, "out");
K(hr_2, 23.364, [470,70], 23.614, [560,84], "out");
K(TR(S88,"pos"), 19.81, [540,1541], 20.26, [540,1481], "out");
K(TR(S88,"op"), 19.81, 0, 20.073, 100, "out");
glassBlur(main, S88, 20);
var T89 = txt(main, "S09 | Skills label", "Skills", "InterDisplay-Bold", 38, WHITE, [0,14], "c", 19.6, 24.0, 0, null);
kid(T89, S88); TR(T89,"pos").setValue([0,14]);
midAnchor(T89, 38);
K(TR(T89,"scale"), 23.364, [100,100], 23.614, [121,121], "out");
var ff = fillFX(T89, WHITE); K(ff.property("ADBE Fill-0002"), 23.484, rgb(WHITE), 23.494, rgb(INK), "hold");

// ================= S10 SECTION TITLE + TEAM CIRCLE =================
var N90 = nul(main, "S10 | Text group (moves up)", [0,0], 24.0, 29.15);
K(TR(N90,"pos"), 26.91, [0,0], 27.31, [0,-300], "inout");
var T91 = txt(main, "S10 | Now, here are the", "Now, here are the", "Inter-Medium", 42, ICE, [540,720], "c", 24.0, 29.15, 0, 60);
kid(T91, N90); TR(T91,"pos").setValue([540,720]);
K(TR(T91,"pos"), 24.02, [540,760], 24.37, [540,720], "out");
K(TR(T91,"op"), 24.02, 0, 24.3, 60, "out");
K(TR(T91,"op"), 26.91, 60, 27.26, 0, "inout");
var T92 = txt(main, "S10 | Key", "Key", "InterDisplay-Bold", 104, WHITE, [540,870], "c", 24.0, 29.15, 0, 100);
kid(T92, N90); TR(T92,"pos").setValue([540,870]);
K(TR(T92,"pos"), 24.8, [540,910], 25.2, [540,870], "out");
K(TR(T92,"op"), 24.8, 0, 25.12, 100, "out");
K(TR(T92,"op"), 26.91, 100, 27.26, 0, "inout");
var T93 = txt(main, "S10 | Responsibilities", "Responsibilities", "InterDisplay-Bold", 104, WHITE, [540,985], "c", 24.0, 29.15, 0, 100);
kid(T93, N90); TR(T93,"pos").setValue([540,985]);
K(TR(T93,"pos"), 25.08, [540,1025], 25.48, [540,985], "out");
K(TR(T93,"op"), 25.08, 0, 25.4, 100, "out");
K(TR(T93,"op"), 26.91, 100, 27.26, 0, "inout");
var T94 = txt(main, "S10 | &", "&", "InstrumentSerif-Italic", 70, ICE, [540,1075], "c", 24.0, 29.15, 0, 70);
kid(T94, N90); TR(T94,"pos").setValue([540,1075]);
K(TR(T94,"pos"), 25.97, [540,1115], 26.32, [540,1075], "out");
K(TR(T94,"op"), 25.97, 0, 26.25, 70, "out");
K(TR(T94,"op"), 26.91, 70, 27.26, 0, "inout");
var T95 = txt(main, "S10 | Qualifications", "Qualifications", "InstrumentSerif-Italic", 140, CYAN, [540,1200], "c", 24.0, 29.15, 0, 100);
kid(T95, N90); TR(T95,"pos").setValue([540,1200]);
K(TR(T95,"pos"), 26.34, [540,1240], 26.79, [540,1200], "out");
K(TR(T95,"op"), 26.34, 0, 26.7, 100, "out");
K(TR(T95,"op"), 26.91, 100, 27.26, 0, "inout");
glowFX(T95, 20, 0.35);
var S96 = shp(main, "S10 | Glow ring", [540,1020], 27.01, 29.15);
ell(S96, "Ring", 612, 612, [0,0], null, 0, BLUE, 10); var rgl = ell(S96, "Ring light", 612, 612, [0,0], null, 0, CYAN, 10); var rtr = trim(rgl, 0, 35, 0);
K(rtr.property("ADBE Vector Trim Offset"), 27.01, 0, 29.15, 256.8, "lin");
K(TR(S96,"scale"), 27.01, [0,0], 27.61, [100,100], "out");
K(TR(S96,"scale"), 28.95, [100,100], 29.17, [430,430], "in");
K(TR(S96,"op"), 28.95, 100, 29.15, 0, "in"); glowFX(S96, 26, 0.45);
var N97 = nul(main, "S10 | Team orbit (rotates)", [540,1020], 27.01, 29.15);
K(TR(N97,"rot"), 27.01, 0, 29.15, 42.915, "lin");
K(TR(N97,"scale"), 28.95, [100,100], 29.17, [430,430], "in");
var S98 = shp(main, "S10 | Team avatar 1", [0.0,-390.0], 28.31, 29.15);
kid(S98, N97); TR(S98,"pos").setValue([0.0,-390.0]);
ell(S98, "ring", 72, 72, [0,0], NAVY, 100); ell(S98, "disc", 64, 64, [0,0], BLUE, 100); ell(S98, "head", 20, 20, [0,-8], WHITE, 90); ell(S98, "body", 32, 17, [0,13], WHITE, 90);
K(TR(S98,"scale"), 28.31, [0,0], 28.71, [100,100], "out");
K(TR(S98,"op"), 28.95, 100, 29.15, 0, "in");
var S99 = shp(main, "S10 | Team avatar 2", [304.914,-243.161], 28.31, 29.15);
kid(S99, N97); TR(S99,"pos").setValue([304.914,-243.161]);
ell(S99, "ring", 72, 72, [0,0], NAVY, 100); ell(S99, "disc", 64, 64, [0,0], CYAN, 100); ell(S99, "head", 20, 20, [0,-8], WHITE, 90); ell(S99, "body", 32, 17, [0,13], WHITE, 90);
K(TR(S99,"scale"), 28.38, [0,0], 28.78, [100,100], "out");
K(TR(S99,"op"), 28.95, 100, 29.15, 0, "in");
var S100 = shp(main, "S10 | Team avatar 3", [380.222,86.783], 28.31, 29.15);
kid(S100, N97); TR(S100,"pos").setValue([380.222,86.783]);
ell(S100, "ring", 72, 72, [0,0], NAVY, 100); ell(S100, "disc", 64, 64, [0,0], AMBER, 100); ell(S100, "head", 20, 20, [0,-8], WHITE, 90); ell(S100, "body", 32, 17, [0,13], WHITE, 90);
K(TR(S100,"scale"), 28.45, [0,0], 28.85, [100,100], "out");
K(TR(S100,"op"), 28.95, 100, 29.15, 0, "in");
var S101 = shp(main, "S10 | Team avatar 4", [169.215,351.378], 28.31, 29.15);
kid(S101, N97); TR(S101,"pos").setValue([169.215,351.378]);
ell(S101, "ring", 72, 72, [0,0], NAVY, 100); ell(S101, "disc", 64, 64, [0,0], [130,160,255], 100); ell(S101, "head", 20, 20, [0,-8], WHITE, 90); ell(S101, "body", 32, 17, [0,13], WHITE, 90);
K(TR(S101,"scale"), 28.52, [0,0], 28.92, [100,100], "out");
K(TR(S101,"op"), 28.95, 100, 29.15, 0, "in");
var S102 = shp(main, "S10 | Team avatar 5", [-169.215,351.378], 28.31, 29.15);
kid(S102, N97); TR(S102,"pos").setValue([-169.215,351.378]);
ell(S102, "ring", 72, 72, [0,0], NAVY, 100); ell(S102, "disc", 64, 64, [0,0], [60,200,170], 100); ell(S102, "head", 20, 20, [0,-8], WHITE, 90); ell(S102, "body", 32, 17, [0,13], WHITE, 90);
K(TR(S102,"scale"), 28.59, [0,0], 28.99, [100,100], "out");
K(TR(S102,"op"), 28.95, 100, 29.15, 0, "in");
var S103 = shp(main, "S10 | Team avatar 6", [-380.222,86.783], 28.31, 29.15);
kid(S103, N97); TR(S103,"pos").setValue([-380.222,86.783]);
ell(S103, "ring", 72, 72, [0,0], NAVY, 100); ell(S103, "disc", 64, 64, [0,0], CYAN, 100); ell(S103, "head", 20, 20, [0,-8], WHITE, 90); ell(S103, "body", 32, 17, [0,13], WHITE, 90);
K(TR(S103,"scale"), 28.66, [0,0], 29.06, [100,100], "out");
K(TR(S103,"op"), 28.95, 100, 29.15, 0, "in");
var S104 = shp(main, "S10 | Team avatar 7", [-304.914,-243.161], 28.31, 29.15);
kid(S104, N97); TR(S104,"pos").setValue([-304.914,-243.161]);
ell(S104, "ring", 72, 72, [0,0], NAVY, 100); ell(S104, "disc", 64, 64, [0,0], BLUE, 100); ell(S104, "head", 20, 20, [0,-8], WHITE, 90); ell(S104, "body", 32, 17, [0,13], WHITE, 90);
K(TR(S104,"scale"), 28.73, [0,0], 29.13, [100,100], "out");
K(TR(S104,"op"), 28.95, 100, 29.15, 0, "in");
var T105 = txt(main, "S10 | part of the team", "part of the team", "InterDisplay-Bold", 72, WHITE, [540,1560], "c", 28.41, 29.15, 0, null);
acc(T105, 8, 16, "InstrumentSerif-Italic", 96, ICE);
K(TR(T105,"pos"), 28.41, [540,1590], 28.76, [540,1560], "out");
K(TR(T105,"op"), 28.41, 0, 28.672, 100, "out");
K(TR(T105,"op"), 28.95, 100, 29.15, 0, "in");

// ================= REQUIREMENT COUNTER (S11–S15) =================
var T106 = txt(main, "REQ | REQUIREMENT label", "REQUIREMENT", "Inter-Bold", 24, CYAN, [70,300], "l", 29.15, 45.35, 167, null);
K(TR(T106,"op"), 29.3, 0, 29.637, 100, "out");
var S107 = shp(main, "REQ | Number matte (hidden)", [220,381], 29.15, 45.35);
rect(S107, "Matte", 360, 142, 0, [0,0], WHITE, 100);
var T108 = txt(main, "REQ | Number 01", "01", "InterDisplay-ExtraBold", 130, WHITE, [66,440], "l", 29.15, 34.72, 0, null);
K(TR(T108,"pos"), 29.3, [66,580], 29.7, [66,440], "out");
K(TR(T108,"pos"), 34.42, [66,440], 34.64, [66,300], "out");
matteTo(T108, S107);
var T109 = txt(main, "REQ | Number 02", "02", "InterDisplay-ExtraBold", 130, WHITE, [66,440], "l", 34.42, 37.62, 0, null);
K(TR(T109,"pos"), 34.49, [66,580], 34.89, [66,440], "out");
K(TR(T109,"pos"), 37.32, [66,440], 37.54, [66,300], "out");
matteTo(T109, S107);
var T110 = txt(main, "REQ | Number 03", "03", "InterDisplay-ExtraBold", 130, WHITE, [66,440], "l", 37.32, 39.85, 0, null);
K(TR(T110,"pos"), 37.39, [66,580], 37.79, [66,440], "out");
K(TR(T110,"pos"), 39.55, [66,440], 39.77, [66,300], "out");
matteTo(T110, S107);
var T111 = txt(main, "REQ | Number 04", "04", "InterDisplay-ExtraBold", 130, WHITE, [66,440], "l", 39.55, 42.48, 0, null);
K(TR(T111,"pos"), 39.62, [66,580], 40.02, [66,440], "out");
K(TR(T111,"pos"), 42.18, [66,440], 42.4, [66,300], "out");
matteTo(T111, S107);
var T112 = txt(main, "REQ | Number 05", "05", "InterDisplay-ExtraBold", 130, WHITE, [66,440], "l", 42.18, 45.35, 0, null);
K(TR(T112,"pos"), 42.25, [66,580], 42.65, [66,440], "out");
matteTo(T112, S107);
S107.enabled = false;
var S113 = shp(main, "REQ | Progress dots", [0,0], 29.15, 45.35);
TR(S113,"anc").setValue([0,0]);
rect(S113, "Dot 1", 24, 8, 4, [84, 484], ICE, 25);
rect(S113, "Dot 2", 24, 8, 4, [118, 484], ICE, 25);
rect(S113, "Dot 3", 24, 8, 4, [152, 484], ICE, 25);
rect(S113, "Dot 4", 24, 8, 4, [186, 484], ICE, 25);
rect(S113, "Dot 5", 24, 8, 4, [220, 484], ICE, 25);
var S114 = shp(main, "REQ | Active dot", [94,484], 29.15, 45.35);
rect(S114, "Active", 44, 8, 4, [0,0], CYAN, 100);
K(TR(S114,"pos"), 34.42, [94,484], 34.72, [128,484], "out");
K(TR(S114,"pos"), 37.32, [128,484], 37.62, [162,484], "out");
K(TR(S114,"pos"), 39.55, [162,484], 39.85, [196,484], "out");
K(TR(S114,"pos"), 42.18, [196,484], 42.48, [230,484], "out");
K(TR(S113,"op"), 29.3, 0, 29.637, 100, "out");
K(TR(S114,"op"), 29.3, 0, 29.637, 100, "out");

// ================= S11 REQ 01 – TIMELINE =================
var S115 = shp(main, "S11 | Timeline panel", [540,1422], 30.597, 34.42);
glass(S115, 980, 320, 36); shadowFX(S115, 30, 14, 40);
K(TR(S115,"pos"), 30.597, [540,1582], 31.097, [540,1422], "out");
K(TR(S115,"pos"), 34.24, [540,1422], 34.42, [540,2122], "in");
K(TR(S115,"op"), 30.597, 0, 30.972, 100, "out");
var T116 = txt(main, "S11 | Clip name", "Reel_Final.mp4", "Inter-SemiBold", 30, ICE, [-450,-98], "l", 30.597, 34.42, 0, 80);
kid(T116, S115); TR(T116,"pos").setValue([-450,-98]);
var S117 = shp(main, "S11 | Duration pill", [400,-104], 30.597, 34.42);
kid(S117, S115); TR(S117,"pos").setValue([400,-104]);
rect(S117, "Pill", 130, 56, 28, [0,0], CYAN, 20, CYAN, 2, 80);
var T118 = txt(main, "S11 | Duration", "0:10", "InterDisplay-Bold", 40, WHITE, [0,14], "c", 30.597, 34.42, 0, null);
kid(T118, S117); TR(T118,"pos").setValue([0,14]);
slider(T118, "Seconds", 32.247, 10, 33.797, 120, "inout");
setExpr(T118.property("ADBE Text Properties").property("ADBE Text Document"), "var s=Math.round(effect(\"Seconds\")(\"Slider\")); var m=Math.floor(s/60), r=s%60; m+\":\"+(r<10?\"0\":\"\")+r;");
var S119 = shp(main, "S11 | Timeline clips", [0,0], 30.597, 34.42);
kid(S119, S115); TR(S119,"pos").setValue([0,0]);
var g120 = rect(S119, "Track 1 clip 1", 252.0, 46, 12, [0,0], BLUE, 85); GT(g120,"anc").setValue([-126.0,0]); GT(g120,"pos").setValue([-450, -25]);
K(GT(g120,"scale"), 30.797, [20,100], 31.247, [100,100], "out");
K(GT(g120,"op"), 30.797, 0, 31.097, 100, "out");
var g121 = rect(S119, "Track 1 clip 2", 225.0, 46, 12, [0,0], BLUE, 85); GT(g121,"anc").setValue([-112.5,0]); GT(g121,"pos").setValue([-180.0, -25]);
K(GT(g121,"scale"), 30.847, [20,100], 31.297, [100,100], "out");
K(GT(g121,"op"), 30.847, 0, 31.147, 100, "out");
var g122 = rect(S119, "Track 1 clip 3", 315.0, 46, 12, [0,0], BLUE, 85); GT(g122,"anc").setValue([-157.5,0]); GT(g122,"pos").setValue([63.0, -25]);
K(GT(g122,"scale"), 30.897, [20,100], 31.347, [100,100], "out");
K(GT(g122,"op"), 30.897, 0, 31.197, 100, "out");
var g123 = rect(S119, "Track 2 clip 1", 288.0, 46, 12, [0,0], CYAN, 85); GT(g123,"anc").setValue([-144.0,0]); GT(g123,"pos").setValue([-378.0, 37]);
K(GT(g123,"scale"), 30.947, [20,100], 31.397, [100,100], "out");
K(GT(g123,"op"), 30.947, 0, 31.247, 100, "out");
var g124 = rect(S119, "Track 2 clip 2", 324.0, 46, 12, [0,0], CYAN, 85); GT(g124,"anc").setValue([-162.0,0]); GT(g124,"pos").setValue([-54.0, 37]);
K(GT(g124,"scale"), 30.997, [20,100], 31.447, [100,100], "out");
K(GT(g124,"op"), 30.997, 0, 31.297, 100, "out");
var g125 = rect(S119, "Track 3 clip 1", 855.0, 46, 12, [0,0], AMBER, 35); GT(g125,"anc").setValue([-427.5,0]); GT(g125,"pos").setValue([-450, 99]);
K(GT(g125,"scale"), 31.097, [20,100], 31.547, [100,100], "out");
K(GT(g125,"op"), 31.097, 0, 31.397, 100, "out");
var g126 = grp(S119, "Audio waveform");
rect(g126, "w0", 4, 8.0, 0, [-444, 99], null);
rect(g126, "w1", 4, 33.131, 0, [-436, 99], null);
rect(g126, "w2", 4, 26.256, 0, [-428, 99], null);
rect(g126, "w3", 4, 8.343, 0, [-420, 99], null);
rect(g126, "w4", 4, 21.474, 0, [-412, 99], null);
rect(g126, "w5", 4, 26.945, 0, [-404, 99], null);
rect(g126, "w6", 4, 27.15, 0, [-396, 99], null);
rect(g126, "w7", 4, 22.239, 0, [-388, 99], null);
rect(g126, "w8", 4, 9.848, 0, [-380, 99], null);
rect(g126, "w9", 4, 24.695, 0, [-372, 99], null);
rect(g126, "w10", 4, 33.689, 0, [-364, 99], null);
rect(g126, "w11", 4, 11.307, 0, [-356, 99], null);
rect(g126, "w12", 4, 33.708, 0, [-348, 99], null);
rect(g126, "w13", 4, 10.277, 0, [-340, 99], null);
rect(g126, "w14", 4, 29.672, 0, [-332, 99], null);
rect(g126, "w15", 4, 33.328, 0, [-324, 99], null);
rect(g126, "w16", 4, 26.464, 0, [-316, 99], null);
rect(g126, "w17", 4, 20.386, 0, [-308, 99], null);
rect(g126, "w18", 4, 19.621, 0, [-300, 99], null);
rect(g126, "w19", 4, 24.554, 0, [-292, 99], null);
rect(g126, "w20", 4, 32.01, 0, [-284, 99], null);
rect(g126, "w21", 4, 32.397, 0, [-276, 99], null);
rect(g126, "w22", 4, 13.444, 0, [-268, 99], null);
rect(g126, "w23", 4, 30.628, 0, [-260, 99], null);
rect(g126, "w24", 4, 21.787, 0, [-252, 99], null);
rect(g126, "w25", 4, 32.486, 0, [-244, 99], null);
rect(g126, "w26", 4, 11.451, 0, [-236, 99], null);
rect(g126, "w27", 4, 24.783, 0, [-228, 99], null);
rect(g126, "w28", 4, 32.882, 0, [-220, 99], null);
rect(g126, "w29", 4, 33.995, 0, [-212, 99], null);
rect(g126, "w30", 4, 33.927, 0, [-204, 99], null);
rect(g126, "w31", 4, 33.781, 0, [-196, 99], null);
rect(g126, "w32", 4, 29.528, 0, [-188, 99], null);
rect(g126, "w33", 4, 14.441, 0, [-180, 99], null);
rect(g126, "w34", 4, 25.433, 0, [-172, 99], null);
rect(g126, "w35", 4, 31.852, 0, [-164, 99], null);
rect(g126, "w36", 4, 16.762, 0, [-156, 99], null);
rect(g126, "w37", 4, 30.325, 0, [-148, 99], null);
rect(g126, "w38", 4, 29.774, 0, [-140, 99], null);
rect(g126, "w39", 4, 11.531, 0, [-132, 99], null);
rect(g126, "w40", 4, 19.546, 0, [-124, 99], null);
rect(g126, "w41", 4, 26.588, 0, [-116, 99], null);
rect(g126, "w42", 4, 27.921, 0, [-108, 99], null);
rect(g126, "w43", 4, 24.535, 0, [-100, 99], null);
rect(g126, "w44", 4, 14.323, 0, [-92, 99], null);
rect(g126, "w45", 4, 19.496, 0, [-84, 99], null);
rect(g126, "w46", 4, 33.711, 0, [-76, 99], null);
rect(g126, "w47", 4, 20.381, 0, [-68, 99], null);
rect(g126, "w48", 4, 29.698, 0, [-60, 99], null);
rect(g126, "w49", 4, 18.38, 0, [-52, 99], null);
rect(g126, "w50", 4, 33.994, 0, [-44, 99], null);
rect(g126, "w51", 4, 25.046, 0, [-36, 99], null);
rect(g126, "w52", 4, 10.519, 0, [-28, 99], null);
rect(g126, "w53", 4, 14.708, 0, [-20, 99], null);
rect(g126, "w54", 4, 17.132, 0, [-12, 99], null);
rect(g126, "w55", 4, 13.085, 0, [-4, 99], null);
rect(g126, "w56", 4, 13.805, 0, [4, 99], null);
rect(g126, "w57", 4, 28.483, 0, [12, 99], null);
rect(g126, "w58", 4, 32.999, 0, [20, 99], null);
rect(g126, "w59", 4, 10.345, 0, [28, 99], null);
rect(g126, "w60", 4, 33.487, 0, [36, 99], null);
rect(g126, "w61", 4, 9.243, 0, [44, 99], null);
rect(g126, "w62", 4, 32.302, 0, [52, 99], null);
rect(g126, "w63", 4, 30.352, 0, [60, 99], null);
rect(g126, "w64", 4, 18.007, 0, [68, 99], null);
rect(g126, "w65", 4, 8.404, 0, [76, 99], null);
rect(g126, "w66", 4, 10.699, 0, [84, 99], null);
rect(g126, "w67", 4, 8.947, 0, [92, 99], null);
rect(g126, "w68", 4, 19.001, 0, [100, 99], null);
rect(g126, "w69", 4, 31.14, 0, [108, 99], null);
rect(g126, "w70", 4, 31.446, 0, [116, 99], null);
rect(g126, "w71", 4, 9.471, 0, [124, 99], null);
rect(g126, "w72", 4, 33.929, 0, [132, 99], null);
rect(g126, "w73", 4, 9.453, 0, [140, 99], null);
rect(g126, "w74", 4, 31.462, 0, [148, 99], null);
rect(g126, "w75", 4, 31.115, 0, [156, 99], null);
rect(g126, "w76", 4, 18.934, 0, [164, 99], null);
rect(g126, "w77", 4, 8.855, 0, [172, 99], null);
rect(g126, "w78", 4, 10.809, 0, [180, 99], null);
rect(g126, "w79", 4, 8.276, 0, [188, 99], null);
rect(g126, "w80", 4, 17.872, 0, [196, 99], null);
rect(g126, "w81", 4, 30.267, 0, [204, 99], null);
rect(g126, "w82", 4, 32.366, 0, [212, 99], null);
rect(g126, "w83", 4, 9.444, 0, [220, 99], null);
rect(g126, "w84", 4, 33.442, 0, [228, 99], null);
rect(g126, "w85", 4, 10.582, 0, [236, 99], null);
rect(g126, "w86", 4, 33.068, 0, [244, 99], null);
rect(g126, "w87", 4, 28.312, 0, [252, 99], null);
rect(g126, "w88", 4, 13.519, 0, [260, 99], null);
rect(g126, "w89", 4, 13.39, 0, [268, 99], null);
rect(g126, "w90", 4, 17.44, 0, [276, 99], null);
rect(g126, "w91", 4, 15.043, 0, [284, 99], null);
rect(g126, "w92", 4, 10.154, 0, [292, 99], null);
rect(g126, "w93", 4, 24.754, 0, [300, 99], null);
rect(g126, "w94", 4, 33.999, 0, [308, 99], null);
rect(g126, "w95", 4, 18.765, 0, [316, 99], null);
rect(g126, "w96", 4, 29.453, 0, [324, 99], null);
rect(g126, "w97", 4, 20.782, 0, [332, 99], null);
rect(g126, "w98", 4, 33.636, 0, [340, 99], null);
rect(g126, "w99", 4, 19.05, 0, [348, 99], null);
rect(g126, "w100", 4, 14.819, 0, [356, 99], null);
rect(g126, "w101", 4, 24.942, 0, [364, 99], null);
rect(g126, "w102", 4, 28.27, 0, [372, 99], null);
rect(g126, "w103", 4, 26.981, 0, [380, 99], null);
rect(g126, "w104", 4, 20.068, 0, [388, 99], null);
rect(g126, "w105", 4, 10.931, 0, [396, 99], null);
rect(g126, "w106", 4, 29.427, 0, [404, 99], null);
rect(g126, "w107", 4, 30.647, 0, [412, 99], null);
rect(g126, "w108", 4, 16.139, 0, [420, 99], null);
rect(g126, "w109", 4, 32.114, 0, [428, 99], null);
rect(g126, "w110", 4, 24.91, 0, [436, 99], null);
rect(g126, "w111", 4, 15.131, 0, [444, 99], null);
paintIt(g126, AMBER, 90);
GT(g126,"anc").setValue([-450,0]); GT(g126,"pos").setValue([-450,0]);
K(GT(g126,"scale"), 31.097, [20,100], 31.547, [100,100], "out");
var S127 = shp(main, "S11 | Playhead", [-450,0], 30.597, 34.42);
kid(S127, S115); TR(S127,"pos").setValue([-450,0]);
pth(S127, "Line", [[0,-60],[0,140]], false, [0,0], null, 0, WHITE, 3); pth(S127, "Head", [[-12,-74],[12,-74],[0,-58]], true, [0,0], WHITE, 100);
K(TR(S127,"pos"), 30.747, [-450,0], 34.22, [450,0], "lin");
glassBlur(main, S115, 24);

// ================= S12 REQ 02 – DEADLINE =================
var S128 = shp(main, "S12 | Deadline pill", [540,1362], 34.52, 37.32);
glass(S128, 800, 200, 100); var dle = rect(S128, "Hot edge", 800, 200, 100, [0,0], null, 0, CYAN, 3, 40);
var dlc = dle.property("ADBE Vectors Group").property("ADBE Vector Graphic - Stroke");
K(dlc.property("ADBE Vector Stroke Color"), 36.163, rgb(CYAN), 36.413, rgb(AMBER), "out"); K(dlc.property("ADBE Vector Stroke Opacity"), 36.163, 40, 36.413, 100, "out");
K(TR(S128,"pos"), 34.52, [540,1522], 35.02, [540,1362], "out");
K(TR(S128,"pos"), 37.14, [540,1362], 37.32, [540,2062], "in");
K(TR(S128,"op"), 34.52, 0, 34.895, 100, "out");
setExpr(TR(S128,"pos"), "var t0=36.163; var k=(time>t0&&time<t0+0.7)?1:0; value+[6*Math.sin(time*70)*k,0];");
glowFX(S128, 18, 0.3); glassBlur(main, S128, 24);
var S129 = shp(main, "S12 | Timer ring", [-295,0], 34.52, 37.32);
kid(S129, S128); TR(S129,"pos").setValue([-295,0]);
ell(S129, "Track", 124, 124, [0,0], null, 0, ICE, 12, 15); var arc = ell(S129, "Arc", 124, 124, [0,0], null, 0, CYAN, 12); var at = trim(arc, 0, 100);
var arcS = arc.property("ADBE Vectors Group").property("ADBE Vector Graphic - Stroke");
K(at.property("ADBE Vector Trim End"), 34.52, 100, 37.22, 15, "lin");
K(arcS.property("ADBE Vector Stroke Color"), 36.163, rgb(CYAN), 36.413, rgb(AMBER), "out");
pth(S129, "Hand 1", [[0,0],[0,-26]], false, [0,0], null, 0, WHITE, 5); pth(S129, "Hand 2", [[0,0],[18,8]], false, [0,0], null, 0, WHITE, 5);
var T130 = txt(main, "S12 | Deadline label", "Deadline", "Inter-SemiBold", 30, ICE, [-195,-22], "l", 34.52, 37.32, 0, 65);
kid(T130, S128); TR(T130,"pos").setValue([-195,-22]);
var T131 = txt(main, "S12 | Countdown", "23:59:59", "InterDisplay-Bold", 66, CYAN, [-195,50], "l", 34.52, 37.32, 0, null);
kid(T131, S128); TR(T131,"pos").setValue([-195,50]);
slider(T131, "Remain %", 34.52, 100, 37.22, 15, "lin");
setExpr(T131.property("ADBE Text Properties").property("ADBE Text Document"), "function p(n){return (n<10?\"0\":\"\")+n;} var r=effect(\"Remain %\")(\"Slider\")/100; var s=Math.max(0,Math.floor(86399*r-(time-34.42)*10800)); p(Math.floor(s/3600))+\":\"+p(Math.floor(s/60)%60)+\":\"+p(s%60);");
var cf = fillFX(T131, CYAN); K(cf.property("ADBE Fill-0002"), 36.163, rgb(CYAN), 36.413, rgb(AMBER), "out");
var T132 = txt(main, "S12 | LEFT", "LEFT", "Inter-Bold", 24, ICE, [335,50], "r", 34.52, 37.32, 125, 50);
kid(T132, S128); TR(T132,"pos").setValue([335,50]);

// ================= S13 REQ 03 – STYLE CARDS =================
var F133 = main.layers.add(cutComp); F133.name = "S13 | Style card B&W"; F133.audioEnabled = false; life(F133, 37.4, 39.55);
TR(F133,"anc").setValue([540,826]); TR(F133,"pos").setValue([540,1662]); TR(F133,"scale").setValue([27.778,27.778]);
(function(L){ L.property("ADBE Effect Parade").addProperty("ADBE Tint"); var b=L.property("ADBE Effect Parade").addProperty("ADBE Brightness & Contrast 2"); b.property("ADBE Brightness & Contrast 2-0002").setValue(30); })(F133);
addMask(F133, rrShape(180, 250, 720, 1152, 86), 0, false, "Card"); shadowFX(F133, 40, 14, 40);
K(TR(F133,"pos"), 37.4, [540,1662], 37.85, [540,1462], "out");
K(TR(F133,"pos"), 37.903, [540,1462], 38.453, [210,1507.0], "out");
K(TR(F133,"pos"), 39.37, [210,1507.0], 39.55, [210,2207.0], "in");
K(TR(F133,"rot"), 37.903, 0, 38.453, -18, "out");
K(TR(F133,"op"), 37.4, 0, 37.737, 100, "out");
var S134 = shp(main, "S13 | Card B&W border + label", [540,826], 37.4, 39.55);
kid(S134, F133); TR(S134,"pos").setValue([540,826]);
rect(S134, "Border", 720, 1152, 86, [0,0], null, 0, WHITE, 10.8, 50);
rect(S134, "Label pill", 313.2, 144, 72, [0, 446.4], NAVY, 75);
var T135 = txt(main, "S13 | Card B&W text", "B&W", "Inter-Bold", 86.4, WHITE, [540,1301.2], "c", 37.4, 39.55, 0, null);
kid(T135, F133); TR(T135,"pos").setValue([540,1301.2]);
var F136 = main.layers.add(cutComp); F136.name = "S13 | Style card Warm"; F136.audioEnabled = false; life(F136, 37.4, 39.55);
TR(F136,"anc").setValue([540,826]); TR(F136,"pos").setValue([540,1662]); TR(F136,"scale").setValue([27.778,27.778]);
(function(L){ var pf=L.property("ADBE Effect Parade").addProperty("ADBE Photo Filter"); try{pf.property(1).setValue(1);}catch(e){} pf.property(3).setValue(45); })(F136);
addMask(F136, rrShape(180, 250, 720, 1152, 86), 0, false, "Card"); shadowFX(F136, 40, 14, 40);
K(TR(F136,"pos"), 37.4, [540,1662], 37.85, [540,1462], "out");
K(TR(F136,"pos"), 37.903, [540,1462], 38.453, [430,1477.0], "out");
K(TR(F136,"pos"), 39.37, [430,1477.0], 39.55, [430,2177.0], "in");
K(TR(F136,"rot"), 37.903, 0, 38.453, -6, "out");
K(TR(F136,"op"), 37.4, 0, 37.737, 100, "out");
var S137 = shp(main, "S13 | Card Warm border + label", [540,826], 37.4, 39.55);
kid(S137, F136); TR(S137,"pos").setValue([540,826]);
rect(S137, "Border", 720, 1152, 86, [0,0], null, 0, WHITE, 10.8, 50);
rect(S137, "Label pill", 363.6, 144, 72, [0, 446.4], NAVY, 75);
var T138 = txt(main, "S13 | Card Warm text", "Warm", "Inter-Bold", 86.4, WHITE, [540,1301.2], "c", 37.4, 39.55, 0, null);
kid(T138, F136); TR(T138,"pos").setValue([540,1301.2]);
var F139 = main.layers.add(cutComp); F139.name = "S13 | Style card Neon"; F139.audioEnabled = false; life(F139, 37.4, 39.55);
TR(F139,"anc").setValue([540,826]); TR(F139,"pos").setValue([540,1662]); TR(F139,"scale").setValue([27.778,27.778]);
(function(L){ var v=L.property("ADBE Effect Parade").addProperty("ADBE Vibrance"); v.property("ADBE Vibrance-0002").setValue(60); v.property("ADBE Vibrance-0001").setValue(40); })(F139);
addMask(F139, rrShape(180, 250, 720, 1152, 86), 0, false, "Card"); shadowFX(F139, 40, 14, 40);
K(TR(F139,"pos"), 37.4, [540,1662], 37.85, [540,1462], "out");
K(TR(F139,"pos"), 37.903, [540,1462], 38.453, [650,1477.0], "out");
K(TR(F139,"pos"), 39.37, [650,1477.0], 39.55, [650,2177.0], "in");
K(TR(F139,"rot"), 37.903, 0, 38.453, 6, "out");
K(TR(F139,"op"), 37.4, 0, 37.737, 100, "out");
var S140 = shp(main, "S13 | Card Neon border + label", [540,826], 37.4, 39.55);
kid(S140, F139); TR(S140,"pos").setValue([540,826]);
rect(S140, "Border", 720, 1152, 86, [0,0], null, 0, WHITE, 10.8, 50);
rect(S140, "Label pill", 331.2, 144, 72, [0, 446.4], NAVY, 75);
var T141 = txt(main, "S13 | Card Neon text", "Neon", "Inter-Bold", 86.4, WHITE, [540,1301.2], "c", 37.4, 39.55, 0, null);
kid(T141, F139); TR(T141,"pos").setValue([540,1301.2]);
var F142 = main.layers.add(cutComp); F142.name = "S13 | Style card Cine"; F142.audioEnabled = false; life(F142, 37.4, 39.55);
TR(F142,"anc").setValue([540,826]); TR(F142,"pos").setValue([540,1662]); TR(F142,"scale").setValue([27.778,27.778]);
(function(L){ var b=L.property("ADBE Effect Parade").addProperty("ADBE Brightness & Contrast 2"); b.property("ADBE Brightness & Contrast 2-0002").setValue(30); var v=L.property("ADBE Effect Parade").addProperty("ADBE Vibrance"); v.property("ADBE Vibrance-0002").setValue(-25); })(F142);
addMask(F142, rrShape(180, 250, 720, 1152, 86), 0, false, "Card"); shadowFX(F142, 40, 14, 40);
K(TR(F142,"pos"), 37.4, [540,1662], 37.85, [540,1462], "out");
K(TR(F142,"pos"), 37.903, [540,1462], 38.453, [870,1507.0], "out");
K(TR(F142,"pos"), 39.37, [870,1507.0], 39.55, [870,2207.0], "in");
K(TR(F142,"rot"), 37.903, 0, 38.453, 18, "out");
K(TR(F142,"op"), 37.4, 0, 37.737, 100, "out");
var S143 = shp(main, "S13 | Card Cine border + label", [540,826], 37.4, 39.55);
kid(S143, F142); TR(S143,"pos").setValue([540,826]);
rect(S143, "Border", 720, 1152, 86, [0,0], null, 0, WHITE, 10.8, 50);
rect(S143, "Label pill", 302.4, 144, 72, [0, 446.4], NAVY, 75);
var T144 = txt(main, "S13 | Card Cine text", "Cine", "Inter-Bold", 86.4, WHITE, [540,1301.2], "c", 37.4, 39.55, 0, null);
kid(T144, F142); TR(T144,"pos").setValue([540,1301.2]);

// ================= S14 REQ 04 – PROJECT WINDOWS =================
var S145 = shp(main, "S14 | Window 1 Brand_Reel_v3.aep", [440,1367], 40.013, 42.18);
glass(S145, 640, 210, 26); shadowFX(S145, 40, 16, 36);
ell(S145, "Dot 1", 16, 16, [-286, -71], ICE, 45);
ell(S145, "Dot 2", 16, 16, [-260, -71], ICE, 45);
ell(S145, "Dot 3", 16, 16, [-234, -71], ICE, 45);
rect(S145, "Progress track", 576, 14, 7, [0, 42], ICE, 15);
var pf0 = rect(S145, "Progress", 576, 14, 7, [0,0], BLUE, 100); GT(pf0,"anc").setValue([-288,0]); GT(pf0,"pos").setValue([-288, 42]);
K(GT(pf0,"scale"), 40.213, [0,100], 42.08, [55.0,100], "lin");
K(TR(S145,"pos"), 40.013, [1140,1367], 40.513, [440,1367], "out");
K(TR(S145,"pos"), 42.0, [440,1367], 42.18, [440,2067], "in");
K(TR(S145,"op"), 40.013, 0, 40.388, 100, "out");
glassBlur(main, S145, 22);
var T146 = txt(main, "S14 | Window 1 name", "Brand_Reel_v3.aep", "Inter-SemiBold", 32, WHITE, [-288,-1], "l", 40.013, 42.18, 0, null);
kid(T146, S145); TR(T146,"pos").setValue([-288,-1]);
var T147 = txt(main, "S14 | Window 1 percent", "0%", "Inter-Bold", 26, ICE, [288,85], "r", 40.013, 42.18, 0, 70);
kid(T147, S145); TR(T147,"pos").setValue([288,85]);
setExpr(T147.property("ADBE Text Properties").property("ADBE Text Document"), "Math.round(thisComp.layer(\"S14 | Window 1 Brand_Reel_v3.aep\").content(\"Progress\").transform.scale[0])+\"%\";");
var S148 = shp(main, "S14 | Window 2 Podcast_Cut_02.prproj", [530,1507], 40.223, 42.18);
glass(S148, 640, 210, 26); shadowFX(S148, 40, 16, 36);
ell(S148, "Dot 1", 16, 16, [-286, -71], ICE, 45);
ell(S148, "Dot 2", 16, 16, [-260, -71], ICE, 45);
ell(S148, "Dot 3", 16, 16, [-234, -71], ICE, 45);
rect(S148, "Progress track", 576, 14, 7, [0, 42], ICE, 15);
var pf1 = rect(S148, "Progress", 576, 14, 7, [0,0], CYAN, 100); GT(pf1,"anc").setValue([-288,0]); GT(pf1,"pos").setValue([-288, 42]);
K(GT(pf1,"scale"), 40.423, [0,100], 42.08, [80.0,100], "lin");
K(TR(S148,"pos"), 40.223, [1230,1507], 40.723, [530,1507], "out");
K(TR(S148,"pos"), 42.0, [530,1507], 42.18, [530,2207], "in");
K(TR(S148,"op"), 40.223, 0, 40.598, 100, "out");
glassBlur(main, S148, 22);
var T149 = txt(main, "S14 | Window 2 name", "Podcast_Cut_02.prproj", "Inter-SemiBold", 32, WHITE, [-288,-1], "l", 40.223, 42.18, 0, null);
kid(T149, S148); TR(T149,"pos").setValue([-288,-1]);
var T150 = txt(main, "S14 | Window 2 percent", "0%", "Inter-Bold", 26, ICE, [288,85], "r", 40.223, 42.18, 0, 70);
kid(T150, S148); TR(T150,"pos").setValue([288,85]);
setExpr(T150.property("ADBE Text Properties").property("ADBE Text Document"), "Math.round(thisComp.layer(\"S14 | Window 2 Podcast_Cut_02.prproj\").content(\"Progress\").transform.scale[0])+\"%\";");
var S151 = shp(main, "S14 | Window 3 Ad_Spot_Final.aep", [620,1647], 40.543, 42.18);
glass(S151, 640, 210, 26); shadowFX(S151, 40, 16, 36);
ell(S151, "Dot 1", 16, 16, [-286, -71], ICE, 45);
ell(S151, "Dot 2", 16, 16, [-260, -71], ICE, 45);
ell(S151, "Dot 3", 16, 16, [-234, -71], ICE, 45);
rect(S151, "Progress track", 576, 14, 7, [0, 42], ICE, 15);
var pf2 = rect(S151, "Progress", 576, 14, 7, [0,0], AMBER, 100); GT(pf2,"anc").setValue([-288,0]); GT(pf2,"pos").setValue([-288, 42]);
K(GT(pf2,"scale"), 40.743, [0,100], 42.08, [95.0,100], "lin");
K(TR(S151,"pos"), 40.543, [1320,1647], 41.043, [620,1647], "out");
K(TR(S151,"pos"), 42.0, [620,1647], 42.18, [620,2347], "in");
K(TR(S151,"op"), 40.543, 0, 40.918, 100, "out");
glassBlur(main, S151, 22);
var T152 = txt(main, "S14 | Window 3 name", "Ad_Spot_Final.aep", "Inter-SemiBold", 32, WHITE, [-288,-1], "l", 40.543, 42.18, 0, null);
kid(T152, S151); TR(T152,"pos").setValue([-288,-1]);
var T153 = txt(main, "S14 | Window 3 percent", "0%", "Inter-Bold", 26, ICE, [288,85], "r", 40.543, 42.18, 0, 70);
kid(T153, S151); TR(T153,"pos").setValue([288,85]);
setExpr(T153.property("ADBE Text Properties").property("ADBE Text Document"), "Math.round(thisComp.layer(\"S14 | Window 3 Ad_Spot_Final.aep\").content(\"Progress\").transform.scale[0])+\"%\";");

// ================= S15 REQ 05 – SOFTWARE DOCK =================
var S154 = shp(main, "S15 | Dock", [540,1395], 42.28, 45.35);
glass(S154, 780, 210, 60);
K(TR(S154,"pos"), 42.28, [540,1555], 42.78, [540,1395], "out");
K(TR(S154,"pos"), 45.17, [540,1395], 45.35, [540,2095], "in");
K(TR(S154,"op"), 42.28, 0, 42.655, 100, "out");
glassBlur(main, S154, 24);
var S155 = shp(main, "S15 | Tile Ae", [-285,0], 43.603, 45.35);
kid(S155, S154); TR(S155,"pos").setValue([-285,0]);
rect(S155, "Tile", 150, 150, 36, [0,0], [0,0,40], 100, [153,153,255], 4); shadowFX(S155, 40, 12, 28);
K(TR(S155,"scale"), 43.603, [0,0], 44.053, [100,100], "out");
K(TR(S155,"scale"), 44.053, [100,100], 44.203, [122,122], "out"); K(TR(S155,"scale"), 44.503, [122,122], 44.803, [100,100], "inout");
glowFX(S155, 14, 0.3);
var T156 = txt(main, "S15 | Tile Ae label", "Ae", "InterDisplay-Bold", 70, [153,153,255], [0,25], "c", 43.603, 45.35, 0, null);
kid(T156, S155); TR(T156,"pos").setValue([0,25]);
var S157 = shp(main, "S15 | Tile Pr", [-95,0], 44.683, 45.35);
kid(S157, S154); TR(S157,"pos").setValue([-95,0]);
rect(S157, "Tile", 150, 150, 36, [0,0], [0,0,40], 100, [234,119,255], 4); shadowFX(S157, 40, 12, 28);
K(TR(S157,"scale"), 44.683, [0,0], 45.133, [100,100], "out");
var T158 = txt(main, "S15 | Tile Pr label", "Pr", "InterDisplay-Bold", 70, [234,119,255], [0,25], "c", 44.683, 45.35, 0, null);
kid(T158, S157); TR(T158,"pos").setValue([0,25]);
var S159 = shp(main, "S15 | Tile Ps", [95,0], 44.783, 45.35);
kid(S159, S154); TR(S159,"pos").setValue([95,0]);
rect(S159, "Tile", 150, 150, 36, [0,0], [0,0,40], 100, [49,168,255], 4); shadowFX(S159, 40, 12, 28);
K(TR(S159,"scale"), 44.783, [0,0], 45.233, [100,100], "out");
var T160 = txt(main, "S15 | Tile Ps label", "Ps", "InterDisplay-Bold", 70, [49,168,255], [0,25], "c", 44.783, 45.35, 0, null);
kid(T160, S159); TR(T160,"pos").setValue([0,25]);
var S161 = shp(main, "S15 | Tile Ai", [285,0], 44.883, 45.35);
kid(S161, S154); TR(S161,"pos").setValue([285,0]);
rect(S161, "Tile", 150, 150, 36, [0,0], [0,0,40], 100, [255,154,0], 4); shadowFX(S161, 40, 12, 28);
K(TR(S161,"scale"), 44.883, [0,0], 45.333, [100,100], "out");
var T162 = txt(main, "S15 | Tile Ai label", "Ai", "InterDisplay-Bold", 70, [255,154,0], [0,25], "c", 44.883, 45.35, 0, null);
kid(T162, S161); TR(T162,"pos").setValue([0,25]);
var S163 = shp(main, "S15 | After Effects tooltip", [255,1552], 43.603, 44.833);
rect(S163, "Chip", 239.0, 60, 30, [0,0], WHITE, 95);
var T164 = txt(main, "S15 | After Effects tooltip text", "After Effects", "Inter-SemiBold", 30, INK, [0,11], "c", 43.603, 44.833, 0, null);
kid(T164, S163); TR(T164,"pos").setValue([0,11]);
K(TR(S163,"op"), 43.603, 0, 43.828, 100, "out");
K(TR(S163,"op"), 44.633, 100, 44.833, 0, "in");

// ================= S16 EDITORIAL (full screen) =================
var N165 = nul(main, "S16 | Group", [540,1000], 45.35, 48.75);
K(TR(N165,"scale"), 45.35, [108,108], 45.85, [100,100], "out");
K(TR(N165,"scale"), 48.6, [100,100], 48.75, [140,140], "in");
var T166 = txt(main, "S16 | most importantly,", "most importantly,", "InstrumentSerif-Italic", 70, ICE, [-450,-360], "l", 45.35, 48.75, 0, 85);
kid(T166, N165); TR(T166,"pos").setValue([-450,-360]);
K(TR(T166,"pos"), 45.393, [-450,-336], 45.793, [-450,-360], "out");
K(TR(T166,"op"), 45.393, 0, 45.693, 85, "out");
var S167 = shp(main, "S16 | Rule line", [0,0], 45.35, 48.75);
kid(S167, N165); TR(S167,"pos").setValue([0,0]);
var lng = pth(S167, "Line", [[-450,-310],[450,-310]], false, [0,0], null, 0, ICE, 2, 35); var lnt = trim(lng, 0, 0);
K(lnt.property("ADBE Vector Trim End"), 45.473, 0, 46.273, 100, "inout");
var S168 = shp(main, "S16 | Reveal matte Graphic (hidden)", [0,-195], 45.35, 48.75);
kid(S168, N165); TR(S168,"pos").setValue([0,-195]);
rect(S168, "Matte", 1080, 230, 0, [0,0], WHITE, 100);
var T169 = txt(main, "S16 | Graphic", "Graphic", "InterDisplay-ExtraBold", 176, WHITE, [-460,-120], "l", 45.35, 48.75, 0, null);
kid(T169, N165); TR(T169,"pos").setValue([-460,-120]);
K(TR(T169,"pos"), 46.493, [-460,80], 46.943, [-460,-120], "out");
matteTo(T169, S168);
S168.enabled = false;
var S170 = shp(main, "S16 | Reveal matte Design (hidden)", [0,-15], 45.35, 48.75);
kid(S170, N165); TR(S170,"pos").setValue([0,-15]);
rect(S170, "Matte", 1080, 230, 0, [0,0], WHITE, 100);
var T171 = txt(main, "S16 | Design", "Design", "InterDisplay-ExtraBold", 176, WHITE, [-460,60], "l", 45.35, 48.75, 0, null);
kid(T171, N165); TR(T171,"pos").setValue([-460,60]);
K(TR(T171,"pos"), 46.853, [-460,260], 47.303, [-460,60], "out");
matteTo(T171, S170);
var S172 = shp(main, "S16 | Cyan dot", [144.0,44], 45.35, 48.75);
kid(S172, N165); TR(S172,"pos").setValue([144.0,44]);
ell(S172, "Dot", 40, 40, [0,0], CYAN, 100); glowFX(S172, 12, 0.4);
K(TR(S172,"pos"), 46.853, [144.0,244], 47.303, [144.0,44], "out");
matteTo(S172, S170);
S170.enabled = false;
var T173 = txt(main, "S16 | &", "&", "InstrumentSerif-Italic", 90, ICE, [-450,190], "l", 45.35, 48.75, 0, 60);
kid(T173, N165); TR(T173,"pos").setValue([-450,190]);
K(TR(T173,"op"), 47.463, 0, 47.763, 60, "out");
var T174 = txt(main, "S16 | Storytelling.", "Storytelling.", "InstrumentSerif-Italic", 196, CYAN, [-460,360], "l", 45.35, 48.75, 0, null);
kid(T174, N165); TR(T174,"pos").setValue([-460,360]);
K(TR(T174,"pos"), 48.013, [-460,410], 48.513, [-460,360], "out");
K(TR(T174,"op"), 48.013, 0, 48.388, 100, "out");
glowFX(T174, 24, 0.35);
var T175 = txt(main, "S16 | Tagline 1", "Design is what they see.", "Inter-Medium", 32, ICE, [460,520], "r", 45.35, 48.75, 0, 55);
kid(T175, N165); TR(T175,"pos").setValue([460,520]);
K(TR(T175,"op"), 48.383, 0, 48.758, 55, "out");
var T176 = txt(main, "S16 | Tagline 2", "Story is what they feel.", "Inter-Medium", 32, ICE, [460,565], "r", 45.35, 48.75, 0, 55);
kid(T176, N165); TR(T176,"pos").setValue([460,565]);
K(TR(T176,"op"), 48.383, 0, 48.758, 55, "out");

// ================= S17 CHECKLIST =================
var S177 = shp(main, "S17 | Checklist panel", [540,1492], 48.87, 52.5);
glass(S177, 900, 460, 40); shadowFX(S177, 30, 14, 40);
K(TR(S177,"pos"), 48.87, [540,1692], 49.42, [540,1492], "out");
K(TR(S177,"pos"), 52.35, [540,1492], 52.5, [540,2192], "in");
K(TR(S177,"op"), 48.87, 0, 49.282, 100, "out");
glassBlur(main, S177, 24);
var T178 = txt(main, "S17 | CHECKLIST", "CHECKLIST", "Inter-Bold", 26, CYAN, [-400,-164], "l", 48.75, 52.5, 154, null);
kid(T178, S177); TR(T178,"pos").setValue([-400,-164]);
ell(S177, "Row 1 ring", 42, 42, [-380, -110], null, 0, ICE, 3, 35);
var S179 = shp(main, "S17 | Row 1 check", [-380,-110], 48.75, 52.5);
kid(S179, S177); TR(S179,"pos").setValue([-380,-110]);
ell(S179, "Fill", 42, 42, [0,0], BLUE, 100); var cp0 = pth(S179, "Tick", [[-9.9,0],[-2.2,7.7],[11,-7.7]], false, [0,0], null, 0, WHITE, 4.5); var ct0 = trim(cp0, 0, 0);
K(TR(S179,"scale"), 49.2, [0,0], 49.5, [100,100], "out");
K(ct0.property("ADBE Vector Trim End"), 49.25, 0, 49.55, 100, "out");
var T180 = txt(main, "S17 | Row 1 text", "Reels  \u00b7  10s to 2 min", "Inter-SemiBold", 34, WHITE, [-335,-98], "l", 48.75, 52.5, 0, 45);
kid(T180, S177); TR(T180,"pos").setValue([-335,-98]);
K(TR(T180,"op"), 49.2, 45, 49.5, 100, "out");
ell(S177, "Row 2 ring", 42, 42, [-380, -44], null, 0, ICE, 3, 35);
var S181 = shp(main, "S17 | Row 2 check", [-380,-44], 48.75, 52.5);
kid(S181, S177); TR(S181,"pos").setValue([-380,-44]);
ell(S181, "Fill", 42, 42, [0,0], BLUE, 100); var cp1 = pth(S181, "Tick", [[-9.9,0],[-2.2,7.7],[11,-7.7]], false, [0,0], null, 0, WHITE, 4.5); var ct1 = trim(cp1, 0, 0);
K(TR(S181,"scale"), 49.7, [0,0], 50.0, [100,100], "out");
K(ct1.property("ADBE Vector Trim End"), 49.75, 0, 50.05, 100, "out");
var T182 = txt(main, "S17 | Row 2 text", "Tight deadlines", "Inter-SemiBold", 34, WHITE, [-335,-32], "l", 48.75, 52.5, 0, 45);
kid(T182, S177); TR(T182,"pos").setValue([-335,-32]);
K(TR(T182,"op"), 49.7, 45, 50.0, 100, "out");
ell(S177, "Row 3 ring", 42, 42, [-380, 22], null, 0, ICE, 3, 35);
var S183 = shp(main, "S17 | Row 3 check", [-380,22], 48.75, 52.5);
kid(S183, S177); TR(S183,"pos").setValue([-380,22]);
ell(S183, "Fill", 42, 42, [0,0], BLUE, 100); var cp2 = pth(S183, "Tick", [[-9.9,0],[-2.2,7.7],[11,-7.7]], false, [0,0], null, 0, WHITE, 4.5); var ct2 = trim(cp2, 0, 0);
K(TR(S183,"scale"), 50.2, [0,0], 50.5, [100,100], "out");
K(ct2.property("ADBE Vector Trim End"), 50.25, 0, 50.55, 100, "out");
var T184 = txt(main, "S17 | Row 3 text", "Multiple styles", "Inter-SemiBold", 34, WHITE, [-335,34], "l", 48.75, 52.5, 0, 45);
kid(T184, S177); TR(T184,"pos").setValue([-335,34]);
K(TR(T184,"op"), 50.2, 45, 50.5, 100, "out");
ell(S177, "Row 4 ring", 42, 42, [-380, 88], null, 0, ICE, 3, 35);
var S185 = shp(main, "S17 | Row 4 check", [-380,88], 48.75, 52.5);
kid(S185, S177); TR(S185,"pos").setValue([-380,88]);
ell(S185, "Fill", 42, 42, [0,0], BLUE, 100); var cp3 = pth(S185, "Tick", [[-9.9,0],[-2.2,7.7],[11,-7.7]], false, [0,0], null, 0, WHITE, 4.5); var ct3 = trim(cp3, 0, 0);
K(TR(S185,"scale"), 50.7, [0,0], 51.0, [100,100], "out");
K(ct3.property("ADBE Vector Trim End"), 50.75, 0, 51.05, 100, "out");
var T186 = txt(main, "S17 | Row 4 text", "Multiple projects", "Inter-SemiBold", 34, WHITE, [-335,100], "l", 48.75, 52.5, 0, 45);
kid(T186, S177); TR(T186,"pos").setValue([-335,100]);
K(TR(T186,"op"), 50.7, 45, 51.0, 100, "out");
ell(S177, "Row 5 ring", 42, 42, [-380, 154], null, 0, ICE, 3, 35);
var S187 = shp(main, "S17 | Row 5 check", [-380,154], 48.75, 52.5);
kid(S187, S177); TR(S187,"pos").setValue([-380,154]);
ell(S187, "Fill", 42, 42, [0,0], BLUE, 100); var cp4 = pth(S187, "Tick", [[-9.9,0],[-2.2,7.7],[11,-7.7]], false, [0,0], null, 0, WHITE, 4.5); var ct4 = trim(cp4, 0, 0);
K(TR(S187,"scale"), 51.2, [0,0], 51.5, [100,100], "out");
K(ct4.property("ADBE Vector Trim End"), 51.25, 0, 51.55, 100, "out");
var T188 = txt(main, "S17 | Row 5 text", "After Effects + Design", "Inter-SemiBold", 34, WHITE, [-335,166], "l", 48.75, 52.5, 0, 45);
kid(T188, S177); TR(T188,"pos").setValue([-335,166]);
K(TR(T188,"op"), 51.2, 45, 51.5, 100, "out");

// ================= S18–S19 CARD + DM CTA =================
var S189 = shp(main, "S18 | Card glow border", [540,960], 52.5, 56.867);
kid(S189, F21); TR(S189,"pos").setValue([540,960]);
rect(S189, "Border", 1080, 1920, 93, [0,0], null, 0, BLUE, 6.7); borderLight(S189, 1080, 1920, 93, CYAN, 6.7, 52.5, 56.8667, 1.1);
K(TR(S189,"op"), 52.55, 0, 53.037, 100, "out");
glowFX(S189, 26, 0.4);
var S190 = shp(main, "S19 | DM CTA pill", [540,1758], 55.6, 56.867);
rect(S190, "Pill", 503.0, 116, 58, [0,0], BLUE, 100); borderLight(S190, 503.0, 116, 58, CYAN, 3, 55.25, 56.8667, 1.0);
rect(S190, "IG square", 46, 46, 13, [-181.5, 0], null, 0, WHITE, 3.9); ell(S190, "IG lens", 20.2, 20.2, [-181.5, 0], null, 0, WHITE, 3.9); ell(S190, "IG dot", 5, 5, [-169.1, -12.4], WHITE, 100);
K(TR(S190,"scale"), 55.6, [0,0], 56.1, [100,100], "out");
K(TR(S190,"scale"), 56.337, [100,100], 56.457, [100,100], "lin"); TR(S190,"scale").setValueAtTime(56.377, [94,94]);  // click squash
glowFX(S190, 22, 0.4);
var T191 = txt(main, "S19 | DM us to apply", "DM us to apply", "InterDisplay-Bold", 50, WHITE, [-136.5,18], "l", 55.6, 56.867, 0, null);
kid(T191, S190); TR(T191,"pos").setValue([-136.5,18]);
var S192 = shp(main, "S19 | Cursor", [1120,1950], 55.887, 56.867);
pth(S192, "Arrow", [[0,0],[0,55.2],[14.4,42],[25.2,66],[34.8,61.2],[24,38.4],[43.2,38.4]], true, [0,0], WHITE, 100, INK, 2.5); shadowFX(S192, 35, 6, 12);
K(TR(S192,"pos"), 55.887, [1120,1950], 56.337, [757.5,1774], "inout");

// ================= CAPTIONS (2–4 words, live text) =================
var T193 = txt(main, "CAP 01 | We are", "We are", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", -0.03, 0.7, 0, null);
wordPop(T193, -0.03, 0.37, 34, 10, 3); shadowFX(T193, 45, 4, 8);
var T194 = txt(main, "CAP 02 | that helps", "that helps", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 3.0, 3.71, 0, null);
wordPop(T194, 2.97, 3.37, 34, 10, 3); shadowFX(T194, 45, 4, 8);
var T195 = txt(main, "CAP 03 | business owners", "business owners", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 3.71, 4.35, 0, null);
wordPop(T195, 3.71, 4.11, 34, 10, 3); shadowFX(T195, 45, 4, 8);
var T196 = txt(main, "CAP 04 | scale with", "scale with", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 4.35, 5.13, 0, null);
acc(T196, 0, 5, "InstrumentSerif-Italic", 92, ICE);
wordPop(T196, 4.35, 4.75, 34, 10, 3); shadowFX(T196, 45, 4, 8);
glowFX(T196, 14, 0.25);
var T197 = txt(main, "CAP 05 | premium content", "premium content", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 5.13, 6.2, 0, null);
acc(T197, 0, 7, "InstrumentSerif-Italic", 92, ICE);
wordPop(T197, 5.13, 5.53, 34, 10, 3); shadowFX(T197, 45, 4, 8);
glowFX(T197, 14, 0.25);
var T198 = txt(main, "CAP 06 | and we are looking", "and we are looking", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 8.95, 9.977, 0, null);
wordPop(T198, 8.917, 9.417, 34, 10, 3); shadowFX(T198, 45, 4, 8);
var T199 = txt(main, "CAP 07 | for the best", "for the best", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 9.977, 10.877, 0, null);
wordPop(T199, 9.977, 10.427, 34, 10, 3); shadowFX(T199, 45, 4, 8);
var T200 = txt(main, "CAP 08 | of the best", "of the best", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 10.877, 11.744, 0, null);
acc(T200, 7, 11, "InstrumentSerif-Italic", 92, ICE);
wordPop(T200, 10.877, 11.327, 34, 10, 3); shadowFX(T200, 45, 4, 8);
glowFX(T200, 14, 0.25);
var T201 = txt(main, "CAP 09 | Now, I know", "Now, I know", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 11.744, 12.264, 0, null);
wordPop(T201, 11.744, 12.194, 34, 10, 3); shadowFX(T201, 45, 4, 8);
var T202 = txt(main, "CAP 10 | you might be wondering", "you might be wondering", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 12.264, 13.364, 0, null);
acc(T202, 13, 22, "InstrumentSerif-Italic", 92, ICE);
wordPop(T202, 12.264, 12.764, 34, 10, 3); shadowFX(T202, 45, 4, 8);
glowFX(T202, 14, 0.25);
var T203 = txt(main, "CAP 11 | It depends on", "It depends on", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 19.637, 20.37, 0, null);
wordPop(T203, 19.637, 20.087, 34, 10, 3); shadowFX(T203, 45, 4, 8);
var T204 = txt(main, "CAP 12 | the task,", "the task,", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 20.37, 21.207, 0, null);
acc(T204, 4, 9, "InstrumentSerif-Italic", 92, ICE);
wordPop(T204, 20.37, 20.77, 34, 10, 3); shadowFX(T204, 45, 4, 8);
glowFX(T204, 14, 0.25);
var T205 = txt(main, "CAP 13 | your experience", "your experience", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 21.207, 21.784, 0, null);
acc(T205, 5, 15, "InstrumentSerif-Italic", 92, ICE);
wordPop(T205, 21.207, 21.607, 34, 10, 3); shadowFX(T205, 45, 4, 8);
glowFX(T205, 14, 0.25);
var T206 = txt(main, "CAP 14 | within the agency", "within the agency", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 21.784, 23.02, 0, null);
wordPop(T206, 21.784, 22.234, 34, 10, 3); shadowFX(T206, 45, 4, 8);
var T207 = txt(main, "CAP 15 | and your skills", "and your skills", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 23.02, 24.0, 0, null);
acc(T207, 9, 15, "InstrumentSerif-Italic", 92, ICE);
wordPop(T207, 23.02, 23.47, 34, 10, 3); shadowFX(T207, 45, 4, 8);
glowFX(T207, 14, 0.25);
var T208 = txt(main, "CAP 16 | Firstly,", "Firstly,", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 29.17, 29.797, 0, null);
wordPop(T208, 29.17, 29.52, 34, 10, 3); shadowFX(T208, 45, 4, 8);
var T209 = txt(main, "CAP 17 | you need to", "you need to", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 29.797, 30.097, 0, null);
wordPop(T209, 29.797, 30.247, 34, 10, 3); shadowFX(T209, 45, 4, 8);
var T210 = txt(main, "CAP 18 | be able to", "be able to", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 30.097, 30.717, 0, null);
wordPop(T210, 30.097, 30.547, 34, 10, 3); shadowFX(T210, 45, 4, 8);
var T211 = txt(main, "CAP 19 | edit reels", "edit reels", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 30.717, 31.417, 0, null);
acc(T211, 5, 10, "InstrumentSerif-Italic", 92, ICE);
wordPop(T211, 30.717, 31.117, 34, 10, 3); shadowFX(T211, 45, 4, 8);
glowFX(T211, 14, 0.25);
var T212 = txt(main, "CAP 20 | that are anywhere", "that are anywhere", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 31.417, 31.997, 0, null);
wordPop(T212, 31.417, 31.867, 34, 10, 3); shadowFX(T212, 45, 4, 8);
var T213 = txt(main, "CAP 21 | from 10 seconds", "from 10 seconds", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 31.997, 33.22, 0, null);
wordPop(T213, 31.997, 32.447, 34, 10, 3); shadowFX(T213, 45, 4, 8);
var T214 = txt(main, "CAP 22 | to 2 minutes", "to 2 minutes", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 33.22, 34.43, 0, null);
acc(T214, 5, 12, "InstrumentSerif-Italic", 92, ICE);
wordPop(T214, 33.22, 33.67, 34, 10, 3); shadowFX(T214, 45, 4, 8);
glowFX(T214, 14, 0.25);
var T215 = txt(main, "CAP 23 | While also being", "While also being", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 34.43, 35.363, 0, null);
wordPop(T215, 34.43, 34.88, 34, 10, 3); shadowFX(T215, 45, 4, 8);
var T216 = txt(main, "CAP 24 | able to handle", "able to handle", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 35.363, 36.183, 0, null);
wordPop(T216, 35.363, 35.813, 34, 10, 3); shadowFX(T216, 45, 4, 8);
var T217 = txt(main, "CAP 25 | tight deadlines", "tight deadlines", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 36.183, 37.343, 0, null);
acc(T217, 6, 15, "InstrumentSerif-Italic", 92, ICE);
wordPop(T217, 36.183, 36.583, 34, 10, 3); shadowFX(T217, 45, 4, 8);
glowFX(T217, 14, 0.25);
var T218 = txt(main, "CAP 26 | adapt to multiple", "adapt to multiple", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 37.343, 38.323, 0, null);
wordPop(T218, 37.343, 37.793, 34, 10, 3); shadowFX(T218, 45, 4, 8);
var T219 = txt(main, "CAP 27 | different styles", "different styles", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 38.323, 39.563, 0, null);
acc(T219, 10, 16, "InstrumentSerif-Italic", 92, ICE);
wordPop(T219, 38.323, 38.723, 34, 10, 3); shadowFX(T219, 45, 4, 8);
glowFX(T219, 14, 0.25);
var T220 = txt(main, "CAP 28 | be able to", "be able to", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 39.563, 40.083, 0, null);
wordPop(T220, 39.563, 40.013, 34, 10, 3); shadowFX(T220, 45, 4, 8);
var T221 = txt(main, "CAP 29 | handle different projects", "handle different projects", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 40.083, 40.983, 0, null);
wordPop(T221, 40.083, 40.533, 34, 10, 3); shadowFX(T221, 45, 4, 8);
var T222 = txt(main, "CAP 30 | at the same time", "at the same time", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 40.983, 42.203, 0, null);
acc(T222, 7, 11, "InstrumentSerif-Italic", 92, ICE);
wordPop(T222, 40.983, 41.483, 34, 10, 3); shadowFX(T222, 45, 4, 8);
glowFX(T222, 14, 0.25);
var T223 = txt(main, "CAP 31 | you also must", "you also must", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 42.203, 42.943, 0, null);
wordPop(T223, 42.203, 42.653, 34, 10, 3); shadowFX(T223, 45, 4, 8);
var T224 = txt(main, "CAP 32 | be good with", "be good with", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 42.943, 43.623, 0, null);
wordPop(T224, 42.943, 43.393, 34, 10, 3); shadowFX(T224, 45, 4, 8);
var T225 = txt(main, "CAP 33 | After Effects,", "After Effects,", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 43.623, 44.703, 0, null);
acc(T225, 6, 14, "InstrumentSerif-Italic", 92, ICE);
wordPop(T225, 43.623, 44.023, 34, 10, 3); shadowFX(T225, 45, 4, 8);
glowFX(T225, 14, 0.25);
var T226 = txt(main, "CAP 34 | Adobe,", "Adobe,", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 44.703, 45.35, 0, null);
wordPop(T226, 44.703, 45.053, 34, 10, 3); shadowFX(T226, 45, 4, 8);
var T227 = txt(main, "CAP 35 | You must understand it", "You must understand it", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 48.797, 49.92, 0, null);
wordPop(T227, 48.797, 49.297, 34, 10, 3); shadowFX(T227, 45, 4, 8);
var T228 = txt(main, "CAP 36 | and you must know", "and you must know", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 49.92, 50.677, 0, null);
wordPop(T228, 49.92, 50.42, 34, 10, 3); shadowFX(T228, 45, 4, 8);
var T229 = txt(main, "CAP 37 | how to put it", "how to put it", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 50.677, 51.52, 0, null);
wordPop(T229, 50.677, 51.177, 34, 10, 3); shadowFX(T229, 45, 4, 8);
var T230 = txt(main, "CAP 38 | in work with edits", "in work with edits", "InterDisplay-Bold", 68, WHITE, [540,1190], "c", 51.52, 52.517, 0, null);
acc(T230, 13, 18, "InstrumentSerif-Italic", 92, ICE);
wordPop(T230, 51.52, 52.02, 34, 10, 3); shadowFX(T230, 45, 4, 8);
glowFX(T230, 14, 0.25);
var T231 = txt(main, "CAP 39 | Now I hope", "Now I hope", "InterDisplay-Bold", 68, WHITE, [540,1585], "c", 52.517, 53.077, 0, null);
wordPop(T231, 52.517, 52.967, 34, 10, 3); shadowFX(T231, 45, 4, 8);
var T232 = txt(main, "CAP 40 | that the edit", "that the edit", "InterDisplay-Bold", 68, WHITE, [540,1585], "c", 53.077, 53.597, 0, null);
wordPop(T232, 53.077, 53.527, 34, 10, 3); shadowFX(T232, 45, 4, 8);
var T233 = txt(main, "CAP 41 | you just made", "you just made", "InterDisplay-Bold", 68, WHITE, [540,1585], "c", 53.597, 54.177, 0, null);
wordPop(T233, 53.597, 54.047, 34, 10, 3); shadowFX(T233, 45, 4, 8);
var T234 = txt(main, "CAP 42 | is amazing", "is amazing", "InterDisplay-Bold", 68, WHITE, [540,1585], "c", 54.177, 55.257, 0, null);
acc(T234, 3, 10, "InstrumentSerif-Italic", 92, ICE);
wordPop(T234, 54.177, 54.577, 34, 10, 3); shadowFX(T234, 45, 4, 8);
glowFX(T234, 14, 0.25);
var T235 = txt(main, "CAP 43 | I'm looking forward", "I'm looking forward", "InterDisplay-Bold", 68, WHITE, [540,1585], "c", 55.257, 55.957, 0, null);
wordPop(T235, 55.257, 55.707, 34, 10, 3); shadowFX(T235, 45, 4, 8);
var T236 = txt(main, "CAP 44 | to work with you", "to work with you", "InterDisplay-Bold", 68, WHITE, [540,1585], "c", 55.957, 56.867, 0, null);
acc(T236, 13, 16, "InstrumentSerif-Italic", 92, ICE);
wordPop(T236, 55.957, 56.457, 34, 10, 3); shadowFX(T236, 45, 4, 8);
glowFX(T236, 14, 0.25);

// ================= LOGO BUG =================
var T237 = txt(main, "LOGO | MediaQ", "MediaQ", "InterDisplay-ExtraBold", 46, WHITE, [540,165], "c", 1.45, 15.7, 0, 92);
acc(T237, 5, 6, "InterDisplay-ExtraBold", 46, CYAN);
var T238 = txt(main, "LOGO | MediaQ (dark)", "MediaQ", "InterDisplay-ExtraBold", 46, INK, [540,165], "c", 15.7, 19.6, 0, 92);
acc(T238, 5, 6, "InterDisplay-ExtraBold", 46, BLUE);
var T239 = txt(main, "LOGO | MediaQ", "MediaQ", "InterDisplay-ExtraBold", 46, WHITE, [540,165], "c", 19.6, 24.0, 0, 92);
acc(T239, 5, 6, "InterDisplay-ExtraBold", 46, CYAN);
var T240 = txt(main, "LOGO | MediaQ", "MediaQ", "InterDisplay-ExtraBold", 46, WHITE, [540,165], "c", 29.15, 56.867, 0, 92);
acc(T240, 5, 6, "InterDisplay-ExtraBold", 46, CYAN);

// ================= FLASH CUTS =================
var fl = main.layers.addSolid(rgb([210,235,255]), "FLASH 0.00s", W, H, 1, DUR); life(fl, 0.0, 0.17); fl.blendingMode = BlendingMode.ADD;
K(TR(fl,"op"), 0.0, 55, 0.16, 0, "lin");
var fl = main.layers.addSolid(rgb([210,235,255]), "FLASH 6.20s", W, H, 1, DUR); life(fl, 6.2, 6.37); fl.blendingMode = BlendingMode.ADD;
K(TR(fl,"op"), 6.2, 55, 6.36, 0, "lin");
var fl = main.layers.addSolid(rgb([210,235,255]), "FLASH 8.95s", W, H, 1, DUR); life(fl, 8.95, 9.12); fl.blendingMode = BlendingMode.ADD;
K(TR(fl,"op"), 8.95, 55, 9.11, 0, "lin");
var fl = main.layers.addSolid(rgb([210,235,255]), "FLASH 14.70s", W, H, 1, DUR); life(fl, 14.7, 14.87); fl.blendingMode = BlendingMode.ADD;
K(TR(fl,"op"), 14.7, 55, 14.86, 0, "lin");
var fl = main.layers.addSolid(rgb([210,235,255]), "FLASH 15.70s", W, H, 1, DUR); life(fl, 15.7, 15.87); fl.blendingMode = BlendingMode.ADD;
K(TR(fl,"op"), 15.7, 55, 15.86, 0, "lin");
var fl = main.layers.addSolid(rgb([210,235,255]), "FLASH 19.60s", W, H, 1, DUR); life(fl, 19.6, 19.77); fl.blendingMode = BlendingMode.ADD;
K(TR(fl,"op"), 19.6, 55, 19.76, 0, "lin");
var fl = main.layers.addSolid(rgb([210,235,255]), "FLASH 24.00s", W, H, 1, DUR); life(fl, 24.0, 24.17); fl.blendingMode = BlendingMode.ADD;
K(TR(fl,"op"), 24.0, 55, 24.16, 0, "lin");
var fl = main.layers.addSolid(rgb([210,235,255]), "FLASH 29.15s", W, H, 1, DUR); life(fl, 29.15, 29.32); fl.blendingMode = BlendingMode.ADD;
K(TR(fl,"op"), 29.15, 55, 29.31, 0, "lin");
var fl = main.layers.addSolid(rgb([210,235,255]), "FLASH 45.35s", W, H, 1, DUR); life(fl, 45.35, 45.52); fl.blendingMode = BlendingMode.ADD;
K(TR(fl,"op"), 45.35, 55, 45.51, 0, "lin");
var fl = main.layers.addSolid(rgb([210,235,255]), "FLASH 48.75s", W, H, 1, DUR); life(fl, 48.75, 48.92); fl.blendingMode = BlendingMode.ADD;
K(TR(fl,"op"), 48.75, 55, 48.91, 0, "lin");

// tidy: solids into the Solids folder
for (var i = 1; i <= proj.numItems; i++) { var it = proj.item(i); if (it instanceof FootageItem && it.mainSource instanceof SolidSource) it.parentFolder = fSol; }
main.openInViewer();
app.endUndoGroup();
alert("MediaQ Hiring Reel built.\n\nMain comp: MediaQ_Hiring_Reel_MAIN (" + main.numLayers + " layers)\n" + (WARN.length ? "\nNotes:\n- " + WARN.join("\n- ") : "") + "\n\nNow File > Save As… to keep the .aep.");
})();
