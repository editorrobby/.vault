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
var fPre  = proj.items.addFolder("02 Precomps");
var fFoot = proj.items.addFolder("03 Footage");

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
function mkComp(name, folder){ var c = proj.items.addComp(name, W, H, 1, DUR, FPS); c.parentFolder = folder; c.bgColor = [0,0,0]; return c; }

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
function kO(L,t0,v0,t1,v1,e){ key2(pOp(L), t0, v0, t1, v1, e || "o"); }
function kXY(L,t0,dx0,dy0,t1,dx1,dy1,e){ var b = BP[kid(L)]; key2(pPos(L), t0, vec(b,b[0]+dx0,b[1]+dy0), t1, vec(b,b[0]+dx1,b[1]+dy1), e); }
function kPA(L,t0,p0,t1,p1,e){ var b = BP[kid(L)]; key2(pPos(L), t0, vec(b,p0[0],p0[1]), t1, vec(b,p1[0],p1[1]), e); }
function kS(L,t0,s0,t1,s1,e){ var b = BS[kid(L)], v = pSc(L).value; key2(pSc(L), t0, vec(v,b*s0/100,b*s0/100), t1, vec(v,b*s1/100,b*s1/100), e); }
function kSX(L,t0,s0,t1,s1,e){ var b = BS[kid(L)], v = pSc(L).value; key2(pSc(L), t0, vec(v,b*s0/100,b), t1, vec(v,b*s1/100,b), e); }
/* 2-key move along a curve (spatial bezier tangents) */
function pathMove(L,t0,p0,t1,p1,outT,inT,e){ var b = BP[kid(L)], z = (b.length == 3) ? [0,0,0] : [0,0];
  var k = key2(pPos(L), t0, vec(b,p0[0],p0[1]), t1, vec(b,p1[0],p1[1]), e), p = pPos(L);
  p.setSpatialTangentsAtKey(k[0], z, vec(b,outT[0],outT[1])); p.setSpatialTangentsAtKey(k[1], vec(b,inT[0],inT[1]), z); }
function kR(L,t0,r0,t1,r1,e){ key2(pRot(L), t0, r0, t1, r1, e); }
function blurProp(L){
  var fx = L.property("ADBE Effect Parade"), ef = fx.property("Blur");
  if (!ef) { ef = fx.addProperty("ADBE Gaussian Blur 2"); ef.name = "Blur"; }
  return L.property("ADBE Effect Parade").property("Blur").property("ADBE Gaussian Blur 2-0001");
}
function kB(L,t0,b0,t1,b1,e){ key2(blurProp(L), t0, b0*2, t1, b1*2, e); }
function vgroup(L){ return L.property("ADBE Root Vectors Group").property(1).property("ADBE Vectors Group"); }
function kTrim(L,t0,v0,t1,v1,e){ key2(vgroup(L).property("ADBE Vector Filter - Trim").property("ADBE Vector Trim End"), t0, v0*100, t1, v1*100, e); }
function kSize(L,t0,s0,t1,s1,e){ key2(vgroup(L).property("ADBE Vector Shape - Rect").property("ADBE Vector Rect Size"), t0, s0, t1, s1, e); }
function kRound(L,t0,r0,t1,r1,e){ key2(vgroup(L).property("ADBE Vector Shape - Rect").property("ADBE Vector Rect Roundness"), t0, r0, t1, r1, e); }
function kFill(L,t0,c0,o0,t1,c1,o1,e){ var f = vgroup(L).property("ADBE Vector Graphic - Fill");
  key2(f.property("ADBE Vector Fill Color"), t0, hex(c0), t1, hex(c1), e);
  key2(vgroup(L).property("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Opacity"), t0, o0, t1, o1, e); }
function tm(L, a, b){ L.inPoint = snap(a); L.outPoint = Math.min(snap(b), DUR); }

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
  key2(S.property("ADBE Text Percent Start"), t0, 0, t1, 100, "o");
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
  key2(L.property("ADBE Effect Parade").property("Value").property("ADBE Slider Control-0001"), t0, v0, t1, v1, "e");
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

/* ---------------- groups (precomps, full frame so coordinates match MAIN) ---------------- */
function G(parent, name, cx, cy){
  var c = mkComp(name, fPre), L = parent.layers.add(c); L.name = name;
  if (cx != null) { TR(L,"ADBE Anchor Point").setValue([cx,cy]); pPos(L).setValue([cx,cy]); }
  setBase(L); return { c:c, L:L };
}

/* ---------------- footage ---------------- */
function footLayer(comp, name, tin, tout, src){
  var L = comp.layers.add(foot); L.name = name; L.audioEnabled = false;
  if (ROT) { TR(L,"ADBE Anchor Point").setValue([UPH*0.359375, UPW*0.5]); pRot(L).setValue(90); }
  else     { TR(L,"ADBE Anchor Point").setValue([UPW*0.5, UPH*0.359375]); }
  pPos(L).setValue([540, 690]); pSc(L).setValue([FOOT_S, FOOT_S]);
  L.startTime = snap(tin) - src; L.inPoint = snap(tin); L.outPoint = Math.min(snap(tout), L.startTime + foot.duration, DUR); setBase(L); return L;
}

/* ============================================================================
                                     BUILD
   ============================================================================ */
var cMain = mkComp("Inspection vs Appraisal - MAIN", fMain);

/* -------------------- FOOTAGE (split on the trimmed pauses) + VOICE -------------------- */
var vc=mkComp("VOICE (trimmed audio)",fPre); var vo=0, VS=[[0, 2.44], [2.62, 7.44], [7.66, 11.68], [12.96, 15.82], [16.38, 27.82], [28.0, 35.5]];
for(var i=0;i<VS.length;i++){var a=vc.layers.add(foot); a.name="Voice part "+(i+1); a.enabled=false; a.startTime=vo-VS[i][0]; a.inPoint=vo; a.outPoint=vo+(VS[i][1]-VS[i][0]); vo+=VS[i][1]-VS[i][0];}
var L1=footLayer(cMain,"Footage 1",0.0,2.4333,0);
kS(L1,0.0,112,2.4333,104,"io");
var L2=footLayer(cMain,"Footage 2",2.4333,7.2667,2.62);
kS(L2,2.4333,100,7.2667,104,"io");
var L3=footLayer(cMain,"Footage 3",7.2667,11.2667,7.66);
kS(L3,7.2667,116,11.2667,120,"io");
var L4=footLayer(cMain,"Footage 4",11.2667,14.1333,12.96);
var L5=footLayer(cMain,"Footage 5",14.1333,18.4667,16.38);
kS(L5,14.1333,121,14.6333,100,"e");
var L6=footLayer(cMain,"Footage 6",18.4667,20.9,20.7);
kS(L6,18.4667,114,20.9,117,"io");
var L7=footLayer(cMain,"Footage 7",20.9,25.5667,23.14);
kS(L7,20.9,104,25.5667,108,"io");
var L8=footLayer(cMain,"Footage 8",25.5667,29.4333,28.0);
kS(L8,25.5667,118,26.0667,100,"e");
var L9=footLayer(cMain,"Footage 9",29.4333,33.1,31.86);
kS(L9,29.4333,108,33.1,114,"io");
var VL=cMain.layers.add(vc); VL.name="VOICE (your audio - 1 layer)"; VL.enabled=false;

/* -------------------- HOOK 0 - 2.44 -------------------- */
var L10=T(cMain,"Hook - What's the difference between","What's the difference between",F.i600,58,"#FFFFFF",540,1039.46,"c",-0.5);
dshadow(L10,"#000000",45,3,18);
tm(L10,0.0,2.4333);
reveal(L10,0.0,0.6333);
fadeOut(L10,2.2333,0.2,-30);
var L11=T(cMain,"Hook - home","home",F.i500,46,"#F2EAE2",540,1116.56,"c",0);
dshadow(L11,"#000000",45,3,16);
centerAnchor(L11);
tm(L11,0.9333,2.4333);
blurIn(L11,0.9333,0.25);
fadeOut(L11,2.2333,0.2,-30);
var L12=T(cMain,"Hook - INSPECTION","INSPECTION",F.arc,124,"#E9914E",540,1231.42,"c",-1);
dshadow(L12,"#000000",35,8,30);
glow(L12);
centerAnchor(L12);
tm(L12,1.1333,2.4333);
blurIn(L12,1.1333,0.32);
kXY(L12,2.2333,0,0,2.4333,-1150,0,"e");
kB(L12,2.2333,0,2.4333,18,"lin");
var G13=G(cMain,"Hook - vs pill",540,1296); var G13c=G13.c, G13L=G13.L;
var L14=R(G13c,"vs outline",540.0,1296.0,97.5,53.5,27,null,100,"#FFF8F0",2.5,85,0);
var L15=T(G13c,"vs","vs",F.i700,32,"#FFFFFF",540,1304.64,"c",0);
dshadow(L15,"#000000",40,2,10);
tm(G13L,1.5333,2.4333);
popIn(G13L,1.5333,0.24,0);
kS(G13L,2.2333,100,2.4,0,"o");
var L16=T(cMain,"Hook - APPRAISAL","APPRAISAL",F.arc,124,"#DCE4EA",540,1441.42,"c",-1);
dshadow(L16,"#000000",40,8,30);
centerAnchor(L16);
tm(L16,2.0,2.4333);
blurIn(L16,2.0,0.3);
kXY(L16,2.2333,0,0,2.4333,1150,0,"e");
kB(L16,2.2333,0,2.4333,18,"lin");

/* -------------------- CARD A  (offer -> inspector -> grows to full screen) -------------------- */
var L17=R(cMain,"Card A - background (morphs to full screen)",540.0,1535.0,880,270,48,"#F8F3EE",95,null,0,100,0);
dshadow(L17,"#1E0E06",38,30,70);
tm(L17,2.7,10.4333);
slideUp(L17,2.7,0.38,110);
kPA(L17,9.9667,[540,1535],10.4,[540,960],"e"); kSize(L17,9.9667,[880,270],10.4,[1080,1920],"e"); kRound(L17,9.9667,48,10.4,0,"e"); kFill(L17,9.9667,"#F8F3EE",95,10.3,"#24170F",100,"e");
var G18=G(cMain,"Card A - Offer content",null,null); var G18c=G18.c, G18L=G18.L;
var L19=R(G18c,"House tile",210.0,1510.0,140,140,36,"#D07E40",100,null,0,100,0);
dshadow(L19,"#A75727",35,10,24);
var L20=P(G18c,"House icon",210,1510,[[[[-28.5, -3.17], [0.0, -26.92], [28.5, -3.17]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false], [[[-20.58, -8.55], [-20.58, 26.92], [20.58, 26.92], [20.58, -8.55]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false], [[[-6.33, 26.92], [-6.33, 9.5], [6.33, 9.5], [6.33, 26.92]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false]],"#FFFFFF",6.97,100,null,null,0);
var L21=T(G18c,"Label - PURCHASE AGREEMENT","PURCHASE AGREEMENT",F.i700,24,"#8E7D73",312,1475.25,"l",2.5);
var L22=T(G18c,"Title - Under agreement","Under agreement",F.i700,50,"#2B1C14",310,1534.44,"l",-1);
tm(L22,2.7,4.6333);
fadeOut(L22,4.4333,0.18,-26);
var L23=T(G18c,"Title - Offer accepted","Offer accepted",F.i700,50,"#2B1C14",310,1534.44,"l",-1);
tm(L23,4.4333,33.1);
kXY(L23,4.4333,0,30,4.7,0,0,"e");
kO(L23,4.4333,0,4.6333,100,"o");
var G24=G(G18c,"Offer - Pending pill",861,1474); var G24c=G24.c, G24L=G24.L;
var L25=R(G24c,"Pill",861.0,1474.0,170,52,26,"#E8DFD7",100,null,0,100,0);
var L26=T(G24c,"Pending","Pending",F.i600,26,"#8E7D73",861,1481.15,"c",0);
tm(G24L,2.7,4.6);
kS(G24L,4.3667,100,4.5667,0,"o");
var G27=G(G18c,"Offer - Accepted pill",851,1474); var G27c=G27.c, G27L=G27.L;
var L28=R(G27c,"Pill",851.0,1474.0,190,52,26,"#D07E40",100,null,0,100,0);
var L29=P(G27c,"Check",790,1474,[[[[-6.42, 0.46], [-1.83, 4.58], [6.42, -4.12]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false]],"#FFFFFF",3.12,100,null,null,0);
var L30=T(G27c,"Accepted","Accepted",F.i700,26,"#FFFFFF",810,1483.46,"l",0);
iconText(L29,22,L30,10,851);
tm(G27L,4.4667,33.1);
popIn(G27L,4.4667,0.26,0);
var L31=R(G18c,"Tracker - line",540.0,1598.0,740,6,3,"#E3D8CF",100,null,0,100,0);
var L32=R(G18c,"Tracker - progress",170,1598.0,740,6,3,"#D07E40",100,null,0,100,370.0);
kSX(L32,3.0,0,3.4,4,"e");
kSX(L32,4.4667,4,4.8667,50,"e");
kSX(L32,6.7667,50,7.1333,100,"e");
var L33=E(G18c,"Tracker - dot 1 (grey)",170,1598,24,"#D9CCC1",100,null,0,100,null,null);
var L34=E(G18c,"Tracker - dot 2 (grey)",540,1598,24,"#D9CCC1",100,null,0,100,null,null);
var L35=E(G18c,"Tracker - dot 3 (grey)",910,1598,24,"#D9CCC1",100,null,0,100,null,null);
var L36=E(G18c,"Tracker - dot 1 (done)",170,1598,28,"#C8763A",100,null,0,100,null,null);
halo(L36,40,"#C8763A",20);
tm(L36,3.0,33.1);
popIn(L36,3.0,0.22,0);
var L37=E(G18c,"Tracker - dot 2 (done)",540,1598,28,"#C8763A",100,null,0,100,null,null);
halo(L37,40,"#C8763A",20);
tm(L37,4.7,33.1);
popIn(L37,4.7,0.22,0);
var L38=E(G18c,"Tracker - dot 3 (done)",910,1598,28,"#C8763A",100,null,0,100,null,null);
halo(L38,40,"#C8763A",20);
tm(L38,7.0333,33.1);
popIn(L38,7.0333,0.22,0);
glow(L38);
var L39=T(G18c,"Tracker label - Offer","Offer",F.i600,22,"#8E7D73",170,1643.31,"c",0);
var L40=T(G18c,"Tracker label - Accepted","Accepted",F.i600,22,"#8E7D73",540,1643.31,"c",0);
var L41=T(G18c,"Tracker label - Inspection","Inspection",F.i600,22,"#8E7D73",910,1643.31,"c",0);
tm(G18L,2.7,7.3);
slideUp(G18L,2.7,0.38,110);
fadeOut(G18L,7.1333,0.14,-24);
var G42=G(cMain,"Card A - Accepted check badge",952,1396); var G42c=G42.c, G42L=G42.L;
var L43=E(G42c,"Badge",952,1396,92,"#D98545",100,null,0,100,null,null);
dshadow(L43,"#78320A",35,10,24);
var L44=P(G42c,"Badge check",952,1396,[[[[-14.0, 1.0], [-4.0, 10.0], [14.0, -9.0]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false]],"#FFFFFF",6.4,100,null,null,1);
kTrim(L44,4.6333,0,4.9,1,"e");
glow(G42L);
tm(G42L,4.5,7.2);
popIn(G42L,4.5,0.3,0);
kR(G42L,4.5,-40,4.8,0,"e");
fadeOut(G42L,7.0333,0.14,0);
var G45=G(cMain,"Card A - Inspector content",null,null); var G45c=G45.c, G45L=G45.L;
var L46=E(G45c,"Avatar",210,1510,134,"#F1E3D6",100,"#D98A4E",6,100,null,null);
var L47=P(G45c,"Avatar person",210,1510,[[[[-13.0, -13.0], [-10.52, -5.36], [-4.02, -0.64], [4.02, -0.64], [10.52, -5.36], [13.0, -13.0], [10.52, -20.64], [4.02, -25.36], [-4.02, -25.36], [-10.52, -20.64], [-13.0, -13.0]], [[0, 0], [-1.61, -2.22], [-2.61, -0.84], [-2.61, 0.85], [-1.62, 2.22], [0.0, 2.74], [1.61, 2.22], [2.61, 0.84], [2.61, -0.85], [1.62, -2.22], [0.0, -2.74]], [[0.0, 2.74], [1.62, 2.22], [2.61, 0.85], [2.61, -0.84], [1.61, -2.22], [0.0, -2.74], [-1.62, -2.22], [-2.61, -0.85], [-2.61, 0.84], [-1.61, 2.22], [0, 0]], false], [[[-26.0, 29.25], [0.0, 6.5], [26.0, 29.25]], [[0, 0], [-14.62, 0.0], [0.0, -14.63]], [[0.0, -14.63], [14.62, 0.0], [0, 0]], false]],"#B8662F",7.15,100,null,null,0);
var L48=T(G45c,"Label - HIRED BY YOU","HIRED BY YOU",F.i700,24,"#8E7D73",312,1475.25,"l",2.5);
var L49=T(G45c,"Title - Home Inspector","Home Inspector",F.i700,50,"#2B1C14",310,1534.44,"l",-1);
var L50=T(G45c,"Sub - Checks every system","Checks every system in the house",F.i500,30,"#8E7D73",312,1589.06,"l",0);
var G51=G(G45c,"Inspector - Hired pill",858,1474); var G51c=G51.c, G51L=G51.L;
var L52=R(G51c,"Pill",858.0,1474.0,176,52,26,"#D07E40",100,null,0,100,0);
var L53=P(G51c,"Check",820,1474,[[[[-6.42, 0.46], [-1.83, 4.58], [6.42, -4.12]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false]],"#FFFFFF",3.12,100,null,null,0);
var L54=T(G51c,"Hired","Hired",F.i700,26,"#FFFFFF",840,1483.46,"l",0);
iconText(L53,22,L54,10,858);
tm(G51L,8.4333,33.1);
popIn(G51L,8.4333,0.26,0);
tm(G45L,7.2667,10.1333);
kXY(G45L,7.2667,0,34,7.6,0,0,"e");
kO(G45L,7.2667,0,7.4667,100,"o");
fadeOut(G45L,9.9333,0.16,0);

/* -------------------- FS1 - INSPECTION CHECKLIST (full screen) -------------------- */
var G55=G(cMain,"FS1 - Inspection checklist (full screen)",540,960); var G55c=G55.c, G55L=G55.L;
var L56=R(G55c,"BG",540.0,960.0,1080,1920,0,"#1C120C",100,null,0,100,0);
var L57=E(G55c,"BG glow",540,330,1100,"#C8763A",24,null,0,100,null,null);
blurProp(L57).setValue(320);
var G58=G(G55c,"FS1 - Title pill",540,201); var G58c=G58.c, G58L=G58.L;
var L59=T(G58c,"HOME INSPECTION","HOME INSPECTION",F.i700,28,"#EFA872",540,211.19,"c",4);
(function(){var w=textW(L59)+60; R(G58c,"Pill outline",540,201,w,60,30,null,100,"#E9A46F",2,55);})();
tm(G58L,10.4,33.1);
kXY(G58L,10.4,0,-24,10.7333,0,0,"e");
kO(G58L,10.4,0,10.6,100,"o");
var L60=P(G55c,"House - walls & roof",540,505,[[[[-230.0, -10.0], [0.0, -195.0], [230.0, -10.0]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false], [[[-175.0, -55.0], [-175.0, 205.0], [175.0, 205.0], [175.0, -55.0]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false]],"#F3E6DA",12,100,null,null,1,null,null);
kTrim(L60,10.4,0,11.1,1,"e");
var L61=P(G55c,"House - door",540,505,[[[[-40.0, 205.0], [-40.0, 95.0], [40.0, 95.0], [40.0, 205.0]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false]],"#F3E6DA",10,100,null,null,1,null,null);
kTrim(L61,10.8667,0,11.2,1,"e");
var L62=P(G55c,"House - window L",540,505,[[[[-130.0, 15.0], [-60.0, 15.0], [-60.0, 75.0], [-130.0, 75.0]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], true]],"#F3E6DA",9,100,null,null,1,null,null);
kTrim(L62,10.9667,0,11.3,1,"e");
var L63=P(G55c,"House - window R",540,505,[[[[60.0, 15.0], [130.0, 15.0], [130.0, 75.0], [60.0, 75.0]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], true]],"#F3E6DA",9,100,null,null,1,null,null);
kTrim(L63,11.0333,0,11.3667,1,"e");
var L64=P(G55c,"House - copper glow (functioning)",540,505,[[[[-230.0, -10.0], [0.0, -195.0], [230.0, -10.0]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false], [[[-175.0, -55.0], [-175.0, 205.0], [175.0, 205.0], [175.0, -55.0]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false], [[[-40.0, 205.0], [-40.0, 95.0], [40.0, 95.0], [40.0, 205.0]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false], [[[-130.0, 15.0], [-60.0, 15.0], [-60.0, 75.0], [-130.0, 75.0]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], true], [[[60.0, 15.0], [130.0, 15.0], [130.0, 75.0], [60.0, 75.0]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], true]],"#EE9A58",11,100,null,null,0,null,null);
glow(L64);
tm(L64,13.5667,14.3667);
kO(L64,13.5667,0,13.9667,100,"o");
var L65=R(G55c,"Checklist card",540.0,1100.0,900,600,44,"#FFECDC",6,"#FFECDC",1.5,11,0);
tm(L65,10.4333,33.1);
kXY(L65,10.4333,0,50,10.8,0,0,"e");
kO(L65,10.4333,0,10.6333,100,"o");
var G66=G(G55c,"FS1 - Row 1 Heating",null,null); var G66c=G66.c, G66L=G66.L;
var L67=E(G66c,"Icon circle",168,882,76,"#E08A45",16,null,0,100,null,null);
var L68=P(G66c,"Icon Heating",168,882,[[[[0.0, -15.83], [8.33, 2.5], [6.74, 7.4], [2.58, 10.43], [-2.58, 10.43], [-6.74, 7.4], [-8.33, 2.5], [-4.17, -5.83], [0.0, -0.83]], [[-1.0, 5.0], [0.0, -8.33], [1.04, -1.43], [1.67, -0.55], [1.68, 0.54], [1.03, 1.42], [0.0, 1.76], [-1.66, 1.66], [-2.17, -0.67]], [[1.67, 5.83], [0.0, 1.76], [-1.03, 1.42], [-1.68, 0.54], [-1.67, -0.55], [-1.04, -1.43], [0.0, -4.17], [0.5, 2.83], [0.0, -5.0]], true]],"#EFA872",3.67,100,null,null,0);
var L69=T(G66c,"Label Heating","Heating",F.i600,44,"#F6EADF",236,894.62,"l",0);
var L70=E(G66c,"Check ring",902,882,61,null,100,"#FFFFFF",3,22,null,null);
var G71=G(G66c,"FS1 - Row 1 check",902,882); var G71c=G71.c, G71L=G71.L;
var L72=E(G71c,"Check fill",902,882,64,"#D98545",100,null,0,100,null,null);
var L73=P(G71c,"Check",902,882,[[[[-10.5, 0.75], [-3.0, 7.5], [10.5, -6.75]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false]],"#FFFFFF",5.1,100,null,null,1);
kTrim(L73,10.7667,0,11.0333,1,"e");
tm(G71L,10.7333,33.1);
popIn(G71L,10.7333,0.24,0);
tm(G66L,10.4333,33.1);
kXY(G66L,10.4333,-40,0,10.7667,0,0,"e");
kO(G66L,10.4333,0,10.6333,100,"o");
var G74=G(G55c,"FS1 - Row 2 Cooling",null,null); var G74c=G74.c, G74L=G74.L;
var L75=R(G74c,"Divider",540.0,936.75,820,1.5,0,"#FFECDC",7,null,0,100,0);
var L76=E(G74c,"Icon circle",168,994,76,"#E08A45",16,null,0,100,null,null);
var L77=P(G74c,"Icon Cooling",168,994,[[[[0.0, -15.83], [0.0, 15.83]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[-13.67, -8.0], [13.67, 8.0]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[-13.67, 8.0], [13.67, -8.0]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[-4.17, -13.67], [0.0, -9.67], [4.17, -13.67]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false], [[[-4.17, 13.67], [0.0, 9.67], [4.17, 13.67]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false]],"#EFA872",3.67,100,null,null,0);
var L78=T(G74c,"Label Cooling","Cooling",F.i600,44,"#F6EADF",236,1006.62,"l",0);
var L79=E(G74c,"Check ring",902,994,61,null,100,"#FFFFFF",3,22,null,null);
var G80=G(G74c,"FS1 - Row 2 check",902,994); var G80c=G80.c, G80L=G80.L;
var L81=E(G80c,"Check fill",902,994,64,"#D98545",100,null,0,100,null,null);
var L82=P(G80c,"Check",902,994,[[[[-10.5, 0.75], [-3.0, 7.5], [10.5, -6.75]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false]],"#FFFFFF",5.1,100,null,null,1);
kTrim(L82,11.1667,0,11.4333,1,"e");
tm(G80L,11.1333,33.1);
popIn(G80L,11.1333,0.24,0);
tm(G74L,10.8667,33.1);
kXY(G74L,10.8667,-40,0,11.1667,0,0,"e");
kO(G74L,10.8667,0,11.0667,100,"o");
var G83=G(G55c,"FS1 - Row 3 Plumbing",null,null); var G83c=G83.c, G83L=G83.L;
var L84=R(G83c,"Divider",540.0,1048.75,820,1.5,0,"#FFECDC",7,null,0,100,0);
var L85=E(G83c,"Icon circle",168,1106,76,"#E08A45",16,null,0,100,null,null);
var L86=P(G83c,"Icon Plumbing",168,1106,[[[[0.0, -15.0], [-10.83, 4.67], [-8.76, 11.03], [-3.35, 14.97], [3.35, 14.97], [8.76, 11.03], [10.83, 4.67]], [[0.0, 0.0], [0.0, -7.17], [-1.35, -1.85], [-2.17, -0.71], [-2.18, 0.71], [-1.34, 1.85], [0.0, 2.28]], [[0.0, 0.0], [0.0, 2.28], [1.34, 1.85], [2.18, 0.71], [2.17, -0.71], [1.35, -1.85], [0.0, -7.17]], true]],"#EFA872",3.67,100,null,null,0);
var L87=T(G83c,"Label Plumbing","Plumbing",F.i600,44,"#F6EADF",236,1118.62,"l",0);
var L88=E(G83c,"Check ring",902,1106,61,null,100,"#FFFFFF",3,22,null,null);
var G89=G(G83c,"FS1 - Row 3 check",902,1106); var G89c=G89.c, G89L=G89.L;
var L90=E(G89c,"Check fill",902,1106,64,"#D98545",100,null,0,100,null,null);
var L91=P(G89c,"Check",902,1106,[[[[-10.5, 0.75], [-3.0, 7.5], [10.5, -6.75]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false]],"#FFFFFF",5.1,100,null,null,1);
kTrim(L91,11.8333,0,12.0667,1,"e");
tm(G89L,11.7667,33.1);
popIn(G89L,11.7667,0.24,0);
tm(G83L,11.4,33.1);
kXY(G83L,11.4,-40,0,11.7333,0,0,"e");
kO(G83L,11.4,0,11.6,100,"o");
var G92=G(G55c,"FS1 - Row 4 Electrical",null,null); var G92c=G92.c, G92L=G92.L;
var L93=R(G92c,"Divider",540.0,1160.75,820,1.5,0,"#FFECDC",7,null,0,100,0);
var L94=E(G92c,"Icon circle",168,1218,76,"#E08A45",16,null,0,100,null,null);
var L95=P(G92c,"Icon Electrical",168,1218,[[[[1.67, -15.83], [-12.5, 3.0], [-1.67, 3.0], [-3.33, 15.83], [12.5, -3.67], [1.67, -3.67]], [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0]], true]],"#EFA872",3.67,100,null,null,0);
var L96=T(G92c,"Label Electrical","Electrical",F.i600,44,"#F6EADF",236,1230.62,"l",0);
var L97=E(G92c,"Check ring",902,1218,61,null,100,"#FFFFFF",3,22,null,null);
var G98=G(G92c,"FS1 - Row 4 check",902,1218); var G98c=G98.c, G98L=G98.L;
var L99=E(G98c,"Check fill",902,1218,64,"#D98545",100,null,0,100,null,null);
var L100=P(G98c,"Check",902,1218,[[[[-10.5, 0.75], [-3.0, 7.5], [10.5, -6.75]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false]],"#FFFFFF",5.1,100,null,null,1);
kTrim(L100,11.9667,0,12.2,1,"e");
tm(G98L,11.9,33.1);
popIn(G98L,11.9,0.24,0);
tm(G92L,11.5333,33.1);
kXY(G92L,11.5333,-40,0,11.8333,0,0,"e");
kO(G92L,11.5333,0,11.7333,100,"o");
var G101=G(G55c,"FS1 - Row 5 Roof",null,null); var G101c=G101.c, G101L=G101.L;
var L102=R(G101c,"Divider",540.0,1272.75,820,1.5,0,"#FFECDC",7,null,0,100,0);
var L103=E(G101c,"Icon circle",168,1330,76,"#E08A45",16,null,0,100,null,null);
var L104=P(G101c,"Icon Roof",168,1330,[[[[-15.83, 2.5], [0.0, -11.67], [15.83, 2.5]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false], [[[-10.0, -3.0], [-10.0, -10.83], [-5.0, -10.83], [-5.0, -7.33]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false], [[[-10.0, 1.67], [-10.0, 12.5], [10.0, 12.5], [10.0, 1.67]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false]],"#EFA872",3.67,100,null,null,0);
var L105=T(G101c,"Label Roof","Roof",F.i600,44,"#F6EADF",236,1342.62,"l",0);
var L106=E(G101c,"Check ring",902,1330,61,null,100,"#FFFFFF",3,22,null,null);
var G107=G(G101c,"FS1 - Row 5 check",902,1330); var G107c=G107.c, G107L=G107.L;
var L108=E(G107c,"Check fill",902,1330,64,"#D98545",100,null,0,100,null,null);
var L109=P(G107c,"Check",902,1330,[[[[-10.5, 0.75], [-3.0, 7.5], [10.5, -6.75]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false]],"#FFFFFF",5.1,100,null,null,1);
kTrim(L109,12.1,0,12.3333,1,"e");
tm(G107L,12.0333,33.1);
popIn(G107L,12.0333,0.24,0);
tm(G101L,11.6333,33.1);
kXY(G101L,11.6333,-40,0,11.9667,0,0,"e");
kO(G101L,11.6333,0,11.8333,100,"o");
var G110=G(G55c,"FS1 - Progress",null,null); var G110c=G110.c, G110L=G110.L;
var L111=T(G110c,"Systems functioning","Systems functioning",F.i600,32,"#F6EADF",110,1471.0,"l",0);
pOp(L111).setValue(75);
var L112=T(G110c,"Percent (slider)","0%",F.arc,44,"#EFA872",970,1470.63,"r",0);
counter(L112,12.8667,0,13.9,100,'Math.round(effect("Value")(1))+"%"');
var L113=R(G110c,"Bar track",540.0,1508.0,860,16,8,"#FFFFFF",10,null,0,100,0);
var L114=R(G110c,"Bar fill",110,1508.0,860,16,8,"#D98545",100,null,0,100,430.0);
glow(L114);
kSX(L114,12.8667,0,13.9,100,"e");
tm(G110L,12.6333,33.1);
kXY(G110L,12.6333,0,30,12.9333,0,0,"e");
kO(G110L,12.6333,0,12.8333,100,"o");
tm(G55L,10.3333,14.3667);
kS(G55L,14.0333,100,14.3667,140,"e");
kO(G55L,14.0667,100,14.3667,0,"o");
kB(G55L,14.0333,0,14.3667,16,"lin");

/* -------------------- CARD B - PRIVATE REPORT -------------------- */
var G115=G(cMain,"Card B - Private report",null,null); var G115c=G115.c, G115L=G115.L;
var L116=R(G115c,"Card",540.0,1530.0,880,340,48,"#F8F3EE",95,null,0,100,0);
dshadow(L116,"#1E0E06",38,30,70);
var L117=R(G115c,"Doc tile",202.0,1460.0,124,124,32,"#D07E40",100,null,0,100,0);
dshadow(L117,"#A75727",35,10,24);
var L118=P(G115c,"Doc icon",202,1460,[[[[-16.5, -26.12], [5.5, -26.12], [17.88, -13.75], [17.88, 26.12], [-16.5, 26.12]], [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]], true], [[[5.5, -26.12], [5.5, -13.75], [17.88, -13.75]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false], [[[-8.25, 0.0], [9.62, 0.0]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[-8.25, 11.0], [9.62, 11.0]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false]],"#FFFFFF",5.78,100,null,null,0);
var L119=T(G115c,"Label - YOUR REPORT","YOUR REPORT",F.i700,24,"#8E7D73",294,1433.25,"l",2.5);
var L120=T(G115c,"Title - Inspection Report","Inspection Report",F.i700,48,"#2B1C14",292,1488.5,"l",-1);
var G121=G(G115c,"Report - Private pill",847,1431); var G121c=G121.c, G121L=G121.L;
var L122=R(G121c,"Pill",847.0,1431.0,190,54,27,"#2B1C14",100,null,0,100,0);
var L123=P(G121c,"Lock",800,1431,[[[[-4.88, -1.08], [4.88, -1.08], [6.23, -0.72], [7.22, 0.27], [7.58, 1.62], [7.58, 7.04], [7.22, 8.4], [6.23, 9.39], [4.88, 9.75], [-4.88, 9.75], [-6.23, 9.39], [-7.22, 8.4], [-7.58, 7.04], [-7.58, 1.62], [-7.22, 0.27], [-6.23, -0.72]], [[-0.47, 0.0], [0, 0], [-0.41, -0.24], [-0.24, -0.41], [0.0, -0.47], [0, 0], [0.24, -0.42], [0.41, -0.24], [0.47, 0.0], [0, 0], [0.41, 0.23], [0.24, 0.41], [0.0, 0.48], [0, 0], [-0.24, 0.41], [-0.41, 0.24]], [[0, 0], [0.47, 0.0], [0.41, 0.24], [0.24, 0.41], [0, 0], [0.0, 0.48], [-0.24, 0.41], [-0.41, 0.23], [0, 0], [-0.47, 0.0], [-0.41, -0.24], [-0.24, -0.42], [0, 0], [0.0, -0.47], [0.24, -0.41], [0.41, -0.24]], true], [[[-4.33, -1.08], [-4.33, -4.88], [-3.51, -7.42], [-1.34, -9.0], [1.34, -9.0], [3.51, -7.42], [4.33, -4.88], [4.33, -1.08]], [[0, 0], [0, 0], [-0.53, 0.74], [-0.87, 0.29], [-0.87, -0.28], [-0.54, -0.74], [0.0, -0.91], [0, 0]], [[0, 0], [0.0, -0.91], [0.54, -0.74], [0.87, -0.28], [0.87, 0.29], [0.53, 0.74], [0, 0], [0, 0]], false]],"#EFA872",2.82,100,null,null,0);
var L124=T(G121c,"Private","Private",F.i700,26,"#F6EADF",820,1440.46,"l",0);
iconText(L123,26,L124,10,847);
kR(L123,14.9333,-25,15.2333,0,"e");
tm(G121L,14.8667,33.1);
popIn(G121L,14.8667,0.28,0);
var L125=R(G115c,"Divider",540.0,1547.0,800,2,0,"#2B1C14",8,null,0,100,0);
var L126=T(G115c,"Shared with","Shared with",F.i600,30,"#8E7D73",140,1619.06,"l",0);
var G127=G(G115c,"Report - Stranger 1",559,1607); var G127c=G127.c, G127L=G127.L;
var L128=E(G127c,"Circle",559,1607,80,"#D9CFC7",100,"#F6F1EC",5,100,null,null);
var L129=P(G127c,"Person",559,1607,[[[[-6.9, -6.71], [-5.98, -3.26], [-3.45, -0.73], [0.0, 0.19], [3.45, -0.73], [5.98, -3.26], [6.9, -6.71], [5.98, -10.16], [3.45, -12.68], [-0.0, -13.61], [-3.45, -12.68], [-5.98, -10.16], [-6.9, -6.71]], [[0, 0], [-0.6, -1.05], [-1.05, -0.61], [-1.21, 0.0], [-1.05, 0.6], [-0.61, 1.05], [0.0, 1.21], [0.6, 1.05], [1.05, 0.6], [1.21, 0.0], [1.05, -0.61], [0.61, -1.05], [0.0, -1.21]], [[0.0, 1.21], [0.61, 1.05], [1.05, 0.6], [1.21, 0.0], [1.05, -0.61], [0.6, -1.05], [0.0, -1.21], [-0.61, -1.05], [-1.05, -0.61], [-1.21, 0.0], [-1.05, 0.6], [-0.6, 1.05], [0, 0]], false], [[[-13.42, 15.33], [0.0, 3.83], [13.42, 15.33]], [[0, 0], [-7.67, 0.0], [0.0, -7.66]], [[0.0, -7.66], [7.67, 0.0], [0, 0]], false]],"#FFFFFF",4.6,100,null,null,0);
tm(G127L,15.3,16.2333);
popIn(G127L,15.3,0.22,0);
kS(G127L,16.0333,100,16.2,0,"o");
var G130=G(G115c,"Report - Stranger 2",629,1607); var G130c=G130.c, G130L=G130.L;
var L131=E(G130c,"Circle",629,1607,80,"#CEC3BA",100,"#F6F1EC",5,100,null,null);
var L132=P(G130c,"Person",629,1607,[[[[-6.9, -6.71], [-5.98, -3.26], [-3.45, -0.73], [0.0, 0.19], [3.45, -0.73], [5.98, -3.26], [6.9, -6.71], [5.98, -10.16], [3.45, -12.68], [-0.0, -13.61], [-3.45, -12.68], [-5.98, -10.16], [-6.9, -6.71]], [[0, 0], [-0.6, -1.05], [-1.05, -0.61], [-1.21, 0.0], [-1.05, 0.6], [-0.61, 1.05], [0.0, 1.21], [0.6, 1.05], [1.05, 0.6], [1.21, 0.0], [1.05, -0.61], [0.61, -1.05], [0.0, -1.21]], [[0.0, 1.21], [0.61, 1.05], [1.05, 0.6], [1.21, 0.0], [1.05, -0.61], [0.6, -1.05], [0.0, -1.21], [-0.61, -1.05], [-1.05, -0.61], [-1.21, 0.0], [-1.05, 0.6], [-0.6, 1.05], [0, 0]], false], [[[-13.42, 15.33], [0.0, 3.83], [13.42, 15.33]], [[0, 0], [-7.67, 0.0], [0.0, -7.66]], [[0.0, -7.66], [7.67, 0.0], [0, 0]], false]],"#FFFFFF",4.6,100,null,null,0);
tm(G130L,15.3667,16.2333);
popIn(G130L,15.3667,0.22,0);
kS(G130L,16.0333,100,16.2,0,"o");
var G133=G(G115c,"Report - Stranger 3",699,1607); var G133c=G133.c, G133L=G133.L;
var L134=E(G133c,"Circle",699,1607,80,"#C4B8AE",100,"#F6F1EC",5,100,null,null);
var L135=P(G133c,"Person",699,1607,[[[[-6.9, -6.71], [-5.98, -3.26], [-3.45, -0.73], [0.0, 0.19], [3.45, -0.73], [5.98, -3.26], [6.9, -6.71], [5.98, -10.16], [3.45, -12.68], [-0.0, -13.61], [-3.45, -12.68], [-5.98, -10.16], [-6.9, -6.71]], [[0, 0], [-0.6, -1.05], [-1.05, -0.61], [-1.21, 0.0], [-1.05, 0.6], [-0.61, 1.05], [0.0, 1.21], [0.6, 1.05], [1.05, 0.6], [1.21, 0.0], [1.05, -0.61], [0.61, -1.05], [0.0, -1.21]], [[0.0, 1.21], [0.61, 1.05], [1.05, 0.6], [1.21, 0.0], [1.05, -0.61], [0.6, -1.05], [0.0, -1.21], [-0.61, -1.05], [-1.05, -0.61], [-1.21, 0.0], [-1.05, 0.6], [-0.6, 1.05], [0, 0]], false], [[[-13.42, 15.33], [0.0, 3.83], [13.42, 15.33]], [[0, 0], [-7.67, 0.0], [0.0, -7.66]], [[0.0, -7.66], [7.67, 0.0], [0, 0]], false]],"#FFFFFF",4.6,100,null,null,0);
tm(G133L,15.4667,16.2333);
popIn(G133L,15.4667,0.22,0);
kS(G133L,16.0333,100,16.2,0,"o");
var L136=P(G115c,"Cross-out line",630,1608,[[[[-120.0, 38.0], [120.0, -38.0]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false]],"#9A3A16",7,100,null,null,1,null,null);
tm(L136,15.5667,16.1);
kTrim(L136,15.5667,0,15.8,1,"e");
kO(L136,15.9667,100,16.0667,0,"lin");
var G137=G(G115c,"Report - You",595,1620); var G137c=G137.c, G137L=G137.L;
var L138=E(G137c,"Circle",595,1602,80,"#D98545",100,null,0,100,null,null);
var L139=P(G137c,"Person",595,1602,[[[[-6.9, -6.71], [-5.98, -3.26], [-3.45, -0.73], [0.0, 0.19], [3.45, -0.73], [5.98, -3.26], [6.9, -6.71], [5.98, -10.16], [3.45, -12.68], [-0.0, -13.61], [-3.45, -12.68], [-5.98, -10.16], [-6.9, -6.71]], [[0, 0], [-0.6, -1.05], [-1.05, -0.61], [-1.21, 0.0], [-1.05, 0.6], [-0.61, 1.05], [0.0, 1.21], [0.6, 1.05], [1.05, 0.6], [1.21, 0.0], [1.05, -0.61], [0.61, -1.05], [0.0, -1.21]], [[0.0, 1.21], [0.61, 1.05], [1.05, 0.6], [1.21, 0.0], [1.05, -0.61], [0.6, -1.05], [0.0, -1.21], [-0.61, -1.05], [-1.05, -0.61], [-1.21, 0.0], [-1.05, 0.6], [-0.6, 1.05], [0, 0]], false], [[[-13.42, 15.33], [0.0, 3.83], [13.42, 15.33]], [[0, 0], [-7.67, 0.0], [0.0, -7.66]], [[0.0, -7.66], [7.67, 0.0], [0, 0]], false]],"#FFFFFF",4.6,100,null,null,0);
var L140=T(G137c,"Label","You",F.i700,22,"#2B1C14",595,1669.31,"c",0);
tm(G137L,16.2333,33.1);
popIn(G137L,16.2333,0.26,0);
var G141=G(G115c,"Report - Realtor",735,1620); var G141c=G141.c, G141L=G141.L;
var L142=E(G141c,"Circle",735,1602,80,"#B0632F",100,null,0,100,null,null);
var L143=P(G141c,"Person",735,1602,[[[[-6.9, -6.71], [-5.98, -3.26], [-3.45, -0.73], [0.0, 0.19], [3.45, -0.73], [5.98, -3.26], [6.9, -6.71], [5.98, -10.16], [3.45, -12.68], [-0.0, -13.61], [-3.45, -12.68], [-5.98, -10.16], [-6.9, -6.71]], [[0, 0], [-0.6, -1.05], [-1.05, -0.61], [-1.21, 0.0], [-1.05, 0.6], [-0.61, 1.05], [0.0, 1.21], [0.6, 1.05], [1.05, 0.6], [1.21, 0.0], [1.05, -0.61], [0.61, -1.05], [0.0, -1.21]], [[0.0, 1.21], [0.61, 1.05], [1.05, 0.6], [1.21, 0.0], [1.05, -0.61], [0.6, -1.05], [0.0, -1.21], [-0.61, -1.05], [-1.05, -0.61], [-1.21, 0.0], [-1.05, 0.6], [-0.6, 1.05], [0, 0]], false], [[[-13.42, 15.33], [0.0, 3.83], [13.42, 15.33]], [[0, 0], [-7.67, 0.0], [0.0, -7.66]], [[0.0, -7.66], [7.67, 0.0], [0, 0]], false]],"#FFFFFF",4.6,100,null,null,0);
var L144=T(G141c,"Label","Realtor",F.i700,22,"#2B1C14",735,1669.31,"c",0);
tm(G141L,16.7667,33.1);
popIn(G141L,16.7667,0.26,0);
tm(G115L,14.4,17.4);
slideUp(G115L,14.4,0.38,110);
kXY(G115L,17.1667,0,0,17.4,0,90,"o");
kO(G115L,17.1667,100,17.3667,0,"o");

/* -------------------- FS2 - BANK -> APPRAISER (light full screen) -------------------- */
var G145=G(cMain,"FS2 - Bank sends appraiser (full screen)",null,null); var G145c=G145.c, G145L=G145.L;
var L146=E(G145c,"BG circle reveal",540,960,2400,"#F5EEE8",100,null,0,100,null,null);
kS(L146,19.2333,0,19.5667,100,"e");
kO(L146,20.7,100,21.0,0,"o");
var G147=G(G145c,"FS2 - Title",null,null); var G147c=G147.c, G147L=G147.L;
var L148=T(G147c,"APPRAISAL","APPRAISAL",F.arc,104,"#45515D",540,506.74,"c",-1);
var L149=T(G147c,"Ordered by the bank","Ordered by the bank",F.i500,36,"#8E7D73",540,582.88,"c",0);
tm(G147L,19.4,33.1);
kXY(G147L,19.4,0,30,19.7333,0,0,"e");
kO(G147L,19.4,0,19.6,100,"o");
fadeOut(G147L,20.5667,0.2,-20);
var L150=P(G145c,"Dotted path",525,730,[[[[-195.0, 90.0], [195.0, 90.0]], [[0, 0], [-100.0, -180.0]], [[100.0, -180.0], [0, 0]], false]],"#7D8995",6,100,null,null,2,2,18);
vgroup(L150).property("ADBE Vector Filter - Trim").property("ADBE Vector Trim End").setValue(30);
tm(L150,19.6333,33.1);
kTrim(L150,19.6333,0.3,20.4,1,"io");
fadeOut(L150,20.5667,0.2,0);
var G151=G(G145c,"FS2 - Bank card",240,950); var G151c=G151.c, G151L=G151.L;
var L152=R(G151c,"Card",240.0,950.0,260,260,44,"#FFFFFF",100,null,0,100,0);
dshadow(L152,"#1E0E06",38,30,70);
var L153=P(G151c,"Bank icon",240,950,[[[[-56.25, -18.75], [0.0, -53.12], [56.25, -18.75]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], true], [[[-40.62, -15.62], [-40.62, 34.38]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[-13.75, -15.62], [-13.75, 34.38]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[13.75, -15.62], [13.75, 34.38]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[40.62, -15.62], [40.62, 34.38]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[-56.25, 53.12], [56.25, 53.12]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[-50.0, 36.25], [50.0, 36.25]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false]],"#4F5C69",10.62,100,null,null,0);
tm(G151L,19.3667,33.1);
popIn(G151L,19.3667,0.3,60);
fadeOut(G151L,20.5667,0.2,0);
var L154=T(G145c,"Bank label","Bank",F.i700,40,"#2B1C14",240,1142.75,"c",0);
tm(L154,19.4667,33.1);
kO(L154,19.4667,0,19.6667,100,"o");
fadeOut(L154,20.5667,0.2,0);
var L155=T(G145c,"Property label","Property",F.i700,40,"#2B1C14",840,1142.75,"c",0);
tm(L155,20.2667,33.1);
kO(L155,20.2667,0,20.4667,100,"o");
fadeOut(L155,20.5667,0.16,0);
var G156=G(G145c,"FS2 - Appraiser badge",540,960); var G156c=G156.c, G156L=G156.L;
var L157=E(G156c,"Badge",540,960,110,"#55626F",100,null,0,100,null,null);
halo(L157,122,"#FFFFFF",100);
dshadow(L157,"#28323C",35,12,26);
var L158=P(G156c,"Person",540,960,[[[[-10.0, -10.0], [-8.09, -4.12], [-3.09, -0.49], [3.09, -0.49], [8.09, -4.12], [10.0, -10.0], [8.09, -15.88], [3.09, -19.51], [-3.09, -19.51], [-8.09, -15.88], [-10.0, -10.0]], [[0, 0], [-1.24, -1.71], [-2.01, -0.65], [-2.01, 0.65], [-1.24, 1.71], [0.0, 2.11], [1.24, 1.71], [2.01, 0.65], [2.01, -0.65], [1.24, -1.71], [0.0, -2.11]], [[0.0, 2.11], [1.24, 1.71], [2.01, 0.65], [2.01, -0.65], [1.24, -1.71], [0.0, -2.11], [-1.24, -1.71], [-2.01, -0.65], [-2.01, 0.65], [-1.24, 1.71], [0, 0]], false], [[[-20.0, 22.5], [0.0, 5.0], [20.0, 22.5]], [[0, 0], [-11.25, 0.0], [0.0, -11.25]], [[0.0, -11.25], [11.25, 0.0], [0, 0]], false]],"#FFFFFF",5.75,100,null,null,0);
var L159=R(G156c,"Label pill",540.0,1052.0,170,46,23,"#45515D",100,null,0,100,0);
var L160=T(G156c,"Appraiser","Appraiser",F.i700,22,"#FFFFFF",540,1060.0,"c",0);
pPos(G156L).setValue([385,875]); setBase(G156L);
pathMove(G156L,19.7,[385,875],20.5,[775,875],[100,-180],[-100,-180],"io");
tm(G156L,19.6333,33.1);
popIn(G156L,19.6333,0.26,0);
fadeOut(G156L,20.5667,0.2,0);
tm(G145L,19.2333,21.0333);
var L161=R(cMain,"House card -> Value card (morph)",840.0,950.0,260,260,44,"#FFFFFF",100,null,0,100,0);
dshadow(L161,"#1E0E06",38,30,70);
tm(L161,20.2,23.8);
popIn(L161,20.2,0.3,60);
kPA(L161,20.6333,[840,950],21.0667,[540,1545],"e"); kSize(L161,20.6333,[260,260],21.0667,[880,330],"e"); kRound(L161,20.6333,44,21.0667,48,"e"); kFill(L161,20.6333,"#FFFFFF",100,21.0667,"#F8F3EE",95,"e");
var L162=P(cMain,"House card icon",840,950,[[[[-56.25, -6.25], [0.0, -53.12], [56.25, -6.25]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false], [[[-40.62, -16.87], [-40.62, 53.12], [40.62, 53.12], [40.62, -16.87]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false], [[[-12.5, 53.12], [-12.5, 18.75], [12.5, 18.75], [12.5, 53.12]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false]],"#C8763A",11.25,100,null,null,0);
tm(L162,20.2,20.9);
popIn(L162,20.2,0.3,60);
kO(L162,20.6,100,20.7667,0,"o");
var G163=G(cMain,"Card - Appraised value content",null,null); var G163c=G163.c, G163L=G163.L;
var L164=T(G163c,"Label - APPRAISED VALUE","APPRAISED VALUE",F.i700,24,"#8E7D73",150,1447.25,"l",2.5);
var L165=T(G163c,"Value (slider)","$0",F.arc,82,"#2B1C14",146,1534.0,"l",-1);
counter(L165,21.9667,0,23.2,425000,'var v=Math.round(effect("Value")(1)); "$"+v.toString().replace(/\\B(?=(\\d{3})+(?!\\d))/g,",")');
var L166=P(G163c,"Gauge track",800,1530,[[[[-120.0, 60.0], [-97.08, -10.53], [-37.08, -54.13], [37.08, -54.13], [97.08, -10.53], [120.0, 60.0]], [[0, 0], [-14.9, 20.49], [-24.1, 7.83], [-24.1, -7.83], [-14.89, -20.5], [0.0, -25.34]], [[0.0, -25.34], [14.89, -20.5], [24.1, -7.83], [24.1, 7.83], [14.9, 20.49], [0, 0]], false]],"#E6DCD3",26,100,null,null,0,null,null);
var L167=P(G163c,"Gauge fill",800,1530,[[[[-120.0, 60.0], [-97.08, -10.53], [-37.08, -54.13], [37.08, -54.13], [97.08, -10.53], [120.0, 60.0]], [[0, 0], [-14.9, 20.49], [-24.1, 7.83], [-24.1, -7.83], [-14.89, -20.5], [0.0, -25.34]], [[0.0, -25.34], [14.89, -20.5], [24.1, -7.83], [24.1, 7.83], [14.9, 20.49], [0, 0]], false]],"#C8763A",26,100,null,null,1,null,null);
kTrim(L167,21.9667,0,23.2,0.78,"e");
var L168=T(G163c,"Gauge label - Market","Market",F.i600,24,"#8E7D73",800,1578.25,"c",0);
var G169=G(G163c,"Value - Correct value pill",285,1613); var G169c=G169.c, G169L=G169.L;
var L170=R(G169c,"Pill",285.0,1613.0,270,58,29,"#D07E40",100,null,0,100,0);
var L171=P(G169c,"Check",190,1613,[[[[-7.0, 0.5], [-2.0, 5.0], [7.0, -4.5]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false]],"#FFFFFF",3.4,100,null,null,0);
var L172=T(G169c,"Correct value","Correct value",F.i700,27,"#FFFFFF",210,1622.82,"l",0);
iconText(L171,24,L172,10,285);
glow(G169L);
tm(G169L,23.2667,33.1);
popIn(G169L,23.2667,0.26,0);
tm(G163L,21.0333,23.8);
kO(G163L,21.0333,0,21.2333,100,"o");
kXY(G163L,21.0333,0,20,21.3,0,0,"e");

/* -------------------- FS3 - COMPARABLE HOMES (full screen) -------------------- */
var G173=G(cMain,"FS3 - Nearby homes (full screen)",540,960); var G173c=G173.c, G173L=G173.L;
var L174=R(G173c,"BG",540.0,960.0,1080,1920,0,"#1C120C",100,null,0,100,0);
var L175=E(G173c,"BG glow",540,330,1100,"#C8763A",24,null,0,100,null,null);
blurProp(L175).setValue(320);
var G176=G(G173c,"FS3 - Title",null,null); var G176c=G176.c, G176L=G176.L;
var L177=T(G176c,"Compared to","Compared to",F.i500,38,"#F6EADF",540,236.81,"c",0);
pOp(L177).setValue(75);
var L178=T(G176c,"NEARBY HOMES","NEARBY HOMES",F.arc,100,"#F6EADF",540,341.4,"c",-1);
tm(G176L,23.8333,33.1);
kXY(G176L,23.8333,0,24,24.1333,0,0,"e");
kO(G176L,23.8333,0,24.0,100,"o");
var L179=R(G173c,"Map panel",540.0,870.0,900,860,44,"#FFECDC",5,"#FFECDC",1.5,10,0);
var L180=P(G173c,"Map streets",540,870,[[[[-430.0, -180.0], [430.0, -180.0]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[-430.0, 170.0], [430.0, 170.0]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[-230.0, -410.0], [-230.0, 410.0]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[230.0, -410.0], [230.0, 410.0]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[-410.0, 400.0], [420.0, -360.0]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false]],"#FFECDC",14,10,null,null,0,null,null);
var L181=P(G173c,"Connector 1",540,870,[[[[0.0, 0.0], [-240.0, -230.0]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false]],"#F6EADF",4,35,null,null,1,null,null);
kTrim(L181,24.4,0,24.7,1,"e");
var L182=P(G173c,"Connector 2",540,870,[[[[0.0, 0.0], [260.0, -250.0]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false]],"#F6EADF",4,35,null,null,1,null,null);
kTrim(L182,24.5333,0,24.8333,1,"e");
var L183=P(G173c,"Connector 3",540,870,[[[[0.0, 0.0], [230.0, 260.0]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false]],"#F6EADF",4,35,null,null,1,null,null);
kTrim(L183,24.6333,0,24.9333,1,"e");
var L184=E(G173c,"Neighborhood ring",540,870,680,null,100,"#EFA872",5,60,4,16);
tm(L184,25.1,33.1);
kS(L184,25.1,82,25.4667,100,"e");
kO(L184,25.1,0,25.3,100,"o");
var G185=G(G173c,"FS3 - Your home pin",540,900); var G185c=G185.c, G185L=G185.L;
var L186=E(G185c,"Pin",540,870,140,"#D98545",100,null,0,100,null,null);
halo(L186,156,"#E9914E",22);
var L187=P(G185c,"House",540,870,[[[[-28.5, -3.17], [0.0, -26.92], [28.5, -3.17]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false], [[[-20.58, -8.55], [-20.58, 26.92], [20.58, 26.92], [20.58, -8.55]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false], [[[-6.33, 26.92], [-6.33, 9.5], [6.33, 9.5], [6.33, 26.92]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false]],"#FFFFFF",7.28,100,null,null,0);
var L188=R(G185c,"Price pill",540.0,982.0,170,52,26,"#F6EADF",100,null,0,100,0);
var L189=T(G185c,"$425K","$425K",F.i800,28,"#2B1C14",540,992.18,"c",0);
glow(G185L);
tm(G185L,23.9667,33.1);
popIn(G185L,23.9667,0.3,0);
var G190=G(G173c,"FS3 - Comparable 1",300,680); var G190c=G190.c, G190L=G190.L;
var L191=E(G190c,"Pin",300,640,90,"#55626F",100,null,0,100,null,null);
halo(L191,102,"#AEB9C4",18);
var L192=P(G190c,"House",300,640,[[[[-18.0, -2.0], [0.0, -17.0], [18.0, -2.0]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false], [[[-13.0, -5.4], [-13.0, 17.0], [13.0, 17.0], [13.0, -5.4]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false], [[[-4.0, 17.0], [-4.0, 6.0], [4.0, 6.0], [4.0, 17.0]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false]],"#FFFFFF",4.8,100,null,null,0);
var L193=R(G190c,"Price pill",300.0,722.0,150,46,23,"#F6EADF",14,null,0,100,0);
var L194=T(G190c,"Price","$418K",F.i700,24,"#F6EADF",300,730.73,"c",0);
tm(G190L,24.4333,33.1);
popIn(G190L,24.4333,0.26,0);
var G195=G(G173c,"FS3 - Comparable 2",800,660); var G195c=G195.c, G195L=G195.L;
var L196=E(G195c,"Pin",800,620,90,"#55626F",100,null,0,100,null,null);
halo(L196,102,"#AEB9C4",18);
var L197=P(G195c,"House",800,620,[[[[-18.0, -2.0], [0.0, -17.0], [18.0, -2.0]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false], [[[-13.0, -5.4], [-13.0, 17.0], [13.0, 17.0], [13.0, -5.4]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false], [[[-4.0, 17.0], [-4.0, 6.0], [4.0, 6.0], [4.0, 17.0]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false]],"#FFFFFF",4.8,100,null,null,0);
var L198=R(G195c,"Price pill",800.0,702.0,150,46,23,"#F6EADF",14,null,0,100,0);
var L199=T(G195c,"Price","$431K",F.i700,24,"#F6EADF",800,710.73,"c",0);
tm(G195L,24.5667,33.1);
popIn(G195L,24.5667,0.26,0);
var G200=G(G173c,"FS3 - Comparable 3",770,1170); var G200c=G200.c, G200L=G200.L;
var L201=E(G200c,"Pin",770,1130,90,"#55626F",100,null,0,100,null,null);
halo(L201,102,"#AEB9C4",18);
var L202=P(G200c,"House",770,1130,[[[[-18.0, -2.0], [0.0, -17.0], [18.0, -2.0]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false], [[[-13.0, -5.4], [-13.0, 17.0], [13.0, 17.0], [13.0, -5.4]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false], [[[-4.0, 17.0], [-4.0, 6.0], [4.0, 6.0], [4.0, 17.0]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false]],"#FFFFFF",4.8,100,null,null,0);
var L203=R(G200c,"Price pill",770.0,1212.0,150,46,23,"#F6EADF",14,null,0,100,0);
var L204=T(G200c,"Price","$426K",F.i700,24,"#F6EADF",770,1220.73,"c",0);
tm(G200L,24.6667,33.1);
popIn(G200L,24.6667,0.26,0);
var G205=G(G173c,"FS3 - Neighborhood average",null,null); var G205c=G205.c, G205L=G205.L;
var L206=R(G205c,"Card",540.0,1415.0,900,150,40,"#FFECDC",7,"#FFECDC",1.5,11,0);
var L207=T(G205c,"NEIGHBORHOOD AVERAGE","NEIGHBORHOOD AVERAGE",F.i700,24,"#F6EADF",134,1397.25,"l",2.5);
pOp(L207).setValue(60);
var L208=T(G205c,"3 comparable homes","3 comparable homes",F.i600,32,"#F6EADF",134,1443.0,"l",0);
var L209=T(G205c,"$425K","$425K",F.arc,72,"#EFA872",946,1443.22,"r",0);
tm(G205L,24.9333,33.1);
kXY(G205L,24.9333,0,40,25.2333,0,0,"e");
kO(G205L,24.9333,0,25.1,100,"o");
tm(G173L,23.8,25.6667);
kS(G173L,23.8,108,24.1667,100,"e");
kO(G173L,25.4667,100,25.6667,0,"o");
kXY(G173L,25.4667,0,0,25.6667,0,-140,"o");
kB(G173L,25.4667,0,25.6667,12,"lin");

/* -------------------- SUMMARY CARDS -------------------- */
var G210=G(cMain,"Summary - Inspection card",null,null); var G210c=G210.c, G210L=G210.L;
var L211=R(G210c,"Card",290.0,1540.0,480,420,44,"#F8F3EE",95,null,0,100,0);
dshadow(L211,"#1E0E06",38,30,70);
var L212=R(G210c,"Tile",128.0,1406.0,88,88,26,"#D07E40",100,null,0,100,0);
dshadow(L212,"#A75727",35,10,24);
var L213=P(G210c,"House",128,1406,[[[[-18.75, -2.08], [0.0, -17.71], [18.75, -2.08]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false], [[[-13.54, -5.62], [-13.54, 17.71], [13.54, 17.71], [13.54, -5.62]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false], [[[-4.17, 17.71], [-4.17, 6.25], [4.17, 6.25], [4.17, 17.71]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], false]],"#FFFFFF",4.79,100,null,null,0);
var L214=T(G210c,"HOME","HOME",F.i700,20,"#8E7D73",190,1385.38,"l",2);
var L215=T(G210c,"Inspection","Inspection",F.i800,42,"#2B1C14",188,1432.69,"l",-1);
var L216=R(G210c,"Divider",290.0,1475.0,412,2,0,"#2B1C14",8,null,0,100,0);
var G217=G(G210c,"Row - Hired by you",null,null); var G217c=G217.c, G217L=G217.L;
var L218=E(G217c,"Dot",104,1514,40,"#F1DCCB",100,null,0,100,null,null);
var L219=P(G217c,"Check",104,1514,[[[[-7.0, 0.5], [-2.0, 5.0], [7.0, -4.5]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false]],"#B8662F",3.2,100,null,null,0);
var L220=T(G217c,"Hired by you","Hired by you",F.i600,30,"#2B1C14",138,1524.91,"l",0);
tm(G217L,26.5333,33.1);
kXY(G217L,26.5333,-30,0,26.8,0,0,"e");
kO(G217L,26.5333,0,26.7,100,"o");
var L221=T(G210c,"You decide what to do","You decide what to do:",F.i600,24,"#8E7D73",84,1579.25,"l",0);
tm(L221,27.9667,33.1);
kO(L221,27.9667,0,28.1667,100,"o");
var G222=G(G210c,"Chip - Negotiate",179.0,1628); var G222c=G222.c, G222L=G222.L;
var L223=R(G222c,"Outline",179.0,1628.0,187.5,53.5,27,null,100,"#D98A4E",2.5,100,0);
var L224=T(G222c,"Negotiate","Negotiate",F.i700,26,"#A75727",179.0,1637.46,"c",0);
tm(G222L,28.1667,33.1);
popIn(G222L,28.1667,0.24,0);
var G225=G(G210c,"Chip - Ask repairs",388.0,1628); var G225c=G225.c, G225L=G225.L;
var L226=R(G225c,"Outline",388.0,1628.0,197.5,53.5,27,null,100,"#D98A4E",2.5,100,0);
var L227=T(G225c,"Ask repairs","Ask repairs",F.i700,26,"#A75727",388.0,1637.46,"c",0);
tm(G225L,28.4,33.1);
popIn(G225L,28.4,0.24,0);
var G228=G(G210c,"Chip - Walk away",179.0,1698); var G228c=G228.c, G228L=G228.L;
var L229=R(G228c,"Outline",179.0,1698.0,187.5,53.5,27,null,100,"#D98A4E",2.5,100,0);
var L230=T(G228c,"Walk away","Walk away",F.i700,26,"#A75727",179.0,1707.46,"c",0);
tm(G228L,28.6333,33.1);
popIn(G228L,28.6333,0.24,0);
tm(G210L,25.8,33.1);
slideUp(G210L,25.8,0.4,110);
var G231=G(cMain,"Summary - Appraisal card",null,null); var G231c=G231.c, G231L=G231.L;
var L232=R(G231c,"Card",790.0,1540.0,480,420,44,"#F4F3F2",96,null,0,100,0);
dshadow(L232,"#1E0E06",38,30,70);
var L233=R(G231c,"Tile",628.0,1406.0,88,88,26,"#55626F",100,null,0,100,0);
dshadow(L233,"#3E4954",35,10,24);
var L234=P(G231c,"Bank",628,1406,[[[[-20.25, -6.75], [0.0, -19.12], [20.25, -6.75]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], true], [[[-14.62, -5.62], [-14.62, 12.38]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[-4.95, -5.62], [-4.95, 12.38]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[4.95, -5.62], [4.95, 12.38]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[14.62, -5.62], [14.62, 12.38]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[-20.25, 19.12], [20.25, 19.12]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false], [[[-18.0, 13.05], [18.0, 13.05]], [[0, 0], [0, 0]], [[0, 0], [0, 0]], false]],"#FFFFFF",4.5,100,null,null,0);
var L235=T(G231c,"BANK","BANK",F.i700,20,"#8E7D73",690,1385.38,"l",2);
var L236=T(G231c,"Appraisal","Appraisal",F.i800,42,"#2B1C14",688,1432.69,"l",-1);
var L237=R(G231c,"Divider",790.0,1475.0,412,2,0,"#2B1C14",8,null,0,100,0);
var G238=G(G231c,"Row - Checks value",null,null); var G238c=G238.c, G238L=G238.L;
var L239=E(G238c,"Dot",604,1514,40,"#DDE2E7",100,null,0,100,null,null);
var L240=P(G238c,"Check",604,1514,[[[[-7.0, 0.5], [-2.0, 5.0], [7.0, -4.5]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false]],"#4F5C69",3.2,100,null,null,0);
var L241=T(G238c,"Checks value","Checks value",F.i600,30,"#2B1C14",638,1524.91,"l",0);
tm(G238L,29.9,33.1);
kXY(G238L,29.9,30,0,30.1667,0,0,"e");
kO(G238L,29.9,0,30.0667,100,"o");
var G242=G(G231c,"Row - For the bank",null,null); var G242c=G242.c, G242L=G242.L;
var L243=E(G242c,"Dot",604,1576,40,"#DDE2E7",100,null,0,100,null,null);
var L244=P(G242c,"Check",604,1576,[[[[-7.0, 0.5], [-2.0, 5.0], [7.0, -4.5]], [[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]], false]],"#4F5C69",3.2,100,null,null,0);
var L245=T(G242c,"For the bank","For the bank",F.i600,30,"#2B1C14",638,1586.91,"l",0);
tm(G242L,30.8667,33.1);
kXY(G242L,30.8667,30,0,31.1667,0,0,"e");
kO(G242L,30.8667,0,31.0667,100,"o");
var G246=G(G231c,"Tag - INDEPENDENT",734,1668); var G246c=G246.c, G246L=G246.L;
var L247=R(G246c,"Pill",734.0,1668.0,300,64,32,"#46525E",100,null,0,100,0);
var L248=T(G246c,"INDEPENDENT","INDEPENDENT",F.i800,28,"#E7EDF2",734,1678.18,"c",1.5);
glow(G246L);
tm(G246L,32.1667,33.1);
popIn(G246L,32.1667,0.28,0);
tm(G231L,29.4333,33.1);
kXY(G231L,29.4333,600,0,29.8667,0,0,"e");
kO(G231L,29.4333,0,29.6333,100,"o");
var G249=G(cMain,"Summary - VS badge",540,1542); var G249c=G249.c, G249L=G249.L;
var L250=E(G249c,"Circle",540,1542,84,"#2B1C14",100,null,0,100,null,null);
halo(L250,96,"#F6F0EA",90);
dshadow(L250,"#000000",35,10,24);
var L251=T(G249c,"VS","VS",F.arc,30,"#F6EADF",540,1552.32,"c",0);
tm(G249L,29.6333,33.1);
popIn(G249L,29.6333,0.26,0);

/* -------------------- BIG KEYWORDS -------------------- */
var L252=T(cMain,"KW - your own home","your own home",F.i500,46,"#F2EAE2",540,1084.56,"c",0);
dshadow(L252,"#000000",45,3,16);
tm(L252,6.4667,7.2667);
reveal(L252,6.4667,6.9333);
var L253=T(cMain,"KW - INSPECTION","INSPECTION",F.arc,124,"#E9914E",540,1203.42,"c",-1);
dshadow(L253,"#000000",38,8,30);
glow(L253);
centerAnchor(L253);
tm(L253,6.9667,7.2667);
blurIn(L253,6.9667,0.26);
var L254=T(cMain,"KW - now, what an","now, what an",F.i500,46,"#F2EAE2",540,1084.56,"c",0);
dshadow(L254,"#000000",45,3,16);
tm(L254,17.3667,18.0);
reveal(L254,17.3667,17.6);
var L255=T(cMain,"KW - APPRAISAL","APPRAISAL",F.arc,124,"#DCE4EA",540,1203.42,"c",-1);
dshadow(L255,"#000000",38,8,30);
centerAnchor(L255);
tm(L255,17.6333,18.0);
blurIn(L255,17.6333,0.28);
var L256=T(cMain,"KW - is of correct","is of correct",F.i500,46,"#F2EAE2",540,1084.56,"c",0);
dshadow(L256,"#000000",45,3,16);
tm(L256,22.4333,23.8);
reveal(L256,22.4333,23.0667);
var L257=T(cMain,"KW - VALUE","VALUE",F.arc,124,"#E9914E",540,1203.42,"c",-1);
dshadow(L257,"#000000",38,8,30);
glow(L257);
centerAnchor(L257);
tm(L257,23.2667,23.8);
blurIn(L257,23.2667,0.26);
var L258=T(cMain,"KW - INDEPENDENT","INDEPENDENT",F.arc,118,"#DCE4EA",540,1188.41,"c",-1);
dshadow(L258,"#000000",38,8,30);
centerAnchor(L258);
tm(L258,32.1667,33.1);
blurIn(L258,32.1667,0.3);
var L259=T(cMain,"KW - from you.","from you.",F.i500,46,"#F2EAE2",540,1266.56,"c",0);
dshadow(L259,"#000000",45,3,16);
tm(L259,32.5333,33.1);
reveal(L259,32.5333,32.9333);

/* -------------------- CAPTIONS (word-by-word, live text) -------------------- */
var L260=T(cMain,"CAP 01 - When you get","When you get",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L260,"#000000",45,3,18);
tm(L260,2.5333,2.7667);
reveal(L260,2.5333,2.7667);
var L261=T(cMain,"CAP 02 - under agreement","under agreement",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L261,"#000000",45,3,18);
tm(L261,2.7667,3.2333);
reveal(L261,2.7667,3.0667);
var L262=T(cMain,"CAP 03 - on a property,","on a property,",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L262,"#000000",45,3,18);
tm(L262,3.2333,3.9667);
reveal(L262,3.2333,3.6333);
var L263=T(cMain,"CAP 04 - you get your","you get your",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L263,"#000000",45,3,18);
tm(L263,3.9667,4.2);
reveal(L263,3.9667,4.2);
var L264=T(cMain,"CAP 05 - offer accepted,","offer accepted,",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L264,"#000000",45,3,18);
tm(L264,4.2,5.0667);
reveal(L264,4.2,4.5333);
hilite(L264,[1],"#F3A468");
var L265=T(cMain,"CAP 06 - you have the ability","you have the ability",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L265,"#000000",45,3,18);
tm(L265,5.0667,5.8667);
reveal(L265,5.0667,5.6333);
var L266=T(cMain,"CAP 07 - to have","to have",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L266,"#000000",45,3,18);
tm(L266,5.8667,6.4667);
reveal(L266,5.8667,6.3333);
var L267=T(cMain,"CAP 08 - And what that means","And what that means",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L267,"#000000",45,3,18);
tm(L267,7.3,7.9);
reveal(L267,7.3,7.8333);
var L268=T(cMain,"CAP 09 - is that you're gonna","is that you're gonna",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L268,"#000000",45,3,18);
tm(L268,7.9,8.4333);
reveal(L268,7.9,8.4667);
var L269=T(cMain,"CAP 10 - hire","hire",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L269,"#000000",45,3,18);
tm(L269,8.4333,8.7333);
reveal(L269,8.4333,8.6);
hilite(L269,[0],"#F3A468");
var L270=T(cMain,"CAP 11 - your own home inspector","your own home inspector",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L270,"#000000",45,3,18);
tm(L270,8.7333,9.8667);
reveal(L270,8.7333,9.5333);
var L271=T(cMain,"CAP 12 - to check the","to check the",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L271,"#000000",45,3,18);
tm(L271,9.8667,10.4);
reveal(L271,9.8667,10.4);
var L272=T(cMain,"CAP 13 - heating,","heating,",F.i600,58,"#FFFFFF",540,1694.46,"c",-0.5);
dshadow(L272,"#000000",45,3,18);
tm(L272,10.4,10.8667);
reveal(L272,10.4,10.5667);
var L273=T(cMain,"CAP 14 - cooling,","cooling,",F.i600,58,"#FFFFFF",540,1694.46,"c",-0.5);
dshadow(L273,"#000000",45,3,18);
tm(L273,10.8667,11.3667);
reveal(L273,10.8667,11.0);
var L274=T(cMain,"CAP 15 - all the different components","all the different components",F.i600,58,"#FFFFFF",540,1694.46,"c",-0.5);
dshadow(L274,"#000000",45,3,18);
tm(L274,11.3667,12.1333);
reveal(L274,11.3667,11.7667);
var L275=T(cMain,"CAP 16 - of a house","of a house",F.i600,58,"#FFFFFF",540,1694.46,"c",-0.5);
dshadow(L275,"#000000",45,3,18);
tm(L275,12.1333,12.6333);
reveal(L275,12.1333,12.5667);
var L276=T(cMain,"CAP 17 - to make sure","to make sure",F.i600,58,"#FFFFFF",540,1694.46,"c",-0.5);
dshadow(L276,"#000000",45,3,18);
tm(L276,12.6333,13.1667);
reveal(L276,12.6333,13.1);
var L277=T(cMain,"CAP 18 - things are functioning right.","things are functioning right.",F.i600,58,"#FFFFFF",540,1694.46,"c",-0.5);
dshadow(L277,"#000000",45,3,18);
tm(L277,13.1667,14.1333);
reveal(L277,13.1667,14.1333);
hilite(L277,[2],"#F3A468");
var L278=T(cMain,"CAP 19 - That information","That information",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L278,"#000000",45,3,18);
tm(L278,14.1667,14.5);
reveal(L278,14.1667,14.3667);
var L279=T(cMain,"CAP 20 - isn't shared","isn't shared",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L279,"#000000",45,3,18);
tm(L279,14.5,15.1333);
reveal(L279,14.5,14.9667);
hilite(L279,[1],"#F3A468");
var L280=T(cMain,"CAP 21 - with anybody else","with anybody else",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L280,"#000000",45,3,18);
tm(L280,15.1333,15.7667);
reveal(L280,15.1333,15.7);
var L281=T(cMain,"CAP 22 - except for","except for",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L281,"#000000",45,3,18);
tm(L281,15.7667,16.2333);
reveal(L281,15.7667,16.1333);
var L282=T(cMain,"CAP 23 - you and your realtor.","you and your realtor.",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L282,"#000000",45,3,18);
tm(L282,16.2333,17.3667);
reveal(L282,16.2333,16.9);
hilite(L282,[0, 3],"#F3A468");
var L283=T(cMain,"CAP 24 - is on the other hand","is on the other hand",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L283,"#000000",45,3,18);
tm(L283,18.0,18.9);
reveal(L283,18.0,18.7333);
var L284=T(cMain,"CAP 25 - is when a","is when a",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L284,"#000000",45,3,18);
tm(L284,18.9,19.3333);
reveal(L284,18.9,19.3333);
var L285=T(cMain,"CAP 26 - bank sends out","bank sends out",F.i600,58,"#2B1C14",540,1354.46,"c",-0.5);
tm(L285,19.3333,19.9333);
reveal(L285,19.3333,19.8667);
var L286=T(cMain,"CAP 27 - their own representative","their own representative",F.i600,58,"#2B1C14",540,1354.46,"c",-0.5);
tm(L286,19.9333,20.6667);
reveal(L286,19.9333,20.3667);
var L287=T(cMain,"CAP 28 - and they're making sure","and they're making sure",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L287,"#000000",45,3,18);
tm(L287,20.6667,21.6667);
reveal(L287,20.6667,21.5333);
var L288=T(cMain,"CAP 29 - that the property","that the property",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L288,"#000000",45,3,18);
tm(L288,21.6667,22.4333);
reveal(L288,21.6667,22.0667);
var L289=T(cMain,"CAP 30 - is","is",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L289,"#000000",45,3,18);
tm(L289,22.4333,22.4333);
reveal(L289,22.4333,22.5667);
var L290=T(cMain,"CAP 31 - when compared to","when compared to",F.i600,58,"#FFFFFF",540,1694.46,"c",-0.5);
dshadow(L290,"#000000",45,3,18);
tm(L290,23.8,24.4333);
reveal(L290,23.8,24.3667);
var L291=T(cMain,"CAP 32 - other homes","other homes",F.i600,58,"#FFFFFF",540,1694.46,"c",-0.5);
dshadow(L291,"#000000",45,3,18);
tm(L291,24.4333,24.9333);
reveal(L291,24.4333,24.7667);
var L292=T(cMain,"CAP 33 - in that neighborhood.","in that neighborhood.",F.i600,58,"#FFFFFF",540,1694.46,"c",-0.5);
dshadow(L292,"#000000",45,3,18);
tm(L292,24.9333,25.6);
reveal(L292,24.9333,25.3);
var L293=T(cMain,"CAP 34 - So a home inspection","So a home inspection",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L293,"#000000",45,3,18);
tm(L293,25.6,26.2333);
reveal(L293,25.6,26.0333);
var L294=T(cMain,"CAP 35 - is your own inspection","is your own inspection",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L294,"#000000",45,3,18);
tm(L294,26.2333,27.3333);
reveal(L294,26.2333,27.0667);
var L295=T(cMain,"CAP 36 - and you can choose","and you can choose",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L295,"#000000",45,3,18);
tm(L295,27.3333,28.1667);
reveal(L295,27.3333,28.0667);
var L296=T(cMain,"CAP 37 - to do what you want with it.","to do what you want with it.",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L296,"#000000",45,3,18);
tm(L296,28.1667,29.4333);
reveal(L296,28.1667,29.2333);
var L297=T(cMain,"CAP 38 - An appraiser, again,","An appraiser, again,",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L297,"#000000",45,3,18);
tm(L297,29.4333,30.1);
reveal(L297,29.4333,29.9333);
var L298=T(cMain,"CAP 39 - is someone who comes","is someone who comes",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L298,"#000000",45,3,18);
tm(L298,30.1,30.6667);
reveal(L298,30.1,30.5667);
var L299=T(cMain,"CAP 40 - on behalf of a bank","on behalf of a bank",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L299,"#000000",45,3,18);
tm(L299,30.6667,31.6333);
reveal(L299,30.6667,31.5667);
hilite(L299,[4],"#F3A468");
var L300=T(cMain,"CAP 41 - and really is","and really is",F.i600,58,"#FFFFFF",540,1244.46,"c",-0.5);
dshadow(L300,"#000000",45,3,18);
tm(L300,31.6333,32.1667);
reveal(L300,31.6333,32.1333);

/* ---------------- finish ---------------- */
cMain.openInViewer();
var msg = "Done! Built 'Inspection vs Appraisal - MAIN'.\n\n";
msg += GLOW_FOUND ? ("Glow effect used: " + GLOW_FOUND + " (effect opacity 60%).\n") : "Deep Glow 2 was not found - a regular Glow was used instead (rename/replace if needed).\n";
if (ROT) msg += "Footage was stored sideways - rotated 90 degrees on each footage layer.\n";
if (WARN.length) msg += "\n" + WARN.join("\n");
alert(msg);
app.endUndoGroup();
})();
