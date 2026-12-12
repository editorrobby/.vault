"""Writes the After Effects 2026 build script from edit_spec.json.

The .jsx rebuilds the whole edit as a layered AE project: real text layers,
shape layers, precomps, Gaussian Blur and Deep Glow 2 effects, and exactly the
keyframes in the spec (two per move, eased for the speed graph).
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "Nexus_Edit_AE2026.jsx")

spec = json.load(open(os.path.join(HERE, "edit_spec.json")))

BUILDER = r"""
// ---------------------------------------------------------------- helpers
function rgb(h) {
    h = h.replace("#", "");
    return [parseInt(h.substr(0, 2), 16) / 255, parseInt(h.substr(2, 2), 16) / 255,
            parseInt(h.substr(4, 2), 16) / 255];
}
function isK(p) { return p !== null && typeof p === "object" && !(p instanceof Array) && p.k !== undefined; }
function segEase(e, i) {
    if (e instanceof Array && e.length && (e[0] === null || e[0] instanceof Array)) return e[Math.min(i, e.length - 1)];
    return e;
}
function setEase(prop, k, inInf, outInf) {
    inInf = Math.max(0.1, Math.min(100, inInf)); outInf = Math.max(0.1, Math.min(100, outInf));
    for (var d = 1; d <= 3; d++) {
        try {
            var a = [], b = [];
            for (var j = 0; j < d; j++) { a.push(new KeyframeEase(0, inInf)); b.push(new KeyframeEase(0, outInf)); }
            prop.setTemporalEaseAtKey(k, a, b);
            return;
        } catch (err) {}
    }
}
// Sets a constant value, or the spec keyframes (no extra keys), then the eases.
function setProp(prop, p, conv) {
    conv = conv || function (v) { return v; };
    if (!isK(p)) { prop.setValue(conv(p)); return; }
    var ks = p.k, i;
    for (i = 0; i < ks.length; i++) prop.setValueAtTime(ks[i][0], conv(ks[i][1]));
    var BZ = KeyframeInterpolationType.BEZIER, LN = KeyframeInterpolationType.LINEAR;
    for (i = 0; i < ks.length; i++) {
        var k = prop.nearestKeyIndex(ks[i][0]);
        var eIn = i > 0 ? segEase(p.e, i - 1) : segEase(p.e, 0);
        var eOut = i < ks.length - 1 ? segEase(p.e, i) : segEase(p.e, ks.length - 2);
        var tIn = eIn === null ? LN : BZ, tOut = eOut === null ? LN : BZ;
        prop.setInterpolationTypeAtKey(k, tIn, tOut);
        if (tIn === BZ || tOut === BZ) setEase(prop, k, eIn ? eIn[1] : 33.3, eOut ? eOut[0] : 33.3);
        if (prop.isSpatial) {
            try { prop.setSpatialAutoBezierAtKey(k, false); prop.setSpatialContinuousAtKey(k, false); } catch (err) {}
        }
    }
}
function scaleConv(v) { return (v instanceof Array) ? [v[0], v[1]] : [v, v]; }
function fxParade(L) { return L.property("ADBE Effect Parade"); }

var MISSING_GLOW = false;
function addGlow(L, g) {
    var fx = null, names = ["Deep Glow 2", "PEDG2", "DeepGlow2", "Deep Glow", "PEDG"];
    for (var i = 0; i < names.length && !fx; i++) {
        try { if (fxParade(L).canAddProperty(names[i])) fx = fxParade(L).addProperty(names[i]); } catch (err) {}
    }
    if (fx) {
        fx.name = "Deep Glow 2 (subtle)";
        try { fx.property("Radius").setValue(g.radius); } catch (err) {}
        try { fx.property("Exposure").setValue(g.exposure * 1.8); } catch (err) {}
        return;
    }
    MISSING_GLOW = true; // fallback: built-in Glow, kept subtle
    fx = fxParade(L).addProperty("ADBE Glo2");
    fx.name = "Glow (swap for Deep Glow 2)";
    fx.property("ADBE Glo2-0002").setValue(55);
    fx.property("ADBE Glo2-0003").setValue(g.radius);
    fx.property("ADBE Glo2-0004").setValue(g.exposure * 2.2);
}

function applyCommon(L, s, comp) {
    L.name = s.name;
    L.label = s.label;
    if (s.type === "precomp") L.startTime = s.start;
    L.inPoint = Math.max(0, s["in"]);
    L.outPoint = Math.min(comp.duration, s.out);
    var tr = L.property("ADBE Transform Group");
    if (s.tr.anchor !== null && s.tr.anchor !== undefined) tr.property("ADBE Anchor Point").setValue(s.tr.anchor);
    setProp(tr.property("ADBE Position"), s.tr.position);
    setProp(tr.property("ADBE Scale"), s.tr.scale, scaleConv);
    if (s.tr.rotation) setProp(tr.property("ADBE Rotate Z"), s.tr.rotation);
    setProp(tr.property("ADBE Opacity"), s.tr.opacity);
    if (s.fx.blur !== undefined && s.fx.blur !== null) {
        var b = fxParade(L).addProperty("ADBE Gaussian Blur 2");
        b.name = "Blur";
        setProp(fxParade(L).property("Blur").property("ADBE Gaussian Blur 2-0001"), s.fx.blur);
        if (s.repeat_edges) fxParade(L).property("Blur").property("ADBE Gaussian Blur 2-0003").setValue(1);
    }
    if (s.fx.glow) addGlow(L, s.fx.glow);
}

function textDoc(L, s, txt) {
    var st = L.property("ADBE Text Properties").property("ADBE Text Document");
    var td = st.value;
    try { td.resetCharStyle(); td.resetParagraphStyle(); } catch (err) {}
    td.text = txt;
    try { td.font = s.font; } catch (err) { WARN.push("Font missing: " + s.font); }
    td.fontSize = s.size;
    td.applyFill = true;
    td.fillColor = rgb(s.color);
    td.applyStroke = false;
    td.tracking = s.tracking;
    td.justification = s.just === "c" ? ParagraphJustification.CENTER_JUSTIFY : ParagraphJustification.LEFT_JUSTIFY;
    st.setValue(td);
}

function addText(comp, s) {
    var finalTxt = s.text;
    if (s.counter) finalTxt = s.counter.prefix + fmtNum(s.counter["final"]) + s.counter.suffix;
    var L = comp.layers.addText(finalTxt);
    textDoc(L, s, finalTxt);
    var r = L.sourceRectAtTime(0, false);
    L.property("ADBE Transform Group").property("ADBE Anchor Point")
        .setValue([s.just === "c" ? r.left + r.width / 2 : r.left, s.ay]);
    if (s.counter) {
        var sl = fxParade(L).addProperty("ADBE Slider Control");
        sl.name = "Count";
        setProp(fxParade(L).property("Count").property("ADBE Slider Control-0001"), s.counter.k);
        L.property("ADBE Text Properties").property("ADBE Text Document").expression =
            'var v = Math.round(effect("Count")("ADBE Slider Control-0001"));\n' +
            'var s = v.toString().replace(/\\B(?=(\\d{3})+(?!\\d))/g, ",");\n' +
            '"' + s.counter.prefix + '" + s + "' + s.counter.suffix + '"';
    }
    if (s.reveal !== undefined) {
        var anims = L.property("ADBE Text Properties").property("ADBE Text Animators");
        anims.addProperty("ADBE Text Animator");
        var an = L.property("ADBE Text Properties").property("ADBE Text Animators").property(1);
        an.name = "Typewriter";
        an.property("ADBE Text Animator Properties").addProperty("ADBE Text Opacity");
        an = L.property("ADBE Text Properties").property("ADBE Text Animators").property(1);
        an.property("ADBE Text Animator Properties").property("ADBE Text Opacity").setValue(0);
        an.property("ADBE Text Selectors").addProperty("ADBE Text Selector");
        an = L.property("ADBE Text Properties").property("ADBE Text Animators").property(1);
        var sel = an.property("ADBE Text Selectors").property(1);
        try { sel.property("ADBE Text Range Advanced").property("ADBE Text Selector Smoothness").setValue(0); } catch (err) {}
        setProp(sel.property("ADBE Text Percent Start"), s.reveal);
    }
    return L;
}
function fmtNum(n) { return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ","); }

function addShape(comp, s) {
    var L = comp.layers.addShape();
    var C = function () {
        return L.property("ADBE Root Vectors Group").property(1).property("ADBE Vectors Group");
    };
    L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
    L.property("ADBE Root Vectors Group").property(1).name = s.kind === "rect" ? "Rect" : (s.kind === "ellipse" ? "Ellipse" : "Path");
    if (s.kind === "rect") {
        C().addProperty("ADBE Vector Shape - Rect");
        C().property(1).property("ADBE Vector Rect Size").setValue(s.size);
        C().property(1).property("ADBE Vector Rect Roundness").setValue(s.round || 0);
    } else if (s.kind === "ellipse") {
        C().addProperty("ADBE Vector Shape - Ellipse");
        C().property(1).property("ADBE Vector Ellipse Size").setValue(s.size);
    } else {
        C().addProperty("ADBE Vector Shape - Group");
        var sh = new Shape();
        sh.vertices = s.pts;
        sh.closed = !!s.closed;
        C().property(1).property("ADBE Vector Shape").setValue(sh);
    }
    if (s.trim !== undefined && s.trim !== null) {
        C().addProperty("ADBE Vector Filter - Trim");
        setProp(C().property(2).property("ADBE Vector Trim End"), s.trim);
    }
    if (s.stroke && s.sw) {
        var st = C().addProperty("ADBE Vector Graphic - Stroke");
        var stp = C().property(C().numProperties);
        stp.property("ADBE Vector Stroke Color").setValue(rgb(s.stroke));
        stp.property("ADBE Vector Stroke Width").setValue(s.sw);
        try { stp.property("ADBE Vector Stroke Line Cap").setValue(2); stp.property("ADBE Vector Stroke Line Join").setValue(2); } catch (err) {}
    }
    if (s.fill) {
        C().addProperty("ADBE Vector Graphic - Fill");
        var fp = C().property(C().numProperties);
        fp.property("ADBE Vector Fill Color").setValue(rgb(s.fill));
        fp.property("ADBE Vector Fill Opacity").setValue(s.fill_op);
    }
    return L;
}

function addSolid(comp, s) {
    var L = comp.layers.addSolid(rgb(s.color), s.name, s.w, s.h, 1);
    if (s.ramp) {
        fxParade(L).addProperty("ADBE Ramp");
        var r = fxParade(L).property(1);
        r.name = "Gradient Ramp";
        r.property("ADBE Ramp-0001").setValue(s.ramp.start);
        r.property("ADBE Ramp-0002").setValue(rgb(s.ramp.c0).concat([1]));
        r.property("ADBE Ramp-0003").setValue(s.ramp.end);
        r.property("ADBE Ramp-0004").setValue(rgb(s.ramp.c1).concat([1]));
        r.property("ADBE Ramp-0005").setValue(s.ramp.shape === "radial" ? 2 : 1);
    }
    return L;
}

// ---------------------------------------------------------------- build
var WARN = [];
function findFootage() {
    var here = new File($.fileName).parent;
    var tries = [here.fsName + "/" + SPEC.footage, here.fsName + "/Footage/" + SPEC.footage];
    for (var i = 0; i < tries.length; i++) { var f = new File(tries[i]); if (f.exists) return f; }
    return File.openDialog("Select your original footage: " + SPEC.footage);
}

function build() {
    if (parseFloat(app.version) < 23) alert("Built for After Effects 2026; older versions may fail.");
    var foot = findFootage();
    if (!foot) { alert("No footage selected - stopped."); return; }
    app.beginUndoGroup("Build NEXUS edit");
    var proj = app.project || app.newProject();
    var fMain = proj.items.addFolder("01 MAIN");
    var fScenes = proj.items.addFolder("02 SCENES (full-screen GFX)");
    var fCards = proj.items.addFolder("03 CARDS (UI GFX)");
    var fCaps = proj.items.addFolder("04 CAPTIONS");
    var fFoot = proj.items.addFolder("05 FOOTAGE");
    var footItem = proj.importFile(new ImportOptions(foot));
    footItem.parentFolder = fFoot;

    var items = {};
    for (var ci = 0; ci < SPEC.order.length; ci++) {
        var cs = SPEC.comps[SPEC.order[ci]];
        var c = proj.items.addComp(cs.name, cs.w, cs.h, 1, cs.dur, cs.fps);
        c.bgColor = rgb(SPEC.bg);
        c.label = cs.label;
        c.parentFolder = cs.name === SPEC.main ? fMain : (cs.name.indexOf("SCENE") === 0 ? fScenes :
                         (cs.name.indexOf("CARD") === 0 ? fCards : fCaps));
        items[cs.name] = c;
        // add bottom layer first so the final stack matches the spec (top = index 1)
        for (var li = cs.layers.length - 1; li >= 0; li--) {
            var s = cs.layers[li], L = null;
            if (s.type === "text") L = addText(c, s);
            else if (s.type === "shape") L = addShape(c, s);
            else if (s.type === "solid") L = addSolid(c, s);
            else if (s.type === "precomp") L = c.layers.add(items[s.comp]);
            else if (s.type === "footage") { L = c.layers.add(footItem); L.audioEnabled = false; }
            else if (s.type === "audio") { L = c.layers.add(footItem); L.enabled = false; L.audioEnabled = true; }
            if (!L) continue;
            applyCommon(L, s, c);
        }
    }
    var main = items[SPEC.main];
    app.endUndoGroup();
    main.openInViewer();
    var out = new File(new File($.fileName).parent.fsName + "/Nexus_Edit_AE2026.aep");
    try { proj.save(out); } catch (err) { WARN.push("Could not auto-save: " + err); }
    var msg = "NEXUS edit built: " + SPEC.order.length + " comps.\nMain comp: " + SPEC.main;
    if (MISSING_GLOW) msg += "\n\nDeep Glow 2 not found - used built-in Glow (layers named 'Glow (swap for Deep Glow 2)').";
    if (WARN.length) msg += "\n\nNotes:\n" + WARN.slice(0, 8).join("\n");
    alert(msg);
}
build();
"""


def main():
    data = json.dumps(spec, ensure_ascii=True, separators=(",", ":"))
    head = ("// NEXUS edit - After Effects 2026 project builder\n"
            "// File > Scripts > Run Script File...  (install the fonts in /fonts first)\n"
            "// Generated from build/edit_spec.json - every move is 2 keyframes; shape the\n"
            "// motion in the Graph Editor (speed graph).\n")
    js = head + "(function () {\nvar SPEC = " + data + ";\n" + BUILDER + "\n})();\n"
    open(OUT, "w").write(js)
    print("wrote", OUT, len(js) // 1024, "KB")


if __name__ == "__main__":
    main()
