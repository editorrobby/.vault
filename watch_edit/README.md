# Watch Edit: delivery

| File | What it is |
|---|---|
| `Watch_Edit_1080p30.mp4` | Rendered edit, 1920×1080, 30 fps, 35.3 s. Your original voice only, with no music and no SFX. |
| `Build_Watch_Edit_AE2026.jsx` | After Effects 2026 script that builds the whole project with native layers. |
| `fonts/` | Inter and Instrument Serif. Both are free (SIL OFL); the licences are included. |

## Opening it in After Effects
1. Install all the `.ttf` files in `fonts/`, then restart After Effects.
2. Put `VID_20261212_200102_801.mp4` in the same folder as the `.jsx` file. If it's somewhere else, the script will ask you to pick it.
3. In AE, go to **File → Scripts → Run Script File…** and choose `Build_Watch_Edit_AE2026.jsx`.
4. Save the project (`.aep`).

## What gets built
- **MAIN - Watch Edit 1080p30** (1920×1080, 30 fps)
  - `AUDIO - Original Voice`: your voice on its own layer, with the video switched off.
  - `SHOT 1–5`: the 5 camera angles, each on its own layer with its own scale moves. Shot 5 is punched in to 125% from the top, which hides the old burned-in "PATEK PHILIPPE NAUTILUS" title.
  - `TR1 / TR2 / TR3`: transition adjustment layers (zoom-blur, whip, zoom-blur).
  - `INSERT - BG blur / BG dim`: blurs and darkens the background behind the "Age 8" full-screen moment.
  - `SHADE - …`: Gradient Ramp layers set to Multiply, for caption and hero-title readability.
  - `GLASS - …`: masked adjustment layers that give each card its frosted-glass blur.
  - `GFX 01–07`: one precomp per graphic, each with its own layers inside.
  - `CAP## L1/L2 - word`: every caption word is its own live text layer.
- **Keyframes:** each move is exactly 2 keyframes, with Easy Ease applied. Fine-tune the curves in the Graph Editor.
- **Counters** (£15, %, 50): one Slider Control with 2 keyframes, plus a Source Text expression.
- **Draw-on lines:** Trim Paths End, 0→100.
- **Dot grid:** Repeater, with the Copies value animated over 2 keyframes.
- **Deep Glow 2** is used on only 4 layers ("8", "50", "5711R", "this."), with Effect Opacity at 45%. If the plugin can't be found, the script uses AE's built-in Glow instead.
- **Markers** on MAIN show each cut, the insert and the hero title.
