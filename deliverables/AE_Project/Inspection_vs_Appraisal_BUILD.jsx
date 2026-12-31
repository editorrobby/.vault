/*  ============================================================================
    INSPECTION vs APPRAISAL  —  After Effects 2026 project builder
    ----------------------------------------------------------------------------
    HOW TO USE
      1. Install the two free fonts from the "Fonts" folder (Inter + Archivo Black),
         then restart After Effects.
      2. Put your original footage ("Copy of Inspection and appraisal.mp4") in the
         same folder as this script (or you will be asked to locate it).
      3. After Effects > File > Scripts > Run Script File...  > pick this .jsx
      4. File > Save As... to keep the .aep.

    WHAT IT BUILDS
      * MAIN comp 1080x1920, 30 fps, 33.1 s
      * Your footage split on the trimmed pauses (9 layers, audio switched off)
      * VOICE = one layer (precomp of the trimmed audio)
      * Every caption / title is a live text layer; every graphic is a shape layer
      * Cards and full-screen scenes are precomps (all layers editable inside)
      * Every move = 2 keyframes with Easy Ease, ready for the Graph Editor
      * Deep Glow 2 on a few accent layers (effect opacity lowered)
    No music, no SFX.
    ============================================================================ */
(function () {
app.beginUndoGroup("Build Inspection vs Appraisal");
var W = 1080, H = 1920, FPS = 30, DUR = 33.1;
var proj = app.project || app.newProject();
var scriptFolder = (new File($.fileName)).parent;
var WARN = [];

function snap(t){ return Math.round(t*FPS)/FPS; }
function hex(h){ h=h.replace('#',''); return [parseInt(h.substr(0,2),16)/255, parseInt(h.substr(2,2),16)/255, parseInt(h.substr(4,2),16)/255]; }

/* ---------------- fonts ---------------- */
function findFont(fam, style, ps){
  try { var a = app.fonts.getFontsByFamilyNameAndStyleName(fam, style); if (a && a.length) return a[0].postScriptName; } catch (e) {}
  try { var b = app.fonts.getFontsByPostScriptName(ps); if (b && b.length) return ps; } catch (e2) {}
  WARN.push("Font not found: " + fam + " " + style + " (install it from the Fonts folder)");
  return ps;
}
var F = {
  i500: findFont("Inter","Medium","Inter-Medium"),
  i600: findFont("Inter","SemiBold","Inter-SemiBold"),
  i700: findFont("Inter","Bold","Inter-Bold"),
  i800: findFont("Inter","ExtraBold","Inter-ExtraBold"),
  arc:  findFont("Archivo Black","Regular","ArchivoBlack-Regular")
};
if (WARN.length) { if (!confirm(WARN.join("\n") + "\n\nContinue anyway? (After Effects will substitute fonts)")) return; }

/* ---------------- folders & footage ---------------- */
var fMain = proj.items.addFolder("01 MAIN");
var fScn  = proj.items.addFolder("02 Scenes");
var fPre  = proj.items.addFolder("03 Scene elements (nested)");
var fFoot = proj.items.addFolder("04 Footage");

function findFootage(){
  var folders = [scriptFolder, scriptFolder.parent];
  for (var k = 0; k < folders.length; k++) {
    var fl = folders[k].getFiles("*.mp4");
    for (var i = 0; i < fl.length; i++) if (/inspection/i.test(decodeURI(fl[i].name))) return fl[i];
  }
  return File.openDialog("Select your footage: Copy of Inspection and appraisal.mp4");
}
var ftFile = findFootage();
if (!ftFile) { alert("No footage selected - stopped."); return; }
var foot = proj.importFile(new ImportOptions(ftFile));
foot.parentFolder = fFoot;
var ROT = foot.width > foot.height;            // phone clip stored sideways (rotation metadata not applied)
var UPW = ROT ? foot.height : foot.width, UPH = ROT ? foot.width : foot.height;
var FOOT_S = W / UPW * 100;                   // fill 1080 wide

/* ---------------- comps ---------------- */
/* every comp remembers where its local 0 sits on the MAIN timeline (OFF), so all times below are MAIN times */
var OFF = {};
function cid(c){ try { return "c" + c.id; } catch (e) { return c.name; } }
function mkComp(name, folder, t0, t1){ t0 = snap(t0 || 0); var d = (t1 == null) ? DUR : snap(t1) - t0;
  var c = proj.items.addComp(name, W, H, 1, Math.max(d, 1/FPS), FPS); c.parentFolder = folder; c.bgColor = [0,0,0]; OFF[cid(c)] = t0; return c; }
function lt(L, t){ return snap(t) - OFF[cid(L.containingComp)]; }

/* ---------------- property access ---------------- */
var BP = {}, BS = {}, KID = 0;
function kid(L){ try { return "id" + L.id; } catch (e) { return L.containingComp.name + "#" + L.name; } }
function TR(L, n){ return L.property("ADBE Transform Group").property(n); }
function pPos(L){ return TR(L,"ADBE Position"); }
function pOp(L){ return TR(L,"ADBE Opacity"); }
function pSc(L){ return TR(L,"ADBE Scale"); }
function pRot(L){ return TR(L,"ADBE Rotate Z"); }
function setBase(L){ BP[kid(L)] = pPos(L).value; BS[kid(L)] = pSc(L).value[0]; }
function vec(b, x, y){ return (b.length == 3) ? [x, y, b[2]] : [x, y]; }

/* ---------------- keyframes: always 2 per move, eased ---------------- */
var INF = { e:[33.333, 80], io:[33.333, 33.333], o:[33.333, 33.333] };
function easeKeys(p, k1, k2, e){
  var B = KeyframeInterpolationType.BEZIER, LI = KeyframeInterpolationType.LINEAR;
  if (e == "lin") {
    p.setInterpolationTypeAtKey(k1, p.keyInInterpolationType(k1), LI);
    p.setInterpolationTypeAtKey(k2, LI, p.keyOutInterpolationType(k2)); return;
  }
  var inf = INF[e] || INF.e;
  p.setInterpolationTypeAtKey(k1, p.keyInInterpolationType(k1), B);
  p.setInterpolationTypeAtKey(k2, B, p.keyOutInterpolationType(k2));
  var n = p.keyOutTemporalEase(k1).length, o = [], i = [];
  for (var j = 0; j < n; j++) { o.push(new KeyframeEase(0, inf[0])); i.push(new KeyframeEase(0, inf[1])); }
  p.setTemporalEaseAtKey(k1, p.keyInTemporalEase(k1), o);
  p.setTemporalEaseAtKey(k2, i, p.keyOutTemporalEase(k2));
}
function key2(p, t0, v0, t1, v1, e){
  t0 = snap(t0); t1 = snap(t1); if (t1 <= t0) t1 = t0 + 1/FPS;
  p.setValueAtTime(t0, v0); p.setValueAtTime(t1, v1);
  var k1 = p.nearestKeyIndex(t0), k2 = p.nearestKeyIndex(t1);
  if (p.isSpatial) {
    var z = (v0.length == 3) ? [0,0,0] : [0,0];
    for (var q = 0; q < 2; q++) { var k = q ? k2 : k1;
      try { p.setSpatialAutoBezierAtKey(k, false); p.setSpatialContinuousAtKey(k, false); p.setSpatialTangentsAtKey(k, z, z); } catch (x) {} }
  }
  easeKeys(p, k1, k2, e || "e");
  return [k1, k2];
}
function kO(L,t0,v0,t1,v1,e){ key2(pOp(L), lt(L,t0), v0, lt(L,t1), v1, e || "o"); }
function kXY(L,t0,dx0,dy0,t1,dx1,dy1,e){ var b = BP[kid(L)]; key2(pPos(L), lt(L,t0), vec(b,b[0]+dx0,b[1]+dy0), lt(L,t1), vec(b,b[0]+dx1,b[1]+dy1), e); }
function kPA(L,t0,p0,t1,p1,e){ var b = BP[kid(L)]; key2(pPos(L), lt(L,t0), vec(b,p0[0],p0[1]), lt(L,t1), vec(b,p1[0],p1[1]), e); }
function kS(L,t0,s0,t1,s1,e){ var b = BS[kid(L)], v = pSc(L).value; key2(pSc(L), lt(L,t0), vec(v,b*s0/100,b*s0/100), lt(L,t1), vec(v,b*s1/100,b*s1/100), e); }
function kSX(L,t0,s0,t1,s1,e){ var b = BS[kid(L)], v = pSc(L).value; key2(pSc(L), lt(L,t0), vec(v,b*s0/100,b), lt(L,t1), vec(v,b*s1/100,b), e); }
/* 2-key move along a curve (spatial bezier tangents) */
function pathMove(L,t0,p0,t1,p1,outT,inT,e){ var b = BP[kid(L)], z = (b.length == 3) ? [0,0,0] : [0,0];
  var k = key2(pPos(L), lt(L,t0), vec(b,p0[0],p0[1]), lt(L,t1), vec(b,p1[0],p1[1]), e), p = pPos(L);
  p.setSpatialTangentsAtKey(k[0], z, vec(b,outT[0],outT[1])); p.setSpatialTangentsAtKey(k[1], vec(b,inT[0],inT[1]), z); }
function kR(L,t0,r0,t1,r1,e){ key2(pRot(L), lt(L,t0), r0, lt(L,t1), r1, e); }
function blurProp(L){
  var fx = L.property("ADBE Effect Parade"), ef = fx.property("Blur");
  if (!ef) { ef = fx.addProperty("ADBE Gaussian Blur 2"); ef.name = "Blur"; }
  return L.property("ADBE Effect Parade").property("Blur").property("ADBE Gaussian Blur 2-0001");
}
function kB(L,t0,b0,t1,b1,e){ key2(blurProp(L), lt(L,t0), b0*2, lt(L,t1), b1*2, e); }
function vgroup(L){ return L.property("ADBE Root Vectors Group").property(1).property("ADBE Vectors Group"); }
function kTrim(L,t0,v0,t1,v1,e){ key2(vgroup(L).property("ADBE Vector Filter - Trim").property("ADBE Vector Trim End"), lt(L,t0), v0*100, lt(L,t1), v1*100, e); }
function kSize(L,t0,s0,t1,s1,e){ key2(vgroup(L).property("ADBE Vector Shape - Rect").property("ADBE Vector Rect Size"), lt(L,t0), s0, lt(L,t1), s1, e); }
function kRound(L,t0,r0,t1,r1,e){ key2(vgroup(L).property("ADBE Vector Shape - Rect").property("ADBE Vector Rect Roundness"), lt(L,t0), r0, lt(L,t1), r1, e); }
function kFill(L,t0,c0,o0,t1,c1,o1,e){ var f = vgroup(L).property("ADBE Vector Graphic - Fill");
  key2(f.property("ADBE Vector Fill Color"), lt(L,t0), hex(c0), lt(L,t1), hex(c1), e);
  key2(vgroup(L).property("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Opacity"), lt(L,t0), o0, lt(L,t1), o1, e); }
/* trim a layer to exactly the frames it is seen */
function tm(L, a, b){ var d = L.containingComp.duration; L.inPoint = Math.max(lt(L,a), 0); L.outPoint = (b == null) ? d : Math.min(lt(L,b), d); }

/* common moves (each = 2 keys per property) */
function popIn(L,t,d,from){ if (from == null) from = 0; kS(L,t,from,t+d,100,"e"); kO(L,t,0,t+Math.min(d,.16),100,"lin"); }
function slideUp(L,t,d,dy){ if (d == null) d = .38; if (dy == null) dy = 110; kXY(L,t,0,dy,t+d,0,0,"e"); kO(L,t,0,t+d*.6,100,"o"); }
function fadeOut(L,t,d,dy){ kO(L,t,100,t+d,0,"o"); if (dy) kXY(L,t,0,0,t+d,0,dy,"o"); }
function blurIn(L,t,d){ kB(L,t,14,t+d,0,"e"); kO(L,t,0,t+d*.7,100,"o"); kS(L,t,88,t+d,100,"e"); }

/* ---------------- shapes ---------------- */
function shp(comp, name){ var L = comp.layers.addShape(); L.name = name; return L; }
function grp(L, nm){ var g = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group"); g.name = nm || "Shape"; return g.property("ADBE Vectors Group"); }
function addFill(c, col, op){ var f = c.addProperty("ADBE Vector Graphic - Fill"); f.property("ADBE Vector Fill Color").setValue(hex(col)); if (op != null) f.property("ADBE Vector Fill Opacity").setValue(op); }
function addStroke(c, col, w, op, dash, gap){
  var s = c.addProperty("ADBE Vector Graphic - Stroke");
  s.property("ADBE Vector Stroke Color").setValue(hex(col)); s.property("ADBE Vector Stroke Width").setValue(w);
  if (op != null) s.property("ADBE Vector Stroke Opacity").setValue(op);
  s.property("ADBE Vector Stroke Line Cap").setValue(2); s.property("ADBE Vector Stroke Line Join").setValue(2);
  if (dash != null) { var D = s.property("ADBE Vector Stroke Dashes");
    D.addProperty("ADBE Vector Stroke Dash 1").setValue(dash);
    s.property("ADBE Vector Stroke Dashes").addProperty("ADBE Vector Stroke Gap 1").setValue(gap); }
}
/* rectangle centred on (cx,cy); ox shifts the rect inside the layer (left-anchored bars) */
function R(comp,name,cx,cy,w,h,r,fill,fop,stroke,sw,sop,ox){
  var L = shp(comp, name), c = grp(L, "Rect");
  var rr = c.addProperty("ADBE Vector Shape - Rect");
  rr.property("ADBE Vector Rect Size").setValue([w,h]); rr.property("ADBE Vector Rect Roundness").setValue(r);
  if (ox) vgroup(L).property("ADBE Vector Shape - Rect").property("ADBE Vector Rect Position").setValue([ox,0]);
  if (fill) addFill(vgroup(L), fill, fop);
  if (stroke) addStroke(vgroup(L), stroke, sw, sop);
  pPos(L).setValue([cx,cy]); setBase(L); return L;
}
function E(comp,name,cx,cy,d,fill,fop,stroke,sw,sop,dash,gap){
  var L = shp(comp, name), c = grp(L, "Ellipse");
  c.addProperty("ADBE Vector Shape - Ellipse").property("ADBE Vector Ellipse Size").setValue([d,d]);
  if (fill) addFill(vgroup(L), fill, fop);
  if (stroke) addStroke(vgroup(L), stroke, sw, sop, dash, gap);
  pPos(L).setValue([cx,cy]); setBase(L); return L;
}
/* add a second ellipse (halo / ring) to an existing shape layer, placed underneath */
function halo(L, d, fill, fop){
  var g = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group"); g.name = "Halo";
  var c = g.property("ADBE Vectors Group");
  c.addProperty("ADBE Vector Shape - Ellipse").property("ADBE Vector Ellipse Size").setValue([d,d]);
  addFill(L.property("ADBE Root Vectors Group").property("Halo").property("ADBE Vectors Group"), fill, fop);
}
/* bezier path(s) relative to (cx,cy):  sp = [[verts, inTangents, outTangents, closed], ...] */
function P(comp,name,cx,cy,sp,stroke,sw,sop,fill,fop,trim,dash,gap){
  var L = shp(comp, name), c = grp(L, "Path");
  for (var i = 0; i < sp.length; i++) {
    var s = new Shape(); s.vertices = sp[i][0]; s.inTangents = sp[i][1]; s.outTangents = sp[i][2]; s.closed = sp[i][3];
    vgroup(L).addProperty("ADBE Vector Shape - Group").property("ADBE Vector Shape").setValue(s);
  }
  if (trim) { var tr = vgroup(L).addProperty("ADBE Vector Filter - Trim");
    tr.property("ADBE Vector Trim End").setValue(trim == 2 ? 100 : 0);
    try { vgroup(L).property("ADBE Vector Filter - Trim").property("ADBE Vector Trim Type").setValue(2); } catch (x) {} }
  if (fill) addFill(vgroup(L), fill, fop);
  if (stroke) addStroke(vgroup(L), stroke, sw, sop, dash, gap);
  pPos(L).setValue([cx,cy]); setBase(L); return L;
}

/* ---------------- text ---------------- */
function T(comp,name,str,font,size,col,x,y,just,trackPx){
  var L = comp.layers.addText(str); L.name = name;
  var sp = L.property("ADBE Text Properties").property("ADBE Text Document"), td = sp.value;
  td.resetCharStyle(); td.resetParagraphStyle();
  td.font = font; td.fontSize = size; td.applyFill = true; td.fillColor = hex(col); td.applyStroke = false;
  td.tracking = Math.round((trackPx || 0) * 1000 / size);
  td.justification = (just == "c") ? ParagraphJustification.CENTER_JUSTIFY : (just == "r" ? ParagraphJustification.RIGHT_JUSTIFY : ParagraphJustification.LEFT_JUSTIFY);
  sp.setValue(td); pPos(L).setValue([x,y]); setBase(L); return L;
}
function centerAnchor(L){
  var r = L.sourceRectAtTime(0, false), a = [r.left + r.width/2, r.top + r.height/2];
  var ap = TR(L,"ADBE Anchor Point"), old = ap.value, p = pPos(L).value;
  ap.setValue(vec(old, a[0], a[1])); pPos(L).setValue(vec(p, p[0] + a[0] - old[0], p[1] + a[1] - old[1])); setBase(L);
}
function textW(L){ return L.sourceRectAtTime(0,false).width; }
/* lay out [icon][gap][text] centred on cx (text is left-justified) */
function iconText(icon, iconW, txt, gap, cx){
  var tw = textW(txt), total = iconW + gap + tw, x0 = cx - total/2;
  var ip = pPos(icon).value; pPos(icon).setValue(vec(ip, x0 + iconW/2, ip[1])); setBase(icon);
  var r = txt.sourceRectAtTime(0,false), tp = pPos(txt).value; pPos(txt).setValue(vec(tp, x0 + iconW + gap - r.left, tp[1])); setBase(txt);
}
/* word-by-word reveal: one animator, Start 0 -> 100 (2 keys) */
function reveal(L, t0, t1){
  var A = L.property("ADBE Text Properties").property("ADBE Text Animators").addProperty("ADBE Text Animator"); A.name = "Reveal";
  var AP = A.property("ADBE Text Animator Properties");
  AP.addProperty("ADBE Text Opacity").setValue(0);
  var pp = A.property("ADBE Text Animator Properties").addProperty("ADBE Text Position 3D"); try { pp.setValue([0,16,0]); } catch (x) { pp.setValue([0,16]); }
  A.property("ADBE Text Animator Properties").addProperty("ADBE Text Blur").setValue([12,12]);
  var S = A.property("ADBE Text Selectors").addProperty("ADBE Text Selector");
  var adv = S.property("ADBE Text Range Advanced");
  adv.property("ADBE Text Range Type2").setValue(3);            // based on words
  adv.property("ADBE Text Range Shape").setValue(1);            // square
  adv.property("ADBE Text Selector Smoothness").setValue(100);
  key2(S.property("ADBE Text Percent Start"), lt(L,t0), 0, lt(L,t1), 100, "o");
}
function hilite(L, idx, col){
  var A = L.property("ADBE Text Properties").property("ADBE Text Animators").addProperty("ADBE Text Animator"); A.name = "Highlight";
  A.property("ADBE Text Animator Properties").addProperty("ADBE Text Fill Color").setValue(hex(col));
  for (var i = 0; i < idx.length; i++) {
    var S = L.property("ADBE Text Properties").property("ADBE Text Animators").property("Highlight").property("ADBE Text Selectors").addProperty("ADBE Text Selector");
    var adv = S.property("ADBE Text Range Advanced");
    adv.property("ADBE Text Range Units").setValue(2); adv.property("ADBE Text Range Type2").setValue(3);
    S.property("ADBE Text Index Start").setValue(idx[i]); S.property("ADBE Text Index End").setValue(idx[i] + 1);
  }
}
function counter(L, t0, v0, t1, v1, expr){
  var s = L.property("ADBE Effect Parade").addProperty("ADBE Slider Control"); s.name = "Value";
  key2(L.property("ADBE Effect Parade").property("Value").property("ADBE Slider Control-0001"), lt(L,t0), v0, lt(L,t1), v1, "e");
  L.property("ADBE Text Properties").property("ADBE Text Document").expression = expr;
}

/* ---------------- effects ---------------- */
function dshadow(L, col, op, dist, soft){
  var e = L.property("ADBE Effect Parade").addProperty("ADBE Drop Shadow");
  e.property("ADBE Drop Shadow-0001").setValue(hex(col));
  var o = e.property("ADBE Drop Shadow-0002"); o.setValue((o.hasMax && o.maxValue > 100) ? op * 2.55 : op);
  e.property("ADBE Drop Shadow-0003").setValue(180); e.property("ADBE Drop Shadow-0004").setValue(dist); e.property("ADBE Drop Shadow-0005").setValue(soft);
}
var GLOW_FOUND = null;
function glow(L){
  var fx = L.property("ADBE Effect Parade"), e = null, names = ["Deep Glow 2", "PEDG2", "Deep Glow"];
  for (var i = 0; i < names.length && !e; i++) { try { e = fx.addProperty(names[i]); } catch (x) { e = null; } }
  if (e) { GLOW_FOUND = e.name; try { e.property("Exposure").setValue(0.6); } catch (x) {} }
  else { e = fx.addProperty("ADBE Glo2"); e.name = "Glow (Deep Glow 2 not installed)";
    try { e.property("ADBE Glo2-0002").setValue(55); e.property("ADBE Glo2-0003").setValue(35); e.property("ADBE Glo2-0004").setValue(0.6); } catch (x) {} }
  try { e.property("ADBE Effect Built In Params").property("ADBE Effect Mask Opacity").setValue(60); } catch (x) {}   // "use it less"
}

/* ---------------- precomps ----------------
   G()      = nested element precomp, only as long as the element is on screen (t0 - t1)
   SCENE()  = one scene precomp in MAIN                                                    */
function G(parent, name, t0, t1, cx, cy, folder){
  var c = mkComp(name, folder || fPre, t0, t1), L = parent.layers.add(c); L.name = name;
  L.startTime = OFF[cid(c)] - OFF[cid(parent)];
  if (cx != null) { TR(L,"ADBE Anchor Point").setValue([cx,cy]); pPos(L).setValue([cx,cy]); }
  setBase(L); return { c:c, L:L };
}
function SCENE(name, t0, t1){ var g = G(cMain, name, t0, t1, null, null, fScn);
  try { cMain.markerProperty.setValueAtTime(snap(t0), new MarkerValue(name)); } catch (e) {}
  return g; }

/* ---------------- footage ----------------
   seg = [MAIN time where this piece of the clip starts, source time there]
   video layers: audio off.  VOICE layers: video off, audio on.                              */
function footLayer(comp, name, tin, tout, segA, segS, isVoice){
  var L = comp.layers.add(foot); L.name = name;
  if (isVoice) { L.enabled = false; L.audioEnabled = true; } else { L.audioEnabled = false; }
  if (ROT) { TR(L,"ADBE Anchor Point").setValue([UPH*0.359375, UPW*0.5]); pRot(L).setValue(90); }
  else     { TR(L,"ADBE Anchor Point").setValue([UPW*0.5, UPH*0.359375]); }
  pPos(L).setValue([540, 690]); pSc(L).setValue([FOOT_S, FOOT_S]);
  L.startTime = lt(L, segA) - segS;
  L.inPoint = Math.max(lt(L, tin), 0);
  L.outPoint = Math.min(lt(L, tout), L.startTime + foot.duration, comp.duration);
  setBase(L); return L;
}

/* ============================================================================
                                     BUILD
   ============================================================================ */
var cMain = mkComp("Inspection vs Appraisal - MAIN", fMain);

/* -------------------- S01 HOOK  0.00 - 2.44 -------------------- */
var S1=SCENE("S01 - Hook",0.0,2.4333); var S1c=S1.c;
var L2=footLayer(S1c,"VOICE 1",0.0,2.4333,0.0,0,true);
var L3=footLayer(S1c,"Footage 1 (video)",0.0,2.4333,0.0,0,false);
kS(L3,0.0,112,2.4333,104,"io");
var L4=T(S1c,"What's the difference between","What's the difference between",F.i600,58,"#FFFFFF",540,1039.46,"c",-0.5);
dshadow(L4,"#000000",45,3,18);
tm(L4,0.0,2.4333);
reveal(L4,0.0,0.6333);
fadeOut(L4,2.2333,0.2,-30);
var L5=T(S1c,"home","home",F.i500,46,"#F2EAE2",540,1116.56,"c",0);
dshadow(L5,"#000000",45,3,16);
centerAnchor(L5);
tm(L5,0.9333,2.4333);
blurIn(L5,0.9333,0.25);
fadeOut(L5,2.2333,0.2,-30);
var L6=T(S1c,"INSPECTION","INSPECTION",F.arc,124,"#E9914E",540,1231.42,"c",-1);
dshadow(L6,"#000000",35,8,30);
glow(L6);
centerAnchor(L6);
tm(L6,1.1333,2.4333);
blurIn(L6,1.1333,0.32);
kXY(L6,2.2333,0,0,2.4333,-1150,0,"e");
kB(L6,2.2333,0,2.4333,18,"lin");
var G7=G(S1c,"S01 - vs pill",1.5333,2.4,540,1296); var G7c=G7.c, G7L=G7.L;
var L8=R(G7c,"vs outline",540.0,1296.0,97.5,53.5,27,null,100,"#FFF8F0",2.5,85,0);
var L9=T(G7c,"vs","vs",F.i700,32,"#FFFFFF",540,1304.64,"c",0);
dshadow(L9,"#000000",40,2,10);
popIn(G7L,1.5333,0.24,0);
kS(G7L,2.2333,100,2.4,0,"o");
var L10=T(S1c,"APPRAISAL","APPRAISAL",F.arc,124,"#DCE4EA",540,1441.42,"c",-1);
dshadow(L10,"#000000",40,8,30);
centerAnchor(L10);
tm(L10,2.0,2.4333);
blurIn(L10,2.0,0.3);
kXY(L10,2.2333,0,0,2.4333,1150,0,"e");
kB(L10,2.2333,0,2.4333,18,"lin");

/* -------------------- S02 OFFER ACCEPTED  2.44 - 7.26 -------------------- */
var S11=SCENE("S02 - Offer accepted",2.4333,7.2667); var S11c=S11.c;
var L12=footLayer(S11c,"VOICE 2",2.4333,7.2667,2.4333,2.62,true);
var L13=footLayer(S11c,"Footage 2 (video)",2.4333,7.2667,2.4333,2.62,false);
kS(L13,2.4333,100,7.2667,104,"io");
var L14=R(S11c,"Card background",540.0,1535.0,880,270,48,"#F8F3EE",95,null,0,100,0);
dshadow(L14,"#1E0E06",38,30,70);
tm(L14,2.7,null);
slideUp(L14,2.7,0.38,110);
var G15=G(S11c,"S02 - Offer card content",2.7,7.2667,null,null); var G15c=G15.c, G15L=G15.L;
var L16=R(G15c,"House tile",210.0,1510.0,140,140,36,"#D07E40",100,null,0,100,0);
dshadow(L16,"#A75727",35,10,24);
var L17=P(G15c,"House icon",210,1510,[[[[-28.5, -3.17], [0.0, -26.92], [28.5, -3.17]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false], [[[-20.58, -8.55], [-20.58, 26.92], [20.58, 26.92], [20.58, -8.55]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false], [[[-6.33, 26.92], [-6.33, 9.5], [6.33, 9.5], [6.33, 26.92]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false]],"#FFFFFF",6.97,100,null,null,0);
var L18=T(G15c,"Label - PURCHASE AGREEMENT","PURCHASE AGREEMENT",F.i700,24,"#8E7D73",312,1475.25,"l",2.5);
var L19=T(G15c,"Title - Under agreement","Under agreement",F.i700,50,"#2B1C14",310,1534.44,"l",-1);
tm(L19,2.7,4.6);
fadeOut(L19,4.4333,0.18,-26);
var L20=T(G15c,"Title - Offer accepted","Offer accepted",F.i700,50,"#2B1C14",310,1534.44,"l",-1);
tm(L20,4.4333,null);
kXY(L20,4.4333,0,30,4.7,0,0,"e");
kO(L20,4.4333,0,4.6333,100,"o");
var G21=G(G15c,"S02 - Pending pill",2.7,4.5667,861,1474); var G21c=G21.c, G21L=G21.L;
var L22=R(G21c,"Pill",861.0,1474.0,170,52,26,"#E8DFD7",100,null,0,100,0);
var L23=T(G21c,"Pending","Pending",F.i600,26,"#8E7D73",861,1481.15,"c",0);
kS(G21L,4.3667,100,4.5667,0,"o");
var G24=G(G15c,"S02 - Accepted pill",4.4667,7.2667,851,1474); var G24c=G24.c, G24L=G24.L;
var L25=R(G24c,"Pill",851.0,1474.0,190,52,26,"#D07E40",100,null,0,100,0);
var L26=P(G24c,"Check",790,1474,[[[[-6.42, 0.46], [-1.83, 4.58], [6.42, -4.12]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false]],"#FFFFFF",3.12,100,null,null,0);
var L27=T(G24c,"Accepted","Accepted",F.i700,26,"#FFFFFF",810,1483.46,"l",0);
iconText(L26,22,L27,10,851);
popIn(G24L,4.4667,0.26,0);
var L28=R(G15c,"Tracker - line",540.0,1598.0,740,6,3,"#E3D8CF",100,null,0,100,0);
var L29=R(G15c,"Tracker - progress",170,1598.0,740,6,3,"#D07E40",100,null,0,100,370.0);
tm(L29,3.0,null);
kSX(L29,3.0,0,3.4,4,"e");
kSX(L29,4.4667,4,4.8667,50,"e");
kSX(L29,6.7667,50,7.1333,100,"e");
var L30=E(G15c,"Tracker - dot 1 (grey)",170,1598,24,"#D9CCC1",100,null,0,100,null,null);
var L31=E(G15c,"Tracker - dot 2 (grey)",540,1598,24,"#D9CCC1",100,null,0,100,null,null);
var L32=E(G15c,"Tracker - dot 3 (grey)",910,1598,24,"#D9CCC1",100,null,0,100,null,null);
var L33=E(G15c,"Tracker - dot 1 (done)",170,1598,28,"#C8763A",100,null,0,100,null,null);
halo(L33,40,"#C8763A",20);
tm(L33,3.0,null);
popIn(L33,3.0,0.22,0);
var L34=E(G15c,"Tracker - dot 2 (done)",540,1598,28,"#C8763A",100,null,0,100,null,null);
halo(L34,40,"#C8763A",20);
tm(L34,4.7,null);
popIn(L34,4.7,0.22,0);
var L35=E(G15c,"Tracker - dot 3 (done)",910,1598,28,"#C8763A",100,null,0,100,null,null);
halo(L35,40,"#C8763A",20);
tm(L35,7.0333,null);
popIn(L35,7.0333,0.22,0);
glow(L35);
var L36=T(G15c,"Tracker label - Offer","Offer",F.i600,22,"#8E7D73",170,1643.31,"c",0);
var L37=T(G15c,"Tracker label - Accepted","Accepted",F.i600,22,"#8E7D73",540,1643.31,"c",0);
var L38=T(G15c,"Tracker label - Inspection","Inspection",F.i600,22,"#8E7D73",910,1643.31,"c",0);
slideUp(G15L,2.7,0.38,110);
fadeOut(G15L,7.1333,0.14,-24);
var G39=G(S11c,"S02 - Check badge",4.5,7.1667,952,1396); var G39c=G39.c, G39L=G39.L;
var L40=E(G39c,"Badge",952,1396,92,"#D98545",100,null,0,100,null,null);
dshadow(L40,"#78320A",35,10,24);
var L41=P(G39c,"Badge check",952,1396,[[[[-14.0, 1.0], [-4.0, 10.0], [14.0, -9.0]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false]],"#FFFFFF",6.4,100,null,null,1);
kTrim(L41,4.6333,0,4.9,1,"e");
glow(G39L);
popIn(G39L,4.5,0.3,0);
kR(G39L,4.5,-40,4.8,0,"e");
fadeOut(G39L,7.0333,0.14,0);
var L42=T(S11c,"KW lead - your own home","your own home",F.i500,46,"#F2EAE2",540,1084.56,"c",0);
dshadow(L42,"#000000",45,3,16);
tm(L42,6.4667,7.2667);
reveal(L42,6.4667,6.9333);
var L43=T(S11c,"KW - INSPECTION","INSPECTION",F.arc,124,"#E9914E",540,1203.42,"c",-1);
dshadow(L43,"#000000",38,8,30);
glow(L43);
centerAnchor(L43);
tm(L43,6.9667,7.2667);
blurIn(L43,6.9667,0.26);
var L44=T(S11c,"CAP 01 - When you get","When you get",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L44,"#000000",45,3,18);
tm(L44,2.5333,2.7667);
reveal(L44,2.5333,2.7667);
var L45=T(S11c,"CAP 02 - under agreement","under agreement",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L45,"#000000",45,3,18);
tm(L45,2.7667,3.2333);
reveal(L45,2.7667,3.0667);
var L46=T(S11c,"CAP 03 - on a property,","on a property,",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L46,"#000000",45,3,18);
tm(L46,3.2333,3.9667);
reveal(L46,3.2333,3.6333);
var L47=T(S11c,"CAP 04 - you get your","you get your",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L47,"#000000",45,3,18);
tm(L47,3.9667,4.2);
reveal(L47,3.9667,4.2);
var L48=T(S11c,"CAP 05 - offer accepted,","offer accepted,",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L48,"#000000",45,3,18);
tm(L48,4.2,5.0667);
reveal(L48,4.2,4.5333);
hilite(L48,[1],"#F3A468");
var L49=T(S11c,"CAP 06 - you have the ability","you have the ability",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L49,"#000000",45,3,18);
tm(L49,5.0667,5.8667);
reveal(L49,5.0667,5.6333);
var L50=T(S11c,"CAP 07 - to have","to have",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L50,"#000000",45,3,18);
tm(L50,5.8667,6.4667);
reveal(L50,5.8667,6.3333);

/* -------------------- S03 INSPECTOR  7.26 - 10.40 -------------------- */
var S51=SCENE("S03 - Home inspector",7.2667,10.4); var S51c=S51.c;
var L52=footLayer(S51c,"VOICE 3",7.2667,10.4,7.2667,7.66,true);
var L53=footLayer(S51c,"Footage 3 (video)",7.2667,10.4,7.2667,7.66,false);
kS(L53,7.2667,116,10.4,119,"io");
var L54=R(S51c,"Card background (grows to full screen)",540.0,1535.0,880,270,48,"#F8F3EE",95,null,0,100,0);
dshadow(L54,"#1E0E06",38,30,70);
kPA(L54,9.9667,[540,1535],10.4,[540,960],"e"); kSize(L54,9.9667,[880,270],10.4,[1080,1920],"e"); kRound(L54,9.9667,48,10.4,0,"e"); kFill(L54,9.9667,"#F8F3EE",95,10.3,"#24170F",100,"e");
var G55=G(S51c,"S03 - Inspector card content",7.2667,10.1,null,null); var G55c=G55.c, G55L=G55.L;
var L56=E(G55c,"Avatar",210,1510,134,"#F1E3D6",100,"#D98A4E",6,100,null,null);
var L57=P(G55c,"Avatar person",210,1510,[[[[-13.0, -13.0], [-10.52, -5.36], [-4.02, -0.64], [4.02, -0.64], [10.52, -5.36], [13.0, -13.0], [10.52, -20.64], [4.02, -25.36], [-4.02, -25.36], [-10.52, -20.64], [-13.0, -13.0]], [[0, 0], [-1.61, -2.22], [-2.61, -0.84], [-2.61, 0.85], [-1.62, 2.22], [0.0, 2.74], [1.61, 2.22], [2.61, 0.84], [2.61, -0.85], [1.62, -2.22], [0.0, -2.74]], [[0.0, 2.74], [1.62, 2.22], [2.61, 0.85], [2.61, -0.84], [1.61, -2.22], [0.0, -2.74], [-1.62, -2.22], [-2.61, -0.85], [-2.61, 0.84], [-1.61, 2.22], [0, 0]], false], [[[-26.0, 29.25], [0.0, 6.5], [26.0, 29.25]], [[0, 0], [-14.62, 0.0], [0.0, -14.63]], [[0.0, -14.63], [14.62, 0.0], [0, 0]], false]],"#B8662F",7.15,100,null,null,0);
var L58=T(G55c,"Label - HIRED BY YOU","HIRED BY YOU",F.i700,24,"#8E7D73",312,1475.25,"l",2.5);
var L59=T(G55c,"Title - Home Inspector","Home Inspector",F.i700,50,"#2B1C14",310,1534.44,"l",-1);
var L60=T(G55c,"Sub - Checks every system","Checks every system in the house",F.i500,30,"#8E7D73",312,1589.06,"l",0);
var G61=G(G55c,"S03 - Hired pill",8.4333,10.1,858,1474); var G61c=G61.c, G61L=G61.L;
var L62=R(G61c,"Pill",858.0,1474.0,176,52,26,"#D07E40",100,null,0,100,0);
var L63=P(G61c,"Check",820,1474,[[[[-6.42, 0.46], [-1.83, 4.58], [6.42, -4.12]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false]],"#FFFFFF",3.12,100,null,null,0);
var L64=T(G61c,"Hired","Hired",F.i700,26,"#FFFFFF",840,1483.46,"l",0);
iconText(L63,22,L64,10,858);
popIn(G61L,8.4333,0.26,0);
kXY(G55L,7.2667,0,34,7.6,0,0,"e");
kO(G55L,7.2667,0,7.4667,100,"o");
fadeOut(G55L,9.9333,0.16,0);
var L65=T(S51c,"CAP 08 - And what that means","And what that means",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L65,"#000000",45,3,18);
tm(L65,7.3,7.9);
reveal(L65,7.3,7.8333);
var L66=T(S51c,"CAP 09 - is that you're gonna","is that you're gonna",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L66,"#000000",45,3,18);
tm(L66,7.9,8.4333);
reveal(L66,7.9,8.4667);
var L67=T(S51c,"CAP 10 - hire","hire",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L67,"#000000",45,3,18);
tm(L67,8.4333,8.7333);
reveal(L67,8.4333,8.6);
hilite(L67,[0],"#F3A468");
var L68=T(S51c,"CAP 11 - your own home inspector","your own home inspector",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L68,"#000000",45,3,18);
tm(L68,8.7333,9.8667);
reveal(L68,8.7333,9.5333);
var L69=T(S51c,"CAP 12 - to check the","to check the",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L69,"#000000",45,3,18);
tm(L69,9.8667,10.4);
reveal(L69,9.8667,10.4);

/* -------------------- S05 PRIVATE REPORT  14.14 - 17.36 -------------------- */
var S70=SCENE("S05 - Private report",14.1333,17.3667); var S70c=S70.c;
var L71=footLayer(S70c,"VOICE 5",14.1333,17.3667,14.1333,16.38,true);
var L72=footLayer(S70c,"Footage 5 (video)",14.1333,17.3667,14.1333,16.38,false);
kS(L72,14.1333,121,14.6333,100,"e");
var G73=G(S70c,"S05 - Report card",14.4,17.3667,null,null); var G73c=G73.c, G73L=G73.L;
var L74=R(G73c,"Card",540.0,1530.0,880,340,48,"#F8F3EE",95,null,0,100,0);
dshadow(L74,"#1E0E06",38,30,70);
var L75=R(G73c,"Doc tile",202.0,1460.0,124,124,32,"#D07E40",100,null,0,100,0);
dshadow(L75,"#A75727",35,10,24);
var L76=P(G73c,"Doc icon",202,1460,[[[[-16.5, -26.12], [5.5, -26.12], [17.88, -13.75], [17.88, 26.12], [-16.5, 26.12]], [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]], true], [[[5.5, -26.12], [5.5, -13.75], [17.88, -13.75]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false], [[[-8.25, 0.0], [9.62, 0.0]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[-8.25, 11.0], [9.62, 11.0]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false]],"#FFFFFF",5.78,100,null,null,0);
var L77=T(G73c,"Label - YOUR REPORT","YOUR REPORT",F.i700,24,"#8E7D73",294,1433.25,"l",2.5);
var L78=T(G73c,"Title - Inspection Report","Inspection Report",F.i700,48,"#2B1C14",292,1488.5,"l",-1);
var G79=G(G73c,"S05 - Private pill",14.8667,17.3667,847,1431); var G79c=G79.c, G79L=G79.L;
var L80=R(G79c,"Pill",847.0,1431.0,190,54,27,"#2B1C14",100,null,0,100,0);
var L81=P(G79c,"Lock",800,1431,[[[[-4.88, -1.08], [4.88, -1.08], [6.23, -0.72], [7.22, 0.27], [7.58, 1.62], [7.58, 7.04], [7.22, 8.4], [6.23, 9.39], [4.88, 9.75], [-4.88, 9.75], [-6.23, 9.39], [-7.22, 8.4], [-7.58, 7.04], [-7.58, 1.62], [-7.22, 0.27], [-6.23, -0.72]], [[-0.47, 0.0], [0, 0], [-0.41, -0.24], [-0.24, -0.41], [0.0, -0.47], [0, 0], [0.24, -0.42], [0.41, -0.24], [0.47, 0.0], [0, 0], [0.41, 0.23], [0.24, 0.41], [0.0, 0.48], [0, 0], [-0.24, 0.41], [-0.41, 0.24]], [[0, 0], [0.47, 0.0], [0.41, 0.24], [0.24, 0.41], [0, 0], [0.0, 0.48], [-0.24, 0.41], [-0.41, 0.23], [0, 0], [-0.47, 0.0], [-0.41, -0.24], [-0.24, -0.42], [0, 0], [0.0, -0.47], [0.24, -0.41], [0.41, -0.24]], true], [[[-4.33, -1.08], [-4.33, -4.88], [-3.51, -7.42], [-1.34, -9.0], [1.34, -9.0], [3.51, -7.42], [4.33, -4.88], [4.33, -1.08]], [[0, 0], [0, 0], [-0.53, 0.74], [-0.87, 0.29], [-0.87, -0.28], [-0.54, -0.74], [0.0, -0.91], [0, 0]], [[0, 0], [0.0, -0.91], [0.54, -0.74], [0.87, -0.28], [0.87, 0.29], [0.53, 0.74], [0, 0], [0, 0]], false]],"#EFA872",2.82,100,null,null,0);
var L82=T(G79c,"Private","Private",F.i700,26,"#F6EADF",820,1440.46,"l",0);
iconText(L81,26,L82,10,847);
kR(L81,14.9333,-25,15.2333,0,"e");
popIn(G79L,14.8667,0.28,0);
var L83=R(G73c,"Divider",540.0,1547.0,800,2,0,"#2B1C14",8,null,0,100,0);
var L84=T(G73c,"Shared with","Shared with",F.i600,30,"#8E7D73",140,1619.06,"l",0);
var G85=G(G73c,"S05 - Stranger 1",15.3,16.2,559,1607); var G85c=G85.c, G85L=G85.L;
var L86=E(G85c,"Circle",559,1607,80,"#D9CFC7",100,"#F6F1EC",5,100,null,null);
var L87=P(G85c,"Person",559,1607,[[[[-6.9, -6.71], [-5.98, -3.26], [-3.45, -0.73], [0.0, 0.19], [3.45, -0.73], [5.98, -3.26], [6.9, -6.71], [5.98, -10.16], [3.45, -12.68], [-0.0, -13.61], [-3.45, -12.68], [-5.98, -10.16], [-6.9, -6.71]], [[0, 0], [-0.6, -1.05], [-1.05, -0.61], [-1.21, 0.0], [-1.05, 0.6], [-0.61, 1.05], [0.0, 1.21], [0.6, 1.05], [1.05, 0.6], [1.21, 0.0], [1.05, -0.61], [0.61, -1.05], [0.0, -1.21]], [[0.0, 1.21], [0.61, 1.05], [1.05, 0.6], [1.21, 0.0], [1.05, -0.61], [0.6, -1.05], [0.0, -1.21], [-0.61, -1.05], [-1.05, -0.61], [-1.21, 0.0], [-1.05, 0.6], [-0.6, 1.05], [0, 0]], false], [[[-13.42, 15.33], [0.0, 3.83], [13.42, 15.33]], [[0, 0], [-7.67, 0.0], [0.0, -7.66]], [[0.0, -7.66], [7.67, 0.0], [0, 0]], false]],"#FFFFFF",4.6,100,null,null,0);
popIn(G85L,15.3,0.22,0);
kS(G85L,16.0333,100,16.2,0,"o");
var G88=G(G73c,"S05 - Stranger 2",15.3667,16.2,629,1607); var G88c=G88.c, G88L=G88.L;
var L89=E(G88c,"Circle",629,1607,80,"#CEC3BA",100,"#F6F1EC",5,100,null,null);
var L90=P(G88c,"Person",629,1607,[[[[-6.9, -6.71], [-5.98, -3.26], [-3.45, -0.73], [0.0, 0.19], [3.45, -0.73], [5.98, -3.26], [6.9, -6.71], [5.98, -10.16], [3.45, -12.68], [-0.0, -13.61], [-3.45, -12.68], [-5.98, -10.16], [-6.9, -6.71]], [[0, 0], [-0.6, -1.05], [-1.05, -0.61], [-1.21, 0.0], [-1.05, 0.6], [-0.61, 1.05], [0.0, 1.21], [0.6, 1.05], [1.05, 0.6], [1.21, 0.0], [1.05, -0.61], [0.61, -1.05], [0.0, -1.21]], [[0.0, 1.21], [0.61, 1.05], [1.05, 0.6], [1.21, 0.0], [1.05, -0.61], [0.6, -1.05], [0.0, -1.21], [-0.61, -1.05], [-1.05, -0.61], [-1.21, 0.0], [-1.05, 0.6], [-0.6, 1.05], [0, 0]], false], [[[-13.42, 15.33], [0.0, 3.83], [13.42, 15.33]], [[0, 0], [-7.67, 0.0], [0.0, -7.66]], [[0.0, -7.66], [7.67, 0.0], [0, 0]], false]],"#FFFFFF",4.6,100,null,null,0);
popIn(G88L,15.3667,0.22,0);
kS(G88L,16.0333,100,16.2,0,"o");
var G91=G(G73c,"S05 - Stranger 3",15.4667,16.2,699,1607); var G91c=G91.c, G91L=G91.L;
var L92=E(G91c,"Circle",699,1607,80,"#C4B8AE",100,"#F6F1EC",5,100,null,null);
var L93=P(G91c,"Person",699,1607,[[[[-6.9, -6.71], [-5.98, -3.26], [-3.45, -0.73], [0.0, 0.19], [3.45, -0.73], [5.98, -3.26], [6.9, -6.71], [5.98, -10.16], [3.45, -12.68], [-0.0, -13.61], [-3.45, -12.68], [-5.98, -10.16], [-6.9, -6.71]], [[0, 0], [-0.6, -1.05], [-1.05, -0.61], [-1.21, 0.0], [-1.05, 0.6], [-0.61, 1.05], [0.0, 1.21], [0.6, 1.05], [1.05, 0.6], [1.21, 0.0], [1.05, -0.61], [0.61, -1.05], [0.0, -1.21]], [[0.0, 1.21], [0.61, 1.05], [1.05, 0.6], [1.21, 0.0], [1.05, -0.61], [0.6, -1.05], [0.0, -1.21], [-0.61, -1.05], [-1.05, -0.61], [-1.21, 0.0], [-1.05, 0.6], [-0.6, 1.05], [0, 0]], false], [[[-13.42, 15.33], [0.0, 3.83], [13.42, 15.33]], [[0, 0], [-7.67, 0.0], [0.0, -7.66]], [[0.0, -7.66], [7.67, 0.0], [0, 0]], false]],"#FFFFFF",4.6,100,null,null,0);
popIn(G91L,15.4667,0.22,0);
kS(G91L,16.0333,100,16.2,0,"o");
var L94=P(G73c,"Cross-out line",630,1608,[[[[-120.0, 38.0], [120.0, -38.0]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false]],"#9A3A16",7,100,null,null,1,null,null);
tm(L94,15.5667,16.0667);
kTrim(L94,15.5667,0,15.8,1,"e");
kO(L94,15.9667,100,16.0667,0,"lin");
var G95=G(G73c,"S05 - You",16.2333,17.3667,595,1620); var G95c=G95.c, G95L=G95.L;
var L96=E(G95c,"Circle",595,1602,80,"#D98545",100,null,0,100,null,null);
var L97=P(G95c,"Person",595,1602,[[[[-6.9, -6.71], [-5.98, -3.26], [-3.45, -0.73], [0.0, 0.19], [3.45, -0.73], [5.98, -3.26], [6.9, -6.71], [5.98, -10.16], [3.45, -12.68], [-0.0, -13.61], [-3.45, -12.68], [-5.98, -10.16], [-6.9, -6.71]], [[0, 0], [-0.6, -1.05], [-1.05, -0.61], [-1.21, 0.0], [-1.05, 0.6], [-0.61, 1.05], [0.0, 1.21], [0.6, 1.05], [1.05, 0.6], [1.21, 0.0], [1.05, -0.61], [0.61, -1.05], [0.0, -1.21]], [[0.0, 1.21], [0.61, 1.05], [1.05, 0.6], [1.21, 0.0], [1.05, -0.61], [0.6, -1.05], [0.0, -1.21], [-0.61, -1.05], [-1.05, -0.61], [-1.21, 0.0], [-1.05, 0.6], [-0.6, 1.05], [0, 0]], false], [[[-13.42, 15.33], [0.0, 3.83], [13.42, 15.33]], [[0, 0], [-7.67, 0.0], [0.0, -7.66]], [[0.0, -7.66], [7.67, 0.0], [0, 0]], false]],"#FFFFFF",4.6,100,null,null,0);
var L98=T(G95c,"Label","You",F.i700,22,"#2B1C14",595,1669.31,"c",0);
popIn(G95L,16.2333,0.26,0);
var G99=G(G73c,"S05 - Realtor",16.7667,17.3667,735,1620); var G99c=G99.c, G99L=G99.L;
var L100=E(G99c,"Circle",735,1602,80,"#B0632F",100,null,0,100,null,null);
var L101=P(G99c,"Person",735,1602,[[[[-6.9, -6.71], [-5.98, -3.26], [-3.45, -0.73], [0.0, 0.19], [3.45, -0.73], [5.98, -3.26], [6.9, -6.71], [5.98, -10.16], [3.45, -12.68], [-0.0, -13.61], [-3.45, -12.68], [-5.98, -10.16], [-6.9, -6.71]], [[0, 0], [-0.6, -1.05], [-1.05, -0.61], [-1.21, 0.0], [-1.05, 0.6], [-0.61, 1.05], [0.0, 1.21], [0.6, 1.05], [1.05, 0.6], [1.21, 0.0], [1.05, -0.61], [0.61, -1.05], [0.0, -1.21]], [[0.0, 1.21], [0.61, 1.05], [1.05, 0.6], [1.21, 0.0], [1.05, -0.61], [0.6, -1.05], [0.0, -1.21], [-0.61, -1.05], [-1.05, -0.61], [-1.21, 0.0], [-1.05, 0.6], [-0.6, 1.05], [0, 0]], false], [[[-13.42, 15.33], [0.0, 3.83], [13.42, 15.33]], [[0, 0], [-7.67, 0.0], [0.0, -7.66]], [[0.0, -7.66], [7.67, 0.0], [0, 0]], false]],"#FFFFFF",4.6,100,null,null,0);
var L102=T(G99c,"Label","Realtor",F.i700,22,"#2B1C14",735,1669.31,"c",0);
popIn(G99L,16.7667,0.26,0);
slideUp(G73L,14.4,0.38,110);
kXY(G73L,17.1667,0,0,17.3667,0,80,"o");
kO(G73L,17.1667,100,17.3667,0,"o");
var L103=T(S70c,"CAP 19 - That information","That information",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L103,"#000000",45,3,18);
tm(L103,14.1667,14.5);
reveal(L103,14.1667,14.3667);
var L104=T(S70c,"CAP 20 - isn't shared","isn't shared",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L104,"#000000",45,3,18);
tm(L104,14.5,15.1333);
reveal(L104,14.5,14.9667);
hilite(L104,[1],"#F3A468");
var L105=T(S70c,"CAP 21 - with anybody else","with anybody else",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L105,"#000000",45,3,18);
tm(L105,15.1333,15.7667);
reveal(L105,15.1333,15.7);
var L106=T(S70c,"CAP 22 - except for","except for",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L106,"#000000",45,3,18);
tm(L106,15.7667,16.2333);
reveal(L106,15.7667,16.1333);
var L107=T(S70c,"CAP 23 - you and your realtor.","you and your realtor.",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L107,"#000000",45,3,18);
tm(L107,16.2333,17.3667);
reveal(L107,16.2333,16.9);
hilite(L107,[0, 3],"#F3A468");

/* -------------------- S04 INSPECTION CHECKLIST (full screen)  10.40 - 14.36 -------------------- */
var S108=SCENE("S04 - Inspection checklist (full screen)",10.4,14.3667); var S108c=S108.c;
var L109=footLayer(S108c,"VOICE 3",10.4,11.2667,7.2667,7.66,true);
var L110=footLayer(S108c,"VOICE 4",11.2667,14.1333,11.2667,12.96,true);
var L111=footLayer(S108c,"Footage 4 - seen behind the zoom-out (video)",14.0333,14.1333,11.2667,12.96,false);
var G112=G(S108c,"S04 - Checklist graphics",10.4,14.3667,540,960); var G112c=G112.c, G112L=G112.L;
var L113=R(G112c,"BG",540.0,960.0,1080,1920,0,"#1C120C",100,null,0,100,0);
var L114=E(G112c,"BG glow",540,330,1100,"#C8763A",24,null,0,100,null,null);
blurProp(L114).setValue(320);
var G115=G(G112c,"S04 - Title pill",10.4,14.3667,540,201); var G115c=G115.c, G115L=G115.L;
var L116=T(G115c,"HOME INSPECTION","HOME INSPECTION",F.i700,28,"#EFA872",540,211.19,"c",4);
(function(){var w=textW(L116)+60; R(G115c,"Pill outline",540,201,w,60,30,null,100,"#E9A46F",2,55);})();
kXY(G115L,10.4,0,-24,10.7333,0,0,"e");
kO(G115L,10.4,0,10.6,100,"o");
var L117=P(G112c,"House - walls & roof",540,505,[[[[-230.0, -10.0], [0.0, -195.0], [230.0, -10.0]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false], [[[-175.0, -55.0], [-175.0, 205.0], [175.0, 205.0], [175.0, -55.0]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false]],"#F3E6DA",12,100,null,null,1,null,null);
tm(L117,10.4,null);
kTrim(L117,10.4,0,11.1,1,"e");
var L118=P(G112c,"House - door",540,505,[[[[-40.0, 205.0], [-40.0, 95.0], [40.0, 95.0], [40.0, 205.0]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false]],"#F3E6DA",10,100,null,null,1,null,null);
tm(L118,10.8667,null);
kTrim(L118,10.8667,0,11.2,1,"e");
var L119=P(G112c,"House - window L",540,505,[[[[-130.0, 15.0], [-60.0, 15.0], [-60.0, 75.0], [-130.0, 75.0]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], true]],"#F3E6DA",9,100,null,null,1,null,null);
tm(L119,10.9667,null);
kTrim(L119,10.9667,0,11.3,1,"e");
var L120=P(G112c,"House - window R",540,505,[[[[60.0, 15.0], [130.0, 15.0], [130.0, 75.0], [60.0, 75.0]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], true]],"#F3E6DA",9,100,null,null,1,null,null);
tm(L120,11.0333,null);
kTrim(L120,11.0333,0,11.3667,1,"e");
var L121=P(G112c,"House - copper glow (functioning)",540,505,[[[[-230.0, -10.0], [0.0, -195.0], [230.0, -10.0]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false], [[[-175.0, -55.0], [-175.0, 205.0], [175.0, 205.0], [175.0, -55.0]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false], [[[-40.0, 205.0], [-40.0, 95.0], [40.0, 95.0], [40.0, 205.0]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false], [[[-130.0, 15.0], [-60.0, 15.0], [-60.0, 75.0], [-130.0, 75.0]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], true], [[[60.0, 15.0], [130.0, 15.0], [130.0, 75.0], [60.0, 75.0]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], true]],"#EE9A58",11,100,null,null,0,null,null);
glow(L121);
tm(L121,13.5667,null);
kO(L121,13.5667,0,13.9667,100,"o");
var L122=R(G112c,"Checklist card",540.0,1100.0,900,600,44,"#FFECDC",6,"#FFECDC",1.5,11,0);
tm(L122,10.4333,null);
kXY(L122,10.4333,0,50,10.8,0,0,"e");
kO(L122,10.4333,0,10.6333,100,"o");
var G123=G(G112c,"S04 - Row 1 Heating",10.4333,14.3667,null,null); var G123c=G123.c, G123L=G123.L;
var L124=E(G123c,"Icon circle",168,882,76,"#E08A45",16,null,0,100,null,null);
var L125=P(G123c,"Icon Heating",168,882,[[[[0.0, -15.83], [8.33, 2.5], [6.74, 7.4], [2.58, 10.43], [-2.58, 10.43], [-6.74, 7.4], [-8.33, 2.5], [-4.17, -5.83], [0.0, -0.83]], [[-1.0, 5.0], [0.0, -8.33], [1.04, -1.43], [1.67, -0.55], [1.68, 0.54], [1.03, 1.42], [0.0, 1.76], [-1.66, 1.66], [-2.17, -0.67]], [[1.67, 5.83], [0.0, 1.76], [-1.03, 1.42], [-1.68, 0.54], [-1.67, -0.55], [-1.04, -1.43], [0.0, -4.17], [0.5, 2.83], [0.0, -5.0]], true]],"#EFA872",3.67,100,null,null,0);
var L126=T(G123c,"Label Heating","Heating",F.i600,44,"#F6EADF",236,894.62,"l",0);
var L127=E(G123c,"Check ring",902,882,61,null,100,"#FFFFFF",3,22,null,null);
var G128=G(G123c,"S04 - Row 1 check",10.7333,14.3667,902,882); var G128c=G128.c, G128L=G128.L;
var L129=E(G128c,"Check fill",902,882,64,"#D98545",100,null,0,100,null,null);
var L130=P(G128c,"Check",902,882,[[[[-10.5, 0.75], [-3.0, 7.5], [10.5, -6.75]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false]],"#FFFFFF",5.1,100,null,null,1);
tm(L130,10.7667,null);
kTrim(L130,10.7667,0,11.0333,1,"e");
popIn(G128L,10.7333,0.24,0);
kXY(G123L,10.4333,-40,0,10.7667,0,0,"e");
kO(G123L,10.4333,0,10.6333,100,"o");
var G131=G(G112c,"S04 - Row 2 Cooling",10.8667,14.3667,null,null); var G131c=G131.c, G131L=G131.L;
var L132=R(G131c,"Divider",540.0,936.75,820,1.5,0,"#FFECDC",7,null,0,100,0);
var L133=E(G131c,"Icon circle",168,994,76,"#E08A45",16,null,0,100,null,null);
var L134=P(G131c,"Icon Cooling",168,994,[[[[0.0, -15.83], [0.0, 15.83]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[-13.67, -8.0], [13.67, 8.0]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[-13.67, 8.0], [13.67, -8.0]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[-4.17, -13.67], [0.0, -9.67], [4.17, -13.67]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false], [[[-4.17, 13.67], [0.0, 9.67], [4.17, 13.67]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false]],"#EFA872",3.67,100,null,null,0);
var L135=T(G131c,"Label Cooling","Cooling",F.i600,44,"#F6EADF",236,1006.62,"l",0);
var L136=E(G131c,"Check ring",902,994,61,null,100,"#FFFFFF",3,22,null,null);
var G137=G(G131c,"S04 - Row 2 check",11.1333,14.3667,902,994); var G137c=G137.c, G137L=G137.L;
var L138=E(G137c,"Check fill",902,994,64,"#D98545",100,null,0,100,null,null);
var L139=P(G137c,"Check",902,994,[[[[-10.5, 0.75], [-3.0, 7.5], [10.5, -6.75]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false]],"#FFFFFF",5.1,100,null,null,1);
tm(L139,11.1667,null);
kTrim(L139,11.1667,0,11.4333,1,"e");
popIn(G137L,11.1333,0.24,0);
kXY(G131L,10.8667,-40,0,11.1667,0,0,"e");
kO(G131L,10.8667,0,11.0667,100,"o");
var G140=G(G112c,"S04 - Row 3 Plumbing",11.4,14.3667,null,null); var G140c=G140.c, G140L=G140.L;
var L141=R(G140c,"Divider",540.0,1048.75,820,1.5,0,"#FFECDC",7,null,0,100,0);
var L142=E(G140c,"Icon circle",168,1106,76,"#E08A45",16,null,0,100,null,null);
var L143=P(G140c,"Icon Plumbing",168,1106,[[[[0.0, -15.0], [-10.83, 4.67], [-8.76, 11.03], [-3.35, 14.97], [3.35, 14.97], [8.76, 11.03], [10.83, 4.67]], [[0.0, 0.0], [0.0, -7.17], [-1.35, -1.85], [-2.17, -0.71], [-2.18, 0.71], [-1.34, 1.85], [0.0, 2.28]], [[0.0, 0.0], [0.0, 2.28], [1.34, 1.85], [2.18, 0.71], [2.17, -0.71], [1.35, -1.85], [0.0, -7.17]], true]],"#EFA872",3.67,100,null,null,0);
var L144=T(G140c,"Label Plumbing","Plumbing",F.i600,44,"#F6EADF",236,1118.62,"l",0);
var L145=E(G140c,"Check ring",902,1106,61,null,100,"#FFFFFF",3,22,null,null);
var G146=G(G140c,"S04 - Row 3 check",11.7667,14.3667,902,1106); var G146c=G146.c, G146L=G146.L;
var L147=E(G146c,"Check fill",902,1106,64,"#D98545",100,null,0,100,null,null);
var L148=P(G146c,"Check",902,1106,[[[[-10.5, 0.75], [-3.0, 7.5], [10.5, -6.75]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false]],"#FFFFFF",5.1,100,null,null,1);
tm(L148,11.8333,null);
kTrim(L148,11.8333,0,12.0667,1,"e");
popIn(G146L,11.7667,0.24,0);
kXY(G140L,11.4,-40,0,11.7333,0,0,"e");
kO(G140L,11.4,0,11.6,100,"o");
var G149=G(G112c,"S04 - Row 4 Electrical",11.5333,14.3667,null,null); var G149c=G149.c, G149L=G149.L;
var L150=R(G149c,"Divider",540.0,1160.75,820,1.5,0,"#FFECDC",7,null,0,100,0);
var L151=E(G149c,"Icon circle",168,1218,76,"#E08A45",16,null,0,100,null,null);
var L152=P(G149c,"Icon Electrical",168,1218,[[[[1.67, -15.83], [-12.5, 3.0], [-1.67, 3.0], [-3.33, 15.83], [12.5, -3.67], [1.67, -3.67]], [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0]], true]],"#EFA872",3.67,100,null,null,0);
var L153=T(G149c,"Label Electrical","Electrical",F.i600,44,"#F6EADF",236,1230.62,"l",0);
var L154=E(G149c,"Check ring",902,1218,61,null,100,"#FFFFFF",3,22,null,null);
var G155=G(G149c,"S04 - Row 4 check",11.9,14.3667,902,1218); var G155c=G155.c, G155L=G155.L;
var L156=E(G155c,"Check fill",902,1218,64,"#D98545",100,null,0,100,null,null);
var L157=P(G155c,"Check",902,1218,[[[[-10.5, 0.75], [-3.0, 7.5], [10.5, -6.75]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false]],"#FFFFFF",5.1,100,null,null,1);
tm(L157,11.9667,null);
kTrim(L157,11.9667,0,12.2,1,"e");
popIn(G155L,11.9,0.24,0);
kXY(G149L,11.5333,-40,0,11.8333,0,0,"e");
kO(G149L,11.5333,0,11.7333,100,"o");
var G158=G(G112c,"S04 - Row 5 Roof",11.6333,14.3667,null,null); var G158c=G158.c, G158L=G158.L;
var L159=R(G158c,"Divider",540.0,1272.75,820,1.5,0,"#FFECDC",7,null,0,100,0);
var L160=E(G158c,"Icon circle",168,1330,76,"#E08A45",16,null,0,100,null,null);
var L161=P(G158c,"Icon Roof",168,1330,[[[[-15.83, 2.5], [0.0, -11.67], [15.83, 2.5]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false], [[[-10.0, -3.0], [-10.0, -10.83], [-5.0, -10.83], [-5.0, -7.33]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false], [[[-10.0, 1.67], [-10.0, 12.5], [10.0, 12.5], [10.0, 1.67]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false]],"#EFA872",3.67,100,null,null,0);
var L162=T(G158c,"Label Roof","Roof",F.i600,44,"#F6EADF",236,1342.62,"l",0);
var L163=E(G158c,"Check ring",902,1330,61,null,100,"#FFFFFF",3,22,null,null);
var G164=G(G158c,"S04 - Row 5 check",12.0333,14.3667,902,1330); var G164c=G164.c, G164L=G164.L;
var L165=E(G164c,"Check fill",902,1330,64,"#D98545",100,null,0,100,null,null);
var L166=P(G164c,"Check",902,1330,[[[[-10.5, 0.75], [-3.0, 7.5], [10.5, -6.75]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false]],"#FFFFFF",5.1,100,null,null,1);
tm(L166,12.1,null);
kTrim(L166,12.1,0,12.3333,1,"e");
popIn(G164L,12.0333,0.24,0);
kXY(G158L,11.6333,-40,0,11.9667,0,0,"e");
kO(G158L,11.6333,0,11.8333,100,"o");
var G167=G(G112c,"S04 - Progress bar",12.6333,14.3667,null,null); var G167c=G167.c, G167L=G167.L;
var L168=T(G167c,"Systems functioning","Systems functioning",F.i600,32,"#F6EADF",110,1471.0,"l",0);
pOp(L168).setValue(75);
var L169=T(G167c,"Percent (slider)","0%",F.arc,44,"#EFA872",970,1470.63,"r",0);
counter(L169,12.8667,0,13.9,100,'Math.round(effect("Value")(1))+"%"');
var L170=R(G167c,"Bar track",540.0,1508.0,860,16,8,"#FFFFFF",10,null,0,100,0);
var L171=R(G167c,"Bar fill",110,1508.0,860,16,8,"#D98545",100,null,0,100,430.0);
glow(L171);
kSX(L171,12.8667,0,13.9,100,"e");
kXY(G167L,12.6333,0,30,12.9333,0,0,"e");
kO(G167L,12.6333,0,12.8333,100,"o");
kS(G112L,14.0333,100,14.3667,140,"e");
kO(G112L,14.0667,100,14.3667,0,"o");
kB(G112L,14.0333,0,14.3667,16,"lin");
var L172=T(S108c,"CAP 13 - heating,","heating,",F.i600,58,"#FFFFFF",540,1694.46,"c",-0.5);
dshadow(L172,"#000000",45,3,18);
tm(L172,10.4,10.8667);
reveal(L172,10.4,10.5667);
var L173=T(S108c,"CAP 14 - cooling,","cooling,",F.i600,58,"#FFFFFF",540,1694.46,"c",-0.5);
dshadow(L173,"#000000",45,3,18);
tm(L173,10.8667,11.3667);
reveal(L173,10.8667,11.0);
var L174=T(S108c,"CAP 15 - all the different components","all the different components",F.i600,58,"#FFFFFF",540,1694.46,"c",-0.5);
dshadow(L174,"#000000",45,3,18);
tm(L174,11.3667,12.1333);
reveal(L174,11.3667,11.7667);
var L175=T(S108c,"CAP 16 - of a house","of a house",F.i600,58,"#FFFFFF",540,1694.46,"c",-0.5);
dshadow(L175,"#000000",45,3,18);
tm(L175,12.1333,12.6333);
reveal(L175,12.1333,12.5667);
var L176=T(S108c,"CAP 17 - to make sure","to make sure",F.i600,58,"#FFFFFF",540,1694.46,"c",-0.5);
dshadow(L176,"#000000",45,3,18);
tm(L176,12.6333,13.1667);
reveal(L176,12.6333,13.1);
var L177=T(S108c,"CAP 18 - things are functioning right.","things are functioning right.",F.i600,58,"#FFFFFF",540,1694.46,"c",-0.5);
dshadow(L177,"#000000",45,3,18);
tm(L177,13.1667,14.1333);
reveal(L177,13.1667,14.1333);
hilite(L177,[2],"#F3A468");

/* -------------------- S06 APPRAISAL  17.36 - 19.56 -------------------- */
var S178=SCENE("S06 - Appraisal",17.3667,19.5667); var S178c=S178.c;
var L179=footLayer(S178c,"VOICE 5",17.3667,18.4667,14.1333,16.38,true);
var L180=footLayer(S178c,"VOICE 6",18.4667,19.2333,18.4667,20.7,true);
var L181=footLayer(S178c,"Footage 5 (video)",17.3667,18.4667,14.1333,16.38,false);
var L182=footLayer(S178c,"Footage 6 - punch-in on \"other hand\" (video)",18.4667,19.5667,18.4667,20.7,false);
kS(L182,18.4667,114,19.5667,115.5,"io");
var L183=T(S178c,"KW lead - now, what an","now, what an",F.i500,46,"#F2EAE2",540,1084.56,"c",0);
dshadow(L183,"#000000",45,3,16);
tm(L183,17.3667,18.0);
reveal(L183,17.3667,17.6);
var L184=T(S178c,"KW - APPRAISAL","APPRAISAL",F.arc,124,"#DCE4EA",540,1203.42,"c",-1);
dshadow(L184,"#000000",38,8,30);
centerAnchor(L184);
tm(L184,17.6333,18.0);
blurIn(L184,17.6333,0.28);
var L185=T(S178c,"CAP 24 - is on the other hand","is on the other hand",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L185,"#000000",45,3,18);
tm(L185,18.0,18.9);
reveal(L185,18.0,18.7333);
var L186=T(S178c,"CAP 25 - is when a","is when a",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L186,"#000000",45,3,18);
tm(L186,18.9,19.3333);
reveal(L186,18.9,19.3333);

/* -------------------- S08 APPRAISED VALUE  20.70 - 23.80 -------------------- */
var S187=SCENE("S08 - Appraised value",20.7,23.8); var S187c=S187.c;
var L188=footLayer(S187c,"VOICE 7",20.9,23.8,20.9,23.14,true);
var L189=footLayer(S187c,"Footage 6 - seen behind the fade (video)",20.7,20.9,18.4667,20.7,false);
var L190=footLayer(S187c,"Footage 7 (video)",20.9,23.8,20.9,23.14,false);
kS(L190,20.9,104,23.8,106,"io");
var L191=R(S187c,"Value card background",540.0,1545.0,880,330,48,"#F8F3EE",95,null,0,100,0);
dshadow(L191,"#1E0E06",38,30,70);
tm(L191,21.0667,null);
var G192=G(S187c,"S08 - Value card content",21.0667,23.8,null,null); var G192c=G192.c, G192L=G192.L;
var L193=T(G192c,"Label - APPRAISED VALUE","APPRAISED VALUE",F.i700,24,"#8E7D73",150,1447.25,"l",2.5);
var L194=T(G192c,"Value (slider)","$0",F.arc,82,"#2B1C14",146,1534.0,"l",-1);
counter(L194,21.9667,0,23.2,425000,'var v=Math.round(effect("Value")(1)); "$"+v.toString().replace(/\\B(?=(\\d{3})+(?!\\d))/g,",")');
var L195=P(G192c,"Gauge track",800,1530,[[[[-120.0, 60.0], [-97.08, -10.53], [-37.08, -54.13], [37.08, -54.13], [97.08, -10.53], [120.0, 60.0]], [[0, 0], [-14.9, 20.49], [-24.1, 7.83], [-24.1, -7.83], [-14.89, -20.5], [0.0, -25.34]], [[0.0, -25.34], [14.89, -20.5], [24.1, -7.83], [24.1, 7.83], [14.9, 20.49], [0, 0]], false]],"#E6DCD3",26,100,null,null,0,null,null);
var L196=P(G192c,"Gauge fill",800,1530,[[[[-120.0, 60.0], [-97.08, -10.53], [-37.08, -54.13], [37.08, -54.13], [97.08, -10.53], [120.0, 60.0]], [[0, 0], [-14.9, 20.49], [-24.1, 7.83], [-24.1, -7.83], [-14.89, -20.5], [0.0, -25.34]], [[0.0, -25.34], [14.89, -20.5], [24.1, -7.83], [24.1, 7.83], [14.9, 20.49], [0, 0]], false]],"#C8763A",26,100,null,null,1,null,null);
tm(L196,21.9667,null);
kTrim(L196,21.9667,0,23.2,0.78,"e");
var L197=T(G192c,"Gauge label - Market","Market",F.i600,24,"#8E7D73",800,1578.25,"c",0);
var G198=G(G192c,"S08 - Correct value pill",23.2667,23.8,285,1613); var G198c=G198.c, G198L=G198.L;
var L199=R(G198c,"Pill",285.0,1613.0,270,58,29,"#D07E40",100,null,0,100,0);
var L200=P(G198c,"Check",190,1613,[[[[-7.0, 0.5], [-2.0, 5.0], [7.0, -4.5]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false]],"#FFFFFF",3.4,100,null,null,0);
var L201=T(G198c,"Correct value","Correct value",F.i700,27,"#FFFFFF",210,1622.82,"l",0);
iconText(L200,24,L201,10,285);
glow(G198L);
popIn(G198L,23.2667,0.26,0);
kO(G192L,21.0667,0,21.2667,100,"o");
kXY(G192L,21.0667,0,20,21.3333,0,0,"e");
var L202=T(S187c,"KW lead - is of correct","is of correct",F.i500,46,"#F2EAE2",540,1084.56,"c",0);
dshadow(L202,"#000000",45,3,16);
tm(L202,22.4333,23.8);
reveal(L202,22.4333,23.0667);
var L203=T(S187c,"KW - VALUE","VALUE",F.arc,124,"#E9914E",540,1203.42,"c",-1);
dshadow(L203,"#000000",38,8,30);
glow(L203);
centerAnchor(L203);
tm(L203,23.2667,23.8);
blurIn(L203,23.2667,0.26);
var L204=T(S187c,"CAP 28 - and they're making sure","and they're making sure",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L204,"#000000",45,3,18);
tm(L204,20.7,21.6667);
reveal(L204,20.7,21.5333);
var L205=T(S187c,"CAP 29 - that the property","that the property",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L205,"#000000",45,3,18);
tm(L205,21.6667,22.4333);
reveal(L205,21.6667,22.0667);

/* -------------------- S07 BANK SENDS APPRAISER (light full screen)  19.22 - 21.06 -------------------- */
var S206=SCENE("S07 - Bank sends appraiser (full screen)",19.2333,21.0667); var S206c=S206.c;
var L207=footLayer(S206c,"VOICE 6",19.2333,20.9,18.4667,20.7,true);
var L208=E(S206c,"BG circle reveal",540,960,2400,"#F5EEE8",100,null,0,100,null,null);
tm(L208,19.2333,21.0);
kS(L208,19.2333,0,19.5667,100,"e");
kO(L208,20.7,100,21.0,0,"o");
var G209=G(S206c,"S07 - Title",19.4,20.7667,null,null); var G209c=G209.c, G209L=G209.L;
var L210=T(G209c,"APPRAISAL","APPRAISAL",F.arc,104,"#45515D",540,506.74,"c",-1);
var L211=T(G209c,"Ordered by the bank","Ordered by the bank",F.i500,36,"#8E7D73",540,582.88,"c",0);
kXY(G209L,19.4,0,30,19.7333,0,0,"e");
kO(G209L,19.4,0,19.6,100,"o");
fadeOut(G209L,20.5667,0.2,-20);
var L212=P(S206c,"Dotted path",525,730,[[[[-195.0, 90.0], [195.0, 90.0]], [[0, 0], [-100.0, -180.0]], [[100.0, -180.0], [0, 0]], false]],"#7D8995",6,100,null,null,2,2,18);
vgroup(L212).property("ADBE Vector Filter - Trim").property("ADBE Vector Trim End").setValue(30);
tm(L212,19.6333,20.7667);
kTrim(L212,19.6333,0.3,20.4,1,"io");
fadeOut(L212,20.5667,0.2,0);
var G213=G(S206c,"S07 - Bank card",19.3667,20.7667,240,950); var G213c=G213.c, G213L=G213.L;
var L214=R(G213c,"Card",240.0,950.0,260,260,44,"#FFFFFF",100,null,0,100,0);
dshadow(L214,"#1E0E06",38,30,70);
var L215=P(G213c,"Bank icon",240,950,[[[[-56.25, -18.75], [0.0, -53.12], [56.25, -18.75]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], true], [[[-40.62, -15.62], [-40.62, 34.38]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[-13.75, -15.62], [-13.75, 34.38]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[13.75, -15.62], [13.75, 34.38]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[40.62, -15.62], [40.62, 34.38]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[-56.25, 53.12], [56.25, 53.12]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[-50.0, 36.25], [50.0, 36.25]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false]],"#4F5C69",10.62,100,null,null,0);
popIn(G213L,19.3667,0.3,60);
fadeOut(G213L,20.5667,0.2,0);
var L216=T(S206c,"Bank label","Bank",F.i700,40,"#2B1C14",240,1142.75,"c",0);
tm(L216,19.4667,20.7667);
kO(L216,19.4667,0,19.6667,100,"o");
fadeOut(L216,20.5667,0.2,0);
var L217=T(S206c,"Property label","Property",F.i700,40,"#2B1C14",840,1142.75,"c",0);
tm(L217,20.2667,20.7333);
kO(L217,20.2667,0,20.4667,100,"o");
fadeOut(L217,20.5667,0.16,0);
var G218=G(S206c,"S07 - Appraiser badge",19.6333,20.7667,540,960); var G218c=G218.c, G218L=G218.L;
var L219=E(G218c,"Badge",540,960,110,"#55626F",100,null,0,100,null,null);
halo(L219,122,"#FFFFFF",100);
dshadow(L219,"#28323C",35,12,26);
var L220=P(G218c,"Person",540,960,[[[[-10.0, -10.0], [-8.09, -4.12], [-3.09, -0.49], [3.09, -0.49], [8.09, -4.12], [10.0, -10.0], [8.09, -15.88], [3.09, -19.51], [-3.09, -19.51], [-8.09, -15.88], [-10.0, -10.0]], [[0, 0], [-1.24, -1.71], [-2.01, -0.65], [-2.01, 0.65], [-1.24, 1.71], [0.0, 2.11], [1.24, 1.71], [2.01, 0.65], [2.01, -0.65], [1.24, -1.71], [0.0, -2.11]], [[0.0, 2.11], [1.24, 1.71], [2.01, 0.65], [2.01, -0.65], [1.24, -1.71], [0.0, -2.11], [-1.24, -1.71], [-2.01, -0.65], [-2.01, 0.65], [-1.24, 1.71], [0, 0]], false], [[[-20.0, 22.5], [0.0, 5.0], [20.0, 22.5]], [[0, 0], [-11.25, 0.0], [0.0, -11.25]], [[0.0, -11.25], [11.25, 0.0], [0, 0]], false]],"#FFFFFF",5.75,100,null,null,0);
var L221=R(G218c,"Label pill",540.0,1052.0,170,46,23,"#45515D",100,null,0,100,0);
var L222=T(G218c,"Appraiser","Appraiser",F.i700,22,"#FFFFFF",540,1060.0,"c",0);
pPos(G218L).setValue([385,875]); setBase(G218L);
pathMove(G218L,19.7,[385,875],20.5,[775,875],[100,-180],[-100,-180],"io");
popIn(G218L,19.6333,0.26,0);
fadeOut(G218L,20.5667,0.2,0);
var L223=R(S206c,"House card -> value card (morph)",840.0,950.0,260,260,44,"#FFFFFF",100,null,0,100,0);
dshadow(L223,"#1E0E06",38,30,70);
tm(L223,20.2,null);
popIn(L223,20.2,0.3,60);
kPA(L223,20.6333,[840,950],21.0667,[540,1545],"e"); kSize(L223,20.6333,[260,260],21.0667,[880,330],"e"); kRound(L223,20.6333,44,21.0667,48,"e"); kFill(L223,20.6333,"#FFFFFF",100,21.0667,"#F8F3EE",95,"e");
var L224=P(S206c,"House card icon",840,950,[[[[-56.25, -6.25], [0.0, -53.12], [56.25, -6.25]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false], [[[-40.62, -16.87], [-40.62, 53.12], [40.62, 53.12], [40.62, -16.87]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false], [[[-12.5, 53.12], [-12.5, 18.75], [12.5, 18.75], [12.5, 53.12]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false]],"#C8763A",11.25,100,null,null,0);
tm(L224,20.2,20.7667);
popIn(L224,20.2,0.3,60);
kO(L224,20.6,100,20.7667,0,"o");
var L225=T(S206c,"CAP 26 - bank sends out","bank sends out",F.i600,58,"#2B1C14",540,1354.46,"c",-0.5);
tm(L225,19.3333,19.9333);
reveal(L225,19.3333,19.8667);
var L226=T(S206c,"CAP 27 - their own representative","their own representative",F.i600,58,"#2B1C14",540,1354.46,"c",-0.5);
tm(L226,19.9333,20.6667);
reveal(L226,19.9333,20.3667);

/* -------------------- S10 SUMMARY  25.58 - 33.10 -------------------- */
var S227=SCENE("S10 - Summary",25.5667,33.1); var S227c=S227.c;
var L228=footLayer(S227c,"VOICE 8",25.5667,29.4333,25.5667,28.0,true);
var L229=footLayer(S227c,"VOICE 9",29.4333,33.1,29.4333,31.86,true);
var L230=footLayer(S227c,"Footage 8 (video)",25.5667,29.4333,25.5667,28.0,false);
kS(L230,25.5667,118,26.0667,100,"e");
var L231=footLayer(S227c,"Footage 9 (video)",29.4333,33.1,29.4333,31.86,false);
kS(L231,29.4333,108,33.1,114,"io");
var G232=G(S227c,"S10 - Inspection card",25.8,33.1,null,null); var G232c=G232.c, G232L=G232.L;
var L233=R(G232c,"Card",290.0,1540.0,480,420,44,"#F8F3EE",95,null,0,100,0);
dshadow(L233,"#1E0E06",38,30,70);
var L234=R(G232c,"Tile",128.0,1406.0,88,88,26,"#D07E40",100,null,0,100,0);
dshadow(L234,"#A75727",35,10,24);
var L235=P(G232c,"House",128,1406,[[[[-18.75, -2.08], [0.0, -17.71], [18.75, -2.08]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false], [[[-13.54, -5.62], [-13.54, 17.71], [13.54, 17.71], [13.54, -5.62]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false], [[[-4.17, 17.71], [-4.17, 6.25], [4.17, 6.25], [4.17, 17.71]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false]],"#FFFFFF",4.79,100,null,null,0);
var L236=T(G232c,"HOME","HOME",F.i700,20,"#8E7D73",190,1385.38,"l",2);
var L237=T(G232c,"Inspection","Inspection",F.i800,42,"#2B1C14",188,1432.69,"l",-1);
var L238=R(G232c,"Divider",290.0,1475.0,412,2,0,"#2B1C14",8,null,0,100,0);
var G239=G(G232c,"S10 - Row Hired by you",26.5333,33.1,null,null); var G239c=G239.c, G239L=G239.L;
var L240=E(G239c,"Dot",104,1514,40,"#F1DCCB",100,null,0,100,null,null);
var L241=P(G239c,"Check",104,1514,[[[[-7.0, 0.5], [-2.0, 5.0], [7.0, -4.5]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false]],"#B8662F",3.2,100,null,null,0);
var L242=T(G239c,"Hired by you","Hired by you",F.i600,30,"#2B1C14",138,1524.91,"l",0);
kXY(G239L,26.5333,-30,0,26.8,0,0,"e");
kO(G239L,26.5333,0,26.7,100,"o");
var L243=T(G232c,"You decide what to do","You decide what to do:",F.i600,24,"#8E7D73",84,1579.25,"l",0);
tm(L243,27.9667,null);
kO(L243,27.9667,0,28.1667,100,"o");
var G244=G(G232c,"S10 - Chip Negotiate",28.1667,33.1,179.0,1628); var G244c=G244.c, G244L=G244.L;
var L245=R(G244c,"Outline",179.0,1628.0,187.5,53.5,27,null,100,"#D98A4E",2.5,100,0);
var L246=T(G244c,"Negotiate","Negotiate",F.i700,26,"#A75727",179.0,1637.46,"c",0);
popIn(G244L,28.1667,0.24,0);
var G247=G(G232c,"S10 - Chip Ask repairs",28.4,33.1,388.0,1628); var G247c=G247.c, G247L=G247.L;
var L248=R(G247c,"Outline",388.0,1628.0,197.5,53.5,27,null,100,"#D98A4E",2.5,100,0);
var L249=T(G247c,"Ask repairs","Ask repairs",F.i700,26,"#A75727",388.0,1637.46,"c",0);
popIn(G247L,28.4,0.24,0);
var G250=G(G232c,"S10 - Chip Walk away",28.6333,33.1,179.0,1698); var G250c=G250.c, G250L=G250.L;
var L251=R(G250c,"Outline",179.0,1698.0,187.5,53.5,27,null,100,"#D98A4E",2.5,100,0);
var L252=T(G250c,"Walk away","Walk away",F.i700,26,"#A75727",179.0,1707.46,"c",0);
popIn(G250L,28.6333,0.24,0);
slideUp(G232L,25.8,0.4,110);
var G253=G(S227c,"S10 - Appraisal card",29.4333,33.1,null,null); var G253c=G253.c, G253L=G253.L;
var L254=R(G253c,"Card",790.0,1540.0,480,420,44,"#F4F3F2",96,null,0,100,0);
dshadow(L254,"#1E0E06",38,30,70);
var L255=R(G253c,"Tile",628.0,1406.0,88,88,26,"#55626F",100,null,0,100,0);
dshadow(L255,"#3E4954",35,10,24);
var L256=P(G253c,"Bank",628,1406,[[[[-20.25, -6.75], [0.0, -19.12], [20.25, -6.75]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], true], [[[-14.62, -5.62], [-14.62, 12.38]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[-4.95, -5.62], [-4.95, 12.38]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[4.95, -5.62], [4.95, 12.38]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[14.62, -5.62], [14.62, 12.38]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[-20.25, 19.12], [20.25, 19.12]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[-18.0, 13.05], [18.0, 13.05]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false]],"#FFFFFF",4.5,100,null,null,0);
var L257=T(G253c,"BANK","BANK",F.i700,20,"#8E7D73",690,1385.38,"l",2);
var L258=T(G253c,"Appraisal","Appraisal",F.i800,42,"#2B1C14",688,1432.69,"l",-1);
var L259=R(G253c,"Divider",790.0,1475.0,412,2,0,"#2B1C14",8,null,0,100,0);
var G260=G(G253c,"S10 - Row Checks value",29.9,33.1,null,null); var G260c=G260.c, G260L=G260.L;
var L261=E(G260c,"Dot",604,1514,40,"#DDE2E7",100,null,0,100,null,null);
var L262=P(G260c,"Check",604,1514,[[[[-7.0, 0.5], [-2.0, 5.0], [7.0, -4.5]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false]],"#4F5C69",3.2,100,null,null,0);
var L263=T(G260c,"Checks value","Checks value",F.i600,30,"#2B1C14",638,1524.91,"l",0);
kXY(G260L,29.9,30,0,30.1667,0,0,"e");
kO(G260L,29.9,0,30.0667,100,"o");
var G264=G(G253c,"S10 - Row For the bank",30.8667,33.1,null,null); var G264c=G264.c, G264L=G264.L;
var L265=E(G264c,"Dot",604,1576,40,"#DDE2E7",100,null,0,100,null,null);
var L266=P(G264c,"Check",604,1576,[[[[-7.0, 0.5], [-2.0, 5.0], [7.0, -4.5]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false]],"#4F5C69",3.2,100,null,null,0);
var L267=T(G264c,"For the bank","For the bank",F.i600,30,"#2B1C14",638,1586.91,"l",0);
kXY(G264L,30.8667,30,0,31.1667,0,0,"e");
kO(G264L,30.8667,0,31.0667,100,"o");
var G268=G(G253c,"S10 - INDEPENDENT tag",32.1667,33.1,734,1668); var G268c=G268.c, G268L=G268.L;
var L269=R(G268c,"Pill",734.0,1668.0,300,64,32,"#46525E",100,null,0,100,0);
var L270=T(G268c,"INDEPENDENT","INDEPENDENT",F.i800,28,"#E7EDF2",734,1678.18,"c",1.5);
glow(G268L);
popIn(G268L,32.1667,0.28,0);
kXY(G253L,29.4333,600,0,29.8667,0,0,"e");
kO(G253L,29.4333,0,29.6333,100,"o");
var G271=G(S227c,"S10 - VS badge",29.6333,33.1,540,1542); var G271c=G271.c, G271L=G271.L;
var L272=E(G271c,"Circle",540,1542,84,"#2B1C14",100,null,0,100,null,null);
halo(L272,96,"#F6F0EA",90);
dshadow(L272,"#000000",35,10,24);
var L273=T(G271c,"VS","VS",F.arc,30,"#F6EADF",540,1552.32,"c",0);
popIn(G271L,29.6333,0.26,0);
var L274=T(S227c,"KW - INDEPENDENT","INDEPENDENT",F.arc,118,"#DCE4EA",540,1188.41,"c",-1);
dshadow(L274,"#000000",38,8,30);
centerAnchor(L274);
tm(L274,32.1667,33.1);
blurIn(L274,32.1667,0.3);
var L275=T(S227c,"KW - from you.","from you.",F.i500,46,"#F2EAE2",540,1266.56,"c",0);
dshadow(L275,"#000000",45,3,16);
tm(L275,32.5333,33.1);
reveal(L275,32.5333,32.9333);
var L276=T(S227c,"CAP 33 - So a home inspection","So a home inspection",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L276,"#000000",45,3,18);
tm(L276,25.6,26.2333);
reveal(L276,25.6,26.0333);
var L277=T(S227c,"CAP 34 - is your own inspection","is your own inspection",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L277,"#000000",45,3,18);
tm(L277,26.2333,27.3333);
reveal(L277,26.2333,27.0667);
var L278=T(S227c,"CAP 35 - and you can choose","and you can choose",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L278,"#000000",45,3,18);
tm(L278,27.3333,28.1667);
reveal(L278,27.3333,28.0667);
var L279=T(S227c,"CAP 36 - to do what you want with it.","to do what you want with it.",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L279,"#000000",45,3,18);
tm(L279,28.1667,29.4333);
reveal(L279,28.1667,29.2333);
var L280=T(S227c,"CAP 37 - An appraiser, again,","An appraiser, again,",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L280,"#000000",45,3,18);
tm(L280,29.4333,30.1);
reveal(L280,29.4333,29.9333);
var L281=T(S227c,"CAP 38 - is someone who comes","is someone who comes",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L281,"#000000",45,3,18);
tm(L281,30.1,30.6667);
reveal(L281,30.1,30.5667);
var L282=T(S227c,"CAP 39 - on behalf of a bank","on behalf of a bank",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L282,"#000000",45,3,18);
tm(L282,30.6667,31.6333);
reveal(L282,30.6667,31.5667);
hilite(L282,[4],"#F3A468");
var L283=T(S227c,"CAP 40 - and really is","and really is",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L283,"#000000",45,3,18);
tm(L283,31.6333,32.1667);
reveal(L283,31.6333,32.1333);

/* -------------------- S09 NEARBY HOMES (full screen)  23.80 - 25.68 -------------------- */
var S284=SCENE("S09 - Nearby homes (full screen)",23.8,25.6667); var S284c=S284.c;
var L285=footLayer(S284c,"VOICE 7",23.8,25.5667,20.9,23.14,true);
var L286=footLayer(S284c,"Footage 7 - seen behind the fade (video)",25.4667,25.5667,20.9,23.14,false);
var G287=G(S284c,"S09 - Map graphics",23.8,25.6667,540,960); var G287c=G287.c, G287L=G287.L;
var L288=R(G287c,"BG",540.0,960.0,1080,1920,0,"#1C120C",100,null,0,100,0);
var L289=E(G287c,"BG glow",540,330,1100,"#C8763A",24,null,0,100,null,null);
blurProp(L289).setValue(320);
var G290=G(G287c,"S09 - Title",23.8333,25.6667,null,null); var G290c=G290.c, G290L=G290.L;
var L291=T(G290c,"Compared to","Compared to",F.i500,38,"#F6EADF",540,236.81,"c",0);
pOp(L291).setValue(75);
var L292=T(G290c,"NEARBY HOMES","NEARBY HOMES",F.arc,100,"#F6EADF",540,341.4,"c",-1);
kXY(G290L,23.8333,0,24,24.1333,0,0,"e");
kO(G290L,23.8333,0,24.0,100,"o");
var L293=R(G287c,"Map panel",540.0,870.0,900,860,44,"#FFECDC",5,"#FFECDC",1.5,10,0);
var L294=P(G287c,"Map streets",540,870,[[[[-430.0, -180.0], [430.0, -180.0]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[-430.0, 170.0], [430.0, 170.0]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[-230.0, -410.0], [-230.0, 410.0]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[230.0, -410.0], [230.0, 410.0]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[-410.0, 400.0], [420.0, -360.0]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false]],"#FFECDC",14,10,null,null,0,null,null);
var L295=P(G287c,"Connector 1",540,870,[[[[0.0, 0.0], [-240.0, -230.0]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false]],"#F6EADF",4,35,null,null,1,null,null);
tm(L295,24.4,null);
kTrim(L295,24.4,0,24.7,1,"e");
var L296=P(G287c,"Connector 2",540,870,[[[[0.0, 0.0], [260.0, -250.0]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false]],"#F6EADF",4,35,null,null,1,null,null);
tm(L296,24.5333,null);
kTrim(L296,24.5333,0,24.8333,1,"e");
var L297=P(G287c,"Connector 3",540,870,[[[[0.0, 0.0], [230.0, 260.0]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false]],"#F6EADF",4,35,null,null,1,null,null);
tm(L297,24.6333,null);
kTrim(L297,24.6333,0,24.9333,1,"e");
var L298=E(G287c,"Neighborhood ring",540,870,680,null,100,"#EFA872",5,60,4,16);
tm(L298,25.1,null);
kS(L298,25.1,82,25.4667,100,"e");
kO(L298,25.1,0,25.3,100,"o");
var G299=G(G287c,"S09 - Your home pin",23.9667,25.6667,540,900); var G299c=G299.c, G299L=G299.L;
var L300=E(G299c,"Pin",540,870,140,"#D98545",100,null,0,100,null,null);
halo(L300,156,"#E9914E",22);
var L301=P(G299c,"House",540,870,[[[[-28.5, -3.17], [0.0, -26.92], [28.5, -3.17]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false], [[[-20.58, -8.55], [-20.58, 26.92], [20.58, 26.92], [20.58, -8.55]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false], [[[-6.33, 26.92], [-6.33, 9.5], [6.33, 9.5], [6.33, 26.92]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false]],"#FFFFFF",7.28,100,null,null,0);
var L302=R(G299c,"Price pill",540.0,982.0,170,52,26,"#F6EADF",100,null,0,100,0);
var L303=T(G299c,"$425K","$425K",F.i800,28,"#2B1C14",540,992.18,"c",0);
glow(G299L);
popIn(G299L,23.9667,0.3,0);
var G304=G(G287c,"S09 - Nearby home 1",24.4333,25.6667,300,680); var G304c=G304.c, G304L=G304.L;
var L305=E(G304c,"Pin",300,640,90,"#55626F",100,null,0,100,null,null);
halo(L305,102,"#AEB9C4",18);
var L306=P(G304c,"House",300,640,[[[[-18.0, -2.0], [0.0, -17.0], [18.0, -2.0]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false], [[[-13.0, -5.4], [-13.0, 17.0], [13.0, 17.0], [13.0, -5.4]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false], [[[-4.0, 17.0], [-4.0, 6.0], [4.0, 6.0], [4.0, 17.0]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false]],"#FFFFFF",4.8,100,null,null,0);
var L307=R(G304c,"Price pill",300.0,722.0,150,46,23,"#F6EADF",14,null,0,100,0);
var L308=T(G304c,"Price","$418K",F.i700,24,"#F6EADF",300,730.73,"c",0);
popIn(G304L,24.4333,0.26,0);
var G309=G(G287c,"S09 - Nearby home 2",24.5667,25.6667,800,660); var G309c=G309.c, G309L=G309.L;
var L310=E(G309c,"Pin",800,620,90,"#55626F",100,null,0,100,null,null);
halo(L310,102,"#AEB9C4",18);
var L311=P(G309c,"House",800,620,[[[[-18.0, -2.0], [0.0, -17.0], [18.0, -2.0]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false], [[[-13.0, -5.4], [-13.0, 17.0], [13.0, 17.0], [13.0, -5.4]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false], [[[-4.0, 17.0], [-4.0, 6.0], [4.0, 6.0], [4.0, 17.0]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false]],"#FFFFFF",4.8,100,null,null,0);
var L312=R(G309c,"Price pill",800.0,702.0,150,46,23,"#F6EADF",14,null,0,100,0);
var L313=T(G309c,"Price","$431K",F.i700,24,"#F6EADF",800,710.73,"c",0);
popIn(G309L,24.5667,0.26,0);
var G314=G(G287c,"S09 - Nearby home 3",24.6667,25.6667,770,1170); var G314c=G314.c, G314L=G314.L;
var L315=E(G314c,"Pin",770,1130,90,"#55626F",100,null,0,100,null,null);
halo(L315,102,"#AEB9C4",18);
var L316=P(G314c,"House",770,1130,[[[[-18.0, -2.0], [0.0, -17.0], [18.0, -2.0]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false], [[[-13.0, -5.4], [-13.0, 17.0], [13.0, 17.0], [13.0, -5.4]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false], [[[-4.0, 17.0], [-4.0, 6.0], [4.0, 6.0], [4.0, 17.0]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false]],"#FFFFFF",4.8,100,null,null,0);
var L317=R(G314c,"Price pill",770.0,1212.0,150,46,23,"#F6EADF",14,null,0,100,0);
var L318=T(G314c,"Price","$426K",F.i700,24,"#F6EADF",770,1220.73,"c",0);
popIn(G314L,24.6667,0.26,0);
var G319=G(G287c,"S09 - Neighborhood average",24.9333,25.6667,null,null); var G319c=G319.c, G319L=G319.L;
var L320=R(G319c,"Card",540.0,1415.0,900,150,40,"#FFECDC",7,"#FFECDC",1.5,11,0);
var L321=T(G319c,"NEIGHBORHOOD AVERAGE","NEIGHBORHOOD AVERAGE",F.i700,24,"#F6EADF",134,1397.25,"l",2.5);
pOp(L321).setValue(60);
var L322=T(G319c,"3 comparable homes","3 comparable homes",F.i600,32,"#F6EADF",134,1443.0,"l",0);
var L323=T(G319c,"$425K","$425K",F.arc,72,"#EFA872",946,1443.22,"r",0);
kXY(G319L,24.9333,0,40,25.2333,0,0,"e");
kO(G319L,24.9333,0,25.1,100,"o");
kS(G287L,23.8,108,24.1667,100,"e");
kO(G287L,25.4667,100,25.6667,0,"o");
kXY(G287L,25.4667,0,0,25.6667,0,-140,"o");
kB(G287L,25.4667,0,25.6667,12,"lin");
var L324=T(S284c,"CAP 30 - when compared to","when compared to",F.i600,58,"#FFFFFF",540,1694.46,"c",-0.5);
dshadow(L324,"#000000",45,3,18);
tm(L324,23.8,24.4333);
reveal(L324,23.8,24.3667);
var L325=T(S284c,"CAP 31 - other homes","other homes",F.i600,58,"#FFFFFF",540,1694.46,"c",-0.5);
dshadow(L325,"#000000",45,3,18);
tm(L325,24.4333,24.9333);
reveal(L325,24.4333,24.7667);
var L326=T(S284c,"CAP 32 - in that neighborhood.","in that neighborhood.",F.i600,58,"#FFFFFF",540,1694.46,"c",-0.5);
dshadow(L326,"#000000",45,3,18);
tm(L326,24.9333,25.6);
reveal(L326,24.9333,25.3);

/* ---------------- finish ---------------- */
cMain.openInViewer();
var msg = "Done! Built 'Inspection vs Appraisal - MAIN' (10 scene precomps).\n\n";
msg += GLOW_FOUND ? ("Glow effect used: " + GLOW_FOUND + " (effect opacity 60%).\n") : "Deep Glow 2 was not found - the built-in Glow was used instead.\n";
if (ROT) msg += "Footage was stored sideways - footage layers rotated 90 degrees.\n";
if (WARN.length) msg += "\n" + WARN.join("\n");
alert(msg);
app.endUndoGroup();
})();
