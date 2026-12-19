(function () {
  'use strict';

  // Wedding date: Thursday, 8 April 2027 (start of day, IST)
  var WEDDING = new Date('2027-04-08T00:00:00+05:30').getTime();

  var $ = function (id) { return document.getElementById(id); };
  var body = document.body;
  var intro = $('intro');
  var audio = $('bgm');
  var musicBtn = $('musicBtn');
  var header = $('header');

  /* ---------- Music ---------- */
  function setPlaying(on) {
    musicBtn.classList.toggle('playing', on);
    musicBtn.title = on ? 'Pause Song' : 'Play Song';
  }
  function playMusic() {
    audio.volume = 0.7;
    var p = audio.play();
    if (p && p.then) {
      p.then(function () { setPlaying(true); }).catch(function () { setPlaying(false); });
    } else { setPlaying(true); }
  }
  musicBtn.addEventListener('click', function () {
    if (audio.paused) { playMusic(); } else { audio.pause(); setPlaying(false); }
  });
  var wasPlaying = false;
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { wasPlaying = !audio.paused; audio.pause(); stopAuto(); }
    else if (wasPlaying) { audio.play().catch(function () {}); }
  });

  /* ---------- Auto scroll ---------- */
  var scrollBtn = $('scrollBtn');
  var SPEED = 52;                 // pixels per second
  var autoOn = false, rafId = null, lastT = 0, target = 0, startTimer = null;
  var root = document.documentElement;

  function maxScroll() {
    return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  }
  function step(t) {
    if (!autoOn) return;
    if (!lastT) lastT = t;
    var dt = Math.min(t - lastT, 100) / 1000;
    lastT = t;
    var limit = maxScroll();
    target = Math.min(target + SPEED * dt, limit);
    window.scrollTo(0, Math.round(target));
    if (target >= limit - 0.5) { stopAuto(); return; }
    rafId = requestAnimationFrame(step);
  }
  function startAuto() {
    if (autoOn || body.classList.contains('locked')) return;
    if (window.scrollY >= maxScroll() - 1) window.scrollTo(0, 0);
    autoOn = true; lastT = 0; target = window.scrollY;
    root.style.scrollBehavior = 'auto';   // our per-frame scrolling must not animate
    scrollBtn.classList.add('scrolling');
    scrollBtn.setAttribute('aria-pressed', 'true');
    scrollBtn.title = 'Stop Auto Scroll';
    rafId = requestAnimationFrame(step);
  }
  function stopAuto() {
    clearTimeout(startTimer);
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    autoOn = false;
    root.style.scrollBehavior = '';
    scrollBtn.classList.remove('scrolling');
    scrollBtn.setAttribute('aria-pressed', 'false');
    scrollBtn.title = 'Auto Scroll';
  }
  scrollBtn.addEventListener('click', function () {
    if (autoOn) stopAuto(); else startAuto();
  });

  // Any manual navigation stops it (clicks on the button itself are handled above)
  ['wheel', 'touchstart', 'mousedown'].forEach(function (ev) {
    window.addEventListener(ev, function (e) {
      if (autoOn && !(e.target && e.target.closest && e.target.closest('#scrollBtn'))) stopAuto();
    }, { passive: true });
  });
  window.addEventListener('keydown', function (e) {
    if (!autoOn) return;
    if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' ', 'Escape'].indexOf(e.key) > -1) stopAuto();
  });
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function () { if (autoOn) stopAuto(); });
  });

  /* ---------- Intro / replay ---------- */
  function heroIn() {
    document.querySelectorAll('.hero .rv').forEach(function (el, i) {
      el.classList.remove('in');
      setTimeout(function () { el.classList.add('in'); }, 300 + i * 180);
    });
  }
  function openInvitation() {
    intro.classList.add('hide');
    body.classList.remove('locked');
    window.scrollTo(0, 0);
    playMusic();
    heroIn();
    clearTimeout(startTimer);
    if (!window.matchMedia || !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      startTimer = setTimeout(startAuto, 4000);
    }
  }
  function replay(e) {
    if (e) e.preventDefault();
    stopAuto();
    closeMobile();
    window.scrollTo(0, 0);
    body.classList.add('locked');
    intro.classList.remove('hide');
  }
  $('openBtn').addEventListener('click', openInvitation);
  $('replayBtn').addEventListener('click', replay);
  $('replayM').addEventListener('click', replay);

  /* ---------- Mobile menu ---------- */
  var mobileNav = $('mobileNav');
  function closeMobile() { mobileNav.classList.remove('open'); header.classList.remove('open'); }
  $('burger').addEventListener('click', function () {
    var open = mobileNav.classList.toggle('open');
    header.classList.toggle('open', open);
  });
  mobileNav.querySelectorAll('a').forEach(function (a) {
    if (a.id !== 'replayM') a.addEventListener('click', closeMobile);
  });

  /* ---------- Header style + active link ---------- */
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav a'));
  var spy = links.map(function (a) { return { a: a, el: document.getElementById(a.getAttribute('data-s')) }; });
  function onScroll() {
    header.classList.toggle('solid', window.scrollY > 60);
    var y = window.scrollY + window.innerHeight * 0.35, cur = null;
    spy.forEach(function (s) { if (s.el && s.el.offsetTop <= y) cur = s.a; });
    links.forEach(function (a) { a.classList.toggle('active', a === cur); });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Scroll reveal ---------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('.rv')).filter(function (el) { return !el.closest('.hero'); });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- Countdown ---------- */
  var cd = { d: $('cd-d'), h: $('cd-h'), m: $('cd-m'), s: $('cd-s') };
  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function tick() {
    var diff = WEDDING - Date.now();
    if (diff < 0) diff = 0;
    var s = Math.floor(diff / 1000);
    cd.d.textContent = pad(Math.floor(s / 86400));
    cd.h.textContent = pad(Math.floor(s % 86400 / 3600));
    cd.m.textContent = pad(Math.floor(s % 3600 / 60));
    cd.s.textContent = pad(s % 60);
  }
  tick();
  setInterval(tick, 1000);

  /* ---------- Lightbox ---------- */
  var lb = $('lightbox'), lbImg = $('lbImg'), lbCount = $('lbCount');
  var tiles = Array.prototype.slice.call(document.querySelectorAll('#grid .gi'));
  var sources = tiles.map(function (t) { return t.getAttribute('data-src'); });
  var idx = 0, single = false;

  function show(i) {
    idx = (i + sources.length) % sources.length;
    lbImg.src = sources[idx];
    lbCount.textContent = pad(idx + 1) + ' / ' + pad(sources.length);
  }
  function openLb(i) {
    stopAuto();
    single = false;
    $('lbPrev').style.display = $('lbNext').style.display = '';
    lbCount.style.display = '';
    show(i);
    lb.classList.add('show'); lb.setAttribute('aria-hidden', 'false');
    body.style.overflow = 'hidden';
  }
  function openSingle(src) {
    stopAuto();
    single = true;
    lbImg.src = src;
    $('lbPrev').style.display = $('lbNext').style.display = 'none';
    lbCount.style.display = 'none';
    lb.classList.add('show'); lb.setAttribute('aria-hidden', 'false');
    body.style.overflow = 'hidden';
  }
  function closeLb() {
    lb.classList.remove('show'); lb.setAttribute('aria-hidden', 'true');
    body.style.overflow = '';
  }
  tiles.forEach(function (t, i) { t.addEventListener('click', function () { openLb(i); }); });
  var invImg = document.querySelector('.inv-img');
  if (invImg) {
    invImg.addEventListener('click', function () {
      openSingle(this.getAttribute('data-src'));
    });
  }
  $('lbClose').addEventListener('click', closeLb);
  $('lbPrev').addEventListener('click', function () { show(idx - 1); });
  $('lbNext').addEventListener('click', function () { show(idx + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeLb(); closeMobile(); }
    if (!lb.classList.contains('show') || single) return;
    if (e.key === 'ArrowLeft') show(idx - 1);
    if (e.key === 'ArrowRight') show(idx + 1);
  });
  var sx = 0;
  lb.addEventListener('touchstart', function (e) { sx = e.changedTouches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (single) return;
    var dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
  }, { passive: true });
})();
