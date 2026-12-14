/* ==========================================================================
   TAKEOFF — Accessibility Preferences & Screen Reader Announcer
   Zero visual footprint when defaults are active · Persisted in localStorage
   ========================================================================== */

(() => {
  'use strict';

  const STORAGE_KEY = 'takeoff_a11y_v1';
  const CLASS_MAP = {
    highContrast: 'a11y-high-contrast',
    reduceMotion: 'a11y-reduced-motion',
    largeText: 'a11y-large-text',
    dyslexicFont: 'a11y-dyslexic-font',
    readableSpacing: 'a11y-readable-spacing',
    underlineLinks: 'a11y-underline-links',
    solidSurfaces: 'a11y-solid-surfaces',
  };

  const LABELS = {
    highContrast: 'High Contrast',
    reduceMotion: 'Reduce Motion',
    largeText: 'Larger Text',
    dyslexicFont: 'Dyslexia-Friendly Font',
    readableSpacing: 'Readable Spacing',
    underlineLinks: 'Underline Links',
    solidSurfaces: 'Reduce Transparency',
  };

  const osReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const announcer = document.getElementById('a11y-announcer');
  const toggleBtn = document.getElementById('a11y-toggle');
  const closeBtn = document.getElementById('a11y-close');
  const resetBtn = document.getElementById('a11y-reset');
  const panel = document.getElementById('a11y-panel');
  const switches = Array.from(document.querySelectorAll('[data-a11y-pref]'));

  let prefs = {
    highContrast: false,
    reduceMotion: false,
    largeText: false,
    dyslexicFont: false,
    readableSpacing: false,
    underlineLinks: false,
    solidSurfaces: false,
  };

  let announceTimer = null;
  function announce(msg) {
    if (!announcer || !msg) return;
    clearTimeout(announceTimer);
    announcer.textContent = '';
    announceTimer = setTimeout(() => {
      announcer.textContent = msg;
    }, 60);
  }
  window.__announceA11y = announce;

  window.__isMotionReduced = () =>
    osReducedMotion.matches || root.classList.contains('a11y-reduced-motion');

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        for (const key of Object.keys(prefs)) {
          if (typeof parsed[key] === 'boolean') prefs[key] = parsed[key];
        }
      }
    } catch {
      // Ignore storage errors (private browsing / blocked storage)
    }
  }

  function savePrefs() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage errors
    }
  }

  function ensureDyslexicFontLoaded() {
    if (document.getElementById('opendyslexic-font')) return;
    const link = document.createElement('link');
    link.id = 'opendyslexic-font';
    link.rel = 'stylesheet';
    link.href = 'https://cdn.jsdelivr.net/npm/open-dyslexic@1.0.3/open-dyslexic-regular.min.css';
    document.head.appendChild(link);
  }

  function applyPrefs() {
    let activeCount = 0;
    for (const [key, cls] of Object.entries(CLASS_MAP)) {
      const on = Boolean(prefs[key]);
      root.classList.toggle(cls, on);
      if (on) activeCount += 1;
    }

    if (prefs.dyslexicFont) ensureDyslexicFontLoaded();

    switches.forEach((btn) => {
      const key = btn.dataset.a11yPref;
      btn.setAttribute('aria-checked', String(Boolean(prefs[key])));
    });

    if (toggleBtn) {
      toggleBtn.classList.toggle('has-active-prefs', activeCount > 0);
    }

    if (resetBtn) {
      resetBtn.disabled = activeCount === 0;
    }

    window.dispatchEvent(new CustomEvent('takeoff:a11y-change', { detail: { ...prefs } }));
  }

  function setPanelOpen(open, { restoreFocus = false } = {}) {
    if (!panel || !toggleBtn) return;
    panel.hidden = !open;
    toggleBtn.setAttribute('aria-expanded', String(open));
    if (open) {
      const firstSwitch = switches[0];
      if (firstSwitch) firstSwitch.focus();
    } else if (restoreFocus) {
      toggleBtn.focus();
    }
  }

  loadPrefs();
  applyPrefs();

  toggleBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = !panel.hidden;
    setPanelOpen(!isOpen);
  });

  closeBtn?.addEventListener('click', () => setPanelOpen(false, { restoreFocus: true }));

  switches.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.a11yPref;
      if (!(key in prefs)) return;
      prefs[key] = !prefs[key];
      applyPrefs();
      savePrefs();
      announce(`${LABELS[key]} ${prefs[key] ? 'enabled' : 'disabled'}`);
    });
  });

  resetBtn?.addEventListener('click', () => {
    for (const key of Object.keys(prefs)) prefs[key] = false;
    applyPrefs();
    savePrefs();
    announce('Accessibility settings reset to defaults');
  });

  // Light-dismiss on outside click
  document.addEventListener('click', (e) => {
    if (!panel || panel.hidden) return;
    if (panel.contains(e.target) || toggleBtn?.contains(e.target)) return;
    setPanelOpen(false);
  });

  // Dismiss on Escape and return focus to trigger
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && panel && !panel.hidden) {
      e.preventDefault();
      setPanelOpen(false, { restoreFocus: true });
    }
  });
})();
