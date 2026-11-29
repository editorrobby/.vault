/* ==============================================================
   RONIE · PORTFOLIO · SCRIPT
   --------------------------------------------------------------
   What's in here (each part is its own small function):
     0. SETTINGS              ← easy things to change
     1. Theme switch (light / dark, circle animation)
     1b. Smooth scrolling
     2. Scroll progress line
     3. Navbar (glass on scroll, current section, colour over banner)
     4. Banner (name animation, showreel, scroll effects)
     5. Logo video
     6. Headings (word-by-word animation)
     7. Work filters + card tilt
     8. Video popup
     9. About text (lights up letter by letter as you scroll)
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
  aboutOrangeLetters: 10,        // how many of the newest lit About letters glow orange
  magneticPull: 0.25,            // how strongly contact links follow the mouse (0 = off)
  footerLift: 10,                // how high footer letters lift near the mouse, in % (0 = off)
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

    // At the very bottom of the page, underline the last link (Contact)
    const atBottom = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    if (atBottom) links.forEach((link, i) => link.classList.toggle("is-current", i === links.length - 1));
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  nav.classList.toggle("is-on-page", scrollY > hero.offsetHeight - nav.offsetHeight);

  // Underline the link of the section you're currently looking at
  const watcher = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) return; // bottom: Contact stays underlined
      links.forEach((link) => {
        link.classList.toggle("is-current", link.getAttribute("href") === "#" + entry.target.id);
      });
    });
  }, { rootMargin: "-45% 0px -50% 0px" });

  links.forEach((link) => {
    const section = $(link.getAttribute("href"));
    if (section) watcher.observe(section);
  });

  // No link is underlined while you're on the banner
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) links.forEach((link) => link.classList.remove("is-current"));
  }, { rootMargin: "-45% 0px -50% 0px" }).observe(hero);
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
   9. ABOUT TEXT: LETTER BY LETTER
   Every letter starts faint. As you scroll through the paragraph
   the letters light up in reading order (and fade back if you
   scroll up). The newest few glow orange.
   ============================================================== */
function setupAboutLetters() {
  const paragraph = $("#aboutText");
  const text = paragraph.textContent.trim().replace(/\s+/g, " ");
  paragraph.setAttribute("aria-label", text);

  // Words stay together so lines wrap normally; each letter gets its own span
  paragraph.innerHTML = text
    .split(" ")
    .map((word) => `<span class="word" aria-hidden="true">${[...word].map((c) => `<span class="ch">${c}</span>`).join("")}</span>`)
    .join(" ");

  const letters = $$(".ch", paragraph);

  if (reduceMotion) {
    letters.forEach((letter) => letter.classList.add("is-lit"));
    return;
  }

  let lastCount = -1;

  onScrollFrame(() => {
    const box = paragraph.getBoundingClientRect();
    const start = innerHeight * 0.85;   // starts when the paragraph's top reaches 85% down the screen
    const end = innerHeight * 0.45;     // finishes when its bottom reaches 45% down the screen
    const progress = Math.min(Math.max((start - box.top) / (box.height + start - end), 0), 1);
    const count = Math.round(progress * letters.length);
    if (count === lastCount) return;
    lastCount = count;

    const front = count < letters.length ? SETTINGS.aboutOrangeLetters : 0;
    letters.forEach((letter, i) => {
      letter.classList.toggle("is-lit", i < count);
      letter.classList.toggle("is-front", i < count && i >= count - front);
    });
  });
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
    $(".footer")
  ];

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

/* Moves the round light to a point on the screen. Each letter gets the
   light's position measured from its own corner. */
let footerGlyphs = [];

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
setupPopup();
setupAboutLetters();
setupMagneticLinks();
setupFooter();
setupReveal();
