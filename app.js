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
  const layerStratosphere = document.getElementById('layer-stratosphere');
  const layerAurora = document.getElementById('layer-aurora');
  const layerBeyond = document.getElementById('layer-beyond');
  const solarGlare = document.getElementById('solar-glare');
  const starfieldWrap = document.getElementById('starfield-wrap');

  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const waypoints = Array.from(document.querySelectorAll('.waypoint'));
  const sections = Array.from(document.querySelectorAll('.altitude-section'));

  /* ------------------------------------------------------------------------
     1. Non-linear Atmospheric Altitude Curve (0 km → 35,786 km Geosynchronous Orbit)
     ------------------------------------------------------------------------ */
  function computeAltitudeKm(progress) {
    // 0% -> 0 km, 25% -> 12.4 km (Troposphere), 50% -> 48 km (Stratosphere),
    // 75% -> 100 km (Thermosphere), 100% -> 35,786 km (Beyond / Geosynchronous Orbit)
    const stops = [
      [0.0, 0.0],
      [0.25, 12.4],
      [0.5, 48.0],
      [0.75, 100.0],
      [1.0, 35786.0],
    ];
    const p = Math.max(0, Math.min(1, progress));
    for (let i = 0; i < stops.length - 1; i++) {
      const [p0, a0] = stops[i];
      const [p1, a1] = stops[i + 1];
      if (p >= p0 && p <= p1) {
        const t = (p - p0) / (p1 - p0);
        // Smooth ease-in curve on the final leg to GEO so 100 km -> 35,786 km feels orbital
        const eased = i === 3 ? t * t : t;
        return a0 + (a1 - a0) * eased;
      }
    }
    return 35786.0;
  }

  function formatAltitude(km) {
    if (km < 10) return `${km.toFixed(2)} km`;
    if (km < 100) return `${km.toFixed(1)} km`;
    return `${Math.round(km).toLocaleString('en-US')} km`;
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

      // Meadow fades out completely by 18% (well before Profile at 25%)
      const meadowOp = Math.max(0, Math.min(1, 1 - progress / 0.18));
      layerMeadow.style.opacity = meadowOp.toFixed(3);
      layerMeadow.style.transform = `translate3d(0, ${(progress * 45).toFixed(2)}vh, 0) scale(${(1.02 + progress * 0.2).toFixed(3)})`;

      // Troposphere clouds peak 23%, fade out by 50%
      let cloudsOp = 0;
      if (progress > 0.1 && progress < 0.5) {
        if (progress < 0.23) cloudsOp = ((progress - 0.1) / 0.13) * 0.94;
        else cloudsOp = Math.max(0, 0.94 * (1 - (progress - 0.23) / 0.27));
      }
      layerClouds.style.opacity = cloudsOp.toFixed(3);
      layerClouds.style.transform = `translate3d(0, ${(8 - progress * 24).toFixed(2)}vh, 0) scale(1.04)`;

      // Stratosphere thinner clouds peak 48%, fade out by 74%
      if (layerStratosphere) {
        let stratoOp = 0;
        if (progress > 0.32 && progress < 0.74) {
          if (progress < 0.48) stratoOp = ((progress - 0.32) / 0.16) * 0.88;
          else stratoOp = Math.max(0, 0.88 * (1 - (progress - 0.48) / 0.26));
        }
        layerStratosphere.style.opacity = stratoOp.toFixed(3);
        layerStratosphere.style.transform = `translate3d(0, ${(6 - progress * 16).toFixed(2)}vh, 0) scale(1.03)`;
      }

      // Thermosphere aurora peaks around 74%, fades out for Beyond GEO Earth
      let auroraOp = 0;
      if (progress > 0.58 && progress < 0.95) {
        if (progress < 0.74) auroraOp = ((progress - 0.58) / 0.16) * 0.96;
        else auroraOp = Math.max(0, 0.96 * (1 - (progress - 0.74) / 0.21));
      }
      layerAurora.style.opacity = auroraOp.toFixed(3);
      layerAurora.style.transform = `translate3d(0, ${(10 - progress * 18).toFixed(2)}vh, 0) scale(1.02)`;

      // Beyond: Geosynchronous Earth fades in 78% -> 95%
      if (layerBeyond) {
        const beyondOp = progress < 0.78 ? 0 : Math.min(1, (progress - 0.78) / 0.17);
        layerBeyond.style.opacity = beyondOp.toFixed(3);
        layerBeyond.style.transform = `translate3d(0, ${(5 * (1 - beyondOp)).toFixed(2)}vh, 0) scale(${(1.07 - 0.07 * beyondOp).toFixed(3)})`;
      }

      // Solar Lens Glare sweep (intensifies Troposphere -> Stratosphere, dims in Thermosphere)
      if (solarGlare) {
        let glareOp = 0;
        if (progress > 0.14 && progress <= 0.48) {
          glareOp = ((progress - 0.14) / 0.34) * 0.92;
        } else if (progress > 0.48 && progress <= 0.76) {
          glareOp = 0.92 - ((progress - 0.48) / 0.28) * 0.68;
        } else if (progress > 0.76) {
          glareOp = Math.max(0.14, 0.24 - ((progress - 0.76) / 0.24) * 0.1);
        }
        const gx = -10 + progress * 78;
        const gy = -8 + progress * 28;
        solarGlare.style.opacity = glareOp.toFixed(3);
        solarGlare.style.transform = `translate3d(${gx.toFixed(1)}vw, ${gy.toFixed(1)}vh, 0)`;
      }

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
     5. Dynamic Content Hydration from /api/content (or data/content.json)
        Enables instant updates from Ground Control without touching HTML.
     ------------------------------------------------------------------------ */
  let missionData = {
    openrocket: {
      kicker: 'MISSION 01 · PROPULSION & AIRFRAME',
      title: 'OpenRocket Dual-Deploy Airframe',
      summary: 'High-power model rocket airframe study engineered for predictable transonic drag behavior and reliable dual-event parachute recovery.',
      metrics: [
        { label: 'SIMULATED APOGEE', value: '1,420 m' },
        { label: 'STABILITY MARGIN', value: '1.82 cal' },
        { label: 'MAX VELOCITY', value: 'Mach 0.78' },
      ],
      approach: 'Modeled nose-cone fineness ratio, fin flutter bounds, and avionics bay coupler tolerances in SolidWorks, then iterated motor thrust curves and wind-drift envelopes in OpenRocket to keep landing dispersion tight.',
      stack: 'OpenRocket · SolidWorks · Fiberglass Composites · Recovery Systems',
    },
    windtunnel: {
      kicker: 'MISSION 02 · SUBSONIC AERODYNAMICS',
      title: 'Subsonic NACA 2412 Wind-Tunnel Rig',
      summary: 'Modular airfoil test mount engineered to capture clean lift and drag polars in a desktop/university subsonic wind tunnel.',
      metrics: [
        { label: 'TEST AIRSPEED', value: '25 m/s' },
        { label: 'AOA SWEEP', value: '−4° to +16°' },
        { label: 'AIRFOIL PROFILE', value: 'NACA 2412' },
      ],
      approach: 'Designed a low-interference sting mount in SolidWorks and fabricated the wing section in matte PETG with internal carbon-rod stiffening. Logged dual load-cell channels into MATLAB to compare experimental Cl/Cd curves against XFLR5 predictions.',
      stack: 'SolidWorks · XFLR5 · MATLAB · Strain-Gauge DAQ',
    },
    avionics: {
      kicker: 'MISSION 03 · EMBEDDED AVIONICS',
      title: 'Barometric Flight Data Recorder',
      summary: 'Lightweight flight telemetry logger built to record launch acceleration, barometric altitude, and apogee events at 100 Hz.',
      metrics: [
        { label: 'SAMPLE RATE', value: '100 Hz' },
        { label: 'ALT RESOLUTION', value: '±0.15 m' },
        { label: 'MCU PLATFORM', value: 'STM32F4' },
      ],
      approach: 'Interfaced a BMP390 pressure sensor and 6-axis IMU over SPI with a 1D Kalman filter in C++ to reject transonic pressure spikes near apogee, writing flight logs to onboard flash for post-flight Python visualization.',
      stack: 'C++ · STM32 · BMP390 · Python Telemetry',
    },
    nozzle: {
      kicker: 'MISSION 04 · PROPULSION STRUCTURES',
      title: 'De Laval Convergent-Divergent Nozzle Study',
      summary: 'Parametric bell-nozzle geometry and 1D isentropic expansion analysis exploring supersonic exhaust efficiency and throat thermal margins.',
      metrics: [
        { label: 'TARGET EXIT', value: 'Mach 2.4' },
        { label: 'AREA RATIO', value: '2.40 : 1' },
        { label: 'CHAMBER PRESS', value: '3.2 MPa' },
      ],
      approach: 'Authored a MATLAB isentropic area-Mach solver to generate contour coordinates, imported the spline profile into SolidWorks, and ran baseline static structural and thermal boundary studies in ANSYS.',
      stack: 'MATLAB · SolidWorks · ANSYS FEA · Compressible Flow',
    },
  };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function hydratePortfolio(data) {
    if (!data || typeof data !== 'object') return;

    // 01 · Hero
    if (data.hero) {
      const h = data.hero;
      const kickerSpan = document.querySelector('.hero-kicker span:last-child');
      if (kickerSpan && h.kicker) kickerSpan.textContent = h.kicker;

      const titleEl = document.querySelector('.hero-title');
      if (titleEl && Array.isArray(h.titleLines) && h.titleLines.length) {
        titleEl.replaceChildren(...h.titleLines.map((line) => el('span', 'title-line', line)));
      }

      const subEl = document.querySelector('.hero-subtitle');
      if (subEl && h.subtitle) subEl.textContent = h.subtitle;

      const primaryBtnText = document.querySelector('.hero-actions .btn-primary span');
      if (primaryBtnText && h.primaryCta) primaryBtnText.textContent = h.primaryCta;

      const secondaryBtnText = document.querySelector('.hero-actions .btn-glass span');
      if (secondaryBtnText && h.secondaryCta) secondaryBtnText.textContent = h.secondaryCta;

      const bar = document.querySelector('.hero-telemetry-bar');
      if (bar && Array.isArray(h.telemetry) && h.telemetry.length) {
        bar.style.gridTemplateColumns = `repeat(${Math.min(4, Math.max(1, h.telemetry.length))}, 1fr)`;
        bar.replaceChildren(
          ...h.telemetry.map((item) => {
            const wrap = el('div', 'telemetry-item');
            wrap.appendChild(el('span', 't-label', item.label || ''));
            const valEl = el('span', item.accent ? 't-val t-accent' : 't-val', item.value || '');
            if (item.isLiveAltitude) valEl.id = 'hero-alt-readout';
            wrap.appendChild(valEl);
            return wrap;
          })
        );
      }
    }

    // 02 · Profile
    if (data.profile) {
      const p = data.profile;
      const sec = document.getElementById('profile');
      if (sec) {
        const eyebrow = sec.querySelector('.eyebrow');
        const title = sec.querySelector('.section-title');
        const lead = sec.querySelector('.lead-copy');
        const body = sec.querySelector('.body-copy');
        if (eyebrow && p.eyebrow) eyebrow.textContent = p.eyebrow;
        if (title && p.title) title.textContent = p.title;
        if (lead && p.leadCopy) lead.textContent = p.leadCopy;
        if (body && p.bodyCopy) body.textContent = p.bodyCopy;

        const hlWrap = sec.querySelector('.profile-highlights');
        if (hlWrap && Array.isArray(p.highlights)) {
          hlWrap.replaceChildren(
            ...p.highlights.map((item) => {
              const box = el('div', 'highlight-stat');
              box.appendChild(el('span', 'stat-num', item.num || ''));
              box.appendChild(el('span', 'stat-label', item.label || ''));
              return box;
            })
          );
        }

        const code = sec.querySelector('.dossier-code');
        const chip = sec.querySelector('.status-chip');
        if (code && p.dossierCode) code.textContent = p.dossierCode;
        if (chip && p.statusChip) chip.textContent = p.statusChip;

        const specList = sec.querySelector('.spec-list');
        if (specList && Array.isArray(p.specs)) {
          specList.replaceChildren(
            ...p.specs.map((row) => {
              const r = el('div', 'spec-row');
              r.appendChild(el('dt', '', row.label || ''));
              r.appendChild(el('dd', '', row.value || ''));
              return r;
            })
          );
        }
      }
    }

    // 03 · Missions
    if (data.missions) {
      const m = data.missions;
      const sec = document.getElementById('missions');
      if (sec) {
        const eyebrow = sec.querySelector('.eyebrow');
        const title = sec.querySelector('.section-title');
        const lead = sec.querySelector('.section-lead');
        if (eyebrow && m.eyebrow) eyebrow.textContent = m.eyebrow;
        if (title && m.title) title.textContent = m.title;
        if (lead && m.lead) lead.textContent = m.lead;

        const grid = sec.querySelector('.missions-grid');
        if (grid && Array.isArray(m.items)) {
          const nextMap = {};
          const cards = m.items.map((item, idx) => {
            const id = item.id || `mission-${idx + 1}`;
            nextMap[id] = item;

            const card = el('article', 'mission-card glass-panel');
            card.dataset.mission = id;

            const top = el('div', 'mission-top');
            top.appendChild(el('span', 'mission-id', item.code || item.kicker || `MISSION 0${idx + 1}`));
            top.appendChild(el('span', 'mission-metric', item.metric || ''));
            card.appendChild(top);

            card.appendChild(el('h3', 'mission-title', item.title || ''));
            card.appendChild(el('p', 'mission-desc', item.desc || ''));

            const foot = el('div', 'mission-footer');
            foot.appendChild(el('span', 'mission-tags', item.tags || ''));
            const btn = el('button', 'mission-btn', 'Inspect Brief →');
            btn.type = 'button';
            btn.dataset.openMission = id;
            btn.addEventListener('click', () => openMissionDialog(id));
            foot.appendChild(btn);
            card.appendChild(foot);

            return card;
          });
          missionData = nextMap;
          grid.replaceChildren(...cards);
        }
      }
    }

    // 04 · Flight Envelope & Stack
    if (data.envelope) {
      const e = data.envelope;
      const sec = document.getElementById('envelope');
      if (sec) {
        const eyebrow = sec.querySelector('.eyebrow');
        const title = sec.querySelector('.section-title');
        const lead = sec.querySelector('.section-lead');
        if (eyebrow && e.eyebrow) eyebrow.textContent = e.eyebrow;
        if (title && e.title) title.textContent = e.title;
        if (lead && e.lead) lead.textContent = e.lead;

        const grid = sec.querySelector('.envelope-grid');
        if (grid && Array.isArray(e.stacks)) {
          grid.replaceChildren(
            ...e.stacks.map((group) => {
              const card = el('div', 'glass-panel stack-card');
              card.appendChild(el('span', 'stack-index', group.index || ''));
              card.appendChild(el('h3', 'stack-title', group.title || ''));
              const ul = el('ul', 'stack-list');
              (group.items || []).forEach((sk) => {
                const li = el('li');
                li.appendChild(el('span', '', sk.name || ''));
                li.appendChild(el('span', 'lvl', sk.level || ''));
                ul.appendChild(li);
              });
              card.appendChild(ul);
              return card;
            })
          );
        }

        const traj = sec.querySelector('.trajectory-strip');
        if (traj && Array.isArray(e.trajectory)) {
          traj.replaceChildren(
            ...e.trajectory.map((node) => {
              const wrap = el('div', 'traj-node');
              wrap.appendChild(el('span', 'traj-year', node.year || ''));
              wrap.appendChild(el('span', 'traj-title', node.title || ''));
              wrap.appendChild(el('span', 'traj-sub', node.sub || ''));
              return wrap;
            })
          );
        }
      }
    }

    // 05 · Downlink
    if (data.downlink) {
      const d = data.downlink;
      const sec = document.getElementById('downlink');
      if (sec) {
        const eyebrow = sec.querySelector('.eyebrow');
        const title = sec.querySelector('.downlink-title');
        const sub = sec.querySelector('.downlink-sub');
        if (eyebrow && d.eyebrow) eyebrow.textContent = d.eyebrow;
        if (title && d.title) title.textContent = d.title;
        if (sub && d.sub) sub.textContent = d.sub;

        const actions = sec.querySelector('.downlink-actions');
        if (actions) {
          const email = d.email || 'oscar.beckett@qut.example';
          const mailLink = el('a', 'btn btn-primary');
          mailLink.href = `mailto:${email}`;
          mailLink.appendChild(el('span', '', 'Transmit Email'));

          const copyBtnNew = el('button', 'btn btn-glass');
          copyBtnNew.type = 'button';
          copyBtnNew.id = 'copy-email-btn';
          copyBtnNew.dataset.email = email;
          const copyLabelNew = el('span', '', 'Copy Address');
          copyLabelNew.id = 'copy-email-label';
          copyBtnNew.appendChild(copyLabelNew);
          copyBtnNew.addEventListener('click', () => handleCopyEmail(copyBtnNew, copyLabelNew));

          const extLinks = (d.links || []).map((lnk) => {
            const a = el('a', 'btn btn-glass');
            a.href = lnk.url || '#';
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            a.appendChild(el('span', '', lnk.label || 'Link'));
            return a;
          });

          actions.replaceChildren(mailLink, copyBtnNew, ...extLinks);
        }

        const footerMeta = document.getElementById('footer-meta');
        if (footerMeta && Array.isArray(d.footerMeta)) {
          footerMeta.replaceChildren(...d.footerMeta.map((line) => el('span', '', line)));
        }
      }
    }
  }

  async function loadDynamicContent() {
    try {
      const apiRes = await fetch('/api/content', { cache: 'no-store' });
      if (apiRes.ok) {
        const payload = await apiRes.json();
        if (payload?.content) {
          hydratePortfolio(payload.content);
          return;
        }
      }
    } catch {
      // Static local preview fallback
    }

    try {
      const localRes = await fetch('data/content.json', { cache: 'no-store' });
      if (localRes.ok) {
        const content = await localRes.json();
        hydratePortfolio(content);
      }
    } catch {
      // Keep built-in HTML fallback
    }
  }

  /* ------------------------------------------------------------------------
     6. Interactive Mission Dossier Modal (<dialog> with light-dismiss)
     ------------------------------------------------------------------------ */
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

    dialogKicker.textContent = data.kicker || data.code || 'MISSION BRIEF';
    dialogTitle.textContent = data.title || '';
    dialogSummary.textContent = data.summary || data.desc || '';
    dialogApproach.textContent = data.approach || '';
    dialogStack.textContent = data.stack || data.tags || '';

    const metricsArr = Array.isArray(data.metrics) ? data.metrics : [];
    dialogMetrics.replaceChildren(
      ...metricsArr.map((item) => {
        const label = Array.isArray(item) ? item[0] : item.label;
        const val = Array.isArray(item) ? item[1] : item.value;
        const box = el('div', 'd-metric');
        box.appendChild(el('span', 'd-metric-label', label || ''));
        box.appendChild(el('span', 'd-metric-val', val || ''));
        return box;
      })
    );

    dialog.showModal();
  }

  document.querySelectorAll('[data-open-mission]').forEach((btn) => {
    btn.addEventListener('click', () => openMissionDialog(btn.dataset.openMission));
  });

  if (dialog) {
    dialogClose?.addEventListener('click', () => dialog.close());
    dialogDone?.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
  }

  /* ------------------------------------------------------------------------
     7. Copy Email Interaction
     ------------------------------------------------------------------------ */
  async function handleCopyEmail(btn, labelEl) {
    const email = btn.dataset.email || '';
    try {
      await navigator.clipboard.writeText(email);
      labelEl.textContent = 'Copied to Clipboard';
      setTimeout(() => {
        labelEl.textContent = 'Copy Address';
      }, 2200);
    } catch {
      labelEl.textContent = email;
    }
  }

  const copyBtn = document.getElementById('copy-email-btn');
  const copyLabel = document.getElementById('copy-email-label');
  if (copyBtn && copyLabel) {
    copyBtn.addEventListener('click', () => handleCopyEmail(copyBtn, copyLabel));
  }

  loadDynamicContent();
})();
