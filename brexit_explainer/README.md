# Britain: Why the Instability? (explainer, part 1)

1920×1080, 30 fps, 88.77 s. Covers the script up to "...what the country wanted to become."

* `output/britain_explainer_part1.mp4` is the rendered video (voice + music + SFX).
* `IMAGE_SUGGESTIONS.md` lists every image and what to replace it with.
* `assets/` holds every image as a separate, swappable file (illustrations, icons, maps, British decor).
* Characters are rigs made of shape layers (root null > legs, upper-body null > torso, head null, arm nulls > props).
* `audio/` holds the stems on separate layers: `voiceover.mp3` (your original, untouched), `music_bed.wav`, `sfx_track.wav`, plus individual `sfx/*.wav`.
* `scenes/scenes.js` is the full timeline: every layer, its parent null and its keyframes.
  Each move is 2 keyframes (for example scale 100 → 104), so the smoothness is meant to be set in the AE speed graph.
  Looping motion (walk cycles, breathing, waving, bobbing, rain) uses one oscillator expression per property, not keyframes.
* `build/project.json` is the timeline exported as data. It is the source for the After Effects project, which is made on request.

## Rebuild
```
npm install
node tools/make_maps.mjs && node tools/make_art.mjs && node tools/make_art_uk.mjs   # assets
node tools/export_project.js                          # build/project.json
python3 tools/make_audio.py <voiceover.mp3>           # audio stems
node tools/render.js build/frames --all 4             # frames (Playwright)
```
Palette: Union Flag navy #012169, red #C8102E and white, on mostly white (#F8F9FB) backgrounds, with dark navy #0A1633 for three beats. No warm tones.
Fonts: Libre Caslon Display, Libre Baskerville, Oswald, Barlow Condensed, Pinyon Script (Google Fonts).
