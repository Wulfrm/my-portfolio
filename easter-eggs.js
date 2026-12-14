/* ==========================================================================
   TAKEOFF — Aerospace Easter Eggs Suite (#2, #4, #5, #7, #8, #9, #10)
   Zero visual clutter when inactive · Respects prefers-reduced-motion
   ========================================================================== */

(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hudPill = document.getElementById('hud-pill');
  const hudAltitude = document.getElementById('hud-altitude');
  const layerAurora = document.getElementById('layer-aurora');

  /* ------------------------------------------------------------------------
     #9 · DevTools Console Engineer's Signature (F12)
     ------------------------------------------------------------------------ */
  console.log(
    '%c        ▲\n       / \\\n      /   \\   TAKEOFF // OSCAR BECKETT\n     /  ●  \\  BEng (Hons.) Mechanical · Astrophysics Minor · QUT\n    /_______\\ 27.477° S · 153.028° E\n',
    'color: #2ce6a5; font-family: monospace; font-size: 12px; font-weight: bold;'
  );
  console.log(
    '%cHidden Flight Systems Detected:\n' +
      '  • Press [B] or type "cad"       → CAD Blueprint X-Ray Mode\n' +
      '  • Press [A] (or dbl-click ALT)  → Thermosphere Aurora Storm\n' +
      '  • Click ALT pill in Troposphere → High-Altitude Contrail Flyby\n' +
      '  • Konami Code (↑↑↓↓←→←→BA)      → SpaceX Live Telemetry HUD\n' +
      '  • Click Brisbane on GEO Earth   → QUT Ground-Track Uplink Ping\n' +
      '  • Click empty deep space        → Spawn Shooting Star',
    'color: #9eb3cc; font-family: monospace; font-size: 11px; line-height: 1.6;'
  );

  function isTypingInField(target) {
    if (!target) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
  }

  /* ------------------------------------------------------------------------
     #2 · Troposphere Secret Contrail Flyby (Click ALT pill in Troposphere)
     ------------------------------------------------------------------------ */
  const contrailLayer = document.getElementById('ee-contrail');
  let contrailTimer = null;

  function triggerContrail() {
    if (!contrailLayer || prefersReducedMotion || window.__isMotionReduced?.()) return;
    contrailLayer.classList.remove('is-active');
    void contrailLayer.offsetWidth; // restart animation cleanly
    contrailLayer.classList.add('is-active');
    clearTimeout(contrailTimer);
    contrailTimer = setTimeout(() => {
      contrailLayer.classList.remove('is-active');
    }, 5200);
  }

  /* ------------------------------------------------------------------------
     #4 · Thermosphere Aurora Geomagnetic Storm (Dbl-click ALT or press A)
     ------------------------------------------------------------------------ */
  let stormTimer = null;

  function triggerAuroraStorm() {
    if (!layerAurora) return;
    layerAurora.classList.remove('is-storm');
    void layerAurora.offsetWidth;
    layerAurora.classList.add('is-storm');

    if (hudAltitude) {
      hudAltitude.dataset.override = '1';
      hudAltitude.textContent = 'KP 7.4 · STORM';
    }

    clearTimeout(stormTimer);
    stormTimer = setTimeout(() => {
      layerAurora.classList.remove('is-storm');
      if (hudAltitude) {
        delete hudAltitude.dataset.override;
        window.dispatchEvent(new Event('scroll'));
      }
    }, 5500);
  }

  if (hudPill) {
    hudPill.style.cursor = 'pointer';
    hudPill.addEventListener('click', () => {
      const { altKm = 0 } = window.__takeoffState || {};
      if (altKm >= 4 && altKm <= 36) {
        triggerContrail();
      }
    });

    hudPill.addEventListener('dblclick', () => {
      const { altKm = 0 } = window.__takeoffState || {};
      if (altKm >= 55 && altKm <= 2500) {
        triggerAuroraStorm();
      }
    });
  }

  /* ------------------------------------------------------------------------
     #5 · GEO Earth Brisbane / QUT Ground-Track Radar Ping
     Locked to exact normalized (u, v) of Gardens Point on #layer-geo img
     ------------------------------------------------------------------------ */
  const brisbaneBtn = document.getElementById('ee-brisbane-ping');
  const brisbaneToast = document.getElementById('ee-brisbane-toast');
  const layerGeo = document.getElementById('layer-geo');
  const geoImg = layerGeo?.querySelector('img');
  let brisbaneTimer = null;

  // Normalized coordinates of Brisbane / Gardens Point (27.477° S, 153.028° E) on earth-geo.jpg
  const BRISBANE_U = 0.758;
  const BRISBANE_V = 0.706;
  let brisbaneRaf = false;

  function syncBrisbanePin() {
    brisbaneRaf = false;
    if (!brisbaneBtn || !layerGeo || !geoImg) return;

    const p = window.__takeoffState?.progress || 0;
    if (p < 0.66 || p > 0.98) {
      if (brisbaneBtn.style.opacity !== '0') {
        brisbaneBtn.style.opacity = '0';
        brisbaneBtn.style.pointerEvents = 'none';
      }
      return;
    }

    const geoOp = parseFloat(window.getComputedStyle(layerGeo).opacity) || 0;
    if (geoOp < 0.08) {
      brisbaneBtn.style.opacity = '0';
      brisbaneBtn.style.pointerEvents = 'none';
      return;
    }

    const rect = geoImg.getBoundingClientRect();
    const natW = geoImg.naturalWidth || 1920;
    const natH = geoImg.naturalHeight || 1080;
    // Matches .layer-geo img { object-fit: cover; object-position: 68% center; }
    const scale = Math.max(rect.width / natW, rect.height / natH);
    const renderedW = natW * scale;
    const renderedH = natH * scale;
    const offsetX = (rect.width - renderedW) * 0.68;
    const offsetY = (rect.height - renderedH) * 0.5;

    const x = rect.left + offsetX + BRISBANE_U * renderedW;
    const y = rect.top + offsetY + BRISBANE_V * renderedH;

    brisbaneBtn.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
    brisbaneBtn.style.opacity = geoOp.toFixed(3);
    brisbaneBtn.style.pointerEvents = geoOp > 0.35 ? 'auto' : 'none';
  }

  function scheduleBrisbanePin() {
    if (brisbaneRaf) return;
    brisbaneRaf = true;
    window.requestAnimationFrame(syncBrisbanePin);
  }

  if (brisbaneBtn && brisbaneToast) {
    window.addEventListener('scroll', scheduleBrisbanePin, { passive: true });
    window.addEventListener('resize', scheduleBrisbanePin, { passive: true });
    geoImg?.addEventListener('load', scheduleBrisbanePin);
    scheduleBrisbanePin();

    brisbaneBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      brisbaneBtn.classList.remove('is-pinging');
      void brisbaneBtn.offsetWidth;
      brisbaneBtn.classList.add('is-pinging');
      brisbaneToast.hidden = false;

      clearTimeout(brisbaneTimer);
      brisbaneTimer = setTimeout(() => {
        brisbaneBtn.classList.remove('is-pinging');
        brisbaneToast.hidden = true;
      }, 4200);
    });
  }

  /* ------------------------------------------------------------------------
     #7 · Konami Code (↑↑↓↓←→←→BA) → SpaceX Live Telemetry Overlay
     ------------------------------------------------------------------------ */
  const KONAMI = [
    'ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown',
    'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight',
    'b', 'a',
  ];
  let konamiIdx = 0;
  let typedBuffer = '';

  const telemBar = document.getElementById('ee-telemetry-hud');
  const telemClose = document.getElementById('ee-telem-close');
  const elVel = document.getElementById('ee-t-vel');
  const elPres = document.getElementById('ee-t-pres');
  const elTemp = document.getElementById('ee-t-temp');
  const elStage = document.getElementById('ee-t-stage');

  let telemActive = false;
  let lastScrollY = window.scrollY;
  let lastScrollT = performance.now();
  let smoothSpeedPx = 0;
  let telemRaf = null;

  function computeAtmosphere(altKm) {
    // Simplified ISA atmospheric pressure (kPa) & temperature (°C) curve
    let pressure = 0;
    if (altKm < 80) {
      pressure = 101.325 * Math.exp(-altKm / 7.4);
    }
    let tempC = -270;
    if (altKm <= 11) tempC = 15 - altKm * 6.5;
    else if (altKm <= 20) tempC = -56.5;
    else if (altKm <= 48) tempC = -56.5 + (altKm - 20) * 1.9;
    else if (altKm <= 85) tempC = -3 - (altKm - 48) * 2.2;
    else if (altKm <= 200) tempC = -85 + (altKm - 85) * 0.4;
    else tempC = -270;

    let stage = 'LAUNCHPAD';
    if (altKm >= 300000) stage = 'LUNAR ORBIT';
    else if (altKm >= 10000) stage = 'GEO · 35,786 KM';
    else if (altKm >= 80) stage = 'THERMOSPHERE';
    else if (altKm >= 32) stage = 'STRATOSPHERE';
    else if (altKm >= 4) stage = 'TROPOSPHERE';

    return { pressure, tempC, stage };
  }

  function updateTelemetryLoop() {
    if (!telemActive) {
      telemRaf = null;
      return;
    }
    const now = performance.now();
    const dt = Math.max(16, now - lastScrollT);
    const dy = Math.abs(window.scrollY - lastScrollY);
    const instPxPerSec = (dy / dt) * 1000;
    smoothSpeedPx = smoothSpeedPx * 0.82 + instPxPerSec * 0.18;
    lastScrollY = window.scrollY;
    lastScrollT = now;

    const { altKm = 0 } = window.__takeoffState || {};
    const { pressure, tempC, stage } = computeAtmosphere(altKm);

    if (elVel) {
      if (altKm > 120) {
        const kms = 7.66 + Math.min(3.5, smoothSpeedPx / 1800);
        elVel.textContent = `${kms.toFixed(2)} km/s`;
      } else {
        const mach = Math.min(6.4, smoothSpeedPx / 520);
        elVel.textContent = `MACH ${mach.toFixed(2)}`;
      }
    }
    if (elPres) {
      elPres.textContent = pressure >= 0.05 ? `${pressure.toFixed(1)} kPa` : '0.000 kPa · VAC';
    }
    if (elTemp) {
      elTemp.textContent = `${tempC > 0 ? '+' : ''}${Math.round(tempC)} °C`;
    }
    if (elStage) {
      elStage.textContent = stage;
    }

    telemRaf = window.requestAnimationFrame(updateTelemetryLoop);
  }

  function toggleTelemetryHud(force) {
    if (!telemBar) return;
    telemActive = typeof force === 'boolean' ? force : !telemActive;
    telemBar.hidden = !telemActive;
    if (telemActive && !telemRaf) {
      lastScrollY = window.scrollY;
      lastScrollT = performance.now();
      telemRaf = window.requestAnimationFrame(updateTelemetryLoop);
    }
  }

  telemClose?.addEventListener('click', () => toggleTelemetryHud(false));

  /* ------------------------------------------------------------------------
     #8 · CAD Blueprint / Onshape Wireframe X-Ray Mode (Press B or type "cad")
     ------------------------------------------------------------------------ */
  const cadBadge = document.getElementById('ee-cad-badge');
  const cadExitBtn = document.getElementById('ee-cad-exit');

  function toggleCadMode(force) {
    const next = typeof force === 'boolean' ? force : !document.body.classList.contains('cad-xray-mode');
    document.body.classList.toggle('cad-xray-mode', next);
    if (cadBadge) cadBadge.hidden = !next;
  }

  cadExitBtn?.addEventListener('click', () => toggleCadMode(false));

  /* ------------------------------------------------------------------------
     Global Keyboard Listener (Konami, B / "cad", A for Aurora, Escape)
     ------------------------------------------------------------------------ */
  window.addEventListener('keydown', (e) => {
    if (isTypingInField(e.target)) return;
    if (document.querySelector('dialog[open]')) return;

    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;

    // Escape exits active Easter egg overlays
    if (key === 'Escape') {
      if (document.body.classList.contains('cad-xray-mode')) toggleCadMode(false);
      if (telemActive) toggleTelemetryHud(false);
      return;
    }

    // Konami Code check
    if (key === KONAMI[konamiIdx]) {
      konamiIdx += 1;
      if (konamiIdx === KONAMI.length) {
        konamiIdx = 0;
        toggleTelemetryHud();
        return;
      }
      // Don't trigger single-key B while completing the end of the Konami code
      if (konamiIdx >= 8) return;
    } else {
      konamiIdx = key === KONAMI[0] ? 1 : 0;
    }

    // Single-key shortcuts (no Ctrl/Meta/Alt modifiers)
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    if (key === 'b') {
      toggleCadMode();
      return;
    }

    if (key === 'a') {
      triggerAuroraStorm();
      return;
    }

    if (key.length === 1 && /[a-z]/.test(key)) {
      typedBuffer = (typedBuffer + key).slice(-6);
      if (typedBuffer.endsWith('cad')) {
        typedBuffer = '';
        toggleCadMode();
      }
    }
  });

  /* ------------------------------------------------------------------------
     #10 · Click Empty Deep Space to Spawn a Shooting Star
     ------------------------------------------------------------------------ */
  document.addEventListener('click', (e) => {
    if (window.__isMotionReduced?.()) return;
    const { progress = 0 } = window.__takeoffState || {};
    if (progress < 0.45) return;
    if (e.target.closest('a, button, dialog, .liquid-sheet, .liquid-pill, .ee-hud-bar, #a11y-panel')) return;
    if (typeof window.__spawnMeteor === 'function') {
      window.__spawnMeteor(e.clientX, e.clientY);
    }
  });

  /* ------------------------------------------------------------------------
     #11 · Realistic Launchpad Cow → Fast-Forward Nightfall & UFO Abduction
     Locked to exact grassy hillside on #layer-meadow img
     ------------------------------------------------------------------------ */
  const cowBtn = document.getElementById('ee-cow-btn');
  const ufoRig = document.getElementById('ee-ufo-rig');
  const layerMeadow = document.getElementById('layer-meadow');
  const meadowImg = layerMeadow?.querySelector('img');
  let cowRaf = false;
  let abductionRunning = false;
  let abductionTimers = [];
  let cowScreenPos = { x: 0, y: 0 };

  function clearAbductionTimers() {
    abductionTimers.forEach((t) => clearTimeout(t));
    abductionTimers = [];
  }

  function resetAbductionImmediate() {
    clearAbductionTimers();
    abductionRunning = false;
    document.body.classList.remove('ee-abduction-night', 'ee-abduction-sunset');
    cowBtn?.classList.remove('is-beamed');
    if (ufoRig) {
      ufoRig.hidden = true;
      ufoRig.classList.remove('is-entering', 'is-hovering', 'is-beaming', 'is-departing');
    }
    if (hudAltitude && hudAltitude.dataset.override === 'abduction') {
      delete hudAltitude.dataset.override;
      window.dispatchEvent(new Event('scroll'));
    }
  }

  function syncCowPin() {
    cowRaf = false;
    if (!cowBtn || !layerMeadow || !meadowImg) return;

    const p = window.__takeoffState?.progress || 0;
    if (p > 0.16) {
      if (abductionRunning) resetAbductionImmediate();
      if (cowBtn.style.opacity !== '0') {
        cowBtn.style.opacity = '0';
        cowBtn.style.pointerEvents = 'none';
      }
      return;
    }

    const meadowOp = parseFloat(window.getComputedStyle(layerMeadow).opacity) || 0;
    if (meadowOp < 0.06) {
      cowBtn.style.opacity = '0';
      cowBtn.style.pointerEvents = 'none';
      return;
    }

    const rect = meadowImg.getBoundingClientRect();
    const natW = meadowImg.naturalWidth || 1920;
    const natH = meadowImg.naturalHeight || 1080;
    // Matches .layer-meadow img { object-fit: cover; object-position: center 72%; }
    const scale = Math.max(rect.width / natW, rect.height / natH);
    const renderedW = natW * scale;
    const renderedH = natH * scale;
    const offsetX = (rect.width - renderedW) * 0.5;
    const offsetY = (rect.height - renderedH) * 0.72;

    const isNarrow = window.innerWidth <= 720;
    const cowU = isNarrow ? 0.56 : 0.74;
    const cowV = isNarrow ? 0.80 : 0.77;

    const x = rect.left + offsetX + cowU * renderedW;
    const y = rect.top + offsetY + cowV * renderedH;
    cowScreenPos = { x, y };

    cowBtn.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -88%)`;
    cowBtn.style.opacity = meadowOp.toFixed(3);
    cowBtn.style.pointerEvents = meadowOp > 0.35 && !abductionRunning ? 'auto' : 'none';
  }

  function scheduleCowPin() {
    if (cowRaf) return;
    cowRaf = true;
    window.requestAnimationFrame(syncCowPin);
  }

  function startUfoAbduction() {
    if (abductionRunning || !cowBtn || !ufoRig) return;
    abductionRunning = true;
    cowBtn.style.pointerEvents = 'none';
    clearAbductionTimers();

    // Position UFO directly above the cow on the hillside
    const isNarrow = window.innerWidth <= 720;
    const ufoOffsetY = isNarrow ? 215 : 265;
    const ufoW = isNarrow ? 168 : Math.min(270, Math.max(180, window.innerWidth * 0.19));
    const ufoLeft = Math.max(16, Math.min(window.innerWidth - ufoW - 16, cowScreenPos.x - ufoW / 2));
    const ufoTop = Math.max(82, cowScreenPos.y - ufoOffsetY);
    ufoRig.style.left = `${ufoLeft.toFixed(1)}px`;
    ufoRig.style.top = `${ufoTop.toFixed(1)}px`;

    // Phase 1 (0.0s): Fast-forward sunset -> starry nightfall
    document.body.classList.add('ee-abduction-sunset', 'ee-abduction-night');
    if (hudAltitude) {
      hudAltitude.dataset.override = 'abduction';
      hudAltitude.textContent = 'TIME-LAPSE · 23:42';
    }
    window.__announceA11y?.('Nightfall triggered. Unidentified craft approaching launchpad.');

    // Phase 2 (1.2s): UFO descends & hovers above cow
    abductionTimers.push(setTimeout(() => {
      ufoRig.hidden = false;
      ufoRig.classList.remove('is-entering', 'is-hovering', 'is-beaming', 'is-departing');
      void ufoRig.offsetWidth;
      ufoRig.classList.add('is-entering');
      if (hudAltitude) hudAltitude.textContent = 'UAP DETECTED';
    }, 1200));

    // Phase 3 (2.45s): Tractor beam ignites & cow lifts off into saucer
    abductionTimers.push(setTimeout(() => {
      ufoRig.classList.remove('is-entering');
      ufoRig.classList.add('is-hovering', 'is-beaming');
      cowBtn.classList.add('is-beamed');
      if (hudAltitude) hudAltitude.textContent = 'TRACTOR BEAM';
    }, 2450));

    // Phase 4 (5.7s): Beam snaps off & UFO rockets away
    abductionTimers.push(setTimeout(() => {
      ufoRig.classList.remove('is-beaming', 'is-hovering');
      ufoRig.classList.add('is-departing');
      if (hudAltitude) hudAltitude.textContent = 'SIGNAL LOST';
    }, 5700));

    // Phase 5 (7.0s): Fast-forward back to sunlit meadow
    abductionTimers.push(setTimeout(() => {
      ufoRig.hidden = true;
      ufoRig.classList.remove('is-departing');
      document.body.classList.remove('ee-abduction-night', 'ee-abduction-sunset');
      if (hudAltitude && hudAltitude.dataset.override === 'abduction') {
        delete hudAltitude.dataset.override;
        window.dispatchEvent(new Event('scroll'));
      }
    }, 7000));

    // Phase 6 (8.4s): Cow returns to meadow, ready to be abducted again
    abductionTimers.push(setTimeout(() => {
      cowBtn.classList.remove('is-beamed');
      abductionRunning = false;
      scheduleCowPin();
    }, 8400));
  }

  if (cowBtn && layerMeadow) {
    window.addEventListener('scroll', scheduleCowPin, { passive: true });
    window.addEventListener('resize', scheduleCowPin, { passive: true });
    meadowImg?.addEventListener('load', scheduleCowPin);
    scheduleCowPin();
    cowBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      startUfoAbduction();
    });
  }
})();
