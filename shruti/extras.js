/* ==============================================================
   SHRUTI · PORTFOLIO · EXTRAS
   Load this AFTER script.js:
     <script src="script.js"></script>
     <script src="extras.js"></script>
   --------------------------------------------------------------
     1. Clips on loop (6 horizontal 16:9 clips in a grid, in & out)
     2. Resume button (leans toward the mouse)
     3. Animated favicon (gradient "S", or your own video)
   ============================================================== */
(function () {
  "use strict";

  /* ---------- SETTINGS ---------- */
  const EXTRAS = {
    clipTilt: 14,           // degrees the clips grid leans back near the top/bottom of the screen (0 = off)
    clipStagger: 90,        // ms between tiles when they rise in / drop out

    animatedFavicon: true,  // false = keep the plain favicon files
    faviconVideo: "",       // e.g. "assets/favicon/favicon.mp4" to play a video as the favicon
    faviconFps: 12          // frames per second for the animated favicon
  };

  const q = (s, p = document) => p.querySelector(s);
  const qa = (s, p = document) => [...p.querySelectorAll(s)];
  const pageTop = (el) => { let t = 0; while (el) { t += el.offsetTop; el = el.offsetParent; } return t; };

  /* ==============================================================
     1. CLIPS ON LOOP — grid of 6 looping clips
     ============================================================== */
  function setupClips() {
    const section = q(".clips");
    if (!section) return;
    const tilt = q(".clips-3d", section);
    const clips = qa(".clip", section);
    if (!clips.length) return;

    // each tile shows its video once the file loads; a missing file keeps the placeholder
    clips.forEach((clip, i) => {
      clip.style.setProperty("--k", i);
      clip.style.setProperty("--stagger", `${EXTRAS.clipStagger}ms`);
      const v = q("video", clip);
      if (!v) return;
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      const ready = () => clip.classList.add("has-video");
      v.addEventListener("loadeddata", ready);
      v.addEventListener("playing", ready);
      if (v.readyState >= 2) ready();
    });
    const videos = clips.map((c) => q("video", c)).filter(Boolean);
    const playAll = () => videos.forEach((v) => { if (v.paused) { const p = v.play(); if (p) p.catch(() => {}); } });
    const pauseAll = () => videos.forEach((v) => { if (!v.paused) v.pause(); });

    // in & out: rise in when the section arrives, drop away when it leaves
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
    }, { threshold: 0.15 }).observe(section);

    // videos play only while the section is on (or near) the screen
    let near = false;
    new IntersectionObserver((entries) => {
      near = entries[0].isIntersecting;
      section.classList.toggle("is-off", !near);   // pauses its looping animations off screen
      if (near) playAll(); else pauseAll();
    }, { rootMargin: "200px 0px" }).observe(section);
    document.addEventListener("visibilitychange", () => { if (document.hidden) pauseAll(); else if (near) playAll(); });

    // scroll-linked lean: flat in the middle of the screen, tilted back near the edges
    let secTop = 0, secH = 1, lastCx = "", lastCs = "";
    const measure = () => { secTop = pageTop(section); secH = section.offsetHeight; };
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("load", measure);
    if (document.fonts) document.fonts.ready.then(measure);

    function frame() {
      if (near && EXTRAS.clipTilt) {
        const mid = secTop + secH / 2 - scrollY;
        const p = Math.max(-1, Math.min(1, (mid - innerHeight / 2) / (innerHeight * 0.8)));
        const cx = (p * EXTRAS.clipTilt).toFixed(2);
        const cs = (1 - Math.abs(p) * 0.06).toFixed(3);
        if (cx !== lastCx) { tilt.style.setProperty("--cx", `${cx}deg`); lastCx = cx; }
        if (cs !== lastCs) { tilt.style.setProperty("--cs", cs); lastCs = cs; }
      }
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
