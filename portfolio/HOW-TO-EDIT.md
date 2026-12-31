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
    ├── clips/       ← the six looping clips (clip-1.mp4 … clip-6.mp4)
    ├── resume/      ← resume.pdf
    ├── icons/       ← tool icons
    ├── videos/      ← optional video files (your work plays from YouTube)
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

## 2. Add a work video (YouTube link + your own thumbnail)

Your videos play from **YouTube** inside the site's popup, but the board shows
**your own thumbnail**, not YouTube's.

### Step 1: upload the video to YouTube
- Upload it as normal. It can be **Public** or **Unlisted** (unlisted = only people
  with the link can find it, but it still plays on your site).
- Don't set it to Private: private videos won't play on the site.
- In YouTube Studio → the video → *Show more*, make sure **Allow embedding** is ticked.
- Copy the video's link: click **Share** → **Copy**. Any of these work:
  `https://www.youtube.com/watch?v=…`, `https://youtu.be/…`, `https://www.youtube.com/shorts/…`

### Step 2: make the thumbnail
- Same **shape** as the video: 1280×720 for 16:9, 1080×1920 for reels / Shorts, 1200×900 for 4:3.
  The board shows each thumbnail at its real shape, which is what gives it the
  Pinterest look.
- Save as **JPG**, under ~300 KB, lowercase name with no spaces, e.g. `gym-reel.jpg`.
- Put it in `assets/thumbnails/`.

### Step 3: add the card in `index.html`
Find the **Work** section, copy one whole `<article class="card"> … </article>`
block, paste it where you want it on the board, and change the marked parts:

```html
<article class="card" data-category="reels"                       ← long-form, reels or saas
         data-youtube="https://www.youtube.com/shorts/AbCdEfGhIjK" ← paste the YouTube link
         data-info="A high-energy promo for a gym brand."         ← text under the video in the popup
         data-client="FitClub" data-year="2026">                  ← small details in the popup
  <div class="card-thumb">
    <img src="assets/thumbnails/gym-reel.jpg" alt="Gym brand reel" loading="lazy">  ← your thumbnail
    <span class="card-duration">0:18</span>                       ← length shown on the thumbnail
    <span class="card-play">Play</span>
  </div>
  <div class="card-meta">
    <h3 class="card-title">Gym brand reel</h3>                    ← title (also used in the popup)
    <span class="card-tag">Reel</span>                            ← category (shown in the popup)
  </div>
</article>
```

That's it. Clicking the card opens the popup and the YouTube video starts with
sound; when it ends, the popup closes by itself. Shorts and anything in the
**reels** category open in a tall popup.

> **Delete the samples:** once your own videos are in, remove the sample cards
> and delete `assets/thumbnails/sample-*.svg`.

**Popup says "Add this video's YouTube link"?** The card still has the placeholder,
or the link is mistyped. Paste the full link from YouTube's **Share** button.

**Video shows an error inside the YouTube player?** The video is Private, or
embedding is turned off for it in YouTube Studio.

**Want a video file instead of YouTube for one card?** Put the .mp4 in
`assets/videos/` (under 25 MB if uploading on the GitHub website) and replace
`data-youtube="…"` with `data-video="assets/videos/your-file.mp4"`.

---

## 2b. The six looping clips, and your resume

**Clips** (below the videos): name your files `clip-1.mp4` to `clip-6.mp4` and put them
in `assets/clips/`, replacing the placeholders. Nothing to change in the code.
- Horizontal 16:9, 1280×720 is enough, 5–10 seconds, under ~4 MB each.
- H.264 MP4. They play without sound, so export without audio to save space.
- For a clean loop, make the last frame match the first.

**Resume:** replace `assets/resume/resume.pdf` with your own PDF, keeping the same name.
Anyone can open it, so leave out your phone number and home address.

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
