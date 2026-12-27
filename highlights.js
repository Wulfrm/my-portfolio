/* ==========================================================================
   TAKEOFF — Parametric Hero Highlights Carousel (Interactive 3D & Images)
   Supports .glb/.gltf via lazy-loaded <model-viewer>, built-in interactive
   drag-to-orbit aerospace 3D CAD meshes, and project images with per-item
   focus duration overrides.
   ========================================================================== */

(() => {
  'use strict';

  const DEFAULT_CONFIG = {
    enabled: true,
    label: 'HIGHLIGHTS',
    widthPx: 460,
    heightPx: 320,
    cycleSeconds: 6,
    transitionMs: 450,
    autoCycle: true,
    items: [
      {
        id: 'hl-payload',
        type: 'model',
        src: 'preset:payload',
        title: 'Project Ninox — Payload Bay',
        caption: 'Interactive 3D CAD concept · Drag to orbit',
        durationOverrideSec: 9,
        fit: 'contain',
      },
      {
        id: 'hl-nozzle',
        type: 'model',
        src: 'preset:nozzle',
        title: 'De Laval Bell Nozzle',
        caption: 'Supersonic expansion contour · Drag to orbit',
        durationOverrideSec: null,
        fit: 'contain',
      },
      {
        id: 'hl-airframe',
        type: 'model',
        src: 'preset:airframe',
        title: 'Dual-Deploy Airframe',
        caption: 'Fin-can & coupler study · Drag to orbit',
        durationOverrideSec: null,
        fit: 'contain',
      },
    ],
  };

  function clamp(val, min, max, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  /* ------------------------------------------------------------------------
     Lazy-load <model-viewer> only when an external .glb/.gltf item is used
     ------------------------------------------------------------------------ */
  let modelViewerRequested = false;
  function ensureModelViewer() {
    if (modelViewerRequested || customElements.get('model-viewer')) return;
    modelViewerRequested = true;
    const script = document.createElement('script');
    script.type = 'module';
    script.src = 'https://ajax.googleapis.com/ajax/libs/model-viewer/4.0.0/model-viewer.min.js';
    document.head.appendChild(script);
  }

  /* ------------------------------------------------------------------------
     Lightweight Zero-Dependency Aerospace 3D CAD Mesh Engine
     ------------------------------------------------------------------------ */
  function createLathe(profile, segments = 20, capBottom = false, capTop = false) {
    const verts = [];
    const faces = [];
    const rings = profile.length;

    for (let i = 0; i < rings; i++) {
      const [r, y] = profile[i];
      for (let s = 0; s < segments; s++) {
        const a = (s / segments) * Math.PI * 2;
        verts.push([Math.cos(a) * r, y, Math.sin(a) * r]);
      }
    }

    for (let i = 0; i < rings - 1; i++) {
      for (let s = 0; s < segments; s++) {
        const next = (s + 1) % segments;
        const a = i * segments + s;
        const b = i * segments + next;
        const c = (i + 1) * segments + next;
        const d = (i + 1) * segments + s;
        faces.push({ idx: [a, b, c, d], tint: i % 2 === 0 ? 'hull' : 'band' });
      }
    }

    if (capBottom && profile[0][0] > 0.01) {
      const cIdx = verts.length;
      verts.push([0, profile[0][1], 0]);
      for (let s = 0; s < segments; s++) {
        const next = (s + 1) % segments;
        faces.push({ idx: [cIdx, next, s], tint: 'cap' });
      }
    }

    if (capTop && profile[rings - 1][0] > 0.01) {
      const topStart = (rings - 1) * segments;
      const cIdx = verts.length;
      verts.push([0, profile[rings - 1][1], 0]);
      for (let s = 0; s < segments; s++) {
        const next = (s + 1) % segments;
        faces.push({ idx: [cIdx, topStart + s, topStart + next], tint: 'cap' });
      }
    }

    return { verts, faces };
  }

  function addBox(target, cx, cy, cz, sx, sy, sz, tint = 'accent') {
    const base = target.verts.length;
    const hx = sx / 2;
    const hy = sy / 2;
    const hz = sz / 2;
    const pts = [
      [cx - hx, cy - hy, cz - hz],
      [cx + hx, cy - hy, cz - hz],
      [cx + hx, cy + hy, cz - hz],
      [cx - hx, cy + hy, cz - hz],
      [cx - hx, cy - hy, cz + hz],
      [cx + hx, cy - hy, cz + hz],
      [cx + hx, cy + hy, cz + hz],
      [cx - hx, cy + hy, cz + hz],
    ];
    target.verts.push(...pts);
    const quads = [
      [0, 3, 2, 1],
      [4, 5, 6, 7],
      [0, 1, 5, 4],
      [2, 3, 7, 6],
      [0, 4, 7, 3],
      [1, 2, 6, 5],
    ];
    quads.forEach((q) => {
      target.faces.push({ idx: q.map((k) => base + k), tint });
    });
  }

  function buildPresetMesh(preset) {
    if (preset === 'preset:nozzle') {
      const mesh = createLathe(
        [
          [0.52, 0.92],
          [0.58, 0.84],
          [0.5, 0.68],
          [0.36, 0.48],
          [0.26, 0.28], // throat
          [0.32, 0.12],
          [0.48, -0.14],
          [0.64, -0.44],
          [0.74, -0.74],
          [0.78, -0.92],
        ],
        22,
        false,
        false
      );
      // Throat flange & reinforcement ribs
      const flange = createLathe(
        [
          [0.28, 0.34],
          [0.42, 0.34],
          [0.42, 0.22],
          [0.28, 0.22],
        ],
        18,
        false,
        false
      );
      const offset = mesh.verts.length;
      mesh.verts.push(...flange.verts);
      flange.faces.forEach((f) => {
        mesh.faces.push({ idx: f.idx.map((k) => k + offset), tint: 'accent' });
      });
      return mesh;
    }

    if (preset === 'preset:airframe') {
      const mesh = createLathe(
        [
          [0.01, 1.24],
          [0.09, 1.06],
          [0.18, 0.86],
          [0.24, 0.64],
          [0.26, 0.42],
          [0.26, -0.35],
          [0.28, -0.38],
          [0.28, -0.48],
          [0.26, -0.52],
          [0.26, -1.04],
          [0.21, -1.16],
        ],
        18,
        true,
        false
      );
      // 4 swept trapezoidal fins
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2;
        const c = Math.cos(ang);
        const s = Math.sin(ang);
        const px = -s * 0.028;
        const pz = c * 0.028;
        const base = mesh.verts.length;
        const rIn = 0.25;
        const rOut = 0.66;
        const pts = [
          [c * rIn + px, -0.52, s * rIn + pz],
          [c * rOut + px * 0.6, -0.96, s * rOut + pz * 0.6],
          [c * rOut + px * 0.6, -1.12, s * rOut + pz * 0.6],
          [c * rIn + px, -1.04, s * rIn + pz],
          [c * rIn - px, -0.52, s * rIn - pz],
          [c * rOut - px * 0.6, -0.96, s * rOut - pz * 0.6],
          [c * rOut - px * 0.6, -1.12, s * rOut - pz * 0.6],
          [c * rIn - px, -1.04, s * rIn - pz],
        ];
        mesh.verts.push(...pts);
        mesh.faces.push({ idx: [base, base + 1, base + 2, base + 3], tint: 'accent' });
        mesh.faces.push({ idx: [base + 4, base + 7, base + 6, base + 5], tint: 'accent' });
        mesh.faces.push({ idx: [base, base + 4, base + 5, base + 1], tint: 'band' });
        mesh.faces.push({ idx: [base + 1, base + 5, base + 6, base + 2], tint: 'band' });
        mesh.faces.push({ idx: [base + 3, base + 2, base + 6, base + 7], tint: 'band' });
      }
      return mesh;
    }

    // Default: preset:payload (Project Ninox Payload Bay + bulkhead rings + mounting lugs)
    const mesh = createLathe(
      [
        [0.44, 0.78],
        [0.54, 0.78],
        [0.54, 0.62],
        [0.48, 0.62],
        [0.48, 0.14],
        [0.55, 0.14],
        [0.55, -0.02],
        [0.48, -0.02],
        [0.48, -0.54],
        [0.54, -0.54],
        [0.54, -0.74],
        [0.44, -0.74],
      ],
      20,
      true,
      true
    );
    // 4 radial mounting lugs
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      addBox(mesh, Math.cos(a) * 0.56, 0.06, Math.sin(a) * 0.56, 0.16, 0.22, 0.16, 'accent');
    }
    // Top avionics sensor dome
    addBox(mesh, 0, 0.85, 0, 0.36, 0.14, 0.36, 'accent');
    return mesh;
  }

  function createCadViewer(preset, label, onDragChange) {
    const canvas = document.createElement('canvas');
    canvas.className = 'hl-3d-canvas';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', `${label} — interactive 3D CAD model`);

    const ctx = canvas.getContext('2d');
    const mesh = buildPresetMesh(preset);
    const isMobilePerf = window.matchMedia('(max-width: 720px), (pointer: coarse)').matches;

    let yaw = 0.55;
    let pitch = preset === 'preset:nozzle' ? 0.34 : 0.28;
    let velYaw = 0;
    let velPitch = 0;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let width = 320;
    let height = 220;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = isMobilePerf ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    canvas.addEventListener('pointerdown', (e) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      velYaw = 0;
      velPitch = 0;
      canvas.setPointerCapture?.(e.pointerId);
      onDragChange?.(true);
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      yaw += dx * 0.011;
      pitch = Math.max(-1.25, Math.min(1.25, pitch + dy * 0.009));
      velYaw = dx * 0.004;
      velPitch = dy * 0.002;
    });

    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      onDragChange?.(false);
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('pointerleave', endDrag);

    function render(dtSec, autoRotate) {
      if (!ctx) return;
      if (!canvas.width || !canvas.height) resize();
      if (!width || !height) return;

      if (!dragging) {
        if (Math.abs(velYaw) > 0.0002 || Math.abs(velPitch) > 0.0002) {
          yaw += velYaw;
          pitch = Math.max(-1.25, Math.min(1.25, pitch + velPitch));
          velYaw *= 0.92;
          velPitch *= 0.92;
        } else if (autoRotate) {
          yaw += dtSec * 0.52;
        }
      }

      ctx.clearRect(0, 0, width, height);

      // Subtle CAD reference ellipse beneath model
      const cx = width * 0.5;
      const cy = height * 0.52;
      const scale = Math.min(width, height) * 0.32;

      ctx.save();
      ctx.strokeStyle = 'rgba(180, 232, 255, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(cx, cy + scale * 1.02, scale * 1.08, scale * 0.22, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const cyaw = Math.cos(yaw);
      const syaw = Math.sin(yaw);
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);

      const transformed = mesh.verts.map(([vx, vy, vz]) => {
        const x1 = vx * cyaw + vz * syaw;
        const z1 = -vx * syaw + vz * cyaw;
        const y2 = vy * cp - z1 * sp;
        const z2 = vy * sp + z1 * cp;
        const persp = 4.2 / (4.2 - z2);
        return {
          x: x1,
          y: y2,
          z: z2,
          sx: cx + x1 * scale * persp,
          sy: cy - y2 * scale * persp,
        };
      });

      const light = [0.42, 0.68, 0.6];
      const lMag = Math.hypot(light[0], light[1], light[2]);
      const lx = light[0] / lMag;
      const ly = light[1] / lMag;
      const lz = light[2] / lMag;

      const drawList = [];
      for (const face of mesh.faces) {
        const p0 = transformed[face.idx[0]];
        const p1 = transformed[face.idx[1]];
        const p2 = transformed[face.idx[2]];

        const ax = p1.x - p0.x;
        const ay = p1.y - p0.y;
        const az = p1.z - p0.z;
        const bx = p2.x - p0.x;
        const by = p2.y - p0.y;
        const bz = p2.z - p0.z;

        const nx = ay * bz - az * by;
        const ny = az * bx - ax * bz;
        const nz = ax * by - ay * bx;
        const nMag = Math.hypot(nx, ny, nz) || 1;

        const depth = face.idx.reduce((acc, idx) => acc + transformed[idx].z, 0) / face.idx.length;
        const dot = (nx * lx + ny * ly + nz * lz) / nMag;
        const shade = Math.max(0.18, Math.min(1, 0.28 + Math.abs(dot) * 0.72));

        drawList.push({ idx: face.idx, tint: face.tint, depth, shade });
      }

      drawList.sort((a, b) => a.depth - b.depth);

      for (const f of drawList) {
        ctx.beginPath();
        f.idx.forEach((vi, i) => {
          const pt = transformed[vi];
          if (i === 0) ctx.moveTo(pt.sx, pt.sy);
          else ctx.lineTo(pt.sx, pt.sy);
        });
        ctx.closePath();

        if (f.tint === 'accent') {
          ctx.fillStyle = `rgba(44, 230, 165, ${(0.18 + f.shade * 0.34).toFixed(2)})`;
          ctx.strokeStyle = `rgba(170, 255, 224, ${(0.42 + f.shade * 0.42).toFixed(2)})`;
        } else if (f.tint === 'band') {
          ctx.fillStyle = `rgba(16, 48, 86, ${(0.42 + f.shade * 0.34).toFixed(2)})`;
          ctx.strokeStyle = `rgba(128, 214, 255, ${(0.35 + f.shade * 0.35).toFixed(2)})`;
        } else if (f.tint === 'cap') {
          ctx.fillStyle = `rgba(8, 26, 52, ${(0.52 + f.shade * 0.28).toFixed(2)})`;
          ctx.strokeStyle = 'rgba(175, 228, 255, 0.45)';
        } else {
          ctx.fillStyle = `rgba(218, 240, 255, ${(0.12 + f.shade * 0.26).toFixed(2)})`;
          ctx.strokeStyle = `rgba(235, 248, 255, ${(0.34 + f.shade * 0.36).toFixed(2)})`;
        }

        ctx.lineWidth = 0.85;
        ctx.fill();
        ctx.stroke();
      }
    }

    return { canvas, resize, render };
  }

  /* ------------------------------------------------------------------------
     Main Highlights Controller
     ------------------------------------------------------------------------ */
  const rootCard = document.getElementById('hero-highlights');
  const heroInner = document.querySelector('.hero-inner');
  const stageEl = document.getElementById('hl-stage');
  const kickerEl = document.getElementById('hl-kicker');
  const counterEl = document.getElementById('hl-counter');
  const modeTagEl = document.getElementById('hl-mode-tag');
  const titleEl = document.getElementById('hl-title');
  const captionEl = document.getElementById('hl-caption');
  const markersEl = document.getElementById('hl-markers');
  const progressFill = document.getElementById('hl-progress-fill');
  const prevBtn = document.getElementById('hl-prev');
  const nextBtn = document.getElementById('hl-next');
  const pauseBtn = document.getElementById('hl-pause');

  let activeConfig = DEFAULT_CONFIG;
  let slides = [];
  let cadViewers = [];
  let currentIndex = 0;
  let elapsedMs = 0;
  let lastTick = performance.now();
  let rafId = null;
  let isUserPaused = false;
  let isHovered = false;
  let isFocused = false;
  let isDraggingModel = false;
  let controlsBound = false;

  function effectiveDurationMs(item) {
    const ov = Number(item?.durationOverrideSec);
    if (Number.isFinite(ov) && ov > 0) return clamp(ov, 1, 120, 6) * 1000;
    return clamp(activeConfig.cycleSeconds, 1.5, 60, 6) * 1000;
  }

  function updatePauseButton() {
    if (!pauseBtn) return;
    pauseBtn.setAttribute('aria-pressed', String(isUserPaused));
    pauseBtn.setAttribute('aria-label', isUserPaused ? 'Resume highlights cycle' : 'Pause highlights cycle');
    pauseBtn.textContent = isUserPaused ? '▶' : '❚❚';
  }

  function renderMeta(announce = false) {
    const items = activeConfig.items || [];
    const item = items[currentIndex];
    if (!item) return;

    const total = items.length;
    const posStr = `${String(currentIndex + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
    if (counterEl) counterEl.textContent = posStr;

    const hasOverride = Number(item.durationOverrideSec) > 0;
    const secLabel = hasOverride
      ? `${Number(item.durationOverrideSec).toFixed(Number(item.durationOverrideSec) % 1 === 0 ? 0 : 1)}s`
      : '';

    if (modeTagEl) {
      const baseTag = item.type === 'model'
        ? (/^preset:/i.test(item.src || '') ? '3D CAD' : '3D MODEL')
        : 'IMAGE';
      modeTagEl.textContent = secLabel ? `${baseTag} · ${secLabel}` : baseTag;
    }

    if (titleEl) titleEl.textContent = item.title || 'Untitled Highlight';
    if (captionEl) captionEl.textContent = item.caption || '';

    slides.forEach((slide, idx) => {
      const active = idx === currentIndex;
      slide.classList.toggle('is-active', active);
      if (!active) slide.classList.remove('is-full-preview');
      slide.setAttribute('aria-hidden', String(!active));
    });

    markersEl?.querySelectorAll('.hl-marker').forEach((btn, idx) => {
      if (idx === currentIndex) btn.setAttribute('aria-current', 'true');
      else btn.removeAttribute('aria-current');
    });

    if (announce) {
      window.__announceA11y?.(`Highlight ${currentIndex + 1} of ${total}: ${item.title || ''}`);
    }
  }

  function goTo(index, { announce = false } = {}) {
    const len = activeConfig.items?.length || 0;
    if (!len) return;
    currentIndex = ((index % len) + len) % len;
    elapsedMs = 0;
    if (progressFill) progressFill.style.transform = 'scaleX(0)';
    renderMeta(announce);

    // Ensure active 3D canvas matches current box size immediately
    const activeCad = cadViewers[currentIndex];
    if (activeCad) {
      activeCad.resize();
      activeCad.render(0, false);
    }
  }

  function shouldAutoAdvance() {
    if (!activeConfig.autoCycle || isUserPaused || isHovered || isFocused || isDraggingModel) return false;
    if ((activeConfig.items?.length || 0) <= 1) return false;
    if (document.hidden || window.__isMotionReduced?.()) return false;
    const p = window.__takeoffState?.progress || 0;
    return p <= 0.16;
  }

  function tick(now) {
    const dt = Math.min(0.1, Math.max(0.001, (now - lastTick) * 0.001));
    lastTick = now;

    const p = window.__takeoffState?.progress || 0;
    const visible = rootCard && !rootCard.hidden && p <= 0.18 && !document.hidden;

    if (visible) {
      const activeCad = cadViewers[currentIndex];
      if (activeCad) {
        activeCad.render(dt, !window.__isMotionReduced?.() && !isUserPaused);
      }

      const item = activeConfig.items?.[currentIndex];
      const durMs = effectiveDurationMs(item);
      if (shouldAutoAdvance()) {
        elapsedMs += dt * 1000;
        if (elapsedMs >= durMs) {
          goTo(currentIndex + 1, { announce: false });
        }
      }
      if (progressFill) {
        const ratio = Math.max(0, Math.min(1, elapsedMs / Math.max(1, durMs)));
        progressFill.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }
    }

    rafId = window.requestAnimationFrame(tick);
  }

  function bindControlsOnce() {
    if (controlsBound || !rootCard) return;
    controlsBound = true;

    prevBtn?.addEventListener('click', () => goTo(currentIndex - 1, { announce: true }));
    nextBtn?.addEventListener('click', () => goTo(currentIndex + 1, { announce: true }));
    pauseBtn?.addEventListener('click', () => {
      isUserPaused = !isUserPaused;
      updatePauseButton();
      window.__announceA11y?.(isUserPaused ? 'Highlights paused' : 'Highlights resumed');
    });

    rootCard.addEventListener('pointerenter', () => { isHovered = true; });
    rootCard.addEventListener('pointerleave', () => { isHovered = false; });
    rootCard.addEventListener('focusin', () => { isFocused = true; });
    rootCard.addEventListener('focusout', (e) => {
      if (!rootCard.contains(e.relatedTarget)) isFocused = false;
    });

    window.addEventListener('resize', () => {
      cadViewers.forEach((v) => v?.resize());
    }, { passive: true });
  }

  function mountHighlights(rawConfig) {
    if (!rootCard || !stageEl || !markersEl) return;
    bindControlsOnce();

    const cfg = rawConfig && typeof rawConfig === 'object' ? rawConfig : DEFAULT_CONFIG;
    const items = Array.isArray(cfg.items) ? cfg.items.filter((i) => i && typeof i === 'object') : [];

    activeConfig = {
      enabled: cfg.enabled !== false,
      label: typeof cfg.label === 'string' && cfg.label.trim() ? cfg.label.trim() : 'HIGHLIGHTS',
      widthPx: clamp(cfg.widthPx, 280, 640, 460),
      heightPx: clamp(cfg.heightPx, 220, 480, 320),
      cycleSeconds: clamp(cfg.cycleSeconds, 1.5, 60, 6),
      transitionMs: clamp(cfg.transitionMs, 150, 1500, 450),
      autoCycle: cfg.autoCycle !== false,
      items,
    };

    rootCard.style.setProperty('--hl-w', `${activeConfig.widthPx}px`);
    rootCard.style.setProperty('--hl-h', `${activeConfig.heightPx}px`);
    rootCard.style.setProperty('--hl-transition', `${activeConfig.transitionMs}ms`);

    if (kickerEl) kickerEl.textContent = activeConfig.label;

    const showCard = activeConfig.enabled && items.length > 0;
    rootCard.hidden = !showCard;
    heroInner?.classList.toggle('is-highlights-hidden', !showCard);

    if (!showCard) return;

    const hasExternalModel = items.some(
      (item) => item.type === 'model' && item.src && !/^preset:/i.test(item.src.trim())
    );
    if (hasExternalModel) ensureModelViewer();

    slides = [];
    cadViewers = [];
    stageEl.replaceChildren();
    markersEl.replaceChildren();

    items.forEach((item, idx) => {
      const slide = document.createElement('div');
      slide.className = 'hl-slide';
      slide.setAttribute('role', 'group');
      slide.setAttribute('aria-roledescription', 'slide');
      slide.setAttribute('aria-label', `${idx + 1} of ${items.length}: ${item.title || 'Highlight'}`);

      let cadRef = null;
      const src = typeof item.src === 'string' ? item.src.trim() : '';

      if (item.type === 'model' && (!src || /^preset:/i.test(src))) {
        const viewer = createCadViewer(src || 'preset:payload', item.title || '3D Model', (dragging) => {
          isDraggingModel = dragging;
        });
        cadRef = viewer;
        slide.appendChild(viewer.canvas);
      } else if (item.type === 'model' && src) {
        const mv = document.createElement('model-viewer');
        mv.setAttribute('src', src);
        mv.setAttribute('alt', item.title || 'Interactive 3D project model');
        mv.setAttribute('camera-controls', '');
        if (!window.__isMotionReduced?.()) mv.setAttribute('auto-rotate', '');
        mv.setAttribute('rotation-per-second', '24deg');
        mv.setAttribute('interaction-prompt', 'none');
        mv.setAttribute('touch-action', 'pan-y');
        mv.setAttribute('shadow-intensity', '0.7');
        mv.setAttribute('exposure', '1.05');
        mv.setAttribute('environment-image', 'neutral');
        mv.setAttribute('loading', 'eager');
        mv.addEventListener('pointerdown', () => { isDraggingModel = true; });
        mv.addEventListener('pointerup', () => { isDraggingModel = false; });
        mv.addEventListener('pointercancel', () => { isDraggingModel = false; });
        slide.appendChild(mv);
      } else {
        slide.classList.add('hl-slide-image');
        const cropX = clamp(item.cropX, 0, 100, 50);
        const cropY = clamp(item.cropY, 0, 100, 50);
        const cropZoom = clamp(item.cropZoom, 1, 3, 1);
        slide.style.setProperty('--crop-x', `${cropX}%`);
        slide.style.setProperty('--crop-y', `${cropY}%`);
        slide.style.setProperty('--crop-zoom', String(cropZoom));

        const imgSrc = src || 'assets/images/clouds-troposphere.jpg';

        const croppedImg = document.createElement('img');
        croppedImg.className = 'hl-media-img hl-media-cropped';
        croppedImg.src = imgSrc;
        croppedImg.alt = item.title || 'Project highlight image';
        croppedImg.loading = 'eager';
        croppedImg.decoding = 'async';

        const fullImg = document.createElement('img');
        fullImg.className = 'hl-media-img hl-media-full';
        fullImg.src = imgSrc;
        fullImg.alt = '';
        fullImg.setAttribute('aria-hidden', 'true');
        fullImg.loading = 'eager';
        fullImg.decoding = 'async';

        slide.appendChild(croppedImg);
        slide.appendChild(fullImg);

        // Tap-to-toggle full image on touch devices where hover isn't persistent
        slide.addEventListener('click', () => {
          slide.classList.toggle('is-full-preview');
        });
      }

      stageEl.appendChild(slide);
      slides.push(slide);
      cadViewers.push(cadRef);

      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'hl-marker';
      dot.setAttribute('aria-label', `Go to highlight ${idx + 1}: ${item.title || 'Highlight'}`);
      dot.addEventListener('click', () => goTo(idx, { announce: true }));
      markersEl.appendChild(dot);
    });

    currentIndex = Math.min(currentIndex, items.length - 1);
    elapsedMs = 0;
    updatePauseButton();
    renderMeta(false);

    // Resize CAD canvases once laid out
    window.requestAnimationFrame(() => {
      cadViewers.forEach((v) => v?.resize());
      cadViewers[currentIndex]?.render(0, false);
    });

    if (!rafId) {
      lastTick = performance.now();
      rafId = window.requestAnimationFrame(tick);
    }
  }

  window.__mountHeroHighlights = mountHighlights;
  // Mount immediately with defaults so Launchpad feels instant before /api/content hydrates
  mountHighlights(DEFAULT_CONFIG);
})();
