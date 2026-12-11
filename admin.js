/* ==========================================================================
   GROUND CONTROL — Interactive Mission CMS Logic
   Authenticates via /api/auth/* (scrypt + HttpOnly cookie) and syncs
   data/content.json directly to GitHub via /api/content.
   ========================================================================== */

(() => {
  'use strict';

  const authGate = document.getElementById('auth-gate');
  const consoleApp = document.getElementById('console-app');
  const loginForm = document.getElementById('login-form');
  const loginSubmit = document.getElementById('login-submit');
  const usernameInput = document.getElementById('gc-username');
  const passwordInput = document.getElementById('gc-password');
  const togglePwBtn = document.getElementById('toggle-pw');
  const authError = document.getElementById('auth-error');
  const authNotice = document.getElementById('auth-config-notice');

  const syncPill = document.getElementById('sync-pill');
  const saveBtn = document.getElementById('save-btn');
  const logoutBtn = document.getElementById('logout-btn');
  const commitMsgInput = document.getElementById('commit-message');
  const sectorNav = document.getElementById('sector-nav');
  const editorStage = document.getElementById('editor-stage');
  const operatorName = document.getElementById('operator-name');
  const dataSourceEl = document.getElementById('data-source');
  const githubStatusEl = document.getElementById('github-status');
  const repoLabel = document.getElementById('gc-repo-label');
  const toastEl = document.getElementById('gc-toast');

  let state = null;
  let activeSector = 'hero';
  let isDirty = false;
  let toastTimer = null;

  /* ------------------------------------------------------------------------
     Utilities
     ------------------------------------------------------------------------ */
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function markDirty() {
    isDirty = true;
    syncPill.textContent = 'UNSAVED CHANGES';
    syncPill.classList.add('is-dirty');
  }

  function markSynced(label = 'TELEMETRY SYNCED') {
    isDirty = false;
    syncPill.textContent = label;
    syncPill.classList.remove('is-dirty');
  }

  function showToast(message, { isError = false, linkHref = null, linkText = null } = {}) {
    clearTimeout(toastTimer);
    toastEl.className = isError ? 'toast is-error' : 'toast';
    toastEl.replaceChildren(el('span', '', message));
    if (linkHref && linkText) {
      const a = el('a', '', linkText);
      a.href = linkHref;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      toastEl.appendChild(a);
    }
    toastEl.hidden = false;
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 6000);
  }

  function makeField(labelText, value, onChange, { multiline = false, span2 = false, placeholder = '' } = {}) {
    const wrap = el('div', span2 ? 'field span-2' : 'field');
    const id = `f-${Math.random().toString(36).slice(2, 9)}`;
    const lbl = el('label', '', labelText);
    lbl.htmlFor = id;
    const input = document.createElement(multiline ? 'textarea' : 'input');
    input.id = id;
    if (!multiline) input.type = 'text';
    input.value = value ?? '';
    if (placeholder) input.placeholder = placeholder;
    input.addEventListener('input', (e) => {
      onChange(e.target.value);
      markDirty();
    });
    wrap.appendChild(lbl);
    wrap.appendChild(input);
    return wrap;
  }

  function moveItem(arr, index, delta) {
    const target = index + delta;
    if (target < 0 || target >= arr.length) return;
    [arr[index], arr[target]] = [arr[target], arr[index]];
    markDirty();
    renderSector();
  }

  /* ------------------------------------------------------------------------
     Authentication Lifecycle
     ------------------------------------------------------------------------ */
  togglePwBtn?.addEventListener('click', () => {
    const isHidden = passwordInput.type === 'password';
    passwordInput.type = isHidden ? 'text' : 'password';
    togglePwBtn.textContent = isHidden ? 'Hide' : 'Show';
  });

  async function checkSession() {
    try {
      const res = await fetch('/api/auth/session', { cache: 'no-store' });
      if (!res.ok) throw new Error('API unavailable');
      const data = await res.json();

      if (data.repo && repoLabel) repoLabel.textContent = data.repo.toUpperCase();
      if (githubStatusEl) githubStatusEl.textContent = data.githubConfigured ? 'ONLINE' : 'ENV NEEDED';

      if (!data.configured) {
        authNotice.hidden = false;
        authNotice.textContent =
          'Setup required: add ADMIN_USERNAME, ADMIN_PASSWORD_HASH, and SESSION_SECRET in Vercel Environment Variables (run npm run hash-password to generate them).';
      } else {
        authNotice.hidden = true;
      }

      if (data.authenticated) {
        operatorName.textContent = (data.user || 'ADMIN').toUpperCase();
        await enterConsole();
        return;
      }
    } catch {
      authNotice.hidden = false;
      authNotice.textContent =
        'Serverless API not detected on this local static preview. Deploy to Vercel (or run `vercel dev`) to activate live scrypt authentication and GitHub commits.';
    }

    authGate.hidden = false;
    consoleApp.hidden = true;
  }

  loginForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    authError.hidden = true;
    loginSubmit.disabled = true;

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: usernameInput.value.trim(),
          password: passwordInput.value,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        authError.textContent = data.error || 'Authentication denied.';
        authError.hidden = false;
        return;
      }

      passwordInput.value = '';
      operatorName.textContent = (data.user || 'ADMIN').toUpperCase();
      await enterConsole();
    } catch {
      authError.textContent = 'Cannot reach /api/auth/login. Run with Vercel or `vercel dev`.';
      authError.hidden = false;
    } finally {
      loginSubmit.disabled = false;
    }
  });

  logoutBtn?.addEventListener('click', async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {}
    state = null;
    consoleApp.hidden = true;
    authGate.hidden = false;
    showToast('Signed out of Ground Control.');
  });

  async function enterConsole() {
    authGate.hidden = true;
    consoleApp.hidden = false;
    await loadContent();
  }

  const DEFAULT_ADMIN_TABS = {
    hero: { alt: '00 km', name: 'Launchpad Hero' },
    profile: { alt: '12 km', name: 'Troposphere Profile' },
    missions: { alt: '48 km', name: 'Mission Manifest' },
    envelope: { alt: '100 km', name: 'Thermosphere' },
    temp: { alt: 'GEO', name: 'Temp (Blog)' },
    downlink: { alt: '384k', name: 'Beyond Downlink' },
  };

  function ensureAdminTabs() {
    if (!state.adminTabs || typeof state.adminTabs !== 'object') {
      state.adminTabs = {};
    }
    Object.entries(DEFAULT_ADMIN_TABS).forEach(([key, def]) => {
      if (!state.adminTabs[key]) {
        state.adminTabs[key] = { ...def };
      }
    });
    return state.adminTabs;
  }

  function syncSidebarLabels() {
    if (!state || !sectorNav) return;
    const tabs = ensureAdminTabs();
    Object.entries(tabs).forEach(([key, cfg]) => {
      const btn = sectorNav.querySelector(`.sector-btn[data-sector="${key}"]`);
      if (!btn) return;
      const altEl = btn.querySelector('.sec-alt');
      const nameEl = btn.querySelector('.sec-name');
      if (altEl) altEl.textContent = cfg.alt ?? '';
      if (nameEl) nameEl.textContent = cfg.name ?? '';
    });
  }

  async function loadContent() {
    try {
      const res = await fetch('/api/content', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok || !data.content) throw new Error(data.error || 'Failed to load content');
      state = data.content;
      dataSourceEl.textContent = (data.source || 'bundled').toUpperCase();
      syncSidebarLabels();
      markSynced();
      renderSector();
    } catch (err) {
      showToast(err.message || 'Unable to load portfolio content.', { isError: true });
    }
  }

  /* ------------------------------------------------------------------------
     Save / Commit to GitHub via /api/content
     ------------------------------------------------------------------------ */
  saveBtn?.addEventListener('click', async () => {
    if (!state) return;
    saveBtn.disabled = true;
    syncPill.textContent = 'TRANSMITTING...';

    try {
      const res = await fetch('/api/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: state,
          message: commitMsgInput.value.trim() || 'Ground Control: update portfolio content',
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 401) {
        consoleApp.hidden = true;
        authGate.hidden = false;
        showToast('Session expired. Please sign in again.', { isError: true });
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || 'Commit failed.');
      }

      commitMsgInput.value = '';
      markSynced('COMMITTED TO MAIN');
      showToast('Changes committed to GitHub. Vercel will deploy automatically.', {
        linkHref: data.commitUrl,
        linkText: data.commitSha ? `View ${data.commitSha.slice(0, 7)} ↗` : null,
      });
    } catch (err) {
      syncPill.textContent = 'SYNC ERROR';
      syncPill.classList.add('is-dirty');
      showToast(err.message || 'Unable to commit changes.', { isError: true });
    } finally {
      saveBtn.disabled = false;
    }
  });

  /* ------------------------------------------------------------------------
     Sector Switching
     ------------------------------------------------------------------------ */
  sectorNav?.querySelectorAll('.sector-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeSector = btn.dataset.sector;
      sectorNav.querySelectorAll('.sector-btn').forEach((b) => {
        b.classList.toggle('is-active', b === btn);
      });
      renderSector();
    });
  });

  /* ------------------------------------------------------------------------
     Sector Renderers (Full Add / Edit / Reorder / Remove for Every Section)
     ------------------------------------------------------------------------ */
  function renderSector() {
    if (!state) return;
    editorStage.replaceChildren();

    if (activeSector === 'nav') renderNavEditor();
    else if (activeSector === 'hero') renderHeroEditor();
    else if (activeSector === 'profile') renderProfileEditor();
    else if (activeSector === 'missions') renderMissionsEditor();
    else if (activeSector === 'envelope') renderEnvelopeEditor();
    else if (activeSector === 'temp') renderTempEditor();
    else if (activeSector === 'downlink') renderDownlinkEditor();
    else if (activeSector === 'raw') renderRawEditor();
  }

  function makeStageHead(eyebrow, title, actionBtn = null) {
    const head = el('div', 'stage-head');
    const left = el('div');
    left.appendChild(el('p', 'stage-eyebrow', eyebrow));
    left.appendChild(el('h2', 'stage-title', title));
    head.appendChild(left);
    if (actionBtn) head.appendChild(actionBtn);
    return head;
  }

  /* 00 · NAVIGATION & TAB NAMES */
  function renderNavEditor() {
    if (!state.nav) {
      state.nav = {
        brandName: 'OSCAR BECKETT',
        brandSub: 'QUT AERO',
        launchpad: 'Launchpad',
        profile: 'Profile',
        missions: 'Missions',
        envelope: 'Reports',
        temp: 'Temp',
        downlink: 'Beyond',
      };
    }
    const n = state.nav;
    editorStage.appendChild(makeStageHead('SECTOR 00 // NAVIGATION', 'Tab Names & Brand Header'));

    const brandCard = el('div', 'editor-card');
    brandCard.appendChild(el('h3', 'card-title', 'Top-Left Brand Mark'));
    const bg = el('div', 'field-grid');
    bg.appendChild(makeField('Brand Name', n.brandName, (v) => { n.brandName = v; }));
    bg.appendChild(makeField('Subtitle Tag', n.brandSub, (v) => { n.brandSub = v; }));
    brandCard.appendChild(bg);
    editorStage.appendChild(brandCard);

    const tabsCard = el('div', 'editor-card');
    tabsCard.appendChild(el('h3', 'card-title', 'Top Navigation & Altimeter Tab Labels'));
    const tg = el('div', 'field-grid');
    tg.appendChild(makeField('00 km · Tab 1 (Launchpad)', n.launchpad, (v) => { n.launchpad = v; }));
    tg.appendChild(makeField('12 km · Tab 2 (Troposphere)', n.profile, (v) => { n.profile = v; }));
    tg.appendChild(makeField('48 km · Tab 3 (Stratosphere)', n.missions, (v) => { n.missions = v; }));
    tg.appendChild(makeField('100 km · Tab 4 (Thermosphere)', n.envelope, (v) => { n.envelope = v; }));
    tg.appendChild(makeField('35,786 km · Tab 5 (GEO Blog)', n.temp, (v) => { n.temp = v; }));
    tg.appendChild(makeField('384,400 km · Tab 6 (Lunar Downlink)', n.downlink, (v) => { n.downlink = v; }));
    tabsCard.appendChild(tg);
    editorStage.appendChild(tabsCard);

    // Ground Control Sidebar Nicknames (both height badge and tab name)
    const adminTabs = ensureAdminTabs();
    const gcCard = el('div', 'editor-card');
    gcCard.appendChild(el('h3', 'card-title', 'Ground Control Sidebar Tabs (Height & Nickname)'));
    const gcList = el('div', 'item-list');
    const sectorOrder = [
      ['hero', 'SECTOR 01'],
      ['profile', 'SECTOR 02'],
      ['missions', 'SECTOR 03'],
      ['envelope', 'SECTOR 04'],
      ['temp', 'SECTOR 05'],
      ['downlink', 'SECTOR 06'],
    ];
    sectorOrder.forEach(([key, tag]) => {
      const cfg = adminTabs[key];
      const row = el('div', 'item-row');
      row.appendChild(el('span', 'item-tag', tag));
      const fg = el('div', 'field-grid');
      fg.appendChild(
        makeField('Height / Altitude Badge', cfg.alt, (v) => {
          cfg.alt = v;
          syncSidebarLabels();
        })
      );
      fg.appendChild(
        makeField('Sidebar Tab Name', cfg.name, (v) => {
          cfg.name = v;
          syncSidebarLabels();
        })
      );
      row.appendChild(fg);
      gcList.appendChild(row);
    });
    gcCard.appendChild(gcList);
    editorStage.appendChild(gcCard);
  }

  /* 01 · HERO */
  function renderHeroEditor() {
    const h = state.hero;
    editorStage.appendChild(makeStageHead('SECTOR 01 // 0.00 KM', 'Launchpad Hero'));

    const core = el('div', 'editor-card');
    core.appendChild(el('h3', 'card-title', 'Headline & Launch Copy'));
    const grid = el('div', 'field-grid');
    grid.appendChild(makeField('Kicker Banner', h.kicker, (v) => { h.kicker = v; }, { span2: true }));
    grid.appendChild(
      makeField(
        'Display Title Lines (one per line)',
        (h.titleLines || []).join('\n'),
        (v) => { h.titleLines = v.split('\n').map((s) => s.trim()).filter(Boolean); },
        { multiline: true, span2: true }
      )
    );
    grid.appendChild(makeField('Subtitle', h.subtitle, (v) => { h.subtitle = v; }, { multiline: true, span2: true }));
    grid.appendChild(makeField('Primary Button Label', h.primaryCta, (v) => { h.primaryCta = v; }));
    grid.appendChild(makeField('Secondary Button Label', h.secondaryCta, (v) => { h.secondaryCta = v; }));
    core.appendChild(grid);
    editorStage.appendChild(core);

    const telCard = el('div', 'editor-card');
    const telHead = el('div', 'card-head');
    telHead.appendChild(el('h3', 'card-title', 'Bottom Telemetry Strip'));
    const addTel = el('button', 'btn btn-add', '+ Add Telemetry Item');
    addTel.type = 'button';
    addTel.addEventListener('click', () => {
      h.telemetry.push({ label: 'NEW METRIC', value: 'NOMINAL' });
      markDirty();
      renderSector();
    });
    telHead.appendChild(addTel);
    telCard.appendChild(telHead);

    const list = el('div', 'item-list');
    (h.telemetry || []).forEach((item, idx) => {
      const row = el('div', 'item-row');
      const rHead = el('div', 'item-row-head');
      rHead.appendChild(el('span', 'item-tag', `TELEMETRY 0${idx + 1}`));
      const rm = el('button', 'btn btn-danger', 'Remove');
      rm.type = 'button';
      rm.addEventListener('click', () => {
        h.telemetry.splice(idx, 1);
        markDirty();
        renderSector();
      });
      rHead.appendChild(rm);
      row.appendChild(rHead);

      const fg = el('div', 'field-grid');
      fg.appendChild(makeField('Label', item.label, (v) => { item.label = v; }));
      fg.appendChild(makeField('Value', item.value, (v) => { item.value = v; }));
      row.appendChild(fg);
      list.appendChild(row);
    });
    telCard.appendChild(list);
    editorStage.appendChild(telCard);
  }

  /* 02 · PROFILE */
  function renderProfileEditor() {
    const p = state.profile;
    editorStage.appendChild(makeStageHead('SECTOR 02 // 12.4 KM', 'Troposphere Flight Profile'));

    const narr = el('div', 'editor-card');
    narr.appendChild(el('h3', 'card-title', 'Narrative & Heading'));
    const g1 = el('div', 'field-grid');
    g1.appendChild(makeField('Eyebrow', p.eyebrow, (v) => { p.eyebrow = v; }, { span2: true }));
    g1.appendChild(makeField('Section Title', p.title, (v) => { p.title = v; }, { span2: true }));
    g1.appendChild(makeField('Lead Statement', p.leadCopy, (v) => { p.leadCopy = v; }, { multiline: true, span2: true }));
    g1.appendChild(makeField('Body Copy', p.bodyCopy, (v) => { p.bodyCopy = v; }, { multiline: true, span2: true }));
    g1.appendChild(makeField('Dossier Code', p.dossierCode, (v) => { p.dossierCode = v; }));
    g1.appendChild(makeField('Status Chip', p.statusChip, (v) => { p.statusChip = v; }));
    narr.appendChild(g1);
    editorStage.appendChild(narr);

    // Highlights
    const hlCard = el('div', 'editor-card');
    const hlHead = el('div', 'card-head');
    hlHead.appendChild(el('h3', 'card-title', 'Highlight Counters'));
    const addHl = el('button', 'btn btn-add', '+ Add Counter');
    addHl.type = 'button';
    addHl.addEventListener('click', () => {
      p.highlights.push({ num: '01', label: 'New Highlight' });
      markDirty();
      renderSector();
    });
    hlHead.appendChild(addHl);
    hlCard.appendChild(hlHead);

    const hlList = el('div', 'item-list');
    (p.highlights || []).forEach((item, idx) => {
      const row = el('div', 'item-row');
      const rh = el('div', 'item-row-head');
      rh.appendChild(el('span', 'item-tag', `STAT 0${idx + 1}`));
      const rm = el('button', 'btn btn-danger', 'Remove');
      rm.type = 'button';
      rm.addEventListener('click', () => { p.highlights.splice(idx, 1); markDirty(); renderSector(); });
      rh.appendChild(rm);
      row.appendChild(rh);

      const fg = el('div', 'field-grid');
      fg.appendChild(makeField('Number / Metric', item.num, (v) => { item.num = v; }));
      fg.appendChild(makeField('Label', item.label, (v) => { item.label = v; }));
      row.appendChild(fg);
      hlList.appendChild(row);
    });
    hlCard.appendChild(hlList);
    editorStage.appendChild(hlCard);

    // Dossier Spec Rows
    const spCard = el('div', 'editor-card');
    const spHead = el('div', 'card-head');
    spHead.appendChild(el('h3', 'card-title', 'Flight Profile Specification Rows'));
    const addSp = el('button', 'btn btn-add', '+ Add Spec Row');
    addSp.type = 'button';
    addSp.addEventListener('click', () => {
      p.specs.push({ label: 'Field', value: 'Value' });
      markDirty();
      renderSector();
    });
    spHead.appendChild(addSp);
    spCard.appendChild(spHead);

    const spList = el('div', 'item-list');
    (p.specs || []).forEach((rowItem, idx) => {
      const row = el('div', 'item-row');
      const rh = el('div', 'item-row-head');
      rh.appendChild(el('span', 'item-tag', `SPEC 0${idx + 1}`));
      const acts = el('div', 'card-actions');
      const up = el('button', 'btn btn-icon', '↑');
      up.type = 'button';
      up.disabled = idx === 0;
      up.addEventListener('click', () => moveItem(p.specs, idx, -1));
      const dn = el('button', 'btn btn-icon', '↓');
      dn.type = 'button';
      dn.disabled = idx === p.specs.length - 1;
      dn.addEventListener('click', () => moveItem(p.specs, idx, 1));
      const rm = el('button', 'btn btn-danger', 'Remove');
      rm.type = 'button';
      rm.addEventListener('click', () => { p.specs.splice(idx, 1); markDirty(); renderSector(); });
      acts.append(up, dn, rm);
      rh.appendChild(acts);
      row.appendChild(rh);

      const fg = el('div', 'field-grid');
      fg.appendChild(makeField('Label', rowItem.label, (v) => { rowItem.label = v; }));
      fg.appendChild(makeField('Value', rowItem.value, (v) => { rowItem.value = v; }));
      row.appendChild(fg);
      spList.appendChild(row);
    });
    spCard.appendChild(spList);
    editorStage.appendChild(spCard);
  }

  /* 03 · MISSIONS (Projects) */
  function renderMissionsEditor() {
    const m = state.missions;
    const addBtn = el('button', 'btn btn-add', '+ Add Mission Project');
    addBtn.type = 'button';
    addBtn.addEventListener('click', () => {
      const nextNum = String(m.items.length + 1).padStart(2, '0');
      m.items.push({
        id: `mission-${Date.now().toString(36)}`,
        code: `MISSION ${nextNum} · AEROSPACE`,
        kicker: `MISSION ${nextNum} · TECHNICAL BRIEF`,
        metric: 'PROTOTYPE',
        title: 'New Engineering Project',
        desc: 'Short overview displayed on the mission card.',
        tags: 'SolidWorks · MATLAB',
        summary: 'Detailed summary displayed inside the mission dossier modal.',
        metrics: [
          { label: 'METRIC 01', value: '—' },
          { label: 'METRIC 02', value: '—' },
          { label: 'METRIC 03', value: '—' },
        ],
        approach: 'Describe the engineering design, testing, and validation approach.',
        stack: 'SolidWorks · MATLAB · Fabrication',
      });
      markDirty();
      renderSector();
    });

    editorStage.appendChild(makeStageHead('SECTOR 03 // 48.0 KM', 'Stratosphere Mission Manifest', addBtn));

    const headerCard = el('div', 'editor-card');
    headerCard.appendChild(el('h3', 'card-title', 'Section Header'));
    const hg = el('div', 'field-grid');
    hg.appendChild(makeField('Eyebrow', m.eyebrow, (v) => { m.eyebrow = v; }));
    hg.appendChild(makeField('Title', m.title, (v) => { m.title = v; }));
    hg.appendChild(makeField('Lead Copy', m.lead, (v) => { m.lead = v; }, { multiline: true, span2: true }));
    headerCard.appendChild(hg);
    editorStage.appendChild(headerCard);

    (m.items || []).forEach((proj, idx) => {
      const card = el('div', 'editor-card');
      const head = el('div', 'card-head');
      head.appendChild(el('h3', 'card-title', proj.title || `Mission ${idx + 1}`));
      const acts = el('div', 'card-actions');
      const up = el('button', 'btn btn-icon', '↑');
      up.type = 'button';
      up.disabled = idx === 0;
      up.addEventListener('click', () => moveItem(m.items, idx, -1));
      const dn = el('button', 'btn btn-icon', '↓');
      dn.type = 'button';
      dn.disabled = idx === m.items.length - 1;
      dn.addEventListener('click', () => moveItem(m.items, idx, 1));
      const rm = el('button', 'btn btn-danger', 'Remove Mission');
      rm.type = 'button';
      rm.addEventListener('click', () => { m.items.splice(idx, 1); markDirty(); renderSector(); });
      acts.append(up, dn, rm);
      head.appendChild(acts);
      card.appendChild(head);

      const fg = el('div', 'field-grid');
      fg.appendChild(makeField('Card Code', proj.code, (v) => { proj.code = v; }));
      fg.appendChild(makeField('Metric Badge', proj.metric, (v) => { proj.metric = v; }));
      fg.appendChild(makeField('Project Title', proj.title, (v) => { proj.title = v; }, { span2: true }));
      fg.appendChild(makeField('Card Description', proj.desc, (v) => { proj.desc = v; }, { multiline: true, span2: true }));
      fg.appendChild(makeField('Card Tags', proj.tags, (v) => { proj.tags = v; }));
      fg.appendChild(makeField('Modal Kicker', proj.kicker, (v) => { proj.kicker = v; }));
      fg.appendChild(makeField('Modal Summary', proj.summary, (v) => { proj.summary = v; }, { multiline: true, span2: true }));
      fg.appendChild(makeField('Engineering Approach', proj.approach, (v) => { proj.approach = v; }, { multiline: true, span2: true }));
      fg.appendChild(makeField('Modal Stack Line', proj.stack, (v) => { proj.stack = v; }, { span2: true }));
      card.appendChild(fg);

      // 3 Modal Metrics
      const mGrid = el('div', 'field-grid-3');
      proj.metrics = proj.metrics || [];
      while (proj.metrics.length < 3) proj.metrics.push({ label: 'METRIC', value: '—' });
      proj.metrics.forEach((met, mi) => {
        const box = el('div', 'item-row');
        box.appendChild(el('span', 'item-tag', `MODAL METRIC 0${mi + 1}`));
        box.appendChild(makeField('Label', met.label, (v) => { met.label = v; }));
        box.appendChild(makeField('Value', met.value, (v) => { met.value = v; }));
        mGrid.appendChild(box);
      });
      card.appendChild(mGrid);

      editorStage.appendChild(card);
    });
  }

  /* 04 · STACK & TRAJECTORY */
  function renderEnvelopeEditor() {
    const e = state.envelope;
    const addStackBtn = el('button', 'btn btn-add', '+ Add Stack Column');
    addStackBtn.type = 'button';
    addStackBtn.addEventListener('click', () => {
      const n = String(e.stacks.length + 1).padStart(2, '0');
      e.stacks.push({
        index: `${n} // NEW DOMAIN`,
        title: 'New Category',
        items: [{ name: 'New Tool or Skill', level: 'Active' }],
      });
      markDirty();
      renderSector();
    });

    editorStage.appendChild(makeStageHead('SECTOR 04 // 100.0 KM', 'Thermosphere Stack & Trajectory', addStackBtn));

    const headCard = el('div', 'editor-card');
    headCard.appendChild(el('h3', 'card-title', 'Section Header'));
    const hg = el('div', 'field-grid');
    hg.appendChild(makeField('Eyebrow', e.eyebrow, (v) => { e.eyebrow = v; }));
    hg.appendChild(makeField('Title', e.title, (v) => { e.title = v; }));
    hg.appendChild(makeField('Lead Copy', e.lead, (v) => { e.lead = v; }, { multiline: true, span2: true }));
    headCard.appendChild(hg);
    editorStage.appendChild(headCard);

    (e.stacks || []).forEach((group, gi) => {
      const card = el('div', 'editor-card');
      const ch = el('div', 'card-head');
      ch.appendChild(el('h3', 'card-title', group.title || `Stack ${gi + 1}`));
      const acts = el('div', 'card-actions');
      const addSkill = el('button', 'btn btn-add', '+ Add Skill');
      addSkill.type = 'button';
      addSkill.addEventListener('click', () => {
        group.items.push({ name: 'New Capability', level: 'Active' });
        markDirty();
        renderSector();
      });
      const rmCol = el('button', 'btn btn-danger', 'Remove Column');
      rmCol.type = 'button';
      rmCol.addEventListener('click', () => { e.stacks.splice(gi, 1); markDirty(); renderSector(); });
      acts.append(addSkill, rmCol);
      ch.appendChild(acts);
      card.appendChild(ch);

      const fg = el('div', 'field-grid');
      fg.appendChild(makeField('Index Label', group.index, (v) => { group.index = v; }));
      fg.appendChild(makeField('Column Title', group.title, (v) => { group.title = v; }));
      card.appendChild(fg);

      const list = el('div', 'item-list');
      (group.items || []).forEach((sk, si) => {
        const row = el('div', 'item-row');
        const rh = el('div', 'item-row-head');
        rh.appendChild(el('span', 'item-tag', `SKILL 0${si + 1}`));
        const rm = el('button', 'btn btn-danger', 'Remove');
        rm.type = 'button';
        rm.addEventListener('click', () => { group.items.splice(si, 1); markDirty(); renderSector(); });
        rh.appendChild(rm);
        row.appendChild(rh);

        const sg = el('div', 'field-grid');
        sg.appendChild(makeField('Skill / Tool Name', sk.name, (v) => { sk.name = v; }));
        sg.appendChild(makeField('Level Badge', sk.level, (v) => { sk.level = v; }));
        row.appendChild(sg);
        list.appendChild(row);
      });
      card.appendChild(list);
      editorStage.appendChild(card);
    });

    // Trajectory Milestones
    const trajCard = el('div', 'editor-card');
    const th = el('div', 'card-head');
    th.appendChild(el('h3', 'card-title', 'Academic & Rocketry Trajectory'));
    const addMilestone = el('button', 'btn btn-add', '+ Add Milestone');
    addMilestone.type = 'button';
    addMilestone.addEventListener('click', () => {
      e.trajectory.push({ year: '2027 · SEM 1', title: 'New Milestone', sub: 'Details' });
      markDirty();
      renderSector();
    });
    th.appendChild(addMilestone);
    trajCard.appendChild(th);

    const tList = el('div', 'item-list');
    (e.trajectory || []).forEach((node, ti) => {
      const row = el('div', 'item-row');
      const rh = el('div', 'item-row-head');
      rh.appendChild(el('span', 'item-tag', `MILESTONE 0${ti + 1}`));
      const rm = el('button', 'btn btn-danger', 'Remove');
      rm.type = 'button';
      rm.addEventListener('click', () => { e.trajectory.splice(ti, 1); markDirty(); renderSector(); });
      rh.appendChild(rm);
      row.appendChild(rh);

      const tg = el('div', 'field-grid-3');
      tg.appendChild(makeField('Timeframe', node.year, (v) => { node.year = v; }));
      tg.appendChild(makeField('Title', node.title, (v) => { node.title = v; }));
      tg.appendChild(makeField('Subtitle', node.sub, (v) => { node.sub = v; }));
      row.appendChild(tg);
      tList.appendChild(row);
    });
    trajCard.appendChild(tList);
    editorStage.appendChild(trajCard);
  }

  /* 05 · TEMP (ENGINEERING EVENTS BLOG) */
  function renderTempEditor() {
    if (!state.temp) {
      state.temp = {
        eyebrow: 'ALT 35,786 KM · GEOSYNCHRONOUS ORBIT · FIELD LOG',
        title: 'Temp — Engineering Events & Notes.',
        lead: 'Dispatches from aerospace meetups, QUT engineering workshops, launch days, and industry talks.',
        posts: [],
      };
    }
    const t = state.temp;
    t.posts = t.posts || [];

    const addPostBtn = el('button', 'btn btn-add', '+ Add Blog Entry');
    addPostBtn.type = 'button';
    addPostBtn.addEventListener('click', () => {
      t.posts.unshift({
        id: `post-${Date.now().toString(36)}`,
        date: new Date().toISOString().slice(0, 10),
        location: 'BRISBANE / QUT',
        title: 'New Engineering Event',
        summary: 'Brief summary shown on the Temp blog card.',
        body: 'Full writeup, technical takeaways, and notes from the event.',
        tags: 'Engineering · Event',
      });
      markDirty();
      renderSector();
    });

    editorStage.appendChild(makeStageHead('SECTOR 05 // 35,786 KM · GEO', 'Temp — Engineering Blog', addPostBtn));

    const headCard = el('div', 'editor-card');
    headCard.appendChild(el('h3', 'card-title', 'Section Header'));
    const hg = el('div', 'field-grid');
    hg.appendChild(makeField('Eyebrow', t.eyebrow, (v) => { t.eyebrow = v; }));
    hg.appendChild(makeField('Title', t.title, (v) => { t.title = v; }));
    hg.appendChild(makeField('Lead Copy', t.lead, (v) => { t.lead = v; }, { multiline: true, span2: true }));
    headCard.appendChild(hg);
    editorStage.appendChild(headCard);

    t.posts.forEach((post, idx) => {
      const card = el('div', 'editor-card');
      const head = el('div', 'card-head');
      head.appendChild(el('h3', 'card-title', post.title || `Entry ${idx + 1}`));
      const acts = el('div', 'card-actions');
      const up = el('button', 'btn btn-icon', '↑');
      up.type = 'button';
      up.disabled = idx === 0;
      up.addEventListener('click', () => moveItem(t.posts, idx, -1));
      const dn = el('button', 'btn btn-icon', '↓');
      dn.type = 'button';
      dn.disabled = idx === t.posts.length - 1;
      dn.addEventListener('click', () => moveItem(t.posts, idx, 1));
      const rm = el('button', 'btn btn-danger', 'Remove Entry');
      rm.type = 'button';
      rm.addEventListener('click', () => {
        t.posts.splice(idx, 1);
        markDirty();
        renderSector();
      });
      acts.append(up, dn, rm);
      head.appendChild(acts);
      card.appendChild(head);

      const fg = el('div', 'field-grid');
      fg.appendChild(makeField('Date', post.date, (v) => { post.date = v; }, { placeholder: '2026-12-11 or 2026 · SEM 2' }));
      fg.appendChild(makeField('Event / Location Badge', post.location, (v) => { post.location = v; }));
      fg.appendChild(makeField('Entry Title', post.title, (v) => { post.title = v; }, { span2: true }));
      fg.appendChild(makeField('Card Summary', post.summary, (v) => { post.summary = v; }, { multiline: true, span2: true }));
      fg.appendChild(makeField('Full Event Writeup', post.body, (v) => { post.body = v; }, { multiline: true, span2: true }));
      fg.appendChild(makeField('Tags', post.tags, (v) => { post.tags = v; }, { span2: true }));
      card.appendChild(fg);

      editorStage.appendChild(card);
    });
  }

  /* 06 · DOWNLINK */
  function renderDownlinkEditor() {
    const d = state.downlink;
    editorStage.appendChild(makeStageHead('SECTOR 06 // 384,400 KM · LUNAR', 'Beyond Downlink'));

    const card = el('div', 'editor-card');
    card.appendChild(el('h3', 'card-title', 'Contact & Orbital Footer'));
    const fg = el('div', 'field-grid');
    fg.appendChild(makeField('Eyebrow', d.eyebrow, (v) => { d.eyebrow = v; }));
    fg.appendChild(makeField('Heading', d.title, (v) => { d.title = v; }));
    fg.appendChild(makeField('Bio / Invitation', d.sub, (v) => { d.sub = v; }, { multiline: true, span2: true }));
    fg.appendChild(makeField('Contact Email', d.email, (v) => { d.email = v; }, { span2: true }));
    fg.appendChild(
      makeField(
        'Footer Metadata Lines (one per line)',
        (d.footerMeta || []).join('\n'),
        (v) => { d.footerMeta = v.split('\n').map((s) => s.trim()).filter(Boolean); },
        { multiline: true, span2: true }
      )
    );
    card.appendChild(fg);
    editorStage.appendChild(card);

    const linkCard = el('div', 'editor-card');
    const lh = el('div', 'card-head');
    lh.appendChild(el('h3', 'card-title', 'External Downlink Buttons'));
    const addLink = el('button', 'btn btn-add', '+ Add Link');
    addLink.type = 'button';
    addLink.addEventListener('click', () => {
      d.links.push({ label: 'New Link', url: 'https://' });
      markDirty();
      renderSector();
    });
    lh.appendChild(addLink);
    linkCard.appendChild(lh);

    const list = el('div', 'item-list');
    (d.links || []).forEach((lnk, li) => {
      const row = el('div', 'item-row');
      const rh = el('div', 'item-row-head');
      rh.appendChild(el('span', 'item-tag', `LINK 0${li + 1}`));
      const rm = el('button', 'btn btn-danger', 'Remove');
      rm.type = 'button';
      rm.addEventListener('click', () => { d.links.splice(li, 1); markDirty(); renderSector(); });
      rh.appendChild(rm);
      row.appendChild(rh);

      const lg = el('div', 'field-grid');
      lg.appendChild(makeField('Button Label', lnk.label, (v) => { lnk.label = v; }));
      lg.appendChild(makeField('Destination URL', lnk.url, (v) => { lnk.url = v; }));
      row.appendChild(lg);
      list.appendChild(row);
    });
    linkCard.appendChild(list);
    editorStage.appendChild(linkCard);
  }

  /* 99 · RAW JSON & EXPORT */
  function renderRawEditor() {
    const dlBtn = el('button', 'btn btn-add', 'Download content.json');
    dlBtn.type = 'button';
    dlBtn.addEventListener('click', () => {
      const blob = new Blob([`${JSON.stringify(state, null, 2)}\n`], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'content.json';
      a.click();
      URL.revokeObjectURL(url);
    });

    editorStage.appendChild(makeStageHead('PAYLOAD INSPECTOR', 'Raw JSON & Backup Export', dlBtn));

    const card = el('div', 'editor-card');
    const ta = document.createElement('textarea');
    ta.className = 'json-viewer';
    ta.value = JSON.stringify(state, null, 2);

    const applyBtn = el('button', 'btn btn-ghost', 'Apply Edited JSON to Workspace');
    applyBtn.type = 'button';
    applyBtn.addEventListener('click', () => {
      try {
        const parsed = JSON.parse(ta.value);
        state = parsed;
        markDirty();
        showToast('JSON applied to workspace. Click Transmit to GitHub to publish.');
      } catch (err) {
        showToast(`Invalid JSON: ${err.message}`, { isError: true });
      }
    });

    card.appendChild(ta);
    card.appendChild(applyBtn);
    editorStage.appendChild(card);
  }

  window.addEventListener('beforeunload', (e) => {
    if (isDirty) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  checkSession();
})();
