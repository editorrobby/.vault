/*  Build_Figma_Edit.jsx  -  rebuilds the approved "Figma" vertical edit inside After Effects 2026.
    File > Scripts > Run Script File...  and pick this file (keep it next to the "assets" folder).
    Creates: footage precomp (14 cuts + grade), every graphic as shape / live text layers, captions precomp,
    your voice on ONE audio layer, scene markers. Keyframes are 2 per move; set your own easing in the Graph Editor.
    Install the fonts in /fonts first (Inter + Archivo).                                                       */
(function () {
/*__DATA__*/
var FPS = 30, W = 1080, H = 1920, DUR = 45;
var ROOT = File($.fileName).parent;
var A = ROOT.fsName + "/assets/";
app.beginUndoGroup("Build Figma Edit");
if (!app.project) app.newProject();
var P = app.project;
function folder(n) { return P.items.addFolder(n); }
var F_MAIN = folder("01 Main"), F_PRE = folder("02 Precomps"), F_FOOT = folder("03 Footage & Audio"), F_IMG = folder("04 Icons");
var LOG = [];

// ---------------- helpers ----------------
function snap(t) { return Math.round(t * FPS) / FPS; }
function c3(c) { return [c[0] / 255, c[1] / 255, c[2] / 255]; }
function isKF(v) { return (v instanceof Array) && v.length > 0 && (v[0] instanceof Array) && typeof v[0][0] === "number" && v[0].length >= 2 && !(typeof v[0][1] === "undefined"); }
function ident(v) { return v; }
function easeDims(p) { var t = p.propertyValueType; if (t === PropertyValueType.TwoD) return 2; if (t === PropertyValueType.ThreeD) return 3; return 1; }
function E(n, infl) { var a = []; for (var i = 0; i < n; i++) a.push(new KeyframeEase(0, infl)); return a; }
var BZ = KeyframeInterpolationType.BEZIER, LN = KeyframeInterpolationType.LINEAR, HD = KeyframeInterpolationType.HOLD;
// ease name -> [outgoing side of first key, incoming side of second key]  (type, influence)
function sides(e) {
  switch (e) {
    case "io": return [[BZ, 60], [BZ, 60]];
    case "soft": return [[BZ, 40], [BZ, 70]];
    case "in": return [[BZ, 80], [LN, 0]];
    case "lin": return [[LN, 0], [LN, 0]];
    case "hold": return [[HD, 0], [LN, 0]];
    default: return [[LN, 0], [BZ, 80]];   // "out" / "back": fast start, soft landing
  }
}
function setP(prop, v, map) {
  map = map || ident;
  if (!isKF(v)) { prop.setValue(map(v)); return; }
  var times = [], i;
  for (i = 0; i < v.length; i++) {
    var t = snap(v[i][0]); if (i > 0 && t <= times[i - 1]) t = times[i - 1] + 1 / FPS;
    times.push(t); prop.setValueAtTime(t, map(v[i][1]));
  }
  var n = easeDims(prop);
  for (i = 0; i < v.length; i++) {
    var k = prop.nearestKeyIndex(times[i]);
    var inS = i > 0 ? sides(v[i - 1][2] || "out")[1] : [LN, 0];
    var outS = i < v.length - 1 ? sides(v[i][2] || "out")[0] : [LN, 0];
    try { prop.setTemporalEaseAtKey(k, E(n, inS[0] === BZ ? inS[1] : 16.67), E(n, outS[0] === BZ ? outS[1] : 16.67)); } catch (e1) {}
    try { prop.setInterpolationTypeAtKey(k, inS[0], outS[0]); } catch (e2) {}
  }
}
function fxAdd(L, names) {
  var par = L.property("ADBE Effect Parade");
  for (var i = 0; i < names.length; i++) { try { var e = par.addProperty(names[i]); if (e) return e; } catch (err) {} }
  return null;
}
function setFx(e, idx, v) { try { e.property(idx).setValue(v); } catch (err) {} }
function addBlur(L, v, edge) {
  var b = fxAdd(L, ["ADBE Gaussian Blur 2"]); if (!b) return;
  b.name = "Blur"; setP(b.property(1), v);
  if (edge) setFx(b, 3, 1);
}
function applyFx(L, list) {
  for (var i = 0; i < list.length; i++) {
    var f = list[i];
    if (f.t === "glow") {
      var g = fxAdd(L, ["Deep Glow 2", "Deep Glow"]);
      if (g) { g.name = "Deep Glow (light)"; continue; }
      g = fxAdd(L, ["ADBE Glo2"]);
      if (g) { g.name = "Glow (light)"; try { g.property("Glow Radius").setValue(f.soft); g.property("Glow Intensity").setValue(0.5); } catch (e) {} }
      continue;
    }
    var d = fxAdd(L, ["ADBE Drop Shadow"]); if (!d) continue;
    d.name = f.t === "halo" ? "Soft Halo" : "Drop Shadow";
    setFx(d, 1, c3(f.c)); setFx(d, 2, Math.round(255 * Math.min(1, f.a * (f.t === "halo" ? 1 : 1.2))));
    setFx(d, 3, f.dir || 180); setFx(d, 4, f.dist || 0); setFx(d, 5, Math.min(250, f.soft));
  }
}
var IMG = {};
function img(id) {
  if (!IMG[id]) { var it = P.importFile(new ImportOptions(new File(A + "icons/" + id + ".png"))); it.parentFolder = F_IMG; IMG[id] = it; }
  return IMG[id];
}
function inOut(L, tin, tout) {
  var a = Math.max(0, snap(tin)), b = Math.min(DUR, snap(tout));
  if (b <= a) b = a + 1 / FPS;
  L.outPoint = b; L.inPoint = a; L.outPoint = b;
}
function mkComp(name, w, h) {
  var c = P.items.addComp(name, Math.max(4, Math.round(w)), Math.max(4, Math.round(h)), 1, DUR, FPS);
  c.parentFolder = F_PRE; return c;
}

// ---------------- primitives ----------------
function mkRect(comp, p, an, name) {
  var L = comp.layers.addShape(); L.name = name;
  var g = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group"); g.name = p.dots ? "Dot grid" : (p.blob ? "Blob" : "Box");
  var c = g.property("ADBE Vectors Group");
  var bw = p.bd ? p.bd.w : 0;
  if (p.blob) {
    var el = c.addProperty("ADBE Vector Shape - Ellipse"); el.property("ADBE Vector Ellipse Size").setValue([p.w, p.h]); el.property("ADBE Vector Ellipse Position").setValue([p.x + p.w / 2, p.y + p.h / 2]);
  } else {
    var r = c.addProperty("ADBE Vector Shape - Rect");
    var sz = r.property("ADBE Vector Rect Size");
    if (an && (an.w || an.h)) {
      var wk = an.w || [[0, p.w]], hk = an.h || [[0, p.h]];
      var ks = []; for (var i = 0; i < wk.length; i++) ks.push([wk[i][0], [wk[i][1] - bw, (hk[i] ? hk[i][1] : hk[hk.length - 1][1]) - bw], wk[i][2]]);
      setP(sz, ks);
    } else sz.setValue([p.w - bw, p.h - bw]);
    r.property("ADBE Vector Rect Position").setValue([p.x + p.w / 2, p.y + p.h / 2]);
    if (an && an.rad) setP(r.property("ADBE Vector Rect Roundness"), an.rad); else r.property("ADBE Vector Rect Roundness").setValue(Math.max(0, p.rad - bw / 2));
  }
  if (p.bd) {
    var s = c.addProperty("ADBE Vector Graphic - Stroke");
    s.property("ADBE Vector Stroke Color").setValue(c3(p.bd.c)); s.property("ADBE Vector Stroke Opacity").setValue(p.bd.a * 100); s.property("ADBE Vector Stroke Width").setValue(bw);
    if (p.bd.dash) { var ds = s.property("ADBE Vector Stroke Dashes"); try { ds.addProperty("ADBE Vector Stroke Dash 1").setValue(9); ds.addProperty("ADBE Vector Stroke Gap 1").setValue(7); } catch (e) {} }
  }
  var hasFill = p.fill[3] > 0 || p.grad || (an && an.bg);
  if (hasFill) {
    var f = c.addProperty("ADBE Vector Graphic - Fill");
    if (an && an.bg) { setP(f.property("ADBE Vector Fill Color"), an.bg, function (v) { return c3(v); }); f.property("ADBE Vector Fill Opacity").setValue(100); }
    else if (p.grad) { f.property("ADBE Vector Fill Color").setValue(c3(p.grad.c1)); }
    else { f.property("ADBE Vector Fill Color").setValue(c3(p.fill)); f.property("ADBE Vector Fill Opacity").setValue(p.fill[3] * 100); }
  }
  if (p.dots) {   // cream canvas dot grid = 1 ellipse + 2 repeaters
    var dg = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group"); dg.name = "Dots";
    var dc = dg.property("ADBE Vectors Group");
    var de = dc.addProperty("ADBE Vector Shape - Ellipse"); de.property("ADBE Vector Ellipse Size").setValue([5, 5]); de.property("ADBE Vector Ellipse Position").setValue([p.x + 22, p.y + 22]);
    var df = dc.addProperty("ADBE Vector Graphic - Fill"); df.property("ADBE Vector Fill Color").setValue(c3([46, 51, 53])); df.property("ADBE Vector Fill Opacity").setValue(16);
    var r1 = dc.addProperty("ADBE Vector Filter - Repeater"); r1.property("ADBE Vector Repeater Copies").setValue(Math.ceil(p.w / 44));
    r1.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position").setValue([44, 0]);
    var r2 = dc.addProperty("ADBE Vector Filter - Repeater"); r2.property("ADBE Vector Repeater Copies").setValue(Math.ceil(p.h / 44));
    r2.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position").setValue([0, 44]);
    try { r1.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Start Opacity").setValue(100); } catch (e) {}
    dg.moveTo(1);   // dots above fill
  }
  if (p.grad) {
    var gr = fxAdd(L, ["ADBE Ramp"]);
    if (gr) {
      gr.name = "Gradient";
      gr.property(2).setValue(c3(p.grad.c1)); gr.property(4).setValue(c3(p.grad.c2));
      gr.property(1).expression = "var r=sourceRectAtTime(time,false);[r.left+r.width*" + p.grad.s[0].toFixed(3) + ",r.top+r.height*" + p.grad.s[1].toFixed(3) + "]";
      gr.property(3).expression = "var r=sourceRectAtTime(time,false);[r.left+r.width*" + p.grad.e[0].toFixed(3) + ",r.top+r.height*" + p.grad.e[1].toFixed(3) + "]";
    }
  }
  if (p.blob) addBlur(L, 200, false);
  else if (p.blur) addBlur(L, p.blur * 2.2, false);
  applyFx(L, p.fx);
  L.anchorPoint.setValue([0, 0]);
  return L;
}
function mkText(comp, p, name) {
  var L = comp.layers.addText(p.txt); L.name = name || p.txt;
  var tp = L.property("ADBE Text Properties").property("ADBE Text Document");
  var td = tp.value;
  try { td.resetCharStyle(); td.resetParagraphStyle(); } catch (e) {}
  td.text = p.txt; try { td.font = p.font; } catch (ef) { LOG.push("Font missing: " + p.font); } td.fontSize = p.size; td.applyFill = true; td.fillColor = c3(p.col); td.applyStroke = false;
  td.tracking = p.trk; td.justification = p.al === "center" ? ParagraphJustification.CENTER_JUSTIFY : ParagraphJustification.LEFT_JUSTIFY;
  tp.setValue(td);
  if (p.alpha < 1) L.transform.opacity.setValue(p.alpha * 100);
  applyFx(L, p.fx);
  return L;
}
function mkPath(comp, list, name) {
  var L = comp.layers.addShape(); L.name = name;
  for (var j = 0; j < list.length; j++) {
    var p = list[j];
    for (var s = 0; s < p.subs.length; s++) {
      var sp = p.subs[s];
      var g = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group"); g.name = p.trim ? "Line (trim)" : "Line";
      var c = g.property("ADBE Vectors Group");
      var sh = new Shape(); var v = [], ii = [], oo = [];
      for (var k = 0; k < sp.v.length; k++) { v.push([sp.v[k][0] + p.off[0], sp.v[k][1] + p.off[1]]); ii.push(sp.i[k]); oo.push(sp.o[k]); }
      sh.vertices = v; sh.inTangents = ii; sh.outTangents = oo; sh.closed = sp.c;
      c.addProperty("ADBE Vector Shape - Group").property("ADBE Vector Shape").setValue(sh);
      var st = c.addProperty("ADBE Vector Graphic - Stroke");
      st.property("ADBE Vector Stroke Color").setValue(c3(p.col)); st.property("ADBE Vector Stroke Opacity").setValue(p.alpha * 100);
      st.property("ADBE Vector Stroke Width").setValue(p.sw); if (p.cap === "round") st.property("ADBE Vector Stroke Line Cap").setValue(2);
      if (p.trim) { var tr = c.addProperty("ADBE Vector Filter - Trim"); tr.name = "Trim Paths"; }
    }
  }
  L.anchorPoint.setValue([0, 0]);
  return L;
}
function mkImg(comp, p, name) {
  var L = comp.layers.add(img(p.id)); L.name = name; L.anchorPoint.setValue([0, 0]); L.transform.scale.setValue([50, 50]); return L;
}
// create the AE layer for a prim; returns {L, k} where k = pixel scale of the layer's own space (images are 2x)
function mkPrim(comp, p, name, an) {
  if (p.t === "rect") return { L: mkRect(comp, p, an, name), k: 1 };
  if (p.t === "text") return { L: mkText(comp, p, name), k: 1 };
  if (p.t === "img") return { L: mkImg(comp, p, name), k: 2 };
  if (p.t === "path") return { L: mkPath(comp, [p], name), k: 1 };
}

// ---------------- transforms ----------------
function applyXf(L, n, off, k, ref) {
  var pr = n.pr, T = L.transform;
  // anchor = layer origin expressed in the layer's own space
  T.anchorPoint.setValue([(n.o[0] - ref[0]) * k, (n.o[1] - ref[1]) * k]);
  var x = pr.x !== undefined ? pr.x : 0, y = pr.y !== undefined ? pr.y : 0;
  if (isKF(x) || isKF(y)) {
    T.position.dimensionsSeparated = true;
    setP(T.property("ADBE Position_0"), x, function (v) { return v + off[0]; });
    setP(T.property("ADBE Position_1"), y, function (v) { return v + off[1]; });
  } else T.position.setValue([x + off[0], y + off[1]]);
  var base = 100 / k;
  if (pr.sc !== undefined) setP(T.scale, pr.sc, function (v) { return [v[0] * base / 100 * 1, v[1] * base / 100 * 1]; });
  else if (k !== 1) T.scale.setValue([base, base]);
  if (pr.rot !== undefined) setP(T.rotation, pr.rot);
  if (pr.op !== undefined) setP(T.opacity, pr.op);
  if (pr.blur !== undefined) addBlur(L, pr.blur, false);
}
function glassBlur(comp, L) {   // frosted glass: blurred adjustment matted to the card
  var adj = comp.layers.addSolid([1, 1, 1], L.name + "  [glass blur]", comp.width, comp.height, 1);
  adj.adjustmentLayer = true; adj.moveAfter(L);
  var b = fxAdd(adj, ["ADBE Box Blur2"]); if (b) { b.property(1).setValue(26); }
  var m = L.duplicate(); m.name = L.name + "  [glass matte]"; m.enabled = false; m.moveAfter(adj);
  try { adj.setTrackMatte(m, TrackMatteType.ALPHA); } catch (e) { LOG.push("Track matte not set for " + L.name); }
  adj.inPoint = L.inPoint; adj.outPoint = L.outPoint;
}

// ---------------- build node ----------------
function build(n, comp, off) {
  var L;
  if (n.k === "leaf") {
    var mk;
    if (n.prims[0].t === "path") mk = { L: mkPath(comp, n.prims, n.n), k: 1 };
    else mk = mkPrim(comp, n.prims[0], n.n, n.pr);
    L = mk.L;
    applyXf(L, n, off, mk.k, n.prims[0].ref);
    var p0 = n.prims[0];
    if (n.pr.trim) {
      var root = L.property("ADBE Root Vectors Group");
      for (var g = 1; g <= root.numProperties; g++) {
        var tr = root.property(g).property("ADBE Vectors Group").property("ADBE Vector Filter - Trim");
        if (tr) setP(tr.property("ADBE Vector Trim End"), n.pr.trim);
      }
    }
    if (n.pr.ls && p0.t === "text") {
      var an = L.property("ADBE Text Properties").property("ADBE Text Animators").addProperty("ADBE Text Animator"); an.name = "Tracking";
      setP(an.property("ADBE Text Animator Properties").addProperty("ADBE Text Tracking Amount"), n.pr.ls);
    }
    if (n.pr.num && p0.t === "text") {
      var sl = fxAdd(L, ["ADBE Slider Control"]); sl.name = "Counter %"; setP(sl.property(1), n.pr.num.k);
      var ex = "var p=effect(\"Counter %\")(1)/100; var v=Math.round(" + n.pr.num.a + "+(" + n.pr.num.b + "-" + n.pr.num.a + ")*p);";
      ex += n.pr.num.kind === "money" ? "\"$\"+v.toString().replace(/\\B(?=(\\d{3})+(?!\\d))/g,\",\")+(v>=" + n.pr.num.b + "?\"+\":\"\")" : "v.toString()";
      L.property("ADBE Text Properties").property("ADBE Text Document").expression = ex;
    }
  } else {
    var pad = n.pad;
    var C = mkComp(n.n, n.w + 2 * pad, n.h + 2 * pad);
    var clip = null;
    for (var i = 0; i < n.prims.length; i++) {
      var p = n.prims[i];
      var mk2 = mkPrim(C, p, (p.t === "text" ? p.txt : (p.own ? "Card" : p.t)), p.own ? n.pr : null);
      mk2.L.transform.position.setValue([pad + p.ref[0], pad + p.ref[1]]);
      if (mk2.k === 2) mk2.L.transform.scale.setValue([50, 50]);
      if (p.own && n.ovf) { clip = mk2.L.duplicate(); clip.name = "Clip matte"; clip.enabled = false; var cfx = clip.property("ADBE Effect Parade"); while (cfx.numProperties > 0) cfx.property(1).remove(); }
      else if (clip) { try { mk2.L.setTrackMatte(clip, TrackMatteType.ALPHA); } catch (e) {} }
    }
    for (var j = 0; j < n.kids.length; j++) {
      var KL = build(n.kids[j], C, [pad, pad]);
      if (clip && KL) { try { KL.setTrackMatte(clip, TrackMatteType.ALPHA); } catch (e) {} }
    }
    L = comp.layers.add(C); L.name = n.n;
    applyXf(L, n, off, 1, [-pad, -pad]);
  }
  inOut(L, n.tin < 0 ? 0 : n.tin, n.tout > DUR ? DUR : n.tout);
  if (n.glass) glassBlur(comp, L);
  return L;
}

// ---------------- footage ----------------
var rawItem = P.importFile(new ImportOptions(new File(A + "footage/raw_footage_upright.mp4"))); rawItem.parentFolder = F_FOOT;
var voiceItem = P.importFile(new ImportOptions(new File(A + "audio/voice_edit_clean.wav"))); voiceItem.parentFolder = F_FOOT;
var FC = P.items.addComp("FOOTAGE - edited cuts", W, H, 1, DUR, FPS); FC.parentFolder = F_PRE;
var KX = W / rawItem.width * 100, KY = H / rawItem.height * 100;
for (var c = 0; c < DATA.clips.length; c++) {
  var cl = DATA.clips[c], sg = null;
  for (var s = 0; s < DATA.seg.length; s++) if (cl.t0 + 0.001 >= DATA.seg[s][0] && cl.t0 < DATA.seg[s][1]) sg = DATA.seg[s];
  var FL = FC.layers.add(rawItem); FL.name = "Cut " + (c + 1 < 10 ? "0" : "") + (c + 1);
  FL.audioEnabled = false;
  FL.startTime = snap(cl.t0) - cl.src;
  FL.inPoint = snap(cl.t0); FL.outPoint = snap(cl.t1);
  var ox = sg[4], oy = sg[5], tx = sg[6] || 0, ty = sg[7] || 0;
  FL.transform.anchorPoint.setValue([ox / KX * 100, oy / KY * 100]);
  FL.transform.position.setValue([ox + tx, oy + ty]);
  var t0 = Math.max(cl.t0, sg[0]), t1 = Math.min(cl.t1, sg[1]);
  var u0 = (t0 - sg[0]) / (sg[1] - sg[0]), u1 = (t1 - sg[0]) / (sg[1] - sg[0]);
  var s0 = sg[2] + (sg[3] - sg[2]) * u0, s1 = sg[2] + (sg[3] - sg[2]) * u1;
  if (Math.abs(s1 - s0) > 0.0001) setP(FL.transform.scale, [[t0, [KX * s0, KY * s0], "soft"], [t1, [KX * s1, KY * s1]]]);
  else FL.transform.scale.setValue([KX * s0, KY * s0]);
}
var GR = FC.layers.addSolid([1, 1, 1], "GRADE (adjustment)", W, H, 1); GR.adjustmentLayer = true;
var bc = fxAdd(GR, ["ADBE Brightness & Contrast 2"]); if (bc) { setFx(bc, 1, -4); setFx(bc, 2, 16); try { bc.property(3).setValue(1); } catch (e) {} }
var vb = fxAdd(GR, ["ADBE Vibrance"]); if (vb) { setFx(vb, 1, 22); setFx(vb, 2, 14); }
var us = fxAdd(GR, ["ADBE Unsharp Mask2"]); if (us) { setFx(us, 1, 45); setFx(us, 2, 1.5); }

// ---------------- main comp ----------------
var MC = P.items.addComp("FIGMA EDIT - 1080x1920 30fps", W, H, 1, DUR, FPS); MC.parentFolder = F_MAIN;
var FTL = MC.layers.add(FC); FTL.name = "FOOTAGE - edited cuts";
FTL.transform.position.dimensionsSeparated = true;
setP(FTL.transform.property("ADBE Position_1"), DATA.footY);
addBlur(FTL, DATA.footB, true);
for (var t = 0; t < DATA.tops.length; t++) {
  var n = DATA.tops[t];
  if (n.caps) {
    var CC = P.items.addComp("CAPTIONS - word by word", W, H, 1, DUR, FPS); CC.parentFolder = F_PRE;
    for (var w = 0; w < DATA.caps.length; w++) {
      var cp = DATA.caps[w];
      var WL = mkText(CC, cp, cp.txt);
      WL.transform.anchorPoint.setValue([0, 0]);
      WL.transform.position.dimensionsSeparated = true;
      WL.transform.property("ADBE Position_0").setValue(cp.ref[0]);
      setP(WL.transform.property("ADBE Position_1"), [[cp.t0, cp.ref[1] + 18, "out"], [cp.t0 + 0.2, cp.ref[1]]]);
      setP(WL.transform.opacity, [[cp.t0, 0, "out"], [cp.t0 + 0.2, 100]]);
      addBlur(WL, [[cp.t0, 20, "out"], [cp.t0 + 0.2, 0]], false);
      inOut(WL, cp.tin, cp.tout);
    }
    var CL = MC.layers.add(CC); CL.name = "CAPTIONS - word by word";
    continue;
  }
  build(n, MC, [0, 0]);
}
var VL = MC.layers.add(voiceItem); VL.name = "VOICE (your audio - one layer)";
try { for (var m = 0; m < DATA.scenes.length; m++) MC.markerProperty.setValueAtTime(snap(DATA.scenes[m][0]), new MarkerValue(DATA.scenes[m][1])); } catch (em) { LOG.push("Scene markers skipped"); }
MC.openInViewer();
var save = new File(ROOT.fsName + "/Figma_Edit.aep");
try { P.save(save); } catch (e) { LOG.push("Could not auto-save: " + e); }
app.endUndoGroup();
alert("Figma edit built.\n\nMain comp: \"FIGMA EDIT - 1080x1920 30fps\"\nSaved as: " + save.fsName + (LOG.length ? "\n\nNotes:\n" + LOG.join("\n") : ""));
})();
