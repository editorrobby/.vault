/* ==============================================================
   RONIE · PORTFOLIO · SCRIPT
   --------------------------------------------------------------
   What's in here (each part is its own small function):
     0. SETTINGS              ← easy things to change
     1. Theme switch (light / dark)
     2. Navbar (glass on scroll, current section, colour over banner)
     3. Banner (letters animation, showreel fade-in, parallax)
     4. Logo video
     5. Work filters
     6. Video popup
     7. Scroll animations (fade-ups)
     8. Footer (name touches both edges, year)
   ============================================================== */


/* ==============================================================
   0. SETTINGS
   ============================================================== */
const SETTINGS = {
  scrollStopDelay: 200,         // ms after scrolling stops before the navbar goes back to normal
  parallaxVideo: 0.25,          // how much slower the showreel moves on scroll (0 = off)
  parallaxName: 0.15,           // how much the banner name drifts up on scroll (0 = off)
  closePopupWhenVideoEnds: true,// close the popup automatically when the video finishes
  rememberTheme: true,          // remember the visitor's light/dark choice
  cardStagger: 0.08             // seconds between each card fading in
};


/* Short helpers */
const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;


/* ==============================================================
   1. THEME SWITCH
   The starting theme is set in <head> (saved choice, or the
   device's setting). This handles the button.
   ============================================================== */
function setupThemeSwitch() {
  const root = document.documentElement;
  const button = $("#themeToggle");

  button.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    if (SETTINGS.rememberTheme) {
      try { localStorage.setItem("theme", next); } catch (e) {}
    }
  });

  // If the visitor hasn't picked a theme, follow their device when it changes
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (event) => {
    let saved = null;
    try { saved = localStorage.getItem("theme"); } catch (e) {}
    if (!saved) root.setAttribute("data-theme", event.matches ? "dark" : "light");
  });
}


/* ==============================================================
   2. NAVBAR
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
    const pastBanner = window.scrollY > hero.offsetHeight - nav.offsetHeight;
    nav.classList.toggle("is-on-page", pastBanner);

    // At the very bottom of the page, underline the last link (Contact)
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    if (atBottom) links.forEach((link, i) => link.classList.toggle("is-current", i === links.length - 1));
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  nav.classList.toggle("is-on-page", window.scrollY > hero.offsetHeight - nav.offsetHeight);

  // Underline the link of the section you're currently looking at
  const sections = links.map((link) => $(link.getAttribute("href")));

  const watcher = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      links.forEach((link) => {
        link.classList.toggle("is-current", link.getAttribute("href") === "#" + entry.target.id);
      });
    });
  }, { rootMargin: "-45% 0px -50% 0px" });

  sections.forEach((section) => section && watcher.observe(section));

  // No link is underlined while you're on the banner
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) links.forEach((link) => link.classList.remove("is-current"));
  }, { rootMargin: "-45% 0px -50% 0px" }).observe(hero);
}


/* ==============================================================
   3. BANNER
   ============================================================== */
function setupBanner() {
  // Wrap each letter of the name in a <span> so they can animate one by one
  const name = $("#heroName");
  const letters = [...name.textContent.trim()];
  name.setAttribute("aria-label", name.textContent.trim());
  name.innerHTML = letters
    .map((letter, i) => `<span class="letter" style="--i:${i}" aria-hidden="true">${letter === " " ? "&nbsp;" : letter}</span>`)
    .join("");

  // Fade the showreel in once it starts playing
  const video = $(".hero-video");
  video.addEventListener("playing", () => video.classList.add("is-ready"));
  if (!video.paused) video.classList.add("is-ready");

  // Parallax: video moves slower than the page, name drifts up and fades
  if (reduceMotion) return;
  const hero = $("#home");
  const content = $(".hero-content");
  let ticking = false;

  window.addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      const height = hero.offsetHeight;
      if (y <= height) {
        video.style.transform = `translateY(${y * SETTINGS.parallaxVideo}px)`;
        content.style.transform = `translateY(${-y * SETTINGS.parallaxName}px)`;
        content.style.opacity = Math.max(0, 1 - (y / height) * 1.3);
      }
      ticking = false;
    });
  }, { passive: true });
}


/* ==============================================================
   4. LOGO VIDEO
   Shows the "R" circle until assets/logo/logo.mp4 exists.
   ============================================================== */
function setupLogo() {
  const logo = $(".logo");
  const video = $(".logo-video");
  video.addEventListener("playing", () => logo.classList.add("has-video"));
  video.addEventListener("error", () => video.remove());
}


/* ==============================================================
   5. WORK FILTERS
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

      // 1) fade every card out
      cards.forEach((card) => card.classList.add("is-fading"));

      // 2) hide the ones that don't match, then fade the rest back in
      setTimeout(() => {
        cards.forEach((card) => {
          card.hidden = !(filter === "all" || card.dataset.category === filter);
        });
        requestAnimationFrame(() => {
          cards.forEach((card) => card.classList.remove("is-fading"));
        });
      }, 300);
    });
  });
}


/* ==============================================================
   6. VIDEO POPUP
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
    video.pause();
    // Clear the video after the fade-out so it stops loading
    setTimeout(() => {
      if (!popup.classList.contains("is-open")) {
        video.removeAttribute("src");
        video.load();
      }
    }, 400);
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
   7. SCROLL ANIMATIONS
   Elements with data-reveal (and every card) fade up as they
   scroll into view.
   ============================================================== */
function setupReveal() {
  // Cards in the same row fade in one after another
  $$(".card").forEach((card, i) => {
    card.style.setProperty("--delay", `${(i % 3) * SETTINGS.cardStagger}s`);
  });

  // Services fade in one after another too
  $$(".service").forEach((service, i) => {
    service.style.setProperty("--delay", `${i * 0.12}s`);
  });

  const items = [...$$("[data-reveal]"), ...$$(".card"), $(".footer")];

  if (reduceMotion || !("IntersectionObserver" in window)) {
    items.forEach((item) => item.classList.add("is-visible"));
    return;
  }

  const watcher = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        watcher.unobserve(entry.target); // animate only once
      }
    });
  }, { threshold: 0.12 });

  items.forEach((item) => watcher.observe(item));
}


/* ==============================================================
   8. FOOTER
   Sizes the big name so its letters touch the left and right
   edges of the screen exactly, whatever name you type.
   ============================================================== */
function fitFooterName() {
  const wrap = $(".footer-name-wrap");
  const name = $("#footerName");
  const style = getComputedStyle(name);

  // Measure the real ink of the letters at 100px
  const canvas = document.createElement("canvas").getContext("2d");
  canvas.font = `${style.fontWeight} 100px ${style.fontFamily}`;
  const ink = canvas.measureText(name.textContent.trim());
  const left = ink.actualBoundingBoxLeft;   // empty space before the first letter (negative)
  const inkWidth = left + ink.actualBoundingBoxRight;

  // Font size in vw so it keeps fitting when the window is resized
  wrap.style.fontSize = `${(100 / inkWidth) * 100}vw`;
  // Pull the name left so the first letter touches the edge
  name.style.marginLeft = `${left / 100}em`;
}

function setupFooter() {
  $("#year").textContent = new Date().getFullYear();
  fitFooterName();
  // Re-fit once the font has finished loading
  if (document.fonts) document.fonts.ready.then(fitFooterName);
}


/* ==============================================================
   START EVERYTHING
   ============================================================== */
setupThemeSwitch();
setupNavbar();
setupBanner();
setupLogo();
setupFilters();
setupPopup();
setupReveal();
setupFooter();
