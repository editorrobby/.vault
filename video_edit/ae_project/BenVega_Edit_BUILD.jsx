/*  ============================================================
    BEN VEGA - "3 WAYS TO BECOME A KICK-ASS VIDEO EDITOR"
    After Effects 2026 project builder (ExtendScript)

    HOW TO USE
    1. Install the fonts in the "fonts" folder (Montserrat + Inter), then restart AE.
    2. Put the original footage mp4 in the same folder as this script
       (or you will be asked to pick it).
    3. AE: File > Scripts > Run Script File...  > pick this .jsx
    4. Main comp: "MAIN | Ben Vega 3 Ways (1080x1920 30fps)"

    NOTES
    - Keyframes are linear on purpose (2 keyframes per move).
      Select keys and shape them in the Graph Editor / Easy Ease (F9).
    - Every graphic / text / shot is its own layer. Text is live text.
    - Captions use Expression Selectors (word timings) -> no keyframes.
    - Counters (3.0x, %), waveform & skill bar are driven by ONE slider
      each (2 keyframes) -> animate the slider in the graph editor.
    ============================================================ */
(function () {
    var FPS = 30, DUR = 663 / 30;
    function F(n) { return n / FPS; }
    function K(t) { return Math.round(t * FPS) / FPS; }             // snap to frame
    function IN(t) { return Math.ceil(t * FPS - 1e-6) / FPS; }      // first frame at/after t
    function C(h) { return [parseInt(h.substr(0, 2), 16) / 255, parseInt(h.substr(2, 2), 16) / 255, parseInt(h.substr(4, 2), 16) / 255]; }

    var COL = {
        deep: C("0F0D18"), indigo: C("1D1A2A"), card: C("231F36"), amber: C("F2B36B"), hot: C("FF8A3D"),
        light: C("FFD8A0"), blue: C("5A8CFF"), white: C("EDEAE6"), black: [0, 0, 0], dark: C("15121F")
    };

    /* ---------------- data (generated from the approved preview) ---------------- */
    var CHUNKS = [[2.74, 3.16, "Number one,", [2.74, 2.74]], [3.16, 3.84, "you need to be using", [3.16, 3.22, 3.36, 3.48, 3.58]], [4.94, 5.46, "This will make you", [4.94, 5.02, 5.16, 5.3]], [5.46, 6.02, "way faster", [5.46, 5.66]], [6.02, 6.36, "and", [6.02]], [7.16, 7.84, "no matter what", [7.16, 7.38, 7.6]], [7.84, 8.4, "editing software", [7.84, 8.12]], [8.4, 9.28, "that you're using.", [8.4, 8.66, 8.8]], [9.28, 9.88, "Number two,", [9.28, 9.32]], [9.88, 10.48, "you need to be", [9.88, 9.96, 10.24, 10.36]], [11.82, 12.42, "Sound design can make", [11.82, 11.9, 12.12, 12.28]], [12.42, 13.52, "a really boring video", [12.42, 12.54, 12.84, 13.16]], [13.52, 14.22, "into a really", [13.52, 13.82, 14.02]], [14.22, 15.12, "exciting video.", [14.22, 14.58]], [15.12, 16.18, "And last but not least,", [15.12, 15.18, 15.38, 15.58, 15.72]], [17.92, 18.32, "Practice editing", [17.92, 17.92]], [18.32, 19.16, "all different types", [18.32, 18.64, 18.9]], [19.16, 19.64, "of projects", [19.16, 19.32]], [19.64, 20.66, "in order to improve", [19.64, 19.88, 20.04, 20.3]], [20.66, 21.32, "your storytelling", [20.66, 20.84]], [21.32, 22.1, "abilities.", [21.32]]];
    var BARS = [[22, 63.2], [30, 147.7], [38, 115.4], [26, 80.5], [34, 125.6], [22, 94.2], [30, 128.9], [38, 173.3], [26, 103.0], [34, 118.3], [22, 162.8], [30, 41.7], [38, 187.0], [26, 155.7], [34, 103.8], [22, 173.4], [30, 151.3], [38, 116.3], [26, 195.7], [34, 119.1], [22, 135.7], [30, 203.4], [38, 85.9], [26, 167.1], [34, 154.6], [22, 102.9], [30, 175.9], [38, 176.3], [26, 70.7], [34, 159.9], [22, 103.9], [30, 116.0], [38, 182.9], [26, 107.6], [34, 108.7], [22, 113.9], [30, 78.7], [38, 129.9], [26, 143.9], [34, 45.2]];
    var AUDW = [8.0, 40.6, 53.9, 42.6, 18.6, 15.5, 16.6, 10.0, 16.7, 8.4, 30.8, 50.1, 49.2, 24.4, 27.0, 51.6, 51.7, 31.1, 8.9, 19.7, 13.8, 13.2, 13.4, 18.8, 41.4, 51.7, 38.0, 10.6, 43.0, 55.8, 43.5, 17.9, 17.8, 20.1, 9.7, 14.0, 9.4, 30.0, 48.1, 46.6, 21.7, 29.5, 53.6, 53.0, 31.1, 10.6, 22.8, 17.6, 9.9, 11.6, 18.8, 39.7, 49.2, 35.3, 13.2, 45.2, 57.3, 44.0, 16.9, 20.4, 23.8, 13.3, 11.5, 10.1, 28.9, 45.7, 43.8, 19.0, 31.8, 55.4, 53.8, 30.6, 12.6, 26.1, 21.3, 9.2, 10.1, 18.3, 37.7, 46.4, 32.4, 15.7, 47.1, 58.5];

    var warnings = [];

    /* ---------------- generic helpers ---------------- */
    function key(prop, t0, v0, t1, v1) { prop.setValueAtTime(K(t0), v0); prop.setValueAtTime(K(t1), v1); }
    function span(l, a, b) { l.inPoint = IN(a); l.outPoint = Math.min(DUR, IN(b)); }
    function fxp(fx, names) { for (var i = 0; i < names.length; i++) { try { var p = fx.property(names[i]); if (p) return p; } catch (e) { } } return null; }
    function setFx(fx, names, v) { var p = fxp(fx, names); if (p) { try { p.setValue(v); } catch (e) { } } return p; }
    function addFx(layer, match, nm) { var fx = layer.property("ADBE Effect Parade").addProperty(match); if (nm) fx.name = nm; return fx; }

    var FONTS = {
        "Montserrat|SemiBold": "Montserrat-SemiBold", "Montserrat|Bold": "Montserrat-Bold", "Montserrat|ExtraBold": "Montserrat-ExtraBold", "Montserrat|Black": "Montserrat-Black",
        "Inter|SemiBold": "Inter-SemiBold", "Inter|Bold": "Inter-Bold", "Inter|ExtraBold": "Inter-ExtraBold"
    };
    function psFont(fam, style) {
        try {
            if (app.fonts && app.fonts.getFontsByFamilyNameAndStyleName) {
                var a = app.fonts.getFontsByFamilyNameAndStyleName(fam, style);
                if (a && a.length) return a[0].postScriptName;
                if (warnings.join().indexOf(fam + " " + style) < 0) warnings.push("Font not installed: " + fam + " " + style);
            }
        } catch (e) { }
        return FONTS[fam + "|" + style];
    }

    // text layer. just: "C" center, "L" left, "R" right
    function txt(comp, name, s, fam, style, size, color, x, y, just, trackPx) {
        var l = comp.layers.addText(s);
        l.name = name;
        var sp = l.property("ADBE Text Properties").property("ADBE Text Document");
        var td = sp.value;
        try { td.resetCharStyle(); td.resetParagraphStyle(); } catch (e) { }
        td.font = psFont(fam, style);
        td.fontSize = size;
        td.applyFill = true; td.fillColor = color;
        td.applyStroke = false;
        td.tracking = Math.round((trackPx || 0) / size * 1000);
        td.justification = (just == "L") ? ParagraphJustification.LEFT_JUSTIFY : (just == "R") ? ParagraphJustification.RIGHT_JUSTIFY : ParagraphJustification.CENTER_JUSTIFY;
        sp.setValue(td);
        l.property("ADBE Transform Group").property("ADBE Position").setValue([x, y]);
        return l;
    }
    function shadow(l, dist, soft, op) {
        var fx = addFx(l, "ADBE Drop Shadow", "Drop Shadow");
        setFx(fx, ["ADBE Drop Shadow-0001"], [0, 0, 0]);
        var dop = fxp(fx, ["ADBE Drop Shadow-0002"]);
        try { dop.setValue((dop.hasMax && dop.maxValue > 100) ? op * 2.55 : op); } catch (e) { }
        setFx(fx, ["ADBE Drop Shadow-0003"], 180);
        setFx(fx, ["ADBE Drop Shadow-0004"], dist);
        setFx(fx, ["ADBE Drop Shadow-0005"], soft);
    }
    // gradient ramp that follows the layer bounds (works on text + shape layers)
    function ramp(l, c1, c2, dir, blendExpr) {
        var fx = addFx(l, "ADBE Ramp", "Gradient Ramp");
        var a, b;
        if (dir == "h") { a = "var r=sourceRectAtTime(time,false);[r.left,r.top+r.height/2]"; b = "var r=sourceRectAtTime(time,false);[r.left+r.width,r.top+r.height/2]"; }
        else if (dir == "d") { a = "var r=sourceRectAtTime(time,false);[r.left,r.top]"; b = "var r=sourceRectAtTime(time,false);[r.left+r.width,r.top+r.height]"; }
        else { a = "var r=sourceRectAtTime(time,false);[r.left+r.width/2,r.top]"; b = "var r=sourceRectAtTime(time,false);[r.left+r.width/2,r.top+r.height]"; }
        fxp(fx, ["ADBE Ramp-0001"]).expression = a;
        setFx(fx, ["ADBE Ramp-0002"], c1);
        fxp(fx, ["ADBE Ramp-0003"]).expression = b;
        setFx(fx, ["ADBE Ramp-0004"], c2);
        if (blendExpr) fxp(fx, ["ADBE Ramp-0007"]).expression = blendExpr;
        return fx;
    }
    function gold(l) { ramp(l, COL.light, COL.hot, "v"); }
    // Deep Glow 2 (light). Falls back to built-in Glow if the plugin is not found.
    function glow(l) {
        var names = ["Deep Glow 2", "PEDG2", "Deep Glow", "PEDG"];
        var eff = l.property("ADBE Effect Parade");
        for (var i = 0; i < names.length; i++) {
            try {
                if (eff.canAddProperty(names[i])) {
                    var fx = eff.addProperty(names[i]);
                    setFx(fx, ["Radius"], 45);
                    setFx(fx, ["Exposure"], 0.35);
                    return fx;
                }
            } catch (e) { }
        }
        if (warnings.join().indexOf("Deep Glow") < 0) warnings.push("Deep Glow 2 not found -> used built-in Glow. Replace the 'Glow (fallback)' effects with Deep Glow 2.");
        var g = addFx(l, "ADBE Glo2", "Glow (fallback)");
        setFx(g, ["Glow Threshold"], 60); setFx(g, ["Glow Radius"], 30); setFx(g, ["Glow Intensity"], 0.6);
        return g;
    }
    function wipeIn(l, t, y0) {   // Linear Wipe reveal + slide (2 keys each)
        var fx = addFx(l, "ADBE Linear Wipe", "Wipe Reveal");
        setFx(fx, ["ADBE Linear Wipe-0002"], 0);
        setFx(fx, ["ADBE Linear Wipe-0003"], 40);
        key(fxp(fx, ["ADBE Linear Wipe-0001"]), t, 100, t + 0.25, 0);
        var p = l.property("ADBE Transform Group").property("ADBE Position");
        var v = p.value; key(p, t, [v[0], v[1] + (y0 || 40)], t + 0.25, v);
    }
    function pop(l, t, from, dur) {  // scale pop + fade in (overshoot -> do it in the graph editor)
        var tr = l.property("ADBE Transform Group");
        key(tr.property("ADBE Scale"), t, [from, from], t + (dur || 0.33), [100, 100]);
        key(tr.property("ADBE Opacity"), t, 0, t + 0.15, 100);
    }
    function slideUp(l, t, dy) {
        var tr = l.property("ADBE Transform Group"); var p = tr.property("ADBE Position"); var v = p.value;
        key(p, t, [v[0], v[1] + (dy || 70)], t + 0.3, v);
        key(tr.property("ADBE Opacity"), t, 0, t + 0.15, 100);
    }
    // parent keeping coordinates: child given in COMP coordinates, parent must be untransformed at this point
    function parentTo(child, par, followOpacity) {
        var pp = par.property("ADBE Transform Group").property("ADBE Position").value;
        var pa = par.property("ADBE Transform Group").property("ADBE Anchor Point").value;
        var cp = child.property("ADBE Transform Group").property("ADBE Position");
        var v = cp.value;
        child.setParentWithJump(par);
        cp.setValue([v[0] - pp[0] + pa[0], v[1] - pp[1] + pa[1]]);
        if (followOpacity !== false) child.property("ADBE Transform Group").property("ADBE Opacity").expression = "parent.transform.opacity";
        child.inPoint = par.inPoint; child.outPoint = par.outPoint;
    }

    /* ---------------- shape helpers ---------------- */
    function shp(comp, name, pos) {
        var l = comp.layers.addShape(); l.name = name;
        l.property("ADBE Transform Group").property("ADBE Position").setValue(pos);
        return l;
    }
    function grp(l, name, pos) {
        var g = l.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
        g.name = name;
        if (pos) g.property("ADBE Vector Transform Group").property("ADBE Vector Position").setValue(pos);
        return l.property("ADBE Root Vectors Group").property(name);
    }
    function gc(l, name) { return l.property("ADBE Root Vectors Group").property(name).property("ADBE Vectors Group"); }
    function paint(l, name, fill, fillOp, stroke, sw, strokeOp, cap) {
        if (stroke) {
            var s = gc(l, name).addProperty("ADBE Vector Graphic - Stroke");
            s.property("ADBE Vector Stroke Color").setValue(stroke);
            s.property("ADBE Vector Stroke Width").setValue(sw);
            s.property("ADBE Vector Stroke Opacity").setValue(strokeOp == null ? 100 : strokeOp);
            if (cap) { gc(l, name).property("ADBE Vector Graphic - Stroke").property("ADBE Vector Stroke Line Cap").setValue(2); gc(l, name).property("ADBE Vector Graphic - Stroke").property("ADBE Vector Stroke Line Join").setValue(2); }
        }
        if (fill) {
            var f = gc(l, name).addProperty("ADBE Vector Graphic - Fill");
            f.property("ADBE Vector Fill Color").setValue(fill);
            f.property("ADBE Vector Fill Opacity").setValue(fillOp == null ? 100 : fillOp);
        }
    }
    function rect(l, name, size, round, pos, fill, fillOp, stroke, sw, strokeOp) {
        grp(l, name, pos);
        var r = gc(l, name).addProperty("ADBE Vector Shape - Rect");
        r.property("ADBE Vector Rect Size").setValue(size);
        gc(l, name).property("ADBE Vector Shape - Rect").property("ADBE Vector Rect Roundness").setValue(round);
        paint(l, name, fill, fillOp, stroke, sw, strokeOp);
    }
    function ellipse(l, name, size, pos, fill, fillOp, stroke, sw, strokeOp) {
        grp(l, name, pos);
        gc(l, name).addProperty("ADBE Vector Shape - Ellipse").property("ADBE Vector Ellipse Size").setValue(size);
        paint(l, name, fill, fillOp, stroke, sw, strokeOp);
    }
    // path from points (absolute in group space). segs: [[x,y,inX,inY,outX,outY],...]
    function mkShape(pts, closed) {
        var s = new Shape(); var v = [], it = [], ot = [];
        for (var i = 0; i < pts.length; i++) { v.push([pts[i][0], pts[i][1]]); it.push([pts[i][2] || 0, pts[i][3] || 0]); ot.push([pts[i][4] || 0, pts[i][5] || 0]); }
        s.vertices = v; s.inTangents = it; s.outTangents = ot; s.closed = !!closed; return s;
    }
    function path(l, name, paths, closed, pos, scale) {   // paths: array of point lists (several sub paths in one group)
        grp(l, name, pos);
        for (var k = 0; k < paths.length; k++) {
            var p = gc(l, name).addProperty("ADBE Vector Shape - Group");
            p.property("ADBE Vector Shape").setValue(mkShape(paths[k], closed));
        }
        if (scale) l.property("ADBE Root Vectors Group").property(name).property("ADBE Vector Transform Group").property("ADBE Vector Scale").setValue([scale, scale]);
    }
    function ellShape(cx, cy, rx, ry) {
        var k = 0.5523;
        return mkShape([[cx, cy - ry, -rx * k, 0, rx * k, 0], [cx + rx, cy, 0, -ry * k, 0, ry * k], [cx, cy + ry, rx * k, 0, -rx * k, 0], [cx - rx, cy, 0, ry * k, 0, -ry * k]], true);
    }
    function rectShape(x0, y0, x1, y1) { return mkShape([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], true); }
    function mask(l, shape, feather, inverted) {
        var m = l.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
        m.property("ADBE Mask Shape").setValue(shape);
        m.property("ADBE Mask Feather").setValue(feather);
        if (inverted) m.inverted = true;
        return m;
    }
    function solid(comp, col, name, adj) {
        var l = comp.layers.addSolid(col, name, comp.width, comp.height, 1, comp.duration);
        if (adj) l.adjustmentLayer = true;
        return l;
    }
    function matte(l, m) {
        try { l.setTrackMatte(m, TrackMatteType.ALPHA); m.enabled = false; return true; } catch (e) { return false; }
    }
    function same(l, ref) { l.inPoint = ref.inPoint; l.outPoint = ref.outPoint; }
    function label(l, n) { try { l.label = n; } catch (e) { } }

    /* ---------------- 24px icon glyphs (from the preview SVGs) ---------------- */
    function iconGlyph(comp, name, kind, cx, cy, px, color) {
        var l = shp(comp, name, [cx, cy]); var s = px / 24;
        if (kind == "film") {
            rect(l, "Frame", [18, 16], 2.5, [0, 0], null, 0, color, 2);
            path(l, "Holes", [[[-4.5, -8], [-4.5, 8]], [[4.5, -8], [4.5, 8]], [[-9, -2.7], [-4.5, -2.7]], [[-9, 2.7], [-4.5, 2.7]], [[4.5, -2.7], [9, -2.7]], [[4.5, 2.7], [9, 2.7]]], false, [0, 0]);
            paint(l, "Holes", null, 0, color, 2);
        } else if (kind == "play") {
            path(l, "Play", [[[-3.5, -6.5], [6.5, 0], [-3.5, 6.5]]], true, [0, 0]);
            paint(l, "Play", color, 100, color, 1.5, 100, true);
        } else if (kind == "wave") {
            path(l, "Wave", [[[-8, 0], [-6.5, 0]], [[-4, -4], [-4, 4]], [[0, -7.5], [0, 7.5]], [[4, -3.5], [4, 3.5]], [[8, -1], [8, 1]]], false, [0, 0]);
            paint(l, "Wave", null, 0, color, 2.4, 100, true);
        } else if (kind == "bolt") {
            path(l, "Bolt", [[[1, -10], [-8, 2], [-1, 2], [-2, 10], [7, -2], [0, -2]]], true, [0, 0]);
            paint(l, "Bolt", color, 100);
        } else if (kind == "note") {
            path(l, "Stem", [[[-3, 6], [-3, -6], [8, -8], [8, 4]]], false, [0, 0]);
            paint(l, "Stem", null, 0, color, 2.4, 100, true);
            ellipse(l, "Dot1", [5.2, 5.2], [-5.5, 6], color, 100);
            ellipse(l, "Dot2", [5.2, 5.2], [5.5, 4], color, 100);
        } else if (kind == "film2") {
            rect(l, "Frame", [18, 14], 2.5, [0, 0], null, 0, color, 2.2);
            path(l, "Lines", [[[-9, -2], [9, -2]], [[-4, -7], [-4, -2]], [[1, -7], [1, -2]], [[6, -7], [6, -2]]], false, [0, 0]);
            paint(l, "Lines", null, 0, color, 2);
        } else if (kind == "clap") {
            path(l, "Body", [[[-8, -2], [8, -2], [8, 7], [-8, 7]]], true, [0, 0]);
            paint(l, "Body", null, 0, color, 2.2, 100, true);
            path(l, "Top", [[[-8, -2], [-6.6, -7.2], [7.6, -8], [8, -2]], [[-3.5, -7.4], [-2, -2]], [[1.5, -7.7], [3, -2]]], false, [0, 0]);
            paint(l, "Top", null, 0, color, 2, 100, true);
        } else if (kind == "check") {
            path(l, "Check", [[[-7, 0.5], [-2.5, 5], [7, -4.5]]], false, [0, 0]);
            paint(l, "Check", null, 0, color, 3.3, 100, true);
        } else if (kind == "arrow") {
            path(l, "Arrow", [[[0, 7], [0, -7]], [[-6.5, -0.5], [0, -7], [6.5, -0.5]]], false, [0, 0]);
            paint(l, "Arrow", null, 0, color, 3.2, 100, true);
        }
        l.property("ADBE Transform Group").property("ADBE Scale").setValue([s * 100, s * 100]);
        return l;
    }

    /* ---------------- glass card (rounded rect) ---------------- */
    function card(comp, name, cx, cy, w, h) {
        var l = shp(comp, name, [cx, cy]);
        rect(l, "Card", [w, h], 44, [0, 0], COL.card, 90, [1, 1, 1], 1.5, 11);
        shadow(l, 30, 90, 50);
        return l;
    }

    /* =====================================================================
       PROJECT
       ===================================================================== */
    app.beginUndoGroup("Build Ben Vega edit");
    var proj = app.project || app.newProject();

    // ---- footage
    var here = File($.fileName).parent;
    var foot = null, cands = here.getFiles("*.mp4");
    for (var i = 0; i < cands.length; i++) { if (/Ben[ _%20]*Vega/i.test(decodeURI(cands[i].name))) { foot = cands[i]; break; } }
    if (!foot && cands.length == 1) foot = cands[0];
    if (!foot) foot = File.openDialog("Select the ORIGINAL footage (Ben Vega talking head .mp4)");
    if (!foot) { alert("No footage selected - cancelled."); return; }

    var fRoot = proj.items.addFolder("BEN VEGA EDIT");
    var fComps = proj.items.addFolder("01 Main"); fComps.parentFolder = fRoot;
    var fPre = proj.items.addFolder("02 Precomps"); fPre.parentFolder = fRoot;
    var fFoot = proj.items.addFolder("03 Footage"); fFoot.parentFolder = fRoot;

    var footItem = proj.importFile(new ImportOptions(foot));
    footItem.parentFolder = fFoot;

    // ---- source precomp (vertical 1080x1920, handles phone rotation flag)
    var src = proj.items.addComp("FOOTAGE | Source 1080x1920", 1080, 1920, 1, DUR, FPS);
    src.parentFolder = fPre;
    var fl = src.layers.add(footItem);
    fl.audioEnabled = false;
    var ft = fl.property("ADBE Transform Group");
    ft.property("ADBE Position").setValue([540, 960]);
    if (footItem.width > footItem.height) {      // AE ignored the rotation flag -> rotate it ourselves
        ft.property("ADBE Rotation").setValue(90);
        ft.property("ADBE Scale").setValue([1920 / footItem.width * 100, 1920 / footItem.width * 100]);
        warnings.push("Footage was sideways -> rotated 90 deg inside 'FOOTAGE | Source'. If he is upside down, set Rotation to -90 there.");
    } else {
        ft.property("ADBE Scale").setValue([1080 / footItem.width * 100, 1080 / footItem.width * 100]);
    }

    // ---- main comp
    var comp = proj.items.addComp("MAIN | Ben Vega 3 Ways (1080x1920 30fps)", 1080, 1920, 1, DUR, FPS);
    comp.parentFolder = fComps;
    comp.bgColor = COL.deep;
    var mk = [[0, "HOOK"], [F(74), "01 SHORTCUTS"], [F(275), "02 SOUND DESIGN"], [F(450), "03 STORYTELLING"]];
    for (i = 0; i < mk.length; i++) comp.markerProperty.setValueAtTime(mk[i][0], new MarkerValue(mk[i][1]));

    /* ---------------- AUDIO ---------------- */
    var aud = comp.layers.add(footItem);
    aud.name = "AUDIO | Original voice";
    aud.enabled = false;            // video off, audio on
    label(aud, 10);

    /* ---------------- SHOTS (cut on action / punch-ins) ---------------- */
    var SHOTS = [[0, 1.36, 100, 103, "wide"], [1.36, F(74), 112, 115, "punch - kick-ass"], [F(74), F(146), 112, 115, "punch - number one"],
        [F(146), 7.16, 100, 103, "wide - way faster"], [7.16, F(275), 112, 115, "punch - any software"], [F(275), F(350), 112, 115, "punch - number two"],
        [F(350), 13.52, 100, 103, "wide - boring"], [13.52, F(450), 115, 118, "punch - exciting"], [F(450), F(529), 112, 115, "punch - storytelling"],
        [F(529), 19.64, 100, 103, "wide - projects"], [19.64, DUR, 112, 115, "punch - level up"]];
    for (i = 0; i < SHOTS.length; i++) {
        var s = SHOTS[i];
        var sl = comp.layers.add(src);
        sl.name = "SHOT " + (i < 9 ? "0" : "") + (i + 1) + " | " + s[4];
        sl.collapseTransformation = true;
        var st = sl.property("ADBE Transform Group");
        st.property("ADBE Anchor Point").setValue([540, 620]);
        st.property("ADBE Position").setValue([540, 620]);
        span(sl, s[0], s[1]);
        key(st.property("ADBE Scale"), IN(s[0]), [s[2], s[2]], IN(s[1]) - 1 / FPS, [s[3], s[3]]);
        label(sl, 9);
    }

    /* ---------------- GRADE / LOOKS ---------------- */
    var grade = solid(comp, COL.black, "ADJ | Color Grade (light)", true);
    setFx(addFx(grade, "ADBE Brightness & Contrast 2", "Contrast"), ["ADBE Brightness & Contrast 2-0002"], 12);
    try { var vib = addFx(grade, "ADBE Vibrance", "Vibrance"); setFx(vib, ["Vibrance"], 15); setFx(vib, ["Saturation"], 10); }
    catch (e) { warnings.push("Vibrance effect not added - add Lumetri/Vibrance (+15) on 'ADJ | Color Grade' if you want."); }
    label(grade, 5);

    var bor = solid(comp, COL.black, "ADJ | Boring - desaturate", true);
    span(bor, 12.84, 13.52);
    var tint = addFx(bor, "ADBE Tint", "Tint");
    key(fxp(tint, ["ADBE Tint-0003"]), 12.84, 0, 13.10, 85);
    label(bor, 5);

    var vig = solid(comp, COL.deep, "LOOK | Vignette");
    mask(vig, ellShape(540, 730, 864, 1152), [600, 600], true);
    vig.property("ADBE Transform Group").property("ADBE Opacity").setValue(55);
    label(vig, 5);

    var grd = solid(comp, COL.deep, "LOOK | Bottom gradient (caption backing)");
    mask(grd, rectShape(-200, 1300, 1280, 2400), [0, 700], false);
    grd.property("ADBE Transform Group").property("ADBE Opacity").setValue(90);
    label(grd, 5);

    /* =====================================================================
       HOOK  0 - 2.47s
       ===================================================================== */
    var h0a = txt(comp, "HOOK | Row 1 - HERE'S 3 WAYS TO BECOME A", "HERE'S 3 WAYS TO BECOME A", "Montserrat", "SemiBold", 60, COL.white, 540, 1273, "C", 3);
    span(h0a, 0, F(74)); shadow(h0a, 6, 30, 55);
    wordReveal(h0a, [0, 0.38, 0.58, 0.82, 1.0, 1.22], 30, null);
    colorWord(h0a, 2, COL.amber);

    var h0b = txt(comp, "HOOK | KICK-ASS (gold)", "KICK-ASS", "Montserrat", "Black", 168, COL.white, 540, 1442, "C", 0);
    span(h0b, 1.36, F(74));
    h0b.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([0, -60]);
    h0b.property("ADBE Transform Group").property("ADBE Position").setValue([540, 1382]);
    gold(h0b); glow(h0b); pop(h0b, 1.36, 0, 0.3);

    var h0c = txt(comp, "HOOK | VIDEO EDITOR", "VIDEO EDITOR", "Montserrat", "ExtraBold", 96, COL.white, 540, 1571, "C", 2);
    span(h0c, 1.8, F(74)); shadow(h0c, 6, 30, 55);
    wordReveal(h0c, [1.8, 2.06], 50, null);
    label(h0a, 11); label(h0b, 11); label(h0c, 11);

    /* =====================================================================
       01 SHORTCUTS
       ===================================================================== */
    var keys = [["CTRL", 314, 300, 64], ["C", 595, 190, 78], ["V", 821, 190, 78]];
    var press = [4.24, 4.36, 4.50];
    for (i = 0; i < 3; i++) {
        var kc = shp(comp, "01 KEY | " + keys[i][0], [keys[i][1], 1200]);
        rect(kc, "Key top", [keys[i][2], 190], 34, [0, 0], C("2E2A45"), 100, [1, 1, 1], 1.5, 14);
        rect(kc, "Key shadow", [keys[i][2], 190], 34, [0, 16], C("0B0914"), 100);
        kc.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([0, 95]);
        span(kc, 3.84 + i * 0.08, F(146));
        var kt = txt(comp, "01 KEY TEXT | " + keys[i][0], keys[i][0], "Inter", "ExtraBold", keys[i][3], COL.amber, keys[i][1], 1105 + keys[i][3] * 0.36, "C", 0);
        parentTo(kt, kc);
        pop(kc, 3.84 + i * 0.08, 0, 0.3);
        var kp = kc.property("ADBE Transform Group").property("ADBE Position");
        kp.setValueAtTime(K(press[i]), [keys[i][1], 1200]); kp.setValueAtTime(K(press[i] + 0.1), [keys[i][1], 1214]); kp.setValueAtTime(K(press[i] + 0.2), [keys[i][1], 1200]);
        label(kc, 2); label(kt, 2);
    }
    var h1a = txt(comp, "01 TITLE | KEYBOARD", "KEYBOARD", "Montserrat", "Black", 132, COL.white, 540, 1428, "C", 0);
    span(h1a, 3.84, F(146)); shadow(h1a, 6, 30, 55); wipeIn(h1a, 3.84, 40);
    var h1b = txt(comp, "01 TITLE | SHORTCUTS (gold)", "SHORTCUTS", "Montserrat", "Black", 132, COL.white, 540, 1568, "C", 0);
    span(h1b, 4.24, F(146)); gold(h1b); glow(h1b); wipeIn(h1b, 4.24, 40);
    label(h1a, 11); label(h1b, 11);

    // ---- speed gauge card
    var gT = 4.94, gEnd = 7.16;
    var gc0 = card(comp, "01 CARD | Editing speed", 540, 1315, 820, 470); span(gc0, gT, gEnd); label(gc0, 2);
    var gi = shp(comp, "01 CARD | icon bg", [202, 1146]); rect(gi, "Icon bg", [64, 64], 20, [0, 0], COL.amber, 16); parentTo(gi, gc0);
    var gb = iconGlyph(comp, "01 CARD | icon bolt", "bolt", 202, 1146, 34, COL.amber); parentTo(gb, gc0);
    var gh = txt(comp, "01 CARD | Editing speed (text)", "Editing speed", "Inter", "SemiBold", 36, COL.white, 256, 1159, "L", 0);
    gh.property("ADBE Transform Group").property("ADBE Opacity").setValue(75); parentTo(gh, gc0, false);
    var glive = shp(comp, "01 CARD | LIVE pill", [855, 1146]); rect(glive, "Pill", [112, 46], 23, [0, 0], COL.amber, 12); parentTo(glive, gc0);
    var glt = txt(comp, "01 CARD | LIVE", "LIVE", "Inter", "Bold", 26, COL.amber, 855, 1155, "C", 2); parentTo(glt, gc0);
    var kap = 127;
    var gtrack = shp(comp, "01 CARD | gauge track", [540, 1470]);
    path(gtrack, "Arc", [[[-230, 0, 0, 0, 0, -kap], [0, -230, -kap, 0, kap, 0], [230, 0, 0, -kap, 0, 0]]], false, [0, 0]);
    paint(gtrack, "Arc", null, 0, [1, 1, 1], 34, 8, true); parentTo(gtrack, gc0);
    var garc = shp(comp, "01 CARD | gauge fill (trim)", [540, 1470]);
    path(garc, "Arc", [[[-230, 0, 0, 0, 0, -kap], [0, -230, -kap, 0, kap, 0], [230, 0, 0, -kap, 0, 0]]], false, [0, 0]);
    paint(garc, "Arc", null, 0, COL.amber, 34, 100, true);
    var trim = gc(garc, "Arc").addProperty("ADBE Vector Filter - Trim");
    key(gc(garc, "Arc").property("ADBE Vector Filter - Trim").property("ADBE Vector Trim End"), 5.46, 2, 6.10, 100);
    ramp(garc, COL.blue, COL.hot, "h"); parentTo(garc, gc0);
    var gnum = txt(comp, "01 CARD | speed counter (slider)", "1.0x", "Montserrat", "ExtraBold", 120, COL.white, 540, 1462, "C", 0);
    var gsl = addFx(gnum, "ADBE Slider Control", "Speed");
    key(fxp(gsl, ["ADBE Slider Control-0001"]), 5.46, 1, 6.10, 3);
    gnum.property("ADBE Text Properties").property("ADBE Text Document").expression = 'effect("Speed")("Slider").value.toFixed(1)+"x"';
    parentTo(gnum, gc0);
    var gf = txt(comp, "01 CARD | FASTER", "FASTER", "Inter", "SemiBold", 28, COL.white, 540, 1500, "C", 4);
    gf.property("ADBE Transform Group").property("ADBE Opacity").setValue(55); parentTo(gf, gc0, false);
    pop(gc0, gT, 60, 0.35);

    // ---- efficient pill
    var ep = shp(comp, "01 PILL | WAY MORE EFFICIENT", [540, 1636]); rect(ep, "Pill", [620, 96], 48, [0, 0], COL.amber, 100);
    span(ep, 6.36, gEnd); ramp(ep, COL.light, COL.hot, "h"); label(ep, 2);
    var epc = shp(comp, "01 PILL | check circle", [297, 1636]); ellipse(epc, "Circle", [46, 46], [0, 0], COL.indigo, 100);
    var epk = iconGlyph(comp, "01 PILL | check", "check", 297, 1636, 28, COL.amber);
    var ept = txt(comp, "01 PILL | text", "WAY MORE EFFICIENT", "Inter", "ExtraBold", 34, COL.indigo, 571, 1648, "C", 3);
    parentTo(epk, epc); parentTo(epc, ep); parentTo(ept, ep); same(epk, ep);
    slideUp(ep, 6.36, 70);
    key(epc.property("ADBE Transform Group").property("ADBE Scale"), 6.76, [0, 0], 6.98, [100, 100]);
    label(epc, 2); label(epk, 2); label(ept, 2);

    // ---- any software
    var aT = 7.84, aEnd = F(275);
    var al = txt(comp, "01 APPS | ANY EDITING SOFTWARE", "ANY EDITING SOFTWARE", "Inter", "ExtraBold", 36, COL.white, 540, 1115, "C", 8);
    span(al, aT, aEnd); shadow(al, 4, 20, 70); slideUp(al, aT, 70); label(al, 2);
    var apps = [[270, "8B7CF6", "3B2E8C", "film", 7.84, 8.40], [540, "7FA6FF", "2B4FC7", "play", 8.0, 8.55], [810, "FFD08A", "E0702E", "wave", 8.12, 8.70]];
    for (i = 0; i < 3; i++) {
        var ai = shp(comp, "01 APPS | icon " + (i + 1) + " (generic " + apps[i][3] + ")", [apps[i][0], 1295]);
        rect(ai, "Icon", [210, 210], 56, [0, 0], C(apps[i][1]), 100);
        span(ai, apps[i][4], aEnd); ramp(ai, C(apps[i][1]), C(apps[i][2]), "d"); shadow(ai, 30, 60, 50);
        var ag = iconGlyph(comp, "01 APPS | glyph " + (i + 1), apps[i][3], apps[i][0], 1295, 110, [1, 1, 1]); parentTo(ag, ai);
        var ac = shp(comp, "01 APPS | check badge " + (i + 1), [apps[i][0] + 86, 1209]);
        ellipse(ac, "Badge", [74, 74], [0, 0], COL.amber, 100, COL.indigo, 4, 100);
        var ack = iconGlyph(comp, "01 APPS | check " + (i + 1), "check", apps[i][0] + 86, 1209, 40, COL.indigo);
        parentTo(ack, ac); parentTo(ac, ai); same(ack, ai);
        pop(ai, apps[i][4], 60, 0.34);
        key(ac.property("ADBE Transform Group").property("ADBE Scale"), apps[i][5], [0, 0], apps[i][5] + 0.25, [100, 100]);
        label(ai, 2); label(ag, 2); label(ac, 2); label(ack, 2);
    }

    /* =====================================================================
       02 SOUND DESIGN
       ===================================================================== */
    var h2a = txt(comp, "02 TITLE | PRACTICE", "PRACTICE", "Montserrat", "SemiBold", 76, COL.white, 540, 1374, "C", 4);
    span(h2a, 10.30, F(350)); shadow(h2a, 6, 30, 55); wipeIn(h2a, 10.30, 40);
    var h2b = txt(comp, "02 TITLE | SOUND DESIGN (gold)", "SOUND DESIGN", "Montserrat", "Black", 114, COL.white, 540, 1505, "C", 0);
    span(h2b, 10.48, F(350)); gold(h2b); glow(h2b); wipeIn(h2b, 10.48, 40);
    label(h2a, 11); label(h2b, 11);

    var wT = 11.82, wEnd = F(450);
    var wc = card(comp, "02 CARD | Your video (waveform)", 540, 1325, 900, 470); span(wc, wT, wEnd); label(wc, 8);
    var wi = shp(comp, "02 CARD | icon bg", [162, 1156]); rect(wi, "Icon bg", [64, 64], 20, [0, 0], COL.blue, 18); parentTo(wi, wc);
    var wn = iconGlyph(comp, "02 CARD | icon note", "note", 162, 1156, 34, C("8FB0FF")); parentTo(wn, wc);
    var wh = txt(comp, "02 CARD | Your video (text)", "Your video", "Inter", "SemiBold", 36, COL.white, 216, 1169, "L", 0);
    wh.property("ADBE Transform Group").property("ADBE Opacity").setValue(75); parentTo(wh, wc, false);
    // waveform bars: one slider "Excite" (2 keys) drives all 40 bars
    var wb = shp(comp, "02 CARD | waveform bars (slider: Excite)", [0, 0]);
    wb.property("ADBE Transform Group").property("ADBE Position").setValue([0, 0]);
    var exs = addFx(wb, "ADBE Slider Control", "Excite");
    key(fxp(exs, ["ADBE Slider Control-0001"]), 14.02, 0, 14.63, 100);
    for (i = 0; i < BARS.length; i++) {
        var bn = "Bar " + (i + 1);
        grp(wb, bn, [151 + i * 20, 1381]);
        var br = gc(wb, bn).addProperty("ADBE Vector Shape - Rect");
        var pe = "var S=effect(\"Excite\")(\"Slider\")/100;var p=clamp((S*0.61-" + (i * 0.008).toFixed(3) + ")/0.3,0,1);";
        gc(wb, bn).property("ADBE Vector Shape - Rect").property("ADBE Vector Rect Size").expression = pe + "[12, linear(p,0,1," + BARS[i][0] + "," + BARS[i][1] + ")]";
        gc(wb, bn).property("ADBE Vector Shape - Rect").property("ADBE Vector Rect Roundness").setValue(6);
        paint(wb, bn, [0.93, 0.92, 0.9], 42);
        gc(wb, bn).property("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color").expression = pe + "linear(p,0,0.15,[0.93,0.92,0.9,1],[0.949,0.702,0.42,1])";
        gc(wb, bn).property("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Opacity").expression = pe + "linear(p,0,0.15,42,100)";
    }
    ramp(wb, COL.light, COL.blue, "v", 'var S=effect("Excite")("Slider");100-S');
    parentTo(wb, wc, true);
    // status pills
    var wbor = shp(comp, "02 CARD | pill BORING", [835, 1156]); rect(wbor, "Pill", [230, 58], 29, [0, 0], [1, 1, 1], 14);
    var wbt = txt(comp, "02 CARD | BORING", "BORING", "Inter", "ExtraBold", 28, COL.white, 835, 1166, "C", 3);
    parentTo(wbt, wbor); parentTo(wbor, wc, false); span(wbor, 12.84, 14.22); same(wbt, wbor); pop(wbor, 12.84, 60, 0.25);
    var wex = shp(comp, "02 CARD | pill EXCITING", [835, 1156]); rect(wex, "Pill", [230, 58], 29, [0, 0], COL.amber, 100); ramp(wex, COL.amber, COL.hot, "h");
    var wet = txt(comp, "02 CARD | EXCITING", "EXCITING", "Inter", "ExtraBold", 28, COL.indigo, 835, 1166, "C", 3);
    parentTo(wet, wex); parentTo(wex, wc, false); span(wex, 14.22, wEnd); same(wet, wex); pop(wex, 14.22, 60, 0.28);
    pop(wc, wT, 60, 0.35);
    var wl = [wi, wn, wh, wb, wbor, wbt, wex, wet]; for (i = 0; i < wl.length; i++) label(wl[i], 8);

    /* =====================================================================
       03 STORYTELLING
       ===================================================================== */
    var h3a = txt(comp, "03 TITLE | FOCUS ON", "FOCUS ON", "Montserrat", "SemiBold", 76, COL.white, 540, 1364, "C", 4);
    span(h3a, 16.18, F(529)); shadow(h3a, 6, 30, 55); wipeIn(h3a, 16.18, 40);
    var h3b = txt(comp, "03 TITLE | TELLING A STORY (gold)", "TELLING A STORY", "Montserrat", "Black", 100, COL.white, 540, 1482, "C", 0);
    span(h3b, 16.72, F(529)); gold(h3b); glow(h3b); wipeIn(h3b, 16.72, 40);
    var sk = shp(comp, "03 LIGHT STREAK (trim)", [0, 0]);
    sk.property("ADBE Transform Group").property("ADBE Position").setValue([0, 0]);
    path(sk, "Streak", [[[150, 1620, 0, 0, 230, 50], [930, 1560, -290, 115, 0, 0]]], false, [0, 0]);
    paint(sk, "Streak", null, 0, C("FFE7C4"), 7, 100, true);
    gc(sk, "Streak").addProperty("ADBE Vector Filter - Trim");
    key(gc(sk, "Streak").property("ADBE Vector Filter - Trim").property("ADBE Vector Trim End"), 17.15, 0, 17.45, 100);
    span(sk, 17.15, F(529)); glow(sk);
    label(h3a, 11); label(h3b, 11); label(sk, 11);

    // ---- timeline card
    var tT = 17.70, tEnd = 19.64;
    var tc = card(comp, "03 CARD | Your projects (timeline)", 540, 1315, 920, 470); span(tc, tT, tEnd); label(tc, 3);
    var ti = shp(comp, "03 CARD | icon bg", [152, 1146]); rect(ti, "Icon bg", [64, 64], 20, [0, 0], C("8B7CF6"), 20); parentTo(ti, tc);
    var tg = iconGlyph(comp, "03 CARD | icon", "film2", 152, 1146, 34, C("B3A8FF")); parentTo(tg, tc);
    var th = txt(comp, "03 CARD | Your projects (text)", "Your projects", "Inter", "SemiBold", 36, COL.white, 206, 1159, "L", 0);
    th.property("ADBE Transform Group").property("ADBE Opacity").setValue(75); parentTo(th, tc, false);
    var ttc = txt(comp, "03 CARD | timecode", "00:24", "Montserrat", "Bold", 30, COL.white, 960, 1157, "R", 0);
    ttc.property("ADBE Transform Group").property("ADBE Opacity").setValue(55); parentTo(ttc, tc, false);
    var ru = shp(comp, "03 CARD | ruler ticks", [0, 0]); ru.property("ADBE Transform Group").property("ADBE Position").setValue([0, 0]);
    rect(ru, "Minor", [2, 10], 0, [121, 1255], [0.93, 0.92, 0.9], 18);
    gc(ru, "Minor").addProperty("ADBE Vector Filter - Repeater");
    gc(ru, "Minor").property("ADBE Vector Filter - Repeater").property("ADBE Vector Repeater Copies").setValue(29);
    gc(ru, "Minor").property("ADBE Vector Filter - Repeater").property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position").setValue([30, 0]);
    rect(ru, "Major", [2, 22], 0, [121, 1249], [0.93, 0.92, 0.9], 35);
    gc(ru, "Major").addProperty("ADBE Vector Filter - Repeater");
    gc(ru, "Major").property("ADBE Vector Filter - Repeater").property("ADBE Vector Repeater Copies").setValue(8);
    gc(ru, "Major").property("ADBE Vector Filter - Repeater").property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position").setValue([120, 0]);
    parentTo(ru, tc);
    var lane = shp(comp, "03 CARD | video lane", [540, 1345]); rect(lane, "Lane", [840, 130], 26, [0, 0], COL.black, 28, [1, 1, 1], 1.5, 6); parentTo(lane, tc);
    var alane = shp(comp, "03 CARD | audio lane", [540, 1465]); rect(alane, "Lane", [840, 80], 22, [0, 0], COL.black, 22); parentTo(alane, tc);
    var aw = shp(comp, "03 CARD | audio waveform", [0, 0]); aw.property("ADBE Transform Group").property("ADBE Position").setValue([0, 0]);
    grp(aw, "Wave", [0, 0]);
    for (i = 0; i < AUDW.length; i++) {
        var x0 = 123 + i * 10, h = AUDW[i];
        gc(aw, "Wave").addProperty("ADBE Vector Shape - Group").property("ADBE Vector Shape").setValue(rectShape(x0, 1465 - h / 2, x0 + 5, 1465 + h / 2));
    }
    paint(aw, "Wave", C("7FA6FF"), 50); parentTo(aw, tc);
    var clips = [["VLOG", 220, 180, "7FA6FF", 18.32], ["AD", 390, 140, "F2B36B", 18.64], ["DOC", 555, 170, "B3A8FF", 18.90], ["MUSIC VIDEO", 800, 300, "FF9A57", 19.32]];
    var tl_layers = [ti, tg, th, ttc, ru, lane, alane, aw];
    for (i = 0; i < clips.length; i++) {
        var cl = shp(comp, "03 CLIP | " + clips[i][0], [clips[i][1], 1345]);
        rect(cl, "Clip", [clips[i][2], 110], 20, [0, 0], C(clips[i][3]), 100);
        shadow(cl, 10, 24, 35);
        var ctx = txt(comp, "03 CLIP TEXT | " + clips[i][0], clips[i][0], "Inter", "ExtraBold", 30, COL.dark, clips[i][1] - clips[i][2] / 2 + 22, 1356, "L", 0);
        parentTo(ctx, cl); parentTo(cl, tc, false); span(cl, clips[i][4], tEnd); same(ctx, cl);
        var cp = cl.property("ADBE Transform Group").property("ADBE Position"); var cv = cp.value;
        key(cp, clips[i][4], [cv[0] + 260, cv[1]], clips[i][4] + 0.3, cv);
        key(cl.property("ADBE Transform Group").property("ADBE Opacity"), clips[i][4], 0, clips[i][4] + 0.1, 100);
        tl_layers.push(cl, ctx);
    }
    var ph = shp(comp, "03 CARD | playhead", [122, 1372]);
    rect(ph, "Line", [4, 285], 0, [0, 0], COL.amber, 100);
    rect(ph, "Handle", [32, 32], 9, [0, -138], COL.amber, 100);
    parentTo(ph, tc);
    var php = ph.property("ADBE Transform Group").property("ADBE Position"); var phv = php.value;
    key(php, 17.92, phv, 19.62, [phv[0] + 840, phv[1]]);
    tl_layers.push(ph);
    pop(tc, tT, 60, 0.35);
    for (i = 0; i < tl_layers.length; i++) label(tl_layers[i], 3);

    // ---- skill card
    var kT = 19.72;
    var kcd = card(comp, "03 CARD | Storytelling skill", 540, 1270, 880, 300); span(kcd, kT, DUR); label(kcd, 4);
    var ki = shp(comp, "03 SKILL | icon bg", [182, 1196]); rect(ki, "Icon bg", [76, 76], 22, [0, 0], COL.amber, 16); parentTo(ki, kcd);
    var kg = iconGlyph(comp, "03 SKILL | icon clapper", "clap", 182, 1196, 40, COL.amber); parentTo(kg, kcd);
    var kh = txt(comp, "03 SKILL | Storytelling (text)", "Storytelling", "Inter", "Bold", 44, COL.white, 242, 1212, "L", 0); parentTo(kh, kcd);
    var kn = txt(comp, "03 SKILL | percent (slider)", "18%", "Montserrat", "ExtraBold", 72, COL.amber, 936, 1229, "R", 0);
    var ksl = addFx(kn, "ADBE Slider Control", "Progress");
    key(fxp(ksl, ["ADBE Slider Control-0001"]), 20.84, 18, 21.5, 100);
    kn.property("ADBE Text Properties").property("ADBE Text Document").expression = 'Math.round(effect("Progress")("Slider").value)+"%"';
    parentTo(kn, kcd);
    var ktr = shp(comp, "03 SKILL | bar track", [540, 1330]); rect(ktr, "Track", [792, 40], 20, [0, 0], [1, 1, 1], 8); parentTo(ktr, kcd);
    var kf = shp(comp, "03 SKILL | bar fill (follows Progress)", [540, 1330]);
    rect(kf, "Fill", [792, 40], 20, [0, 0], COL.amber, 100);
    gc(kf, "Fill").property("ADBE Vector Shape - Rect").property("ADBE Vector Rect Size").expression = 'var p=thisComp.layer("03 SKILL | percent (slider)").effect("Progress")("Slider")/100;[Math.max(40,792*p),40]';
    kf.property("ADBE Root Vectors Group").property("Fill").property("ADBE Vector Transform Group").property("ADBE Vector Position").expression = 'var s=content("Fill").content("Rectangle Path 1").size;[-396+s[0]/2,0]';
    ramp(kf, COL.blue, COL.hot, "h"); glow(kf); parentTo(kf, kcd);
    var kb1 = txt(comp, "03 SKILL | BEGINNER", "BEGINNER", "Inter", "SemiBold", 24, COL.white, 144, 1390, "L", 2);
    var kb2 = txt(comp, "03 SKILL | PRO", "PRO", "Inter", "SemiBold", 24, COL.white, 936, 1390, "R", 2);
    kb1.property("ADBE Transform Group").property("ADBE Opacity").setValue(45); kb2.property("ADBE Transform Group").property("ADBE Opacity").setValue(45);
    parentTo(kb1, kcd, false); parentTo(kb2, kcd, false);
    pop(kcd, kT, 60, 0.35);
    var kl = [ki, kg, kh, kn, ktr, kf, kb1, kb2]; for (i = 0; i < kl.length; i++) label(kl[i], 4);

    var lv = shp(comp, "03 PILL | LEVEL UP", [540, 1508]); rect(lv, "Pill", [440, 96], 48, [0, 0], COL.amber, 100);
    span(lv, 21.32, DUR); ramp(lv, COL.light, COL.hot, "h"); glow(lv);
    var lva = iconGlyph(comp, "03 PILL | arrow", "arrow", 418, 1508, 34, COL.indigo);
    var lvt = txt(comp, "03 PILL | LEVEL UP text", "LEVEL UP", "Inter", "ExtraBold", 36, COL.indigo, 566, 1521, "C", 3);
    parentTo(lva, lv); parentTo(lvt, lv); slideUp(lv, 21.32, 70);
    label(lv, 4); label(lva, 4); label(lvt, 4);

    /* =====================================================================
       CHAPTER CHIPS (top left)
       ===================================================================== */
    var chips = [["01", "SHORTCUTS", 3.55, F(275)], ["02", "SOUND DESIGN", 10.30, F(450)], ["03", "STORYTELLING", 16.12, DUR]];
    for (i = 0; i < chips.length; i++) {
        var cn = "CHIP " + chips[i][0];
        var cpl = shp(comp, cn + " | pill (auto width)", [56, 142]);
        rect(cpl, "Pill", [350, 92], 46, [175, 0], COL.card, 90, [1, 1, 1], 1.5, 11);
        span(cpl, chips[i][2] + 0.1, chips[i][3]);
        var clt = txt(comp, cn + " | label", chips[i][1], "Inter", "Bold", 32, COL.white, 152, 154, "L", 2);
        cpl.property("ADBE Root Vectors Group").property("Pill").property("ADBE Vectors Group").property("ADBE Vector Shape - Rect").property("ADBE Vector Rect Size").expression =
            'var r=thisComp.layer("' + cn + ' | label").sourceRectAtTime(time,false);[r.width+130,92]';
        cpl.property("ADBE Root Vectors Group").property("Pill").property("ADBE Vector Transform Group").property("ADBE Vector Position").expression =
            'var s=content("Pill").content("Rectangle Path 1").size;[s[0]/2,0]';
        var cci = shp(comp, cn + " | number circle", [103, 142]); ellipse(cci, "Circle", [62, 62], [0, 0], COL.amber, 100); ramp(cci, COL.light, COL.hot, "v");
        var cnt = txt(comp, cn + " | number", chips[i][0], "Montserrat", "Black", 28, COL.indigo, 103, 152, "C", 0);
        parentTo(clt, cpl); parentTo(cci, cpl); parentTo(cnt, cpl);
        var cpp = cpl.property("ADBE Transform Group").property("ADBE Position");
        key(cpp, chips[i][2] + 0.1, [-4, 142], chips[i][2] + 0.45, [56, 142]);
        key(cpl.property("ADBE Transform Group").property("ADBE Opacity"), chips[i][2] + 0.1, 0, chips[i][2] + 0.3, 100);
        label(cpl, 14); label(clt, 14); label(cci, 14); label(cnt, 14);
    }

    /* =====================================================================
       TRANSITIONS (adjustment layers: zoom blur into / out of cutaways)
       ===================================================================== */
    var CUTS = [[F(74), 3.55, 1, "SHORTCUTS"], [F(275), 10.30, 2, "SOUND DESIGN"], [F(450), 16.12, 3, "STORYTELLING"]];
    for (i = 0; i < CUTS.length; i++) {
        var c0 = CUTS[i][0], c1 = CUTS[i][1], nn = "0" + CUTS[i][2];
        var tin = solid(comp, COL.black, "TRANS " + nn + " | zoom blur IN", true);
        tin.inPoint = c0 - 5 / FPS; tin.outPoint = c0;
        zoomBlur(tin, c0 - 5 / FPS, 100, 0, c0 - 1 / FPS, 135, 18);
        var tout = solid(comp, COL.black, "TRANS " + nn + " | zoom blur OUT", true);
        tout.inPoint = IN(c1 - 8 / FPS); tout.outPoint = IN(c1);
        zoomBlur(tout, IN(c1 - 8 / FPS), 125, 16, IN(c1) - 1 / FPS, 100, 0);
        label(tin, 7); label(tout, 7);
    }
    function zoomBlur(l, t0, s0, b0, t1, s1, b1) {
        var tr = addFx(l, "ADBE Geometry2", "Transform (zoom)");
        setFx(tr, ["Anchor Point", "ADBE Geometry2-0001"], [540, 620]);
        setFx(tr, ["Position", "ADBE Geometry2-0002"], [540, 620]);
        key(fxp(tr, ["Scale", "ADBE Geometry2-0003"]), t0, s0, t1, s1);
        var bl = addFx(l, "ADBE Gaussian Blur 2", "Blur");
        setFx(bl, ["ADBE Gaussian Blur 2-0003"], 1);
        key(fxp(bl, ["ADBE Gaussian Blur 2-0001"]), t0, b0, t1, b1);
    }

    /* =====================================================================
       CUTAWAYS 01 / 02 / 03 (precomps)
       ===================================================================== */
    for (i = 0; i < CUTS.length; i++) {
        var cc0 = CUTS[i][0], cc1 = IN(CUTS[i][1]), n = CUTS[i][2], d = cc1 - cc0;
        var cw = proj.items.addComp("CUTAWAY 0" + n + " | " + CUTS[i][3], 1080, 1920, 1, d, FPS);
        cw.parentFolder = fPre;
        buildCutaway(cw, n, CUTS[i][3], d);
        var cwl = comp.layers.add(cw);
        cwl.name = "CUTAWAY 0" + n + " | " + CUTS[i][3];
        cwl.startTime = cc0;
        cwl.collapseTransformation = true;
        var ct = cwl.property("ADBE Transform Group");
        ct.property("ADBE Anchor Point").setValue([540, 820]); ct.property("ADBE Position").setValue([540, 820]);
        key(ct.property("ADBE Scale"), cc0, [135, 135], cc0 + 6 / FPS, [100, 100]);
        key(ct.property("ADBE Opacity"), cc1 - 8 / FPS, 100, cc1 - 1 / FPS, 0);
        var cbl = addFx(cwl, "ADBE Gaussian Blur 2", "Blur"); setFx(cbl, ["ADBE Gaussian Blur 2-0003"], 1);
        key(fxp(cbl, ["ADBE Gaussian Blur 2-0001"]), cc0, 18, cc0 + 6 / FPS, 0);
        label(cwl, 6);
    }
    function buildCutaway(cw, n, lab, d) {
        var bg = solid(cw, C("110F1C"), "BG");
        ramp(bg, C("171428"), C("0D0B16"), "v");
        fxp(bg.property("ADBE Effect Parade").property(1), ["ADBE Ramp-0001"]).expression = "";
        fxp(bg.property("ADBE Effect Parade").property(1), ["ADBE Ramp-0003"]).expression = "";
        setFx(bg.property("ADBE Effect Parade").property(1), ["ADBE Ramp-0001"], [540, 0]);
        setFx(bg.property("ADBE Effect Parade").property(1), ["ADBE Ramp-0003"], [540, 1920]);
        var ga = solid(cw, COL.amber, "GLOW amber"); mask(ga, ellShape(238, 346, 460, 460), [520, 520], false); ga.property("ADBE Transform Group").property("ADBE Opacity").setValue(30);
        var gbl = solid(cw, COL.blue, "GLOW blue"); mask(gbl, ellShape(886, 1651, 520, 520), [560, 560], false); gbl.property("ADBE Transform Group").property("ADBE Opacity").setValue(30);
        var r1 = shp(cw, "RING 1", [540, 820]); ellipse(r1, "Ring", [800, 800], [0, 0], null, 0, [1, 1, 1], 2, 12);
        var r1s = gc(r1, "Ring").property("ADBE Vector Graphic - Stroke").property("ADBE Vector Stroke Dashes");
        r1s.addProperty("ADBE Vector Stroke Dash 1").setValue(4);
        gc(r1, "Ring").property("ADBE Vector Graphic - Stroke").property("ADBE Vector Stroke Dashes").addProperty("ADBE Vector Stroke Gap 1").setValue(14);
        key(r1.property("ADBE Transform Group").property("ADBE Rotation"), 0, 0, d, 40);
        var r2 = shp(cw, "RING 2", [540, 820]); ellipse(r2, "Ring", [940, 940], [0, 0], null, 0, COL.amber, 3, 25);
        gc(r2, "Ring").property("ADBE Vector Graphic - Stroke").property("ADBE Vector Stroke Dashes").addProperty("ADBE Vector Stroke Dash 1").setValue(180);
        gc(r2, "Ring").property("ADBE Vector Graphic - Stroke").property("ADBE Vector Stroke Dashes").addProperty("ADBE Vector Stroke Gap 1").setValue(520);
        ellipse(r2, "Dot", [18, 18], [470, 0], COL.amber, 100);
        key(r2.property("ADBE Transform Group").property("ADBE Rotation"), 0, -30, d, 60);
        for (var k = 0; k < 3; k++) {
            var ds = shp(cw, "DASH " + (k + 1), [434 + k * 106, 475]);
            rect(ds, "Dash", [90, 10], 5, [0, 0], k < n ? COL.amber : COL.white, k < n ? 100 : 15);
            if (k == n - 1) { key(ds.property("ADBE Transform Group").property("ADBE Scale"), 0.25, [20, 100], 0.55, [100, 100]); glow(ds); }
        }
        var nul = cw.layers.addNull(); nul.name = "NUMBER CTRL (zoom through)";
        nul.property("ADBE Transform Group").property("ADBE Position").setValue([540, 820]);
        var z = txt(cw, "NUMBER | 0 (outline)", "0", "Montserrat", "Black", 520, COL.white, 370, 1006, "C", 0);
        var zs = z.property("ADBE Text Properties").property("ADBE Text Document"); var zd = zs.value;
        zd.applyFill = false; zd.applyStroke = true; zd.strokeColor = COL.white; zd.strokeWidth = 5; zs.setValue(zd);
        z.property("ADBE Transform Group").property("ADBE Opacity").setValue(55);
        var dm = shp(cw, "NUMBER | digit matte", [710, 820]); rect(dm, "Matte", [380, 520], 0, [0, 0], COL.white, 100);
        var dPrev = txt(cw, "NUMBER | digit " + (n - 1) + " (rolls out)", "" + (n - 1), "Montserrat", "Black", 520, COL.white, 710, 1006, "C", 0);
        var dNew = txt(cw, "NUMBER | digit " + n + " (rolls in)", "" + n, "Montserrat", "Black", 520, COL.white, 710, 1006, "C", 0);
        gold(dPrev); gold(dNew); glow(dNew);
        var parts = [z, dm, dPrev, dNew];
        for (var q = 0; q < parts.length; q++) parentTo(parts[q], nul, false);
        var pp = dPrev.property("ADBE Transform Group").property("ADBE Position"); var pv = pp.value;
        key(pp, 0.1, pv, 0.45, [pv[0], pv[1] - 520]);
        var np = dNew.property("ADBE Transform Group").property("ADBE Position"); var nv = np.value;
        key(np, 0.1, [nv[0], nv[1] + 520], 0.45, nv);
        var m1 = matte(dPrev, dm), m2 = matte(dNew, dm);
        if (!m1 || !m2) { dm.enabled = false; key(dPrev.property("ADBE Transform Group").property("ADBE Opacity"), 0.1, 100, 0.3, 0); }
        key(nul.property("ADBE Transform Group").property("ADBE Scale"), d - 8 / FPS, [100, 100], d - 1 / FPS, [500, 500]);
        var cl1 = txt(cw, "LABEL | " + lab, lab, "Inter", "ExtraBold", 46, COL.white, 540, 1195, "C", 12);
        key(cl1.property("ADBE Transform Group").property("ADBE Opacity"), 0.35, 0, 0.65, 100);
        key(cl1.property("ADBE Transform Group").property("ADBE Scale"), 0.35, [80, 100], 0.65, [100, 100]);
        var cl2 = txt(cw, "LABEL | WAY " + n + " OF 3", "WAY " + n + " OF 3", "Inter", "SemiBold", 30, COL.white, 540, 1259, "C", 6);
        key(cl2.property("ADBE Transform Group").property("ADBE Opacity"), 0.5, 0, 0.75, 50);
        var cp2 = cl2.property("ADBE Transform Group").property("ADBE Position"); key(cp2, 0.5, [540, 1279], 0.75, [540, 1259]);
        // shift whole cutaway composition timing: labels zoom out with the number via opacity of the precomp layer in MAIN
    }

    /* =====================================================================
       CAPTIONS (top) - word-by-word, active word amber, no keyframes
       ===================================================================== */
    for (i = 0; i < CHUNKS.length; i++) {
        var ch = CHUNKS[i];
        var cl0 = txt(comp, "CAPTION " + (i < 9 ? "0" : "") + (i + 1) + " | " + ch[2], ch[2], "Inter", "ExtraBold", 58, COL.white, 540, 1680, "C", 0);
        span(cl0, ch[0], ch[1]);
        shadow(cl0, 4, 22, 75);
        wordReveal(cl0, ch[3], 16, COL.amber);
        label(cl0, 1);
    }

    /* ---------------- text animator helpers (hoisted) ---------------- */
    function arr(a) { var s = []; for (var i = 0; i < a.length; i++) s.push(a[i].toFixed(3)); return "[" + s.join(",") + "]"; }
    // per-word reveal (opacity + y offset) and optional active-word colour, driven by word start times
    function wordReveal(l, times, dy, hiCol) {
        var tp = l.property("ADBE Text Properties");
        var a = tp.property("ADBE Text Animators").addProperty("ADBE Text Animator"); a.name = "Word Reveal";
        a = tp.property("ADBE Text Animators").property("Word Reveal");
        a.property("ADBE Text Animator Properties").addProperty("ADBE Text Opacity").setValue(0);
        a = tp.property("ADBE Text Animators").property("Word Reveal");
        a.property("ADBE Text Animator Properties").addProperty("ADBE Text Position 3D").setValue([0, dy, 0]);
        a = tp.property("ADBE Text Animators").property("Word Reveal");
        a.property("ADBE Text Selectors").addProperty("ADBE Text Expressible Selector");
        var sel = tp.property("ADBE Text Animators").property("Word Reveal").property("ADBE Text Selectors").property(1);
        try { sel.property("ADBE Text Range Type2").setValue(3); } catch (e) { }
        sel.property("ADBE Text Expressible Amount").expression = "var T=" + arr(times) + ";var i=Math.min(textIndex-1,T.length-1);100*(1-ease(time,T[i],T[i]+0.12,0,1))";
        if (hiCol) {
            var h = tp.property("ADBE Text Animators").addProperty("ADBE Text Animator"); h.name = "Active Word";
            h = tp.property("ADBE Text Animators").property("Active Word");
            h.property("ADBE Text Animator Properties").addProperty("ADBE Text Fill Color").setValue(hiCol);
            h = tp.property("ADBE Text Animators").property("Active Word");
            h.property("ADBE Text Selectors").addProperty("ADBE Text Expressible Selector");
            var s2 = tp.property("ADBE Text Animators").property("Active Word").property("ADBE Text Selectors").property(1);
            try { s2.property("ADBE Text Range Type2").setValue(3); } catch (e) { }
            s2.property("ADBE Text Expressible Amount").expression = "var T=" + arr(times) + ";var i=Math.min(textIndex-1,T.length-1);var t1=(i+1<T.length)?T[i+1]:T[i]+0.5;(time>=T[i]&&time<t1)?100:0";
        }
    }
    function colorWord(l, idx, col) {
        var tp = l.property("ADBE Text Properties");
        var a = tp.property("ADBE Text Animators").addProperty("ADBE Text Animator"); a.name = "Accent Word";
        tp.property("ADBE Text Animators").property("Accent Word").property("ADBE Text Animator Properties").addProperty("ADBE Text Fill Color").setValue(col);
        tp.property("ADBE Text Animators").property("Accent Word").property("ADBE Text Selectors").addProperty("ADBE Text Expressible Selector");
        var s = tp.property("ADBE Text Animators").property("Accent Word").property("ADBE Text Selectors").property(1);
        try { s.property("ADBE Text Range Type2").setValue(3); } catch (e) { }
        s.property("ADBE Text Expressible Amount").expression = "textIndex==" + idx + "?100:0";
    }

    comp.openInViewer();
    app.endUndoGroup();
    var msg = "Done! Open comp: " + comp.name + "\n\nLayers: " + comp.numLayers + "\nKeyframes are linear - shape them in the Graph Editor.";
    if (warnings.length) msg += "\n\nCHECK:\n- " + warnings.join("\n- ");
    alert(msg);
})();
