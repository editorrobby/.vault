# How to edit your portfolio

Hey Ronie 👋 This guide walks you through everything you'll want to change.
Every place you'll edit is marked with a **✏️** comment in the code, so you can
search the files for `✏️` to find them.

---

## The files

```
portfolio/
├── index.html      ← the content: text, links, video cards
├── style.css       ← the look: colours, sizes, animations (SETTINGS at the very top)
├── script.js       ← the behaviour: popup, filters, navbar (SETTINGS at the very top)
├── libs/           ← Lenis, a small free library for smooth scrolling (don't edit)
├── HOW-TO-EDIT.md  ← this guide
└── assets/
    ├── logo/        ← logo.mp4 goes here
    ├── showreel/    ← showreel.mp4 goes here
    ├── videos/      ← your work videos
    └── thumbnails/  ← your custom thumbnails
```

**To preview:** double-click `index.html` to open it in your browser. If you use
VS Code, the "Live Server" extension reloads the page every time you save.

---

## 1. Add your showreel and logo video

| What | Put it here | Tips |
|---|---|---|
| Showreel (banner) | `assets/showreel/showreel.mp4` | 16:9, 1920×1080, under ~15 MB. Shows as a 16:9 rectangle on every screen. |
| Logo video | `assets/logo/logo.mp4` | Square (e.g. 400×400), 2–5 sec, under 1 MB. Shown in a circle. |

Both play **muted and on loop**, because browsers block autoplay with sound.
Until the files exist, the site shows a plain dark banner and an "R" circle.

---

## 2. Add a work video (with your own thumbnail)

### Step 1: export the video
- **Format:** MP4 with the **H.264** codec (plays in every browser).
  In Premiere: *Export → Format: H.264 → Preset: Match Source – High bitrate*.
- **Size:** 1080p is plenty. Keep each file **under 100 MB**, because GitHub won't
  accept bigger files. For long videos, lower the bitrate (≈ 5–8 Mbps) or run the
  file through [HandBrake](https://handbrake.fr) with the "Fast 1080p30" preset.
- **Name:** lowercase, no spaces, e.g. `gym-reel.mp4`, `youtube-essay.mp4`.
- Put it in `assets/videos/`.

### Step 2: make the thumbnail
- Same **shape** as the video: 1280×720 for 16:9, 1080×1920 for reels, 1200×900 for 4:3.
  The board shows each thumbnail at its real shape, which is what gives it the
  Pinterest look.
- Save as **JPG**, under ~300 KB. Use the same name as the video, e.g. `gym-reel.jpg`.
- Put it in `assets/thumbnails/`.

### Step 3: add the card in `index.html`
Find the **Work** section, copy one whole `<article class="card"> … </article>`
block, paste it where you want it on the board, and change the marked parts:

```html
<article class="card" data-category="reels"                 ← long-form, reels or saas
         data-video="assets/videos/gym-reel.mp4"            ← your video file
         data-info="A high-energy promo for a gym brand."   ← text under the video in the popup
         data-client="FitClub" data-year="2026">            ← small details in the popup
  <div class="card-thumb">
    <img src="assets/thumbnails/gym-reel.jpg" alt="Gym brand reel" loading="lazy">  ← your thumbnail
    <span class="card-duration">0:18</span>                 ← length shown on the thumbnail
    <span class="card-play">Play</span>
  </div>
  <div class="card-meta">
    <h3 class="card-title">Gym brand reel</h3>              ← title (also used in the popup)
    <span class="card-tag">Reel</span>                      ← label under the thumbnail
  </div>
</article>
```

That's it. The popup reads everything from the card: it plays with sound when
clicked and closes itself when the video ends. Tall videos automatically get a
narrower popup.

> **Delete the samples:** once your own videos are in, remove the sample cards
> and delete `assets/videos/sample-*.mp4` and `assets/thumbnails/sample-*.svg`.

**Video won't play?** The popup says "Can't find this video". Check the
`data-video` path: spelling, capital letters and the `.mp4` ending must match the
file exactly.

---

## 3. Add or rename a filter category

The buttons' `data-filter` must match the cards' `data-category`.
To add "Music videos", for example:

```html
<button class="filter" data-filter="music">Music videos</button>
```
…then give those cards `data-category="music"`.

---

## 4. Contact links (in `index.html`, Contact section)

- **Email:** replace `your-email@gmail.com` in the email link with your address.
  Clicking it opens Gmail's "new email" page with your address filled in.
- **Twitter:** replace `href="#"` with your profile link
  (e.g. `https://x.com/yourname`), and delete `<em class="soon">soon</em>`.
- **Instagram / Discord:** already set to `ronie_poddar` and your invite link.

The brand colours are in `style.css` → section **7. CONTACT** → "Brand colours".

---

## 5. Change text

| What | Where |
|---|---|
| Name on the banner | `index.html` → `<h1 class="hero-name">` |
| Name in the footer | `index.html` → `<span class="footer-name">`. It resizes itself to touch both screen edges. |
| About text | `index.html` → About section |
| Services | `index.html` → Services section (copy a `<div class="service">` block to add one) |
| Tools I use | `index.html` → Tools section. Copy a `<button class="tool">` block, put the icon (SVG or PNG, square) in `assets/icons/`, and set `--brand` to the colour it glows when clicked. The script copies the icons to fill the endless row automatically |
| Beat grid (after Work) | Rhythm: `BEAT_PATTERN` in `script.js` (1 = pad lights up). Speed: `beatBpm` in SETTINGS. Pad size: `beatColumns` / `beatColumnsPhone` in SETTINGS (more = smaller pads). Clicking a pad makes it glow for `beatPickTime` ms |
| Browser tab title | `index.html` → `<title>` at the top |

---

## 6. Change colours, sizes and animation speed

Open `style.css`. Everything is in **SETTINGS** at the very top:

- **Colours:** `--bg`, `--text`, `--accent` (red), `--accent-2` (blue), and the text gradients
  `--blue-1` → `--blue-2` (light → medium blue) and `--red-1` → `--red-2` (light → deep red)…
  The light theme is in `:root { }` and the dark theme is in `[data-theme="dark"] { }`.
- **Board columns:** `--board-columns: 3;`
- **Name delay on the banner:** `--name-delay: 0.8s;`
- **Footer:** `--footer-name-visible` (how much of the name shows before it's cut off)
  and `--footer-name-weight` (300 = thin, 600 = bold).

Open `script.js` for behaviour settings in **SETTINGS** at the top:

- `scrollStopDelay`: how quickly the navbar goes back to normal after scrolling
- `parallaxVideo` / `parallaxName` / `nameSpreadOnScroll`: banner scroll effects (0 turns each off)
- `closePopupWhenVideoEnds`: `true` or `false`
- `replayAnimations`: `true` = animations play again every time you scroll back; `false` = only once
- `cardTilt`: how much thumbnails tilt toward the mouse (0 = off)
- `aboutOrangeLetters`: how many of the newest About letters glow orange while you scroll
- `magneticPull`: how much the contact links follow the mouse (0 = off)
- `footerLift`: how high the footer letters lift near the mouse (0 = off)

### The animations, and where they live

| Animation | Where to tweak it |
|---|---|
| Banner name slides up and the letter spacing tightens | `style.css` → 4. BANNER (`--name-delay`, `--letter-stagger` in SETTINGS) |
| Headings slide up word by word | add `data-split` to any heading in `index.html` |
| Anything fades up on scroll | add `data-reveal` to it in `index.html` |
| About paragraph lights up line by line as you scroll | `script.js` → 9. ABOUT TEXT |
| Tools glide one step at a time (slow → faster → slow, then rest); drag / swipe / sideways scroll moves it; it starts again by itself a few seconds after you let go (`toolsResumeDelay`); click = Dock-style pop + glow; thin borders with a slow shimmer | `script.js` → 9b. TOOLS CAROUSEL (`toolsMoveTime`, `toolsPauseTime` in SETTINGS); shimmer speed: `--ring-speed` in `style.css` |
| Gradient text slowly slides its colours | `--grad-speed` in `style.css` SETTINGS |
| Contact links glow in their brand colour | `style.css` → 8. CONTACT (`--brand` on each link) |
| Footer letters climb in, a soft warping light sweeps across and follows the mouse | `style.css` → 9. FOOTER, `script.js` → 12. FOOTER (`footerLightSize` and `footerWobble` in SETTINGS); colours: `.footer-light--blue / --white / --red` in `style.css` |
| Theme button (bottom-right corner) | `style.css` → 2. SCROLL PROGRESS LINE + THEME BUTTON |
| Smooth scrolling | `smoothness` in `script.js` SETTINGS (lower = smoother, 1 = off) |
| Navbar link glows blue for the section you're on | `style.css` → 3. NAVBAR (`--glow-blue` in SETTINGS) |

### A note on sizes
Sizes use `%`, `vw` (1% of screen width) and `vh` (1% of screen height), so the
layout scales to any screen. Text uses `clamp(min, preferred, max)`, for example
`clamp(14px, 1.1vw, 18px)`, which means "1.1% of the screen width, but never smaller
than 14px or bigger than 18px". That keeps text readable on phones and not huge on
big monitors.

---

## 7. Light & dark theme

The site always opens in **dark** theme. Visitors can switch with the round
sun/moon button in the bottom-right corner (the new theme spreads out in a circle).
To open in light theme instead, change `"dark"` to `"light"` in the small script
near the top of `index.html` (marked ✏️).

---

## 8. Putting it online (free)

- **Netlify:** go to app.netlify.com/drop and drag the whole `portfolio` folder in.
- **GitHub Pages:** it can only publish from the repo root or a `/docs` folder, so the
  files would need to move there first.
