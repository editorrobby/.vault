# VSL Reel: After Effects 2026 project

- `Build_VSL_Reel.jsx`: builds the layered After Effects project. It is 30 fps throughout.
- `VSL_Reel_preview.mp4`: the approved edit (1080×1920, 30 fps, 28.5 s, voice only).
- `Fonts/`: Inter Tight (Medium, ExtraBold) and Instrument Serif (Italic). Both are free (SIL Open Font License).

## How to open it
1. Install the 3 fonts in `Fonts/`.
2. Put your original clip `VID_20261212_235523_605.mp4` in the same folder as the script. If it isn't there, the script asks you to pick it.
3. In After Effects 2026: **File > Scripts > Run Script File…**, then choose `Build_VSL_Reel.jsx`.
4. Save as `.aep`.

## Project structure
```
VSL_Reel/
  01_Main/            VSL_Reel_MAIN            (28.5 s, 6 layers = 6 scenes)
  02_Scenes/          SC01_Hook_OnlineBusiness     "In the era of online business… market yourself?"
                      SC02_Topic_VSLs              "Today I wanted to speak about VSLs…" + full-screen VSL
                      SC03_Proof_OurSuccess        "I attribute the majority of our success…"
                      SC04_OneFormat_TheVSL        "…hinges on one format, the VSL."
                      SC05_Definition_PainPoints   "A video sales letter is… pain points."
                      SC06_Outro_VSL               end card
  03_Scene_Elements/  SC01_CARD_Browser, SC02_FS_VSL_Fullscreen, SC03_CARD_Growth,
                      SC04_CARD_VSL_Player, SC05_CARD_Checklist
  04_Footage/         your clip (+ SRC_Rotated if AE imports it sideways)
```

### Scenes
- Each scene starts at frame 0 inside its own precomp.
- Each scene contains its own cut footage, with its audio, plus its captions and graphics.
- SC05 holds 2 footage layers: the same take, re-framed on "but more importantly".

### Trimming
- Every layer starts on its first visible frame and ends on its last.
- Every precomp is exactly as long as it is seen.

### Overlaps at cuts
Some scenes run a few frames past their cut because a graphic is still finishing:
- SC01 and SC03: a caption is still showing.
- SC02: the full-screen VSL fades out.
- SC04: the player card exits.

In those spots the scene's footage has already ended. Its layer sits above the next scene, so only that graphic shows.

### Audio
- There is no music and no SFX. Your voice is only in the footage layers.
- Under the full-screen VSL, SC02's footage stays on until the cut so the voice keeps playing, even though the picture is covered.

## Keyframes
- Each move has exactly 2 keyframes, all **linear**, for you to shape in the speed graph.
- Where a layer has two moves, they share the middle key. For example, the SC01 footage scale goes 205 → 180 (intro) → 186 (slow push).
- To get the eases used in the preview, set `var APPLY_EASE = true;` at the top of the script.
- Word-by-word reveals use one Text Animator with a Range Selector (Based on: Words) and 2 keys on **Start**.
- Totals: 262 keyframes, 107 layers, 12 comps.

## Text and glow
- All text is live, editable text layers. All graphics are shape layers.
- Deep Glow 2 is on 8 layers only. If Deep Glow isn't found, AE's built-in Glow is used. Set `USE_DEEP_GLOW = false` to always use the built-in Glow.

## Layer map
Frames are inside each comp; timeline order, top layer first. See `_pipeline/layer_map.txt`.
