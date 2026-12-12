# NEXUS edit: motion graphics + captions

| File | What it is |
|---|---|
| `Nexus_Edit_Preview.mp4` | Rendered edit: 1080×1920, 30 fps, 74.7 s, your original audio only (no music, no SFX) |
| `Nexus_Edit_AE2026.jsx` | After Effects 2026 project builder. Run it and it builds and saves `Nexus_Edit_AE2026.aep` |
| `fonts/` | The 2 free fonts (SIL Open Font License): **Inter** and **Montserrat** |
| `build/` | Source of the edit (`spec.py`), preview renderer, and the AE script exporter |

## Opening the project in After Effects 2026
1. Install every font in `fonts/` (Inter Medium/SemiBold/Bold/ExtraBold, Montserrat Black Italic/ExtraBold Italic).
2. Put `VID_20261212_194927_014.mp4` next to the `.jsx`, or in a `Footage/` folder beside it. If it isn't found, the script asks you to pick it.
3. In After Effects: **File › Scripts › Run Script File…** › `Nexus_Edit_AE2026.jsx`.
4. The script builds everything, opens `NEXUS_EDIT_MAIN` and saves `Nexus_Edit_AE2026.aep` next to the script.

## How the project is layered
- **01 MAIN / NEXUS_EDIT_MAIN**, top to bottom:
  - `CAPTIONS` precomp
  - 12 `CARD` precomps (UI graphics)
  - 4 `SCENE` precomps (full-screen graphics)
  - 15 `FOOTAGE` cut segments
  - `AUDIO | Original VO`: your audio on a single layer. The video switch is off and every footage segment is muted.
- **02 SCENES**: Multi 7-Figure · Sick Trips 4X · Highest Standards · Nexus Media Team. Each has its own gradient-ramp background solid.
- **03 CARDS**: Audience Growth · Now Hiring · Search · Pay The Best · Boarding Pass DXB · Examples · Perks · Editing Timeline · Grow · Team · Leaderboard · Finish Line.
- **04 CAPTIONS**: one live text layer per word, timed to the speech.
- Everything is live text and shape layers. Nothing is an image.

## Keyframes
- Every move is **2 keyframes**: start value and end value (e.g. scale 70 → 100). Nothing is baked frame by frame.
- Eases are already set on those 2 keys so they match the preview. Reshape them freely in the Graph Editor.
- A few properties have 4 keys because they hold two separate moves (fade in, then fade out later). The 15 footage segments use 2–3 keys (a slow push, then the zoom-out into a scene).
- Counters (`$1,000,000+`, `4X`) use one **Slider "Count"** with 2 keys, plus a Source Text expression.
- The typewriter in the search bar uses one Text Animator whose Range Start has 2 keys.

## Glow
Glow is applied lightly, mostly to emphasis words and a few accents. The script adds **Deep Glow 2** with a low Exposure. If it can't find Deep Glow 2, it uses AE's built-in Glow instead and names that effect `Glow (swap for Deep Glow 2)`.

## Things to check
- **Name:** the speech-to-text heard "Devin **Jatteau**". Fix the caption `CAP 01 | JATTEAU` if the spelling is wrong.
- **Two words were unclear in the audio**, so I captioned them as my best guess:
  - "be **around** other people" (heard as "be on other people")
  - "this **trial** edit" (heard as "child edit")
- **Missing photos:** "editor in the sky / in a Lambo / me on a couch" probably had photos in the original. I used numbered chips instead. You can drop photos into `CARD 06 | Examples`.
- **Small differences:** the preview MP4 was rendered outside AE from the same layer data. Glow and blur strength will look slightly different in AE.
