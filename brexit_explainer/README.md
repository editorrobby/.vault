# Britain: Why the Instability? (explainer, part 1)

1920×1080, 30 fps, 88.77 s. Covers the script up to "...what the country wanted to become."

* `output/britain_explainer_part1.mp4` is the rendered video (voice + music + SFX).
* `IMAGE_SUGGESTIONS.md` lists every image and what to replace it with.
* `assets/` holds every image as a separate, swappable file (illustrations, icons, maps, French heritage decor).
* `audio/` holds the stems on separate layers: `voiceover.mp3` (your original, untouched), `music_bed.wav`, `sfx_track.wav`, plus individual `sfx/*.wav`.
* `scenes/scenes.js` is the full timeline: every layer, its parent null and its keyframes.
  Each move is 2 keyframes (for example scale 100 → 104), so the smoothness is meant to be set in the AE speed graph.
* `build/project.json` is the timeline exported as data. It is the source for the After Effects project, which is made on request.

## Rebuild
```
npm install
node tools/make_maps.mjs && node tools/make_art.mjs   # assets
node tools/export_project.js                          # build/project.json
python3 tools/make_audio.py <voiceover.mp3>           # audio stems
node tools/render.js build/frames --all 4             # frames (Playwright)
```
Palette: French tricolore (blue #1F3F8F / #2E5BBA, white #ECEEF2, red #D7263D) on navy #0D1733, with no warm tones.
Fonts: Playfair Display, Oswald, Barlow Condensed, Parisienne (Google Fonts).
