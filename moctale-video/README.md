# Moctale — intro video (script lines 1–3)

`moctale_intro.mp4` — 1080×1080, 30 fps, 17.5 s, with music + SFX.

Covers:
1. "Okay, why is finding something to watch harder than finding a date?" — mascot (the Moctale logo shape with a face) talks with changing expressions.
2. "One movie is on Netflix, one show is on Prime, your anime is somewhere else…" — warp into a cosmos; three streaming dashboards fly in one by one, the mascot looks at each.
3. "So what if you could just… put it all in one place?" — zoom out; posters fly into a phone that plays the real Moctale app recording; the phone collapses into an app card and the mascot jumps in to become the logo.

## Re-render
```
python3 audio.py audio.wav                 # soundtrack (numpy + scipy)
node render.js video_silent.mp4            # frames via Playwright/Chromium -> ffmpeg
ffmpeg -i video_silent.mp4 -i audio.wav -c:v copy -c:a aac -b:a 192k -shortest moctale_intro.mp4
node render.js --stills 2.5,9.6            # quick PNG stills for checking
```
Open `index.html` in a browser for a live looping preview. All timing lives in `index.html`
(`CHUNKS` = captions, `EXTL` = mascot expressions, `DASH` = dashboards, `EMO` = emoji pops).
