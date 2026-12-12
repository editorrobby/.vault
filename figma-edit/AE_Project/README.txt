FIGMA EDIT - After Effects 2026 project
=======================================
45s | 1080x1920 | 30 fps | no music, no SFX | voice on 1 layer

HOW TO OPEN
1. Install all fonts in /fonts (Inter + Archivo, both free / OFL). Restart AE after installing.
2. Keep this folder structure as is (the script finds the assets next to itself).
3. AE 2026 > Edit > Preferences > Scripting & Expressions > tick "Allow Scripts to Write Files and Access Network".
4. File > Scripts > Run Script File... > Build_Figma_Edit.jsx
5. It builds everything and saves Figma_Edit.aep in this folder (takes about 1-2 min).
   A popup at the end lists anything that could not be set (e.g. a missing font or effect).

PROJECT STRUCTURE
01 Main
   FIGMA EDIT - 1080x1920 30fps   <- open this
      VOICE (your audio - one layer)
      CAPTIONS - word by word      (precomp, every word is its own live text layer)
      S01..S14 graphics layers     (headlines, cards, UI, charts - all live text / shape layers)
      FOOTAGE - edited cuts        (precomp)
      Markers on the timeline = scene names
02 Precomps    - one precomp per card / UI element (only where a group needed it)
03 Footage & Audio
   raw_footage_upright.mp4  - your full raw clip (upright). The 14 cuts are layers inside
                              "FOOTAGE - edited cuts", so you can slip or extend any cut.
   voice_edit_clean.wav     - the edited + lightly cleaned voice (one layer)
   GRADE (adjustment)       - Brightness & Contrast + Vibrance + Unsharp Mask; turn off for the raw look
04 Icons       - PNG icons, cursors and world-map dots (only non-text graphics are images)

KEYFRAMES
- Every move is 2 keyframes (start/end) with a basic ease. Do your smoothing in the Speed Graph.
- Pop / overshoot ("back") moves are 2 plain keyframes; add the overshoot in the graph if you want it.
- Numbers (counters) are driven by a "Counter %" slider (0 -> 100) + Source Text expression.
- Chart lines animate with Trim Paths End.
- Glass cards = adjustment layer with Fast Box Blur, track-matted to a copy of the card shape.
- Deep Glow 2 is used on only a few accents (falls back to AE Glow if it is not found).

NOTES / CAVEATS
- Audio is pre-cut. If you re-trim a footage cut, the voice will not move with it.
- The grade is an approximation, with built-in effects, of the grade in the approved MP4.
- If a font name differs on your system, select the text layers and re-pick Inter / Archivo.
- Reference render: ../figma_edit_v1.mp4
