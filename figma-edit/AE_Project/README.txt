FIGMA EDIT - After Effects 2026 project
=======================================
45s | 1080x1920 | 30 fps | no music, no SFX | your voice = 1 audio layer per scene

HOW TO OPEN
1. Install all fonts in /fonts (Inter + Archivo, both free / OFL). Restart AE after installing.
2. Keep this folder structure as is (the script finds the assets next to itself).
3. AE 2026 > Edit > Preferences > Scripting & Expressions > tick "Allow Scripts to Write Files and Access Network".
4. File > Scripts > Run Script File... > Build_Figma_Edit.jsx
5. It builds everything and saves Figma_Edit.aep in this folder (takes about 1-2 min).
   A popup at the end lists anything that could not be set (e.g. a missing font or effect).

PROJECT STRUCTURE
01 Main
   FIGMA EDIT - 1080x1920 30fps    <- open this: 12 scene precomps back to back (+ scene markers)
02 Scenes   (each one is only as long as its scene)
   S01 - Hook                        0:00.00 - 0:04.90
   S02 - Funding                     0:04.90 - 0:11.50
   S03 - Collaboration               0:11.50 - 0:12.47
   S04 - Pitch deck                  0:12.47 - 0:15.17
   S05 - Old tools - bottleneck      0:15.17 - 0:21.53
   S06 - Problem                     0:21.53 - 0:22.77
   S07 - Solution                    0:22.77 - 0:24.20
   S08 - Cloud platform - real-time  0:24.20 - 0:31.20
   S09 - Remote work                 0:31.20 - 0:35.90
   S10 - Pivotal tool                0:35.90 - 0:39.70
   S11 - Freemium                    0:39.70 - 0:42.67
   S12 - Adoption                    0:42.67 - 0:45.00
   Inside every scene, bottom to top:
     Sxx Footage - cut NN (raw m:ss)  your footage cut (zoom / push keys on it)
     Sxx <graphics>                   shapes + LIVE text, cards/UI as precomps
     Sxx Captions - word by word      precomp, every word = its own live text layer
     Sxx VOICE (your audio)           this scene's part of your cleaned voice (one layer)
03 Precomps (cards, UI)  - one folder per scene
04 Footage & Audio
   SOURCE - raw footage (graded)  - your full raw clip + the GRADE adjustment layer.
                                    Every footage cut uses this comp, so the grade lives in ONE place.
   raw_footage_upright.mp4, voice_edit_clean.wav
05 Icons    - PNG icons, cursors and world-map dots (only non-text graphics are images)

LAYER LENGTHS
- Every layer starts and ends exactly on the frames where it is visible in the video - nothing hidden
  is left extended. Scenes where the footage is fully covered by a full-screen cutaway
  (S05, most of S08, part of S02 and S11) have no footage layer for that time.
  To bring a hidden cut back: drag the cut layer's in/out out again (the raw clip is all there).
- A few transitions run across a scene cut. Those layers appear in both scenes, trimmed at the cut,
  named "(enters early)" / "(cont.)". They use the same precomp and the same keys, so they play seamlessly.

KEYFRAMES
- Every move is 2 keyframes (start/end) with a basic ease. Do your smoothing in the Speed Graph.
- Pop / overshoot ("back") moves are 2 plain keyframes; add the overshoot in the graph if you want it.
- If a move started before its scene, its first keyframe sits just before the scene's frame 0
  (the layer begins before the comp) so the motion is unchanged.
- Counters are driven by a "Counter %" slider (0 -> 100) + Source Text expression.
- Chart lines animate with Trim Paths End.
- Glass cards = adjustment layer with Fast Box Blur, track-matted to a copy of the card shape.
- Deep Glow 2 is used on only a few accents (falls back to AE Glow if it is not found).

NOTES
- The voice is pre-cut and cleaned. If you re-trim a footage cut, the voice will not move with it.
  (The raw audio is still in the SOURCE comp; footage cut layers have their audio switched off.)
- The grade is an approximation, with built-in effects, of the grade in the approved MP4.
- If a font name differs on your system, select the text layers and re-pick Inter / Archivo.
- Reference render: ../figma_edit_v1.mp4
