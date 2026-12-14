/* Aaryan Jarakunti — site behaviour
   No dependencies. Everything is progressive: the page works without JS. */

(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Theme ---------- */
  var toggle = document.getElementById('theme-toggle');
  var themeMeta = document.querySelector('meta[name="theme-color"]');
  var palettes = ['navy', 'forest', 'claret', 'graphite'];
  var paperColors = {
    navy: { light: '#f7f4ec', dark: '#0e1116' },
    forest: { light: '#f5f4ea', dark: '#0e1310' },
    claret: { light: '#f8f2f1', dark: '#120f12' },
    graphite: { light: '#f5f4f2', dark: '#101215' }
  };

  function currentPalette() {
    var name = root.dataset.palette;
    return palettes.indexOf(name) > -1 ? name : 'navy';
  }

  function updateMetaColor() {
    if (!themeMeta) return;
    var pair = paperColors[currentPalette()] || paperColors.navy;
    themeMeta.setAttribute('content', root.dataset.theme === 'dark' ? pair.dark : pair.light);
  }

  function applyTheme(theme, persist) {
    root.dataset.theme = theme;
    updateMetaColor();
    if (toggle) {
      toggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    }
    if (persist) {
      try { localStorage.setItem('theme', theme); } catch (e) {}
    }
  }

  applyTheme(root.dataset.theme === 'dark' ? 'dark' : 'light', false);

  if (toggle) {
    toggle.addEventListener('click', function () {
      applyTheme(root.dataset.theme === 'dark' ? 'light' : 'dark', true);
    });
  }

  /* Follow the system theme until the visitor picks one. */
  var saved = null;
  try { saved = localStorage.getItem('theme'); } catch (e) {}
  var media = window.matchMedia('(prefers-color-scheme: dark)');
  if (!saved && media.addEventListener) {
    media.addEventListener('change', function (event) {
      applyTheme(event.matches ? 'dark' : 'light', false);
    });
  }

  /* ---------- Theme colours ---------- */
  var paletteBtn = document.getElementById('palette-btn');
  var paletteMenu = document.getElementById('palette-menu');
  var swatches = Array.prototype.slice.call(document.querySelectorAll('.swatch[data-palette]'));

  function applyPalette(name, persist) {
    var palette = palettes.indexOf(name) > -1 ? name : 'navy';
    root.dataset.palette = palette;
    swatches.forEach(function (button) {
      var match = button.getAttribute('data-palette') === palette;
      button.setAttribute('aria-pressed', String(match));
    });
    updateMetaColor();
    if (persist) {
      try { localStorage.setItem('palette', palette); } catch (e) {}
    }
  }

  applyPalette(currentPalette(), false);

  function setPaletteMenu(open) {
    if (!paletteBtn || !paletteMenu) return;
    paletteMenu.hidden = !open;
    paletteBtn.setAttribute('aria-expanded', String(open));
  }

  if (paletteBtn && paletteMenu) {
    setPaletteMenu(false);

    paletteBtn.addEventListener('click', function (event) {
      event.stopPropagation();
      var open = paletteMenu.hidden;
      setPaletteMenu(open);
      if (open) {
        var active = paletteMenu.querySelector('.swatch[aria-pressed="true"]');
        if (active) active.focus({ preventScroll: true });
      }
    });

    swatches.forEach(function (button) {
      button.addEventListener('click', function () {
        applyPalette(button.getAttribute('data-palette'), true);
        setPaletteMenu(false);
        paletteBtn.focus();
      });
    });

    document.addEventListener('click', function (event) {
      if (paletteMenu.hidden) return;
      if (paletteMenu.contains(event.target) || paletteBtn.contains(event.target)) return;
      setPaletteMenu(false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !paletteMenu.hidden) {
        setPaletteMenu(false);
        paletteBtn.focus();
      }
    });
  }

  /* ---------- Header state ---------- */
  var head = document.getElementById('site-head');
  function onScroll() {
    if (!head) return;
    head.classList.toggle('is-stuck', window.scrollY > 6);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Mobile menu ---------- */
  var menuBtn = document.getElementById('menu-btn');
  var menu = document.getElementById('mobile-menu');

  function setMenu(open) {
    if (!menuBtn || !menu) return;
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.classList.toggle('menu-open', open);
  }

  if (menuBtn && menu) {
    setMenu(false);
    menuBtn.addEventListener('click', function () {
      var open = menu.hidden;
      setMenu(open);
      if (open) {
        var firstLink = menu.querySelector('a');
        if (firstLink) firstLink.focus({ preventScroll: true });
      }
    });

    /* Keep Tab inside the open overlay. */
    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Tab' || menu.hidden) return;
      var items = [menuBtn].concat(Array.prototype.slice.call(menu.querySelectorAll('a')));
      var first = items[0];
      var last = items[items.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
    menu.addEventListener('click', function (event) {
      if (event.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !menu.hidden) {
        setMenu(false);
        menuBtn.focus();
      }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth >= 900 && !menu.hidden) setMenu(false);
    });
  }

  /* ---------- Counters ---------- */
  function runCounter(el) {
    var raw = el.getAttribute('data-count');
    var target = parseFloat(raw);
    if (isNaN(target)) return;

    var parts = raw.split('.');
    var decimals = parts.length > 1 ? parts[1].length : 0;

    function format(value) {
      return decimals ? value.toFixed(decimals) : String(Math.round(value));
    }

    if (reduceMotion) { el.textContent = format(target); return; }

    var duration = 1100;
    var start = null;

    function step(now) {
      if (start === null) start = now;
      var progress = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = format(target * eased);
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ---------- Reveal on scroll ---------- */
  var revealItems = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  var counters = Array.prototype.slice.call(document.querySelectorAll('[data-count]'));

  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach(function (el) { el.classList.add('is-in'); });
    counters.forEach(function (el) { el.textContent = el.getAttribute('data-count'); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    revealItems.forEach(function (el) { revealObserver.observe(el); });

    var counterObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        if (el.dataset.done === '1') return;
        el.dataset.done = '1';
        runCounter(el);
        counterObserver.unobserve(el);
      });
    }, { threshold: 0.6 });

    counters.forEach(function (el) { counterObserver.observe(el); });
  }

  /* ---------- Active nav link ---------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav a[href^="#"]'));
  var sections = Array.prototype.slice.call(document.querySelectorAll('main section[id]'));

  function setActive(navSectionId) {
    navLinks.forEach(function (link) {
      var active = navSectionId !== null && link.getAttribute('href') === '#' + navSectionId;
      link.classList.toggle('is-active', active);
      if (active) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  if ('IntersectionObserver' in window && sections.length) {
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        setActive(entry.target.id);
      });
    }, { rootMargin: '-40% 0px -55% 0px' });

    sections.forEach(function (section) { sectionObserver.observe(section); });
  }

  /* ---------- Copy email ---------- */
  var toast = document.getElementById('toast');
  var toastTimer = null;

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-shown'); }, 2200);
  }

  Array.prototype.slice.call(document.querySelectorAll('[data-copy]')).forEach(function (button) {
    button.addEventListener('click', function () {
      var value = button.getAttribute('data-copy');
      var done = function () { showToast('Email copied — ' + value); };
      var fail = function () { showToast('Email: ' + value); };

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(done, fail);
      } else {
        fail();
      }
    });
  });

  /* ---------- Year ---------- */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
