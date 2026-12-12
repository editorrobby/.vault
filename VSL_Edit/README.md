# VSL Reel: edit + After Effects project

- `VSL_Reel_preview.mp4`: the edited video (1080×1920, 30 fps, 28.5 s, voice only, no music or SFX).
- `Build_VSL_Reel.jsx`: builds the full layered After Effects 2026 project.
- `Fonts/`: Inter Tight (Medium, ExtraBold) and Instrument Serif (Italic). Both are free (SIL Open Font License).

## How to open it in After Effects
1. Install the 3 fonts in `Fonts/`.
2. Put your original clip `VID_20261212_235523_605.mp4` in the same folder as the script. If it isn't there, the script asks you to pick it.
3. In After Effects: **File > Scripts > Run Script File…**, then choose `Build_VSL_Reel.jsx`.
4. Save the project (`.aep`).

## What gets built
```
VSL_Reel/
  01_Main/      VSL_Reel_MAIN (1080x1920, 30 fps, 28.5 s)
  02_Precomps/  EDIT_Footage, FS_VSL_Fullscreen, FS_END_Outro,
                CARD_Browser, CARD_Growth, CARD_VSL_Player, CARD_Checklist
  03_Footage/   your clip (+ SRC_Rotated precomp if AE imports it sideways)
```
- **EDIT_Footage**: the 6 cut segments of your clip, with jump cuts switching between punch-in and wide framing. Each segment has a slow 2-key push-in. Your audio lives only in these layers.
- **MAIN**:
  - The EDIT_Footage layer, with blur and zoom transitions.
  - 4 UI cards (precomps).
  - 36 caption text layers: `CAPxxA` is the bold line with a word-by-word reveal; `CAPxxB` is the italic accent line.
  - The hook title.
  - 2 full-screen moments.
- Every text is a live text layer, and every graphic is a shape layer.

## Keyframes
- Every move uses exactly 2 keyframes (for example scale 72 → 100), all LINEAR, so you can shape them in the speed graph.
- To get the eases used in the preview, set `var APPLY_EASE = true;` at the top of the script before running it.
- Word reveals use one Text Animator with a Range Selector (Based on: Words) and 2 keys on **Start**.

## Glow
- Deep Glow 2 is applied to 8 layers only: the accent words, both "VSL" titles and the hook line.
- If Deep Glow isn't found, the script uses AE's built-in Glow instead. Set `USE_DEEP_GLOW = false` to always use the built-in Glow.

## Palette (sampled from the footage)
| Name | Hex | Where it comes from |
|---|---|---|
| Navy | #0E1320 | sweater |
| Pine | #1E2B24 | tree line |
| Sand | #EEE9E1 | beach sand |
| Cream | #F5F1EA | caption white |
| Sea teal | #9CCBC3 | the sea |
| Deep sea | #3E766D | the sea, deeper |
| Rock | #A88F6A | rocks / cap |
