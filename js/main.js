/* Chowdhury Dental — interactions & motion */
(function () {
  'use strict';
  var doc = document.documentElement, body = document.body;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  doc.classList.remove('no-js');

  /* ---------- Preloader ---------- */
  var pre = document.querySelector('.preloader');
  function hidePre() { if (pre) pre.classList.add('done'); body.classList.add('loaded'); }
  if (pre) {
    if (sessionStorageGet('cd-seen')) { pre.style.display = 'none'; body.classList.add('loaded'); }
    else { window.addEventListener('load', function () { setTimeout(hidePre, 450); }); setTimeout(hidePre, 2600); sessionStorageSet('cd-seen', '1'); }
  }
  function sessionStorageGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function sessionStorageSet(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }

  /* ---------- Drawer ---------- */
  var toggle = document.querySelector('.menu-toggle'), drawer = document.getElementById('drawer');
  function setDrawer(open) {
    body.classList.toggle('drawer-open', open);
    if (toggle) toggle.setAttribute('aria-expanded', String(open));
    if (drawer) drawer.setAttribute('aria-hidden', String(!open));
    if (open && drawer) { var c = drawer.querySelector('.drawer-close'); if (c) c.focus(); }
    else if (toggle) toggle.focus({ preventScroll: true });
  }
  if (toggle) toggle.addEventListener('click', function () { setDrawer(true); });
  document.querySelectorAll('[data-close-drawer]').forEach(function (el) { el.addEventListener('click', function () { setDrawer(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && body.classList.contains('drawer-open')) setDrawer(false); });

  /* ---------- Header + progress + back to top ---------- */
  var header = document.querySelector('.site-header'), topBtn = document.querySelector('.fab-top'), prog = document.querySelector('.scroll-progress');
  var lastY = 0;
  function onScroll() {
    var y = window.scrollY, max = doc.scrollHeight - window.innerHeight;
    if (header) {
      header.classList.toggle('scrolled', y > 10);
      header.classList.toggle('hide', y > 500 && y > lastY + 4 && !body.classList.contains('drawer-open'));
      if (y < lastY - 4) header.classList.remove('hide');
    }
    if (topBtn) topBtn.classList.toggle('show', y > 700);
    if (prog) prog.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';
    lastY = y;
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  if (topBtn) topBtn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });

  /* ---------- Open / closed (Asia/Dhaka; Sat–Thu 10–1, 4–8) ---------- */
  (function () {
    var d = new Date(), n = new Date(d.getTime() + d.getTimezoneOffset() * 60000 + 6 * 3600000);
    var day = n.getDay(), m = n.getHours() * 60 + n.getMinutes(), s;
    if (day === 5) s = [0, 'আজ শুক্রবার — চেম্বার বন্ধ'];
    else if (m >= 600 && m < 780) s = [1, 'এখন খোলা · দুপুর ১টা পর্যন্ত'];
    else if (m >= 960 && m < 1200) s = [1, 'এখন খোলা · রাত ৮টা পর্যন্ত'];
    else if (m >= 780 && m < 960) s = [0, 'বিরতি চলছে · বিকাল ৪টায় খুলবে'];
    else if (m < 600) s = [0, 'সকাল ১০টায় খুলবে'];
    else s = [0, day === 4 ? 'বন্ধ · শনিবার সকাল ১০টায় খুলবে' : 'বন্ধ · কাল সকাল ১০টায় খুলবে'];
    document.querySelectorAll('[data-open-status]').forEach(function (el) {
      el.classList.add(s[0] ? 'is-open' : 'is-closed');
      var t = el.querySelector('.open-text'); if (t) t.textContent = s[1];
    });
  })();

  /* ---------- Bengali digits / counters ---------- */
  var bn = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  function toBn(num, sep) { var s = sep === false ? String(num) : num.toLocaleString('en-IN'); return s.replace(/\d/g, function (d) { return bn[d]; }); }
  function runCounter(el) {
    var target = parseInt(el.getAttribute('data-count'), 10), suffix = el.getAttribute('data-suffix') || '', plain = el.hasAttribute('data-plain');
    if (reduce) return;
    var start = null, dur = 1800;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1), e = 1 - Math.pow(1 - p, 4);
      el.textContent = toBn(Math.round(target * e), !plain) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ---------- Cursor glow + dot ---------- */
  if (fine && !reduce) {
    var glow = document.createElement('div'); glow.className = 'cursor-glow';
    var dot = document.createElement('div'); dot.className = 'cursor-dot';
    body.appendChild(glow); body.appendChild(dot);
    var gx = 0, gy = 0, mx = 0, my = 0;
    window.addEventListener('pointermove', function (e) { mx = e.clientX; my = e.clientY; glow.style.opacity = 1; dot.style.opacity = 1; dot.style.transform = 'translate(' + mx + 'px,' + my + 'px)'; }, { passive: true });
    (function loop() { gx += (mx - gx) * 0.12; gy += (my - gy) * 0.12; glow.style.transform = 'translate(' + gx + 'px,' + gy + 'px)'; requestAnimationFrame(loop); })();
    document.querySelectorAll('a,button,[data-tilt],summary').forEach(function (el) {
      el.addEventListener('mouseenter', function () { dot.classList.add('big'); });
      el.addEventListener('mouseleave', function () { dot.classList.remove('big'); });
    });
  }

  /* ---------- 3D tilt cards with glare ---------- */
  if (fine && !reduce) {
    document.querySelectorAll('[data-tilt]').forEach(function (card) {
      var glare = document.createElement('span'); glare.className = 'glare'; card.appendChild(glare);
      var max = parseFloat(card.getAttribute('data-tilt')) || 10, raf = 0;
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function () {
          card.style.transition = 'transform .12s ease-out, box-shadow .5s';
          card.style.transform = 'perspective(1000px) rotateX(' + ((0.5 - py) * max) + 'deg) rotateY(' + ((px - 0.5) * max) + 'deg) translateY(-6px)';
          card.style.setProperty('--gx', px * 100 + '%'); card.style.setProperty('--gy', py * 100 + '%');
        });
      });
      card.addEventListener('pointerleave', function () { card.style.transition = 'transform .7s cubic-bezier(.16,1,.3,1), box-shadow .5s'; card.style.transform = ''; });
    });

    /* Magnetic buttons */
    document.querySelectorAll('.magnetic').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.transform = 'translate(' + (e.clientX - r.left - r.width / 2) * 0.25 + 'px,' + (e.clientY - r.top - r.height / 2) * 0.35 + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });
  }

  /* ---------- Video 3D frame follows pointer ---------- */
  var vStage = document.querySelector('.v3d-stage'), vFrame = document.querySelector('.v3d-frame');
  if (vStage && vFrame && fine && !reduce) {
    vStage.addEventListener('pointermove', function (e) {
      var r = vStage.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      vFrame.style.transform = 'rotateY(' + (px * 18) + 'deg) rotateX(' + (-py * 12) + 'deg)';
    });
    vStage.addEventListener('pointerleave', function () { vFrame.style.transform = ''; });
  }
  var vid = document.querySelector('.v3d video');
  if (vid && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { if (en[0].isIntersecting) { var p = vid.play(); if (p && p.catch) p.catch(function () {}); } else vid.pause(); }, { threshold: 0.25 }).observe(vid);
  }

  /* ---------- Scroll animations (GSAP if available, IO fallback) ---------- */
  var animEls = document.querySelectorAll('[data-anim]');
  var counters = document.querySelectorAll('[data-count]');
  function fallbackReveal() {
    doc.classList.remove('js-anim');
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (en) { en.forEach(function (e) { if (e.isIntersecting) { runCounter(e.target); io.unobserve(e.target); } }); }, { threshold: 0.5 });
    counters.forEach(function (c) { io.observe(c); });
  }

  function splitWords(el) {
    if (el.dataset.splitDone) return [];
    el.dataset.splitDone = '1';
    var out = [];
    Array.prototype.slice.call(el.childNodes).forEach(function (node) {
      if (node.nodeType === 3) {
        var frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach(function (w) {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; }
          var o = document.createElement('span'); o.style.display = 'inline-block'; o.style.overflow = 'hidden'; o.style.verticalAlign = 'top'; o.style.paddingBottom = '.08em';
          var i = document.createElement('span'); i.style.display = 'inline-block'; i.textContent = w;
          o.appendChild(i); frag.appendChild(o); out.push(i);
        });
        node.parentNode.replaceChild(frag, node);
      } else if (node.nodeType === 1) {
        node.style.display = 'inline-block'; out.push(node);
      }
    });
    return out;
  }

  function startGsap() {
    var gsap = window.gsap, ST = window.ScrollTrigger;
    if (!gsap || !ST || reduce) { fallbackReveal(); return; }
    gsap.registerPlugin(ST);

    // Hero intro timeline
    var hero = document.querySelector('.hero, .page-hero');
    if (hero) {
      var tl = gsap.timeline({ delay: pre && pre.style.display !== 'none' ? 0.7 : 0.1 });
      var pill = hero.querySelector('.hero-pill, .crumbs');
      var h1 = hero.querySelector('h1');
      var words = h1 ? splitWords(h1) : [];
      if (pill) tl.from(pill, { y: 20, opacity: 0, duration: .7, ease: 'power3.out' });
      if (words.length) tl.from(words, { yPercent: 110, opacity: 0, rotate: 4, duration: 1, stagger: .07, ease: 'expo.out' }, '-=.4');
      tl.from(hero.querySelectorAll('.hero-sub, .page-hero p, .hero-actions > *, .hero-stats > div'), { y: 30, opacity: 0, duration: .8, stagger: .08, ease: 'power3.out' }, '-=.7');
      tl.from(hero.querySelectorAll('.chip-float, .tooth-deco'), { scale: .6, opacity: 0, duration: .9, stagger: .12, ease: 'back.out(1.8)' }, '-=.6');
      hero.querySelectorAll('[data-count]').forEach(function (c) { tl.add(function () { runCounter(c); }, 0.6); c.dataset.counted = '1'; });
      // never keep the headline hidden if frames are throttled (slow phone, background tab)
      setTimeout(function () { if (tl.progress() < 1) tl.progress(1); }, 3200);
      // parallax out on scroll
      gsap.to(hero.querySelectorAll('.hero-copy, .page-hero .container'), { yPercent: 18, opacity: .25, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    }

    // Generic reveals
    var presets = {
      up: { y: 60, opacity: 0 },
      down: { y: -50, opacity: 0 },
      left: { x: -80, opacity: 0 },
      right: { x: 80, opacity: 0 },
      scale: { scale: .85, opacity: 0 },
      flip: { rotateX: -55, y: 50, opacity: 0, transformPerspective: 900, transformOrigin: '50% 0%' },
      fade: { opacity: 0 }
    };
    animEls.forEach(function (el) {
      if (el.closest('.hero') ) { el.style.opacity = 1; return; }
      var type = el.getAttribute('data-anim') || 'up';
      var from = Object.assign({}, presets[type] || presets.up);
      gsap.fromTo(el, from, { x: 0, y: 0, scale: 1, rotateX: 0, opacity: 1, duration: 1.1, ease: 'expo.out', delay: parseFloat(el.getAttribute('data-delay') || 0),
        scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    });

    // Staggered groups
    document.querySelectorAll('[data-stagger]').forEach(function (group) {
      var kids = group.children;
      gsap.fromTo(kids, { y: 70, opacity: 0, rotateX: -18, transformPerspective: 1000 }, { y: 0, opacity: 1, rotateX: 0, duration: 1.1, ease: 'expo.out', stagger: .1,
        scrollTrigger: { trigger: group, start: 'top 85%', once: true } });
    });

    // Section headings: word reveal
    document.querySelectorAll('.section-head h2, [data-split]').forEach(function (h) {
      var w = splitWords(h);
      if (!w.length) return;
      gsap.from(w, { yPercent: 105, opacity: 0, duration: .9, stagger: .05, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 88%', once: true } });
    });

    // Image clip-reveal + inner parallax
    document.querySelectorAll('[data-reveal-img]').forEach(function (box) {
      var img = box.querySelector('img');
      gsap.fromTo(box, { clipPath: 'inset(100% 0% 0% 0% round 36px)' }, { clipPath: 'inset(0% 0% 0% 0% round 36px)', duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: box, start: 'top 85%', once: true } });
      if (img) gsap.fromTo(img, { yPercent: -8, scale: 1.15 }, { yPercent: 4, scale: 1, ease: 'none', scrollTrigger: { trigger: box, start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    // Video 3D: rotate flat while scrolling into view
    var vf = document.querySelector('.v3d-stage');
    if (vf) gsap.fromTo(vf, { rotateY: -18, rotateX: 14, scale: .88, transformPerspective: 1400 }, { rotateY: 0, rotateX: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: vf, start: 'top bottom', end: 'center 55%', scrub: 1 } });

    // Process line draw
    var line = document.querySelector('.steps-line i');
    if (line) gsap.to(line, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.steps', start: 'top 75%', end: 'bottom 60%', scrub: 1 } });

    // Marquee skew with scroll velocity
    var mq = document.querySelector('.marquee-track');
    if (mq) ST.create({ onUpdate: function (self) { var v = gsap.utils.clamp(-8, 8, self.getVelocity() / 300); gsap.to(mq, { skewX: -v, duration: .4, ease: 'power3.out' }); } });

    // Floating parallax decorations
    document.querySelectorAll('[data-parallax]').forEach(function (el) {
      var s = parseFloat(el.getAttribute('data-parallax')) || 0.2;
      gsap.to(el, { yPercent: -100 * s, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    // Counters
    counters.forEach(function (c) { if (c.dataset.counted) return; ST.create({ trigger: c, start: 'top 90%', once: true, onEnter: function () { runCounter(c); } }); });

    window.addEventListener('load', function () { ST.refresh(); });
  }
  if (document.readyState === 'complete' || window.gsap) startGsap();
  else window.addEventListener('load', startGsap);
  // safety: never leave content hidden
  setTimeout(function () { if (!window.gsap) fallbackReveal(); }, 4000);

  /* ---------- Case filters ---------- */
  var filterBtns = document.querySelectorAll('.filter-btn');
  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var f = btn.getAttribute('data-filter');
      filterBtns.forEach(function (b) { b.classList.toggle('active', b === btn); b.setAttribute('aria-pressed', String(b === btn)); });
      var shown = [];
      document.querySelectorAll('.case-card[data-category]').forEach(function (card) {
        var show = f === 'all' || card.getAttribute('data-category') === f;
        card.classList.toggle('is-hidden', !show);
        if (show) shown.push(card);
      });
      if (window.gsap && !reduce) window.gsap.fromTo(shown, { y: 40, opacity: 0, scale: .94 }, { y: 0, opacity: 1, scale: 1, duration: .7, stagger: .06, ease: 'expo.out' });
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    });
  });

  /* ---------- Lightbox ---------- */
  var lb = document.getElementById('lightbox');
  if (lb) {
    var lbImg = lb.querySelector('img'), lbCap = lb.querySelector('figcaption'), lbClose = lb.querySelector('.lb-close'), lastFocus = null;
    function closeLb() { lb.classList.remove('open'); body.style.overflow = ''; if (lastFocus) lastFocus.focus(); }
    document.querySelectorAll('[data-lightbox]').forEach(function (b) {
      b.addEventListener('click', function () {
        var img = b.querySelector('img'); lastFocus = b;
        lbImg.src = b.getAttribute('data-lightbox'); lbImg.alt = img ? img.alt : '';
        lbCap.textContent = b.getAttribute('data-caption') || (img ? img.alt : '');
        lb.classList.add('open'); body.style.overflow = 'hidden'; lbClose.focus();
      });
    });
    lbClose.addEventListener('click', closeLb);
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && lb.classList.contains('open')) closeLb(); });
  }

  /* ---------- Services sub-nav ---------- */
  var svcLinks = document.querySelectorAll('.svc-nav a[href^="#"]');
  if (svcLinks.length && 'IntersectionObserver' in window) {
    var map = {};
    svcLinks.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && map[en.target.id]) {
          svcLinks.forEach(function (a) { a.classList.remove('active'); });
          map[en.target.id].classList.add('active');
          map[en.target.id].scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(map).forEach(function (id) { var s = document.getElementById(id); if (s) so.observe(s); });
  }

  /* ---------- Lazy maps ---------- */
  document.querySelectorAll('[data-map-src]').forEach(function (holder) {
    function load() {
      if (holder.dataset.loaded) return; holder.dataset.loaded = '1';
      var f = document.createElement('iframe');
      f.src = holder.getAttribute('data-map-src'); f.title = holder.getAttribute('data-map-title') || 'Google Map';
      f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade'; f.allowFullscreen = true;
      holder.appendChild(f);
    }
    if ('IntersectionObserver' in window) {
      var mo = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { load(); mo.disconnect(); } }, { rootMargin: '300px' });
      mo.observe(holder);
    } else load();
  });

  /* ---------- Year ---------- */
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = toBn(new Date().getFullYear(), false); });
})();
