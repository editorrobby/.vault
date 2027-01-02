# Shruti — Portfolio

Open `index.html` in a browser. No build step.

## Swap in your content
| What | Where |
|---|---|
| Banner image | replace `assets/images/banner.jpg` (wide, ~2400×900) |
| Showreel (plays over the banner, muted, looping) | `assets/showreel/showreel.mp4` (16:9, under ~15 MB) |
| Clips on loop (6 horizontal clips) | `assets/clips/clip-1.mp4` … `clip-6.mp4` (16:9, short, muted) |
| Resume button | `assets/resume/Shruti-Resume.pdf` |
| Favicon | `assets/favicon/` (animated in the tab by `extras.js`; settings at its top) |
| Logo video (round navbar logo) | `assets/logo/logo.mp4` (square, 2–5 s, under ~1 MB) — the "S" shows until then |
| Videos | each `<button class="card">` in `index.html` (see below) |
| Bio | the About paragraph in `index.html` |
| Contact links | fill in `CONTACT` at the top of `script.js` (email, Instagram username, Discord link, Twitter/X username). Empty ones stay inactive; Twitter shows "soon" until filled |
| Tools | `<button class="tool">` blocks; icons live in `assets/icons/`, `--brand` is the glow colour |

### A video card
- `data-src` — an `.mp4` in `assets/videos/`, a YouTube link, or a Vimeo link
- `data-ratio` — `16/9` (horizontal) or `9/16` (vertical, opens in a tall pop-up)
- `data-cat` — `long`, `reels` or `saas` (matches the filter buttons)
- `data-tag`, `data-info`, `data-client`, `data-year` — shown in the pop-up
- Thumbnail — add `<img src="assets/images/thumb.jpg" alt="">` as the first thing inside `.card-thumb`

The sample clips in `assets/videos/` are placeholders — delete them once real videos are in.

## Motion (settings at the top of `script.js`, `extras.js` and `styles.css`)
- Clips on loop (`extras.js`): grid of 6 looping 16:9 clips (3 × 2 on computer, 2 × 3 on phone), rise in / drop out, leans back in 3D at the screen edges
- Smooth scrolling (Lenis, `libs/`), every scroll animation replays when you scroll back
- Banner: letters rise and tighten, "PORTFOLIO" spreads in, parallax + letter spread on scroll
- Navbar: drops in, disappears while you scroll and glides back when you stop; current section glows with a sliding pill
- Depth parallax: cards, stickers, headings and sections drift and sink back in Z away from the centre (`depthShift` / `depthPush` in `script.js`); the banner name flies toward you on scroll (`heroZoom`)
- Headings slide up word by word; About text lights up line by line
- Work: cards rise and the thumbnail is uncovered from the bottom (Ronie's reveal), sliding filter pill, hover tilt + Play pill; pop-up with letterbox bars
- Stickers: drag them anywhere, click to peel; click the logo 5× for sticker rain
- Tools: endless row, drag/swipe, Dock-style pop on click
- Footer: silver letters climb in; a pink/orchid/gold light sweeps and follows the mouse
- Back to top: rewinds the page with a timecode
- Theme button (bottom-right): new theme spreads in a circle
