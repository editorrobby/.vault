# Shruti — Portfolio

Open `index.html` in a browser. No build step.

## Swap in your content
- **Banner (first image on the site):** replace `assets/images/banner.jpg` (wide, ~2400×900).
- **Videos:** in `index.html`, each `.work-card` has:
  - `data-src` — an `.mp4` in `assets/videos/`, a YouTube link/ID, or a Vimeo link
  - `data-ratio` — `16/9`, `4/3` or `9/16`
  - `data-cat` — `long`, `reels` or `saas` (matches the filter buttons)
  - Thumbnail: add `<img src="assets/images/thumb.jpg" alt="">` inside `.thumb` — the placeholder hides itself.
- **Bio:** the paragraph in the About section.
- **Contact:** replace `mailto:hello@example.com` and the `#` links (Instagram, Discord).

The sample clips in `assets/videos/` are placeholders — delete them once real videos are in.
