/*  Build_Figma_Edit.jsx  -  rebuilds the approved "Figma" vertical edit inside After Effects 2026.
    File > Scripts > Run Script File...  and pick this file (keep it next to the "assets" folder).
    Main comp = 12 scene precomps in a row. Each scene precomp holds its own footage cut, graphics
    (shape + live text layers), word-by-word captions and its piece of your voice (one audio layer).
    Every layer starts/ends only where it is actually seen. 2 keyframes per move; ease it in the Graph Editor.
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
var F_MAIN = folder("01 Main"), F_SCN = folder("02 Scenes"), F_PRE = folder("03 Precomps (cards, UI)"), F_FOOT = folder("04 Footage & Audio"), F_IMG = folder("05 Icons");
var ORGF = 0, ORG = 0, KSH = 0, PREF = F_PRE;   // ORG = absolute time of the current comp's 0;  KSH = temporary key shift (see keyed())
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
    var t = snap(v[i][0]) - ORG + KSH; if (i > 0 && t <= times[i - 1]) t = times[i - 1] + 1 / FPS;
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
// in/out in absolute frames -> local comp time
function inOut(L, fa, fb, dur) {
  var a = Math.max(0, (fa - ORGF) / FPS), b = Math.min(dur, (fb - ORGF) / FPS);
  if (b <= a) b = a + 1 / FPS;
  L.outPoint = b; L.inPoint = a; L.outPoint = b;
}
function mkComp(name, w, h, dur, fol) {
  var c = P.items.addComp(name, Math.max(4, Math.round(w)), Math.max(4, Math.round(h)), 1, Math.max(1 / FPS, dur), FPS);
  c.parentFolder = fol || PREF; return c;
}
function setOrg(f) { ORGF = f; ORG = f / FPS; }
// earliest keyframe (absolute seconds) of a node's animation
function minKey(o) {
  var m = 1e9;
  for (var k in o) { if (!o.hasOwnProperty(k)) continue; var v = o[k];
    if (k === "num") v = v.k;
    if (isKF(v)) for (var i = 0; i < v.length; i++) m = Math.min(m, v[i][0]); }
  return m;
}
// keys that fall before the comp's 0 are written shifted right, then the layer is slid back:
// AE keeps them exactly where they belong, the layer just starts before frame 0.
function shiftFor(km) { return km < ORG ? Math.ceil((ORG - km) * FPS - 1e-6) / FPS : 0; }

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
  L.transform.anchorPoint.setValue([0, 0]);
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
  L.transform.anchorPoint.setValue([0, 0]);
  return L;
}
function mkImg(comp, p, name) {
  var L = comp.layers.add(img(p.id)); L.name = name; L.transform.anchorPoint.setValue([0, 0]); L.transform.scale.setValue([50, 50]); return L;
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

// counting number: "Counter %" slider 0 -> 100 (2 keys) drives the Source Text
function addCounter(L, num) {
  var sl = fxAdd(L, ["ADBE Slider Control"]); sl.name = "Counter %"; setP(sl.property(1), num.k);
  var ex = "var p=effect(\"Counter %\")(1)/100; var v=Math.round(" + num.a + "+(" + num.b + "-" + num.a + ")*p);";
  ex += num.kind === "money" ? "\"$\"+v.toString().replace(/\\B(?=(\\d{3})+(?!\\d))/g,\",\")+(v>=" + num.b + "?\"+\":\"\")" : "v.toString()";
  L.property("ADBE Text Properties").property("ADBE Text Document").expression = ex;
}
// ---------------- build node ----------------
var INNER = {};
function buildInner(n) {           // a precomp's content is built once; split copies reuse it
  if (INNER[n.id]) return INNER[n.id];
  var sv = [ORGF, KSH]; setOrg(n.fa); KSH = 0;
  var pad = n.pad, dur = (n.fb - n.fa) / FPS;
  var C = mkComp(n.n, n.w + 2 * pad, n.h + 2 * pad, dur);
  var clip = null;
  for (var i = 0; i < n.prims.length; i++) {
    var p = n.prims[i], an = p.own ? n.pr : null, cnt = (p.t === "text" && p.num && n.pr.num) ? n.pr.num : null;
    KSH = an ? shiftFor(minKey(an)) : (cnt ? shiftFor(minKey({ num: cnt })) : 0);
    var mk2 = mkPrim(C, p, (p.t === "text" ? p.txt : (p.own ? "Card" : p.t)), an);
    if (cnt) addCounter(mk2.L, cnt);
    mk2.L.transform.position.setValue([pad + p.ref[0], pad + p.ref[1]]);
    if (mk2.k === 2) mk2.L.transform.scale.setValue([50, 50]);
    mk2.L.startTime = -KSH; KSH = 0;
    inOut(mk2.L, n.fa, n.fb, dur);
    if (p.own && n.ovf) { clip = mk2.L.duplicate(); clip.name = "Clip matte"; clip.enabled = false; var cfx = clip.property("ADBE Effect Parade"); while (cfx.numProperties > 0) cfx.property(1).remove(); }
    else if (clip) { try { mk2.L.setTrackMatte(clip, TrackMatteType.ALPHA); } catch (e) {} }
  }
  for (var j = 0; j < n.kids.length; j++) {
    var KL = build(n.kids[j], C, [pad, pad], dur, n.fa, n.fb);
    if (clip && KL) { try { KL.setTrackMatte(clip, TrackMatteType.ALPHA); } catch (e) {} }
  }
  setOrg(sv[0]); KSH = sv[1];
  INNER[n.id] = C; return C;
}
// n = node, comp = where it goes, off = pixel offset, dur = comp duration, [fa,fb) = frames it may live in
function build(n, comp, off, dur, fa, fb) {
  var L, base = 0;
  fa = Math.max(fa, n.fa); fb = Math.min(fb, n.fb);
  if (fb <= fa) return null;
  KSH = shiftFor(minKey(n.pr));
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
    if (n.pr.num && p0.t === "text") addCounter(L, n.pr.num);
  } else {
    var kshOuter = KSH, C = buildInner(n); KSH = kshOuter;
    L = comp.layers.add(C); L.name = n.n;
    base = (n.fa - ORGF) / FPS;              // precomp frame 0 = the node's first visible frame
    L.startTime = base + KSH;
    applyXf(L, n, off, 1, [-n.pad, -n.pad]);
  }
  L.startTime = base;                        // slide back: keys land exactly on their frames
  if (n.k === "leaf") L.startTime = -KSH;
  KSH = 0;
  inOut(L, fa, fb, dur);
  if (n.glass) glassBlur(comp, L);
  return L;
}

// ---------------- footage source (graded once, used by every cut) ----------------
var rawItem = P.importFile(new ImportOptions(new File(A + "footage/raw_footage_upright.mp4"))); rawItem.parentFolder = F_FOOT;
var voiceItem = P.importFile(new ImportOptions(new File(A + "audio/voice_edit_clean.wav"))); voiceItem.parentFolder = F_FOOT;
var SRC = P.items.addComp("SOURCE - raw footage (graded)", W, H, 1, rawItem.duration, rawItem.frameRate || 25); SRC.parentFolder = F_FOOT;
var RL = SRC.layers.add(rawItem); RL.name = "raw_footage_upright.mp4";
RL.transform.scale.setValue([W / rawItem.width * 100, H / rawItem.height * 100]);
var GR = SRC.layers.addSolid([1, 1, 1], "GRADE (adjustment)", W, H, 1, rawItem.duration); GR.adjustmentLayer = true;
var bc = fxAdd(GR, ["ADBE Brightness & Contrast 2"]); if (bc) { setFx(bc, 1, -4); setFx(bc, 2, 16); try { bc.property(3).setValue(1); } catch (e) {} }
var vb = fxAdd(GR, ["ADBE Vibrance"]); if (vb) { setFx(vb, 1, 22); setFx(vb, 2, 14); }
var us = fxAdd(GR, ["ADBE Unsharp Mask2"]); if (us) { setFx(us, 1, 45); setFx(us, 2, 1.5); }
function tc(s) { var m = Math.floor(s / 60), r = s - m * 60; return m + ":" + (r < 10 ? "0" : "") + r.toFixed(2); }

// ---------------- scenes ----------------
var SCN = [];
for (var si = 0; si < DATA.scenes.length; si++) {
  var sc = DATA.scenes[si], f0 = sc.f0, f1 = sc.f1, sdur = (f1 - f0) / FPS;
  setOrg(f0); KSH = 0;
  PREF = P.items.addFolder(sc.c + " " + sc.n); PREF.parentFolder = F_PRE;
  var SC = P.items.addComp(sc.c + " - " + sc.n, W, H, 1, sdur, FPS); SC.parentFolder = F_SCN;
  // footage cut(s): only the frames where the footage is not hidden behind a full-screen card
  for (var c = 0; c < DATA.clips.length; c++) {
    var cl = DATA.clips[c]; if (cl.fb <= f0 || cl.fa >= f1) continue;
    var FL = SC.layers.add(SRC); FL.name = sc.c + " Footage - cut " + (cl.n < 10 ? "0" : "") + cl.n + " (raw " + tc(cl.src) + ")";
    FL.audioEnabled = false;
    var fbase = cl.t0 - cl.src - ORG;          // raw time cl.src plays at edit time cl.t0
    KSH = shiftFor(Math.min(minKey({ y: cl.y, b: cl.bl, s: cl.sc }), 1e9));
    FL.startTime = fbase + KSH;
    FL.transform.anchorPoint.setValue(cl.an);
    FL.transform.position.dimensionsSeparated = true;
    FL.transform.property("ADBE Position_0").setValue(cl.x);
    setP(FL.transform.property("ADBE Position_1"), cl.y);
    setP(FL.transform.scale, cl.sc);
    if (isKF(cl.bl) || cl.bl > 0) addBlur(FL, cl.bl, true);
    FL.startTime = fbase; KSH = 0;
    inOut(FL, cl.fa, cl.fb, sdur);
  }
  // graphics + captions, bottom to top
  for (var t = 0; t < DATA.tops.length; t++) {
    var n = DATA.tops[t];
    if (n.caps) {
      var ws = [];
      for (var w = 0; w < DATA.caps.length; w++) if (DATA.caps[w].fa < f1 && DATA.caps[w].fb > f0) ws.push(DATA.caps[w]);
      if (!ws.length) continue;
      var CC = mkComp(sc.c + " Captions - word by word", W, H, sdur);
      var cf0 = 1e9, cf1 = 0;
      for (var w2 = 0; w2 < ws.length; w2++) {
        var cp = ws[w2];
        KSH = shiftFor(cp.t0);
        var WL = mkText(CC, cp, cp.txt);
        WL.transform.anchorPoint.setValue([0, 0]);
        WL.transform.position.dimensionsSeparated = true;
        WL.transform.property("ADBE Position_0").setValue(cp.ref[0]);
        setP(WL.transform.property("ADBE Position_1"), [[cp.t0, cp.ref[1] + 18, "out"], [cp.t0 + 0.2, cp.ref[1]]]);
        setP(WL.transform.opacity, [[cp.t0, 0, "out"], [cp.t0 + 0.2, 100]]);
        addBlur(WL, [[cp.t0, 20, "out"], [cp.t0 + 0.2, 0]], false);
        WL.startTime = -KSH; KSH = 0;
        inOut(WL, Math.max(cp.fa, f0), Math.min(cp.fb, f1), sdur);
        cf0 = Math.min(cf0, Math.max(cp.fa, f0)); cf1 = Math.max(cf1, Math.min(cp.fb, f1));
      }
      var CL = SC.layers.add(CC); CL.name = sc.c + " Captions - word by word";
      inOut(CL, cf0, cf1, sdur);
      continue;
    }
    if (n.fa < f1 && n.fb > f0) {
      var GL = build(n, SC, [0, 0], sdur, f0, f1);
      if (GL && n.n.indexOf(sc.c) !== 0) GL.name = sc.c + " " + n.n.replace(/^S\d\d /, "") + (parseInt(n.n.substr(1, 2), 10) > si + 1 ? " (enters early)" : " (cont.)");
    }
  }
  // this scene's piece of your voice - one audio layer
  var VL = SC.layers.add(voiceItem); VL.name = sc.c + " VOICE (your audio)";
  VL.startTime = -ORG; inOut(VL, f0, f1, sdur);
  SCN.push({ comp: SC, f0: f0, f1: f1 });
}

// ---------------- main comp: scenes back to back ----------------
setOrg(0);
var MC = P.items.addComp("FIGMA EDIT - 1080x1920 30fps", W, H, 1, DUR, FPS); MC.parentFolder = F_MAIN;
for (var q = SCN.length - 1; q >= 0; q--) {            // S01 ends up on top of the stack
  var SL = MC.layers.add(SCN[q].comp); SL.name = SCN[q].comp.name;
  SL.startTime = SCN[q].f0 / FPS; inOut(SL, SCN[q].f0, SCN[q].f1, DUR);
}
try { for (var m = 0; m < DATA.scenes.length; m++) MC.markerProperty.setValueAtTime(DATA.scenes[m].f0 / FPS, new MarkerValue(DATA.scenes[m].c + " " + DATA.scenes[m].n)); } catch (em) { LOG.push("Scene markers skipped"); }
MC.openInViewer();
var save = new File(ROOT.fsName + "/Figma_Edit.aep");
try { P.save(save); } catch (e) { LOG.push("Could not auto-save: " + e); }
app.endUndoGroup();
alert("Figma edit built.\n\nMain comp: \"FIGMA EDIT - 1080x1920 30fps\" (12 scene precomps)\nSaved as: " + save.fsName + (LOG.length ? "\n\nNotes:\n" + LOG.join("\n") : ""));
})();
