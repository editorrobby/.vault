# Floating Balloon: arcs and secondary action in Adobe Animate CC

![preview](preview/balloon_preview.gif)

A red balloon floats up from behind the hills, swings left and right in the breeze, and drifts
off the top of the screen. It's a 6-second loop: 550 × 400 stage, 24 fps, 144 frames.

It shows two of the 12 principles of animation:

- **Arcs.** The balloon never moves in a straight line. Its path is a swinging S-curve that
  dips slightly at each end of the swing, like a pendulum.
- **Secondary action.** The main action is the balloon floating. Smaller motions support it:
  - The string trails behind and whips around at every turn (follow-through).
  - The balloon leans into each swing.
  - The rubber skin wobbles.

![arc breakdown](preview/balloon_arc_breakdown.png)

*Editor view: the pink line is the arc guide, the dots are the keyframes, and the faded
balloons are onion skins. The dots bunch up at the ends of each swing, where the balloon
slows down before turning.*

## Files

| File | What it is |
|---|---|
| `Floating_Balloon.fla` | The Animate project |
| `Balloon_XFL/Balloon.xfl` | The same project as an uncompressed folder (Animate's "XFL" format) |
| `preview/balloon_preview.gif` | The finished animation |
| `preview/balloon_arc_breakdown.png` | Editor-style breakdown of the arc |
| `build_balloon.py` | The Python script that generates everything above |

## Opening it in Animate

1. In Animate, choose **File > Open** and select **`Floating_Balloon.fla`**.
2. If Animate won't open the .fla, open **`Balloon_XFL/Balloon.xfl`** instead. Keep the whole
   folder together. Then use **File > Save As… > Animate Document (*.fla)**.
3. Press **Ctrl+Enter** (Mac: **Cmd+Return**) to test the movie.
4. To see the arc like in the breakdown image, turn on **Onion Skin** at the bottom of the
   timeline and widen the markers.

## Layers

Every element is on its own layer.

### Main timeline (Scene 1), top to bottom

| Layer | Contents | Animation |
|---|---|---|
| Guide: Spacing (keyframes) | A dot at every balloon keyframe | Guide layer: visible while editing, not exported |
| Guide: Arc Path | The pink arc the balloon follows | Guide layer: visible while editing, not exported |
| Balloon (arcs + tilt) | The `Balloon` symbol | **Arcs:** a keyframe every 4 frames along the curve, with classic tweens between. Each keyframe is also rotated so the balloon **leans** into the swing, a few frames behind the motion |
| Cloud Front | `Cloud` symbol | Drifts slowly back and forth |
| Hills Front | Dark green hills | Static |
| Hills Back | Light green hills | Static |
| Cloud Back | Smaller `Cloud` | Drifts more slowly, for depth |
| Sun | Sun | Static |
| Sun Glow | Soft radial gradient | Static |
| Sky | Blue-to-peach linear gradient | Static |

### Inside the `Balloon` symbol (double-click it to edit), top to bottom

| Layer | Contents | Animation |
|---|---|---|
| Shine | White highlights | Wobbles with the body |
| Shade | Darker red shading | Wobbles with the body |
| Body (wobble) | The balloon shape | **Secondary action:** squashes and stretches about 3–4% every 18 frames: wider at the end of each swing, taller in the middle |
| Knot | The tied knot | Static (the string is tied here) |
| String (follow-through) | The string | **Secondary action:** frame-by-frame, one keyframe per frame. The shapes come from a small rope simulation driven by the balloon's real movement, so the string lags behind, swings past and settles at every change of direction |

`Balloon` is a **graphic** symbol set to Loop. Its timeline (the string and the wobble) stays in
sync with the main timeline, so you can scrub through the whole thing in the editor.

---

## Build it yourself, step by step

### 1. Set up
1. **File > New**, choose ActionScript 3.0 or HTML5 Canvas, 550 × 400, 24 fps.
2. Make one layer each for the Sky, Sun, Hills and Clouds. Draw each on its own layer and
   lock it when it's done.

### 2. Build the balloon (one part per layer)
1. Draw an oval (O) about 96 × 116. Pull the bottom points in with the **Subselection tool (A)**
   to make the balloon shape. Press **F8**, choose Graphic, and name it `Balloon Body`.
2. Draw the shine (white, about 75% alpha) and the shade (dark red, about 45% alpha) on their
   own layers, and make each a graphic symbol.
3. Draw a small triangle for the knot on its own layer.
4. Select everything and press **F8** to make a graphic symbol named `Balloon`. Double-click
   it, then right-click and choose **Distribute to Layers**.

### 3. Arcs (main timeline)
1. Add a layer, right-click it and choose **Guide**. Draw the S-shaped path with the Pencil
   (smooth) or the Pen tool. This is your arc. Lock it.
2. On the Balloon layer, set keyframes (**F6**) every 4 frames. Move the balloon so its
   centre sits on the arc at each keyframe. Put the keyframes **closer together at the ends
   of each swing**, where the balloon slows down, and **further apart in the middle**.
3. Select all the frames and choose **Create Classic Tween**.
4. Rotate the balloon at each keyframe so it leans toward the direction it's moving, a few
   frames late.

> **Why keyframes every 4 frames?** A classic tween moves in a straight line between two
> keyframes. Keyframes close together keep the motion on the curve. Animate's
> **Add Classic Motion Guide** is another way to make a tween follow a path.

### 4. Secondary action (inside `Balloon`)
1. **Wobble:** On the Body, Shade and Shine layers, add keyframes every 18 frames. Alternate
   between width 104% / height 96% and width 97% / height 103%, and add classic tweens.
2. **String:** On the String layer, draw the string frame by frame with the Pencil tool, or
   on twos (a keyframe every 2 frames). Follow these rules:
   - When the balloon moves one way, the string trails the **opposite** way.
   - When the balloon stops or turns, the string **keeps going** past the knot, then swings back.
   - The bottom of the string lags more than the top. The motion travels down it like a wave.
   - Turn on **Onion Skin** so you can see the previous frames while you draw.

### 5. Test
Press **Ctrl+Enter**. The string and the wobble should feel like a *result* of the balloon's
motion and should never pull attention away from it. That's the difference between secondary
action and just more action.

## Regenerating
Run `python3 build_balloon.py`. It needs Python 3, plus Pillow and NumPy for the previews. The
path, string length, physics and colours are all set near the top of the script.
