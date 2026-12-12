# Trading Reel – Edit v1

| File | What it is |
|---|---|
| `Trading_Reel_Edit_v1.mp4` | Rendered edit: 1080×1920, 30 fps, 45.57 s, original voice only (no music, no SFX) |
| `Build_Trading_Reel.jsx` | After Effects 2026 project builder: builds the same edit as fully layered comps |
| `fonts/` | Anton (headlines) and Inter (small text and UI cards). Both are free (SIL Open Font License) |
| `source/` | The timeline spec and scripts that produced both the MP4 and the JSX |

## Opening it in After Effects
1. Install every font in `fonts/`, then restart AE.
2. Put `Build_Trading_Reel.jsx` in the same folder as the original `VID_20261212_200227_941.mp4`. If the footage isn't there, the script asks you to find it.
3. In AE, go to **File › Scripts › Run Script File…** and pick `Build_Trading_Reel.jsx`.
4. Save the project as `.aep`.

### What gets built
- **MAIN_Trading_Reel** (1080×1920, 30 fps):
  - 15 footage segment layers (one per cut or punch-in)
  - a vignette and 2 dim solids
  - 10 GFX precomps and the captions precomp
  - `AUDIO_Original_Voice` on its own layer (the footage layers have their audio switched off)
- **PRE_Captions**: every caption is a live text layer (no images).
- **GFX01–GFX10**: cards, charts, icons and pills, all built from shape and text layers.
- Section markers are on the main timeline.

### Keyframes
- Each move is **2 keyframes**, for example punch-in scale 172 → 176 or card scale 88 → 100.
- Where a layer has 3–5 keys, they are separate moves placed back-to-back: in-move + out-move, punch-in + slow push, or the button press down/up. None of them are smoothing keyframes.
- Easing is already set through keyframe influence (in at 12/88, out at 75/12) so it matches the render. Change it in the Graph Editor to taste.

### Glow
- Deep Glow 2 is added lightly to accent words, chart lines and pills. Search the timeline for "Deep Glow (light)".
- If AE can't find Deep Glow 2, the script uses AE's built-in Glow instead and says so in the alert at the end.
