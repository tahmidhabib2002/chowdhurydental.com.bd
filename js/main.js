/* Chowdhury Dental — site interactions */
(function () {
  'use strict';
  var doc = document.documentElement;
  doc.classList.remove('no-js');

  /* ---------- Drawer (mobile menu) ---------- */
  var body = document.body;
  var toggle = document.querySelector('.menu-toggle');
  var drawer = document.getElementById('drawer');
  function setDrawer(open) {
    body.classList.toggle('drawer-open', open);
    if (toggle) toggle.setAttribute('aria-expanded', String(open));
    if (drawer) drawer.setAttribute('aria-hidden', String(!open));
    if (open && drawer) { var c = drawer.querySelector('.drawer-close'); if (c) c.focus(); }
    else if (toggle && !open) { toggle.focus({ preventScroll: true }); }
  }
  if (toggle) toggle.addEventListener('click', function () { setDrawer(true); });
  document.querySelectorAll('[data-close-drawer]').forEach(function (el) {
    el.addEventListener('click', function () { setDrawer(false); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && body.classList.contains('drawer-open')) setDrawer(false);
  });

  /* ---------- Header shadow + back to top ---------- */
  var header = document.querySelector('.site-header');
  var topBtn = document.querySelector('.fab-top');
  function onScroll() {
    var y = window.scrollY;
    if (header) header.classList.toggle('scrolled', y > 8);
    if (topBtn) topBtn.classList.toggle('show', y > 600);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (topBtn) topBtn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

  /* ---------- Open / closed status (Asia/Dhaka) ---------- */
  // Sat–Thu: 10:00–13:00 & 16:00–20:00, Friday closed
  function dhakaNow() {
    var d = new Date();
    var utc = d.getTime() + d.getTimezoneOffset() * 60000;
    return new Date(utc + 6 * 3600000);
  }
  function statusText() {
    var n = dhakaNow(), day = n.getDay(), m = n.getHours() * 60 + n.getMinutes();
    if (day === 5) return { open: false, text: 'আজ শুক্রবার — বন্ধ' };
    if (m >= 600 && m < 780) return { open: true, text: 'এখন খোলা · দুপুর ১টা পর্যন্ত' };
    if (m >= 960 && m < 1200) return { open: true, text: 'এখন খোলা · রাত ৮টা পর্যন্ত' };
    if (m >= 780 && m < 960) return { open: false, text: 'বিরতি · বিকাল ৪টায় খুলবে' };
    if (m < 600) return { open: false, text: 'বন্ধ · সকাল ১০টায় খুলবে' };
    return { open: false, text: day === 4 ? 'বন্ধ · শনিবার সকাল ১০টায় খুলবে' : 'বন্ধ · আগামীকাল সকাল ১০টায় খুলবে' };
  }
  var st = statusText();
  document.querySelectorAll('[data-open-status]').forEach(function (el) {
    el.classList.add(st.open ? 'is-open' : 'is-closed');
    var t = el.querySelector('.open-text');
    if (t) t.textContent = st.text;
  });

  /* ---------- Reveal on scroll ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- Count-up numbers (Bengali digits) ---------- */
  var bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  function toBn(num) {
    return num.toLocaleString('en-IN').replace(/\d/g, function (d) { return bnDigits[d]; });
  }
  var counters = document.querySelectorAll('[data-count]');
  if (counters.length && 'IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target, target = parseInt(el.getAttribute('data-count'), 10), suffix = el.getAttribute('data-suffix') || '';
        var start = null, dur = 1600;
        function step(ts) {
          if (!start) start = ts;
          var p = Math.min((ts - start) / dur, 1), eased = 1 - Math.pow(1 - p, 3);
          el.textContent = toBn(Math.round(target * eased)) + suffix;
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
        co.unobserve(el);
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { co.observe(el); });
  }

  /* ---------- Case filters ---------- */
  var filterBtns = document.querySelectorAll('.filter-btn');
  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var f = btn.getAttribute('data-filter');
      filterBtns.forEach(function (b) { b.classList.toggle('active', b === btn); b.setAttribute('aria-pressed', String(b === btn)); });
      document.querySelectorAll('.case-card[data-category]').forEach(function (card) {
        var show = f === 'all' || card.getAttribute('data-category') === f;
        card.classList.toggle('is-hidden', !show);
      });
    });
  });

  /* ---------- Lightbox ---------- */
  var lb = document.getElementById('lightbox');
  if (lb) {
    var lbImg = lb.querySelector('img'), lbCap = lb.querySelector('figcaption'), lbClose = lb.querySelector('.lb-close'), lastFocus = null;
    function closeLb() { lb.classList.remove('open'); body.style.overflow = ''; if (lastFocus) lastFocus.focus(); }
    document.querySelectorAll('[data-lightbox]').forEach(function (b) {
      b.addEventListener('click', function () {
        var img = b.querySelector('img');
        lastFocus = b;
        lbImg.src = b.getAttribute('data-lightbox');
        lbImg.alt = img ? img.alt : '';
        lbCap.textContent = b.getAttribute('data-caption') || (img ? img.alt : '');
        lb.classList.add('open');
        body.style.overflow = 'hidden';
        lbClose.focus();
      });
    });
    lbClose.addEventListener('click', closeLb);
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && lb.classList.contains('open')) closeLb(); });
  }

  /* ---------- Services sub-nav active state ---------- */
  var svcLinks = document.querySelectorAll('.svc-nav a[href^="#"]');
  if (svcLinks.length && 'IntersectionObserver' in window) {
    var map = {};
    svcLinks.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && map[en.target.id]) {
          svcLinks.forEach(function (a) { a.classList.remove('active'); });
          map[en.target.id].classList.add('active');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(map).forEach(function (id) { var s = document.getElementById(id); if (s) so.observe(s); });
  }

  /* ---------- Lazy map embeds (load on click/visible) ---------- */
  document.querySelectorAll('[data-map-src]').forEach(function (holder) {
    function load() {
      if (holder.dataset.loaded) return;
      holder.dataset.loaded = '1';
      var f = document.createElement('iframe');
      f.src = holder.getAttribute('data-map-src');
      f.title = holder.getAttribute('data-map-title') || 'Google Map';
      f.loading = 'lazy';
      f.referrerPolicy = 'no-referrer-when-downgrade';
      f.allowFullscreen = true;
      holder.appendChild(f);
    }
    if ('IntersectionObserver' in window) {
      var mo = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { load(); mo.disconnect(); } }, { rootMargin: '200px' });
      mo.observe(holder);
    } else { load(); }
  });

  /* ---------- Year ---------- */
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = toBn(new Date().getFullYear()).replace(/,/g, '');
  });
})();
