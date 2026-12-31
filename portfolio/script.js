/* ==============================================================
   RONIE · PORTFOLIO · SCRIPT
   --------------------------------------------------------------
   What's in here (each part is its own small function):
     0. SETTINGS              ← easy things to change
     1. Theme switch (light / dark, circle animation)
     1b. Smooth scrolling
     3. Navbar (glass on scroll, current section, colour over banner)
     4. Banner (name slides up, showreel, scroll effects)
     5. Logo video
     6. Headings (word-by-word animation)
     7. Work filters + card tilt
     7a. Looping clips (animate in and out as you scroll)
     7b. Beat grid (pads that light up in rhythm)
     8. Video popup
     9. About text (lights up line by line as you scroll)
     9b. Tools carousel (endless icon row, drag/swipe, Dock-style pop on click)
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
  clipStagger: 0.09,             // seconds between clips in the same row animating
  beatBpm: 118,                  // speed of the beat grid, in beats per minute
  beatColumns: 22,               // pads per row on PC (more = smaller pads)
  beatColumnsPhone: 11,          // pads per row on phones
  beatPickTime: 3000,            // ms a clicked pad keeps glowing before it goes back to normal
  toolsMoveTime: 1400,           // ms each tool icon takes to glide one step (slow → faster → slow)
  toolsPauseTime: 900,           // ms it rests with an icon in the middle before the next step
  toolsResumeDelay: 3000,        // ms the tools row waits after you touch/drag/click it before moving again
  magneticPull: 0.25,            // how strongly contact links follow the mouse (0 = off)
  footerLift: 10,                // how high footer letters lift near the mouse, in % (0 = off)
  footerWobble: 1,               // how much the footer light warps its shape (0 = steady)
  footerLightSize: 1,            // size of the footer light (1 = normal, 1.5 = bigger)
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
function setupBanner() {
  // Wrap each letter: <span class="letter-box"><span class="letter">R</span></span>
  // The box hides the letter until it slides up (see style.css → 4. BANNER)
  const name = $("#heroName");
  const text = name.textContent.trim();
  name.setAttribute("aria-label", text);
  name.innerHTML = [...text]
    .map((letter, i) =>
      `<span class="letter-box" aria-hidden="true"><span class="letter" style="--i:${i}">${letter === " " ? "&nbsp;" : letter}</span></span>`)
    .join("");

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
   7a. LOOPING CLIPS
   Each clip animates IN when it scrolls onto the screen and OUT when
   it's about to leave at the top (and the reverse when scrolling up).
   Clips loop non-stop while visible, and rest while off screen to
   save battery.
   ============================================================== */
function setupClips() {
  const clips = $$(".clip");
  if (!clips.length) return;
  const videos = clips.map((clip) => $("video", clip));

  function update() {
    const perRow = innerWidth <= 700 ? 2 : 3;
    clips.forEach((clip, i) => {
      clip.style.setProperty("--delay", `${(i % perRow) * SETTINGS.clipStagger}s`);
      const box = clip.getBoundingClientRect();
      const past = box.bottom < innerHeight * 0.16;               // nearly gone at the top
      const isIn = !past && box.top < innerHeight * 0.9;          // has come up from the bottom
      clip.classList.toggle("is-in", isIn || reduceMotion);
      clip.classList.toggle("is-past", past && !reduceMotion);

      const near = box.bottom > -innerHeight * 0.3 && box.top < innerHeight * 1.3;
      const video = videos[i];
      if (near && video.paused) video.play().catch(() => {});
      if (!near && !video.paused) video.pause();
    });
  }

  onScrollFrame(update);
  // If the browser paused the clips (e.g. after switching tabs), start them again
  document.addEventListener("visibilitychange", () => { if (!document.hidden) update(); });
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
    const wanted = innerWidth <= 700 ? SETTINGS.beatColumnsPhone : SETTINGS.beatColumns;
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

  // Click a pad: it bounces and glows for a few seconds, then goes back to normal
  grid.addEventListener("click", (event) => {
    const cell = event.target.closest(".beat-cell");
    if (!cell) return;
    cell.classList.add("is-picked");
    clearTimeout(cell._pickTimer);
    cell._pickTimer = setTimeout(() => cell.classList.remove("is-picked"), SETTINGS.beatPickTime);
    cell.classList.remove("is-pressed");
    void cell.offsetWidth; // restart the bounce
    cell.classList.add("is-pressed");
    setTimeout(() => cell.classList.remove("is-pressed"), 450);
  });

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
   Click a card → popup opens and its YouTube video (data-youtube) or
   video file (data-video) plays with sound.
   It closes with ✕, a click outside, the Esc key, or when the
   video ends.
   ============================================================== */
/* Finds the 11-character YouTube video ID in any kind of YouTube link:
   youtube.com/watch?v=…, youtu.be/…, youtube.com/shorts/…, /embed/…, /live/… */
function youTubeId(link) {
  if (!link) return null;
  const match = link.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/);
  if (match) return match[1];
  return /^[\w-]{11}$/.test(link.trim()) ? link.trim() : null; // just the ID on its own
}

/* Loads YouTube's player code once (in the background, when the page opens),
   so a click can start the video straight away */
let youTubeReady = null;
function loadYouTube() {
  if (window.YT && window.YT.Player) return Promise.resolve();
  if (!youTubeReady) {
    youTubeReady = new Promise((resolve) => {
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { if (previous) previous(); resolve(); };
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      document.head.appendChild(script);
    });
  }
  return youTubeReady;
}

function setupPopup() {
  const popup = $("#popup");
  const box = $(".popup-box", popup);
  const video = $("#popupVideo");
  const youTubeBox = $("#popupYouTube");
  const errorText = $("#popupError");

  let openCard = null;
  let player = null;       // the YouTube player while one is open

  loadYouTube();           // get YouTube ready in the background

  function showError(message) {
    errorText.textContent = message;
    box.classList.add("has-error");
  }

  // Plays a YouTube video in the popup, with sound, and closes when it ends
  function playYouTube(id) {
    box.classList.add("is-youtube");
    youTubeBox.innerHTML = '<div id="popupYouTubePlayer"></div>';

    const start = () => {
      if (!popup.classList.contains("is-open")) return;
      player = new YT.Player("popupYouTubePlayer", {
        videoId: id,
        playerVars: { autoplay: 1, rel: 0, playsinline: 1, modestbranding: 1 },
        events: {
          onReady: (event) => { event.target.unMute(); event.target.playVideo(); },
          onStateChange: (event) => {
            if (event.data === YT.PlayerState.ENDED && SETTINGS.closePopupWhenVideoEnds) close();
          }
        }
      });
    };

    if (window.YT && window.YT.Player) {
      start();
    } else {
      // YouTube's player code couldn't load (e.g. blocked): use a simple embed instead
      const fallback = setTimeout(() => {
        if (player || !popup.classList.contains("is-open")) return;
        youTubeBox.innerHTML = `<iframe src="https://www.youtube.com/embed/${id}?autoplay=1&rel=0&playsinline=1" title="YouTube video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
      }, 2500);
      loadYouTube().then(() => { clearTimeout(fallback); start(); });
    }
  }

  function open(card) {
    // The clicked card's title turns blue while its video is open
    if (openCard) openCard.classList.remove("is-active");
    openCard = card;
    card.classList.add("is-active");

    // Fill in the popup from the card
    $("#popupTag").textContent = $(".card-tag", card).textContent;
    $("#popupTitle").textContent = $(".card-title", card).textContent;
    $("#popupInfo").textContent = card.dataset.info || "";
    $("#popupClient").textContent = card.dataset.client || "";
    $("#popupYear").textContent = card.dataset.year || "";

    box.classList.remove("has-error", "is-vertical", "is-youtube");

    popup.classList.add("is-open");
    popup.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
    if (smoothScroll) smoothScroll.stop();

    const link = card.dataset.youtube;
    if (link !== undefined) {
      // ---- YouTube video
      const id = youTubeId(link);
      // Shorts and reels get the tall, narrow popup
      const tall = /\/shorts\//.test(link) || card.dataset.vertical === "true" || card.dataset.category === "reels";
      box.classList.toggle("is-vertical", tall);
      if (id) playYouTube(id);
      else showError("Add this video's YouTube link in index.html (data-youtube on the card).");
    } else {
      // ---- Video file from the assets folder
      video.src = card.dataset.video;
      video.muted = false;
      const playing = video.play(); // with sound (allowed because the visitor clicked)
      if (playing) playing.catch(() => {});
    }

    $("#popupClose").focus({ preventScroll: true });
  }

  function close() {
    if (openCard) { openCard.classList.remove("is-active"); openCard = null; }
    if (document.activeElement && document.activeElement.classList.contains("card")) document.activeElement.blur(); // title back to white
    popup.classList.remove("is-open");
    popup.setAttribute("aria-hidden", "true");
    document.body.classList.remove("no-scroll");
    if (smoothScroll) smoothScroll.start();
    video.pause();
    if (player) { try { player.destroy(); } catch (e) {} player = null; }

    // Clear everything after the fade-out so nothing keeps playing or loading
    setTimeout(() => {
      if (!popup.classList.contains("is-open")) {
        youTubeBox.innerHTML = "";
        video.removeAttribute("src");
        video.load();
      }
    }, 450);
  }

  // Video files: tall video (reel)? Make the popup narrower
  video.addEventListener("loadedmetadata", () => {
    box.classList.toggle("is-vertical", video.videoHeight > video.videoWidth);
  });

  // Video files: wrong path or missing file → friendly message
  video.addEventListener("error", () => {
    if (popup.classList.contains("is-open") && video.getAttribute("src")) {
      showError("Can't find this video. Check the data-video path on the card.");
    }
  });

  // Video files: close when the video ends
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
    const start = innerHeight * 0.85;                    // starts when the paragraph's top reaches 85% down the screen
    const end = innerHeight * 0.58 - box.height / 2;     // fully lit by the time the paragraph reaches the middle of the screen
    const progress = Math.min(Math.max((start - box.top) / Math.max(start - end, 1), 0), 1);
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
   The icons move one step at a time (slow → faster → slow, then a
   short rest). The script copies them enough times to fill the row
   and quietly jumps back by one set, so you never see the end.
   - Drag / swipe it, or scroll sideways on a trackpad: it follows,
     then snaps to the nearest icon.
   - Click an icon: it pops like a Mac Dock icon and glows.
   - After you touch, drag, scroll or click it, it waits a few seconds
     (toolsResumeDelay) and then starts moving again by itself.
   The icon nearest the middle grows a little and shows its name.
   ============================================================== */
function setupToolsCarousel() {
  const stage = $(".tools-stage");
  const track = $("#toolsTrack");
  if (!stage || !track) return;
  const originals = $$(".tool", track);
  const count = originals.length;

  // Distance from one icon to the next
  function pitch() {
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    return originals[0].offsetWidth + gap;
  }

  // Add copies until there's always enough icons to fill the row
  function fill() {
    const oneSet = pitch() * count;
    const setsNeeded = Math.ceil(stage.clientWidth / oneSet) + 3;
    const setsNow = $$(".tool", track).length / count;
    for (let s = setsNow; s < setsNeeded; s++) {
      originals.forEach((tool) => {
        const copy = tool.cloneNode(true);
        copy.setAttribute("aria-hidden", "true");
        copy.tabIndex = -1;
        track.appendChild(copy);
      });
    }
    $$("img", track).forEach((img) => { img.draggable = false; });
  }
  fill();
  window.addEventListener("resize", fill);

  const tools = () => $$(".tool", track);
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // slow → faster → slow
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);

  let pos = count;        // which icon is in the middle (can be in-between, e.g. 7.4)
  let base = count;       // the icon the automatic movement starts each step from
  let elapsed = 0;        // time spent in the current rest + glide
  let waitUntil = 0;      // after an interaction, don't move by itself until this time
  let drag = null;        // info about a drag in progress
  let snap = null;        // info about a snap-to-icon in progress
  let blockClick = false; // a drag shouldn't also count as a click
  let last = performance.now();

  const pauseForAWhile = () => { waitUntil = performance.now() + SETTINGS.toolsResumeDelay; };

  function snapTo(target) {
    snap = { from: pos, to: target, start: performance.now(), time: 550 };
  }

  // Keep the position inside the middle set (copies make this invisible)
  function wrap() {
    let shift = 0;
    if (pos >= 2 * count) shift = -count;
    if (pos < count) shift = count;
    if (!shift) return;
    pos += shift;
    base += shift;
    if (drag) drag.startPos += shift;
    if (snap) { snap.from += shift; snap.to += shift; }
  }

  // ---- drag / swipe (mouse, finger or pen)
  stage.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    drag = { startX: event.clientX, startPos: pos, lastX: event.clientX, lastTime: performance.now(), speed: 0, moved: false, id: event.pointerId };
    snap = null;
    pauseForAWhile();
  });

  window.addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.startX;
    if (!drag.moved && Math.abs(dx) > 6) {
      drag.moved = true;
      stage.classList.add("is-dragging");
    }
    if (!drag.moved) return;
    const now = performance.now();
    drag.speed = (event.clientX - drag.lastX) / Math.max(now - drag.lastTime, 1); // px per ms
    drag.lastX = event.clientX;
    drag.lastTime = now;
    pos = drag.startPos - dx / pitch();
    pauseForAWhile();
  });

  function endDrag(event) {
    if (!drag || event.pointerId !== drag.id) return;
    if (drag.moved) {
      blockClick = true;
      setTimeout(() => { blockClick = false; }, 0);
      // a quick flick carries on a little further
      const fling = -drag.speed * 220 / pitch();
      snapTo(Math.round(pos + Math.max(-3, Math.min(3, fling))));
    }
    stage.classList.remove("is-dragging");
    drag = null;
    pauseForAWhile();
  }
  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);

  // ---- sideways scrolling (trackpad, or Shift + mouse wheel)
  let wheelTimer;
  stage.addEventListener("wheel", (event) => {
    const sideways = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : (event.shiftKey ? event.deltaY : 0);
    if (!sideways) return; // normal up/down scrolling keeps scrolling the page
    event.preventDefault();
    snap = null;
    pos += sideways / pitch();
    pauseForAWhile();
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => snapTo(Math.round(pos)), 140);
  }, { passive: false });

  // ---- click: Dock-style pop + glow
  track.addEventListener("click", (event) => {
    if (blockClick) return;
    const tool = event.target.closest(".tool");
    if (!tool) return;
    tool.classList.remove("is-popping");
    void tool.offsetWidth; // restart the animation
    tool.classList.add("is-popping", "is-glowing");
    clearTimeout(tool._glowTimer);
    tool._glowTimer = setTimeout(() => tool.classList.remove("is-glowing"), 1600);
    pauseForAWhile();
  });
  track.addEventListener("animationend", (event) => {
    if (event.animationName !== "dock-pop") return;
    const tool = event.target.closest(".tool");
    if (tool) tool.classList.remove("is-popping");
  });

  // ---- every frame
  function frame(now) {
    const dt = Math.min(now - last, 100);
    last = now;
    const box = stage.getBoundingClientRect();
    const onScreen = box.bottom > 0 && box.top < innerHeight;

    if (onScreen) {
      if (drag) {
        // position is set by the pointer
      } else if (snap) {
        const t = Math.min((now - snap.start) / snap.time, 1);
        pos = snap.from + (snap.to - snap.from) * easeOut(t);
        if (t >= 1) { pos = base = snap.to; snap = null; elapsed = 0; }
      } else if (now < waitUntil || reduceMotion) {
        elapsed = 0; // resting after an interaction
      } else {
        // automatic: rest with an icon in the middle, then glide one step
        const rest = SETTINGS.toolsPauseTime;
        const move = SETTINGS.toolsMoveTime;
        elapsed += dt;
        if (elapsed >= rest + move) {
          elapsed -= rest + move;
          base++;
        }
        pos = base + (elapsed > rest ? easeInOut((elapsed - rest) / move) : 0);
      }
      wrap();

      const step = pitch();
      const x = box.width / 2 - (pos * step + originals[0].offsetWidth / 2);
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
   - The blue + red light: three soft coloured copies of the name
     (blue, white, red) sit on top of the grey name, each seen only
     through a soft oval "window". The windows drift around each
     other so the light's shape keeps warping, and they glide after
     the mouse (or sweep across once when the footer appears).
     Only positions change, never the colours, so it stays smooth.
   ============================================================== */
const footerWrap = $(".footer-name-wrap");
const footerName = $("#footerName");

// The three light layers: colour, size (× light size) and how they drift
const FOOTER_LIGHTS = [
  { kind: "blue",  w: 1.6,  h: 0.9,  drift: [0.30, 0.9, 1, 0.16, 1.4, 2] },
  { kind: "white", w: 0.85, h: 1.5,  drift: [0.24, 1.2, 2, 0.24, 0.8, 1] },
  { kind: "red",   w: 0.7,  h: 0.48, drift: [0.16, 1.7, 0, 0.10, 1.3, 0] }
];
let footerLights = [];          // { el, inner, cfg }
let footerLetters = [];         // footerLetters[i] = that letter's glyph in every layer
let footerNamePos = { x: 0, y: 0 };

function lettersHTML(text) {
  return [...text]
    .map((c, i) => `<span class="footer-letter" style="--i:${i}"><span class="footer-glyph">${c}</span></span>`)
    .join("");
}

function splitFooterName() {
  const text = footerName.textContent.trim();
  footerName.setAttribute("aria-label", text);
  footerName.innerHTML = lettersHTML(text);

  footerLights = FOOTER_LIGHTS.map((cfg) => {
    const el = document.createElement("div");
    el.className = `footer-light footer-light--${cfg.kind}`;
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = `<span class="footer-name">${lettersHTML(text)}</span>`;
    footerWrap.appendChild(el);
    return { el, inner: el.firstElementChild, cfg };
  });

  const layers = [footerName, ...footerLights.map((l) => l.inner)];
  footerLetters = [...text].map((_, i) => layers.map((layer) => $$(".footer-glyph", layer)[i]));
}

function fitFooterName() {
  const style = getComputedStyle(footerName);
  const text = footerName.getAttribute("aria-label");

  // Width of the whole name at 100px…
  footerWrap.style.fontSize = "100px";
  footerName.style.marginLeft = "0px";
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
  measureFooter();
}

// Where the grey name sits inside its box, and how big the light is
let lightSize = 0;
function measureFooter() {
  footerNamePos = { x: footerName.offsetLeft, y: footerName.offsetTop };
  lightSize = innerWidth * (innerWidth <= 700 ? 0.7 : 0.38) * SETTINGS.footerLightSize;
  footerLights.forEach(({ el, cfg }) => {
    el.style.width = `${lightSize * cfg.w}px`;
    el.style.height = `${lightSize * cfg.h}px`;
  });
}

/* ---- the light's movement ---- */
const footerLight = { x: -9999, y: 0, targetX: -9999, targetY: 0 };
let footerFrame = null;
let footerRunUntil = 0;
let sweep = null;

function runFooterLight() {
  footerRunUntil = performance.now() + 1500; // keep moving a moment after it switches off (fade-out)
  if (footerFrame) return;

  function step(now) {
    // During a sweep the target travels across the name
    if (sweep) {
      const t = Math.min((now - sweep.start) / sweep.time, 1);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; // gentle start and finish
      footerLight.targetX = sweep.fromX + (sweep.toX - sweep.fromX) * eased;
      footerLight.targetY = sweep.y;
      if (t > 0.88 && !footerWrap.matches(":hover")) footerWrap.classList.remove("is-lit");
      if (t >= 1) sweep = null;
    }

    // Glide smoothly towards the target instead of jumping
    footerLight.x += (footerLight.targetX - footerLight.x) * 0.16;
    footerLight.y += (footerLight.targetY - footerLight.y) * 0.16;

    // Place each coloured window (with its own gentle drift) and keep the
    // coloured name inside it lined up exactly with the grey name
    const s = now / 1000;
    const wobble = SETTINGS.footerWobble * lightSize;
    footerLights.forEach(({ el, inner, cfg }) => {
      const [ax, fx, px, ay, fy, py] = cfg.drift;
      const bx = footerLight.x + Math.sin(s * fx + px) * ax * wobble - (lightSize * cfg.w) / 2;
      const by = footerLight.y + Math.cos(s * fy + py) * ay * wobble - (lightSize * cfg.h) / 2;
      el.style.transform = `translate3d(${bx.toFixed(1)}px, ${by.toFixed(1)}px, 0)`;
      inner.style.transform = `translate3d(${(footerNamePos.x - bx).toFixed(1)}px, ${(footerNamePos.y - by).toFixed(1)}px, 0)`;
    });

    if (footerWrap.classList.contains("is-lit")) footerRunUntil = now + 1500;
    footerFrame = now < footerRunUntil ? requestAnimationFrame(step) : null;
  }
  footerFrame = requestAnimationFrame(step);
}

/* A light sweeps once across the name each time the footer appears */
function startFooterSweep() {
  if (reduceMotion || footerWrap.matches(":hover")) return;
  setTimeout(() => {
    if (footerWrap.matches(":hover")) return;
    const height = footerWrap.offsetHeight;
    sweep = { start: performance.now(), time: 3200, fromX: -0.35 * innerWidth, toX: 1.35 * innerWidth, y: height * 0.5 };
    footerLight.x = footerLight.targetX = sweep.fromX;
    footerLight.y = footerLight.targetY = sweep.y;
    footerWrap.classList.add("is-lit");
    runFooterLight();
  }, 1600); // wait for the letters to land first
}

function setupFooterLight() {
  window.addEventListener("resize", measureFooter);
  if (!canHover || reduceMotion) return;

  const toLocal = (event) => {
    const box = footerWrap.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };

  footerWrap.addEventListener("mouseenter", (event) => {
    sweep = null;
    const p = toLocal(event);
    footerLight.x = footerLight.targetX = p.x;   // start right under the mouse
    footerLight.y = footerLight.targetY = p.y;
    footerWrap.classList.add("is-lit");
    runFooterLight();
  });

  footerWrap.addEventListener("mousemove", (event) => {
    const p = toLocal(event);
    footerLight.targetX = p.x;
    footerLight.targetY = p.y;

    // Letters near the mouse lift up (in every layer, so they stay lined up)
    const reach = innerWidth * 0.22;
    footerLetters.forEach((glyphs) => {
      const box = glyphs[0].getBoundingClientRect();
      const distance = Math.abs(event.clientX - (box.left + box.width / 2));
      const lift = `${-Math.max(0, 1 - distance / reach) * SETTINGS.footerLift}%`;
      glyphs.forEach((glyph) => glyph.style.setProperty("--lift", lift));
    });
  });

  footerWrap.addEventListener("mouseleave", () => {
    footerWrap.classList.remove("is-lit");
    footerLetters.forEach((glyphs) => glyphs.forEach((glyph) => glyph.style.setProperty("--lift", "0%")));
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
setupNavbar();
setupBanner();
setupLogo();
splitWords();
setupFilters();
setupCardTilt();
setupClips();
setupBeatGrid();
setupPopup();
setupAboutLines();
setupToolsCarousel();
setupMagneticLinks();
setupFooter();
setupReveal();
