# Attorney Ad: After Effects 2026 project

`Build_Attorney_Ad.jsx` is an After Effects script. When you run it, it builds the whole edit inside After Effects as real, editable layers. The edit matches `attorney_ad_v1.mp4`.

## 1. Install the two free fonts first
- **Inter** (Google Fonts). The edit uses the Regular, Medium, SemiBold, Bold, ExtraBold and Black weights. Install the whole family.
- **Instrument Serif** (Google Fonts). The edit uses Regular and Italic.

Restart After Effects after installing them. If a font is missing, the script still runs and lists the missing fonts in its final message.

## 2. Run it
1. Open After Effects 2026 with a new, empty project.
2. Go to **File > Scripts > Run Script File…** and choose `Build_Attorney_Ad.jsx`.
3. When it asks, choose the **original footage** (`5_6120483651277824156.mp4`).
4. Wait about 10–40 seconds. When it finishes, `ATTORNEY_AD_MAIN` opens in the viewer.

## 3. What gets built

```
ATTORNEY_AD/
  ATTORNEY_AD_MAIN        1080x1920 · 30 fps · 45.93 s   <- the edit
  GAP_1 / GAP_2 / GAP_3   motion-graphics scenes for the three black sections
  _precomps/              every card, title ring, pill, etc. as its own comp
  FOOTAGE_PRE             your clip upscaled 720x1280 -> 1080x1920 (150%)
```

Layers in `ATTORNEY_AD_MAIN`, from bottom to top:

- `VO_ORIGINAL`: your audio on one layer. Its video is hidden. There is no music and no SFX.
- `GAP_1`, `GAP_2`, `GAP_3`: the motion-graphics scenes that fill the black sections. Each has a warm background (base solid, three blurred glow shapes, drifting dust).
- `FOOTAGE_A` to `FOOTAGE_D`: the talking-head sections, with their punch-in scales, the whip-in, and the T2 shrink-into-card match cut.
- `ADJ_DARKEN`, `GRAD_SHADE`: help the big titles and captions stand out.
- Overlays: TR1 card, You vs Competitor card, Meta/Google/SEO pills, bracket, merge dot, growth card.
- `TITLE …`: the big punch titles (LOSING / CASES, 30 DAYS with its counter and ring, 4 MONTHS).
- `CAP 01` to `CAP 39`: the blur-in captions. The highlighted words are Instrument Serif Italic in amber.

## 4. How it's built
- **All text is live text layers.** No images are used.
- **All graphics are shape layers.** Icons, including the Meta/Google marks, are built from shapes.
- **Every move has exactly 2 keyframes, set to Linear.** For example, a scale from 100 to 105 has 2 keys. Shape the ease yourself in the Graph Editor.
  - A property can have more than one move, for example footage scale 112→100, then later 100→106. Each move is still its own pair of keys.
  - Where one move ends on a different value than the next one starts, the key is set to Hold.
- **A few things use an expression or a slider** instead of many keyframes:
  - The "30" counter, the follow-up timer and the calendar count each use a slider with 2 keys plus a short Source Text expression.
  - The search-bar typewriter uses a Range Selector with 2 keys.
  - The search cursor's blink uses an opacity expression.
- **Deep Glow 2 is used lightly, on 5 layers only:** the 30-day ring, the site button, the intake inbox icon (2 layers) and the "Closed" pipeline node.
  - If the script can't find Deep Glow 2 by name, it uses AE's built-in Glow instead and tells you at the end.
  - The script sets Radius 60 and Exposure 0.35. Adjust them to taste.
- **Colours** come from the footage's warm practical light:
  - base #0E0807
  - maroon #3B1512
  - rust #7A3222
  - amber #F2A54A
  - cream #F6EADB

## 5. Known limits
- **I could not run this inside a real copy of After Effects here.** I checked the script in two ways:
  - It parses as valid ExtendScript.
  - It runs end to end against a simulated After Effects scripting model: 35 comps, 367 layers, no errors.
  - Even so, a small adjustment may still be needed on your machine. If AE shows an error, send me the line number and message.
- **Per-word caption styling needs a recent AE.** The serif-italic amber words use `characterRange`, which needs AE 24.3 or newer. On older versions the caption still builds, in plain Inter.
- **Card gradients are flat colours.** CSS gradients on cards were converted to the average solid colour. To get the gradient back, add a Gradient Fill to the shape.
- **Some positions may shift by a few pixels.** Exact text positions depend on the font metrics on your machine.

`preview-src/ae-generator/` holds the source that generated this script (Python + ExtendScript), in case it needs regenerating.
