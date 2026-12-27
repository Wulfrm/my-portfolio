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
  const ascentCue = document.getElementById('ascent-cue');

  const skyGradient = document.getElementById('sky-gradient');
  const layerMeadow = document.getElementById('layer-meadow');
  const layerClouds = document.getElementById('layer-clouds');
  const layerStratosphere = document.getElementById('layer-stratosphere');
  const layerAurora = document.getElementById('layer-aurora');
  const layerGeo = document.getElementById('layer-geo');
  const layerBeyond = document.getElementById('layer-beyond');
  const solarGlare = document.getElementById('solar-glare');
  const glareGhostArm = document.getElementById('glare-ghost-arm');
  const starfieldWrap = document.getElementById('starfield-wrap');

  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const sections = Array.from(document.querySelectorAll('.altitude-section'));

  /* ------------------------------------------------------------------------
     1. Non-linear Atmospheric & Lunar Altitude Curve (0 km → 384,400 km Moon)
     ------------------------------------------------------------------------ */
  function computeAltitudeKm(progress) {
    // 0% -> 0 km (Launchpad), 20% -> 12.4 km (Troposphere), 40% -> 48 km (Stratosphere),
    // 60% -> 100 km (Thermosphere), 80% -> 35,786 km (Temp / GEO), 100% -> 384,400 km (Beyond / Moon)
    const stops = [
      [0.0, 0.0],
      [0.2, 12.4],
      [0.4, 48.0],
      [0.6, 100.0],
      [0.8, 35786.0],
      [1.0, 384400.0],
    ];
    const p = Math.max(0, Math.min(1, progress));
    for (let i = 0; i < stops.length - 1; i++) {
      const [p0, a0] = stops[i];
      const [p1, a1] = stops[i + 1];
      if (p >= p0 && p <= p1) {
        const t = (p - p0) / (p1 - p0);
        const eased = i >= 3 ? t * t : t;
        return a0 + (a1 - a0) * eased;
      }
    }
    return 384400.0;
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
    window.__takeoffState = { progress, altKm };
    if (hudAltitude && !hudAltitude.dataset.override) hudAltitude.textContent = formattedAlt;

    // Fallback fade for "Initiate Ascent" cue when CSS scroll-timeline is unsupported
    if (!supportsScrollTimeline && ascentCue) {
      const cueOp = Math.max(0, 1 - progress / 0.045);
      ascentCue.style.opacity = cueOp.toFixed(3);
      ascentCue.style.pointerEvents = cueOp < 0.05 ? 'none' : 'auto';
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

      // Meadow fades out completely by 15% (well before Profile at 20%)
      const meadowOp = Math.max(0, Math.min(1, 1 - progress / 0.15));
      layerMeadow.style.opacity = meadowOp.toFixed(3);
      layerMeadow.style.transform = `translate3d(0, ${(progress * 45).toFixed(2)}vh, 0) scale(${(1.02 + progress * 0.2).toFixed(3)})`;

      // Troposphere clouds peak 20%, fade out by 40%
      let cloudsOp = 0;
      if (progress > 0.09 && progress < 0.4) {
        if (progress < 0.2) cloudsOp = ((progress - 0.09) / 0.11) * 0.94;
        else cloudsOp = Math.max(0, 0.94 * (1 - (progress - 0.2) / 0.2));
      }
      layerClouds.style.opacity = cloudsOp.toFixed(3);
      layerClouds.style.transform = `translate3d(0, ${(8 - progress * 24).toFixed(2)}vh, 0) scale(1.03)`;

      // Stratosphere thinner clouds peak 40%, fade out by 60%
      if (layerStratosphere) {
        let stratoOp = 0;
        if (progress > 0.28 && progress < 0.6) {
          if (progress < 0.4) stratoOp = ((progress - 0.28) / 0.12) * 0.88;
          else stratoOp = Math.max(0, 0.88 * (1 - (progress - 0.4) / 0.2));
        }
        layerStratosphere.style.opacity = stratoOp.toFixed(3);
        layerStratosphere.style.transform = `translate3d(0, ${(6 - progress * 16).toFixed(2)}vh, 0) scale(1.02)`;
      }

      // Thermosphere aurora peaks around 60%, fades out by 79%
      let auroraOp = 0;
      if (progress > 0.48 && progress < 0.79) {
        if (progress < 0.6) auroraOp = ((progress - 0.48) / 0.12) * 0.96;
        else auroraOp = Math.max(0, 0.96 * (1 - (progress - 0.6) / 0.19));
      }
      layerAurora.style.opacity = auroraOp.toFixed(3);
      layerAurora.style.transform = `translate3d(0, ${(10 - progress * 18).toFixed(2)}vh, 0) scale(1.02)`;

      // Temp: Geosynchronous Earth peaks at 80%, fades out by 96%
      if (layerGeo) {
        let geoOp = 0;
        if (progress > 0.68 && progress < 0.96) {
          if (progress < 0.8) geoOp = ((progress - 0.68) / 0.12) * 0.96;
          else geoOp = Math.max(0, 0.96 * (1 - (progress - 0.8) / 0.16));
        }
        layerGeo.style.opacity = geoOp.toFixed(3);
        layerGeo.style.transform = `translate3d(0, ${(5 * (1 - geoOp)).toFixed(2)}vh, 0) scale(1.01)`;
      }

      // Beyond: Artemis II Lunar Earthrise fades in 84% -> 95%
      if (layerBeyond) {
        const beyondOp = progress < 0.84 ? 0 : Math.min(1, (progress - 0.84) / 0.11);
        layerBeyond.style.opacity = beyondOp.toFixed(3);
        layerBeyond.style.transform = `translate3d(0, ${(5 * (1 - beyondOp)).toFixed(2)}vh, 0) scale(${(1.06 - 0.06 * beyondOp).toFixed(3)})`;
      }

      // Solar Lens Glare sweep (peaks at Missions 40%, fades out before Thermosphere 54%)
      if (solarGlare) {
        let glareOp = 0;
        if (progress > 0.11 && progress <= 0.4) {
          glareOp = ((progress - 0.11) / 0.29) * 0.92;
        } else if (progress > 0.4 && progress <= 0.54) {
          glareOp = Math.max(0, 0.92 * (1 - (progress - 0.4) / 0.14));
        }
        const gx = -10 + progress * 78;
        const gy = -8 + progress * 28;
        solarGlare.style.opacity = glareOp.toFixed(3);
        solarGlare.style.transform = `translate3d(${gx.toFixed(1)}vw, ${gy.toFixed(1)}vh, 0)`;

        if (glareGhostArm) {
          let deg = -42;
          if (progress <= 0.2) deg = -52 + (progress / 0.2) * 10;
          else if (progress <= 0.4) deg = -42 + ((progress - 0.2) / 0.2) * 42;
          else if (progress <= 0.54) deg = ((progress - 0.4) / 0.14) * 18;
          else deg = 18 + ((progress - 0.54) / 0.46) * 10;
          glareGhostArm.style.transform = `rotate(${deg.toFixed(1)}deg)`;
        }
      }

      // Stars emerge above 40%
      const starOp = progress < 0.4 ? 0 : Math.min(1, (progress - 0.4) / 0.18);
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
        const isCurrent = link.dataset.nav === id;
        link.classList.toggle('is-active', isCurrent);
        if (isCurrent) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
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
    let meteors = [];
    let nextAutoMeteorAt = performance.now() + 26000;

    function spawnMeteor(startX, startY) {
      if (prefersReducedMotion) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const x = typeof startX === 'number' ? startX : w * (0.18 + Math.random() * 0.65);
      const y = typeof startY === 'number' ? startY : h * (0.08 + Math.random() * 0.42);
      const angle = (22 + Math.random() * 24) * (Math.PI / 180);
      const speed = 13 + Math.random() * 7;
      meteors.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        len: 95 + Math.random() * 85,
        life: 0,
        maxLife: 42 + Math.random() * 22,
      });
    }
    window.__spawnMeteor = spawnMeteor;

    const isMobilePerf = window.matchMedia('(max-width: 720px), (pointer: coarse)').matches;
    let lastStarDraw = 0;

    function resizeCanvas() {
      const dpr = isMobilePerf ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const maxStars = isMobilePerf ? 85 : 220;
      const count = Math.min(maxStars, Math.floor((w * h) / (isMobilePerf ? 4200 : 7000)));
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

      // Easter Egg #10: Periodic & on-demand deep-space shooting stars
      if (!prefersReducedMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        const state = window.__takeoffState || { progress: 0 };
        if (state.progress > 0.48 && time > nextAutoMeteorAt) {
          spawnMeteor();
          nextAutoMeteorAt = time + 24000 + Math.random() * 14000;
        }

        for (let i = meteors.length - 1; i >= 0; i--) {
          const m = meteors[i];
          m.x += m.vx;
          m.y += m.vy;
          m.life += 1;
          const t = m.life / m.maxLife;
          const alpha = t < 0.2 ? t / 0.2 : Math.max(0, 1 - (t - 0.2) / 0.8);
          const mag = Math.hypot(m.vx, m.vy) || 1;
          const tailX = m.x - (m.vx / mag) * m.len;
          const tailY = m.y - (m.vy / mag) * m.len;

          const grad = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
          grad.addColorStop(0, `rgba(255, 255, 255, ${(alpha * 0.95).toFixed(3)})`);
          grad.addColorStop(0.35, `rgba(145, 228, 255, ${(alpha * 0.55).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(145, 228, 255, 0)');

          ctx.globalAlpha = 1;
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(tailX, tailY);
          ctx.stroke();

          if (m.life >= m.maxLife) meteors.splice(i, 1);
        }
      }
      ctx.globalAlpha = 1;
    }

    function loop(time) {
      if (isSkipped || prefersReducedMotion) {
        animId = null;
        return;
      }
      const p = window.__takeoffState?.progress || 0;
      if (p >= 0.36 && !window.__isMotionReduced?.()) {
        const minInterval = isMobilePerf && meteors.length === 0 ? 40 : 0;
        if (time - lastStarDraw >= minInterval) {
          lastStarDraw = time;
          drawFrame(time);
        }
      }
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
     4b. WebGL In-Place Cloud Morphing Wave Shader (Troposphere & Stratosphere)
         Distorts cloud UVs smoothly in place with zero image-edge translation,
         eliminating any possible border seams on any viewport aspect ratio.
     ------------------------------------------------------------------------ */
  function mountCloudShader(canvasId, imgId, { amp = 0.011, speed = 0.32, freq = 3.2, minP = 0.05, maxP = 0.65 } = {}) {
    const glCanvas = document.getElementById(canvasId);
    const imgEl = document.getElementById(imgId);
    if (!glCanvas || !imgEl || prefersReducedMotion) return;

    const isMobilePerf = window.matchMedia('(max-width: 720px), (pointer: coarse)').matches;

    const gl = glCanvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: false });
    if (!gl) return;

    const vertSrc = `
      attribute vec2 a_pos;
      varying vec2 v_uv;
      void main() {
        v_uv = a_pos * 0.5 + 0.5;
        v_uv.y = 1.0 - v_uv.y;
        gl_Position = vec4(a_pos, 0.0, 1.0);
      }
    `;

    const fragSrc = `
      precision mediump float;
      uniform sampler2D u_tex;
      uniform vec2 u_res;
      uniform vec2 u_imgRes;
      uniform float u_time;
      uniform float u_amp;
      uniform float u_freq;
      varying vec2 v_uv;

      // Smooth 2D value noise for organic billowing cloud morph
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * noise(p);
          p = p * 2.02 + vec2(17.1, 31.7);
          a *= 0.5;
        }
        return v;
      }

      vec2 coverUv(vec2 uv, vec2 res, vec2 imgRes) {
        float canvasAspect = res.x / max(res.y, 1.0);
        float imgAspect = imgRes.x / max(imgRes.y, 1.0);
        vec2 scale = canvasAspect > imgAspect
          ? vec2(1.0, imgAspect / canvasAspect)
          : vec2(canvasAspect / imgAspect, 1.0);
        return (uv - 0.5) * scale + 0.5;
      }

      void main() {
        vec2 uv = coverUv(v_uv, u_res, u_imgRes);

        // Damp displacement smoothly to 0 at all 4 viewport edges -> zero edge seams ever
        float edgeMask = smoothstep(0.0, 0.14, v_uv.x) * smoothstep(1.0, 0.86, v_uv.x)
                       * smoothstep(0.0, 0.14, v_uv.y) * smoothstep(1.0, 0.86, v_uv.y);

        // Organic dual-wave + FBM turbulence flow
        vec2 p = uv * u_freq;
        float n1 = fbm(p + vec2(u_time * 0.22, -u_time * 0.08)) - 0.5;
        float n2 = fbm(p * 1.45 - vec2(u_time * 0.14, u_time * 0.11)) - 0.5;
        float waveX = sin(uv.y * 5.0 + u_time * 0.65) * 0.35 + n1;
        float waveY = cos(uv.x * 4.2 - u_time * 0.48) * 0.25 + n2;

        vec2 offset = vec2(waveX, waveY) * u_amp * edgeMask;
        vec2 warped = clamp(uv + offset, vec2(0.002), vec2(0.998));

        vec4 baseCol = texture2D(u_tex, warped);
        // Subtle second phase-shifted sample blended softly for true cloud billowing
        vec2 warped2 = clamp(uv + offset * 0.45 + vec2(n2, -n1) * u_amp * 0.6 * edgeMask, vec2(0.002), vec2(0.998));
        vec4 morphCol = texture2D(u_tex, warped2);

        gl_FragColor = mix(baseCol, morphCol, 0.32);
      }
    `;

    function compile(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
    }

    const vs = compile(gl.VERTEX_SHADER, vertSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fragSrc);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;

    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, 'u_res');
    const uImgRes = gl.getUniformLocation(prog, 'u_imgRes');
    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uAmp = gl.getUniformLocation(prog, 'u_amp');
    const uFreq = gl.getUniformLocation(prog, 'u_freq');

    const tex = gl.createTexture();
    let ready = false;
    let rafId = null;
    const startMs = performance.now();

    function uploadTexture() {
      if (!imgEl.complete || imgEl.naturalWidth === 0) return;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imgEl);
      gl.uniform2f(uImgRes, imgEl.naturalWidth, imgEl.naturalHeight);
      gl.uniform1f(uAmp, amp);
      gl.uniform1f(uFreq, freq);
      ready = true;
      glCanvas.parentElement?.classList.add('has-cloud-shader');
      resize();
      start();
    }

    function resize() {
      const rect = glCanvas.parentElement?.getBoundingClientRect();
      if (!rect || rect.width === 0) return;
      const dpr = isMobilePerf ? 0.7 : Math.min(window.devicePixelRatio || 1, 1.5);
      glCanvas.width = Math.floor(rect.width * dpr);
      glCanvas.height = Math.floor(rect.height * dpr);
      gl.viewport(0, 0, glCanvas.width, glCanvas.height);
      gl.uniform2f(uRes, glCanvas.width, glCanvas.height);
    }

    let lastCloudDraw = 0;

    function tick(now) {
      if (!ready || document.hidden) {
        rafId = null;
        return;
      }
      const p = window.__takeoffState?.progress || 0;
      if (p >= minP && p <= maxP && !window.__isMotionReduced?.()) {
        const minInterval = isMobilePerf ? 42 : 0;
        if (now - lastCloudDraw >= minInterval) {
          lastCloudDraw = now;
          gl.uniform1f(uTime, ((now - startMs) * 0.001) * speed);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
      }
      rafId = window.requestAnimationFrame(tick);
    }

    function start() {
      if (!rafId && ready && !document.hidden) {
        rafId = window.requestAnimationFrame(tick);
      }
    }

    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      } else {
        start();
      }
    });

    if (imgEl.complete && imgEl.naturalWidth > 0) uploadTexture();
    else imgEl.addEventListener('load', uploadTexture, { once: true });
  }

  mountCloudShader('shader-troposphere', 'img-troposphere', { amp: 0.014, speed: 0.34, freq: 3.4, minP: 0.07, maxP: 0.42 });
  mountCloudShader('shader-stratosphere', 'img-stratosphere', { amp: 0.009, speed: 0.24, freq: 2.6, minP: 0.26, maxP: 0.62 });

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

    // 00 · Navigation Tab Names & Brand Header
    if (data.nav) {
      const n = data.nav;
      const brandNameEl = document.querySelector('.brand-name');
      const brandSubEl = document.querySelector('.brand-sub');
      if (brandNameEl && n.brandName) brandNameEl.textContent = n.brandName;
      if (brandSubEl && n.brandSub) brandSubEl.textContent = n.brandSub;

      const altPrefixes = {
        launchpad: '00 km',
        profile: '12 km',
        missions: '48 km',
        envelope: '100 km',
        temp: '35,786 km',
        downlink: '384,400 km',
      };

      Object.keys(altPrefixes).forEach((key) => {
        if (!n[key]) return;
        const link = document.querySelector(`.nav-link[data-nav="${key}"]`);
        if (link) link.textContent = n[key];
        const wpText = document.querySelector(`.waypoint[data-wp="${key}"] .wp-text`);
        if (wpText) wpText.textContent = `${altPrefixes[key]} · ${n[key]}`;
      });
    }

    // 01 · Hero
    if (data.hero) {
      const h = data.hero;
      const titleEl = document.querySelector('.hero-title');
      if (titleEl && Array.isArray(h.titleLines) && h.titleLines.length) {
        titleEl.replaceChildren(...h.titleLines.map((line) => el('span', 'title-line', line)));
      }

      const subEl = document.querySelector('.hero-subtitle');
      if (subEl && h.subtitle) subEl.textContent = h.subtitle;

      const cueLabel = document.querySelector('.ascent-cue-label');
      if (cueLabel && h.primaryCta) cueLabel.textContent = h.primaryCta;

      window.__mountHeroHighlights?.(h.highlights);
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
          if (m.items.length === 0) {
            grid.replaceChildren(
              el('div', 'feed-empty', 'No missions published yet. Add projects from Ground Control.')
            );
          } else {
            const nextMap = {};
            const rows = m.items.map((item, idx) => {
              const id = item.id || `mission-${idx + 1}`;
              nextMap[id] = item;

              const row = el('article', 'feed-row');
              row.dataset.mission = id;

              const meta = el('div', 'feed-meta');
              meta.appendChild(el('span', 'feed-kicker', item.code || item.kicker || `MISSION 0${idx + 1}`));
              if (item.metric) meta.appendChild(el('span', 'feed-submeta', item.metric));
              row.appendChild(meta);

              const body = el('div', 'feed-body');
              body.appendChild(el('h3', 'feed-title', item.title || ''));
              body.appendChild(el('p', 'feed-desc', item.desc || ''));
              if (item.tags) body.appendChild(el('span', 'feed-tags', item.tags));
              row.appendChild(body);

              const btn = el('button', 'feed-action', 'Inspect Brief →');
              btn.type = 'button';
              btn.dataset.openMission = id;
              if (item.title) btn.setAttribute('aria-label', `Inspect Brief: ${item.title}`);
              btn.addEventListener('click', () => openMissionDialog(id));
              row.appendChild(btn);

              return row;
            });
            missionData = nextMap;
            grid.replaceChildren(...rows);
          }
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
              const card = el('div', 'stack-card');
              card.appendChild(el('span', 'stack-index', group.index || ''));
              card.appendChild(el('h3', 'stack-title', group.title || ''));
              const ul = el('ul', 'stack-list');
              ul.setAttribute('role', 'list');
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

    // 05 · Temp (Engineering Events Blog)
    if (data.temp) {
      const t = data.temp;
      const sec = document.getElementById('temp');
      if (sec) {
        const eyebrow = sec.querySelector('.eyebrow');
        const title = sec.querySelector('.section-title');
        const lead = sec.querySelector('.section-lead');
        if (eyebrow && t.eyebrow) eyebrow.textContent = t.eyebrow;
        if (title && t.title) title.textContent = t.title;
        if (lead && t.lead) lead.textContent = t.lead;

        const grid = document.getElementById('temp-posts-grid');
        if (grid && Array.isArray(t.posts)) {
          if (t.posts.length === 0) {
            grid.replaceChildren(
              el('div', 'feed-empty', 'No engineering event dispatches logged yet. Add entries from Ground Control.')
            );
          } else {
            const nextPosts = {};
            const rows = t.posts.map((post, idx) => {
              const id = post.id || `post-${idx + 1}`;
              nextPosts[id] = post;

              const row = el('article', 'feed-row');

              const meta = el('div', 'feed-meta');
              meta.appendChild(el('span', 'feed-kicker', post.date || 'FIELD LOG'));
              if (post.location) meta.appendChild(el('span', 'feed-submeta', post.location));
              row.appendChild(meta);

              const body = el('div', 'feed-body');
              body.appendChild(el('h3', 'feed-title', post.title || ''));
              body.appendChild(el('p', 'feed-desc', post.summary || ''));
              if (post.tags) body.appendChild(el('span', 'feed-tags', post.tags));
              row.appendChild(body);

              const btn = el('button', 'feed-action', 'Read Entry →');
              btn.type = 'button';
              if (post.title) btn.setAttribute('aria-label', `Read Entry: ${post.title}`);
              btn.addEventListener('click', () => openBlogDialog(id));
              row.appendChild(btn);

              return row;
            });
            blogPostsMap = nextPosts;
            grid.replaceChildren(...rows);
          }
        }
      }
    }

    // 06 · Beyond (Downlink)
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

  let blogPostsMap = {};
  const blogDialog = document.getElementById('blog-dialog');
  const blogDialogMeta = document.getElementById('blog-dialog-meta');
  const blogDialogTitle = document.getElementById('blog-dialog-title');
  const blogDialogSummary = document.getElementById('blog-dialog-summary');
  const blogDialogBody = document.getElementById('blog-dialog-body');
  const blogDialogTags = document.getElementById('blog-dialog-tags');
  const blogDialogClose = document.getElementById('blog-dialog-close');
  const blogDialogDone = document.getElementById('blog-dialog-done');

  function openBlogDialog(id) {
    const post = blogPostsMap[id];
    if (!post || !blogDialog) return;
    blogDialogMeta.textContent = [post.date, post.location].filter(Boolean).join(' · ') || 'FIELD LOG';
    blogDialogTitle.textContent = post.title || '';
    blogDialogSummary.textContent = post.summary || '';
    blogDialogBody.textContent = post.body || post.summary || '';
    blogDialogTags.textContent = post.tags || '';
    blogDialog.showModal();
  }

  if (blogDialog) {
    blogDialogClose?.addEventListener('click', () => blogDialog.close());
    blogDialogDone?.addEventListener('click', () => blogDialog.close());
    blogDialog.addEventListener('click', (event) => {
      if (event.target === blogDialog) blogDialog.close();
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

  const orbitalLoader = document.getElementById('orbital-loader');
  const loaderStart = performance.now();
  let loaderDismissed = false;

  function dismissLoader() {
    if (loaderDismissed || !orbitalLoader) return;
    loaderDismissed = true;
    const elapsed = performance.now() - loaderStart;
    const minVisibleMs = prefersReducedMotion ? 0 : 280;
    const delay = Math.max(0, minVisibleMs - elapsed);
    setTimeout(() => {
      orbitalLoader.classList.add('is-ready');
      setTimeout(() => orbitalLoader.remove(), 480);
    }, delay);
  }

  /* ------------------------------------------------------------------------
     8. Global Proximity Specular Glow on Liquid Glass Capsules & Sheets
        Tracks the cursor continuously across the viewport; only illuminates
        a capsule when the cursor is close enough for its glow radius to reach.
     ------------------------------------------------------------------------ */
  if (!prefersReducedMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const glassSurfaces = Array.from(document.querySelectorAll('.liquid-sheet, .liquid-pill'));
    const PROXIMITY_PAD = 240;
    let pointerX = -9999;
    let pointerY = -9999;
    let glowRaf = null;

    function updateProximityGlow() {
      glowRaf = null;
      for (const elSurface of glassSurfaces) {
        const rect = elSurface.getBoundingClientRect();
        const nearX = pointerX >= rect.left - PROXIMITY_PAD && pointerX <= rect.right + PROXIMITY_PAD;
        const nearY = pointerY >= rect.top - PROXIMITY_PAD && pointerY <= rect.bottom + PROXIMITY_PAD;
        if (nearX && nearY) {
          elSurface.style.setProperty('--mx', `${(pointerX - rect.left).toFixed(1)}px`);
          elSurface.style.setProperty('--my', `${(pointerY - rect.top).toFixed(1)}px`);
        } else if (elSurface.style.getPropertyValue('--mx') !== '-9999px') {
          elSurface.style.setProperty('--mx', '-9999px');
          elSurface.style.setProperty('--my', '-9999px');
        }
      }
    }

    function scheduleGlow() {
      if (!glowRaf) glowRaf = window.requestAnimationFrame(updateProximityGlow);
    }

    window.addEventListener('pointermove', (e) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
      scheduleGlow();
    }, { passive: true });

    window.addEventListener('scroll', scheduleGlow, { passive: true });

    document.addEventListener('pointerleave', () => {
      pointerX = -9999;
      pointerY = -9999;
      scheduleGlow();
    });
  }

  /* ------------------------------------------------------------------------
     9. Hidden 5-Click Ground Control Trigger on Top-Left Name Capsule
     ------------------------------------------------------------------------ */
  const brandMark = document.getElementById('brand-mark');
  if (brandMark) {
    let brandClicks = 0;
    let brandClickTimer = null;

    brandMark.addEventListener('click', (event) => {
      brandClicks += 1;
      clearTimeout(brandClickTimer);

      if (brandClicks >= 5) {
        event.preventDefault();
        brandClicks = 0;
        window.location.href = '/admin';
        return;
      }

      // Prevent repeated hash-scroll jumps while tapping toward 5
      if (brandClicks > 1) {
        event.preventDefault();
      }

      brandClickTimer = setTimeout(() => {
        brandClicks = 0;
      }, 2500);
    });
  }

  // Safety ceiling so the loader can never stall even on slow/offline connections
  setTimeout(dismissLoader, 1800);

  loadDynamicContent().finally(dismissLoader);
})();
