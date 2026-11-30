/* ==============================================================
   SHRUTI · PORTFOLIO · SCRIPT
   --------------------------------------------------------------
     0. Settings
     1. Theme switch (circle animation)      9. About text (line by line)
     2. Smooth scrolling                     10. Stickers (drag, peel, REC)
     3. Navbar (current link + sliding pill) 11. Tools carousel
     4. Banner (letters, showreel, scroll)   12. Contact links (magnetic)
     5. Logo video + sticker rain            13. Scroll animations
     6. Headings (word by word)              14. Footer (fit, rise, light)
     7. Work filters + card tilt             15. Back to top (rewind)
     8. Video pop-up
   ============================================================== */

/* ==============================================================
   0. SETTINGS
   ============================================================== */
const SETTINGS = {
  scrollStopDelay: 200,          // ms after scrolling stops before the navbar settles
  parallaxVideo: 0.3,            // banner image/video moves slower on scroll
  parallaxName: 0.2,             // banner name drifts up on scroll
  nameSpreadOnScroll: 0.25,      // banner letters spread apart on scroll
  closePopupWhenVideoEnds: true,
  smoothness: 0.07,              // smooth scrolling: lower = floatier, 1 = off
  depthShift: 70,                // px a depth-1 layer drifts up/down across the screen
  depthPush: 260,                // px a depth-1 layer sinks back (Z) away from the centre
  heroZoom: 260,                 // px the banner name flies toward you while scrolling
  cardStagger: 0.1,              // seconds between cards in a row
  cardTilt: 6,                   // degrees thumbnails tilt toward the mouse
  toolsMoveTime: 1400,           // ms per tools step (slow → fast → slow)
  toolsPauseTime: 900,           // ms the tools row rests between steps
  toolsResumeDelay: 3000,        // ms before the tools row moves again after you touch it
  magneticPull: 0.25,            // how much contact links follow the mouse
  footerLift: 10,                // % footer letters lift near the mouse
  footerWobble: 1,               // how much the footer light warps
  footerLightSize: 1,            // footer light size
  rainClicks: 5,                 // logo clicks that start the sticker rain
  rainCount: 40                  // stickers in the rain
};

/* ==============================================================
   CONTACT — fill these in and every link on the page uses them.
   Leave one empty and that link waits (Twitter shows "soon").
   ============================================================== */
const CONTACT = {
  email: "",       // e.g. "shruti@gmail.com"      → opens a new Gmail message to this address
  instagram: "",   // username only, e.g. "shruti.edits" → instagram.com/shruti.edits
  discord: "",     // full invite or profile link, e.g. "https://discord.gg/abc123"
  twitter: ""      // username only, e.g. "shrutiedits"  → x.com/shrutiedits
};

const $ = (s, p = document) => p.querySelector(s);
const $$ = (s, p = document) => [...p.querySelectorAll(s)];
const canHover = window.matchMedia("(hover: hover)").matches;

/* Re-run fn once the web font has really loaded (fonts.ready can resolve too early) */
function afterFonts(fn) {
  if (document.fonts) {
    document.fonts.ready.then(fn);
    document.fonts.addEventListener("loadingdone", fn);
  }
  window.addEventListener("load", fn);
}

/* Page position ignoring transforms (so parallax never feeds back into itself) */
function absTop(el) { let t = 0; while (el) { t += el.offsetTop; el = el.offsetParent; } return t; }

/* Every scroll effect runs in ONE place, in the same frame the smooth
   scroll moves the page (no one-frame lag = no jitter). */
const scrollFns = [];
let scrollTicking = false;
function runScrollFns() { for (let i = 0; i < scrollFns.length; i++) scrollFns[i](); }
function onScrollFrame(fn) { scrollFns.push(fn); fn(); }
function requestScrollFrame() {
  if (scrollTicking) return;
  scrollTicking = true;
  requestAnimationFrame(() => { scrollTicking = false; runScrollFns(); });
}
window.addEventListener("resize", requestScrollFrame);

/* ==============================================================
   1. THEME SWITCH — the new theme spreads out in a circle
   ============================================================== */
function setupThemeSwitch() {
  const root = document.documentElement;
  const button = $("#themeToggle");
  const apply = (theme) => {
    root.setAttribute("data-theme", theme);
    try { localStorage.setItem("shruti-theme", theme); } catch (e) {}
  };
  button.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
    if (!document.startViewTransition) { apply(next); return; }
    const box = button.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const t = document.startViewTransition(() => apply(next));
    t.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 900, easing: "cubic-bezier(0.16, 1, 0.3, 1)", pseudoElement: "::view-transition-new(root)" }
      );
    }).catch(() => {});
  });
}

/* ==============================================================
   2. SMOOTH SCROLLING (Lenis)
   ============================================================== */
let smoothScroll = null;

/* target: 0, a page position in px, or an element (lands 10% below the top) */
function scrollToTarget(target, opts = {}) {
  const isNum = typeof target === "number";
  const offset = isNum ? 0 : -innerHeight * 0.1;
  const o = Object.assign({ offset, duration: 1.4 }, opts);
  if (smoothScroll) {
    smoothScroll.scrollTo(isNum ? target : absTop(target), o);
  } else {
    window.scrollTo({ top: (isNum ? target : absTop(target)) + o.offset, behavior: "smooth" });
  }
}

function setupSmoothScroll() {
  if (window.Lenis && SETTINGS.smoothness < 1) {
    smoothScroll = new Lenis({ lerp: SETTINGS.smoothness, wheelMultiplier: 0.9, smoothWheel: true });
    smoothScroll.on("scroll", runScrollFns);          // effects move in the same frame as the page
    const frame = (time) => { smoothScroll.raf(time); requestAnimationFrame(frame); };
    requestAnimationFrame(frame);
  }
  // native scrolling (phones, or no Lenis): one update per frame
  window.addEventListener("scroll", () => { if (!smoothScroll || !smoothScroll.isScrolling) requestScrollFrame(); }, { passive: true });

  $$('a[href^="#"]').forEach((link) => {
    if (link.id === "toTop") return; // has its own rewind
    const id = link.getAttribute("href");
    if (id.length < 2) return;
    link.addEventListener("click", (event) => {
      event.preventDefault();
      if (id === "#top") { scrollToTarget(0); return; }
      if (id === "#about") {
        // About: put the About text right in the middle of the screen
        const text = $(".about-text");
        const h = text.offsetHeight;
        const top = absTop(text) - Math.max(innerHeight * 0.1, (innerHeight - h) / 2);
        scrollToTarget(Math.max(0, top), { offset: 0 });
        return;
      }
      const target = $(id);
      if (target) scrollToTarget(target);
    });
  });
}

/* ==============================================================
   3. NAVBAR — glass on scroll, current section glows, pill slides
   ============================================================== */
function setupNavbar() {
  const nav = $("#nav");
  const hero = $("#top");
  const links = $$(".nav-links a");
  const pill = $(".nav-pill");
  const sections = links.map((l) => $(l.getAttribute("href")));
  let stopTimer;
  let current = -2;
  // measured once (and on resize), not every frame
  let tops = [], heroH = 0, navH = 0;
  function measure() {
    tops = sections.map((s) => (s ? absTop(s) : Infinity));
    heroH = hero.offsetHeight;
    navH = nav.offsetHeight;
  }
  measure();

  function placePill() {
    const link = links[current];
    pill.classList.toggle("is-on", !!link);
    if (!link) return;
    pill.style.setProperty("--pill-x", `${link.offsetLeft}px`);
    pill.style.setProperty("--pill-w", `${link.offsetWidth}px`);
  }

  function updateCurrent() {
    // A section is "current" once its top passes 60% down the screen
    const line = scrollY + innerHeight * 0.6;
    let now = -1;
    tops.forEach((t, i) => { if (t <= line) now = i; });
    if (now === -1 && scrollY > heroH * 0.2) now = 0;
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) now = links.length - 1;
    if (now === current) return;
    current = now;
    links.forEach((l, i) => l.classList.toggle("is-current", i === current));
    placePill();
  }

  let lastY = scrollY;
  function onScroll() {
    // hide only while the page is really moving (smooth scroll's tiny settling steps don't count)
    const moved = Math.abs(scrollY - lastY);
    lastY = scrollY;
    if (moved > 1.2) {
      nav.classList.add("is-scrolling");
      clearTimeout(stopTimer);
      stopTimer = setTimeout(() => nav.classList.remove("is-scrolling"), SETTINGS.scrollStopDelay);
    }
    nav.classList.toggle("is-on-page", scrollY > heroH - navH);
    updateCurrent();
  }

  onScrollFrame(onScroll);
  window.addEventListener("resize", () => { measure(); updateCurrent(); placePill(); });
  afterFonts(() => { measure(); placePill(); });
}

/* ==============================================================
   4. BANNER — letters rise, showreel fades in, scroll parallax
   ============================================================== */
function setupBanner() {
  const name = $("#heroName");
  const text = name.textContent.trim();
  name.setAttribute("aria-label", text);
  name.innerHTML = [...text]
    .map((c, i) => `<span class="letter-box" aria-hidden="true"><span class="letter" style="--i:${i}">${c === " " ? "&nbsp;" : c}</span></span>`)
    .join("");

  const hero = $("#top");
  const img = $(".hero-img");
  const video = $(".hero-video");
  const source = $("source", video);

  // Showreel: fade in once playing; if the file isn't there, the image stays
  const noVideo = () => video.remove();
  if (source) source.addEventListener("error", noVideo);
  video.addEventListener("error", noVideo);
  video.addEventListener("playing", () => video.classList.add("is-ready"));
  const keepPlaying = () => {
    if (video.isConnected && video.paused && video.readyState > 0 && !video.error) {
      const p = video.play(); if (p) p.catch(() => {});
    }
  };
  video.addEventListener("pause", keepPlaying);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) keepPlaying(); });

  const content = $(".hero-content");
  const boxes = $$(".letter-box", name);
  const middle = (boxes.length - 1) / 2;

  let h = hero.offsetHeight;
  window.addEventListener("resize", () => { h = hero.offsetHeight; });
  onScrollFrame(() => {
    if (scrollY > h) return;
    const p = Math.min(scrollY / h, 1);
    [img, video].forEach((el) => {
      if (!el.isConnected) return;
      el.style.translate = `0 ${scrollY * SETTINGS.parallaxVideo}px`;
      el.style.scale = String(1 + p * 0.12);
    });
    content.style.transform = `translate3d(0, ${-scrollY * SETTINGS.parallaxName}px, ${p * SETTINGS.heroZoom}px)`;
    content.style.opacity = String(Math.max(0, 1 - p * 1.4));
    boxes.forEach((b, i) => { b.style.transform = `translateX(${(i - middle) * p * SETTINGS.nameSpreadOnScroll}em)`; });
  });
}

/* ==============================================================
   5. LOGO VIDEO + STICKER RAIN (click the logo 5 times)
   ============================================================== */
function setupLogo() {
  const logo = $("#logo");
  const video = $(".logo-video", logo);
  const source = $("source", video);
  const remove = () => video.remove();
  if (source) source.addEventListener("error", remove);
  video.addEventListener("error", remove);
  video.addEventListener("playing", () => logo.classList.add("has-video"));

  let clicks = 0, timer;
  logo.addEventListener("click", () => {
    clicks++;
    clearTimeout(timer);
    timer = setTimeout(() => { clicks = 0; }, 1600);
    logo.animate([{ transform: "scale(1)" }, { transform: `scale(${1 + clicks * 0.08}) rotate(${clicks * 12}deg)` }, { transform: "scale(1)" }],
      { duration: 380, easing: "cubic-bezier(.16,1,.3,1)" });
    if (clicks >= SETTINGS.rainClicks) { clicks = 0; stickerRain(); }
  });
}

function stickerRain() {
  const layer = $(".sticker-rain");
  const stickers = $$(".about .sticker");
  if (!stickers.length) return;
  for (let n = 0; n < SETTINGS.rainCount; n++) {
    const drop = document.createElement("div");
    const pick = stickers[Math.floor(Math.random() * stickers.length)];
    const kind = [...pick.classList].find((c) => c.startsWith("s-")) || "";
    drop.className = `rain-drop ${kind}`;          // keeps each sticker's own colours + animation
    drop.innerHTML = $(".sticker-body", pick).innerHTML;
    const size = 60 + Math.random() * 80;
    drop.style.width = `${size}px`;
    layer.appendChild(drop);
    const x = Math.random() * (innerWidth - size * 0.5);
    const sway = (Math.random() - 0.5) * 220;
    const r0 = (Math.random() - 0.5) * 120, r1 = r0 + (Math.random() - 0.5) * 540;
    const anim = drop.animate([
      { transform: `translate(${x}px, ${-size - 40}px) rotate(${r0}deg)` },
      { transform: `translate(${x + sway * 0.6}px, ${innerHeight * 0.55}px) rotate(${(r0 + r1) / 2}deg)`, offset: 0.55 },
      { transform: `translate(${x + sway}px, ${innerHeight + size + 40}px) rotate(${r1}deg)` }
    ], { duration: 2200 + Math.random() * 2200, delay: Math.random() * 1400, easing: "cubic-bezier(.35,0,.75,1)", fill: "backwards" });
    anim.onfinish = () => drop.remove();
  }
}

/* ==============================================================
   6. HEADINGS — word by word (keeps gradient words gradient)
   ============================================================== */
function splitWords() {
  $$("[data-split]").forEach((el) => {
    let w = 0;
    const wrap = (word, cls) => `<span class="word-box" aria-hidden="true"><span class="word${cls ? " " + cls : ""}" style="--w:${w++}">${word}</span></span>`;
    el.setAttribute("aria-label", el.textContent.trim().replace(/\s+/g, " "));
    const parts = [];
    el.childNodes.forEach((node) => {
      const cls = node.nodeType === 1 ? node.className : "";
      node.textContent.split(/\s+/).filter(Boolean).forEach((word) => parts.push(wrap(word, cls)));
    });
    el.innerHTML = parts.join(" ");
  });
}

/* ==============================================================
   7. WORK FILTERS (sliding pill) + CARD TILT
   ============================================================== */
function setupFilters() {
  const buttons = $$(".filter");
  const pill = $(".filter-pill");
  const cards = $$(".card");
  const place = () => {
    const b = $(".filter.is-active");
    pill.style.setProperty("--pill-x", `${b.offsetLeft}px`);
    pill.style.setProperty("--pill-w", `${b.offsetWidth}px`);
  };
  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      const f = button.dataset.filter;
      buttons.forEach((b) => b.classList.toggle("is-active", b === button));
      place();
      cards.forEach((c) => c.classList.add("is-fading"));
      setTimeout(() => {
        cards.forEach((c) => { c.hidden = !(f === "all" || c.dataset.cat === f); });
        requestAnimationFrame(() => cards.forEach((c) => c.classList.remove("is-fading")));
      }, 320);
    });
  });
  window.addEventListener("resize", place);
  afterFonts(place);
  place();
}

function setupCardTilt() {
  if (!canHover) return;
  $$(".card-thumb").forEach((thumb) => {
    thumb.addEventListener("mousemove", (e) => {
      const b = thumb.getBoundingClientRect();
      const x = (e.clientX - b.left) / b.width - 0.5;
      const y = (e.clientY - b.top) / b.height - 0.5;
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
   8. VIDEO POP-UP — .mp4, YouTube or Vimeo; closes when the video ends
   ============================================================== */
function youTubeId(link) {
  if (!link) return null;
  const m = link.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/);
  if (m) return m[1];
  return /^[\w-]{11}$/.test(link.trim()) ? link.trim() : null;
}
function vimeoId(link) {
  const m = (link || "").match(/vimeo\.com\/(?:video\/)?(\d+)/);
  return m ? m[1] : null;
}
let youTubeReady = null;
function loadYouTube() {
  if (window.YT && window.YT.Player) return Promise.resolve();
  if (!youTubeReady) {
    youTubeReady = new Promise((resolve) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { if (prev) prev(); resolve(); };
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      s.async = true;
      document.head.appendChild(s);
    });
  }
  return youTubeReady;
}

function setupPopup() {
  const popup = $("#popup");
  const box = $(".popup-box", popup);
  const video = $("#popupVideo");
  const frame = $("#popupFrame");
  const errorText = $("#popupError");
  const cards = $$(".card");
  let openCard = null;
  let player = null;

  if (cards.some((c) => youTubeId(c.dataset.src))) loadYouTube();

  const showError = (msg) => { errorText.textContent = msg; box.classList.add("has-error"); };

  function playYouTube(id) {
    box.classList.add("is-embed");
    frame.innerHTML = '<div id="popupYouTubePlayer"></div>';
    const start = () => {
      if (!popup.classList.contains("is-open")) return;
      player = new YT.Player("popupYouTubePlayer", {
        videoId: id,
        playerVars: { autoplay: 1, rel: 0, playsinline: 1, modestbranding: 1 },
        events: {
          onReady: (e) => { e.target.unMute(); e.target.playVideo(); },
          onStateChange: (e) => { if (e.data === YT.PlayerState.ENDED && SETTINGS.closePopupWhenVideoEnds) close(); }
        }
      });
    };
    if (window.YT && window.YT.Player) { start(); return; }
    const fallback = setTimeout(() => {
      if (player || !popup.classList.contains("is-open")) return;
      frame.innerHTML = `<iframe src="https://www.youtube.com/embed/${id}?autoplay=1&rel=0&playsinline=1" title="YouTube video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    }, 2500);
    loadYouTube().then(() => { clearTimeout(fallback); start(); });
  }

  function open(card) {
    if (openCard) openCard.classList.remove("is-active");
    openCard = card;
    card.classList.add("is-active");
    $("#popupTag").textContent = card.dataset.tag || "";
    $("#popupTitle").textContent = $(".card-title", card).textContent;
    $("#popupInfo").textContent = card.dataset.info || "";
    $("#popupClient").textContent = card.dataset.client || "";
    $("#popupYear").textContent = card.dataset.year || "";
    box.classList.remove("has-error", "is-vertical", "is-embed");

    const src = (card.dataset.src || "").trim();
    const tall = card.dataset.ratio === "9/16" || card.dataset.cat === "reels" || /\/shorts\//.test(src);
    box.classList.toggle("is-vertical", tall);

    popup.classList.add("is-open");
    popup.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
    if (smoothScroll) smoothScroll.stop();

    const yt = youTubeId(src), vm = vimeoId(src);
    if (!src) showError("Add this video's link in index.html (data-src on the card).");
    else if (yt) playYouTube(yt);
    else if (vm) {
      box.classList.add("is-embed");
      frame.innerHTML = `<iframe src="https://player.vimeo.com/video/${vm}?autoplay=1" title="Vimeo video" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
    } else {
      video.src = src;
      video.muted = false;
      const img = $(".card-thumb img", card);
      if (img) video.poster = img.src; else video.removeAttribute("poster");
      const p = video.play(); if (p) p.catch(() => {});
    }
    $("#popupClose").focus({ preventScroll: true });
  }

  function close() {
    if (openCard) { openCard.classList.remove("is-active"); openCard = null; }
    popup.classList.remove("is-open");
    popup.setAttribute("aria-hidden", "true");
    document.body.classList.remove("no-scroll");
    if (smoothScroll) smoothScroll.start();
    video.pause();
    if (player) { try { player.destroy(); } catch (e) {} player = null; }
    setTimeout(() => {
      if (popup.classList.contains("is-open")) return;
      frame.innerHTML = "";
      video.removeAttribute("src");
      video.load();
    }, 450);
  }

  video.addEventListener("loadedmetadata", () => box.classList.toggle("is-vertical", video.videoHeight > video.videoWidth));
  video.addEventListener("error", () => {
    if (popup.classList.contains("is-open") && video.getAttribute("src")) showError("Can't find this video. Check the data-src path on the card.");
  });
  video.addEventListener("ended", () => { if (SETTINGS.closePopupWhenVideoEnds) close(); });

  cards.forEach((c) => c.addEventListener("click", () => open(c)));
  $("#popupClose").addEventListener("click", close);
  popup.addEventListener("click", (e) => { if (e.target === popup || e.target.classList.contains("letterbox")) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && popup.classList.contains("is-open")) close(); });
}

/* ==============================================================
   9. ABOUT TEXT — lights up line by line as you scroll
   ============================================================== */
function setupAboutLines() {
  const paragraph = $("#aboutText");
  const text = paragraph.textContent.trim().replace(/\s+/g, " ");
  paragraph.setAttribute("aria-label", text);
  let lines = [], builtWidth = 0;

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
    states = lines.map(() => -1);
    measure();
  }
  // position measured once (and on resize), so scrolling never forces a re-measure
  let paraTop = 0, paraH = 0, states = [];
  function measure() { paraTop = absTop(paragraph); paraH = paragraph.offsetHeight; update(); }
  function update() {
    const top = paraTop - scrollY;
    const start = innerHeight * 0.85;
    const end = innerHeight * 0.58 - paraH / 2;
    const progress = Math.min(Math.max((start - top) / Math.max(start - end, 1), 0), 1);
    const lit = progress * lines.length;
    lines.forEach((line, i) => {
      const a = Math.round(Math.min(Math.max(lit - i, 0), 1) * 100) / 100;
      if (a === states[i]) return;              // nothing changed: don't touch the page
      states[i] = a;
      line.style.opacity = String(0.16 + 0.84 * a);
      line.style.transform = `translateY(${(1 - a) * 0.25}em)`;
      line.classList.toggle("is-front", a > 0 && a < 1);
    });
  }
  build();
  afterFonts(build);
  let t;
  window.addEventListener("resize", () => { clearTimeout(t); t = setTimeout(() => { if (paragraph.clientWidth !== builtWidth) build(); else measure(); }, 200); });
  onScrollFrame(update);
}

/* ==============================================================
   10. STICKERS — drag anywhere, click to peel, tilt on hover, REC timecode
   ============================================================== */
function setupStickers() {
  $$(".sticker").forEach((s) => {
    const body = $(".sticker-body", s);
    let drag = null;
    let dx = 0, dy = 0;

    s.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      drag = { x: e.clientX, y: e.clientY, sx: dx, sy: dy, moved: false, id: e.pointerId };
      s.setPointerCapture(e.pointerId);
    });
    s.addEventListener("pointermove", (e) => {
      if (drag && e.pointerId === drag.id) {
        const mx = e.clientX - drag.x, my = e.clientY - drag.y;
        if (!drag.moved && Math.hypot(mx, my) > 6) { drag.moved = true; s.classList.add("is-dragging"); }
        if (drag.moved) {
          dx = drag.sx + mx; dy = drag.sy + my;
          s.style.setProperty("--dx", `${dx}px`);
          s.style.setProperty("--dy", `${dy}px`);
        }
        return;
      }
      const r = s.getBoundingClientRect();
      body.style.setProperty("--ty", `${(((e.clientX - r.left) / r.width) - 0.5) * 22}deg`);
      body.style.setProperty("--tx", `${-(((e.clientY - r.top) / r.height) - 0.5) * 22}deg`);
    });
    const end = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (drag.moved) {
        s.classList.remove("is-dragging");
        s.classList.remove("slap"); void s.offsetWidth; s.classList.add("slap");
      } else {
        s.classList.remove("repeel"); void s.offsetWidth; s.classList.add("repeel");
      }
      drag = null;
    };
    s.addEventListener("pointerup", end);
    s.addEventListener("pointercancel", end);
    s.addEventListener("pointerleave", () => { body.style.setProperty("--ty", "0deg"); body.style.setProperty("--tx", "0deg"); });
    s.addEventListener("animationend", (e) => {
      if (e.animationName === "peelAgain") s.classList.remove("repeel");
      if (e.animationName === "slap") s.classList.remove("slap");
    });
  });

  const tc = $(".about [data-timecode]");
  if (tc) {
    const t0 = Date.now();
    const pad = (n) => (n < 10 ? "0" : "") + n;
    setInterval(() => {
      const s = Math.floor((Date.now() - t0) / 1000);
      tc.textContent = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
    }, 1000);
  }
}

/* ==============================================================
   11. TOOLS CAROUSEL — endless row, drag/swipe, Dock-style pop
   ============================================================== */
function setupToolsCarousel() {
  const stage = $(".tools-stage");
  const track = $("#toolsTrack");
  if (!stage || !track) return;
  const originals = $$(".tool", track);
  const count = originals.length;

  // sizes measured once (and on resize) — the frame loop only does maths, never measures
  let pitchV = 1, toolW = 1, stageW = 1, onScreen = false;
  const pitch = () => pitchV;
  function measure() {
    toolW = originals[0].offsetWidth;
    pitchV = toolW + (parseFloat(getComputedStyle(track).columnGap) || 0);
    stageW = stage.clientWidth;
  }
  measure();
  new IntersectionObserver((entries) => { onScreen = entries[0].isIntersecting; }).observe(stage);
  function fill() {
    const setsNeeded = Math.ceil(stage.clientWidth / (pitch() * count)) + 3;
    const setsNow = $$(".tool", track).length / count;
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
  window.addEventListener("resize", () => { measure(); fill(); });

  const tools = () => $$(".tool", track);
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  let pos = count, base = count, elapsed = 0, waitUntil = 0;
  let drag = null, snap = null, blockClick = false, last = performance.now();
  const pause = () => { waitUntil = performance.now() + SETTINGS.toolsResumeDelay; };
  const snapTo = (target) => { snap = { from: pos, to: target, start: performance.now(), time: 550 }; };
  function wrap() {
    let shift = 0;
    if (pos >= 2 * count) shift = -count;
    if (pos < count) shift = count;
    if (!shift) return;
    pos += shift; base += shift;
    if (drag) drag.startPos += shift;
    if (snap) { snap.from += shift; snap.to += shift; }
  }

  stage.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    drag = { startX: e.clientX, startPos: pos, lastX: e.clientX, lastTime: performance.now(), speed: 0, moved: false, id: e.pointerId };
    snap = null;
    pause();
  });
  window.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.startX;
    if (!drag.moved && Math.abs(dx) > 6) { drag.moved = true; stage.classList.add("is-dragging"); }
    if (!drag.moved) return;
    const now = performance.now();
    drag.speed = (e.clientX - drag.lastX) / Math.max(now - drag.lastTime, 1);
    drag.lastX = e.clientX; drag.lastTime = now;
    pos = drag.startPos - dx / pitch();
    pause();
  });
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.moved) {
      blockClick = true;
      setTimeout(() => { blockClick = false; }, 0);
      const fling = -drag.speed * 220 / pitch();
      snapTo(Math.round(pos + Math.max(-3, Math.min(3, fling))));
    }
    stage.classList.remove("is-dragging");
    drag = null;
    pause();
  };
  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);

  let wheelTimer;
  stage.addEventListener("wheel", (e) => {
    const side = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
    if (!side) return;
    e.preventDefault();
    snap = null;
    pos += side / pitch();
    pause();
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => snapTo(Math.round(pos)), 140);
  }, { passive: false });

  track.addEventListener("click", (e) => {
    if (blockClick) return;
    const tool = e.target.closest(".tool");
    if (!tool) return;
    tool.classList.remove("is-popping"); void tool.offsetWidth;
    tool.classList.add("is-popping", "is-glowing");
    clearTimeout(tool._glow);
    tool._glow = setTimeout(() => tool.classList.remove("is-glowing"), 1600);
    pause();
  });
  track.addEventListener("animationend", (e) => {
    if (e.animationName !== "dock-pop") return;
    const tool = e.target.closest(".tool");
    if (tool) tool.classList.remove("is-popping");
  });

  let lastSizes = [], lastCenter = null;
  function frame(now) {
    const dt = Math.min(now - last, 100);
    last = now;
    if (onScreen) {
      if (drag) {
        // follows the pointer
      } else if (snap) {
        const t = Math.min((now - snap.start) / snap.time, 1);
        pos = snap.from + (snap.to - snap.from) * easeOut(t);
        if (t >= 1) { pos = base = snap.to; snap = null; elapsed = 0; }
      } else if (now < waitUntil) {
        elapsed = 0;
      } else {
        const rest = SETTINGS.toolsPauseTime, move = SETTINGS.toolsMoveTime;
        elapsed += dt;
        if (elapsed >= rest + move) { elapsed -= rest + move; base++; }
        pos = base + (elapsed > rest ? easeInOut((elapsed - rest) / move) : 0);
      }
      wrap();
      track.style.transform = `translate3d(${(stageW / 2 - (pos * pitchV + toolW / 2)).toFixed(2)}px, 0, 0)`;

      // icons are evenly spaced, so the distance from the middle is just (i - pos) × pitch
      const reach = stageW * 0.2;
      const all = tools();
      all.forEach((tool, i) => {
        const s = (1 + 0.2 * Math.max(0, 1 - Math.abs(i - pos) * pitchV / reach)).toFixed(3);
        if (s !== lastSizes[i]) { lastSizes[i] = s; tool.style.setProperty("--s", s); }
      });
      const center = all[Math.round(pos)];
      if (center !== lastCenter) {
        if (lastCenter) lastCenter.classList.remove("is-center");
        if (center) center.classList.add("is-center");
        lastCenter = center;
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

/* ==============================================================
   12. CONTACT LINKS — magnetic pull
   ============================================================== */
function setupMagneticLinks() {
  const links = $$(".contact-link");
  links.forEach((l, i) => l.style.setProperty("--delay", `${i * 0.1}s`));
  if (!canHover) return;
  links.forEach((l) => {
    l.addEventListener("mousemove", (e) => {
      const b = l.getBoundingClientRect();
      l.style.setProperty("--pull-x", `${(e.clientX - (b.left + b.width / 2)) * SETTINGS.magneticPull}px`);
      l.style.setProperty("--pull-y", `${(e.clientY - (b.top + b.height / 2)) * SETTINGS.magneticPull}px`);
    });
    l.addEventListener("mouseleave", () => { l.style.setProperty("--pull-x", "0px"); l.style.setProperty("--pull-y", "0px"); });
  });
}

/* Builds each contact link from CONTACT (top of this file) */
function setupContactLinks() {
  const clean = (v) => String(v || "").trim().replace(/^@/, "");
  const urls = {
    email: (v) => `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(v)}`,
    instagram: (v) => (/^https?:/.test(v) ? v : `https://www.instagram.com/${encodeURIComponent(v)}/`),
    discord: (v) => (/^https?:/.test(v) ? v : `https://discord.com/users/${encodeURIComponent(v)}`),
    twitter: (v) => (/^https?:/.test(v) ? v : `https://x.com/${encodeURIComponent(v)}`)
  };
  $$("[data-contact]").forEach((link) => {
    const key = link.dataset.contact;
    const value = clean(CONTACT[key]);
    const soon = $("em", link);
    if (value) {
      link.href = urls[key](value);
      link.classList.remove("is-waiting");
      if (soon) soon.remove();
    } else {
      link.removeAttribute("href");
      link.classList.add("is-waiting");
    }
  });
}

/* ==============================================================
   13. SCROLL ANIMATIONS — replay every time you scroll back
   ============================================================== */
function setupReveal() {
  $$(".card").forEach((c, i) => c.style.setProperty("--delay", `${(i % 4) * SETTINGS.cardStagger}s`));
  $$(".service").forEach((s, i) => s.style.setProperty("--delay", `${0.15 + i * 0.15}s`));
  const items = [...$$("[data-reveal]"), ...$$(".card"), $(".services-list"), ...$$(".stickers"), $(".footer")].filter(Boolean);
  const watcher = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const el = entry.target;
      if (entry.isIntersecting) {
        el.classList.add("is-visible");
        if (el.classList.contains("footer")) startFooterSweep();
      } else {
        el.classList.remove("is-visible");
      }
    });
  }, { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });
  items.forEach((i) => watcher.observe(i));
}

/* ==============================================================
   14. FOOTER — fits the edges, letters climb in, coloured light
   ============================================================== */
const footerWrap = $(".footer-name-wrap");
const footerName = $("#footerName");
const FOOTER_LIGHTS = [
  { kind: "pink",   w: 1.6,  h: 0.9,  drift: [0.30, 0.9, 1, 0.16, 1.4, 2] },
  { kind: "orchid", w: 0.85, h: 1.5,  drift: [0.24, 1.2, 2, 0.24, 0.8, 1] },
  { kind: "gold",   w: 0.7,  h: 0.48, drift: [0.16, 1.7, 0, 0.10, 1.3, 0] }
];
let footerLights = [], footerLetters = [], footerNamePos = { x: 0, y: 0 }, lightSize = 0;

const lettersHTML = (text) => [...text]
  .map((c, i) => `<span class="footer-letter" style="--i:${i}"><span class="footer-glyph">${c}</span></span>`).join("");

function splitFooterName() {
  const text = footerName.textContent.trim();
  footerName.setAttribute("aria-label", text);
  footerName.classList.add("is-base");
  footerName.innerHTML = lettersHTML(text);
  footerLights = FOOTER_LIGHTS.map((cfg) => {
    const el = document.createElement("div");
    el.className = `footer-light footer-light--${cfg.kind}`;
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = `<span class="footer-name">${lettersHTML(text)}</span>`;
    footerWrap.appendChild(el);
    return { el, inner: el.firstElementChild, cfg };
  });
  // the gliding shine (its own layer, so the big silver letters never repaint)
  footerShine = document.createElement("div");
  footerShine.className = "footer-shine";
  footerShine.setAttribute("aria-hidden", "true");
  footerShine.innerHTML = `<span class="footer-name">${lettersHTML(text)}</span>`;
  footerWrap.appendChild(footerShine);
  const layers = [footerName, ...footerLights.map((l) => l.inner), footerShine.firstElementChild];
  footerLetters = [...text].map((_, i) => layers.map((layer) => $$(".footer-glyph", layer)[i]));
}
let footerShine = null;

function fitFooterName() {
  const style = getComputedStyle(footerName);
  const text = footerName.getAttribute("aria-label");
  footerWrap.style.fontSize = "100px";
  footerName.style.marginLeft = "0px";
  const width = footerName.getBoundingClientRect().width;
  const ctx = document.createElement("canvas").getContext("2d");
  ctx.font = `${style.fontWeight} 100px ${style.fontFamily}`;
  const first = ctx.measureText(text[0]);
  const lastM = ctx.measureText(text[text.length - 1]);
  const spaceLeft = -first.actualBoundingBoxLeft;
  const spaceRight = lastM.width - lastM.actualBoundingBoxRight;
  const ink = (width - spaceLeft - spaceRight) * 1.004;
  footerWrap.style.fontSize = `${(100 / ink) * 100}vw`;
  footerName.style.marginLeft = `${-spaceLeft / 100 + 0.002 * ink / 100}em`;
  measureFooter();
}

function measureFooter() {
  footerNamePos = { x: footerName.offsetLeft, y: footerName.offsetTop };
  lightSize = innerWidth * (innerWidth <= 700 ? 0.7 : 0.38) * SETTINGS.footerLightSize;
  footerLights.forEach(({ el, cfg }) => { el.style.width = `${lightSize * cfg.w}px`; el.style.height = `${lightSize * cfg.h}px`; });
  // silver: one gradient across the whole word, so each letter knows where it sits
  footerWrap.style.setProperty("--ww", `${footerWrap.clientWidth}px`);
  if (footerShine) {
    footerShine.style.setProperty("--bw", `${Math.round(footerWrap.clientWidth * 0.3)}px`);
    footerShine.style.setProperty("--nx", `${footerNamePos.x}px`);
    footerShine.style.setProperty("--ny", `${footerNamePos.y}px`);
  }
  $$(".footer-letter", footerName).forEach((letter) => {
    $(".footer-glyph", letter).style.setProperty("--gx", `${letter.offsetLeft}px`);
  });
}

const footerLight = { x: -9999, y: 0, targetX: -9999, targetY: 0 };
let footerFrame = null, footerRunUntil = 0, sweep = null;

function runFooterLight() {
  footerRunUntil = performance.now() + 1500;
  if (footerFrame) return;
  function step(now) {
    if (sweep) {
      const t = Math.min((now - sweep.start) / sweep.time, 1);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      footerLight.targetX = sweep.fromX + (sweep.toX - sweep.fromX) * eased;
      footerLight.targetY = sweep.y;
      if (t > 0.88 && !footerWrap.matches(":hover")) footerWrap.classList.remove("is-lit");
      if (t >= 1) sweep = null;
    }
    footerLight.x += (footerLight.targetX - footerLight.x) * 0.16;
    footerLight.y += (footerLight.targetY - footerLight.y) * 0.16;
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

function startFooterSweep() {
  if (footerWrap.matches(":hover")) return;
  setTimeout(() => {
    if (footerWrap.matches(":hover")) return;
    const h = footerWrap.offsetHeight;
    sweep = { start: performance.now(), time: 3200, fromX: -0.35 * innerWidth, toX: 1.35 * innerWidth, y: h * 0.5 };
    footerLight.x = footerLight.targetX = sweep.fromX;
    footerLight.y = footerLight.targetY = sweep.y;
    footerWrap.classList.add("is-lit");
    runFooterLight();
  }, 1600);
}

function setupFooterLight() {
  window.addEventListener("resize", measureFooter);
  if (!canHover) return;
  const toLocal = (e) => { const b = footerWrap.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  footerWrap.addEventListener("mouseenter", (e) => {
    sweep = null;
    const p = toLocal(e);
    footerLight.x = footerLight.targetX = p.x;
    footerLight.y = footerLight.targetY = p.y;
    footerWrap.classList.add("is-lit");
    runFooterLight();
  });
  footerWrap.addEventListener("mousemove", (e) => {
    const p = toLocal(e);
    footerLight.targetX = p.x;
    footerLight.targetY = p.y;
    const reach = innerWidth * 0.22;
    footerLetters.forEach((glyphs) => {
      const b = glyphs[0].getBoundingClientRect();
      const d = Math.abs(e.clientX - (b.left + b.width / 2));
      const lift = `${-Math.max(0, 1 - d / reach) * SETTINGS.footerLift}%`;
      glyphs.forEach((g) => g.style.setProperty("--lift", lift));
    });
  });
  footerWrap.addEventListener("mouseleave", () => {
    footerWrap.classList.remove("is-lit");
    footerLetters.forEach((glyphs) => glyphs.forEach((g) => g.style.setProperty("--lift", "0%")));
  });
}

function setupFooter() {
  $("#year").textContent = new Date().getFullYear();
  splitFooterName();
  fitFooterName();
  afterFonts(fitFooterName);
  window.addEventListener("resize", fitFooterName);
  setupFooterLight();
}

/* ==============================================================
   15. BACK TO TOP — rewinds the page with a timecode counting down
   ============================================================== */
function setupRewind() {
  const btn = $("#toTop");
  const time = $(".to-top-time", btn);
  const fx = $(".rewind-fx");
  const pad = (n, l = 2) => String(Math.floor(n)).padStart(l, "0");
  const timecode = (px) => {
    const frames = Math.round(px / 4);           // 4px of page = 1 frame at 24 fps
    const f = frames % 24, s = Math.floor(frames / 24);
    return `${pad(s / 3600)}:${pad((s / 60) % 60)}:${pad(s % 60)}:${pad(f)}`;
  };
  let running = false;
  btn.addEventListener("click", (e) => {
    e.preventDefault();
    if (running) return;
    running = true;
    btn.classList.add("is-rewinding");
    fx.classList.add("is-on");
    const startY = scrollY;
    const duration = Math.min(2.6, Math.max(1.2, startY / 2600));
    if (smoothScroll) {
      smoothScroll.scrollTo(0, { duration, easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    const started = performance.now();
    (function tick(now) {
      time.textContent = timecode(scrollY);
      if (scrollY > 2 && now - started < duration * 1000 + 1500) { requestAnimationFrame(tick); return; }
      time.textContent = timecode(0);
      setTimeout(() => { btn.classList.remove("is-rewinding"); fx.classList.remove("is-on"); running = false; }, 400);
    })(started);
  });
}

/* ==============================================================
   16. DEPTH PARALLAX (Z position)
   Each layer gets a depth. While it crosses the screen it drifts
   (deeper = more) and sinks back in Z away from the centre, coming
   forward as it reaches the middle.
   ============================================================== */
function setupDepth() {
  const set = (els, depth) => els.forEach((el, i) => { el.dataset.depth = typeof depth === "function" ? depth(i) : depth; });
  const stickerDepths = [1.4, 0.8, 1.2, 0.6, 1.5, 0.9, 1.3, 0.7, 1.1, 1.45];
  set($$(".about .sticker"), (i) => stickerDepths[i % stickerDepths.length]);
  set($$("[data-split]"), 0.35);
  set($$(".about-text"), 0.25);
  set($$(".tools-stage"), 0.45);
  set($$(".service"), (i) => 0.45 + i * 0.2);
  set($$(".contact-links"), 0.4);

  let items = [];
  const absTop = (el) => { let t = 0; while (el) { t += el.offsetTop; el = el.offsetParent; } return t; };
  function measure() {
    items = $$("[data-depth]")
      .filter((el) => el.offsetParent !== null)
      .map((el) => ({ el, depth: parseFloat(el.dataset.depth) || 0, mid: absTop(el) + el.offsetHeight / 2 }));
    update();
  }
  function update() {
    const view = scrollY + innerHeight / 2;
    items.forEach((it) => {
      const p = Math.max(-1.6, Math.min(1.6, (it.mid - view) / innerHeight));
      if (Math.abs(p) > 1.55) return; // far off screen: leave it
      const py = (p * it.depth * SETTINGS.depthShift).toFixed(1);
      const pz = (-Math.abs(p) * it.depth * SETTINGS.depthPush).toFixed(1);
      if (py === it.py && pz === it.pz) return; // unchanged: don't touch the page
      it.py = py; it.pz = pz;
      it.el.style.setProperty("--py", `${py}px`);
      it.el.style.setProperty("--pz", `${pz}px`);
    });
  }
  measure();
  afterFonts(measure);
  window.addEventListener("resize", measure);
  $$(".filter").forEach((b) => b.addEventListener("click", () => setTimeout(measure, 450)));
  onScrollFrame(update);
}

/* ==============================================================
   17. PAUSE WHAT YOU CAN'T SEE
   Sections that are off screen pause their looping animations
   (gradients, stickers, footer shine), so scrolling stays smooth.
   ============================================================== */
function setupOffscreenPause() {
  const defs = $(".svg-defs");
  const stickerSvgs = $$(".about svg");
  const visible = new Set();
  const sections = [$(".hero"), $(".work"), $(".about"), $(".tools"), $(".services"), $(".contact"), $(".footer")].filter(Boolean);
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      e.target.classList.toggle("is-off", !e.isIntersecting);
      if (e.isIntersecting) visible.add(e.target); else visible.delete(e.target);
    });
    const aboutOn = visible.has($(".about"));
    const svgOn = aboutOn || visible.has($(".contact"));
    if (defs && defs.pauseAnimations) svgOn ? defs.unpauseAnimations() : defs.pauseAnimations();
    stickerSvgs.forEach((s) => { if (s.pauseAnimations) aboutOn ? s.unpauseAnimations() : s.pauseAnimations(); });
  }, { rootMargin: "200px 0px" });
  sections.forEach((s) => io.observe(s));
}

/* ==============================================================
   ALWAYS START AT THE TOP
   Opening or reloading the site shows the banner, not the place
   the last visit stopped (browsers and app web views like to restore it).
   ============================================================== */
function startAtTop() {
  const toTop = () => {
    if (location.hash && location.hash !== "#top") {
      try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    }
    if (smoothScroll) smoothScroll.scrollTo(0, { immediate: true, force: true });
    window.scrollTo(0, 0);
  };
  toTop();
  requestAnimationFrame(toTop);
  window.addEventListener("load", () => { toTop(); setTimeout(toTop, 60); });
  window.addEventListener("pageshow", (e) => { if (e.persisted) toTop(); });
}

/* ==============================================================
   START
   ============================================================== */
setupThemeSwitch();
setupSmoothScroll();
startAtTop();
setupBanner();
setupLogo();
splitWords();
setupNavbar();
setupFilters();
setupCardTilt();
setupPopup();
setupAboutLines();
setupStickers();
setupToolsCarousel();
setupContactLinks();
setupMagneticLinks();
setupFooter();
setupReveal();
setupRewind();
setupDepth();
setupOffscreenPause();
