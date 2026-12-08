# Sprout: a simple character animation for Adobe Animate CC

![preview](preview/sprout_preview.gif)

Sprout is a small orange character who hops up and down and waves. The animation is a
1-second loop: 550 × 400 stage, 24 fps, 25 frames.

## Files

| File | What it is |
|---|---|
| `Sprout.fla` | The Animate project, zipped into an .fla |
| `Sprout_XFL/Sprout.xfl` | The same project as an uncompressed folder (Animate's "XFL" format) |
| `preview/sprout_preview.gif` | What the finished animation looks like |
| `build_sprout.py` | The Python script that generates all of the above |

## Opening it in Animate

1. In Animate, choose **File > Open** and select **`Sprout.fla`**.
2. If Animate won't open the .fla, open **`Sprout_XFL/Sprout.xfl`** instead. Keep the
   whole `Sprout_XFL` folder together. Then use **File > Save As… > Animate Document (*.fla)**
   to get a normal .fla.
3. Press **Ctrl+Enter** (Mac: **Cmd+Return**) to test it.

## How it's built

**Library (all graphic symbols)**

- `Body`: the body, belly, eyes, mouth, cheeks and leaf sprout. Each part is on its own layer.
- `Arm`: a capsule with a round hand. The registration point is at the shoulder, so it rotates from there.
- `Leg`: a capsule with a shoe. The registration point is at the hip.
- `Shadow`: a soft ellipse.
- `Character`: puts the parts together. Its own timeline animates the limbs.

**Main timeline (Scene 1)**, layers from top to bottom:

| Layer | Animation |
|---|---|
| Character | Classic tween: squash on landing (frames 1, 13, 25), stretch at the top of the hop (frames 7, 19), with easing |
| Shadow | Gets smaller while Sprout is in the air |
| Ground / Hill / Sun / Sky | Static background |

**Inside `Character`**

| Layer | Animation |
|---|---|
| Arm R (wave) | Rotates between -125° and -165° to wave |
| Arm L | Swings out while in the air |
| Body | Static |
| Leg L / Leg R | Spread apart while in the air |

`Character` is a **graphic** symbol (Loop), so its limb animation stays in sync with the main
timeline and you can scrub through it in the editor.

---

## Make it yourself, step by step (about 20 minutes)

### 1. Set up the document
1. **File > New**, then choose **ActionScript 3.0** or **HTML5 Canvas**. Set Width 550, Height 400, Frame rate 24.
2. Rename Layer 1 to **Background**. Draw a light-blue rectangle for the sky and a green
   rectangle for the ground. Lock the layer.

### 2. Draw the body parts (each one becomes a symbol)
1. **Body:** Use the Oval tool (O) with an orange fill (#FF9F43) and a dark stroke at 3 px.
   Draw a 130 × 140 oval. Add a lighter belly oval, two white eye ovals with black pupils, and
   a small red smile drawn with the Pen tool. Select everything and press **F8**, choose
   Type: **Graphic**, Name: `Body`. Set the registration point to the bottom center.
2. **Arm:** Draw a thin rounded rectangle with the Rectangle tool (corner radius 7) and a
   circle at the end for the hand. Press **F8**, Graphic, `Arm`. Set the registration point to
   the top center. That point is the shoulder.
3. **Leg:** Draw the same kind of rounded rectangle with a dark oval shoe at the bottom. Press
   **F8**, Graphic, `Leg`, with the registration point at the top center.

### 3. Assemble the character
1. Select the body, both arms and both legs, then press **F8**, Graphic, `Character`. Put
   the registration point at the bottom center (between the feet).
2. Double-click `Character` to edit it. Right-click the parts and choose
   **Distribute to Layers**. Name the layers Arm R, Arm L, Body, Leg L and Leg R, and move the
   legs below the body.
3. Rotate each arm with the **Free Transform tool (Q)**. Drag the white pivot dot onto the
   shoulder first.

### 4. Animate the limbs (inside `Character`)
1. On every layer, select frame **25** and press **F5** to extend the timeline.
2. On the **Arm R** layer, press **F6** at frames 1, 7, 13, 19 and 25. Rotate the arm up to
   about -125° on frames 1, 13 and 25, and to about -165° on frames 7 and 19.
3. Right-click between the keyframes and choose **Create Classic Tween**.
4. Repeat for Arm L (20° to 45°) and the legs (0° to ±14°). Set **Ease** to 60 when going out
   and -60 when coming back, in the Properties panel.

### 5. Make it hop (main timeline)
1. Go back to Scene 1. Add a **Character** layer and drag `Character` onto the ground.
2. Add keyframes (F6) at 1, 7, 13, 19 and 25.
   - Frames 1, 13 and 25 (landing): Free Transform, width 110% and height 90% (**squash**).
   - Frames 7 and 19 (in the air): move it up 70 px, width 95% and height 107% (**stretch**).
3. Create classic tweens between them. Set Ease to **80** on the rising tweens (they slow
   down at the top) and **-80** on the falling tweens (they speed up as Sprout falls).
4. Add a **Shadow** layer under it with an ellipse that scales down to 60% on frames 7 and 19.
5. Press **Ctrl+Enter** to test.

### Ideas to try next
- Add a blink: inside `Body`, swap the eyes for lines for 2 frames.
- Make Sprout hop across the stage by changing the x position on the main timeline.
- Add a sound: import a "boing" with **File > Import > Import to Library** and put it on a keyframe at the landing frame.

## Regenerating
Run `python3 build_sprout.py`. It needs Python 3 and Pillow (Pillow is only used for the preview GIF).
