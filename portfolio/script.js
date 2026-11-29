/* ==============================================================
   RONIE · PORTFOLIO · SCRIPT
   --------------------------------------------------------------
   What's in here (each part is its own small function):
     0. SETTINGS              ← easy things to change
     1. Theme switch (light / dark, circle animation)
     1b. Smooth scrolling
     2. Scroll progress line
     3. Navbar (glass on scroll, current section, colour over banner)
     4. Banner (editing-symbol name animation, showreel, scroll effects)
     5. Logo video
     6. Headings (word-by-word animation)
     7. Work filters + card tilt
     7b. Beat grid (pads that light up in rhythm)
     8. Video popup
     9. About text (lights up line by line as you scroll)
     9b. Tools carousel (endless icon row, Dock-style pop on click)
    10. Contact links (magnetic pull)
    11. Scroll animations (replay every time you scroll past)
    12. Footer (fits the screen edges, rise-in, light that follows the mouse)
   ============================================================== */


/* ==============================================================
   0. SETTINGS
   ============================================================== */
const SETTINGS = {
  scrollStopDelay: 200,          // ms after scrolling stops before the navbar goes back to normal
  parallaxVideo: 0.3,            // how much slower the showreel moves on scroll (0 = off)
  parallaxName: 0.2,             // how much the banner name drifts up on scroll (0 = off)
  nameSpreadOnScroll: 0.25,      // how far the banner letters spread apart as you scroll (0 = off)
  closePopupWhenVideoEnds: true, // close the popup automatically when the video finishes
  smoothness: 0.08,              // smooth scrolling: lower = smoother and floatier, 1 = off
  cardStagger: 0.1,              // seconds between cards in the same row fading in
  cardTilt: 5,                   // how much thumbnails tilt toward the mouse, in degrees (0 = off)
  nameDelay: 500,                // ms before the banner name starts
  nameShuffleTime: 700,          // ms all letters shuffle before the first one locks in
  nameLetterGap: 160,            // ms between each letter locking in (left to right)
  nameFlickerSpeed: 60,          // ms each shuffled character / symbol stays on screen
  beatBpm: 118,                  // speed of the beat grid, in beats per minute
  toolsMoveTime: 1400,           // ms each tool icon takes to glide one step (slow → faster → slow)
  toolsPauseTime: 900,           // ms it rests with an icon in the middle before the next step
  magneticPull: 0.25,            // how strongly contact links follow the mouse (0 = off)
  footerLift: 10,                // how high footer letters lift near the mouse, in % (0 = off)
  footerWobble: 1,               // how much the footer light warps its shape (0 = round)
  replayAnimations: true         // true = animate again every time you scroll back; false = only once
};


/* Short helpers */
const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const canHover = window.matchMedia("(hover: hover)").matches;

/* Runs a function at most once per frame while scrolling */
function onScrollFrame(fn) {
  let ticking = false;
  const run = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { fn(); ticking = false; });
  };
  window.addEventListener("scroll", run, { passive: true });
  window.addEventListener("resize", run);
  fn();
}


/* ==============================================================
   1. THEME SWITCH
   The site opens in dark theme (set in <head> of index.html).
   The button spreads the new theme out in a circle where supported.
   ============================================================== */
function setupThemeSwitch() {
  const root = document.documentElement;
  const button = $("#themeToggle");

  function apply(theme) {
    root.setAttribute("data-theme", theme);
  }

  button.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";

    if (!document.startViewTransition || reduceMotion) {
      apply(next);
      return;
    }

    // Circle grows out from the button
    const box = button.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

    const transition = document.startViewTransition(() => apply(next));
    transition.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 800, easing: "cubic-bezier(0.16, 1, 0.3, 1)", pseudoElement: "::view-transition-new(root)" }
      );
    });
  });
}


/* ==============================================================
   1b. SMOOTH SCROLLING
   Uses the small Lenis library (libs/lenis.min.js) to make mouse-wheel
   scrolling glide smoothly. Phones keep their normal touch scrolling.
   ============================================================== */
let smoothScroll = null;

function setupSmoothScroll() {
  if (reduceMotion || !window.Lenis || SETTINGS.smoothness >= 1) return;

  smoothScroll = new Lenis({ lerp: SETTINGS.smoothness });

  function frame(time) {
    smoothScroll.raf(time);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Navbar links, logo and "Back to top" glide to their section too
  $$('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      const id = link.getAttribute("href");
      const target = id === "#home" ? 0 : $(id);
      if (target === null) return;
      event.preventDefault();
      smoothScroll.scrollTo(target, { offset: target === 0 ? 0 : -innerHeight * 0.1, duration: 1.4 });
    });
  });
}


/* ==============================================================
   2. SCROLL PROGRESS LINE
   ============================================================== */
function setupScrollProgress() {
  const bar = $("#scrollProgress");
  onScrollFrame(() => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  });
}


/* ==============================================================
   3. NAVBAR
   ============================================================== */
function setupNavbar() {
  const nav = $("#nav");
  const hero = $("#home");
  const links = $$(".nav-links a");
  let stopTimer;

  function onScroll() {
    // Brighter glass while scrolling, back to normal shortly after it stops
    nav.classList.add("is-scrolling");
    clearTimeout(stopTimer);
    stopTimer = setTimeout(() => nav.classList.remove("is-scrolling"), SETTINGS.scrollStopDelay);

    // White text over the banner, normal text over the page
    nav.classList.toggle("is-on-page", scrollY > hero.offsetHeight - nav.offsetHeight);

    updateCurrentLink();
  }

  // The link of the section you're looking at glows.
  // A section counts as "current" once its top passes 60% down the screen.
  const sections = links.map((link) => $(link.getAttribute("href")));

  function updateCurrentLink() {
    const line = scrollY + innerHeight * 0.6;
    let current = -1;
    sections.forEach((section, i) => {
      if (section && section.getBoundingClientRect().top + scrollY <= line) current = i;
    });
    // "Work" already glows once you've scrolled a little (a fifth of the banner)
    if (current === -1 && scrollY > hero.offsetHeight * 0.2) current = 0;
    // At the very bottom of the page, the last link (Contact) glows
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) current = links.length - 1;
    links.forEach((link, i) => link.classList.toggle("is-current", i === current));
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", updateCurrentLink);
  nav.classList.toggle("is-on-page", scrollY > hero.offsetHeight - nav.offsetHeight);
  updateCurrentLink();
}


/* ==============================================================
   4. BANNER
   ============================================================== */
/* Little editing symbols the banner letters flicker through.
   Each is a tiny SVG drawn in "currentColor". */
const EDIT_SYMBOLS = [
  // play
  '<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg>',
  // scissors (cut)
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/></svg>',
  // keyframe
  '<svg viewBox="0 0 24 24"><path d="M12 2l10 10-10 10L2 12z" fill="currentColor"/></svg>',
  // playhead
  '<svg viewBox="0 0 24 24"><path d="M6 2h12v5l-6 5-6-5z" fill="currentColor"/><path d="M12 11v12" stroke="currentColor" stroke-width="2.4"/></svg>',
  // film frame
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 3v18M17 3v18M3 8h4M3 16h4M17 8h4M17 16h4"/></svg>',
  // waveform
  '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M3 10v4M7 6v12M11 3v18M15 8v8M19 5v14"/></svg>',
  // in / out marks
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4H5v16h4M15 4h4v16h-4"/></svg>',
  // crop corners
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 2v16h16M2 6h16v16"/></svg>',
  // record dot
  '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="currentColor"/></svg>',
  // pen scribble
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M3 15c3-6 5-6 6-2s3 4 5-1 4-5 7 0"/></svg>',
  // timecode
  '<svg viewBox="0 0 48 24"><text x="24" y="17" text-anchor="middle" font-size="15" font-weight="700" font-family="Inter, sans-serif" fill="currentColor">00:24</text></svg>',
  // speaker
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M17 8a5 5 0 0 1 0 8M20 5a9 9 0 0 1 0 14" stroke-linecap="round"/></svg>'
];
// Blue and red shades the symbols are drawn in
const EDIT_COLORS = ["#a8c8ff", "#5b9bff", "#4f7dff", "#ff9b9b", "#ff4545", "#ffffff"];

function setupBanner() {
  // Wrap each letter: <span class="letter-box"><span class="letter">R</span><span class="flicker"></span></span>
  const name = $("#heroName");
  const text = name.textContent.trim();
  name.setAttribute("aria-label", text);
  name.innerHTML = [...text]
    .map((letter) =>
      `<span class="letter-box" aria-hidden="true"><span class="letter">${letter === " " ? "&nbsp;" : letter}</span><span class="flicker"></span></span>`)
    .join("");

  // SHUFFLE: all letters scramble at the same time through random coloured
  // characters and editing symbols, then lock into the real letters one by
  // one, left to right
  const boxesForIntro = $$(".letter-box", name);
  const subtitle = $(".hero-subtitle");
  const random = (min, max) => min + Math.random() * (max - min);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const SHUFFLE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#&@%";

  boxesForIntro.forEach((box, i) => {
    const letter = $(".letter", box);
    const flicker = $(".flicker", box);
    const isLast = i === boxesForIntro.length - 1;

    if (reduceMotion) {
      letter.classList.add("is-set");
      if (isLast) subtitle.classList.add("is-in");
      return;
    }

    const lockAt = performance.now() + SETTINGS.nameDelay + SETTINGS.nameShuffleTime + i * SETTINGS.nameLetterGap;

    function shuffle() {
      if (performance.now() < lockAt) {
        // Half the time a random character, half the time an editing symbol
        flicker.innerHTML = Math.random() < 0.5
          ? `<span class="char">${pick(SHUFFLE_CHARS)}</span>`
          : pick(EDIT_SYMBOLS);
        flicker.style.color = pick(EDIT_COLORS);
        flicker.style.transform = `rotate(${random(-18, 18)}deg) scale(${random(0.8, 1.1)})`;
        setTimeout(shuffle, SETTINGS.nameFlickerSpeed);
      } else {
        flicker.innerHTML = "";
        letter.classList.add("is-set");
        if (isLast) subtitle.classList.add("is-in");
      }
    }
    setTimeout(shuffle, SETTINGS.nameDelay + i * 40); // tiny offset so letters don't change in sync
  });

  // Fade the showreel in once it starts playing
  const video = $(".hero-video");
  video.addEventListener("playing", () => video.classList.add("is-ready"));
  if (!video.paused) video.classList.add("is-ready");

  // Keep the showreel playing non-stop: if the browser pauses it (to save
  // power, after switching tabs, etc.) start it again straight away
  const keepPlaying = () => {
    if (video.paused && video.readyState > 0 && !video.error) {
      const playing = video.play();
      if (playing) playing.catch(() => {});
    }
  };
  video.addEventListener("pause", keepPlaying);
  video.addEventListener("ended", () => { video.currentTime = 0; keepPlaying(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) keepPlaying(); });
  window.addEventListener("scroll", keepPlaying, { passive: true });

  if (reduceMotion) return;

  // On scroll: video moves slower and zooms a little, the letters spread
  // apart, and the name drifts up and fades out
  const hero = $("#home");
  const content = $(".hero-content");
  const boxes = $$(".letter-box", name);
  const middle = (boxes.length - 1) / 2;

  onScrollFrame(() => {
    const height = hero.offsetHeight;
    const progress = Math.min(scrollY / height, 1);
    if (scrollY > height) return;

    video.style.translate = `0 ${scrollY * SETTINGS.parallaxVideo}px`;
    video.style.scale = String(1 + progress * 0.12);
    content.style.transform = `translateY(${-scrollY * SETTINGS.parallaxName}px)`;
    content.style.opacity = String(Math.max(0, 1 - progress * 1.4));
    boxes.forEach((box, i) => {
      box.style.transform = `translateX(${(i - middle) * progress * SETTINGS.nameSpreadOnScroll}em)`;
    });
  });
}


/* ==============================================================
   5. LOGO VIDEO
   Shows the "R" circle until assets/logo/logo.mp4 exists.
   ============================================================== */
function setupLogo() {
  const logo = $(".logo");
  const video = $(".logo-video");
  video.addEventListener("playing", () => logo.classList.add("has-video"));
  video.addEventListener("error", () => video.remove());
}


/* ==============================================================
   6. HEADINGS: WORD-BY-WORD
   Any element with data-split gets each word wrapped so the words
   can slide up one after another.
   ============================================================== */
function splitWords() {
  $$("[data-split]").forEach((element) => {
    const words = element.textContent.trim().split(/\s+/);
    element.setAttribute("aria-label", words.join(" "));
    element.innerHTML = words
      .map((word, i) => `<span class="word-box" aria-hidden="true"><span class="word" style="--w:${i}">${word}</span></span>`)
      .join(" ");
  });
}


/* ==============================================================
   7. WORK FILTERS + CARD TILT
   Each button's data-filter is matched against each card's
   data-category. "all" shows everything.
   ============================================================== */
function setupFilters() {
  const buttons = $$(".filter");
  const cards = $$(".card");

  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;

      buttons.forEach((b) => b.classList.toggle("is-active", b === button));

      // 1) shrink every card away
      cards.forEach((card) => card.classList.add("is-fading"));

      // 2) hide the ones that don't match, then bring the rest back
      setTimeout(() => {
        cards.forEach((card) => {
          card.hidden = !(filter === "all" || card.dataset.category === filter);
        });
        requestAnimationFrame(() => {
          cards.forEach((card) => card.classList.remove("is-fading"));
        });
      }, 320);
    });
  });
}

function setupCardTilt() {
  if (!canHover || reduceMotion || !SETTINGS.cardTilt) return;

  $$(".card-thumb").forEach((thumb) => {
    thumb.addEventListener("mousemove", (event) => {
      const box = thumb.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - 0.5;  // -0.5 … 0.5
      const y = (event.clientY - box.top) / box.height - 0.5;
      thumb.style.setProperty("--tilt-y", `${x * SETTINGS.cardTilt}deg`);
      thumb.style.setProperty("--tilt-x", `${-y * SETTINGS.cardTilt}deg`);
    });
    thumb.addEventListener("mouseleave", () => {
      thumb.style.setProperty("--tilt-x", "0deg");
      thumb.style.setProperty("--tilt-y", "0deg");
    });
  });
}


/* ==============================================================
   7b. BEAT GRID
   Builds 3 rows of pads and plays a looping rhythm on them, like a
   beat maker: top row light blue, middle row blue, bottom row red.
   It only plays while the band is on screen.
   ============================================================== */
// ✏️ The rhythm: 16 steps per row, 1 = pad lights up on that step
const BEAT_PATTERN = [
  [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 0],  // top row (light blue)
  [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1],  // middle row (blue)
  [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 0, 0]   // bottom row (red)
];

function setupBeatGrid() {
  const grid = $("#beatGrid");
  if (!grid) return;
  let rows = [];
  let columns = 0;

  function build() {
    const wanted = innerWidth <= 700 ? 8 : 16;
    if (wanted === columns) return;
    columns = wanted;
    grid.style.setProperty("--beat-cols", columns);

    let html = '<div class="beat-rail"></div>';
    for (let r = 0; r < 3; r++) {
      html += '<div class="beat-row">';
      for (let c = 0; c < columns; c++) html += `<span class="beat-cell" style="--c:${c}; --r:${r}"></span>`;
      html += '</div><div class="beat-rail"></div>';
    }
    grid.innerHTML = html;
    rows = $$(".beat-row", grid).map((row) => $$(".beat-cell", row));
  }

  build();
  window.addEventListener("resize", build);

  if (reduceMotion) {
    // Show a still pattern instead of playing it
    rows.forEach((cells, r) => cells.forEach((cell, c) => cell.classList.toggle("is-on", !!BEAT_PATTERN[r][c % 16])));
    return;
  }

  let step = 0;
  const stepTime = 60000 / SETTINGS.beatBpm / 2; // eighth notes

  setInterval(() => {
    const box = grid.getBoundingClientRect();
    if (document.hidden || box.bottom < 0 || box.top > innerHeight) return; // off screen: rest

    const column = step % columns;
    rows.forEach((cells, r) => {
      cells.forEach((cell, c) => cell.classList.toggle("is-col", c === column));

      // Every new loop, a couple of middle-row notes change so it never feels robotic
      let on = BEAT_PATTERN[r][step % 16];
      if (r === 1 && Math.random() < 0.12) on = !on;

      if (on) {
        const cell = cells[column];
        cell.classList.add("is-on");
        setTimeout(() => cell.classList.remove("is-on"), stepTime * 1.4); // then it fades out
      }
    });

    // A softer glow pops up somewhere else on the grid now and then
    if (Math.random() < 0.75) {
      const cells = rows[Math.floor(Math.random() * rows.length)];
      const cell = cells[Math.floor(Math.random() * cells.length)];
      cell.classList.add("is-ghost");
      setTimeout(() => cell.classList.remove("is-ghost"), stepTime * 2);
    }
    step++;
  }, stepTime);
}


/* ==============================================================
   8. VIDEO POPUP
   Click a card → popup opens and the video plays with sound.
   It closes with ✕, a click outside, the Esc key, or when the
   video ends.
   ============================================================== */
function setupPopup() {
  const popup = $("#popup");
  const box = $(".popup-box", popup);
  const video = $("#popupVideo");

  function open(card) {
    // Fill in the popup from the card
    $("#popupTag").textContent = $(".card-tag", card).textContent;
    $("#popupTitle").textContent = $(".card-title", card).textContent;
    $("#popupInfo").textContent = card.dataset.info || "";
    $("#popupClient").textContent = card.dataset.client || "";
    $("#popupYear").textContent = card.dataset.year || "";

    box.classList.remove("has-error", "is-vertical");
    video.src = card.dataset.video;

    popup.classList.add("is-open");
    popup.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
    if (smoothScroll) smoothScroll.stop();

    // Start playing with sound (allowed because the visitor clicked)
    video.muted = false;
    const playing = video.play();
    if (playing) playing.catch(() => {});

    $("#popupClose").focus({ preventScroll: true });
  }

  function close() {
    popup.classList.remove("is-open");
    popup.setAttribute("aria-hidden", "true");
    document.body.classList.remove("no-scroll");
    if (smoothScroll) smoothScroll.start();
    video.pause();
    // Clear the video after the fade-out so it stops loading
    setTimeout(() => {
      if (!popup.classList.contains("is-open")) {
        video.removeAttribute("src");
        video.load();
      }
    }, 450);
  }

  // Tall video (reel)? Make the popup narrower
  video.addEventListener("loadedmetadata", () => {
    box.classList.toggle("is-vertical", video.videoHeight > video.videoWidth);
  });

  // Wrong path or missing file → show a friendly message instead
  video.addEventListener("error", () => {
    if (popup.classList.contains("is-open") && video.getAttribute("src")) box.classList.add("has-error");
  });

  // Close when the video ends
  video.addEventListener("ended", () => {
    if (SETTINGS.closePopupWhenVideoEnds) close();
  });

  // Open from any card (mouse, or Enter/Space on the keyboard)
  $$(".card").forEach((card) => {
    card.setAttribute("tabindex", "0");
    card.setAttribute("role", "button");
    card.addEventListener("click", () => open(card));
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        open(card);
      }
    });
  });

  $("#popupClose").addEventListener("click", close);
  popup.addEventListener("click", (event) => {
    if (event.target === popup) close(); // clicked the dark area outside the box
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && popup.classList.contains("is-open")) close();
  });
}


/* ==============================================================
   9. ABOUT TEXT: LINE BY LINE
   The paragraph is split into the lines you see on screen. Each line
   starts faint and lights up as you scroll through (and fades back
   if you scroll up). The line lighting up right now is red.
   ============================================================== */
function setupAboutLines() {
  const paragraph = $("#aboutText");
  const text = paragraph.textContent.trim().replace(/\s+/g, " ");
  paragraph.setAttribute("aria-label", text);
  let lines = [];
  let builtWidth = 0;

  // Find where the browser wraps the text, and wrap each line in a span
  function build() {
    builtWidth = paragraph.clientWidth;
    paragraph.innerHTML = text.split(" ").map((w) => `<span class="w">${w}</span>`).join(" ");
    const groups = [];
    let lastTop = null;
    $$(".w", paragraph).forEach((word) => {
      if (word.offsetTop !== lastTop) { groups.push([]); lastTop = word.offsetTop; }
      groups[groups.length - 1].push(word.textContent);
    });
    paragraph.innerHTML = groups.map((g) => `<span class="line" aria-hidden="true">${g.join(" ")}</span>`).join("");
    lines = $$(".line", paragraph);
    update();
  }

  function update() {
    if (reduceMotion) {
      lines.forEach((line) => { line.style.opacity = "1"; });
      return;
    }
    const box = paragraph.getBoundingClientRect();
    const start = innerHeight * 0.85;   // starts when the paragraph's top reaches 85% down the screen
    const end = innerHeight * 0.45;     // finishes when its bottom reaches 45% down the screen
    const progress = Math.min(Math.max((start - box.top) / (box.height + start - end), 0), 1);
    const lit = progress * lines.length;

    lines.forEach((line, i) => {
      const amount = Math.min(Math.max(lit - i, 0), 1);  // 0 = faint, 1 = fully lit
      line.style.opacity = String(0.16 + 0.84 * amount);
      line.style.transform = `translateY(${(1 - amount) * 0.25}em)`;
      line.classList.toggle("is-front", amount > 0 && amount < 1);
    });
  }

  build();
  if (document.fonts) document.fonts.ready.then(build);
  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { if (paragraph.clientWidth !== builtWidth) build(); }, 200);
  });
  onScrollFrame(update);
}


/* ==============================================================
   9b. TOOLS CAROUSEL
   The icons glide sideways forever. The script copies them enough
   times to fill the row, and jumps back by one set when a full set
   has passed, so you never see the end. The icon nearest the middle
   grows a little and shows its name. Clicking makes an icon pop like
   a Mac Dock icon and glow for a moment.
   ============================================================== */
function setupToolsCarousel() {
  const stage = $(".tools-stage");
  const track = $("#toolsTrack");
  if (!stage || !track) return;
  const originals = $$(".tool", track);

  // Distance from one icon to the next
  function pitch() {
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    return originals[0].offsetWidth + gap;
  }

  // Add copies until there's always enough icons to fill the row
  let oneSet = pitch() * originals.length;
  function fill() {
    oneSet = pitch() * originals.length;
    const setsNeeded = Math.ceil(stage.clientWidth / oneSet) + 3;
    const setsNow = $$(".tool", track).length / originals.length;
    for (let s = setsNow; s < setsNeeded; s++) {
      originals.forEach((tool) => {
        const copy = tool.cloneNode(true);
        copy.setAttribute("aria-hidden", "true");
        copy.tabIndex = -1;
        track.appendChild(copy);
      });
    }
  }
  fill();
  window.addEventListener("resize", fill);

  const tools = () => $$(".tool", track);
  const count = originals.length;
  let index = count;          // which icon is in the middle (starts in the 2nd set, so there are icons on the left)
  let elapsed = 0;            // time spent in the current rest + glide
  let paused = false;
  let last = performance.now();
  // slow → faster → slow
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  stage.addEventListener("mouseenter", () => { paused = true; });
  stage.addEventListener("mouseleave", () => { paused = false; });

  // Click: Dock-style pop + glow
  track.addEventListener("click", (event) => {
    const tool = event.target.closest(".tool");
    if (!tool) return;
    tool.classList.remove("is-popping");
    void tool.offsetWidth; // restart the animation
    tool.classList.add("is-popping", "is-glowing");
    clearTimeout(tool._glowTimer);
    tool._glowTimer = setTimeout(() => tool.classList.remove("is-glowing"), 1600);
  });
  track.addEventListener("animationend", (event) => {
    const tool = event.target.closest(".tool");
    if (tool) tool.classList.remove("is-popping");
  });

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    const box = stage.getBoundingClientRect();
    const onScreen = box.bottom > 0 && box.top < innerHeight;

    if (onScreen) {
      // Rest with an icon in the middle, then glide one step to the next
      if (!paused && !reduceMotion) elapsed += dt * 1000;
      const rest = SETTINGS.toolsPauseTime;
      const move = SETTINGS.toolsMoveTime;
      if (elapsed >= rest + move) {
        elapsed -= rest + move;
        index++;
        if (index >= 2 * count) index -= count;   // a full set passed: jump back invisibly
      }
      const glide = elapsed > rest ? easeInOut((elapsed - rest) / move) : 0;
      const step = pitch();
      const iconWidth = originals[0].offsetWidth;
      const x = box.width / 2 - ((index + glide) * step + iconWidth / 2);
      track.style.transform = `translateX(${x}px)`;

      // Grow the icons near the middle and label the closest one
      const middle = box.left + box.width / 2;
      const reach = box.width * 0.2;
      let closest = null;
      let closestDistance = Infinity;
      const all = tools();
      const sizes = all.map((tool) => {
        const r = tool.getBoundingClientRect();
        const distance = Math.abs(r.left + r.width / 2 - middle);
        if (distance < closestDistance) { closestDistance = distance; closest = tool; }
        return (1 + 0.2 * Math.max(0, 1 - distance / reach)).toFixed(3);
      });
      // Write all changes after measuring (keeps it smooth)
      all.forEach((tool, i) => {
        tool.style.setProperty("--s", sizes[i]);
        if (tool !== closest && tool.classList.contains("is-center")) tool.classList.remove("is-center");
      });
      if (closest && !closest.classList.contains("is-center")) closest.classList.add("is-center");
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}


/* ==============================================================
   10. CONTACT LINKS: MAGNETIC PULL
   The link drifts a little toward the mouse while you hover it.
   (The glow itself is in style.css → 8. CONTACT.)
   ============================================================== */
function setupMagneticLinks() {
  const links = $$(".contact-link");
  links.forEach((link, i) => link.style.setProperty("--delay", `${i * 0.1}s`));

  if (!canHover || reduceMotion || !SETTINGS.magneticPull) return;

  links.forEach((link) => {
    link.addEventListener("mousemove", (event) => {
      const box = link.getBoundingClientRect();
      const x = (event.clientX - (box.left + box.width / 2)) * SETTINGS.magneticPull;
      const y = (event.clientY - (box.top + box.height / 2)) * SETTINGS.magneticPull;
      link.style.setProperty("--pull-x", `${x}px`);
      link.style.setProperty("--pull-y", `${y}px`);
    });
    link.addEventListener("mouseleave", () => {
      link.style.setProperty("--pull-x", "0px");
      link.style.setProperty("--pull-y", "0px");
    });
  });
}


/* ==============================================================
   11. SCROLL ANIMATIONS
   Adds "is-visible" when something scrolls into view. With
   replayAnimations on, it's removed again when it leaves, so the
   animation plays every time you scroll back to it.
   ============================================================== */
function setupReveal() {
  // Cards in the same row come in one after another
  $$(".card").forEach((card, i) => card.style.setProperty("--delay", `${(i % 3) * SETTINGS.cardStagger}s`));
  // So do the services
  $$(".service").forEach((service, i) => service.style.setProperty("--delay", `${0.15 + i * 0.15}s`));

  const items = [
    ...$$("[data-reveal]"),
    ...$$(".card"),
    $(".services-list"),
    $("#beatGrid"),
    $(".footer")
  ].filter(Boolean);

  if (reduceMotion || !("IntersectionObserver" in window)) {
    items.forEach((item) => item.classList.add("is-visible"));
    return;
  }

  const watcher = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const el = entry.target;
      if (entry.isIntersecting) {
        el.classList.add("is-visible");
        if (el.classList.contains("footer")) startFooterSweep();
        if (!SETTINGS.replayAnimations) watcher.unobserve(el);
      } else if (SETTINGS.replayAnimations) {
        el.classList.remove("is-visible");
      }
    });
  }, { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });

  items.forEach((item) => watcher.observe(item));
}


/* ==============================================================
   12. FOOTER
   - Splits the name into letters (each one rises in on scroll)
   - Sizes it so the letters touch the left and right screen edges
   - A round light follows the mouse over the name and the letters
     near it lift up
   ============================================================== */
const footerWrap = $(".footer-name-wrap");
const footerName = $("#footerName");

function splitFooterName() {
  const text = footerName.textContent.trim();
  footerName.setAttribute("aria-label", text);
  footerName.innerHTML = [...text]
    .map((c, i) => `<span class="footer-letter" style="--i:${i}" aria-hidden="true"><span class="footer-glyph">${c}</span></span>`)
    .join("");
}

function fitFooterName() {
  const style = getComputedStyle(footerName);
  const text = footerName.getAttribute("aria-label");

  // Width of the whole name at 100px…
  footerWrap.style.fontSize = "100px";
  const width = footerName.getBoundingClientRect().width;

  // …minus the small empty space before the first letter and after the last
  const ctx = document.createElement("canvas").getContext("2d");
  ctx.font = `${style.fontWeight} 100px ${style.fontFamily}`;
  const first = ctx.measureText(text[0]);
  const last = ctx.measureText(text[text.length - 1]);
  const spaceLeft = -first.actualBoundingBoxLeft;
  const spaceRight = last.width - last.actualBoundingBoxRight;
  const inkWidth = (width - spaceLeft - spaceRight) * 1.004; // tiny safety margin so edges are never clipped

  // Font size in vw so it keeps fitting when the window is resized
  footerWrap.style.fontSize = `${(100 / inkWidth) * 100}vw`;
  footerName.style.marginLeft = `${-spaceLeft / 100 + 0.002 * inkWidth / 100}em`;
}

/* Moves the light to a point on the screen. Each letter gets the
   light's position measured from its own corner. */
let footerGlyphs = [];

/* Makes the light's shape wobble: the four soft blobs it's made of
   (see style.css → .footer-glyph) drift around each other while the
   light is on, so the edge keeps warping like a distortion effect. */
let wobbleFrame = null;
let wobbleUntil = 0;

function wobbleFooterLight() {
  wobbleUntil = performance.now() + 1200; // keep going a moment after the light switches off
  if (wobbleFrame || reduceMotion) return;

  function step(now) {
    const t = now / 1000;
    const size = innerWidth * (innerWidth <= 700 ? 0.4 : 0.22) * SETTINGS.footerWobble;
    const set = (name, value) => footerWrap.style.setProperty(name, `${(value * size).toFixed(1)}px`);
    set("--b1x", Math.sin(t * 1.7) * 0.16);        set("--b1y", Math.cos(t * 1.3) * 0.1);
    set("--b2x", Math.sin(t * 0.9 + 1) * 0.3);     set("--b2y", Math.sin(t * 1.4 + 2) * 0.16);
    set("--b3x", Math.cos(t * 1.2 + 2) * 0.24);    set("--b3y", Math.sin(t * 0.8 + 1) * 0.24);
    set("--b4x", Math.sin(t * 1.5 + 3) * 0.34);    set("--b4y", Math.cos(t * 1.8 + 2) * 0.2);

    if (footerWrap.classList.contains("is-lit")) wobbleUntil = now + 1200;
    wobbleFrame = now < wobbleUntil ? requestAnimationFrame(step) : null;
  }
  wobbleFrame = requestAnimationFrame(step);
}

function placeFooterLight(x, y) {
  footerGlyphs.forEach((glyph) => {
    const box = glyph.getBoundingClientRect();
    glyph.style.setProperty("--lx", `${x - box.left}px`);
    glyph.style.setProperty("--ly", `${y - box.top}px`);
  });
}

/* A light sweeps once across the name each time the footer appears */
let sweepFrame;

function startFooterSweep() {
  if (reduceMotion || footerWrap.matches(":hover")) return;
  cancelAnimationFrame(sweepFrame);

  setTimeout(() => {
    const duration = 2200;
    const startTime = performance.now();
    footerWrap.classList.add("is-lit");
    wobbleFooterLight();

    function step(now) {
      const t = Math.min((now - startTime) / duration, 1);
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; // smooth start and finish
      const box = footerWrap.getBoundingClientRect();
      placeFooterLight(-0.2 * innerWidth + eased * 1.4 * innerWidth, box.top + box.height * 0.45);
      if (t > 0.7 && !footerWrap.matches(":hover")) footerWrap.classList.remove("is-lit");
      if (t < 1) sweepFrame = requestAnimationFrame(step);
    }
    sweepFrame = requestAnimationFrame(step);
  }, 1200); // wait for the letters to land first
}

function setupFooterLight() {
  footerGlyphs = $$(".footer-glyph", footerName);
  if (!canHover || reduceMotion) return;

  footerWrap.addEventListener("mouseenter", () => {
    cancelAnimationFrame(sweepFrame);
    footerWrap.classList.add("is-lit");
    wobbleFooterLight();
  });

  footerWrap.addEventListener("mousemove", (event) => {
    placeFooterLight(event.clientX, event.clientY);

    // Letters near the mouse lift up
    const reach = innerWidth * 0.22;
    footerGlyphs.forEach((glyph) => {
      const box = glyph.getBoundingClientRect();
      const distance = Math.abs(event.clientX - (box.left + box.width / 2));
      const strength = Math.max(0, 1 - distance / reach);
      glyph.style.setProperty("--lift", `${-strength * SETTINGS.footerLift}%`);
    });
  });

  footerWrap.addEventListener("mouseleave", () => {
    footerWrap.classList.remove("is-lit");
    footerGlyphs.forEach((glyph) => glyph.style.setProperty("--lift", "0%"));
  });
}

function setupFooter() {
  $("#year").textContent = new Date().getFullYear();
  splitFooterName();
  fitFooterName();
  if (document.fonts) document.fonts.ready.then(fitFooterName); // re-fit once the font has loaded
  setupFooterLight();
}


/* ==============================================================
   START EVERYTHING
   ============================================================== */
setupThemeSwitch();
setupSmoothScroll();
setupScrollProgress();
setupNavbar();
setupBanner();
setupLogo();
splitWords();
setupFilters();
setupCardTilt();
setupBeatGrid();
setupPopup();
setupAboutLines();
setupToolsCarousel();
setupMagneticLinks();
setupFooter();
setupReveal();
