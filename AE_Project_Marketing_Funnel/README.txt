MARKETING FUNNEL – AFTER EFFECTS PROJECT
========================================

SETUP (one time)
1. Keep this folder together: build_marketing_funnel.jsx + footage/ + audio/ + fonts/
2. Install the 5 fonts in fonts/ (Inter + Inter Display), then restart After Effects.
3. After Effects > File > Scripts > Run Script File...  ->  build_marketing_funnel.jsx
4. Wait about 1–2 minutes. A summary pops up when it's done, then the MAIN comp opens.
   Then File > Save As... to save your .aep.

WHAT GETS BUILT
MAIN – Marketing Funnel (9x16)  1080x1920, 30 fps, 42.53 s. Layers from top to bottom:
  - Captions 01–68 & Title lines: live text layers (Inter Display ExtraBold 70 px).
      "Word reveal" animator  = Opacity 0 / Blur 12 / Position +16, Range Start keyed
                                (2 keys per word, based on Words / Index).
      "Highlight words"       = amber fill on key words (one selector per word).
  - Cards (precomps): each card = 1 precomp layer with In/Out keys
      (Opacity, Scale, Position, Gaussian Blur – 2 keys per move).
  - Cutaway graphics (paths with Trim Paths, pills, cursor, clock…).
  - BG – Cutaway 1–5 (precomps: dark solid + 2 blurred glow ellipses, Scale 100->110).
  - Phase pills 1–3.
  - Gradient – top / bottom (solids with feathered masks, for legibility).
  - Footage 01–10: your clip split at each cutaway. Each has 2 Scale keys (push-ins);
      Anchor Point sits on the face. Footage audio is switched off.
  - VOICE – your audio            (1 layer, -0.6 dB)
  - MUSIC – Pads / Bass / Keys / Drums  (4 layers, -12 dB each).
      audio/music_mix.wav is the same music as one file, if you prefer a single layer.

KEYFRAMES
  - 1,051 keyframes in total: 2 per move, all linear. Do your easing in the Graph Editor.
  - Counters (+48%, 1,240->318, likes, 78%, reply rate) = a "Count" Slider Control
    (2 keys) + a Source Text expression. Change the numbers on the slider keys.
  - Typing text = "Typewriter" animator, Range Start 0->100 % (2 keys).
  - Line / bar draws = Trim Paths End (2 keys).
  - Comp markers label every section (Intro, Cutaway – no clear path, …).

GLOW
  - Every glowing element gets Deep Glow (radius 120, exposure 0.75) – tweak to taste.
  - If Deep Glow isn't found, the script uses AE's built-in Glow and says so in the summary.
  - Cards have a soft Drop Shadow. Captions have a small Drop Shadow.

NOTES
  - Everything is native AE: shape layers, text layers, solids, precomps. No images.
  - The script makes a new folder in the Project panel each time you run it, so it's safe to run again.
  - If the summary says "Fonts not found", install the fonts from fonts/, restart AE and run it again.
  - Inter fonts: SIL Open Font License (fonts/LICENSE_Inter_OFL.txt).
