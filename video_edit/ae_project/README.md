# Ben Vega – After Effects 2026 project

`BenVega_Edit_BUILD.jsx` builds the whole approved edit inside After Effects: comps, layers, text, keyframes and effects.
(An `.aep` file can only be saved by After Effects itself. Run the script once, then **File → Save As** to get your `.aep`.)

## Setup (about 2 minutes)
1. **Install the fonts** in `fonts/` (Montserrat SemiBold/Bold/ExtraBold/Black + Inter SemiBold/Bold/ExtraBold). They're free under the OFL license. Restart AE.
2. Put your **original footage mp4** in this same folder. If it isn't found there, the script asks you to pick it.
3. In AE 2026: **File → Scripts → Run Script File…** → `BenVega_Edit_BUILD.jsx`.
4. Open comp **`MAIN | Ben Vega 3 Ways (1080x1920 30fps)`**. Save the project.

## What you get
| Comp | Contents |
|---|---|
| `MAIN \| …` | 1080×1920, 30 fps, 22.1 s. Everything below, one element per layer |
| `FOOTAGE \| Source 1080x1920` | Your clip, scaled to fill the vertical frame |
| `CUTAWAY 01/02/03 \| …` | Full-screen number cards (rolling digit, rings, labels) |

**Layer groups in MAIN** (label colours keep them apart):
- `AUDIO | Original voice`: your audio on its own layer (no music, no SFX)
- `SHOT 01–11`: the footage cut into shots, punch-in/out framing on the cuts, each with a slow 2-keyframe push (e.g. 100 → 103)
- `ADJ | Color Grade`, `ADJ | Boring - desaturate`, `LOOK | Vignette`, `LOOK | Bottom gradient`
- `HOOK |`, `01 …`, `02 …`, `03 …`: titles, cards, pills, icons, keys, timeline, skill bar
- `CHIP 01/02/03`: top-left chapter chips (pill width follows the text automatically)
- `TRANS 0x | zoom blur IN/OUT`: adjustment layers for the zoom-blur transitions into and out of the cutaways
- `CUTAWAY 0x`: the full-screen number cards
- `CAPTION 01–21`: word-by-word captions on top

## Keyframes, expressions and glow
- **Keyframes are linear and minimal**: 2 per move (scale 0 → 100, position A → B, wipe 100 → 0). Only the key presses use 3 (down/up). Select the keys, press **F9**, then shape the overshoot in the **Graph Editor**.
- **Counters and bars use one slider each, with 2 keyframes on the slider:**
  - `Speed` (1.0x → 3.0x)
  - `Excite` (all 40 waveform bars, boring → exciting)
  - `Progress` (18% → 100%, also drives the skill-bar fill)

  Ease the slider and everything follows.
- **Captions have no keyframes.** Each caption layer has two Expression Selectors holding the word start times: `Word Reveal` and `Active Word` (amber). To retime a word, edit the number in the `T=[…]` list.
- **Deep Glow 2** is on 13 layers at low settings (Radius 45, Exposure 0.35):
  - the gold titles, the light streak, the skill fill and the LEVEL UP pill
  - in each cutaway: the new digit and the active dash

  If the plugin isn't found, the script uses AE's own Glow instead and tells you.
- Gold text is a **Gradient Ramp** on the text layer. The text stays fully editable.

## If something looks off
- **Footage sideways or upside down:** open `FOOTAGE | Source`, set the footage layer's Rotation to 90 / -90.
- **Missing fonts:** the final alert lists them. Install them and re-run the script, or swap the fonts in the Character panel.
- **Glass blur:** the preview's frosted-glass card blur isn't built in. If you want it, add Fast Box Blur on an adjustment layer matted to the card.
