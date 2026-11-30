/* Shruti — Portfolio interactions */
(function () {
  'use strict';

  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Theme toggle ---------- */
  var root = document.documentElement;
  $('.theme-toggle').addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('shruti-theme', next); } catch (e) {}
  });

  /* ---------- Year ---------- */
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Banner showreel (falls back to the image if the file is missing) ---------- */
  var banner = $('.banner');
  var reel = $('.banner-video');
  if (reel) {
    var noReel = function () { banner.classList.add('no-video'); };
    var src = $('source', reel);
    if (src) src.addEventListener('error', noReel);
    reel.addEventListener('error', noReel);
    reel.addEventListener('loadeddata', function () {
      banner.classList.add('has-video');
      var p = reel.play(); if (p && p.catch) p.catch(function () {});
    });
  }

  /* ---------- Reveal on scroll ---------- */
  var revealIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('in'); revealIO.unobserve(e.target); }
    });
  }, { threshold: 0.15 });
  $$('.reveal, .stickers').forEach(function (el) { revealIO.observe(el); });

  /* ---------- Active nav link ---------- */
  var navLinks = $$('[data-nav]');
  function atBottom() { return window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4; }
  var navIO = new IntersectionObserver(function (entries) {
    if (atBottom()) return;
    entries.forEach(function (e) {
      if (e.isIntersecting) {
        navLinks.forEach(function (a) { a.classList.toggle('is-active', a.dataset.nav === e.target.id); });
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  ['work', 'about', 'services', 'contact'].forEach(function (id) {
    var s = document.getElementById(id); if (s) navIO.observe(s);
  });

  /* ---------- Work filters ---------- */
  var cards = $$('.work-card');
  $$('.filter').forEach(function (btn) {
    btn.addEventListener('click', function () {
      $$('.filter').forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      var f = btn.dataset.filter;
      cards.forEach(function (c) {
        var show = f === 'all' || c.dataset.cat === f;
        c.classList.toggle('is-hidden', !show);
        if (show) { c.style.animation = 'none'; void c.offsetWidth; c.style.animation = ''; }
      });
    });
  });

  /* ---------- Video pop-up ---------- */
  var modal = $('.modal');
  var media = $('.modal-media', modal);
  var dialog = $('.modal-dialog', modal);
  var titleEl = $('.modal-title', modal);
  var current = -1;
  var lastFocus = null;

  function visibleCards() { return cards.filter(function (c) { return !c.classList.contains('is-hidden'); }); }

  function ratioNum(r) {
    var p = String(r || '16/9').split('/');
    return (parseFloat(p[0]) || 16) / (parseFloat(p[1]) || 9);
  }

  function youTubeId(src) {
    if (/^[\w-]{11}$/.test(src)) return src;
    var m = src.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/);
    return m ? m[1] : null;
  }
  function vimeoId(src) {
    var m = src.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    return m ? m[1] : null;
  }

  function renderMedia(card) {
    var src = (card.dataset.src || '').trim();
    var ratio = card.dataset.ratio || '16/9';
    dialog.style.setProperty('--r', ratioNum(ratio));
    media.style.setProperty('--ratio', ratio);
    titleEl.textContent = $('.card-title', card).textContent;
    media.innerHTML = '';

    if (!src) {
      media.innerHTML = '<div class="modal-empty">Add a video link to this card (data-src) to play it here.</div>';
      return;
    }
    var yt = youTubeId(src), vm = vimeoId(src), el;
    if (yt) {
      el = document.createElement('iframe');
      el.src = 'https://www.youtube.com/embed/' + yt + '?autoplay=1&rel=0&modestbranding=1&playsinline=1';
      el.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      el.allowFullscreen = true;
    } else if (vm) {
      el = document.createElement('iframe');
      el.src = 'https://player.vimeo.com/video/' + vm + '?autoplay=1';
      el.allow = 'autoplay; fullscreen; picture-in-picture';
      el.allowFullscreen = true;
    } else {
      el = document.createElement('video');
      el.src = src;
      el.controls = true;
      el.autoplay = true;
      el.playsInline = true;
      var img = $('.thumb img', card);
      if (img) el.poster = img.src;
    }
    el.title = titleEl.textContent;
    media.appendChild(el);
  }

  function openModal(card) {
    lastFocus = document.activeElement;
    current = visibleCards().indexOf(card);
    renderMedia(card);
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(function () { requestAnimationFrame(function () { modal.classList.add('open'); }); });
    $('.modal-close', modal).focus({ preventScroll: true });
  }

  function closeModal() {
    modal.classList.remove('open');
    document.body.style.overflow = '';
    setTimeout(function () {
      modal.hidden = true;
      media.innerHTML = '';
      if (lastFocus) lastFocus.focus({ preventScroll: true });
    }, 350);
  }

  function step(dir) {
    var list = visibleCards();
    if (!list.length) return;
    current = (current + dir + list.length) % list.length;
    renderMedia(list[current]);
  }

  cards.forEach(function (c) { c.addEventListener('click', function () { openModal(c); }); });
  $$('[data-close]', modal).forEach(function (el) { el.addEventListener('click', closeModal); });
  $('[data-prev]', modal).addEventListener('click', function () { step(-1); });
  $('[data-next]', modal).addEventListener('click', function () { step(1); });
  document.addEventListener('keydown', function (e) {
    if (modal.hidden) return;
    if (e.key === 'Escape') closeModal();
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });

  /* ---------- Tools carousel ---------- */
  var tools = $$('.tool');
  var toolName = $('.tool-name');
  var active = tools.findIndex(function (t) { return t.dataset.name === 'Premiere Pro'; });
  if (active < 0) active = 0;
  var spacing = function () { return window.innerWidth < 520 ? 86 : 108; };

  function layoutTools() {
    var n = tools.length, gap = spacing();
    tools.forEach(function (t, i) {
      var off = ((i - active) % n + n) % n;
      if (off > n / 2) off -= n;
      var a = Math.abs(off);
      t.style.transform = 'translateX(' + off * gap + 'px) scale(' + (a === 0 ? 1.08 : 1 - a * 0.1) + ')';
      t.style.opacity = a > 2.6 ? 0 : (1 - a * 0.28);
      t.style.zIndex = 10 - a;
      t.classList.toggle('is-active', a === 0);
      t.setAttribute('aria-pressed', a === 0 ? 'true' : 'false');
    });
    toolName.textContent = tools[active].dataset.name;
  }
  tools.forEach(function (t, i) { t.addEventListener('click', function () { active = i; layoutTools(); restartAuto(); }); });
  var autoTimer = null;
  function restartAuto() {
    clearInterval(autoTimer);
    if (!reduceMotion) autoTimer = setInterval(function () { active = (active + 1) % tools.length; layoutTools(); }, 2400);
  }
  var carousel = $('.tools-carousel');
  carousel.addEventListener('mouseenter', function () { clearInterval(autoTimer); });
  carousel.addEventListener('mouseleave', restartAuto);
  window.addEventListener('resize', layoutTools);
  layoutTools();
  restartAuto();

  /* ---------- Stickers: tilt on hover, click to peel & re-stick ---------- */
  $$('.sticker').forEach(function (s) {
    var body = $('.sticker-body', s);
    s.addEventListener('pointermove', function (e) {
      var r = s.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      body.style.setProperty('--ty', (x * 22).toFixed(1) + 'deg');
      body.style.setProperty('--tx', (-y * 22).toFixed(1) + 'deg');
    });
    s.addEventListener('pointerleave', function () {
      body.style.setProperty('--ty', '0deg');
      body.style.setProperty('--tx', '0deg');
    });
    s.addEventListener('click', function () {
      s.classList.remove('repeel'); void s.offsetWidth; s.classList.add('repeel');
    });
    s.addEventListener('animationend', function (e) {
      if (e.animationName === 'peelAgain') s.classList.remove('repeel');
    });
  });

  /* REC sticker timecode */
  var tc = $('[data-timecode]');
  if (tc) {
    var t0 = Date.now();
    var pad = function (n) { return n < 10 ? '0' + n : '' + n; };
    setInterval(function () {
      var s = Math.floor((Date.now() - t0) / 1000);
      tc.textContent = pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60);
    }, 1000);
  }

  /* ---------- Footer: golden name fitted edge-to-edge, rises with scroll ---------- */
  var footerName = $('.footer-name');
  var footerWrap = $('.footer-name-wrap');
  var ticking = false;

  function fitFooter() {
    footerWrap.style.setProperty('--fs', '100px');
    var w = footerName.getBoundingClientRect().width;
    if (!w) return;
    var fs = 100 * footerWrap.clientWidth / w;
    footerWrap.style.setProperty('--fs', fs.toFixed(2) + 'px');
    updateFooter();
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitFooter);
  window.addEventListener('resize', fitFooter);
  window.addEventListener('load', fitFooter);
  fitFooter();

  function updateFooter() {
    ticking = false;
    var r = footerWrap.getBoundingClientRect();
    var vh = window.innerHeight;
    // 0 when the wrap's top touches the bottom of the screen, 1 when its bottom does
    var p = (vh - r.top) / r.height;
    p = Math.max(0, Math.min(1, p));
    footerName.style.setProperty('--p', reduceMotion ? 1 : p.toFixed(3));
    // at the very bottom, Contact is the active section
    if (atBottom()) {
      navLinks.forEach(function (a) { a.classList.toggle('is-active', a.dataset.nav === 'contact'); });
    }
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(updateFooter); }
  }, { passive: true });
  window.addEventListener('resize', updateFooter);
  updateFooter();
})();
