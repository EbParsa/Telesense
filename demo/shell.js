/* Telesense Shared Demo Shell
 * - Configures window.TELE_CONFIG before dist/tele.umd.min.js initializes
 * - Persists cross-page sessionId and captured events in localStorage (GitHub Pages ready)
 * - Renders consistent Linear/Raycast topbar, footer, toast, and ⌘K command palette
 */
(function () {
  'use strict';

  const STORAGE_EVENTS = 'tele_demo_events_v2';
  const STORAGE_FLUSHES = 'tele_demo_flushes_v2';
  const STORAGE_SETTINGS = 'tele_demo_settings_v2';
  const SESSION_KEY = 'tele_demo_session_v2';
  const MAX_STORED = 1000;

  const PAGES = [
    { key: 'overview', title: 'Overview', href: './index.html', shortcut: '1' },
    { key: 'heatmap', title: 'Heatmap', href: './heatmap.html', shortcut: '2' },
    { key: 'sessions', title: 'Sessions', href: './sessions.html', shortcut: '3' },
    { key: 'privacy', title: 'Privacy', href: './privacy.html', shortcut: '4' },
    { key: 'config', title: 'Config', href: './config.html', shortcut: '5' },
    { key: 'api', title: 'API', href: './api.html', shortcut: '6' },
  ];

  // ── SVG Line Icons (16px, stroke 1.5, Lucide style) ─────────────────────────

  const ICON_ATTRS = 'width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

  const ICONS = {
    activity: `<svg ${ICON_ATTRS}><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>`,
    search: `<svg ${ICON_ATTRS}><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`,
    copy: `<svg ${ICON_ATTRS}><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>`,
    check: `<svg ${ICON_ATTRS}><path d="M20 6 9 17l-5-5"/></svg>`,
    trash: `<svg ${ICON_ATTRS}><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>`,
    send: `<svg ${ICON_ATTRS}><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>`,
    pause: `<svg ${ICON_ATTRS}><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>`,
    play: `<svg ${ICON_ATTRS}><polygon points="6 3 20 12 6 21 6 3"/></svg>`,
    flame: `<svg ${ICON_ATTRS}><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>`,
    shield: `<svg ${ICON_ATTRS}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    sliders: `<svg ${ICON_ATTRS}><line x1="4" x2="4" y1="21" y2="14"/><line x1="4" x2="4" y1="10" y2="3"/><line x1="12" x2="12" y1="21" y2="12"/><line x1="12" x2="12" y1="8" y2="3"/><line x1="20" x2="20" y1="21" y2="16"/><line x1="20" x2="20" y1="12" y2="3"/><line x1="2" x2="6" y1="14" y2="14"/><line x1="10" x2="14" y1="8" y2="8"/><line x1="18" x2="22" y1="16" y2="16"/></svg>`,
    book: `<svg ${ICON_ATTRS}><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>`,
    download: `<svg ${ICON_ATTRS}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>`,
    chevronRight: `<svg ${ICON_ATTRS}><path d="m9 18 6-6-6-6"/></svg>`,
    arrowRight: `<svg ${ICON_ATTRS}><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`,
    eye: `<svg ${ICON_ATTRS}><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`,
    lock: `<svg ${ICON_ATTRS}><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
    menu: `<svg ${ICON_ATTRS}><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/></svg>`,
    close: `<svg ${ICON_ATTRS}><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`,
  };

  // ── Session & Settings Persistence ──────────────────────────────────────────

  function getOrCreateSessionId() {
    try {
      let sid = sessionStorage.getItem(SESSION_KEY);
      if (!sid) {
        const ts = Date.now().toString(36);
        const rand = Math.random().toString(36).slice(2, 8).padEnd(6, '0');
        sid = `${ts}-${rand}`;
        sessionStorage.setItem(SESSION_KEY, sid);
      }
      return sid;
    } catch (_) {
      return null;
    }
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_SETTINGS);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function saveSettings(patch) {
    try {
      const next = Object.assign({}, loadSettings(), patch);
      if (patch.capture) {
        next.capture = Object.assign({}, loadSettings().capture || {}, patch.capture);
      }
      localStorage.setItem(STORAGE_SETTINGS, JSON.stringify(next));
      return next;
    } catch (_) {
      return {};
    }
  }

  function getStoredEvents() {
    try {
      const raw = localStorage.getItem(STORAGE_EVENTS);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function setStoredEvents(events) {
    try {
      localStorage.setItem(STORAGE_EVENTS, JSON.stringify(events.slice(-MAX_STORED)));
    } catch (_) {}
  }

  function getStoredFlushes() {
    try {
      const raw = localStorage.getItem(STORAGE_FLUSHES);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function appendFlushRecord(count) {
    try {
      const list = getStoredFlushes();
      list.push({ ts: Date.now(), count });
      localStorage.setItem(STORAGE_FLUSHES, JSON.stringify(list.slice(-100)));
    } catch (_) {}
  }

  // ── Configure window.TELE_CONFIG before tele.umd.min.js executes ────────────

  const subscribers = new Set();
  const flushSubscribers = new Set();
  let isCapturing = true;
  let toastTimer = null;

  const savedSettings = loadSettings();
  const persistedSessionId = getOrCreateSessionId();

  window.TELE_CONFIG = Object.assign(
    {},
    savedSettings,
    {
      endpoint: '',
      supabaseUrl: '',
      supabaseAnonKey: '',
      sessionId: persistedSessionId || undefined,
      onEvent(ev) {
        const current = getStoredEvents();
        current.push(ev);
        setStoredEvents(current);
        subscribers.forEach((fn) => {
          try { fn(ev); } catch (_) {}
        });
        updateStatusPill();
      },
      onFlush(events) {
        appendFlushRecord(events.length);
        flushSubscribers.forEach((fn) => {
          try { fn(events); } catch (_) {}
        });
        updateStatusPill();
      },
    }
  );

  // ── Formatting & Utilities ──────────────────────────────────────────────────

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatTime(ts) {
    const d = new Date(ts);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const ss = String(d.getSeconds()).padStart(2, '0');
    const ms = String(d.getMilliseconds()).padStart(3, '0');
    return `${hh}:${mm}:${ss}.${ms}`;
  }

  function eventBadgeClass(type) {
    if (type === 'click' || type === 'touchstart') return 'badge-blue';
    if (type === 'keydown' || type === 'keyup') return 'badge';
    if (type === 'scroll' || type === 'visibility' || type === 'resize') return 'badge';
    if (type === 'mousemove' || type === 'touchmove') return 'badge';
    return 'badge-emerald';
  }

  function describeEvent(ev) {
    if (!ev) return '';
    switch (ev.type) {
      case 'click': {
        const el = ev.element
          ? `${ev.element.tag}${ev.element.id ? '#' + ev.element.id : ''}`
          : 'document';
        return `${ev.button || 'left'} (${ev.x ?? 0}, ${ev.y ?? 0}) on ${el}`;
      }
      case 'mousemove':
        return `x:${ev.x ?? 0} y:${ev.y ?? 0}`;
      case 'scroll':
        return `y:${ev.scrollY ?? 0}px (${ev.percentY ?? 0}%)`;
      case 'keydown':
      case 'keyup': {
        const target = ev.target
          ? `${ev.target.tag}${ev.target.id ? '#' + ev.target.id : ''}`
          : 'document';
        return `key=${ev.key} on ${target}`;
      }
      case 'visibility':
        return `state=${ev.state}`;
      case 'resize':
        return `${ev.width}x${ev.height}`;
      case 'touchstart':
      case 'touchmove':
      case 'touchend':
        return `touches=${ev.touches ?? 0} (${ev.x ?? 0}, ${ev.y ?? 0})`;
      default: {
        const extra = Object.keys(ev)
          .filter((k) => !['type', 'ts', 'sessionId', 'page'].includes(k))
          .map((k) => `${k}=${JSON.stringify(ev[k])}`)
          .join(' ');
        return extra || ev.page || '';
      }
    }
  }

  function toast(message) {
    let el = document.getElementById('tele-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'tele-toast';
      el.className = 'toast';
      document.body.appendChild(el);
    }
    el.innerHTML = `<span style="color:var(--accent-emerald);display:inline-flex">${ICONS.check}</span><span>${escapeHtml(message)}</span>`;
    el.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('visible'), 2200);
  }

  async function copyText(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      toast(label || 'Copied to clipboard');
      return true;
    } catch (_) {
      toast('Copy failed');
      return false;
    }
  }

  // ── Shared Heatmap Renderer (Ice-Blue -> White Core) ────────────────────────

  function renderHeatmapCanvas(canvas, points, options = {}) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, Math.round(options.width || rect.width || canvas.width));
    const height = Math.max(1, Math.round(options.height || rect.height || canvas.height));
    const dpr = window.devicePixelRatio || 1;

    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    if (!points || !points.length) return;

    const radius = options.radius || 32;
    const opacity = options.opacity ?? 0.88;

    // Offscreen alpha accumulator at 1x CSS resolution for clean colorizing
    const off = document.createElement('canvas');
    off.width = width;
    off.height = height;
    const octx = off.getContext('2d');

    const stamp = (cx, cy, r, weight) => {
      const grad = octx.createRadialGradient(cx, cy, 0, cx, cy, r);
      grad.addColorStop(0, `rgba(255, 255, 255, ${Math.min(1, weight)})`);
      grad.addColorStop(0.5, `rgba(255, 255, 255, ${Math.min(1, weight * 0.4)})`);
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      octx.fillStyle = grad;
      octx.beginPath();
      octx.arc(cx, cy, r, 0, Math.PI * 2);
      octx.fill();
    };

    let prevMove = null;
    points.forEach((pt) => {
      const px = typeof pt.nx === 'number' ? pt.nx * width : pt.x;
      const py = typeof pt.ny === 'number' ? pt.ny * height : pt.y;
      const weight = pt.weight || 0.35;
      const isClick = pt.type === 'click';
      const r = isClick ? radius * 1.15 : radius * 0.78;

      if (!isClick && prevMove && !pt.strokeBreak) {
        const dt = typeof pt.ts === 'number' && typeof prevMove.ts === 'number' ? pt.ts - prevMove.ts : 0;
        const dx = px - prevMove.x;
        const dy = py - prevMove.y;
        const dist = Math.hypot(dx, dy);
        if (dt <= 260 && dist > 8 && dist <= 160) {
          const steps = Math.min(18, Math.floor(dist / 8));
          for (let s = 1; s < steps; s++) {
            const t = s / steps;
            stamp(prevMove.x + dx * t, prevMove.y + dy * t, r, weight * 0.72);
          }
        }
      }

      stamp(px, py, r, weight);
      prevMove = isClick ? null : { x: px, y: py, ts: pt.ts };
    });

    const img = octx.getImageData(0, 0, width, height);
    const data = img.data;

    // Ice-Blue density ramp: slate-blue (#1d4ed8) -> steel-blue (#3b82f6) -> ice (#93c5fd) -> white (#ffffff)
    for (let i = 0; i < data.length; i += 4) {
      const alpha = data[i + 3];
      if (alpha === 0) continue;
      const t = alpha / 255;
      let r, g, b;
      if (t < 0.45) {
        const k = t / 0.45;
        r = Math.round(29 + (59 - 29) * k);
        g = Math.round(78 + (130 - 78) * k);
        b = Math.round(216 + (246 - 216) * k);
      } else if (t < 0.8) {
        const k = (t - 0.45) / 0.35;
        r = Math.round(59 + (147 - 59) * k);
        g = Math.round(130 + (197 - 130) * k);
        b = Math.round(246 + (253 - 246) * k);
      } else {
        const k = (t - 0.8) / 0.2;
        r = Math.round(147 + (255 - 147) * k);
        g = Math.round(197 + (255 - 197) * k);
        b = Math.round(253 + (255 - 253) * k);
      }
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = Math.round(alpha * opacity);
    }

    octx.putImageData(img, 0, 0);
    ctx.drawImage(off, 0, 0, width, height);
  }

  // ── UI Chrome: Topbar, Footer, ⌘K Palette ───────────────────────────────────

  function updateStatusPill() {
    const qEl = document.getElementById('tele-shell-queue');
    const dotEl = document.getElementById('tele-shell-dot');
    const sidEl = document.getElementById('tele-shell-sid');
    if (window.tele) {
      if (qEl) qEl.textContent = String(window.tele.getQueue().length);
      if (sidEl) sidEl.textContent = window.tele.sessionId.slice(0, 11);
    }
    if (dotEl) {
      dotEl.classList.toggle('paused', !isCapturing);
    }
  }

  function renderTopbar(activeKey) {
    const header = document.getElementById('tele-topbar');
    if (!header) return;

    const links = PAGES.map((p) => {
      const cls = p.key === activeKey ? 'nav-link active' : 'nav-link';
      return `<a class="${cls}" href="${p.href}">${p.title}</a>`;
    }).join('');

    const mobileLinks = PAGES.map((p) => {
      const cls = p.key === activeKey ? 'mobile-nav-link active' : 'mobile-nav-link';
      return `<a class="${cls}" href="${p.href}"><span>${p.title}</span><span style="color:var(--text-muted);display:inline-flex">${ICONS.chevronRight}</span></a>`;
    }).join('');

    const sid = window.tele ? window.tele.sessionId.slice(0, 11) : 'init…';
    const qLen = window.tele ? window.tele.getQueue().length : 0;

    header.className = 'topbar';
    header.innerHTML = `
      <div class="topbar-inner">
        <div class="topbar-left">
          <a href="./index.html" class="brand" aria-label="Telesense Home">
            <span class="brand-mark">${ICONS.activity}</span>
            <span>Telesense</span>
          </a>
          <nav class="nav-links" aria-label="Primary">${links}</nav>
        </div>
        <div class="topbar-right">
          <div class="status-pill" title="Current session ID and in-memory queue size">
            <span id="tele-shell-dot" class="status-dot"></span>
            <span id="tele-shell-sid" class="hide-sm">${escapeHtml(sid)}</span>
            <span class="status-sep hide-sm"></span>
            <span>Q:<strong id="tele-shell-queue" style="color:var(--text-primary);font-weight:500">${qLen}</strong></span>
          </div>
          <button type="button" class="cmdk-trigger" id="tele-cmdk-btn" aria-label="Open command palette">
            ${ICONS.search}
            <span class="hide-sm">Commands</span>
            <kbd>⌘K</kbd>
          </button>
          <button type="button" class="menu-trigger" id="tele-menu-btn" aria-label="Toggle navigation menu" aria-expanded="false" aria-controls="tele-mobile-drawer">
            <span data-icon="menu">${ICONS.menu}</span>
            <span data-icon="close" hidden>${ICONS.close}</span>
          </button>
        </div>
      </div>
      <div class="mobile-drawer" id="tele-mobile-drawer" hidden>
        <nav class="mobile-nav-list" aria-label="Mobile navigation">${mobileLinks}</nav>
        <div class="mobile-drawer-actions">
          <button type="button" class="btn btn-sm btn-accent" id="mob-flush-btn">Flush</button>
          <button type="button" class="btn btn-sm" id="mob-pause-btn">${isCapturing ? 'Pause' : 'Resume'}</button>
          <button type="button" class="btn btn-sm btn-danger" id="mob-reset-btn">Reset</button>
        </div>
      </div>
    `;

    document.getElementById('tele-cmdk-btn').addEventListener('click', () => openCmdk('button'));

    const menuBtn = document.getElementById('tele-menu-btn');
    const drawer = document.getElementById('tele-mobile-drawer');
    const menuIcon = menuBtn.querySelector('[data-icon="menu"]');
    const closeIcon = menuBtn.querySelector('[data-icon="close"]');

    const setDrawer = (open) => {
      drawer.hidden = !open;
      drawer.classList.toggle('open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      if (menuIcon) menuIcon.hidden = open;
      if (closeIcon) closeIcon.hidden = !open;
    };

    menuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const next = !drawer.classList.contains('open');
      setDrawer(next);
      if (window.tele) window.tele.track('nav_drawer_toggle', { open: next });
    });

    drawer.querySelectorAll('.mobile-nav-link').forEach((link) => {
      link.addEventListener('click', () => setDrawer(false));
    });

    document.addEventListener('click', (e) => {
      if (drawer.classList.contains('open') && e.target && e.target.isConnected && !header.contains(e.target)) {
        setDrawer(false);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('open')) {
        setDrawer(false);
      }
    });

    document.getElementById('mob-flush-btn').addEventListener('click', () => {
      setDrawer(false);
      flushNow();
    });
    document.getElementById('mob-pause-btn').addEventListener('click', () => {
      toggleCapture();
      document.getElementById('mob-pause-btn').textContent = isCapturing ? 'Pause' : 'Resume';
    });
    document.getElementById('mob-reset-btn').addEventListener('click', () => {
      setDrawer(false);
      resetAll();
    });
    window.addEventListener('tele:capture-state', (e) => {
      const mobPause = document.getElementById('mob-pause-btn');
      if (mobPause) mobPause.textContent = e.detail.active ? 'Pause' : 'Resume';
    });
  }

  function renderFooter() {
    const footer = document.getElementById('tele-footer');
    if (!footer) return;
    footer.className = 'footer';
    footer.innerHTML = `
      <div class="footer-inner">
        <div style="display:flex;align-items:center;gap:12px;">
          <span>Telesense v0.2.0</span>
          <span style="color:var(--border-strong)">·</span>
          <span>Zero dependencies · &lt;20 kB minified</span>
          <span style="color:var(--border-strong)">·</span>
          <span>MIT License</span>
        </div>
        <div style="display:flex;align-items:center;gap:16px;">
          <a href="https://github.com/EbParsa/Telesense" target="_blank" rel="noopener noreferrer" style="color:var(--text-secondary)">GitHub</a>
          <a href="https://www.npmjs.com/package/telesense" target="_blank" rel="noopener noreferrer" style="color:var(--text-secondary)">npm</a>
          <span>Press <kbd>⌘K</kbd> for commands</span>
        </div>
      </div>
    `;
  }

  // ── Command Palette (⌘K) ────────────────────────────────────────────────────

  let cmdkBackdrop = null;
  let cmdkActiveIdx = 0;
  let cmdkFiltered = [];
  const customActions = [];

  function getCommandList() {
    const pageCmds = PAGES.map((p) => ({
      id: `nav-${p.key}`,
      group: 'Navigate',
      label: `Go to ${p.title}`,
      shortcut: p.shortcut,
      icon: ICONS.arrowRight,
      run: () => {
        if (window.tele) window.tele.track('cmdk_navigate', { target: p.key });
        window.location.href = p.href;
      },
    }));

    const teleCmds = [
      {
        id: 'flush',
        group: 'Telemetry',
        label: 'Flush pending queue now',
        shortcut: 'F',
        icon: ICONS.send,
        run: () => flushNow(),
      },
      {
        id: 'toggle-capture',
        group: 'Telemetry',
        label: isCapturing ? 'Pause SDK capture' : 'Resume SDK capture',
        shortcut: 'P',
        icon: isCapturing ? ICONS.pause : ICONS.play,
        run: () => toggleCapture(),
      },
      {
        id: 'copy-sid',
        group: 'Telemetry',
        label: 'Copy current session ID',
        shortcut: 'C',
        icon: ICONS.copy,
        run: () => window.tele && copyText(window.tele.sessionId, 'Session ID copied'),
      },
      {
        id: 'clear-store',
        group: 'Telemetry',
        label: 'Reset stored events & queue',
        shortcut: 'R',
        icon: ICONS.trash,
        run: () => resetAll(),
      },
    ];

    return [...customActions, ...teleCmds, ...pageCmds];
  }

  function renderCmdkList(query) {
    const listEl = document.getElementById('tele-cmdk-list');
    if (!listEl) return;

    const q = (query || '').trim().toLowerCase();
    const all = getCommandList();
    cmdkFiltered = q
      ? all.filter((item) => item.label.toLowerCase().includes(q) || item.group.toLowerCase().includes(q))
      : all;

    if (cmdkActiveIdx >= cmdkFiltered.length) cmdkActiveIdx = 0;

    if (!cmdkFiltered.length) {
      listEl.innerHTML = `<div style="padding:20px;text-align:center;color:var(--text-muted);font-size:13px">No matching commands</div>`;
      return;
    }

    let html = '';
    let lastGroup = '';
    cmdkFiltered.forEach((item, idx) => {
      if (item.group !== lastGroup) {
        lastGroup = item.group;
        html += `<div class="cmdk-group-label">${escapeHtml(lastGroup)}</div>`;
      }
      const activeCls = idx === cmdkActiveIdx ? 'cmdk-item active' : 'cmdk-item';
      html += `
        <button type="button" class="${activeCls}" data-cmd-idx="${idx}">
          <span class="cmdk-item-left">${item.icon}<span>${escapeHtml(item.label)}</span></span>
          ${item.shortcut ? `<kbd>${escapeHtml(item.shortcut)}</kbd>` : ''}
        </button>
      `;
    });

    listEl.innerHTML = html;
    listEl.querySelectorAll('.cmdk-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.cmdIdx);
        executeCmdk(idx);
      });
    });
  }

  function executeCmdk(idx) {
    const item = cmdkFiltered[idx];
    closeCmdk();
    if (item && typeof item.run === 'function') item.run();
  }

  function openCmdk(source) {
    if (!cmdkBackdrop) {
      cmdkBackdrop = document.createElement('div');
      cmdkBackdrop.className = 'cmdk-backdrop';
      cmdkBackdrop.innerHTML = `
        <div class="cmdk-dialog" role="dialog" aria-modal="true" aria-label="Command palette">
          <div class="cmdk-input-row">
            ${ICONS.search}
            <input type="text" class="cmdk-input" id="tele-cmdk-input" placeholder="Type a command or jump to page">
            <kbd>Esc</kbd>
          </div>
          <div class="cmdk-list" id="tele-cmdk-list"></div>
          <div class="cmdk-footer">
            <span>↑↓ Navigate · ↵ Select</span>
            <span>Tracked via tele.track()</span>
          </div>
        </div>
      `;
      document.body.appendChild(cmdkBackdrop);

      cmdkBackdrop.addEventListener('click', (e) => {
        if (e.target === cmdkBackdrop) closeCmdk();
      });

      const input = document.getElementById('tele-cmdk-input');
      input.addEventListener('input', () => {
        cmdkActiveIdx = 0;
        renderCmdkList(input.value);
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (cmdkFiltered.length) {
            cmdkActiveIdx = (cmdkActiveIdx + 1) % cmdkFiltered.length;
            renderCmdkList(input.value);
          }
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (cmdkFiltered.length) {
            cmdkActiveIdx = (cmdkActiveIdx - 1 + cmdkFiltered.length) % cmdkFiltered.length;
            renderCmdkList(input.value);
          }
        } else if (e.key === 'Enter') {
          e.preventDefault();
          executeCmdk(cmdkActiveIdx);
        } else if (e.key === 'Escape') {
          e.preventDefault();
          closeCmdk();
        }
      });
    }

    if (window.tele) {
      window.tele.track('command_palette_open', { source: source || 'keyboard' });
    }
    cmdkActiveIdx = 0;
    cmdkBackdrop.classList.add('open');
    const input = document.getElementById('tele-cmdk-input');
    input.value = '';
    renderCmdkList('');
    setTimeout(() => input.focus(), 10);
  }

  function closeCmdk() {
    if (cmdkBackdrop) cmdkBackdrop.classList.remove('open');
  }

  // ── Core Telemetry Actions ──────────────────────────────────────────────────

  function flushNow() {
    if (!window.tele) return Promise.resolve();
    const count = window.tele.getQueue().length;
    return window.tele.flush().then(() => {
      updateStatusPill();
      toast(count ? `Flushed ${count} event${count === 1 ? '' : 's'}` : 'Queue is empty');
    });
  }

  function toggleCapture() {
    if (!window.tele) return;
    if (isCapturing) {
      window.tele.stop();
      isCapturing = false;
      toast('Telemetry capture paused');
    } else {
      window.tele.start();
      isCapturing = true;
      toast('Telemetry capture active');
    }
    updateStatusPill();
    window.dispatchEvent(new CustomEvent('tele:capture-state', { detail: { active: isCapturing } }));
  }

  function resetAll() {
    if (window.tele) window.tele.reset();
    setStoredEvents([]);
    try { localStorage.removeItem(STORAGE_FLUSHES); } catch (_) {}
    updateStatusPill();
    window.dispatchEvent(new CustomEvent('tele:reset'));
    toast('Cleared stored events and queue');
  }

  // ── Global Keyboard Shortcuts ───────────────────────────────────────────────

  function isEditable(el) {
    if (!el) return false;
    const tag = (el.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable;
  }

  function bindGlobalKeys() {
    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (cmdkBackdrop && cmdkBackdrop.classList.contains('open')) {
          closeCmdk();
        } else {
          openCmdk('shortcut');
        }
        return;
      }

      if (cmdkBackdrop && cmdkBackdrop.classList.contains('open')) return;
      if (e.metaKey || e.ctrlKey || e.altKey || isEditable(e.target)) return;

      const key = e.key.toLowerCase();
      if (key === 'f') {
        e.preventDefault();
        flushNow();
      } else if (key === 'r') {
        e.preventDefault();
        resetAll();
      } else if (key === 'p') {
        e.preventDefault();
        toggleCapture();
      } else if (['1', '2', '3', '4', '5', '6'].includes(key)) {
        const page = PAGES.find((p) => p.shortcut === key);
        if (page) window.location.href = page.href;
      }
    });
  }

  // ── Boot on DOMContentLoaded ────────────────────────────────────────────────

  function init() {
    const activeKey = document.body.dataset.page || 'overview';
    renderTopbar(activeKey);
    renderFooter();
    bindGlobalKeys();
    updateStatusPill();

    // Refresh queue counter periodically for clean visual parity
    setInterval(updateStatusPill, 400);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  function createTapDeduper(windowMs = 450, radiusPx = 24) {
    let lastTouch = null;
    return function shouldIgnore(ev) {
      if (!ev) return true;
      if (ev.type === 'touchstart') {
        lastTouch = { x: ev.x, y: ev.y, ts: ev.ts || Date.now() };
        return false;
      }
      if (ev.type === 'click' && lastTouch) {
        const dt = (ev.ts || Date.now()) - lastTouch.ts;
        const dist = Math.hypot((ev.x || 0) - (lastTouch.x || 0), (ev.y || 0) - (lastTouch.y || 0));
        if (dt <= windowMs && dist <= radiusPx) {
          lastTouch = null;
          return true;
        }
      }
      return false;
    };
  }

  function spawnTapRipple(container, x, y) {
    if (!container) return;
    const el = document.createElement('span');
    el.className = 'tap-ripple';
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    container.appendChild(el);
    setTimeout(() => el.remove(), 300);
  }

  // ── Public Helper Namespace ─────────────────────────────────────────────────

  window.TeleShell = {
    PAGES,
    ICONS,
    getStoredEvents,
    setStoredEvents,
    getStoredFlushes,
    loadSettings,
    saveSettings,
    subscribe(fn) {
      subscribers.add(fn);
      return () => subscribers.delete(fn);
    },
    onFlush(fn) {
      flushSubscribers.add(fn);
      return () => flushSubscribers.delete(fn);
    },
    registerCommand(cmd) {
      customActions.push(cmd);
    },
    isCapturing: () => isCapturing,
    toggleCapture,
    flushNow,
    resetAll,
    updateStatusPill,
    openCmdk,
    toast,
    copyText,
    escapeHtml,
    formatTime,
    eventBadgeClass,
    describeEvent,
    renderHeatmapCanvas,
    createTapDeduper,
    spawnTapRipple,
  };
})();
