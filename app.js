/* ==========================================================================
   TAKEOFF — Interactive Altitude Telemetry, Fallback Parallax & Starfield
   Follows Modern Web Guidance for Scroll-Driven Fallbacks & Canvas Efficiency
   ========================================================================== */

(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const supportsScrollTimeline = CSS.supports('(animation-timeline: scroll()) and (animation-range: 0% 100%)');

  const header = document.getElementById('site-header');
  const progressBar = document.getElementById('ascent-progress');
  const hudAltitude = document.getElementById('hud-altitude');
  const heroAltReadout = document.getElementById('hero-alt-readout');
  const railFill = document.getElementById('rail-fill');

  const skyGradient = document.getElementById('sky-gradient');
  const layerMeadow = document.getElementById('layer-meadow');
  const layerClouds = document.getElementById('layer-clouds');
  const layerAurora = document.getElementById('layer-aurora');
  const starfieldWrap = document.getElementById('starfield-wrap');

  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const waypoints = Array.from(document.querySelectorAll('.waypoint'));
  const sections = Array.from(document.querySelectorAll('.altitude-section'));

  /* ------------------------------------------------------------------------
     1. Non-linear Atmospheric Altitude Curve (0 km → 408 km LEO)
     ------------------------------------------------------------------------ */
  function computeAltitudeKm(progress) {
    // Smooth exponential-feeling ascent matching real atmospheric layers:
    // 0% -> 0 km, 25% -> 12.4 km, 50% -> 48 km, 75% -> 100 km, 100% -> 408 km
    const stops = [
      [0.0, 0.0],
      [0.25, 12.4],
      [0.5, 48.0],
      [0.75, 100.0],
      [1.0, 408.0],
    ];
    const p = Math.max(0, Math.min(1, progress));
    for (let i = 0; i < stops.length - 1; i++) {
      const [p0, a0] = stops[i];
      const [p1, a1] = stops[i + 1];
      if (p >= p0 && p <= p1) {
        const t = (p - p0) / (p1 - p0);
        return a0 + (a1 - a0) * t;
      }
    }
    return 408.0;
  }

  function formatAltitude(km) {
    if (km < 10) return `${km.toFixed(2)} km`;
    if (km < 100) return `${km.toFixed(1)} km`;
    return `${Math.round(km)} km`;
  }

  /* ------------------------------------------------------------------------
     2. Scroll Telemetry & Fallback Parallax (only if CSS Scroll-Driven unsupported)
     ------------------------------------------------------------------------ */
  let ticking = false;

  function updateOnScroll() {
    ticking = false;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const progress = Math.max(0, Math.min(1, window.scrollY / maxScroll));

    const altKm = computeAltitudeKm(progress);
    const formattedAlt = formatAltitude(altKm);
    if (hudAltitude) hudAltitude.textContent = formattedAlt;
    if (heroAltReadout) heroAltReadout.textContent = formattedAlt;

    if (railFill) {
      railFill.style.transform = `scaleY(${progress})`;
    }

    if (header) {
      header.classList.toggle('is-orbital', progress > 0.55);
    }

    // Progress bar fallback for browsers without native CSS scroll-timeline
    if (!supportsScrollTimeline && progressBar) {
      progressBar.style.transform = `scaleX(${progress})`;
    }

    // Parallax layer fallback when native CSS Scroll-Driven Animations are unavailable
    if (!supportsScrollTimeline && !prefersReducedMotion) {
      document.documentElement.style.setProperty('--scroll-p', progress.toFixed(4));

      // Meadow fades out 0% -> 28%
      const meadowOp = Math.max(0, Math.min(1, 1 - progress / 0.28));
      layerMeadow.style.opacity = meadowOp.toFixed(3);
      layerMeadow.style.transform = `translate3d(0, ${(progress * 45).toFixed(2)}vh, 0) scale(${(1.02 + progress * 0.2).toFixed(3)})`;

      // Clouds peak 28% -> 46%, fade out by 62%
      let cloudsOp = 0;
      if (progress > 0.16 && progress < 0.62) {
        if (progress < 0.28) cloudsOp = ((progress - 0.16) / 0.12) * 0.9;
        else if (progress < 0.46) cloudsOp = 0.9 - ((progress - 0.28) / 0.18) * 0.18;
        else cloudsOp = Math.max(0, 0.72 * (1 - (progress - 0.46) / 0.16));
      }
      layerClouds.style.opacity = cloudsOp.toFixed(3);
      layerClouds.style.transform = `translate3d(0, ${(8 - progress * 24).toFixed(2)}vh, 0) scale(1.04)`;

      // Aurora peaks around 74% (Kármán line)
      let auroraOp = 0;
      if (progress > 0.56) {
        if (progress < 0.74) auroraOp = ((progress - 0.56) / 0.18) * 0.96;
        else auroraOp = Math.max(0.28, 0.96 - ((progress - 0.74) / 0.26) * 0.68);
      }
      layerAurora.style.opacity = auroraOp.toFixed(3);
      layerAurora.style.transform = `translate3d(0, ${(10 - progress * 18).toFixed(2)}vh, 0) scale(1.02)`;

      // Stars emerge above 48%
      const starOp = progress < 0.48 ? 0 : Math.min(1, (progress - 0.48) / 0.26);
      starfieldWrap.style.opacity = starOp.toFixed(3);
    }
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateOnScroll);
    }
  }, { passive: true });

  updateOnScroll();

  /* ------------------------------------------------------------------------
     3. Active Section Observer (Syncs Top Nav & Vertical Altimeter Rail)
     ------------------------------------------------------------------------ */
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const id = entry.target.id;
      navLinks.forEach((link) => {
        link.classList.toggle('is-active', link.dataset.nav === id);
      });
      waypoints.forEach((wp) => {
        wp.classList.toggle('is-active', wp.dataset.wp === id);
      });
    });
  }, { rootMargin: '-40% 0px -45% 0px', threshold: 0 });

  sections.forEach((sec) => sectionObserver.observe(sec));

  /* ------------------------------------------------------------------------
     4. Procedural Starfield Canvas with Efficient Background Processing
        (Modern Web Guidance: contentvisibilityautostatechange + reduced-motion)
     ------------------------------------------------------------------------ */
  const canvas = document.getElementById('starfield-canvas');
  if (canvas && starfieldWrap) {
    const ctx = canvas.getContext('2d');
    let animId = null;
    let isSkipped = false;
    let stars = [];

    function resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(220, Math.floor((w * h) / 7000));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 1.35 + 0.35,
        baseAlpha: Math.random() * 0.65 + 0.25,
        speed: Math.random() * 0.015 + 0.004,
        phase: Math.random() * Math.PI * 2,
        tint: Math.random() > 0.84 ? '#a9e9ff' : '#ffffff',
      }));
    }

    function drawFrame(time) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      for (const s of stars) {
        const twinkle = prefersReducedMotion
          ? s.baseAlpha
          : s.baseAlpha + Math.sin(time * s.speed * 0.08 + s.phase) * 0.22;
        ctx.globalAlpha = Math.max(0.08, Math.min(1, twinkle));
        ctx.fillStyle = s.tint;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function loop(time) {
      if (isSkipped || prefersReducedMotion) {
        animId = null;
        return;
      }
      drawFrame(time);
      animId = window.requestAnimationFrame(loop);
    }

    function startStarfield() {
      if (prefersReducedMotion) {
        drawFrame(0);
        return;
      }
      if (!animId && !isSkipped) {
        animId = window.requestAnimationFrame(loop);
      }
    }

    function stopStarfield() {
      if (animId) {
        window.cancelAnimationFrame(animId);
        animId = null;
      }
    }

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas, { passive: true });

    // Pause when browser skips rendering via content-visibility: auto
    starfieldWrap.addEventListener('contentvisibilityautostatechange', (event) => {
      isSkipped = Boolean(event.skipped);
      if (isSkipped) stopStarfield();
      else startStarfield();
    });

    // Also pause when tab is hidden
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopStarfield();
      else startStarfield();
    });

    startStarfield();
  }

  /* ------------------------------------------------------------------------
     5. Interactive Mission Dossier Modal (<dialog> with light-dismiss)
     ------------------------------------------------------------------------ */
  const missionData = {
    openrocket: {
      kicker: 'MISSION 01 · PROPULSION & AIRFRAME',
      title: 'OpenRocket Dual-Deploy Airframe',
      summary: 'High-power model rocket airframe study engineered for predictable transonic drag behavior and reliable dual-event parachute recovery.',
      metrics: [
        ['SIMULATED APOGEE', '1,420 m'],
        ['STABILITY MARGIN', '1.82 cal'],
        ['MAX VELOCITY', 'Mach 0.78'],
      ],
      approach: 'Modeled nose-cone fineness ratio, fin flutter bounds, and avionics bay coupler tolerances in SolidWorks, then iterated motor thrust curves and wind-drift envelopes in OpenRocket to keep landing dispersion tight.',
      stack: 'OpenRocket · SolidWorks · Fiberglass Composites · Recovery Systems',
    },
    windtunnel: {
      kicker: 'MISSION 02 · SUBSONIC AERODYNAMICS',
      title: 'Subsonic NACA 2412 Wind-Tunnel Rig',
      summary: 'Modular airfoil test mount engineered to capture clean lift and drag polars in a desktop/university subsonic wind tunnel.',
      metrics: [
        ['TEST AIRSPEED', '25 m/s'],
        ['AOA SWEEP', '−4° to +16°'],
        ['AIRFOIL PROFILE', 'NACA 2412'],
      ],
      approach: 'Designed a low-interference sting mount in SolidWorks and fabricated the wing section in matte PETG with internal carbon-rod stiffening. Logged dual load-cell channels into MATLAB to compare experimental Cl/Cd curves against XFLR5 predictions.',
      stack: 'SolidWorks · XFLR5 · MATLAB · Strain-Gauge DAQ',
    },
    avionics: {
      kicker: 'MISSION 03 · EMBEDDED AVIONICS',
      title: 'Barometric Flight Data Recorder',
      summary: 'Lightweight flight telemetry logger built to record launch acceleration, barometric altitude, and apogee events at 100 Hz.',
      metrics: [
        ['SAMPLE RATE', '100 Hz'],
        ['ALT RESOLUTION', '±0.15 m'],
        ['MCU PLATFORM', 'STM32F4'],
      ],
      approach: 'Interfaced a BMP390 pressure sensor and 6-axis IMU over SPI with a 1D Kalman filter in C++ to reject transonic pressure spikes near apogee, writing flight logs to onboard flash for post-flight Python visualization.',
      stack: 'C++ · STM32 · BMP390 · Python Telemetry',
    },
    nozzle: {
      kicker: 'MISSION 04 · PROPULSION STRUCTURES',
      title: 'De Laval Convergent-Divergent Nozzle Study',
      summary: 'Parametric bell-nozzle geometry and 1D isentropic expansion analysis exploring supersonic exhaust efficiency and throat thermal margins.',
      metrics: [
        ['TARGET EXIT', 'Mach 2.4'],
        ['AREA RATIO', '2.40 : 1'],
        ['CHAMBER PRESS', '3.2 MPa'],
      ],
      approach: 'Authored a MATLAB isentropic area-Mach solver to generate contour coordinates, imported the spline profile into SolidWorks, and ran baseline static structural and thermal boundary studies in ANSYS.',
      stack: 'MATLAB · SolidWorks · ANSYS FEA · Compressible Flow',
    },
  };

  const dialog = document.getElementById('mission-dialog');
  const dialogKicker = document.getElementById('dialog-kicker');
  const dialogTitle = document.getElementById('dialog-title');
  const dialogSummary = document.getElementById('dialog-summary');
  const dialogMetrics = document.getElementById('dialog-metrics');
  const dialogApproach = document.getElementById('dialog-approach');
  const dialogStack = document.getElementById('dialog-stack');
  const dialogClose = document.getElementById('dialog-close');
  const dialogDone = document.getElementById('dialog-done');

  function openMissionDialog(key) {
    const data = missionData[key];
    if (!data || !dialog) return;

    dialogKicker.textContent = data.kicker;
    dialogTitle.textContent = data.title;
    dialogSummary.textContent = data.summary;
    dialogApproach.textContent = data.approach;
    dialogStack.textContent = data.stack;

    dialogMetrics.innerHTML = data.metrics
      .map(
        ([label, val]) =>
          `<div class="d-metric"><span class="d-metric-label">${label}</span><span class="d-metric-val">${val}</span></div>`
      )
      .join('');

    dialog.showModal();
  }

  document.querySelectorAll('[data-open-mission]').forEach((btn) => {
    btn.addEventListener('click', () => openMissionDialog(btn.dataset.openMission));
  });

  if (dialog) {
    dialogClose?.addEventListener('click', () => dialog.close());
    dialogDone?.addEventListener('click', () => dialog.close());
    // Light-dismiss when clicking backdrop outside dialog shell
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
  }

  /* ------------------------------------------------------------------------
     6. Copy Email Interaction
     ------------------------------------------------------------------------ */
  const copyBtn = document.getElementById('copy-email-btn');
  const copyLabel = document.getElementById('copy-email-label');
  if (copyBtn && copyLabel) {
    copyBtn.addEventListener('click', async () => {
      const email = copyBtn.dataset.email || '';
      try {
        await navigator.clipboard.writeText(email);
        copyLabel.textContent = 'Copied to Clipboard';
        setTimeout(() => {
          copyLabel.textContent = 'Copy Address';
        }, 2200);
      } catch {
        copyLabel.textContent = email;
      }
    });
  }
})();
