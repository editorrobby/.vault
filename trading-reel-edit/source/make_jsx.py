"""Writes an ExtendScript (.jsx) that rebuilds the whole edit, fully layered, inside After Effects."""
import json, sys
spec = json.load(open(sys.argv[1]))
out = sys.argv[2]

BUILDER = r'''
/*  TRADING REEL - After Effects project builder (AE 2026)
    -----------------------------------------------------
    HOW TO USE
    1. Install the fonts in the "fonts" folder (Anton + Inter), restart AE.
    2. Put this .jsx next to the original footage  VID_20261212_200227_941.mp4
       (or you will be asked to locate it).
    3. AE > File > Scripts > Run Script File...  > choose this file.
    It builds: MAIN comp (1080x1920, 30fps) + PRE_Captions + 10 GFX precomps.
    Every move is exactly 2 keyframes (press/tap moves use 3) - shape the feel in the Graph Editor.
*/
(function () {
var fps = SPEC.fps;
function T(t) { return Math.round(t * fps) / fps; }
function hexToRGB(c) {
    if (typeof c !== "string") return [c[0], c[1], c[2], 1];
    c = c.replace("#", "");
    return [parseInt(c.substr(0, 2), 16) / 255, parseInt(c.substr(2, 2), 16) / 255, parseInt(c.substr(4, 2), 16) / 255, 1];
}
function isArr(v) { return v instanceof Array; }
function conv(prop, v, padVal) {
    if (prop.propertyValueType === PropertyValueType.COLOR) return hexToRGB(v);
    if (isArr(v)) {
        var cur = prop.value;
        if (isArr(cur) && cur.length > v.length) { var o = v.slice(0); while (o.length < cur.length) o.push(padVal); return o; }
    }
    return v;
}
function easeDims(p) {
    var t = p.propertyValueType;
    if (t === PropertyValueType.TwoD_SPATIAL || t === PropertyValueType.ThreeD_SPATIAL) return 1;
    if (t === PropertyValueType.TwoD) return 2;
    if (t === PropertyValueType.ThreeD) return 3;
    return 1;
}
var KEYCOUNT = 0;
function applyProp(prop, v, padVal) {
    if (padVal === undefined) padVal = 0;
    if (v !== null && typeof v === "object" && !isArr(v) && v.k) {
        var ks = v.k, i;
        for (i = 0; i < ks.length; i++) prop.setValueAtTime(T(ks[i][0]), conv(prop, ks[i][1], padVal));
        KEYCOUNT += ks.length;
        var n = easeDims(prop);
        for (i = 0; i < ks.length; i++) {
            var idx = prop.nearestKeyIndex(T(ks[i][0]));
            var inI = ks[i][2], outI = ks[i][3];
            var ein = [], eout = [];
            for (var d = 0; d < n; d++) {
                ein.push(new KeyframeEase(0, inI === null ? 33.33 : Math.max(0.1, inI)));
                eout.push(new KeyframeEase(0, outI === null ? 33.33 : Math.max(0.1, outI)));
            }
            try { prop.setTemporalEaseAtKey(idx, ein, eout); } catch (e1) {}
            if (inI === null || outI === null) {
                prop.setInterpolationTypeAtKey(idx,
                    inI === null ? KeyframeInterpolationType.LINEAR : KeyframeInterpolationType.BEZIER,
                    outI === null ? KeyframeInterpolationType.LINEAR : KeyframeInterpolationType.BEZIER);
            }
        }
    } else {
        prop.setValue(conv(prop, v, padVal));
    }
}

var GLOW_KIND = null;
function addGlow(l, amt) {
    var fx = l.property("ADBE Effect Parade"), g = null, names = ["Deep Glow 2", "Deep Glow", "PEDG2", "PEDG"];
    for (var i = 0; i < names.length && !g; i++) {
        try { if (fx.canAddProperty(names[i])) g = fx.addProperty(names[i]); } catch (e) {}
    }
    if (g) {
        GLOW_KIND = "Deep Glow";
        g.name = "Deep Glow (light)";
        // kept subtle on purpose - tweak Radius / Exposure to taste
        try { g.property("Radius").setValue(Math.round(40 + amt * 120)); } catch (e2) {}
        try { g.property("Exposure").setValue(Math.round((amt - 0.6) * 100) / 100); } catch (e3) {}
        return;
    }
    GLOW_KIND = GLOW_KIND || "AE Glow (Deep Glow 2 not found)";
    try {
        g = fx.addProperty("ADBE Glo2");
        g.name = "Glow (swap for Deep Glow 2)";
        try { g.property("ADBE Glo2-0003").setValue(30); } catch (e4) {}
        try { g.property("ADBE Glo2-0004").setValue(Math.max(0.3, amt * 2)); } catch (e5) {}
    } catch (e6) {}
}
function addEffects(l, effects) {
    for (var i = 0; i < effects.length; i++) {
        var e = effects[i], fx = l.property("ADBE Effect Parade");
        if (e.type === "blur") {
            var b = fx.addProperty("ADBE Gaussian Blur 2");
            applyProp(b.property("ADBE Gaussian Blur 2-0001"), e.v);
            if (e.edge) { try { b.property("ADBE Gaussian Blur 2-0003").setValue(1); } catch (eb) {} }
        } else if (e.type === "shadow") {
            var s = fx.addProperty("ADBE Drop Shadow");
            s.property("ADBE Drop Shadow-0001").setValue([0, 0, 0, 1]);
            var op = s.property("ADBE Drop Shadow-0002");
            op.setValue(op.maxValue > 100 ? e.opacity * 2.55 : e.opacity);
            s.property("ADBE Drop Shadow-0003").setValue(180);
            s.property("ADBE Drop Shadow-0004").setValue(e.distance);
            s.property("ADBE Drop Shadow-0005").setValue(e.softness);
        } else if (e.type === "glow") {
            addGlow(l, e.amount);
        }
    }
}
function ellipseShape(cx, cy, rx, ry) {
    var k = 0.5523, s = new Shape();
    s.vertices = [[cx, cy - ry], [cx + rx, cy], [cx, cy + ry], [cx - rx, cy]];
    s.inTangents = [[-k * rx, 0], [0, -k * ry], [k * rx, 0], [0, k * ry]];
    s.outTangents = [[k * rx, 0], [0, k * ry], [-k * rx, 0], [0, -k * ry]];
    s.closed = true;
    return s;
}
function buildShapeItems(l, items) {
    var root = l.property("ADBE Root Vectors Group");
    // AE draws the first group on top -> add in reverse so the last item is on top
    for (var i = items.length - 1; i >= 0; i--) {
        var it = items[i];
        root.addProperty("ADBE Vector Group");
        var grp = root.property(root.numProperties);
        grp.name = it.name;
        var gc = function () { return root.property(root.numProperties).property("ADBE Vectors Group"); };
        if (it.kind === "rect") {
            var r = gc().addProperty("ADBE Vector Shape - Rect");
            r.property("ADBE Vector Rect Size").setValue(it.size);
            r.property("ADBE Vector Rect Position").setValue(it.pos);
            r.property("ADBE Vector Rect Roundness").setValue(it.r);
        } else if (it.kind === "ellipse") {
            var el = gc().addProperty("ADBE Vector Shape - Ellipse");
            el.property("ADBE Vector Ellipse Size").setValue(it.size);
            el.property("ADBE Vector Ellipse Position").setValue(it.pos);
        } else {
            var pg = gc().addProperty("ADBE Vector Shape - Group");
            var sh = new Shape();
            sh.vertices = it.verts; sh.inTangents = it.it; sh.outTangents = it.ot; sh.closed = it.closed;
            pg.property("ADBE Vector Shape").setValue(sh);
        }
        if (it.trim) {
            var tr = gc().addProperty("ADBE Vector Filter - Trim");
            applyProp(tr.property("ADBE Vector Trim Start"), it.trim.start);
            applyProp(gc().property(gc().numProperties).property("ADBE Vector Trim End"), it.trim.end);
        }
        if (it.stroke) {
            var st = gc().addProperty("ADBE Vector Graphic - Stroke");
            applyProp(st.property("ADBE Vector Stroke Color"), it.stroke.color);
            st.property("ADBE Vector Stroke Width").setValue(it.stroke.width);
            st.property("ADBE Vector Stroke Opacity").setValue(it.stroke.opacity);
            st.property("ADBE Vector Stroke Line Cap").setValue(2);
            st.property("ADBE Vector Stroke Line Join").setValue(2);
        }
        if (it.fill) {
            var fl = gc().addProperty("ADBE Vector Graphic - Fill");
            applyProp(fl.property("ADBE Vector Fill Color"), it.fill.color);
            fl.property("ADBE Vector Fill Opacity").setValue(it.fill.opacity);
        }
    }
}

var MISSING_FONTS = {};
var JUST = { "center": ParagraphJustification.CENTER_JUSTIFY, "left": ParagraphJustification.LEFT_JUSTIFY, "right": ParagraphJustification.RIGHT_JUSTIFY };
var FX = { "center": 0.5, "left": 0, "right": 1 };

app.beginUndoGroup("Build Trading Reel");
var proj = app.project || app.newProject();

// ---------- footage
var here = new File($.fileName).parent;
var ff = new File(here.fsName + "/" + SPEC.footage.name);
if (!ff.exists) ff = File.openDialog("Select the original footage (" + SPEC.footage.name + ")");
if (!ff) { alert("No footage selected - stopped."); return; }

var fRoot = proj.items.addFolder("TRADING REEL");
var fPre = proj.items.addFolder("01_Precomps"); fPre.parentFolder = fRoot;
var fFoot = proj.items.addFolder("02_Footage"); fFoot.parentFolder = fRoot;
var fSol = proj.items.addFolder("03_Solids"); fSol.parentFolder = fRoot;

var foot = proj.importFile(new ImportOptions(ff));
foot.parentFolder = fFoot;

// ---------- comps
var C = {};
for (var ci = 0; ci < SPEC.comps.length; ci++) {
    var cs = SPEC.comps[ci];
    var item = proj.items.addComp(cs.name, cs.w, cs.h, 1, cs.dur, fps);
    item.bgColor = [0.02, 0.025, 0.05];
    item.parentFolder = (cs.name === SPEC.main) ? fRoot : fPre;
    C[cs.name] = item;
}

// ---------- layers (spec lists bottom -> top; each new AE layer lands on top)
for (ci = 0; ci < SPEC.comps.length; ci++) {
    var cs2 = SPEC.comps[ci], comp = C[cs2.name], byName = {};
    for (var li = 0; li < cs2.layers.length; li++) {
        var L = cs2.layers[li], l = null, tf = L.tf;
        if (L.type === "footage" || L.type === "audio") {
            l = comp.layers.add(foot);
            if (L.type === "audio") { l.enabled = false; l.audioEnabled = true; }
            else { l.audioEnabled = false; }
        } else if (L.type === "solid" || L.type === "vignette") {
            var col = L.type === "solid" ? hexToRGB(L.color) : [0, 0, 0, 1];
            l = comp.layers.addSolid([col[0], col[1], col[2]], L.name, comp.width, comp.height, 1);
            l.source.parentFolder = fSol;
            if (L.type === "vignette") {
                var m = l.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
                m.maskMode = MaskMode.SUBTRACT;
                m.property("ADBE Mask Shape").setValue(ellipseShape(comp.width / 2, comp.height * 0.47, comp.width * 0.62, comp.height * 0.5));
                l.property("ADBE Mask Parade").property(1).property("ADBE Mask Feather").setValue([L.feather, L.feather]);
                tf = { anchor: [comp.width / 2, comp.height / 2], position: [comp.width / 2, comp.height / 2], scale: [100, 100], rotation: 0, opacity: L.amount };
            } else {
                tf.anchor = [comp.width / 2, comp.height / 2];
            }
        } else if (L.type === "text") {
            l = comp.layers.addText(L.text);
            var stp = l.property("ADBE Text Properties").property("ADBE Text Document");
            var td = stp.value;
            try { td.resetCharStyle(); td.resetParagraphStyle(); } catch (er) {}
            try { td.font = L.font; } catch (ef) { MISSING_FONTS[L.font] = 1; }
            td.fontSize = L.size;
            td.applyFill = true; td.fillColor = hexToRGB(L.color).slice(0, 3);
            td.applyStroke = false;
            td.tracking = L.tracking;
            td.justification = JUST[L.align];
            td.text = L.text;
            stp.setValue(td);
            if (stp.value.font !== L.font) MISSING_FONTS[L.font] = 1;
            var rr = l.sourceRectAtTime(T(L["in"]), false);
            tf.anchor = [rr.left + rr.width * FX[L.align], L.ay];
        } else if (L.type === "shape") {
            l = comp.layers.addShape();
            buildShapeItems(l, L.items);
        } else if (L.type === "precomp") {
            l = comp.layers.add(C[L.comp]);
            l.startTime = T(L["in"]);
        }
        l.name = L.name;
        if (L.label) l.label = L.label;
        if (L.parent && byName[L.parent]) {
            try { l.setParentWithJump(byName[L.parent]); } catch (ep) { l.parent = byName[L.parent]; }
        }
        // in / out
        var tin = T(L["in"]), tout = T(L.out);
        if (L.type === "precomp") tout = Math.min(tout, l.startTime + C[L.comp].duration);
        l.inPoint = tin; l.outPoint = tout;
        // transform
        var X = l.property("ADBE Transform Group");
        applyProp(X.property("ADBE Anchor Point"), tf.anchor, 0);
        applyProp(X.property("ADBE Position"), tf.position, 0);
        applyProp(X.property("ADBE Scale"), tf.scale, 100);
        applyProp(X.property("ADBE Rotate Z"), tf.rotation, 0);
        applyProp(X.property("ADBE Opacity"), tf.opacity, 0);
        addEffects(l, L.effects);
        byName[L.name] = l;
    }
}

var mainComp = C[SPEC.main];
// section markers on the main timeline
var MK = SPEC.markers || [];
for (var mi = 0; mi < MK.length; mi++) mainComp.markerProperty.setValueAtTime(T(MK[mi][0]), new MarkerValue(MK[mi][1]));
mainComp.openInViewer();
app.endUndoGroup();

var msg = "Trading Reel built.\n\nComps: " + SPEC.comps.length + "   Keyframes: " + KEYCOUNT +
          "\nGlow used: " + (GLOW_KIND || "none");
var mf = []; for (var k in MISSING_FONTS) mf.push(k);
if (mf.length) msg += "\n\nMISSING FONTS (install from the fonts folder, then re-run):\n" + mf.join(", ");
alert(msg);
})();
'''

markers = [
 [0, "HOOK - most people say"], [1.88, "GFX01 success card"], [3.88, "GFX02 journey chart"], [7.8333, "CUT side - realized"],
 [12.4, "GFX03 fight against"], [18.0333, "CUT front - business"], [24.3, "CUT side - in trading"], [26.78, "GFX05 you vs"],
 [30.7667, "inner voice"], [33.2333, "GFX07 one more trade"], [36.2333, "GFX08 rules"], [37.3667, "CUT side - battle within"],
 [39.48, "GFX09 no strategy/course/mentor"], [43.4333, "END - reality of trading"]]
spec["markers"] = markers
with open(out, "w", encoding="utf-8") as fh:
    fh.write("// Auto-generated. Data first, builder below.\n")
    fh.write("var SPEC = " + json.dumps(spec, ensure_ascii=True, separators=(",", ":")) + ";\n")
    fh.write(BUILDER)
print("wrote", out)
