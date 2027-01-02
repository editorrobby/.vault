/* ==============================================================
   SHRUTI · PORTFOLIO · EXTRAS
   Load this AFTER script.js:
     <script src="script.js"></script>
     <script src="extras.js"></script>
   --------------------------------------------------------------
     1. Clips on loop (6 horizontal 16:9 clips, endless row, in & out)
     2. Resume button (leans toward the mouse)
     3. Animated favicon (gradient "S", or your own video)
   ============================================================== */
(function () {
  "use strict";

  /* ---------- SETTINGS ---------- */
  const EXTRAS = {
    clipSpeed: 55,          // px per second the clips row drifts
    clipHoverSpeed: 12,     // px per second while the mouse is over a clip
    clipScrollBoost: 0.5,   // how much scrolling speeds the row up (0 = off)
    clipTilt: 22,           // degrees the row leans back while entering/leaving the screen

    animatedFavicon: true,  // false = keep the plain favicon files
    faviconVideo: "",       // e.g. "assets/favicon/favicon.mp4" to play a video as the favicon
    faviconFps: 12          // frames per second for the animated favicon
  };

  const q = (s, p = document) => p.querySelector(s);
  const qa = (s, p = document) => [...p.querySelectorAll(s)];
  const pageTop = (el) => { let t = 0; while (el) { t += el.offsetTop; el = el.offsetParent; } return t; };

  /* ==============================================================
     1. CLIPS ON LOOP
     ============================================================== */
  function setupClips() {
    const section = q(".clips");
    if (!section) return;
    const stage = q(".clips-stage", section);
    const tilt = q(".clips-3d", section);
    const track = q(".clips-track", section);
    const originals = qa(".clip", track);
    if (!originals.length) return;

    // each clip shows its video once the file loads; a missing file keeps the placeholder
    originals.forEach((clip, i) => {
      clip.style.setProperty("--k", i);
      const v = q("video", clip);
      if (!v) return;
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      v.addEventListener("loadeddata", () => clip.classList.add("has-video"));
    });

    // copy the six clips until the row is long enough to loop without a gap
    let setW = 1, stageW = 1, clipW = 1, gap = 0;
    function measure() {
      clipW = originals[0].offsetWidth;
      gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      setW = originals.length * (clipW + gap);
      stageW = stage.clientWidth;
      const setsNeeded = Math.ceil(stageW / setW) + 1;
      const setsNow = qa(".clip", track).length / originals.length;
      for (let s = setsNow; s < setsNeeded; s++) {
        originals.forEach((clip, i) => {
          const copy = clip.cloneNode(true);
          copy.setAttribute("aria-hidden", "true");
          copy.style.setProperty("--k", i);
          const v = q("video", copy);
          if (v) {
            v.muted = true;
            const ready = () => copy.classList.add("has-video");
            v.addEventListener("loadeddata", ready);
            v.addEventListener("playing", ready);
            if (v.readyState >= 2) ready();
          }
          track.appendChild(copy);
        });
      }
      secTop = pageTop(section);
      secH = section.offsetHeight;
    }
    let secTop = 0, secH = 1;
    measure();
    window.addEventListener("resize", measure);
    if (document.fonts) document.fonts.ready.then(measure);
    window.addEventListener("load", measure);

    // in & out: rise in when the section arrives, drop away when it leaves
    let near = false;
    new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          section.classList.remove("is-past");
          section.classList.add("is-in");
        } else {
          section.classList.remove("is-in");
          section.classList.toggle("is-past", e.boundingClientRect.top < 0);
        }
      });
    }, { threshold: 0.18 }).observe(section);
    new IntersectionObserver((entries) => {
      near = entries[0].isIntersecting;
      section.classList.toggle("is-off", !near);   // pauses its looping animations off screen
      if (!near) qa("video", track).forEach((v) => v.pause());
    }, { rootMargin: "300px 0px" }).observe(section);

    // hover slows the row down
    let hover = false;
    track.addEventListener("mouseover", (e) => { if (e.target.closest(".clip")) hover = true; });
    track.addEventListener("mouseleave", () => { hover = false; });

    let x = 0, speed = EXTRAS.clipSpeed, lastY = scrollY, last = performance.now(), playCheck = 0;
    let lastCx = "", lastCs = "";

    function frame(now) {
      const dt = Math.min(now - last, 64) / 1000;
      last = now;
      if (near) {
        // speed: eases toward its target; scrolling gives it a push (and reverses it when scrolling up)
        const dy = scrollY - lastY;
        const target = (hover ? EXTRAS.clipHoverSpeed : EXTRAS.clipSpeed) + Math.abs(dy) * EXTRAS.clipScrollBoost * 60;
        speed += (target - speed) * Math.min(1, dt * 4);
        const dir = dy < -0.5 ? -1 : 1;
        x -= speed * dt * dir;
        if (-x >= setW) x += setW;
        if (x > 0) x -= setW;
        track.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;

        // scroll-linked lean: flat in the middle of the screen, tilted back at the edges
        const mid = secTop + secH / 2 - scrollY;
        const p = Math.max(-1, Math.min(1, (mid - innerHeight / 2) / (innerHeight * 0.75)));
        const cx = (p * EXTRAS.clipTilt).toFixed(2);
        const cs = (1 - Math.abs(p) * 0.08).toFixed(3);
        if (cx !== lastCx) { tilt.style.setProperty("--cx", `${cx}deg`); lastCx = cx; }
        if (cs !== lastCs) { tilt.style.setProperty("--cs", cs); lastCs = cs; }

        // only the clips actually on screen play (saves a lot of battery)
        if (now - playCheck > 250) {
          playCheck = now;
          qa(".clip", track).forEach((clip, i) => {
            const v = q("video", clip);
            if (!v) return;
            const left = x + i * (clipW + gap);
            const visible = left + clipW > -40 && left < stageW + 40;
            if (v.readyState >= 2 && !clip.classList.contains("has-video")) clip.classList.add("has-video");
            if (visible && v.paused && v.readyState >= 2) { const pr = v.play(); if (pr) pr.catch(() => {}); }
            else if (!visible && !v.paused) v.pause();
            if (visible && v.readyState === 0 && v.preload === "none") { v.preload = "auto"; v.load(); }
          });
        }
      }
      lastY = scrollY;
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ==============================================================
     2. RESUME BUTTON — leans toward the mouse
     ============================================================== */
  function setupResume() {
    const btn = q(".resume-btn");
    if (!btn || !matchMedia("(hover: hover)").matches) return;
    btn.addEventListener("mousemove", (e) => {
      const b = btn.getBoundingClientRect();
      btn.style.setProperty("--pull-x", `${(e.clientX - (b.left + b.width / 2)) * 0.25}px`);
      btn.style.setProperty("--pull-y", `${(e.clientY - (b.top + b.height / 2)) * 0.35}px`);
    });
    btn.addEventListener("mouseleave", () => {
      btn.style.setProperty("--pull-x", "0px");
      btn.style.setProperty("--pull-y", "0px");
    });
  }

  /* ==============================================================
     3. ANIMATED FAVICON
     A moving gradient tile with the white "S" (same shape as
     assets/favicon/favicon.svg), or your own video if faviconVideo
     is set. Browsers that don't animate favicons keep the static files.
     ============================================================== */
  const S_PATH = "M691 -20C1060 -20 1280 149 1280 432C1280 670 1113 814 825 877L696 907C563 937 476 981 476 1073C476 1156 549 1217 690 1217C832 1217 911 1154 921 1046H1260C1256 1322 1036 1510 691 1510C353 1510 111 1325 111 1049C111 825 267 696 524 637L682 600C845 563 923 518 923 433C923 338 833 273 687 273C526 273 419 347 411 492H72C78 148 318 -20 691 -20Z";

  function setupFavicon() {
    if (!EXTRAS.animatedFavicon) return;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext("2d");
    if (!ctx || !window.Path2D) return;
    const letter = new Path2D(S_PATH);

    // one icon link the script owns, placed last so browsers use it
    qa('link[rel~="icon"]').forEach((l) => { if (!l.sizes || !l.sizes.length || l.type === "image/svg+xml") l.dataset.static = "1"; });
    const live = document.createElement("link");
    live.rel = "icon";
    live.type = "image/png";
    document.head.appendChild(live);

    let video = null;
    if (EXTRAS.faviconVideo) {
      video = document.createElement("video");
      video.src = EXTRAS.faviconVideo;
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.addEventListener("error", () => { video = null; });
      const pr = video.play(); if (pr) pr.catch(() => {});
    }

    const rounded = () => {
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(0, 0, 64, 64, 16); else ctx.rect(0, 0, 64, 64);
    };

    function draw(t) {
      ctx.clearRect(0, 0, 64, 64);
      ctx.save();
      rounded();
      ctx.clip();
      if (video && video.readyState >= 2) {
        // your video, cropped to a square
        const vw = video.videoWidth, vh = video.videoHeight, side = Math.min(vw, vh);
        ctx.drawImage(video, (vw - side) / 2, (vh - side) / 2, side, side, 0, 0, 64, 64);
      } else {
        // gradient that slowly turns: orchid → pink → gold
        const a = t / 2600;
        const cx = 32 + Math.cos(a) * 46, cy = 32 + Math.sin(a) * 46;
        const g = ctx.createLinearGradient(cx, cy, 64 - cx, 64 - cy);
        g.addColorStop(0, "#E78AFF");
        g.addColorStop(0.55, "#FF0061");
        g.addColorStop(1, "#FFD070");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 64, 64);
        // a light band sweeps across every few seconds
        const sweep = ((t / 3200) % 1.6) - 0.3;
        const sx = sweep * 90 - 13;
        const sh = ctx.createLinearGradient(sx, 0, sx + 26, 64);
        sh.addColorStop(0, "rgba(255,255,255,0)");
        sh.addColorStop(0.5, "rgba(255,255,255,0.45)");
        sh.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = sh;
        ctx.fillRect(0, 0, 64, 64);
        // the white S, breathing a little
        const s = 0.02222 * (1 + Math.sin(t / 700) * 0.035);
        ctx.setTransform(s, 0, 0, -s, 32 - 676 * s, 32 + 745 * s);
        ctx.fillStyle = "#fff";
        ctx.fill(letter);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
      }
      ctx.restore();
      live.href = canvas.toDataURL("image/png");
    }

    let lastDraw = 0;
    function tick(now) {
      if (now - lastDraw >= 1000 / EXTRAS.faviconFps) { lastDraw = now; draw(now); }
      requestAnimationFrame(tick);
    }
    draw(0);
    requestAnimationFrame(tick);
    // background tabs pause requestAnimationFrame; keep a slow update going there
    setInterval(() => { if (document.hidden) draw(performance.now()); }, 1000);
  }

  setupClips();
  setupResume();
  setupFavicon();
})();
