"""Generate an After Effects ExtendScript that rebuilds the edit as a native, fully layered project."""
import json
S = '/tmp/claude-0/s/158348601118/scratchpad'
spec = json.load(open(S + '/build/spec_scenes.json'))

# left-aligned text: convert centre x to left x so AE uses left justification + left-centre anchor
def fix_left(L):
    pos = L['tr']['position']
    w = L['width']
    def conv(v): return [v[0] - w / 2, v[1]]
    if isinstance(pos, dict):
        pos['k'] = [[t, conv(v), e] for t, v, e in pos['k']]
    else:
        L['tr']['position'] = conv(pos)

for cid, c in spec['comps'].items():
    for L in c['layers']:
        if L['type'] == 'text' and L.get('align') == 'left':
            fix_left(L)

data = dict(fps=spec['fps'], main=spec['main'],
            fonts={k: v['ps'] for k, v in spec['fonts'].items()},
            footage=spec['footage']['MAIN'],
            order=list(spec['comps'].keys()),
            comps=spec['comps'])

JS = r'''/*  VSL Reel – After Effects 2026 project builder
    -------------------------------------------------
    File > Scripts > Run Script File...  and pick this file.
    1. Install the fonts in /Fonts first (Inter Tight Medium + ExtraBold, Instrument Serif Italic).
    2. Keep your original clip VID_20261212_235523_605.mp4 next to this script
       (or pick it when asked).
    Structure: VSL_Reel_MAIN > 6 scene precomps (SC01-SC06), each with its own footage + audio
    > element precomps (cards / full-screen). Every layer is trimmed to what is seen.
    Keyframes: only the ones each move needs (2 per move), LINEAR, so you can shape
    them in the speed graph. Set APPLY_EASE = true to get the eases used in the preview.
*/
var APPLY_EASE = false;
var USE_DEEP_GLOW = true;

(function () {
var D = __DATA__;

app.beginUndoGroup("Build VSL Reel");
var proj = app.project || app.newProject();
var scriptFolder = (new File($.fileName)).parent;
var missingFonts = [];
var glowNote = "";

function folder(name, parent) {
    var f = proj.items.addFolder(name);
    if (parent) f.parentFolder = parent;
    return f;
}
var root = folder("VSL_Reel");
var fComps = folder("01_Main", root);
var fScenes = folder("02_Scenes", root);
var fPre = folder("03_Scene_Elements", root);
var fFoot = folder("04_Footage", root);

function hex(h) {
    h = h.replace("#", "");
    return [parseInt(h.substr(0, 2), 16) / 255, parseInt(h.substr(2, 2), 16) / 255, parseInt(h.substr(4, 2), 16) / 255];
}

// ------------------------------------------------------------ footage
var src = new File(scriptFolder.fsName + "/" + D.footage.file);
if (!src.exists) {
    src = File.openDialog("Select your original clip " + D.footage.file);
    if (!src) { alert("No footage selected - stopped."); return; }
}
var foot = proj.importFile(new ImportOptions(src));
foot.parentFolder = fFoot;
var srcItem = foot;
if (foot.width > foot.height) {
    // phone clip came in sideways: fix the rotation inside a precomp
    var rc = proj.items.addComp("SRC_Rotated", foot.height, foot.width, 1, foot.duration, foot.frameRate);
    rc.parentFolder = fFoot;
    var rl = rc.layers.add(foot);
    rl.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(90);
    rl.property("ADBE Transform Group").property("ADBE Position").setValue([foot.height / 2, foot.width / 2]);
    srcItem = rc;
}

// ------------------------------------------------------------ keyframes
function easeDims(prop) {
    var t = prop.propertyValueType;
    if (t == PropertyValueType.ThreeD) return 3;
    if (t == PropertyValueType.TwoD) return 2;
    return 1;
}
function setProp(prop, v, xform) {
    if (v === undefined || v === null) return;
    if (v instanceof Object && v.k !== undefined) {
        var ks = v.k, i;
        for (i = 0; i < ks.length; i++) prop.setValueAtTime(ks[i][0], xform ? xform(ks[i][1]) : ks[i][1]);
        for (i = 1; i <= prop.numKeys; i++) {
            prop.setInterpolationTypeAtKey(i, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
        }
        if (APPLY_EASE) {
            var n = easeDims(prop);
            for (i = 0; i < ks.length - 1; i++) {
                var e = ks[i][2];
                var inf0 = 16.6, inf1 = 16.6;
                if (e == "out") { inf0 = 16.6; inf1 = 85; }
                else if (e == "in") { inf0 = 75; inf1 = 16.6; }
                else if (e == "io") { inf0 = 70; inf1 = 70; }
                else continue;
                var a = [], b = [];
                for (var d = 0; d < n; d++) { a.push(new KeyframeEase(0, inf0)); b.push(new KeyframeEase(0, inf1)); }
                prop.setInterpolationTypeAtKey(i + 1, prop.keyInInterpolationType(i + 1), KeyframeInterpolationType.BEZIER);
                prop.setInterpolationTypeAtKey(i + 2, KeyframeInterpolationType.BEZIER, prop.keyOutInterpolationType(i + 2));
                prop.setTemporalEaseAtKey(i + 1, prop.keyInTemporalEase(i + 1), a);
                prop.setTemporalEaseAtKey(i + 2, b, prop.keyOutTemporalEase(i + 2));
            }
        }
    } else {
        prop.setValue(xform ? xform(v) : v);
    }
}
function pct(v) { return v; }

function applyTransform(L, tr) {
    var T = L.property("ADBE Transform Group");
    if (tr.anchor !== undefined) setProp(T.property("ADBE Anchor Point"), tr.anchor);
    if (tr.position !== undefined) setProp(T.property("ADBE Position"), tr.position);
    if (tr.scale !== undefined) setProp(T.property("ADBE Scale"), tr.scale);
    if (tr.rotation !== undefined) setProp(T.property("ADBE Rotate Z"), tr.rotation);
    if (tr.opacity !== undefined) setProp(T.property("ADBE Opacity"), tr.opacity);
}

// ------------------------------------------------------------ effects
function addGlow(L, fx) {
    var fxg = L.property("ADBE Effect Parade");
    var names = ["Deep Glow 2", "Deep Glow", "PEDG2", "PEDG"];
    if (USE_DEEP_GLOW) {
        for (var i = 0; i < names.length; i++) {
            if (fxg.canAddProperty(names[i])) {
                var g = fxg.addProperty(names[i]);
                g.name = "Deep Glow (soft)";
                try { g.property("Radius").setValue(fx.radius * 2); } catch (e1) {}
                try { g.property("Exposure").setValue(0.35); } catch (e2) {}
                return;
            }
        }
        glowNote = "Deep Glow 2 was not found, so AE's built-in Glow was used instead.";
    }
    var gl = L.property("ADBE Effect Parade").addProperty("ADBE Glo2");
    gl.name = "Glow (soft)";
    try { gl.property("ADBE Glo2-0003").setValue(fx.radius); } catch (e3) {}
    try { gl.property("ADBE Glo2-0004").setValue(0.6); } catch (e4) {}
}
function applyFx(L, list) {
    for (var i = 0; i < list.length; i++) {
        var fx = list[i];
        if (fx.type == "blur") {
            var b = L.property("ADBE Effect Parade").addProperty("ADBE Gaussian Blur 2");
            b.name = "Transition Blur";
            setProp(b.property("ADBE Gaussian Blur 2-0001"), fx.blurriness);
            if (fx.repeat) b.property("ADBE Gaussian Blur 2-0003").setValue(1);
        } else if (fx.type == "shadow") {
            var s = L.property("ADBE Effect Parade").addProperty("ADBE Drop Shadow");
            s.name = "Soft Shadow";
            s.property("ADBE Drop Shadow-0001").setValue(hex(fx.color));
            s.property("ADBE Drop Shadow-0002").setValue(fx.opacity * 2.55);
            s.property("ADBE Drop Shadow-0003").setValue(fx.direction);
            s.property("ADBE Drop Shadow-0004").setValue(fx.distance);
            s.property("ADBE Drop Shadow-0005").setValue(fx.softness);
        } else if (fx.type == "glow") {
            addGlow(L, fx);
        }
    }
}

// ------------------------------------------------------------ layer builders
function setTiming(L, d) {
    L.startTime = (d.start !== undefined) ? d.start : 0;
    L.inPoint = d["in"];
    L.outPoint = d.out;
}

function buildText(comp, d) {
    var L = comp.layers.addText(d.text);
    L.name = d.name;
    var st = L.property("ADBE Text Properties").property("ADBE Text Document");
    var td = st.value;
    td.resetCharStyle();
    td.resetParagraphStyle();
    td.font = D.fonts[d.font];
    td.fontSize = d.size;
    td.applyFill = true;
    td.fillColor = hex(d.color);
    td.applyStroke = false;
    td.tracking = d.tracking || 0;
    td.justification = (d.align == "left") ? ParagraphJustification.LEFT_JUSTIFY : ParagraphJustification.CENTER_JUSTIFY;
    st.setValue(td);
    if (st.value.font != D.fonts[d.font]) missingFonts.push(D.fonts[d.font]);
    setTiming(L, d);
    var r = L.sourceRectAtTime(L.inPoint, false);
    var anchor = (d.align == "left") ? [r.left, r.top + r.height / 2] : [r.left + r.width / 2, r.top + r.height / 2];
    applyTransform(L, {anchor: anchor, position: d.tr.position, scale: d.tr.scale, opacity: d.tr.opacity, rotation: d.tr.rotation});
    if (d.reveal) {
        var an = L.property("ADBE Text Properties").property("ADBE Text Animators").addProperty("ADBE Text Animator");
        an.name = "Word Reveal";
        var AP = function () { return L.property("ADBE Text Properties").property("ADBE Text Animators").property(1).property("ADBE Text Animator Properties"); };
        AP().addProperty("ADBE Text Opacity");
        AP().addProperty("ADBE Text Position 3D");
        AP().addProperty("ADBE Text Blur");
        var ap;
        an = L.property("ADBE Text Properties").property("ADBE Text Animators").property(1);
        an.property("ADBE Text Selectors").addProperty("ADBE Text Selector");
        an = L.property("ADBE Text Properties").property("ADBE Text Animators").property(1);
        ap = an.property("ADBE Text Animator Properties");
        ap.property("ADBE Text Opacity").setValue(d.reveal.opacity);
        ap.property("ADBE Text Position 3D").setValue([0, d.reveal.offsetY, 0]);
        ap.property("ADBE Text Blur").setValue([d.reveal.blur, d.reveal.blur]);
        var sel = an.property("ADBE Text Selectors").property(1);
        sel.name = "Range (words)";
        sel.property("ADBE Text Range Advanced").property("ADBE Text Range Type2").setValue(3); // based on words
        setProp(sel.property("ADBE Text Percent Start"), d.reveal.start);
    }
    applyFx(L, d.fx || []);
    return L;
}

function buildShape(comp, d) {
    var L = comp.layers.addShape();
    L.name = d.name;
    for (var g = 0; g < d.groups.length; g++) {
        var G = d.groups[g];
        var root = L.property("ADBE Root Vectors Group");
        var grp = root.addProperty("ADBE Vector Group");
        grp.name = G.kind + " " + (g + 1);
        var vg = function () { return L.property("ADBE Root Vectors Group").property(g + 1).property("ADBE Vectors Group"); };
        var p = G.pos || [0, 0];
        if (G.kind == "rect") {
            var r = vg().addProperty("ADBE Vector Shape - Rect");
            r.property("ADBE Vector Rect Size").setValue(G.size);
            r.property("ADBE Vector Rect Position").setValue(p);
            r.property("ADBE Vector Rect Roundness").setValue(G.round || 0);
        } else if (G.kind == "ellipse") {
            var e = vg().addProperty("ADBE Vector Shape - Ellipse");
            e.property("ADBE Vector Ellipse Size").setValue(G.size);
            e.property("ADBE Vector Ellipse Position").setValue(p);
        } else if (G.kind == "path") {
            var pp = vg().addProperty("ADBE Vector Shape - Group");
            var sh = new Shape();
            sh.vertices = G.pts;
            sh.closed = !!G.closed;
            pp.property("ADBE Vector Shape").setValue(sh);
        }
        if (G.trimEnd !== undefined && !(typeof G.trimEnd == "number" && G.trimEnd == 100)) {
            var tm = vg().addProperty("ADBE Vector Filter - Trim");
            setProp(tm.property("ADBE Vector Trim End"), G.trimEnd);
        }
        if (G.stroke) {
            var s = vg().addProperty("ADBE Vector Graphic - Stroke");
            s.property("ADBE Vector Stroke Color").setValue(hex(G.stroke));
            s.property("ADBE Vector Stroke Width").setValue(G.strokeW || 2);
            s.property("ADBE Vector Stroke Line Cap").setValue(2);
            s.property("ADBE Vector Stroke Line Join").setValue(2);
            if (G.strokeOpacity !== undefined) s.property("ADBE Vector Stroke Opacity").setValue(G.strokeOpacity);
        }
        if (G.fill) {
            var f = vg().addProperty("ADBE Vector Graphic - Fill");
            f.property("ADBE Vector Fill Color").setValue(hex(G.fill));
            if (G.fillOpacity !== undefined) f.property("ADBE Vector Fill Opacity").setValue(G.fillOpacity);
        }
    }
    setTiming(L, d);
    applyTransform(L, d.tr);
    applyFx(L, d.fx || []);
    return L;
}

function buildSolid(comp, d) {
    var L = comp.layers.addSolid(hex(d.color), d.name, d.w, d.h, 1);
    if (d.ramp) {
        var rp = L.property("ADBE Effect Parade").addProperty("ADBE Ramp");
        rp.name = "Background Ramp";
        rp.property("ADBE Ramp-0001").setValue(d.ramp.start);
        rp.property("ADBE Ramp-0002").setValue(hex(d.ramp.c0));
        rp.property("ADBE Ramp-0003").setValue(d.ramp.end);
        rp.property("ADBE Ramp-0004").setValue(hex(d.ramp.c1));
    }
    setTiming(L, d);
    applyTransform(L, d.tr);
    return L;
}

var built = {};
function buildFootage(comp, d) {
    var L = comp.layers.add(srcItem);
    L.name = d.name;
    setTiming(L, d);
    applyTransform(L, d.tr);
    applyFx(L, d.fx || []);
    return L;
}
function buildPrecomp(comp, d) {
    var L = comp.layers.add(built[d.comp]);
    L.name = d.name;
    setTiming(L, d);
    applyTransform(L, d.tr);
    applyFx(L, d.fx || []);
    return L;
}

// ------------------------------------------------------------ build comps (dependencies first)
for (var ci = 0; ci < D.order.length; ci++) {
    var id = D.order[ci];
    var C = D.comps[id];
    var comp = proj.items.addComp(C.name, C.w, C.h, 1, C.dur, D.fps);
    comp.parentFolder = (C.folder == "main") ? fComps : (C.folder == "scenes") ? fScenes : fPre;
    comp.bgColor = [0, 0, 0];
    comp.motionBlur = true;
    built[id] = comp;
    for (var li = 0; li < C.layers.length; li++) {   // spec is bottom -> top; AE adds on top
        var d = C.layers[li], L = null;
        if (d.type == "text") L = buildText(comp, d);
        else if (d.type == "shape") L = buildShape(comp, d);
        else if (d.type == "solid") L = buildSolid(comp, d);
        else if (d.type == "footage") L = buildFootage(comp, d);
        else if (d.type == "precomp") L = buildPrecomp(comp, d);
        if (L && d.type != "footage" && d.type != "solid") { try { L.motionBlur = true; } catch (e) {} }
    }
}
var mainComp = built[D.main];
mainComp.openInViewer();
app.endUndoGroup();

var msg = "VSL Reel built.\nMain comp: " + mainComp.name;
if (missingFonts.length) msg += "\n\nFonts not found (install them from the Fonts folder, then re-run):\n" + missingFonts.join("\n");
if (glowNote) msg += "\n\n" + glowNote;
alert(msg);
})();
'''

out = JS.replace('__DATA__', json.dumps(data, ensure_ascii=True, separators=(',', ':')))
open('/home/user/_.vault/VSL_Edit/Build_VSL_Reel.jsx', 'w').write(out)
print('jsx bytes', len(out))
