MediaQ Hiring Reel - After Effects 2026 project build
=====================================================

1. Install the 7 fonts in /fonts (double-click each > Install). Restart AE if it was open.
2. AE > Settings > Scripting & Expressions > tick "Allow Scripts to Write Files and Access Network".
3. File > Scripts > Run Script File... > choose MediaQ_Hiring_Reel_BUILD.jsx
4. When asked, pick part_1.mp4 first, then part_2.mp4 (your original footage files).
5. Wait for the "Done" alert (it lists anything AE could not apply), then File > Save As > .aep

What you get
- Comp "MediaQ_Hiring_Reel_MAIN": 1080x1920, 30 fps, 56.87 s (1706 frames).
- Precomp "FOOTAGE CUT (pauses removed)": both parts joined, repeat cut, 19 jump-cut segments (raw clips, trimmable), grade + vignette.
- "VOICE (your audio - 1 layer)": your voice on a single layer. No music (as requested).
- Every graphic, caption and flash on its own named layer, grouped by scene (S01...S19) with comp markers.
- All text is live, editable AE text.
- Moves use 2 keyframes each (e.g. scale 100 > 105). Easing is set lightly - do your smoothness in the Graph Editor.
  Exception: the two "click" squashes (search bar, CTA button) use 3 keys (down and back up).
- Typing and number counters are driven by a Slider (2 keys) + a short expression.
- Deep Glow 2 is used on only a few accents (falls back to AE Glow if not found).
- S01 head cut-out uses Keylight on the blue background - swap for Roto Brush 3 if you want a cleaner edge.
