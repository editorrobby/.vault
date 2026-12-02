/* =====================================================================
   BRITAIN: WHY THE INSTABILITY?  After Effects project builder
   Builds BOTH videos (v2 British look + v1 French look) into ONE project.

   HOW TO USE
     1. Keep this script next to the "Footage", "Audio" folders.
     2. Install the fonts in "Fonts" (double-click > Install), restart AE.
     3. After Effects > File > Scripts > Run Script File... > pick this file.
     4. It builds every comp and saves "Britain_Explainer_v1_v2.aep"
        in this folder (or use File > Save As).

   WHAT YOU GET
     - Each version: a MAIN comp, one comp per scene, one comp per
       transition, an SFX comp (each sound effect on its own layer).
     - Your voiceover on 1 layer, music on 1 layer, SFX comp on 1 layer.
     - All text = real text layers. Characters = shape layers + nulls.
     - Every move = 2 keyframes (ease them in the Graph Editor).
       Looping motion (walk, breathe, bob, rain) = 1 expression each.
   ===================================================================== */
(function () {
var DATA = /*__DATA__*/null;
var ROOT = (new File($.fileName)).parent;
var missing = [];

function fp(rel) { return new File(ROOT.fsName + "/" + rel); }
function folder(name, parent) { var f = app.project.items.addFolder(name); if (parent) f.parentFolder = parent; return f; }
function importFile(rel, parent) {
  var f = fp(rel); if (!f.exists) { missing.push(rel); return null; }
  var io = new ImportOptions(f); var it = app.project.importFile(io);
  if (parent) it.parentFolder = parent;
  try { if (it.mainSource && it.mainSource.hasAlpha) it.mainSource.alphaMode = AlphaMode.STRAIGHT; } catch (e) {}
  return it;
}

/* ---------- progress window ---------- */
var win = null, bar = null, txt = null;
try { win = new Window("palette", "Building Britain Explainer...", undefined); txt = win.add("statictext", undefined, "Starting..."); txt.preferredSize = [420, 20];
  bar = win.add("progressbar", undefined, 0, 100); bar.preferredSize = [420, 12]; win.show(); } catch (e) { win = null; }
function progress(msg, v) { if (!win) return; try { txt.text = msg; bar.value = v; win.update(); } catch (e) {} }

/* ---------- fonts ---------- */
var fontCache = {};
function pickFont(names) {
  var key = names.join("|"); if (fontCache[key]) return fontCache[key];
  var pick = names[0];
  try { if (app.fonts && app.fonts.getFontsByPostScriptName) { for (var i = 0; i < names.length; i++) { var r = app.fonts.getFontsByPostScriptName(names[i]); if (r && r.length) { pick = names[i]; break; } } } } catch (e) {}
  fontCache[key] = pick; return pick;
}

/* ---------- keyframes ---------- */
function interp(t) { return t == 2 ? KeyframeInterpolationType.HOLD : (t == 1 ? KeyframeInterpolationType.BEZIER : KeyframeInterpolationType.LINEAR); }
function easeDims(prop) {
  if (prop.isSpatial) return 1;
  var t = prop.propertyValueType;
  if (t == PropertyValueType.ThreeD) return 3;
  if (t == PropertyValueType.TwoD) return 2;
  return 1;
}
function mkEase(e, n) { var out = []; for (var i = 0; i < n; i++) { var sp = e[0].length > i ? e[0][i] : (e[0].length ? e[0][0] : 0); if (n == 3 && i == 2) sp = 0; out.push(new KeyframeEase(sp, e[1])); } return out; }
function toVal(v, conv) { return conv ? conv(v) : v; }
// ks rows: [time, value, inType, outType, (inEase, outEase)]
function setKeys(prop, ks, conv) {
  if (!ks || !ks.length) return;
  var times = [], vals = [], i;
  for (i = 0; i < ks.length; i++) { times.push(ks[i][0]); vals.push(toVal(ks[i][1], conv)); }
  prop.setValuesAtTimes(times, vals);
  var n = easeDims(prop), spatial = prop.isSpatial;
  for (i = 0; i < ks.length; i++) {
    var k = ks[i], idx = prop.nearestKeyIndex(k[0]);
    if (k.length > 4) { try { prop.setTemporalEaseAtKey(idx, mkEase(k[4], n), mkEase(k[5], n)); } catch (e1) {} }
    prop.setInterpolationTypeAtKey(idx, interp(k[2]), interp(k[3]));
    if (spatial) { try { prop.setSpatialAutoBezierAtKey(idx, false); prop.setSpatialContinuousAtKey(idx, false); var z = prop.value.length == 3 ? [0, 0, 0] : [0, 0]; prop.setSpatialTangentsAtKey(idx, z, z); } catch (e2) {} }
  }
}
function s3(v) { return [v[0], v[1], 100]; }
function rectShape(r) { var s = new Shape(); s.vertices = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]]; s.inTangents = [[0, 0], [0, 0], [0, 0], [0, 0]]; s.outTangents = [[0, 0], [0, 0], [0, 0], [0, 0]]; s.closed = true; return s; }

/* ---------- layers ---------- */
var BLEND = { overlay: "OVERLAY", multiply: "MULTIPLY", screen: "SCREEN", "soft-light": "SOFT_LIGHT" };
function TR(L, name) { return L.property("ADBE Transform Group").property(name); }
function vectors(L) { return L.property("ADBE Root Vectors Group").property(1).property("ADBE Vectors Group"); }

function buildShape(comp, d) {
  var L = comp.layers.addShape(), sh = d.sh, i;
  var g = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group"); g.name = d.n;
  if (sh.kind == "rect") {
    var r = vectors(L).addProperty("ADBE Vector Shape - Rect");
    r.property("ADBE Vector Rect Size").setValue(sh.size); r.property("ADBE Vector Rect Position").setValue(sh.pos); r.property("ADBE Vector Rect Roundness").setValue(sh.round);
  } else if (sh.kind == "ell") {
    var el = vectors(L).addProperty("ADBE Vector Shape - Ellipse");
    el.property("ADBE Vector Ellipse Size").setValue(sh.size); el.property("ADBE Vector Ellipse Position").setValue(sh.pos);
  } else {
    for (i = 0; i < sh.paths.length; i++) {
      var p = sh.paths[i], s = new Shape(); s.vertices = p.v; s.inTangents = p.i; s.outTangents = p.o; s.closed = p.c;
      var pg = vectors(L).addProperty("ADBE Vector Shape - Group"); pg.property("ADBE Vector Shape").setValue(s);
    }
  }
  if (sh.trim) { var tm = vectors(L).addProperty("ADBE Vector Filter - Trim"); setKeys(tm.property("ADBE Vector Trim End"), sh.trim); }
  if (sh.stroke) {
    var st = vectors(L).addProperty("ADBE Vector Graphic - Stroke");
    st.property("ADBE Vector Stroke Color").setValue(sh.stroke[0]); st.property("ADBE Vector Stroke Width").setValue(sh.stroke[1]);
    st.property("ADBE Vector Stroke Opacity").setValue(sh.stroke[2]); st.property("ADBE Vector Stroke Line Cap").setValue(sh.stroke[3]);
    st.property("ADBE Vector Stroke Line Join").setValue(2);
    if (sh.dash) { try { var ds = vectors(L).property("ADBE Vector Graphic - Stroke").property("ADBE Vector Stroke Dashes");
      ds.addProperty("ADBE Vector Stroke Dash 1").setValue(sh.dash[0]);
      vectors(L).property("ADBE Vector Graphic - Stroke").property("ADBE Vector Stroke Dashes").addProperty("ADBE Vector Stroke Gap 1").setValue(sh.dash[1]); } catch (e) {} }
  }
  if (sh.fill) { var fl = vectors(L).addProperty("ADBE Vector Graphic - Fill"); fl.property("ADBE Vector Fill Color").setValue(sh.fill[0]); fl.property("ADBE Vector Fill Opacity").setValue(sh.fill[1]); }
  return L;
}

function buildText(comp, d) {
  var t = d.tx, L = comp.layers.addText(t.s);
  var tp = L.property("ADBE Text Properties").property("ADBE Text Document"), doc = tp.value;
  try { doc.resetCharStyle(); doc.resetParagraphStyle(); } catch (e0) {}
  doc.text = t.s;
  try { doc.font = pickFont(t.font); } catch (ef) {}
  doc.fontSize = t.size;
  doc.applyFill = true; doc.fillColor = t.col; doc.applyStroke = false;
  doc.tracking = t.tr;
  doc.justification = t.j == "l" ? ParagraphJustification.LEFT_JUSTIFY : (t.j == "r" ? ParagraphJustification.RIGHT_JUSTIFY : ParagraphJustification.CENTER_JUSTIFY);
  try { doc.fauxBold = false; doc.fauxItalic = false; doc.allCaps = false; doc.smallCaps = false; } catch (e1) {}
  try { doc.autoLeading = false; doc.leading = t.lead; } catch (e2) {}
  tp.setValue(doc);
  if (d.cnt) {
    var fx = L.property("ADBE Effect Parade").addProperty("ADBE Slider Control"); fx.name = "Counter";
    setKeys(L.property("ADBE Effect Parade").property("Counter").property("ADBE Slider Control-0001"), d.cnt.k);
    tp.expression = d.cnt.x;
  }
  return L;
}

function buildLayer(comp, d, made, foot) {
  var L;
  if (d.ty == "null") { L = comp.layers.addNull(); }
  else if (d.ty == "img") { var it = foot[d.f]; if (!it) return null; L = comp.layers.add(it); }
  else if (d.ty == "text") { L = buildText(comp, d); }
  else { L = buildShape(comp, d); }
  L.name = d.n;
  if (d.par >= 0 && made[d.par]) { if (typeof L.setParentWithJump == "function") L.setParentWithJump(made[d.par]); else L.parent = made[d.par]; }
  // timing
  var ip = Math.max(0, d.ip), op = Math.min(comp.duration, d.op);
  L.startTime = 0; if (op > ip) { L.inPoint = ip; L.outPoint = op; }
  // transform (static values, then 2-keyframe moves, then loop expressions)
  TR(L, "ADBE Anchor Point").setValue(d.a);
  TR(L, "ADBE Position").setValue(d.p);
  TR(L, "ADBE Scale").setValue(s3(d.s));
  TR(L, "ADBE Rotate Z").setValue(d.r);
  if (d.ty != "null") TR(L, "ADBE Opacity").setValue(d.o);
  if (d.k.p) setKeys(TR(L, "ADBE Position"), d.k.p);
  if (d.k.s) setKeys(TR(L, "ADBE Scale"), d.k.s, s3);
  if (d.k.r) setKeys(TR(L, "ADBE Rotate Z"), d.k.r);
  if (d.k.o) setKeys(TR(L, "ADBE Opacity"), d.k.o);
  if (d.x.p) TR(L, "ADBE Position").expression = d.x.p;
  if (d.x.s) TR(L, "ADBE Scale").expression = d.x.s;
  if (d.x.r) TR(L, "ADBE Rotate Z").expression = d.x.r;
  if (d.x.o) TR(L, "ADBE Opacity").expression = d.x.o;
  if (d.mask) {
    var m = L.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"); m.name = "Wipe reveal (" + d.mask.dir + ")";
    var ms = L.property("ADBE Mask Parade").property(1).property("ADBE Mask Shape");
    if (d.mask.k.length > 1) setKeys(ms, d.mask.k, rectShape); else ms.setValue(rectShape(d.mask.k[0][1]));
  }
  if (d.bm && BLEND[d.bm]) L.blendingMode = BlendingMode[BLEND[d.bm]];
  if (d.cm) { try { L.comment = d.cm; } catch (e) {} }
  if (d.ty == "null") L.label = 1; else if (d.ty == "text") L.label = 11; else if (d.ty == "img") L.label = 9; else L.label = 8;
  return L;
}

function fillComp(comp, layers, foot) {
  var made = [];
  for (var i = 0; i < layers.length; i++) made.push(buildLayer(comp, layers[i], made, foot));
  return made;
}

/* ---------- one version ---------- */
function buildVersion(V, audioFolder, audioItems, p0, p1) {
  var top = folder(V.label);
  var fScenes = folder(V.tag + " Scenes", top), fTrans = folder(V.tag + " Transitions", top), fAudio = folder(V.tag + " SFX", top), fFoot = folder(V.tag + " Footage (replace images here)", top);
  var subs = {}, foot = {}, i;
  for (i = 0; i < V.footage.length; i++) {
    var rel = V.footage[i].file, parts = rel.split("/"), sub = parts.length > 2 ? parts[parts.length - 2] : "misc";
    if (!subs[sub]) subs[sub] = folder(sub, fFoot);
    foot[V.footage[i].id] = importFile(rel, subs[sub]);
  }
  var main = app.project.items.addComp(V.tag + " MAIN - " + V.label, 1920, 1080, 1, V.dur, V.fps);
  main.parentFolder = top; main.bgColor = V.bg;
  var built = [];
  for (i = 0; i < V.comps.length; i++) {
    var c = V.comps[i];
    progress(V.tag + ": " + c.name + " (" + c.layers.length + " layers)", p0 + (p1 - p0) * i / V.comps.length);
    var comp = app.project.items.addComp(c.name, 1920, 1080, 1, Math.max(c.dur, 1 / V.fps), V.fps);
    comp.parentFolder = c.kind == "scene" ? fScenes : fTrans; comp.bgColor = c.bg;
    fillComp(comp, c.layers, foot);
    built.push({ c: c, comp: comp });
  }
  // stack in MAIN: scenes (bottom), transitions, overlays, then audio on top
  var kinds = ["scene", "trans"];
  for (var kk = 0; kk < 2; kk++) for (i = 0; i < built.length; i++) if (built[i].c.kind == kinds[kk]) {
    var Lc = main.layers.add(built[i].comp); Lc.startTime = built[i].c.start; Lc.label = kk ? 13 : 10;
  }
  fillComp(main, V.main, foot);
  // SFX comp: every sound effect on its own layer
  var sfxComp = app.project.items.addComp(V.tag + " SFX (all sound effects)", 1920, 1080, 1, V.dur, V.fps);
  sfxComp.parentFolder = fAudio;
  for (i = 0; i < V.sfx.length; i++) {
    var s = V.sfx[i], it = audioItems[s.f]; if (!it) continue;
    var La = sfxComp.layers.add(it); La.startTime = s.t; La.name = s.f.replace(".wav", "") + " @ " + s.t + "s";
    La.property("ADBE Audio Group").property("ADBE Audio Levels").setValue([s.db, s.db]);
  }
  var Ls = main.layers.add(sfxComp); Ls.name = "SFX (sound effects comp)"; Ls.label = 14;
  var mus = importFile(V.music, audioFolder); if (mus) { var Lm = main.layers.add(mus); Lm.name = "MUSIC bed"; Lm.label = 14; }
  if (audioItems.vo) { var Lv = main.layers.add(audioItems.vo); Lv.name = "VOICEOVER (your audio)"; Lv.label = 14; }
  return main;
}

/* ---------- run ---------- */
if (!DATA) { alert("No data in script."); return; }
app.newProject();
app.beginUndoGroup("Build Britain Explainer");
var aud = folder("Audio (shared)"), sfxF = folder("SFX files", aud), audioItems = {};
audioItems.vo = importFile(DATA.vo, aud);
for (var s = 0; s < DATA.sfxFiles.length; s++) audioItems[DATA.sfxFiles[s]] = importFile("Audio/SFX/" + DATA.sfxFiles[s], sfxF);
var mains = [];
for (var v = 0; v < DATA.versions.length; v++) mains.push(buildVersion(DATA.versions[v], aud, audioItems, 100 * v / DATA.versions.length, 100 * (v + 1) / DATA.versions.length));
app.endUndoGroup();
progress("Saving...", 100);
var saved = "";
try { var out = new File(ROOT.fsName + "/Britain_Explainer_v1_v2.aep"); app.project.save(out); saved = out.fsName; } catch (e) { saved = ""; }
if (win) try { win.close(); } catch (e) {}
try { mains[0].openInViewer(); } catch (e) {}
alert("Done!\n\nBuilt " + DATA.versions.length + " videos into one project." + (saved ? "\nSaved as:\n" + saved : "\nUse File > Save As to save the project.") +
  (missing.length ? "\n\nMissing files (" + missing.length + "):\n" + missing.slice(0, 10).join("\n") : ""));
})();
