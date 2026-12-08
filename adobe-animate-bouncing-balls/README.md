# Bouncing Balls: light vs heavy, in Adobe Animate CC

![preview](preview/balls_preview.gif)

Two balls of the **same size** are dropped from the **same height**. One feels light and one
feels heavy, and the only difference is how they move. The stage is 800 × 450 at 24 fps, and
the loop is 120 frames (5 s): about 4 seconds of action, then a 1-second hold.

| | **Light: rubber ball** | **Heavy: bowling ball** |
|---|---|---|
| First drop | 15 frames: floaty | 11 frames: falls fast |
| Bounces | 6, losing about 45% of the height each time (265 → 142 → 76 → 42 px …) | 2 tiny ones (21 px, then 2 px): a "thud-thud" |
| Squash on contact | Up to 30%, getting smaller with each bounce | 6% at most |
| Stretch in fast frames | Yes, up to 14% | None, because it's rigid |
| Impact effect | None | A dust puff on both sides |
| After landing | Rolls a little and stops (12 frames) | Keeps rolling on its momentum and slowly stops (71 frames) |
| Contact frames | 16, 38, 54, 66, 74, 80, 84 | 12, 18, 20 |

![spacing breakdown](preview/balls_spacing_breakdown.png)

*Editor view: onion skin plus the spacing guides (a dot for each frame). The light ball's
drawings bunch up at the top of each arc, where it hangs in the air. The heavy ball's drawings
spread out quickly as it falls, then crowd together as it rolls to a stop.*

## Files

| File | What it is |
|---|---|
| `Bouncing_Balls_Weight.fla` | The Animate project |
| `Balls_XFL/Balls.xfl` | The same project as an uncompressed folder (Animate's "XFL" format) |
| `preview/balls_preview.gif` | The finished animation |
| `preview/balls_spacing_breakdown.png` | Onion-skin and spacing breakdown |
| `build_balls.py` | The Python script that generates everything above |

## Opening it in Animate

1. In Animate, choose **File > Open** and select **`Bouncing_Balls_Weight.fla`**.
2. If Animate won't open the .fla, open **`Balls_XFL/Balls.xfl`** instead. Keep the whole folder
   together. Then use **File > Save As… > Animate Document (*.fla)**.
3. If Animate says Arial is missing, choose any sans-serif font.
4. Press **Ctrl+Enter** (Mac: **Cmd+Return**) to test.

## How it's built

Each ball uses three nested symbols, so every part of the motion has its own layer and timeline:

```
Main timeline:  "Light Ball (travel)"  sideways motion (steady, then an ease-out roll)
  └─ Light Ball Bounce:  up/down + squash & stretch, and the shadow
       └─ Light Ball:  the ball art, with the star spinning as it rolls
```

**Why split sideways and up/down?** A classic tween applies its ease to every property at
once. If one tween moved the ball sideways *and* down with Ease -100, the path would be a
straight line. With the sideways motion steady on the outside and the eased up/down motion
on the inside, the path is a true arc.

**The bounce keys (inside `… Bounce`)**

| Key | Pose | Ease of the tween that starts here |
|---|---|---|
| Apex | Round, at the top | **-100**: speeds up as it falls, like gravity |
| Frame before contact | Stretched (light ball only) | none (1 frame) |
| Contact | **Squashed** flat on the floor | none (1 frame) |
| Frame after contact | Stretched (light ball only) | **+100**: slows down toward the next apex |

With Ease -100 and +100, a classic tween follows a quadratic curve, which is exactly the shape
of a falling object's height over time. So the bounce follows real gravity: g = 2.36 px/frame²
for the light ball and 4.38 px/frame² for the heavy one.

## Layers

Every element is on its own layer.

### Main timeline (Scene 1), top to bottom

| Layer | Contents |
|---|---|
| Labels: Light | Frame labels: *drop*, *contact 1 - squash*, *bounce 1*, … *rolls a little*, *stopped* |
| Labels: Heavy | Frame labels: *drop*, *contact 1 - squash*, … *rolls on (momentum)*, *stopped* |
| Guide: Light Ball Spacing | A dot at the light ball's centre on every frame (guide: not exported) |
| Guide: Heavy Ball Spacing | The same for the heavy ball (guide: not exported) |
| Title | "WEIGHT = TIMING + SPACING + SQUASH & STRETCH" |
| Caption | "Same size, same drop height…" |
| Heavy Notes | Notes under the heavy label |
| Heavy Label | "HEAVY: bowling ball" |
| Light Notes | Notes under the light label |
| Light Label | "LIGHT: rubber ball" |
| Dust Right | Dust puff blowing right on the heavy ball's impact (grows and fades) |
| Dust Left | Dust puff blowing left |
| Heavy Ball (travel) | `Heavy Ball Bounce`, moving sideways |
| Light Ball (travel) | `Light Ball Bounce`, moving sideways |
| Divider | Line between the two halves |
| Floor Edge | Edge of the floor |
| Floor | Floor |
| Wall | Wall (gradient) |

### Inside the symbols

| Symbol | Layers (top to bottom) |
|---|---|
| Light Ball Bounce / Heavy Ball Bounce | **Ball (bounce, squash & stretch)**, **Shadow** (shrinks and fades as the ball rises) |
| Light Ball | **Shine** (stays still), **Star (spin)**, **Ball** |
| Heavy Ball | **Shine** (stays still), **Finger Holes (spin)**, **Ball** |
| Star, Finger Holes, Shadow, Dust Puff | One layer each |

The ball symbols have their registration point at the **bottom** of the ball, so squashing
keeps the ball touching the floor.

---

## Build it yourself, step by step

1. **Set up:** File > New, 800 × 450, 24 fps. Draw the wall and floor on their own layers.
2. **Draw the balls:** draw each ball's body, pattern and shine on separate layers. Make each
   one a graphic symbol (**F8**) with the registration point at the bottom centre.
3. **Bounce container:** select the ball, press **F8** again and make `Light Ball Bounce`.
   Inside it, animate only up and down:
   - Add keys at each apex and each contact. For the light ball, also key the frames just
     before and just after each contact.
   - Leave **more frames between keys** for the light ball and fewer for the heavy one, and
     make each light bounce about 55% of the height of the one before.
   - Squash on contact frames with the Free Transform tool: the light ball wide and flat,
     the heavy ball only slightly. Stretch the light ball on the frames either side of contact.
   - Add classic tweens. Set the Ease to **-100** on falling tweens and **+100** on rising tweens.
4. **Shadow:** on a layer below the ball, scale an ellipse down as the ball rises, using the same keys and eases.
5. **Travel:** on the main timeline, tween the bounce container from left to right. Keep it
   steady while it bounces, then add a final tween with Ease **+100** for the roll to a stop.
6. **Spin:** inside the ball symbol, rotate only the pattern (the star or finger holes) as the
   ball travels. Keep the shine still.
7. **Impact (heavy only):** on the impact frame, add dust puffs that grow, move outward and fade to 0% alpha over 12 frames.
8. **Test** with **Ctrl+Enter**, and use **Onion Skin** to compare the spacing.

**Try swapping them:** give the bowling ball the rubber ball's timing. It will look like a
painted rubber ball. Weight comes from the motion, not the drawing.

## Regenerating
Run `python3 build_balls.py`. It needs Python 3, plus Pillow and NumPy for the previews. The
two `BallSpec` lines near the top set each ball's drop time, bounces, squash, stretch, speed
and roll.
