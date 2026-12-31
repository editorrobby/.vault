# Attorney Ad: After Effects 2026 project

`Build_Attorney_Ad.jsx` is a script. Run it in After Effects and it builds the whole edit as real, editable layers, matching `attorney_ad_v1.mp4`. The project is 1080×1920, 30 fps, 45.93 s.

## 1. Install the two free fonts first
- **Inter** (Google Fonts): install the whole family. The edit uses Regular, Medium, SemiBold, Bold, ExtraBold and Black.
- **Instrument Serif** (Google Fonts): Regular and Italic.

Restart After Effects after installing them. If a font is still missing, the script lists it at the end.

## 2. Run it
1. Open After Effects 2026 with a new project.
2. Go to **File > Scripts > Run Script File…** and choose `Build_Attorney_Ad.jsx`.
3. When asked, pick the **original footage** clip.
4. `ATTORNEY_AD_MAIN` opens when the build finishes.

## 3. Project structure

```
ATTORNEY_AD/
  ATTORNEY_AD_MAIN               the edit: only the 7 scene precomps, nothing else
  01_SCENES/                     one precomp per scene, each with its own audio
    S01_HOOK                     0:00.00 – 0:03.13   Attorneys / LOSING CASES
    S02_LEADS_FALL_THROUGH       0:03.13 – 0:07.90   motion gfx (black section 1)
    S03_COMPETITORS              0:07.90 – 0:20.40   You vs Competitor card, 30 DAYS
    S04_REBUILD_FRONT_END        0:20.40 – 0:27.33   motion gfx (black section 2)
    S05_CAMPAIGNS                0:27.33 – 0:31.80   Meta / Google / SEO
    S06_INTAKE_SYSTEMS           0:31.80 – 0:40.77   motion gfx (black section 3)
    S07_MANAGE_AND_SCALE         0:40.77 – 0:45.93   growth card, 4 MONTHS
  02_PRECOMPS/                   every card, pill, ring and title piece as its own comp
  03_SOURCE/                     your clip + FOOTAGE_PRE (clip upscaled 720x1280 -> 1080x1920)
```

### Audio
- Each scene precomp has one audio layer, `VO (original audio, this scene only)`, holding just that scene's part of your voice-over.
- The parts are cut at the exact frames above, so they join seamlessly and never overlap or double up.
- There is no music and no SFX.

### Layer lengths
- Every layer and every precomp is trimmed to the frames where it can actually be seen.
- A card that is on screen for 1.6 s is a 1.6 s precomp on a 1.6 s layer, and starts where it appears in the edit.

### Transitions between scenes
- Two scene precomps overlap slightly where a transition crosses a cut:
  - S01 → S02: the card flying out of the palm.
  - S03 → S04: the footage shrinking into the video card (match cut).
  - S05 → S06: the merge dot.
- The outgoing scene sits above the incoming one, so the transition plays the same as in the approved video.

### Inside each scene, bottom to top
1. Audio
2. Background and graphics
3. Footage
4. Darken / shade layers
5. Cards and overlays
6. Big titles
7. Captions (`CAP 01` … `CAP 39`)

## 4. Keyframes and layers
- **Text is always live text.** No text is an image. Graphics, including the Meta and Google icons, are shape layers.
- **Every move is exactly 2 keyframes, set to Linear.** For example, scale 100 → 105 is 2 keys. Shape the ease yourself in the Graph Editor.
  - If a property moves more than once, each move is its own pair of keys.
  - Where one move ends on a different value than the next one starts, the key is set to Hold.
  - All keys sit on whole 30 fps frames.
- **Counters and the typewriter use a slider with 2 keys** instead of many keyframes. This covers the "30" counter, the follow-up timer, the calendar count and the search-bar typewriter.
- **Deep Glow 2 is used lightly, on 5 layers only:** the 30-day ring, the site button, the intake inbox icon (2 layers) and the "Closed" pipeline node.
  - If AE doesn't find Deep Glow 2 by name, the script uses the built-in Glow instead and tells you at the end.

## 5. Known limits
- **Not tested in real After Effects.** I couldn't run it in a real copy of After Effects here. I checked it in three ways:
  - It parses as valid ExtendScript.
  - It runs end to end against a simulated After Effects scripting model with no errors: no layer extends past its comp, and no key falls outside its comp.
  - A frame-by-frame check confirmed its timing matches the approved timeline.
  - If AE still shows an error, send me the line and message.
- **Highlighted caption words need AE 24.3 or newer.** The amber Instrument Serif words use per-character styling. On older versions those captions fall back to plain Inter.
- **Card gradients are flat colours.** Add a Gradient Fill to a card's shape if you want the gradient back.

`preview-src/ae-generator/` holds the source that generated this script.
