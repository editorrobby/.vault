# Swinging Pendulum: slow in and slow out in Adobe Animate CC

![preview](preview/pendulum_preview.gif)

A brass pendulum swings back and forth below a wooden beam. One full swing (left to right and
back) takes 50 frames, about 2 seconds, at 24 fps. The stage is 550 × 400.

## The principle

A real pendulum moves fastest at the bottom of its swing and slows to a stop at each end. In
animation this is called **slow in and slow out**:

- **Slow out:** the pendulum starts slowly as it leaves an extreme and speeds up.
- **Slow in:** it slows down as it reaches the next extreme.

This is done with **two keys and a breakdown**:

| Frame | Pose | Ease on the tween that starts here |
|---|---|---|
| 1 | **Key 1**: left extreme (35°) | **-100 (ease in)**: starts slowly, speeds up toward the bottom |
| 13 | **Breakdown**: bottom (0°), fastest point | **+100 (ease out)**: slows down toward the extreme |
| 25–26 | **Key 2**: right extreme (-35°), held for 2 frames | **-100 (ease in)** |
| 38 | **Breakdown**: bottom | **+100 (ease out)** |
| 50 → 1 | **Key 1**: left extreme, held for 2 frames across the loop | |

Degrees moved per frame across one swing:

```
0.2 0.7 1.2 1.7 2.2 2.7 3.2 3.6 4.1 4.6 5.1 5.6 | 5.6 5.1 4.6 4.1 3.6 3.2 2.7 2.2 1.7 1.2 0.7 0.2
slow out ............................... fastest | fastest ................................ slow in
```

The spacing is small at the extremes and large at the bottom. The dots on the stage show it,
and so does the timing chart.

![spacing breakdown](preview/pendulum_spacing_breakdown.png)

*Editor view: onion skin of every frame of one swing, with the timing chart guide. The drawings
crowd together at the ends and spread apart in the middle.*

## Files

| File | What it is |
|---|---|
| `Swinging_Pendulum.fla` | The Animate project |
| `Pendulum_XFL/Pendulum.xfl` | The same project as an uncompressed folder (Animate's "XFL" format) |
| `preview/pendulum_preview.gif` | The finished animation |
| `preview/pendulum_spacing_breakdown.png` | Onion-skin and timing-chart breakdown |
| `build_pendulum.py` | The Python script that generates everything above |

## Opening it in Animate

1. In Animate, choose **File > Open** and select **`Swinging_Pendulum.fla`**.
2. If Animate won't open the .fla, open **`Pendulum_XFL/Pendulum.xfl`** instead. Keep the
   whole folder together. Then use **File > Save As… > Animate Document (*.fla)**.
3. If Animate says Arial is missing, choose any sans-serif font.
4. Press **Ctrl+Enter** (Mac: **Cmd+Return**) to test.
5. Click a tween on the Pendulum layer to see its **Ease** value in the Properties panel. Turn
   on **Onion Skin** to see the spacing.

## Layers

Every element is on its own layer.

### Main timeline (Scene 1), top to bottom

| Layer | Contents |
|---|---|
| Labels | Frame labels on the timeline: *Key 1 (slow out)*, *Breakdown (fastest)*, *Key 2 (slow in)*, and so on |
| Guide: Timing Chart Labels | "TIMING CHART" and the frame numbers 1, 13, 25 (guide: not exported) |
| Guide: Timing Chart | The classic animator's timing chart: ticks bunched at both keys (guide: not exported) |
| Title | "SLOW IN & SLOW OUT" |
| Caption | "Close spacing at the ends, wide spacing at the bottom" |
| Spacing Labels | "slow in / slow out" at each extreme and "fastest" at the bottom |
| Pivot Bolt | The bolt the pendulum hangs from |
| **Pendulum (eased swing)** | The `Pendulum` symbol: classic tweens with the eases listed above |
| Pendulum Shadow | A soft shadow on the wall that swings with the same keys and eases |
| Spacing: Keys & Breakdown | Large dots at the two keys and the breakdown |
| Spacing: In-betweens | Small dots at the bob's position on every in-between frame |
| Swing Arc | The arc the bob travels along |
| Beam | Wooden beam |
| Beam Shadow | The beam's shadow on the wall |
| Floor Lines | Floorboard lines |
| Floor | Wooden floor |
| Baseboard | Skirting board |
| Wall | Wall (gradient) |

### Inside the `Pendulum` symbol (registration point = the pivot), top to bottom

| Layer | Contents |
|---|---|
| Bob Shine | Highlights |
| Bob Ring | Decorative ring on the bob |
| Bob | The brass weight |
| Top Ring | The ring at the pivot |
| Rod | The rod |

Because the registration point is at the pivot, rotating the symbol swings it from the top.

---

## Build it yourself, step by step

1. **Set up:** File > New, 550 × 400, 24 fps. Draw the wall, floor and beam, each on its own layer.
2. **Draw the pendulum:** draw the rod, bob, ring and shine on separate layers. Select them all
   and press **F8** to make a graphic symbol named `Pendulum`.
3. **Move the pivot:** with the **Free Transform tool (Q)**, drag the white transformation point
   to the top of the rod.
4. **Keys:** on the Pendulum layer, add keyframes (**F6**) at frames 1, 13, 25, 26, 38 and 50.
   Rotate the pendulum to **35°** on frames 1 and 50, **0°** on frames 13 and 38, and **-35°**
   on frames 25 and 26. Use the Transform panel (**Ctrl+T**) to type exact angles.
5. **Tweens:** right-click between the keys and choose **Create Classic Tween**. Don't tween
   frame 25 to 26: that pair is the hold.
6. **Slow in and slow out:** click a frame inside each tween and set **Ease** in the Properties panel:
   - Tweens that **leave an extreme** (frames 1–13 and 26–38): **-100** (ease in)
   - Tweens that **arrive at an extreme** (frames 13–25 and 38–50): **+100** (ease out)

   In newer versions of Animate you can also open the Classic Ease presets and choose
   **Sine > Ease In** and **Ease Out**.
7. **Check it:** turn on Onion Skin. The pendulum drawings should be close together at the ends
   and far apart at the bottom. Press **Ctrl+Enter** to test.

**Try it without easing:** set every Ease back to 0 and test again. The pendulum moves at one
steady speed and turns around instantly at each end, which looks mechanical. That's the problem
slow in and slow out solves.

## Regenerating
Run `python3 build_pendulum.py`. It needs Python 3, plus Pillow and NumPy for the previews.
`SWING`, `ANGLE`, `HOLD`, `ROD` and the colours are near the top of the script.
