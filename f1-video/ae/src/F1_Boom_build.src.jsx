/*  THE F1 BOOM  -  After Effects 2026 project builder  (v3)
    -------------------------------------------------
    File > Scripts > Run Script File...  and pick this file.
    It must sit next to the "assets" folder (keep the folder structure from the zip).
    Install the fonts in /fonts first (Exo 2, Titillium Web, JetBrains Mono).

    Builds: 3840x2160, 30 fps, 26.5 s (795 frames).
    - every shot is its own precomp (SH01 ... SH12) inside F1_BOOM_MAIN
    - all text is live text, all graphics are shape layers
    - every move is exactly 2 LINEAR keyframes: add your easing in the speed graph
    - placeholders are precomps named PH_... / LOGO_...: open one and drop your footage in,
      or Alt/Option-drag your footage onto the PH layer to replace it and keep its keyframes
    - audio: your voiceover on its own layer, music stems + every SFX on separate layers
    Saves F1_Boom.aep next to this script.
*/
(function () {
var S = 2, FPS = 30, W = 3840, H = 2160, TOTAL = 795;
var BASE = File($.fileName).parent;
var WARN = [];
function warn(m) { WARN.push(m); }
function safe(label, fn) { try { return fn(); } catch (e) { warn(label + ": " + e.toString()); return null; } }

function hex(h) { h = h.replace("#", ""); return [parseInt(h.substr(0, 2), 16) / 255, parseInt(h.substr(2, 2), 16) / 255, parseInt(h.substr(4, 2), 16) / 255]; }
var C = { bg: hex("0A0A0C"), panel: hex("131418"), line: hex("2A2C33"), neon: hex("D2FF00"), red: hex("E10600"),
          white: hex("F2F2F2"), grey: hex("8A8D96"), black: [0, 0, 0], dim: hex("5D6069") };
var EXO = "Exo2-BlackItalic", TIT = "TitilliumWeb-Bold", MONO = "JetBrainsMono-Regular", MONOB = "JetBrainsMono-Bold";

function fr(t) { return Math.round(t * FPS) / FPS; }
var OFF = 0;                       // start (s) of the shot being built; keyframes are written in global seconds
function K(prop, g0, v0, g1, v1) { // ONE move = TWO keyframes, linear (smooth them in the speed graph)
  var t0 = fr(g0 - OFF), t1 = fr(g1 - OFF);
  try {
    prop.setValueAtTime(t0, v0); prop.setValueAtTime(t1, v1);
    var a = prop.nearestKeyIndex(t0), b = prop.nearestKeyIndex(t1);
    prop.setInterpolationTypeAtKey(a, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
    prop.setInterpolationTypeAtKey(b, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
  } catch (e) {
    var who = ""; try { who = prop.propertyGroup(prop.propertyDepth).name + " > " + prop.name; } catch (e2) { who = "property"; }
    warn("Keyframes not set on " + who + " (" + g0 + "s): " + e.toString());
  }
}
// Time remap: AE turns remapping OFF if its last keyframe is deleted, so set the 2 new keys first,
// then delete the 2 automatic ones (never going to zero keys).
function REMAP(layer, g0, v0, g1, v1) {
  layer.timeRemapEnabled = true;
  var t0 = fr(g0 - OFF), t1 = fr(g1 - OFF);
  function TR() { return layer.property("ADBE Time Remapping"); }
  K(TR(), g0, v0, g1, v1);
  for (var i = TR().numKeys; i >= 1; i--) {
    if (TR().numKeys <= 2) break;
    var kt = TR().keyTime(i);
    if (Math.abs(kt - t0) > 0.001 && Math.abs(kt - t1) > 0.001) TR().removeKey(i);
  }
}
function TG(l) { return l.property("ADBE Transform Group"); }
function OP(l) { return TG(l).property("ADBE Opacity"); }
function PO(l) { return TG(l).property("ADBE Position"); }
function SC(l) { return TG(l).property("ADBE Scale"); }
function RO(l) { return TG(l).property("ADBE Rotate Z"); }
function P(x, y) { return [x * S, y * S]; }
function trimLayer(l, g0, g1) { l.inPoint = fr(g0 - OFF); l.outPoint = fr(g1 - OFF); }

// ---------------------------------------------------------------- project / folders
if (app.project && app.project.numItems > 0) {
  if (!app.newProject()) { alert("Build cancelled: the script needs a new, empty project (your open project was not touched)."); return; }
}
app.beginUndoGroup("Build F1 Boom");
var proj = app.project;
var F = {};
function folder(n) { var f = proj.items.addFolder(n); return f; }
F.comps = folder("01_COMPS"); F.shots = folder("02_SHOTS"); F.parts = folder("03_PARTS (rows, TV, driver, gantry)");
F.ph = folder("04_PLACEHOLDERS  (drop your footage + logos in here)"); F.foot = folder("05_YOUR_FOOTAGE");
F.img = folder("06_IMAGES"); F.audio = folder("07_AUDIO"); F.mus = folder("MUSIC (stems)"); F.sfx = folder("SFX");
F.mus.parentFolder = F.audio; F.sfx.parentFolder = F.audio;

function mkComp(name, w, h, durFrames, fold) {
  var c = proj.items.addComp(name, w, h, 1, durFrames / FPS, FPS); c.parentFolder = fold; c.bgColor = C.bg; return c;
}
function imp(rel, fold) {
  var f = new File(BASE.fsName + "/" + rel);
  if (!f.exists) { warn("Missing file: " + rel); return null; }
  var it = proj.importFile(new ImportOptions(f)); it.parentFolder = fold; return it;
}

// ---------------------------------------------------------------- SVG path -> AE Shape
function parseD(d, dx, dy) {
  dx = dx || 0; dy = dy || 0;
  var tok = d.replace(/([MLCZHVmlczhv])/g, " $1 ").replace(/,/g, " ").replace(/-/g, " -").replace(/^\s+|\s+$/g, "").split(/\s+/);
  var shapes = [], v = [], it = [], ot = [], closed = false, i = 0, cmd = "", cx = 0, cy = 0;
  function flush() {
    if (v.length) {
      if (closed && v.length > 1) {
        var a = v[0], b = v[v.length - 1];
        if (Math.abs(a[0] - b[0]) < 0.01 && Math.abs(a[1] - b[1]) < 0.01) { it[0] = it[it.length - 1]; v.pop(); it.pop(); ot.pop(); }
      }
      var s = new Shape(); s.vertices = v; s.inTangents = it; s.outTangents = ot; s.closed = closed; shapes.push(s);
    }
    v = []; it = []; ot = []; closed = false;
  }
  function num() { return parseFloat(tok[i++]); }
  while (i < tok.length) {
    var t = tok[i];
    if (t === "") { i++; continue; }
    if (/^[MLCZHV]$/.test(t)) { cmd = t; i++; if (cmd === "Z") { closed = true; flush(); continue; } if (cmd === "M") flush(); }
    if (cmd === "M" || cmd === "L") { cx = num(); cy = num(); v.push([(cx + dx) * S, (cy + dy) * S]); it.push([0, 0]); ot.push([0, 0]); if (cmd === "M") cmd = "L"; }
    else if (cmd === "H") { cx = num(); v.push([(cx + dx) * S, (cy + dy) * S]); it.push([0, 0]); ot.push([0, 0]); }
    else if (cmd === "V") { cy = num(); v.push([(cx + dx) * S, (cy + dy) * S]); it.push([0, 0]); ot.push([0, 0]); }
    else if (cmd === "C") {
      var x1 = num(), y1 = num(), x2 = num(), y2 = num(), x = num(), y = num();
      ot[ot.length - 1] = [(x1 - cx) * S, (y1 - cy) * S];
      v.push([(x + dx) * S, (y + dy) * S]); it.push([(x2 - x) * S, (y2 - y) * S]); ot.push([0, 0]); cx = x; cy = y;
    } else { i++; }
  }
  flush(); return shapes;
}

// ---------------------------------------------------------------- shape helpers (design px in, x2 internally)
function shapeLayer(comp, name, px, py) {
  var l = comp.layers.addShape(); l.name = name;
  TG(l).property("ADBE Anchor Point").setValue(P(px, py)); PO(l).setValue(P(px, py)); return l;
}
// IMPORTANT (AE rule): adding anything to a layer (shape, fill, effect, text animator...) can invalidate
// every property object you were holding for that layer. So a shape group is kept as {layer, index}
// and fetched fresh from the layer every time it is used.
function grp(l, name) {
  var g = l.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
  var h = { l: l, i: g.propertyIndex };
  G(h).name = name; return h;
}
function G(h) { return h.l.property("ADBE Root Vectors Group").property(h.i); }
function vecs(h) { return G(h).property("ADBE Vectors Group"); }
function GT(h) { return G(h).property("ADBE Vector Transform Group"); }
function addRect(g, x, y, w, h, r) {
  var p = vecs(g).addProperty("ADBE Vector Shape - Rect");
  p.property("ADBE Vector Rect Size").setValue([w * S, h * S]);
  p.property("ADBE Vector Rect Position").setValue([(x + w / 2) * S, (y + h / 2) * S]);
  if (r) p.property("ADBE Vector Rect Roundness").setValue(r * S);
}
function addEll(g, cx, cy, rx, ry) {
  var p = vecs(g).addProperty("ADBE Vector Shape - Ellipse");
  p.property("ADBE Vector Ellipse Size").setValue([rx * 2 * S, (ry || rx) * 2 * S]);
  p.property("ADBE Vector Ellipse Position").setValue([cx * S, cy * S]);
}
function addPath(g, d, dx, dy) {
  var sh = parseD(d, dx, dy);
  for (var i = 0; i < sh.length; i++) { var p = vecs(g).addProperty("ADBE Vector Shape - Group"); p.property("ADBE Vector Shape").setValue(sh[i]); }
}
function addStroke(g, col, w, opc, dash, join) {
  var si = vecs(g).addProperty("ADBE Vector Graphic - Stroke").propertyIndex;
  function ST() { return vecs(g).property(si); }
  ST().property("ADBE Vector Stroke Color").setValue(col); ST().property("ADBE Vector Stroke Width").setValue(w * S);
  if (opc != null) ST().property("ADBE Vector Stroke Opacity").setValue(opc);
  safe("stroke join", function () { ST().property("ADBE Vector Stroke Line Join").setValue(join || 2); });
  if (dash) safe("dashes", function () {
    ST().property("ADBE Vector Stroke Dashes").addProperty("ADBE Vector Stroke Dash 1").setValue(dash[0] * S);
    ST().property("ADBE Vector Stroke Dashes").addProperty("ADBE Vector Stroke Gap 1").setValue(dash[1] * S);
  });
}
function addFill(g, col, opc) {
  var f = vecs(g).addProperty("ADBE Vector Graphic - Fill");
  f.property("ADBE Vector Fill Color").setValue(col); if (opc != null) f.property("ADBE Vector Fill Opacity").setValue(opc);
}
// paint order: stroke above fill
function paint(g, o) { if (o.stroke) addStroke(g, o.stroke, o.sw || 2, o.so, o.dash, o.join); if (o.fill) addFill(g, o.fill, o.fo); }
function rectL(comp, name, x, y, w, h, o, px, py) {
  o = o || {}; var l = shapeLayer(comp, name, px == null ? x + w / 2 : px, py == null ? y + h / 2 : py);
  var g = grp(l, name); addRect(g, x, y, w, h, o.r); paint(g, o); return l;
}
function ellL(comp, name, cx, cy, r, o) { var l = shapeLayer(comp, name, cx, cy); var g = grp(l, name); addEll(g, cx, cy, r); paint(g, o); return l; }
function pathL(comp, name, d, o, px, py, dx, dy) { var l = shapeLayer(comp, name, px, py); var g = grp(l, name); addPath(g, d, dx, dy); paint(g, o); return l; }
function trim(l) { return l.property("ADBE Root Vectors Group").addProperty("ADBE Vector Filter - Trim").property("ADBE Vector Trim End"); }

function solid(comp, name, col, x, y, w, h) {
  var l = comp.layers.addSolid(col, name, Math.round(w * S), Math.round(h * S), 1);
  PO(l).setValue(P(x + w / 2, y + h / 2)); return l;
}
function bg(comp, col) { var l = solid(comp, "BG", col || C.bg, 0, 0, 1920, 1080); l.locked = false; return l; }
function grid(comp, opc) {   // 120 px grid of hairlines
  var l = shapeLayer(comp, "GRID", 960, 540);
  var gv = grp(l, "vertical"); addRect(gv, 0, 0, 1, 1080); addFill(gv, [1, 1, 1], 3.5);
  var r = vecs(gv).addProperty("ADBE Vector Filter - Repeater");
  r.property("ADBE Vector Repeater Copies").setValue(17); r.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position").setValue([120 * S, 0]);
  var gh = grp(l, "horizontal"); addRect(gh, 0, 0, 1920, 1); addFill(gh, [1, 1, 1], 3.5);
  var r2 = vecs(gh).addProperty("ADBE Vector Filter - Repeater");
  r2.property("ADBE Vector Repeater Copies").setValue(10); r2.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position").setValue([0, 120 * S]);
  if (opc != null) OP(l).setValue(opc); return l;
}
function vignette(comp) {
  var l = solid(comp, "VIGNETTE", C.black, 0, 0, 1920, 1080);
  safe("vignette mask", function () {
    var mi = l.property("ADBE Mask Parade").addProperty("ADBE Mask Atom").propertyIndex; var k = 0.5523;
    function M() { return l.property("ADBE Mask Parade").property(mi); }
    var cx = W / 2, cy = H / 2, rx = W * 0.62, ry = H * 0.66; var s = new Shape();
    s.vertices = [[cx, cy - ry], [cx + rx, cy], [cx, cy + ry], [cx - rx, cy]];
    s.inTangents = [[-rx * k, 0], [0, -ry * k], [rx * k, 0], [0, ry * k]];
    s.outTangents = [[rx * k, 0], [0, ry * k], [-rx * k, 0], [0, -ry * k]]; s.closed = true;
    M().property("ADBE Mask Shape").setValue(s); M().inverted = true; M().property("ADBE Mask Feather").setValue([700, 700]);
  });
  OP(l).setValue(65); return l;
}
function FX(l) { return l.property("ADBE Effect Parade"); }
var GLOW_NAME = null;   // found once: Deep Glow 2's name on this machine
function glow(l) {   // Deep Glow 2, kept subtle; falls back to AE's Glow
  var names = GLOW_NAME ? [GLOW_NAME] : ["Deep Glow 2", "Deep Glow", "PEDG2", "PEDG"], i;
  for (i = 0; i < names.length; i++) {
    var ok = false; try { ok = FX(l).canAddProperty(names[i]); } catch (e0) { ok = false; }
    if (!ok) continue;
    var idx = 0; try { idx = FX(l).addProperty(names[i]).propertyIndex; } catch (err) { idx = 0; }
    if (idx) {
      GLOW_NAME = names[i];
      safe("deep glow exposure", function () { FX(l).property(idx).property("Exposure").setValue(0.3); });
      return true;
    }
  }
  return safe("glow fallback", function () {
    var gi = FX(l).addProperty("ADBE Glo2").propertyIndex;
    try { FX(l).property(gi).property("ADBE Glo2-0003").setValue(30); FX(l).property(gi).property("ADBE Glo2-0004").setValue(0.6); } catch (e2) {}
    if (!GLOW_NAME) { GLOW_NAME = "ADBE Glo2"; warn("Deep Glow 2 not found, used AE's own Glow instead (swap it for Deep Glow 2)"); }
    return true;
  });
}
function ramp(l, p0, c0, p1, c1) {
  return safe("ramp", function () {
    var e = FX(l).addProperty("ADBE Ramp");
    e.property("ADBE Ramp-0001").setValue(p0); e.property("ADBE Ramp-0002").setValue(c0);
    e.property("ADBE Ramp-0003").setValue(p1); e.property("ADBE Ramp-0004").setValue(c1); return true;
  });
}
function tint(l) { return safe("tint", function () { var e = FX(l).addProperty("ADBE Tint"); e.property("ADBE Tint-0003").setValue(100); return true; }); }

// ---------------------------------------------------------------- text helpers
var FONT_BAD = {};
function setFont(td, font) {
  try { td.font = font; } catch (e) { if (!FONT_BAD[font]) { FONT_BAD[font] = 1; warn("Font not found: " + font + " (install it from the fonts folder, then pick it in the Character panel)"); } }
}
// align: "c" centre, "l" left-middle, "r" right-middle, "tl" top-left, "bl" baseline-left (x,y = baseline)
function txt(comp, name, str, font, size, col, x, y, align, ls) {
  var l = comp.layers.addText(str); l.name = name;
  var sd = l.property("ADBE Text Properties").property("ADBE Text Document"), td = sd.value;
  td.resetCharStyle(); setFont(td, font); td.fontSize = size * S; td.applyFill = true; td.fillColor = col; td.applyStroke = false;
  td.tracking = Math.round((ls || 0) / size * 1000); td.justification = ParagraphJustification.LEFT_JUSTIFY; sd.setValue(td);
  if (align !== "bl") {
    var r = l.sourceRectAtTime(0, false);
    var ax = align === "c" ? r.left + r.width / 2 : (align === "r" ? r.left + r.width : r.left);
    var ay = align === "tl" ? r.top : r.top + r.height / 2;
    TG(l).property("ADBE Anchor Point").setValue([ax, ay]);
  }
  PO(l).setValue(P(x, y)); return l;
}
function boxTxt(comp, name, str, font, size, col, x, y, w, h, center, ls) {
  var l = comp.layers.addBoxText([w * S, h * S], str); l.name = name;
  var sd = l.property("ADBE Text Properties").property("ADBE Text Document"), td = sd.value;
  td.resetCharStyle(); setFont(td, font); td.fontSize = size * S; td.applyFill = true; td.fillColor = col; td.applyStroke = false;
  td.tracking = Math.round((ls || 0) / size * 1000);
  td.justification = center ? ParagraphJustification.CENTER_JUSTIFY : ParagraphJustification.LEFT_JUSTIFY; sd.setValue(td);
  var r = l.sourceRectAtTime(0, false);
  TG(l).property("ADBE Anchor Point").setValue([center ? r.left + r.width / 2 : r.left, r.top]);
  PO(l).setValue(P(center ? x + w / 2 : x, y)); return l;
}
function widthOf(l) { return l.sourceRectAtTime(0, false).width / S; }
function ANS(l) { return l.property("ADBE Text Properties").property("ADBE Text Animators"); }
function colorRange(l, from, to, col) {   // colour characters [from, to) with a text animator
  safe("colour range on " + l.name, function () {
    var ai = ANS(l).addProperty("ADBE Text Animator").propertyIndex;
    function AN() { return ANS(l).property(ai); }
    AN().name = "Colour";
    AN().property("ADBE Text Animator Properties").addProperty("ADBE Text Fill Color").setValue(col);
    var si = AN().property("ADBE Text Selectors").addProperty("ADBE Text Selector").propertyIndex;
    function SEL() { return AN().property("ADBE Text Selectors").property(si); }
    SEL().property("ADBE Text Range Advanced").property("ADBE Text Range Units").setValue(2);   // 2 = Index
    SEL().property("ADBE Text Index Start").setValue(from); SEL().property("ADBE Text Index End").setValue(to);
  });
}
function typeOn(l, g0, g1) {               // typewriter: Range Start 0 -> 100 (2 keyframes)
  return safe("type on " + l.name, function () {
    var ai = ANS(l).addProperty("ADBE Text Animator").propertyIndex;
    function AN() { return ANS(l).property(ai); }
    AN().name = "Type On";
    AN().property("ADBE Text Animator Properties").addProperty("ADBE Text Opacity").setValue(0);
    var si = AN().property("ADBE Text Selectors").addProperty("ADBE Text Selector").propertyIndex;
    function SEL() { return AN().property("ADBE Text Selectors").property(si); }
    safe("smoothness", function () { SEL().property("ADBE Text Range Advanced").property("ADBE Text Selector Smoothness").setValue(0); });
    K(SEL().property("ADBE Text Percent Start"), g0, 0, g1, 100);
  });
}
function wipeIn(l, g0, g1) {               // left-to-right reveal: Linear Wipe completion 100 -> 0
  return safe("wipe " + l.name, function () {
    var wi = FX(l).addProperty("ADBE Linear Wipe").propertyIndex;
    FX(l).property(wi).property("ADBE Linear Wipe-0002").setValue(270);
    K(FX(l).property(wi).property("ADBE Linear Wipe-0001"), g0, 100, g1, 0);
  });
}
function brackets(comp, name, x, y, w, h, col) {   // white corner brackets around a frame
  var s = 34, o = 14, l = shapeLayer(comp, name, x + w / 2, y + h / 2), g = grp(l, "corners");
  addPath(g, "M" + (x - o) + " " + (x - o + s - x + y) + " L" + (x - o) + " " + (y - o) + " L" + (x - o + s) + " " + (y - o));
  addPath(g, "M" + (x + w + o - s) + " " + (y - o) + " L" + (x + w + o) + " " + (y - o) + " L" + (x + w + o) + " " + (y - o + s));
  addPath(g, "M" + (x - o) + " " + (y + h + o - s) + " L" + (x - o) + " " + (y + h + o) + " L" + (x - o + s) + " " + (y + h + o));
  addPath(g, "M" + (x + w + o - s) + " " + (y + h + o) + " L" + (x + w + o) + " " + (y + h + o) + " L" + (x + w + o) + " " + (y + h + o - s));
  addStroke(g, col || [1, 1, 1], 3, null, null, 1); return l;
}

// ---------------------------------------------------------------- placeholders (precomps you replace)
// style "tag": neon dashed frame, neon tag top-left, description strip at the bottom (+ optional paper stand-in)
// style "striped": dark striped panel, centred label
function PH(name, w, h, title, desc, style, paper) {
  var c = mkComp("PH_" + name, w * S, h * S, TOTAL, F.ph);
  var b = solid(c, "STAND-IN (delete when your footage is in)", hex("1A1C22"), 0, 0, w, h);
  if (style === "striped") {
    var st = shapeLayer(c, "STAND-IN stripes", w / 2, h / 2), g = grp(st, "stripe");
    var L = (w + h) * 1.6; addRect(g, w / 2 - 8, h / 2 - L / 2, 16, L); addFill(g, hex("121418"));
    var rp = vecs(g).addProperty("ADBE Vector Filter - Repeater");
    rp.property("ADBE Vector Repeater Copies").setValue(Math.ceil((w + h) / 22) + 4);
    rp.property("ADBE Vector Repeater Offset").setValue(-Math.ceil((w + h) / 44) - 2);
    rp.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position").setValue([22.6 * S, 0]);
    RO(st).setValue(45); b.name = "STAND-IN bg";
    rectL(c, "FRAME (dashed)", 1, 1, w - 2, h - 2, { stroke: C.neon, sw: 2, so: 60, dash: [10, 8] });
    txt(c, "LABEL real footage", "\u25B6 REAL FOOTAGE", MONOB, 16, C.neon, w / 2, h / 2 - 44, "c", 3);
    txt(c, "TITLE", title.toUpperCase(), TIT, 26, [1, 1, 1], w / 2, h / 2 - 8, "c", 1);
    boxTxt(c, "DESCRIPTION", desc, MONO, 14, C.grey, w * 0.1, h / 2 + 18, w * 0.8, 60, true);
  } else {
    if (paper) {
      var pp = paper;  // [inset l, t, r, b]
      rectL(c, "STAND-IN paper", pp[0], pp[1], w - pp[0] - pp[2], h - pp[1] - pp[3], { fill: hex("DEDEDE") });
      var pw = w - pp[0] - pp[2];
      rectL(c, "STAND-IN headline 1", pp[0] + 30, pp[1] + 26, pw * 0.8 - 30, 26, { fill: hex("9A9A9A") });
      rectL(c, "STAND-IN headline 2", pp[0] + 30, pp[1] + 78, pw * 0.55 - 30, 26, { fill: hex("9A9A9A") });
      rectL(c, "STAND-IN photo", pp[0] + 30, pp[1] + 130, pw - 60, Math.min(150, h - pp[1] - pp[3] - 150), { fill: hex("B8B8B8") });
    }
    rectL(c, "FRAME (dashed)", 1.5, 1.5, w - 3, h - 3, { stroke: C.neon, sw: 3, dash: [9, 7] });
    var tg = txt(c, "TAG text", "\u25B6 REAL FOOTAGE \u00B7 " + title.toUpperCase(), MONOB, 18, C.black, 14, 20, "l", 1);
    var tw = widthOf(tg);
    var tb = rectL(c, "TAG bg", 0, 0, tw + 28, 40, { fill: C.neon }); tb.moveAfter(tg);
    var strip = rectL(c, "DESCRIPTION bg", 0, h - 56, w, 56, { fill: C.black, fo: 80 });
    var d = boxTxt(c, "DESCRIPTION", desc, MONO, 15, C.neon, 14, h - 48, w - 28, 44, false);
    strip.moveAfter(d);
  }
  return c;
}
function LOGO(name, w, h, label, size) {
  var c = mkComp("LOGO_" + name, w * S, h * S, TOTAL, F.ph);
  rectL(c, "BG", 0, 0, w, h, { fill: C.bg, fo: 87 });
  rectL(c, "FRAME (dashed)", 1.5, 1.5, w - 3, h - 3, { stroke: [1, 1, 1], sw: 2.5, so: 67, dash: [9, 7] });
  boxTxt(c, "LABEL (delete when your logo is in)", label, MONOB, size || 22, [1, 1, 1], 10, h / 2 - (size || 22) * 0.7, w - 20, (size || 22) * 3, true, 2);
  return c;
}
function place(comp, item, x, y, w, h, name) {   // put a precomp/footage at design rect
  var l = comp.layers.add(item); if (name) l.name = name; PO(l).setValue(P(x + w / 2, y + h / 2)); return l;
}

// ---------------------------------------------------------------- import
var A = {};
A.lights = imp("assets/footage/CLIP_start_lights.mp4", F.foot);
A.smoke = imp("assets/footage/CLIP_smoke_launch.mp4", F.foot);
A.game = imp("assets/footage/CLIP_game_onboard.mp4", F.foot);
A.world = imp("assets/images/MAP_world_dots.png", F.img);
A.us = imp("assets/images/MAP_us_dots.png", F.img);
A.vo = imp("assets/audio/VO_f1_audio.mp3", F.audio);
var MUSIC = ["MUSIC_drums", "MUSIC_bass", "MUSIC_synths"];
var SFX = ["SFX_01_start_beeps", "SFX_02_lights_out_thump", "SFX_03_engine", "SFX_04_counter_ticks", "SFX_05_scan_blips", "SFX_06_heartbeat",
  "SFX_07_typewriter", "SFX_08_paper_stamps", "SFX_09_ecg", "SFX_10_clock_ticks", "SFX_11_impact", "SFX_12_map_pings", "SFX_13_camera_shutter",
  "SFX_14_tower_clicks", "SFX_15_cash_ching", "SFX_16_soft_hits", "SFX_17_pen_scratch", "SFX_18_marker_tick", "SFX_19_radio_beep"];
A.music = []; A.sfx = [];
for (var mi = 0; mi < MUSIC.length; mi++) A.music.push(imp("assets/audio/" + MUSIC[mi] + ".wav", F.mus));
for (var si = 0; si < SFX.length; si++) A.sfx.push(imp("assets/audio/" + SFX[si] + ".wav", F.sfx));

// shot table (frames): start, end
var SH = [[0, 45], [45, 123], [123, 219], [219, 294], [294, 345], [345, 370], [370, 402], [402, 489], [489, 567], [567, 618], [618, 702], [702, 795]];
var SHOTS = [];
function shotComp(i, title) { OFF = SH[i][0] / FPS; var c = mkComp("SH" + (i < 9 ? "0" : "") + (i + 1) + "_" + title, W, H, SH[i][1] - SH[i][0], F.shots); SHOTS[i] = c; return c; }
// each block is built on its own: if something fails inside one, the rest still builds and the problem is listed at the end
function build(label, fn) {
  try { fn(); } catch (e) { warn("PROBLEM in " + label + " (line " + (e.line || "?") + "): " + e.toString()); }
}

// ================================================================= SH01 cold open (0.00 - 1.50)
build("SH01 cold open (0.00 - 1.50)", function () {
  var c = shotComp(0, "cold_open");
  bg(c);
  if (A.lights) {
    var cl = c.layers.add(A.lights); cl.name = "YOUR CLIP start lights"; SC(cl).setValue([200, 200]); PO(cl).setValue([W / 2, H / 2]);
    REMAP(cl, 0, 0, 1.35, 1.04);   // lights go out at 1.35 s (source frame 26)
    cl.outPoint = SH[0][1] / FPS;
  }
  rectL(c, "BOARD cover (hides burned-in text)", 142, 115, 1663, 415, { fill: hex("0B0B1A") });
  var t = txt(c, "TITLE  THE F1 BOOM", "THE F1 BOOM", EXO, 120, [1, 1, 1], 960, 322, "c", -1);
  colorRange(t, 7, 11, C.red);
  K(OP(t), 0.2, 0, 0.5, 100); K(SC(t), 0, [100, 100], 1.5, [104, 104]);
  vignette(c);
});

// ================================================================= SH02 halo POV (1.50 - 4.10)
build("SH02 halo POV (1.50 - 4.10)", function () {
  var c = shotComp(1, "halo_POV");
  var scene = c.layers.addNull(); scene.name = "NULL scene push (sky, sun, road, rays, kerbs)"; PO(scene).setValue(P(960, 610));
  var sky = solid(c, "SKY", C.black, 0, 0, 1920, 1080);
  ramp(sky, [W / 2, 0], hex("050507"), [W / 2, 610 * S], hex("4F0604"));
  var sun = ellL(c, "SUN", 960, 610, 150, { fill: C.red, fo: 55 });
  var road = solid(c, "ROAD", hex("15161A"), -100, 610, 2120, 470);
  ramp(road, [road.width / 2, 0], hex("1B1C21"), [road.width / 2, road.height], hex("0C0C0F"));
  var rays = shapeLayer(c, "SPEED RAYS", 960, 610), gw = grp(rays, "white rays"), gn = grp(rays, "neon rays");
  for (var i = 0; i < 26; i++) {
    var a = -Math.PI + i * Math.PI / 25, d = "M" + (960 + Math.cos(a) * 170) + " " + (610 + Math.sin(a) * 170) + " L" + (960 + Math.cos(a) * 1500) + " " + (610 + Math.sin(a) * 1500);
    addPath(i % 3 ? gw : gn, d);
  }
  addStroke(gw, [1, 1, 1], 2, 10); addStroke(gn, C.neon, 4, 35);
  // kerbs: flat red/white stripes that scroll (2 keyframes), bent into perspective with Corner Pin
  function kerb(name, ul, ur, ll, lr) {
    var k = shapeLayer(c, name, 960, 540), g = grp(k, "stripes");
    addRect(g, 0, -1560, 1920, 120); addFill(g, C.red);
    var g2 = grp(k, "stripes white"); addRect(g2, 0, -1440, 1920, 120); addFill(g2, [1, 1, 1]);
    var gs = [g, g2];
    for (var j = 0; j < 2; j++) {
      var rp = vecs(gs[j]).addProperty("ADBE Vector Filter - Repeater");
      rp.property("ADBE Vector Repeater Copies").setValue(12);
      rp.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position").setValue([0, 240 * S]);
      K(GT(gs[j]).property("ADBE Vector Position"), 1.5, [0, 0], 4.1, [0, 1560 * S]);
    }
    safe("corner pin", function () {
      var cp = FX(k).addProperty("ADBE Corner Pin");
      cp.property("ADBE Corner Pin-0001").setValue(P(ul[0], ul[1])); cp.property("ADBE Corner Pin-0002").setValue(P(ur[0], ur[1]));
      cp.property("ADBE Corner Pin-0003").setValue(P(ll[0], ll[1])); cp.property("ADBE Corner Pin-0004").setValue(P(lr[0], lr[1]));
    });
    return k;
  }
  var kl = kerb("KERB left", [938, 610], [960, 610], [-173, 1080], [-27, 1080]);
  var kr = kerb("KERB right", [960, 610], [982, 610], [1947, 1080], [2093, 1080]);
  var kids = [sky, sun, road, rays, kl, kr];
  for (var q = 0; q < kids.length; q++) kids[q].parent = scene;
  scene.moveToBeginning();
  K(SC(scene), 1.5, [100, 100], 4.1, [106, 106]);
  K(SC(sun), 1.5, [100, 100], 4.1, [108, 108]);
  K(SC(rays), 1.5, [100, 100], 4.1, [135, 135]);
  // cockpit (foreground, static)
  pathL(c, "COCKPIT body", "M-40 1080 L-40 760 C60 700 300 690 520 720 L760 760 L1160 760 L1400 720 C1620 690 1860 700 1960 760 L1960 1080 Z", { fill: hex("101114") }, 960, 900);
  var HALO = "M120 1080 C140 600 420 260 960 250 C1500 260 1780 600 1800 1080";
  pathL(c, "HALO", HALO, { stroke: hex("17181C"), sw: 120 }, 960, 600);
  pathL(c, "HALO rim top", HALO, { stroke: hex("4A4D57"), sw: 5 }, 960, 600, 0, -58);
  pathL(c, "HALO rim bottom", HALO, { stroke: hex("2E3038"), sw: 4 }, 960, 600, 0, 58);
  rectL(c, "HALO pillar", 922, 250, 76, 560, { fill: hex("17181C") });
  rectL(c, "HALO pillar highlight", 935, 250, 8, 560, { fill: hex("4A4D57") });
  rectL(c, "WHEEL grip left", 580, 840, 90, 220, { fill: hex("1B1C21"), r: 40 });
  rectL(c, "WHEEL grip right", 1250, 840, 90, 220, { fill: hex("1B1C21"), r: 40 });
  rectL(c, "WHEEL body", 630, 820, 660, 230, { fill: hex("0B0B0D"), stroke: C.line, sw: 4, r: 60 });
  rectL(c, "WHEEL display", 840, 850, 240, 110, { fill: hex("050506"), stroke: C.neon, sw: 2, r: 10 });
  txt(c, "WHEEL label GEAR", "GEAR", MONO, 16, C.grey, 960, 944, "c", 3);
  var gears = [["6", 1.5, 2.2], ["7", 2.2, 3.0], ["8", 3.0, 4.1]];
  for (var gi = 0; gi < 3; gi++) { var gt = txt(c, "GEAR " + gears[gi][0], gears[gi][0], MONOB, 52, C.neon, 960, 902, "c"); trimLayer(gt, gears[gi][1], gears[gi][2]); }
  var ledOff = shapeLayer(c, "SHIFT LIGHTS off", 960, 834), go = grp(ledOff, "off");
  for (var li = 0; li < 10; li++) addEll(go, 852 + li * 24, 834, 7);
  addFill(go, hex("222222"));
  var LEDC = function (i) { return i < 4 ? C.neon : (i < 8 ? C.red : hex("3A7BFF")); };
  for (li = 0; li < 10; li++) {
    var led = ellL(c, "SHIFT LIGHT " + (li + 1), 852 + li * 24, 834, 7, { fill: LEDC(li) });
    OP(led).expression = "// revs climb, gear shifts at 0.7 / 1.5 / 2.12 s (shot time)\n" +
      "var sh=[0,0.7,1.5,2.12,2.6], i=" + li + ", s=0;\nfor (var k=0;k<4;k++) if (time>=sh[k]) s=k;\n" +
      "var f=(time-sh[s])/(sh[s+1]-sh[s]);\nvar lit=(s==3)?10:Math.floor(f*11);\ni<lit?100:0";
  }
  var ta = txt(c, "TITLE  TO THE", "TO THE", EXO, 170, [1, 1, 1], 0, 0, "l", -1);
  var tb = txt(c, "TITLE  LIMIT", "LIMIT", EXO, 170, C.neon, 0, 0, "c", -1);
  var wa = widthOf(ta), wb = widthOf(tb), gap = 40, x0 = 960 - (wa + gap + wb) / 2;
  PO(ta).setValue(P(x0, 197)); PO(tb).setValue(P(x0 + wa + gap + wb / 2, 197));
  K(OP(ta), 3.34, 0, 3.5, 100); K(PO(ta), 3.34, P(x0, 157), 3.6, P(x0, 197));
  K(OP(tb), 3.62, 0, 3.72, 100); K(SC(tb), 3.62, [130, 130], 3.9, [100, 100]); glow(tb);
  vignette(c);
});

// ================================================================= SH03 body scan (4.10 - 7.30)
build("SH03 body scan (4.10 - 7.30)", function () {
  var c = shotComp(2, "body_scan");
  bg(c); grid(c);
  // driver line-art precomp (heat gradient matted to the silhouette)
  var dc = mkComp("PART_driver_lineart", W, H, SH[2][1] - SH[2][0], F.parts);
  var SIL = ["M60 760 L70 560 C80 470 150 420 230 405 L370 405 C450 420 520 470 530 560 L540 760 Z",
             "M190 400 C190 360 220 345 300 345 C380 345 410 360 410 400 L395 430 L205 430 Z",
             "M170 210 C170 110 230 60 300 60 C370 60 430 110 430 210 C430 300 400 360 300 362 C200 360 170 300 170 210 Z"];
  var heat = solid(dc, "HEAT gradient", C.red, 0, 0, 1920, 1080);
  ramp(heat, P(0, 150), hex("B30500"), P(0, 910), hex("26280A"));
  var matte = shapeLayer(dc, "HEAT matte (silhouette)", 470, 530), gm = grp(matte, "silhouette");
  for (var i = 0; i < 3; i++) addPath(gm, SIL[i], 170, 150);
  addFill(gm, [1, 1, 1]);
  safe("track matte", function () { heat.setTrackMatte(matte, TrackMatteType.ALPHA); matte.enabled = false; });
  K(OP(heat), 4.3, 10, 6.8, 100);
  var out = shapeLayer(dc, "OUTLINE", 470, 530), go = grp(out, "outline");
  for (i = 0; i < 3; i++) addPath(go, SIL[i], 170, 150);
  addStroke(go, C.neon, 3);
  pathL(dc, "VISOR", "M190 190 C220 160 380 160 410 190 L405 235 C370 222 230 222 195 235 Z", { fill: C.bg, stroke: C.neon, sw: 3 }, 470, 530, 170, 150);
  var det = shapeLayer(dc, "SUIT details", 470, 530), gd = grp(det, "details");
  var DL = ["M300 430 L300 760", "M180 470 C220 520 230 600 225 760", "M420 470 C380 520 370 600 375 760", "M175 140 C240 110 360 110 425 140", "M245 300 L355 300"];
  for (i = 0; i < DL.length; i++) addPath(gd, DL[i], 170, 150);
  addStroke(gd, C.neon, 2, 80);
  var drv = place(c, dc, 0, 0, 1920, 1080, "DRIVER line-art (precomp)");
  K(OP(drv), 4.1, 0, 4.4, 100); K(PO(drv), 4.1, P(960, 570), 4.45, P(960, 540));
  // scan line + glow band
  var scan = rectL(c, "SCAN line", 120, 150, 700, 3, { fill: C.neon }, 470, 150);
  glow(scan);
  var bands = [[3, 40], [6, 40], [9, 40], [13, 40]];
  for (i = 0; i < 4; i++) { var bd = rectL(c, "SCAN glow band " + (i + 1), 120, 150 - 160 + i * 40, 700, 40, { fill: C.neon, fo: bands[i][0] }, 470, 150); bd.parent = scan; }
  K(PO(scan), 4.2, P(470, 150), 5.4, P(470, 900));
  K(OP(scan), 4.2, 0, 4.3, 100); K(OP(scan), 5.4, 100, 5.6, 0);
  // callouts
  var CALL = [[470, 260, 860, 250, "COCKPIT", "50\u00B0C+", 4.45], [540, 470, 860, 420, "HEART RATE", "~170 BPM", 4.7], [590, 640, 860, 590, "SWEAT", "LOSING\u2026", 5.68]];
  for (i = 0; i < 3; i++) {
    var cc = CALL[i], t0 = cc[6];
    var ln = shapeLayer(c, "CALLOUT " + (i + 1) + " line", cc[0], cc[1]), gl = grp(ln, "line");
    addPath(gl, "M" + cc[0] + " " + cc[1] + " L" + (cc[2] - 60) + " " + cc[3] + " L" + cc[2] + " " + cc[3]);
    addStroke(gl, [1, 1, 1], 2, 53); var gdot = grp(ln, "dot"); addEll(gdot, cc[0], cc[1], 7); addFill(gdot, C.neon);
    K(OP(ln), t0, 0, t0 + 0.08, 100);
    var lab = txt(c, "CALLOUT " + (i + 1) + " label", cc[4], MONO, 14, C.grey, cc[2] + 23, cc[3] - 2, "l", 2);
    var val = txt(c, "CALLOUT " + (i + 1) + " value", cc[5], MONOB, 20, [1, 1, 1], cc[2] + 23 + widthOf(lab) + 14, cc[3] - 2, "l");
    var bw = widthOf(lab) + widthOf(val) + 14 + 30;
    var box = rectL(c, "CALLOUT " + (i + 1) + " box", cc[2] + 8, cc[3] - 22, bw, 40, { fill: C.bg, fo: 80, stroke: [1, 1, 1], sw: 1, so: 27 });
    box.moveAfter(lab);
    wipeIn(box, t0 + 0.1, t0 + 0.35); wipeIn(lab, t0 + 0.1, t0 + 0.35); wipeIn(val, t0 + 0.1, t0 + 0.35);
  }
  // counter column
  var lb = txt(c, "LABEL sweat lost", "SWEAT LOST \u00B7 ONE RACE", MONO, 16, C.grey, 1150, 200, "tl", 3);
  K(OP(lb), 4.3, 0, 4.6, 100);
  var num = txt(c, "COUNTER  -3.0 (Slider 'Count')", "\u22123.0", EXO, 250, C.neon, 1150, 423, "bl", -1);
  var nw = widthOf(num);
  var sli = FX(num).addProperty("ADBE Slider Control").propertyIndex; FX(num).property(sli).name = "Count";
  K(FX(num).property(sli).property("ADBE Slider Control-0001"), 4.64, 0, 5.35, 3);
  num.property("ADBE Text Properties").property("ADBE Text Document").expression = "\"\\u2212\" + effect(\"Count\")(\"Slider\").value.toFixed(1)";
  var kg = txt(c, "COUNTER  KG", "KG", EXO, 110, C.neon, 1150 + nw + 30, 423, "bl", -1);
  K(OP(num), 4.5, 0, 4.64, 100); K(OP(kg), 4.5, 0, 4.64, 100); glow(num); glow(kg);
  rectL(c, "BAR track", 1150, 476, 600, 12, { fill: hex("22242A") });
  var bar = solid(c, "BAR fill (neon to red)", C.neon, 1150, 476, 600, 12);
  ramp(bar, [0, 12], C.neon, [1200, 12], C.red);
  TG(bar).property("ADBE Anchor Point").setValue([0, 12]); PO(bar).setValue(P(1150, 482));
  K(SC(bar), 4.64, [0, 100], 5.35, [100, 100]);
  var TK = [["0", 1150, "l"], ["1", 1350, "c"], ["2", 1550, "c"], ["3 KG", 1750, "r"]];
  for (i = 0; i < 4; i++) txt(c, "BAR tick " + TK[i][0], TK[i][0], MONO, 16, C.grey, TK[i][1], 508, TK[i][2]);
  // footage box
  var ph = PH("Qatar2023_postrace", 620, 300, "Qatar GP 2023 \u2014 post-race", "Drivers exhausted by the heat (Ocon, Sargeant, Albon) \u00B7 F1 / Sky Sports F1 YouTube", "striped");
  var pl = place(c, ph, 1180, 640, 620, 300, "PH Qatar GP 2023 (replace)");
  var br = brackets(c, "PH brackets", 1180, 640, 620, 300);
  K(OP(pl), 6.1, 0, 6.25, 100); K(SC(pl), 6.1, [90, 90], 6.4, [100, 100]);
  K(OP(br), 6.1, 0, 6.25, 100); K(SC(br), 6.1, [90, 90], 6.4, [100, 100]);
  vignette(c);
});

// ================================================================= SH04 articles (7.30 - 9.80)
build("SH04 articles (7.30 - 9.80)", function () {
  var c = shotComp(3, "articles_2016");
  bg(c, hex("0F0F11")); grid(c, 50);
  var drift = c.layers.addNull(); drift.name = "NULL drift"; PO(drift).setValue(P(960, 540));
  K(PO(drift), 7.3, P(960, 540), 9.8, P(930, 540));
  var tag = txt(c, "TAG a few years ago", "\"A FEW YEARS AGO\u2026\" \u00B7 2016", MONO, 24, hex("9A9DA5"), 180, 122, "tl", 4);
  typeOn(tag, 7.56, 7.9); tag.parent = drift;
  var p1 = PH("Article_ESPN_2016_Ecclestone", 760, 470, "Article screenshot", "ESPN, Feb 2016: \"F1 'worse than it has ever been' \u2013 Bernie Ecclestone\" \u00B7 espn.co.uk \u00B7 desaturate", "tag", [40, 60, 40, 80]);
  var a1 = place(c, p1, 180, 180, 760, 470, "PH article 1 ESPN 2016 (replace)"); a1.parent = drift;
  K(OP(a1), 7.94, 0, 8.0, 100); K(SC(a1), 7.94, [120, 120], 8.14, [100, 100]); K(RO(a1), 7.94, 0, 8.14, -4);
  var p2 = PH("Article_Autosport_payTV", 740, 450, "Article screenshot", "Autosport: \"F1's pay TV drive can only shrink its audience\" \u00B7 desaturate", "tag", [40, 60, 40, 80]);
  var a2 = place(c, p2, 1000, 320, 740, 450, "PH article 2 Autosport (replace)"); a2.parent = drift;
  K(OP(a2), 8.88, 0, 8.94, 100); K(SC(a2), 8.88, [120, 120], 9.08, [100, 100]); K(RO(a2), 8.88, 0, 9.08, 3);
  var bw = c.layers.addSolid(C.black, "ADJ black & white (desaturates your articles)", W, H, 1); bw.adjustmentLayer = true; tint(bw);
});

// ================================================================= SH05 dying sport (9.80 - 11.50)
build("SH05 dying sport (9.80 - 11.50)", function () {
  var c = shotComp(4, "dying_sport");
  bg(c);
  if (A.game) {
    var g = c.layers.add(A.game); g.name = "YOUR CLIP game  TERMINAL DAMAGE"; g.startTime = -68.637; g.inPoint = 0; g.outPoint = (SH[4][1] - SH[4][0]) / FPS;
    PO(g).setValue([W / 2, H / 2]); K(SC(g), 9.8, [300, 300], 11.5, [318, 318]); tint(g);
  }
  var dk = solid(c, "DARKEN", C.black, 0, 0, 1920, 1080); OP(dk).setValue(58);
  var ecg = pathL(c, "ECG line", "M0 150 L380 150 L420 150 L450 40 L490 260 L520 150 L700 150 L730 90 L760 210 L790 150 L1920 150", { stroke: C.red, sw: 6 }, 960, 270, 0, 120);
  K(trim(ecg), 9.8, 0, 10.6, 100); glow(ecg);
  var k = txt(c, "KEYWORD  DYING SPORT", "DYING SPORT", EXO, 200, C.red, 960, 740, "c", -1);
  K(OP(k), 10.3, 0, 10.45, 100); K(SC(k), 10.3, [110, 110], 10.6, [100, 100]); glow(k);
  vignette(c);
});

// ================================================================= SH06 fast forward (11.50 - 12.33)
build("SH06 fast forward (11.50 - 12.33)", function () {
  var c = shotComp(5, "fast_forward");
  bg(c); grid(c);
  var tl = c.layers.addNull(); tl.name = "NULL timeline slide"; PO(tl).setValue(P(960, 150));
  var line = shapeLayer(c, "TIMELINE line + dots", 960, 150), gl = grp(line, "line"), d = "";
  var Y = [2017, 2018, 2019, 2020, 2021, 2022, 2023], i;
  for (i = 0; i < 7; i++) d += (i ? " L" : "M") + (140 + i * 280) + " " + (i % 2 ? 200 : 170);
  addPath(gl, d); addStroke(gl, [1, 1, 1], 2, 33);
  var gdots = grp(line, "dots"); for (i = 0; i < 6; i++) addEll(gdots, 140 + i * 280, i % 2 ? 200 : 170, 6); addFill(gdots, [1, 1, 1]);
  var g23 = grp(line, "2023 dot"); addEll(g23, 140 + 6 * 280, 170, 14); addFill(g23, C.neon);
  line.parent = tl;
  for (i = 0; i < 7; i++) { var yt = txt(c, "YEAR " + Y[i], String(Y[i]), MONO, 30, i == 6 ? C.neon : hex("777777"), 100 + i * 280, (i % 2 ? 230 : 110) + 4, "tl"); yt.parent = tl; }
  K(PO(tl), 11.5, P(1860, 150), 12.2, P(960, 150));
  ellL(c, "RING track", 960, 580, 270, { stroke: C.line, sw: 6 });
  var ring = ellL(c, "RING progress", 960, 580, 270, { stroke: C.neon, sw: 6 });
  K(trim(ring), 11.55, 0, 12.25, 100); glow(ring);
  var k = txt(c, "KEYWORD  FAST FORWARD", "FAST FORWARD", EXO, 120, [1, 1, 1], 960, 524, "c", -1);
  K(OP(k), 11.55, 0, 11.75, 100); K(SC(k), 11.55, [115, 115], 11.85, [100, 100]);
});

// ================================================================= SH07 2023 drop (12.33 - 13.40)
build("SH07 2023 drop (12.33 - 13.40)", function () {
  var c = shotComp(6, "2023_drop");
  bg(c);
  if (A.smoke) {
    var s = c.layers.add(A.smoke); s.name = "YOUR CLIP top-down launch"; SC(s).setValue([290, 290]); PO(s).setValue([W / 2, H / 2]);
    REMAP(s, 12.333, 0, 13.4, 1.0344);   // stops before the clip's end card
    s.outPoint = (SH[6][1] - SH[6][0]) / FPS;
  }
  var dk = solid(c, "DARKEN", C.black, 0, 0, 1920, 1080); OP(dk).setValue(45);
  var k = txt(c, "KEYWORD  2023", "2023", EXO, 480, C.neon, 960, 466, "c", -1);
  K(SC(k), 12.333, [130, 130], 12.55, [100, 100]); glow(k);
  var fl = solid(c, "FLASH", C.neon, 0, 0, 1920, 1080); K(OP(fl), 12.333, 55, 12.47, 0);
  vignette(c);
});

// ================================================================= SH08 global phenomenon (13.40 - 16.30)
build("SH08 global phenomenon (13.40 - 16.30)", function () {
  var c = shotComp(7, "global_map");
  bg(c);
  var push = c.layers.addNull(); push.name = "NULL map push"; PO(push).setValue(P(576, 432));
  var map = null;
  if (A.world) { map = c.layers.add(A.world); map.name = "MAP world dots"; PO(map).setValue([W / 2, H / 2]); K(OP(map), 13.4, 0, 13.7, 33); map.parent = push; }
  var PIN = [["MIAMI", -80.2, 25.8, 18, 22], ["LAS VEGAS", -115.2, 36.1, -150, -14], ["AUSTIN", -97.7, 30.3, 24, -2], ["SILVERSTONE", -1, 52.1, 24, -8],
             ["MONZA", 9.3, 45.6, 24, 14], ["SUZUKA", 136.5, 34.8, 28, 6], ["MELBOURNE", 145, -37.8, 28, 6], ["SINGAPORE", 103.9, 1.3, 28, 6], ["S\u00C3O PAULO", -46.7, -23.7, 28, 6]];
  for (var i = 0; i < PIN.length; i++) {
    var p = PIN[i], x = 60 + (p[1] + 170) / 360 * 1080, y = 110 + (78 - p[2]) / 134 * 520, t0 = 13.55 + i * 0.12;
    var pl = shapeLayer(c, "PING " + p[0], x, y);
    var gr = grp(pl, "ring"); addEll(gr, 0, 0, 20); addStroke(gr, C.neon, 3);
    GT(gr).property("ADBE Vector Position").setValue(P(x, y));
    var gd = grp(pl, "dot"); addEll(gd, x, y, 7); addFill(gd, C.neon);
    K(GT(gr).property("ADBE Vector Scale"), t0, [0, 0], t0 + 0.3, [100, 100]);
    K(OP(pl), t0, 0, t0 + 0.08, 100); pl.parent = push;
    var lt = txt(c, "PING label " + p[0], p[0], MONO, 17, [1, 1, 1], x + p[3], y + p[4], "bl", 2);
    K(OP(lt), t0, 0, t0 + 0.08, 100); lt.parent = push;
  }
  K(SC(push), 13.4, [100, 100], 16.3, [105, 105]);
  var F2 = [["DriveToSurvive_S5_trailer", "Drive to Survive", "Netflix \"Formula 1: Drive to Survive\" Season 5 official trailer (2023) \u00B7 Netflix YouTube", 150, 14.33],
            ["LasVegasGP_2023", "Las Vegas GP 2023", "Opening ceremony / packed grandstands, Nov 2023 \u00B7 F1 official YouTube", 510, 15.0]];
  for (i = 0; i < 2; i++) {
    var ph = PH(F2[i][0], 560, 320, F2[i][1], F2[i][2], "tag");
    var l = place(c, ph, 1180, F2[i][3], 560, 320, "PH " + F2[i][1] + " (replace)");
    var b = brackets(c, "PH brackets " + F2[i][1], 1180, F2[i][3], 560, 320); var t = F2[i][4];
    K(OP(l), t, 0, t + 0.12, 100); K(SC(l), t, [90, 90], t + 0.3, [100, 100]);
    K(OP(b), t, 0, t + 0.12, 100); K(SC(b), t, [90, 90], t + 0.3, [100, 100]);
  }
  var k1 = txt(c, "KEYWORD  GLOBAL", "GLOBAL", EXO, 120, [1, 1, 1], 130, 744, "l", -1);
  K(OP(k1), 14.96, 0, 15.15, 100); K(PO(k1), 14.96, P(70, 744), 15.25, P(130, 744)); glow(k1);
  var k2 = txt(c, "KEYWORD  PHENOMENON", "PHENOMENON", EXO, 120, C.neon, 130, 852, "l", -1);
  K(OP(k2), 15.32, 0, 15.5, 100); K(PO(k2), 15.32, P(70, 852), 15.6, P(130, 852)); glow(k2);
});

// ================================================================= SH09 broadcasters / cash in (16.30 - 18.90)
build("SH09 broadcasters  cash in (16.30 - 18.90)", function () {
  var c = shotComp(8, "cash_in");
  var dur = SH[8][1] - SH[8][0];
  bg(c); grid(c);
  // TV screen precomp with your game clip as the "live feed"
  var tv = mkComp("PART_TV_screen", 1040 * S, 600 * S, dur, F.parts);
  if (A.game) { var gc = tv.layers.add(A.game); gc.name = "YOUR CLIP game onboard (TV feed)"; gc.startTime = -20; gc.inPoint = 0; gc.outPoint = dur / FPS;
    PO(gc).setValue([1040, 600]); SC(gc).setValue([167, 167]); }
  rectL(tv, "TV bezel", 5, 5, 1030, 590, { stroke: hex("23252C"), sw: 10, r: 18 });
  var lv = txt(tv, "LIVE text", "\u25CF LIVE", MONOB, 20, [1, 1, 1], 34, 40, "l");
  var lvb = rectL(tv, "LIVE bg", 20, 20, widthOf(lv) + 28, 40, { fill: C.red }); lvb.moveAfter(lv);
  OP(lv).expression = OP(lvb).expression = "// blink\nMath.floor(time*2.5)%2 ? 100 : 25";
  var tvl = place(c, tv, 760, 150, 1040, 600, "TV screen (precomp)"); tvl.threeDLayer = true;
  K(OP(tvl), 16.45, 0, 16.6, 100); K(TG(tvl).property("ADBE Rotate Y"), 16.45, -35, 16.85, -8);
  // header
  var hd = rectL(c, "TOWER header", 110, 150, 560, 52, { fill: C.red }, 110, 176);
  var ht = txt(c, "TOWER header text", "TV RIGHTS \u00B7 LIVE ORDER", MONOB, 22, [1, 1, 1], 130, 176, "l", 3); ht.parent = hd;
  K(SC(hd), 16.32, [0, 100], 16.55, [100, 100]);
  // rows (each a precomp: bar, number, logo box, change indicator)
  var RC = [C.neon, C.red, [1, 1, 1], C.grey, hex("555555")];
  var NUMS = [[["1", 16.3, 17.67], ["2", 17.67, 18.9]], [["2", 16.3, 17.67], ["1", 17.67, 18.9]], [["3", 16.3, 18.9]], [["4", 16.3, 17.9], ["5", 17.9, 18.9]], [["5", 16.3, 17.9], ["4", 17.9, 18.9]]];
  var UP = [null, 17.6, null, null, 17.85];
  var rows = [];
  for (var i = 0; i < 5; i++) {
    var rc = mkComp("PART_tower_row_" + (i + 1), 560 * S, 96 * S, dur, F.parts);
    rectL(rc, "ROW bg", 0, 0, 560, 96, { fill: i % 2 ? hex("15161B") : hex("1B1C22") });
    rectL(rc, "ROW team colour bar", 0, 0, 6, 96, { fill: RC[i] });
    for (var n = 0; n < NUMS[i].length; n++) { var nt = txt(rc, "POSITION " + NUMS[i][n][0], NUMS[i][n][0], MONOB, 30, [1, 1, 1], 51, 48, "c"); trimLayer(nt, NUMS[i][n][1], NUMS[i][n][2]); }
    var lg = LOGO("Broadcaster_" + (i + 1), 300, 62, "PUT BROADCASTER LOGO", 16);
    place(rc, lg, 96, 17, 300, 62, "LOGO broadcaster " + (i + 1) + " (replace)");
    var dash = txt(rc, "CHANGE  -", "\u2014", MONO, 20, hex("777777"), 414, 48, "l");
    if (UP[i]) { trimLayer(dash, 16.3, UP[i]); var up = txt(rc, "CHANGE  up 1", "\u25B2 +1", MONO, 20, C.neon, 414, 48, "l"); trimLayer(up, UP[i], 18.9); }
    var rl = place(c, rc, 110, 206 + i * 96, 560, 96, "ROW " + (i + 1) + " (precomp)");
    PO(rl).dimensionsSeparated = true;
    var t0 = 16.4 + i * 0.06;
    K(TG(rl).property("ADBE Position_0"), t0, (390 - 620) * S, t0 + 0.3, 390 * S); K(OP(rl), t0, 0, t0 + 0.1, 100);
    var y0 = 254 + i * 96;
    if (i === 0) K(TG(rl).property("ADBE Position_1"), 17.52, y0 * S, 17.82, (y0 + 96) * S);
    if (i === 1) K(TG(rl).property("ADBE Position_1"), 17.52, y0 * S, 17.82, (y0 - 96) * S);
    if (i === 3) K(TG(rl).property("ADBE Position_1"), 17.75, y0 * S, 18.05, (y0 + 96) * S);
    if (i === 4) K(TG(rl).property("ADBE Position_1"), 17.75, y0 * S, 18.05, (y0 - 96) * S);
    rows.push(rl);
  }
  rows[1].moveToBeginning(); rows[4].moveToBeginning();
  // CASH IN card
  var ct = txt(c, "KEYWORD  CASH IN $", "CASH IN $", EXO, 120, C.black, 1220, 754, "l", -1);
  var cw = widthOf(ct) + 80, ch = 128, sk = ch * Math.tan(12 * Math.PI / 180) / 2;
  var card = pathL(c, "CASH card (neon, slanted)", "M" + (1180 + sk) + " 690 L" + (1180 + cw + sk) + " 690 L" + (1180 + cw - sk) + " " + (690 + ch) + " L" + (1180 - sk) + " " + (690 + ch) + " Z", { fill: C.neon }, 1180, 754);
  card.moveAfter(ct); ct.parent = card;
  K(SC(card), 18.04, [0, 100], 18.24, [100, 100]);
});

// ================================================================= SH10 ESPN x F1 (18.90 - 20.60)
build("SH10 ESPN x F1 (18.90 - 20.60)", function () {
  var c = shotComp(9, "espn_x_f1");
  bg(c);
  if (A.us) { var m = c.layers.add(A.us); m.name = "MAP US dots"; PO(m).setValue([W / 2, H / 2]); K(OP(m), 18.9, 0, 19.2, 13); }
  var t = txt(c, "TITLE  ESPN x F1", "ESPN \u00D7 F1", EXO, 90, [1, 1, 1], 960, 210, "c", -1); colorRange(t, 5, 9, C.neon);
  K(OP(t), 18.96, 0, 19.15, 100); K(PO(t), 18.96, P(960, 180), 19.25, P(960, 210));
  var l1 = place(c, LOGO("ESPN", 380, 220, "PUT ESPN LOGO"), 480, 330, 380, 220, "LOGO ESPN (replace)");
  K(OP(l1), 18.96, 0, 19.1, 100); K(PO(l1), 18.96, P(370, 440), 19.3, P(670, 440));
  var l2 = place(c, LOGO("F1", 380, 220, "PUT F1 LOGO"), 1040, 330, 380, 220, "LOGO F1 (replace)");
  K(OP(l2), 18.96, 0, 19.1, 100); K(PO(l2), 18.96, P(1530, 440), 19.3, P(1230, 440));
  var x = txt(c, "X", "\u00D7", MONO, 100, C.grey, 955, 440, "c"); K(OP(x), 19.2, 0, 19.4, 100);
  var ln = pathL(c, "CONTRACT line", "M480 630 L1420 630", { stroke: C.neon, sw: 4 }, 950, 630);
  K(trim(ln), 19.4, 0, 20.0, 100); glow(ln);
  ellL(c, "CONTRACT dot start", 480, 630, 9, { fill: C.neon });
  var de = ellL(c, "CONTRACT dot end", 480, 630, 9, { fill: C.neon });
  K(PO(de), 19.4, P(480, 630), 20.0, P(1420, 630));
  var a = txt(c, "LABEL US broadcast deal", "U.S. BROADCAST DEAL", MONO, 22, [1, 1, 1], 480, 674, "tl", 3); K(OP(a), 19.9, 0, 20.1, 100);
  var b = txt(c, "LABEL 2023-2025", "2023 \u2192 2025", MONO, 22, C.neon, 1240, 674, "tl", 3); K(OP(b), 20.0, 0, 20.2, 100);
});

// ================================================================= SH11 extend (20.60 - 23.40)
build("SH11 extend (20.60 - 23.40)", function () {
  var c = shotComp(10, "extend_deal");
  bg(c); grid(c);
  var ph = PH("Article_TheRace_Feb2025_ESPN_talks", 980, 620, "News article", "The Race, Feb 2025: ESPN opened talks to extend into 2026 (Netflix also linked). Backup: ESPN press release, Oct 2022 \u2014 deal extended through 2025.", "tag", [50, 60, 50, 90]);
  var al = place(c, ph, 180, 140, 980, 620, "PH article The Race 2025 (replace)");
  K(OP(al), 20.6, 0, 20.75, 100); K(SC(al), 20.6, [100, 100], 23.4, [110, 110]);
  var et = txt(c, "KEYWORD  EXTEND", "EXTEND", EXO, 110, C.black, 1264, 316, "l", -1);
  var hb = rectL(c, "HIGHLIGHT bar", 1240, 260, widthOf(et) + 48, 112, { fill: C.neon }, 1240, 316);
  hb.moveAfter(et);
  K(SC(hb), 20.62, [0, 100], 20.85, [100, 100]); K(OP(et), 20.7, 0, 20.8, 100);
  var rb = rectL(c, "US DEAL red bar", 1240, 430, 10, 100, { fill: C.red });
  var ut = txt(c, "KEYWORD  U.S. DEAL", "U.S. DEAL", EXO, 110, [1, 1, 1], 1274, 480, "l", -1); ut.parent = rb;
  K(OP(rb), 21.96, 0, 22.15, 100); K(OP(ut), 21.96, 0, 22.15, 100); K(PO(rb), 21.96, P(1165, 480), 22.25, P(1245, 480));
});

// ================================================================= SH12 update + lights out (23.40 - 26.50)
build("SH12 update + lights out (23.40 - 26.50)", function () {
  var c = shotComp(11, "update_lights_out");
  var dur = SH[11][1] - SH[11][0];
  bg(c); grid(c);
  var tt = txt(c, "UPDATE tag text", "UPDATE \u00B7 OCT 2025", MONOB, 26, [1, 1, 1], 142, 176, "l", 4);
  var tb = rectL(c, "UPDATE tag bg", 120, 150, widthOf(tt) + 44, 54, { fill: C.red }, 120, 177);
  tb.moveAfter(tt); tt.parent = tb; K(SC(tb), 23.45, [0, 100], 23.65, [100, 100]);
  var e = place(c, LOGO("ESPN_update", 340, 190, "PUT ESPN LOGO"), 120, 250, 340, 190, "LOGO ESPN (replace)");
  K(OP(e), 23.5, 0, 23.7, 100); K(OP(e), 23.9, 100, 24.1, 50);
  var st = pathL(c, "STRIKE line", "M110 450 L470 240", { stroke: C.red, sw: 10 }, 290, 345); K(trim(st), 23.9, 0, 24.1, 100);
  var ar = txt(c, "ARROW", "\u2192", MONO, 110, C.grey, 560, 345, "c"); K(OP(ar), 24.1, 0, 24.25, 100);
  var ap = place(c, LOGO("AppleTV", 340, 190, "PUT APPLE TV LOGO"), 640, 250, 340, 190, "LOGO Apple TV (replace)");
  K(OP(ap), 24.1, 0, 24.2, 100); K(PO(ap), 24.1, P(930, 345), 24.4, P(810, 345));
  var h1 = txt(c, "HEADLINE 1", "APPLE TV TAKES", EXO, 120, [1, 1, 1], 120, 574, "l", -1);
  K(OP(h1), 24.3, 0, 24.5, 100); K(PO(h1), 24.3, P(120, 614), 24.6, P(120, 574));
  var h2 = txt(c, "HEADLINE 2", "U.S. RIGHTS \u00B7 2026", EXO, 120, C.neon, 120, 682, "l", -1);
  K(OP(h2), 24.5, 0, 24.7, 100); K(PO(h2), 24.5, P(120, 722), 24.8, P(120, 682)); glow(h2);
  var ph = PH("Article_AppleTV_Oct2025", 620, 360, "Article (Oct 17 2025)", "\"Apple TV wins F1's US broadcast rights\" \u2013 Autosport / ESPN / Bloomberg \u00B7 5-year deal from 2026", "tag", [40, 50, 40, 80]);
  var pa = place(c, ph, 1180, 180, 620, 360, "PH article Apple TV 2025 (replace)");
  K(OP(pa), 24.6, 0, 24.75, 100); K(SC(pa), 24.6, [90, 90], 24.9, [100, 100]);
  var fade = solid(c, "FADE OUT update card", C.bg, 0, 0, 1920, 1080); K(OP(fade), 25.15, 0, 25.35, 100);
  // start-light gantry precomp
  var gc = mkComp("PART_start_light_gantry", W, H, dur, F.parts);
  rectL(gc, "GANTRY bar", 330, 360, 1260, 26, { fill: hex("1B1C21"), r: 6 });
  for (var i = 0; i < 5; i++) {
    var x = 380 + i * 240;
    rectL(gc, "POD " + (i + 1), x, 330, 118, 290, { fill: hex("121318"), stroke: hex("24262D"), sw: 2, r: 14 });
    var off = shapeLayer(gc, "POD " + (i + 1) + " lamps off", x + 59, 480), go = grp(off, "off");
    addEll(go, x + 59, 394, 40); addFill(go, hex("2A0A0A"));
    var gm = grp(off, "mid"); addEll(gm, x + 59, 480, 40); addFill(gm, hex("1C1D22"));
    var gb = grp(off, "bottom"); addEll(gb, x + 59, 566, 40); addFill(gb, hex("2A0A0A"));
    var on = ellL(gc, "LIGHT " + (i + 1) + " ON", x + 59, 566, 40, { fill: hex("FF1A10") });
    trimLayer(on, 25.35 + i * 0.12, 26.0); glow(on);
  }
  var gl = place(c, gc, 0, 0, 1920, 1080, "START LIGHTS gantry (precomp)"); K(OP(gl), 25.3, 0, 25.4, 100);
  var bl = solid(c, "BLACK end", C.black, 0, 0, 1920, 1080); trimLayer(bl, 26.0, 26.5);
});

// ================================================================= HUD (frame + chapter bar), full length
var hud = mkComp("HUD_frame_and_chapters", W, H, TOTAL, F.comps);
build("HUD frame + chapters", function () {
  OFF = 0; var c = hud;
  rectL(c, "FRAME border", 40, 40, 1840, 944, { stroke: C.line, sw: 1.5, r: 28 });
  pathL(c, "FRAME notch top-left", "M40 68 C40 52.54 52.54 40 68 40", { stroke: C.neon, sw: 3 }, 54, 54);
  pathL(c, "FRAME notch bottom-right", "M1880 956 C1880 971.46 1867.46 984 1852 984", { stroke: C.neon, sw: 3 }, 1866, 970);
  rectL(c, "CHAPTER rail", 72, 1006, 1776, 2, { fill: hex("26282E") });
  var pr = rectL(c, "CHAPTER progress", 72, 1006, 1776, 2, { fill: C.neon }, 72, 1007); K(SC(pr), 1.5, [0, 100], 25.2, [100, 100]);
  var CH = ["01 BODY", "02 DECLINE", "03 BOOM", "04 MONEY", "05 ESPN", "06 UPDATE"], R = [1.5, 7.3, 11.5, 16.3, 18.9, 23.4, 26.5];
  for (var i = 0; i < 6; i++) {
    var x = 72 + i * 1776 / 6;
    txt(c, "CHAPTER " + CH[i] + " (grey)", CH[i], MONO, 15, C.dim, x, 1020, "tl", 2);
    var on = txt(c, "CHAPTER " + CH[i] + " (active)", CH[i], MONO, 15, C.neon, x, 1020, "tl", 2); trimLayer(on, R[i], R[i + 1]);
    var mt = txt(c, "META " + CH[i], CH[i].replace(" ", " / "), MONO, 16, C.grey, 86, 70, "tl", 2); trimLayer(mt, R[i], R[i + 1]);
  }
  txt(c, "META right", "F1 \u00B7 THE BOOM", MONO, 16, C.grey, 1834, 80, "r", 2);
});

// ================================================================= MAIN
var main = mkComp("F1_BOOM_MAIN", W, H, TOTAL, F.comps);
build("MAIN comp", function () {
  OFF = 0; var c = main;
  // audio (bottom of the stack)
  for (var i = A.sfx.length - 1; i >= 0; i--) if (A.sfx[i]) { var s = c.layers.add(A.sfx[i]); s.name = "A" + (5 + i) + "  " + SFX[i]; }
  for (i = A.music.length - 1; i >= 0; i--) if (A.music[i]) { var m = c.layers.add(A.music[i]); m.name = "A" + (2 + i) + "  " + MUSIC[i]; }
  if (A.vo) { var v = c.layers.add(A.vo); v.name = "A1  VOICEOVER (yours, untouched)"; v.startTime = 1.5; }
  bg(c);
  for (i = 0; i < SH.length; i++) if (SHOTS[i]) { var l = c.layers.add(SHOTS[i]); l.startTime = SH[i][0] / FPS; }
  var h = c.layers.add(hud); h.name = "HUD frame + chapter bar";
  K(OP(h), 1.5, 0, 1.8, 100); K(OP(h), 25.1, 100, 25.35, 0);
  var gr = c.layers.addSolid([0.5, 0.5, 0.5], "GRAIN (overlay 7%)", W, H, 1); gr.blendingMode = BlendingMode.OVERLAY; OP(gr).setValue(7);
  var ok = safe("fractal noise grain", function () {
    var fi = FX(gr).addProperty("ADBE Fractal Noise").propertyIndex;
    function FN() { return FX(gr).property(fi); }
    try { FN().property("Contrast").setValue(300); } catch (e1) {}
    try { FN().property("Uniform Scaling").setValue(1); } catch (e2) {}
    try { FN().property("Scale").setValue(18); } catch (e4) {}
    try { FN().property("Evolution").expression = "time*1800"; } catch (e3) {}
    return true;
  });
  if (!ok) safe("noise grain", function () { FX(gr).addProperty("ADBE Noise"); });
  c.openInViewer();
});

app.endUndoGroup();
var out = new File(BASE.fsName + "/F1_Boom.aep");
safe("save", function () { proj.save(out); });
var msg = "THE F1 BOOM project built.\nOpen F1_BOOM_MAIN.\nSaved: " + out.fsName;
if (WARN.length) msg += "\n\nNotes (" + WARN.length + "):\n- " + WARN.slice(0, 25).join("\n- ");
alert(msg);
})();
