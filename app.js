'use strict';

/* =========================================================================
   Syron — Sumi-e Edition 🍁
   Japanese ink-painting background + falling maple leaves + dashboard
   with real site favicons and customizable quick actions.
   ========================================================================= */

const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const rand  = (min, max) => min + Math.random() * (max - min);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/* =========================================================================
   0. HELPERS
   ========================================================================= */

function toast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('show'), 2200);
}

function openUrl(url) {
  if (!url) return;
  if (url.startsWith('chrome://')) {
    if (window.chrome?.tabs?.create) {
      chrome.tabs.create({ url });
    } else {
      toast('This shortcut works in the extension version');
    }
    return;
  }
  window.open(url, '_blank', 'noopener');
}

/* real favicon for a url; falls back to an emoji glyph for chrome:// */
function faviconFor(url, size = 64) {
  try {
    const u = new URL(url);
    if (u.protocol === 'chrome:') return null;
    return `https://www.google.com/s2/favicons?domain=${u.hostname}&sz=${size}`;
  } catch {
    return null;
  }
}

/* returns an <img> with the real favicon, or a <span> with the fallback glyph */
function iconEl(url, fallbackGlyph, cls, size = 64) {
  const src = faviconFor(url, size);
  if (src) {
    const img = document.createElement('img');
    img.src = src;
    img.alt = '';
    img.loading = 'lazy';
    if (cls) img.className = cls;
    img.addEventListener('error', () => {
      const span = document.createElement('span');
      span.textContent = fallbackGlyph;
      if (cls) span.className = cls;
      img.replaceWith(span);
    });
    return img;
  }
  const span = document.createElement('span');
  span.textContent = fallbackGlyph;
  if (cls) span.className = cls;
  return span;
}

/* =========================================================================
   1. FALLING MAPLE LEAVES 🍁
   ========================================================================= */

class Leaves {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.leaves = [];
    this.count = prefersReduced ? 0 : 26;
    this.resize = this.resize.bind(this);
    window.addEventListener('resize', this.resize);
    this.resize();
    for (let i = 0; i < this.count; i++) {
      this.leaves.push(this.spawn(true));
    }
    if (!prefersReduced) this.loop();
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  spawn(anywhere = false) {
    const w = this.canvas.width;
    const h = this.canvas.height;
    return {
      x: rand(-40, w + 40),
      y: anywhere ? rand(-h * 0.1, h) : rand(-80, -20),
      size: rand(5, 11),
      vy: rand(0.35, 1.05),
      vx: rand(-0.25, 0.45),
      swing: rand(0.4, 1.3),
      phase: rand(0, Math.PI * 2),
      rot: rand(0, Math.PI * 2),
      vr: rand(-0.02, 0.02),
      flutter: rand(0.8, 2.2),
      color: Math.random() < 0.62
        ? `rgba(224, 74, 69, ${rand(0.5, 0.85).toFixed(2)})`     /* maple red */
        : Math.random() < 0.5
          ? `rgba(178, 42, 38, ${rand(0.45, 0.8).toFixed(2)})`   /* deep crimson */
          : `rgba(233, 118, 82, ${rand(0.4, 0.75).toFixed(2)})`, /* autumn orange */
    };
  }

  drawLeaf(p, t) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(p.x + Math.sin(t * p.swing + p.phase) * 22, p.y);
    ctx.rotate(p.rot);
    /* flutter: leaf appears to flip as it falls */
    ctx.scale(1, 0.65 + 0.3 * Math.sin(t * p.flutter + p.phase));
    ctx.fillStyle = p.color;
    /* simple maple-ish leaf: pointed teardrop with side lobes */
    const s = p.size;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.9, -s * 0.4, s * 0.7, s * 0.5, 0, s);
    ctx.bezierCurveTo(-s * 0.7, s * 0.5, -s * 0.9, -s * 0.4, 0, -s);
    ctx.fill();
    ctx.restore();
  }

  loop() {
    const step = () => {
      const ctx = this.ctx;
      const w = this.canvas.width;
      const h = this.canvas.height;
      const t = performance.now() / 1000;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < this.leaves.length; i++) {
        const p = this.leaves[i];
        p.y += p.vy;
        p.x += p.vx;
        p.rot += p.vr;
        if (p.y > h + 30 || p.x < -80 || p.x > w + 80) {
          this.leaves[i] = this.spawn();
        }
        this.drawLeaf(p, t);
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
}

/* =========================================================================
   2. CLOCK
   ========================================================================= */

function startClock() {
  const big = document.getElementById('clock-big');
  const date = document.getElementById('clock-date');
  const tray = document.getElementById('tray-time');

  const tick = () => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    if (big) big.textContent = `${hh}:${mm}`;
    if (tray) tray.textContent = `${hh}:${mm}`;
    if (date) {
      date.textContent = now.toLocaleDateString('en-US', {
        weekday: 'long', month: 'long', day: 'numeric',
      });
    }
    /* greeting */
    const g = document.querySelector('.g-small');
    if (g) {
      const h = now.getHours();
      const jp = h < 12 ? 'おはよう' : h < 18 ? 'こんにちは' : 'こんばんは';
      const en = h < 12 ? 'GOOD MORNING' : h < 18 ? 'GOOD AFTERNOON' : 'GOOD EVENING';
      g.textContent = `${jp} · ${en}`;
    }
  };
  tick();
  setInterval(tick, 1000);
}

/* =========================================================================
   3. WIDGETS (system bars — simulated)
   ========================================================================= */

function startWidgets() {
  const bars = [
    { bar: 'bar-cpu', val: 'w-cpu', base: 34, jitter: 22 },
    { bar: 'bar-ram', val: 'w-ram', base: 58, jitter: 12 },
    { bar: 'bar-gpu', val: 'w-gpu', base: 22, jitter: 26 },
    { bar: 'bar-net', val: 'w-net', base: 45, jitter: 30 },
    { bar: 'bar-bat', val: 'w-bat', base: 86, jitter: 3 },
  ];

  const update = () => {
    for (const b of bars) {
      const el = document.getElementById(b.bar);
      const vl = document.getElementById(b.val);
      if (!el) continue;
      const v = clamp(Math.round(b.base + rand(-b.jitter, b.jitter)), 3, 99);
      el.style.width = v + '%';
      if (vl) vl.textContent = v + '%';
    }
  };
  update();
  setInterval(update, 3200);
}

/* =========================================================================
   4. QUICK ACTIONS — customizable, persisted in localStorage
   ========================================================================= */

const QA_KEY = 'syron.quickactions.v2';

const QA_COLORS = ['#E04A45', '#C9302B', '#C9A227', '#E97652', '#8E8E8E', '#4F8CFF', '#3DDC84', '#B583E8'];

const QA_DEFAULTS = [
  { name: 'YouTube',     sub: 'Videos',      icon: '▶',  color: '#E04A45', url: 'https://youtube.com' },
  { name: 'GitHub',      sub: 'Code',        icon: '⌥',  color: '#8E8E8E', url: 'https://github.com' },
  { name: 'ChatGPT',     sub: 'AI chat',     icon: '✦',  color: '#3DDC84', url: 'https://chatgpt.com' },
  { name: 'Claude',      sub: 'AI assistant',icon: '✳',  color: '#E97652', url: 'https://claude.ai' },
  { name: 'Gmail',       sub: 'Email',       icon: '✉',  color: '#C9302B', url: 'https://mail.google.com' },
  { name: 'Calendar',    sub: 'Schedule',    icon: '▦',  color: '#4F8CFF', url: 'https://calendar.google.com' },
  { name: 'Crunchyroll', sub: 'Anime',       icon: '🍥', color: '#E97652', url: 'https://crunchyroll.com' },
  { name: 'Spotify',     sub: 'Music',       icon: '♪',  color: '#3DDC84', url: 'https://open.spotify.com' },
  { name: 'Downloads',   sub: 'Files',       icon: '⇩',  color: '#C9A227', url: 'chrome://downloads' },
];

function loadQA() {
  try {
    const raw = localStorage.getItem(QA_KEY);
    if (!raw) return structuredClone(QA_DEFAULTS);
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.length) return structuredClone(QA_DEFAULTS);
    return parsed;
  } catch {
    return structuredClone(QA_DEFAULTS);
  }
}

function saveQA(items) {
  try { localStorage.setItem(QA_KEY, JSON.stringify(items)); } catch { /* ignore */ }
}

function startQuickActions() {
  const grid = document.getElementById('quick-grid');
  const modal = document.getElementById('qa-modal');
  if (!grid || !modal) return;

  const fName = document.getElementById('qa-name');
  const fSub  = document.getElementById('qa-sub');
  const fUrl  = document.getElementById('qa-url');
  const fIcon = document.getElementById('qa-icon');
  const swatchWrap = document.getElementById('qa-swatches');
  const btnSave   = document.getElementById('qa-save');
  const btnCancel = document.getElementById('qa-cancel');
  const btnReset  = document.getElementById('qa-reset');

  let items = loadQA();
  let editIndex = -1;
  let selColor = QA_COLORS[0];

  /* swatches */
  swatchWrap.innerHTML = '';
  for (const c of QA_COLORS) {
    const b = document.createElement('button');
    b.className = 'swatch';
    b.style.setProperty('--sw', c);
    b.dataset.color = c;
    b.addEventListener('click', () => {
      selColor = c;
      swatchWrap.querySelectorAll('.swatch').forEach(s => s.classList.toggle('sel', s === b));
    });
    swatchWrap.appendChild(b);
  }

  const selectSwatch = (color) => {
    selColor = color;
    let found = false;
    swatchWrap.querySelectorAll('.swatch').forEach(s => {
      const is = s.dataset.color.toLowerCase() === (color || '').toLowerCase();
      s.classList.toggle('sel', is);
      if (is) found = true;
    });
    if (!found) swatchWrap.querySelectorAll('.swatch').forEach(s => s.classList.remove('sel'));
  };

  const render = () => {
    grid.innerHTML = '';
    items.forEach((item, i) => {
      const card = document.createElement('button');
      card.className = 'qa-card';
      card.style.setProperty('--qc', item.color || '#E04A45');
      card.title = item.url;

      const icon = document.createElement('div');
      icon.className = 'qa-icon';
      icon.appendChild(iconEl(item.url, item.icon || '✦', '', 128));

      const name = document.createElement('div');
      name.className = 'qa-name';
      name.textContent = item.name;

      const sub = document.createElement('div');
      sub.className = 'qa-sub';
      sub.textContent = item.sub || '';

      const edit = document.createElement('button');
      edit.className = 'qa-edit';
      edit.textContent = '✎';
      edit.title = 'Edit shortcut';
      edit.addEventListener('click', (e) => {
        e.stopPropagation();
        openEdit(i);
      });

      card.appendChild(icon);
      card.appendChild(name);
      card.appendChild(sub);
      card.appendChild(edit);
      card.addEventListener('click', () => openUrl(item.url));
      grid.appendChild(card);
    });
  };

  const openEdit = (i) => {
    editIndex = i;
    const item = items[i];
    fName.value = item.name || '';
    fSub.value  = item.sub || '';
    fUrl.value  = item.url || '';
    fIcon.value = item.icon || '';
    selectSwatch(item.color || QA_COLORS[0]);
    modal.classList.add('open');
    setTimeout(() => fName.focus(), 80);
  };

  const closeModal = () => {
    modal.classList.remove('open');
    editIndex = -1;
  };

  btnSave.addEventListener('click', () => {
    if (editIndex < 0) return closeModal();
    let url = fUrl.value.trim();
    if (url && !/^(https?|chrome):\/\//i.test(url)) url = 'https://' + url;
    items[editIndex] = {
      name: fName.value.trim() || 'Untitled',
      sub: fSub.value.trim(),
      icon: fIcon.value.trim() || '✦',
      color: selColor,
      url,
    };
    saveQA(items);
    render();
    closeModal();
    toast('Shortcut saved ✓');
  });

  btnCancel.addEventListener('click', closeModal);

  btnReset.addEventListener('click', () => {
    items = structuredClone(QA_DEFAULTS);
    saveQA(items);
    render();
    closeModal();
    toast('Shortcuts reset to defaults');
  });

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('open')) closeModal();
  });

  render();
}

/* =========================================================================
   5. DOCK
   ========================================================================= */

/* crisp line-art SVGs for chrome:// pages (favicons don't exist for those) */
const DOCK_SVGS = {
  downloads: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v11"/><path d="M7 10l5 5 5-5"/><path d="M4 19h16"/></svg>',
  history:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  settings:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.6 1.6 0 0 0 .32 1.77l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.6 1.6 0 0 0-1.77-.32 1.6 1.6 0 0 0-.97 1.47V21a2 2 0 1 1-4 0v-.09a1.6 1.6 0 0 0-1.05-1.47 1.6 1.6 0 0 0-1.77.32l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.6 1.6 0 0 0 .32-1.77 1.6 1.6 0 0 0-1.47-.97H3a2 2 0 1 1 0-4h.09a1.6 1.6 0 0 0 1.47-1.05 1.6 1.6 0 0 0-.32-1.77l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.6 1.6 0 0 0 1.77.32H9a1.6 1.6 0 0 0 .97-1.47V3a2 2 0 1 1 4 0v.09a1.6 1.6 0 0 0 .97 1.47 1.6 1.6 0 0 0 1.77-.32l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.6 1.6 0 0 0-.32 1.77V9a1.6 1.6 0 0 0 1.47.97H21a2 2 0 1 1 0 4h-.09a1.6 1.6 0 0 0-1.47.97z"/></svg>',
};

const DOCK_ITEMS = [
  { label: 'YouTube',   glyph: '▶', url: 'https://youtube.com' },
  { label: 'GitHub',    glyph: '⌥', url: 'https://github.com' },
  { label: 'Gmail',     glyph: '✉', url: 'https://mail.google.com' },
  { label: 'Claude',    glyph: '✳', url: 'https://claude.ai' },
  { label: 'ChatGPT',   glyph: '✦', url: 'https://chatgpt.com' },
  { label: 'Spotify',   glyph: '♪', url: 'https://open.spotify.com' },
  { label: 'Notion',    glyph: '◫', url: 'https://notion.so' },
  { label: 'Downloads', svg: 'downloads', url: 'chrome://downloads' },
  { label: 'History',   svg: 'history',   url: 'chrome://history' },
  { label: 'Settings',  svg: 'settings',  url: 'chrome://settings' },
];

function startDock() {
  const dock = document.getElementById('dock');
  if (!dock) return;
  dock.innerHTML = '';

  const buttons = [];
  for (const item of DOCK_ITEMS) {
    const btn = document.createElement('button');
    btn.className = 'dock-item';
    btn.dataset.label = item.label;

    if (item.svg) {
      const wrap = document.createElement('span');
      wrap.className = 'dock-svg';
      wrap.innerHTML = DOCK_SVGS[item.svg];
      btn.appendChild(wrap);
    } else {
      /* hi-res favicon on a clean light tile */
      const icon = iconEl(item.url, item.glyph, '', 128);
      if (icon.tagName === 'SPAN') icon.className = 'dock-glyph';
      btn.appendChild(icon);
    }

    btn.addEventListener('click', () => {
      btn.classList.remove('bounce');
      void btn.offsetWidth;
      btn.classList.add('bounce');
      setTimeout(() => openUrl(item.url), 180);
    });

    dock.appendChild(btn);
    buttons.push(btn);
  }

  /* magnification */
  if (!prefersReduced) {
    dock.addEventListener('mousemove', (e) => {
      const rect = dock.getBoundingClientRect();
      const x = e.clientX - rect.left;
      buttons.forEach((btn) => {
        const bx = btn.offsetLeft + btn.offsetWidth / 2;
        const d = Math.abs(x - bx);
        const s = Math.max(1, 1.32 - d / 130);
        btn.style.transform = `scale(${s.toFixed(3)}) translateY(${((1 - s) * 8).toFixed(1)}px)`;
      });
    });
    dock.addEventListener('mouseleave', () => {
      buttons.forEach((btn) => { btn.style.transform = ''; });
    });
  }
}

/* =========================================================================
   6. COMMAND PALETTE (Ctrl+K)
   ========================================================================= */

function buildCommands() {
  const cmds = [];
  for (const item of loadQA()) {
    cmds.push({ label: `Open ${item.name}`, glyph: item.icon || '✦', url: item.url, hint: item.sub || 'Shortcut' });
  }
  for (const item of DOCK_ITEMS) {
    if (cmds.some(c => c.url === item.url)) continue;
    cmds.push({ label: `Open ${item.label}`, glyph: item.glyph, url: item.url, hint: 'Dock' });
  }
  cmds.push({ label: 'Search Google', glyph: '🔍', action: 'google', hint: 'Web' });
  return cmds;
}

function startPalette() {
  const overlay = document.getElementById('palette-overlay');
  const input = document.getElementById('palette-input');
  const list = document.getElementById('palette-list');
  if (!overlay || !input || !list) return;

  let commands = [];
  let filtered = [];
  let active = 0;

  const open = () => {
    commands = buildCommands();
    overlay.classList.add('open');
    input.value = '';
    filter('');
    setTimeout(() => input.focus(), 60);
  };
  const close = () => overlay.classList.remove('open');

  const runCmd = (cmd) => {
    close();
    if (!cmd) return;
    if (cmd.action === 'google') {
      const q = input.value.trim();
      openUrl(`https://www.google.com/search?q=${encodeURIComponent(q || '')}`);
      return;
    }
    openUrl(cmd.url);
  };

  const renderList = () => {
    list.innerHTML = '';
    if (!filtered.length) {
      const li = document.createElement('li');
      li.className = 'palette-empty';
      li.textContent = 'No matches — press Enter to search Google';
      list.appendChild(li);
      return;
    }
    filtered.forEach((cmd, i) => {
      const li = document.createElement('li');
      li.className = 'palette-item' + (i === active ? ' active' : '');

      const icon = document.createElement('div');
      icon.className = 'pi-icon';
      if (cmd.url) icon.appendChild(iconEl(cmd.url, cmd.glyph));
      else icon.textContent = cmd.glyph;

      const label = document.createElement('div');
      label.className = 'pi-label';
      label.textContent = cmd.label;

      const hint = document.createElement('div');
      hint.className = 'pi-hint';
      hint.textContent = cmd.hint;

      li.appendChild(icon);
      li.appendChild(label);
      li.appendChild(hint);
      li.addEventListener('click', () => runCmd(cmd));
      li.addEventListener('mousemove', () => {
        active = i;
        list.querySelectorAll('.palette-item').forEach((el, j) => el.classList.toggle('active', j === active));
      });
      list.appendChild(li);
    });
  };

  const filter = (q) => {
    const s = q.trim().toLowerCase();
    filtered = s ? commands.filter(c => c.label.toLowerCase().includes(s)) : commands.slice();
    active = 0;
    renderList();
  };

  input.addEventListener('input', () => filter(input.value));

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      overlay.classList.contains('open') ? close() : open();
      return;
    }
    if (!overlay.classList.contains('open')) return;
    if (e.key === 'Escape') { close(); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); active = Math.min(active + 1, filtered.length - 1); renderList(); }
    if (e.key === 'ArrowUp')   { e.preventDefault(); active = Math.max(active - 1, 0); renderList(); }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered.length) runCmd(filtered[active]);
      else openUrl(`https://www.google.com/search?q=${encodeURIComponent(input.value.trim())}`);
    }
  });

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });

  /* topbar search opens palette too */
  const search = document.getElementById('search-input');
  if (search) {
    search.addEventListener('focus', () => { search.blur(); open(); });
  }
}

/* =========================================================================
   7. AI CARD / TASKS / SIDEBAR / MUSIC
   ========================================================================= */

/* =========================================================================
   7a. AI CARD — chat via a user-provided API (see ai-config.example.js)

   The API is configured entirely in ai-config.js (window.SYRON_AI):
   any OpenAI-compatible or Anthropic-compatible endpoint works.
   No config file → the page still works, only the AI chat is disabled.
   ========================================================================= */

const AI_KEY_STORE = 'syron.ai.key';   /* optional key override via the ⚙ panel */
const AI_CFG = (typeof window !== 'undefined' && window.SYRON_AI) || null;
const AI_SYSTEM = [
  'You are Syron (サイロン), the calm AI spirit of a Japanese sumi-e themed new tab page.',
  'Answer helpfully and concisely — a few sentences unless the user asks for more.',
  'Plain text only: no markdown headings, no code fences unless the user asks for code.',
  'If the user writes in Persian or Finglish, reply in Persian.',
].join(' ');

function startAICard() {
  const input = document.getElementById('ai-input');
  const mic = document.getElementById('ai-mic');
  const chat = document.getElementById('ai-chat');
  const online = document.getElementById('ai-online');
  const keyBtn = document.getElementById('ai-key-btn');
  const keySetup = document.getElementById('ai-key-setup');
  const keyInput = document.getElementById('ai-key-input');
  const keySave = document.getElementById('ai-key-save');

  let history = [];
  let busy = false;

  const getKey = () => {
    let override = '';
    try { override = localStorage.getItem(AI_KEY_STORE) || ''; } catch { /* ignore */ }
    return override || AI_CFG?.apiKey || '';
  };

  const setOnline = (ok, label) => {
    if (!online) return;
    online.classList.toggle('off', !ok);
    online.innerHTML = `<i></i>${label || (ok ? 'Online' : 'AI off')}`;
  };
  setOnline(!!AI_CFG, AI_CFG ? 'Online' : 'AI off');

  const openKeySetup = () => {
    keySetup?.classList.add('open');
    if (keyInput) keyInput.value = getKey();
    setTimeout(() => keyInput?.focus(), 60);
  };

  keyBtn?.addEventListener('click', () => {
    keySetup.classList.contains('open') ? keySetup.classList.remove('open') : openKeySetup();
  });

  keySave?.addEventListener('click', () => {
    const k = (keyInput?.value || '').trim();
    if (!k) {
      try { localStorage.removeItem(AI_KEY_STORE); } catch { /* ignore */ }
      setOnline(!!AI_CFG);
      keySetup.classList.remove('open');
      toast('API key override removed');
      return;
    }
    try { localStorage.setItem(AI_KEY_STORE, k); } catch { /* ignore */ }
    setOnline(true);
    keySetup.classList.remove('open');
    toast('API key saved ✓');
  });

  const addBubble = (role, text) => {
    const el = document.createElement('div');
    el.className = 'ai-msg ' + (role === 'user' ? 'user' : 'bot');
    el.textContent = text;
    chat.appendChild(el);
    chat.classList.add('open');
    chat.scrollTop = chat.scrollHeight;
    return el;
  };

  /* build request headers/body for either API format */
  const buildRequest = (key) => {
    const anthropic = AI_CFG.format === 'anthropic';
    const headers = { 'content-type': 'application/json' };
    if (anthropic) {
      if (key) headers['x-api-key'] = key;
      headers['anthropic-version'] = '2023-06-01';
      headers['anthropic-dangerous-direct-browser-access'] = 'true';
    } else if (key) {
      headers['Authorization'] = 'Bearer ' + key;
    }
    const body = anthropic
      ? {
          model: AI_CFG.model,
          max_tokens: 1024,
          stream: true,
          system: AI_SYSTEM,
          messages: history.slice(-12),
        }
      : {
          model: AI_CFG.model,
          max_tokens: 1024,
          stream: true,
          messages: [{ role: 'system', content: AI_SYSTEM }, ...history.slice(-12)],
        };
    return { headers, body };
  };

  /* extract streamed text delta from either API format */
  const deltaOf = (ev) => {
    if (AI_CFG.format === 'anthropic') {
      return ev.type === 'content_block_delta' && ev.delta?.type === 'text_delta'
        ? ev.delta.text : '';
    }
    return ev.choices?.[0]?.delta?.content || '';
  };

  async function send() {
    const q = (input?.value || '').trim();
    if (!q || busy) return;
    if (!AI_CFG) {
      addBubble('bot', 'AI is not configured. Copy ai-config.example.js to ai-config.js, add your API details, then reload. — AI پیکربندی نشده؛ فایل ai-config.example.js را کپی و تنظیم کنید.');
      input.value = '';
      return;
    }

    input.value = '';
    addBubble('user', q);
    history.push({ role: 'user', content: q });
    const bot = addBubble('bot', '…');
    busy = true;

    try {
      const { headers, body } = buildRequest(getKey());
      const res = await fetch(AI_CFG.endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        const msg = err?.error?.message || err?.message || `HTTP ${res.status}`;
        if (res.status === 401 || res.status === 403) {
          setOnline(false, 'Bad key');
          openKeySetup();
          bot.textContent = '⚠ Invalid API key — check ai-config.js or paste a key in ⚙';
        } else if (res.status === 429) {
          bot.textContent = '⚠ Rate limited — try again in a moment';
        } else {
          bot.textContent = '⚠ ' + msg;
        }
        history.pop();
        return;
      }

      /* stream SSE deltas into the bubble */
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = '';
      let text = '';
      bot.textContent = '';
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split('\n');
        buf = lines.pop();
        for (const line of lines) {
          if (!line.startsWith('data:')) continue;
          const data = line.slice(5).trim();
          if (!data || data === '[DONE]') continue;
          let ev;
          try { ev = JSON.parse(data); } catch { continue; }
          const d = deltaOf(ev);
          if (d) {
            text += d;
            bot.textContent = text;
            chat.scrollTop = chat.scrollHeight;
          }
        }
      }

      /* non-streaming fallback: some proxies ignore stream:true */
      if (!text && buf.trim().startsWith('{')) {
        try {
          const full = JSON.parse(buf);
          text = AI_CFG.format === 'anthropic'
            ? (full.content || []).filter(b => b.type === 'text').map(b => b.text).join('')
            : full.choices?.[0]?.message?.content || '';
          if (text) bot.textContent = text;
        } catch { /* ignore */ }
      }

      if (text) {
        setOnline(true);
        history.push({ role: 'assistant', content: text });
      } else {
        bot.textContent = '禅 — no answer this time, try rephrasing';
        history.pop();
      }
    } catch {
      bot.textContent = '⚠ Network error — check your connection';
      history.pop();
    } finally {
      busy = false;
    }
  }

  input?.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
  mic?.addEventListener('click', send);

  document.querySelectorAll('.chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      if (input) {
        input.value = chip.dataset.q || chip.textContent.trim();
        send();
      }
    });
  });
}

/* =========================================================================
   7b. TASKS — real, editable, persisted in localStorage
   ========================================================================= */

const TASK_KEY = 'syron.tasks.v1';

const TASK_DEFAULTS = [
  { text: 'Build Memory Engine API', tag: 'Syron Project', pri: 'high', done: false },
  { text: 'Review PR #42',           tag: 'GitHub',        pri: 'med',  done: true },
  { text: 'Design Syron Chrome Tab', tag: 'Design',        pri: 'med',  done: false },
  { text: 'Update documentation',    tag: 'Docs',          pri: 'low',  done: false },
];

function loadTasks() {
  try {
    const raw = localStorage.getItem(TASK_KEY);
    if (!raw) return structuredClone(TASK_DEFAULTS);
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return structuredClone(TASK_DEFAULTS);
    return parsed;
  } catch {
    return structuredClone(TASK_DEFAULTS);
  }
}

function startTasks() {
  const list = document.getElementById('task-list');
  const input = document.getElementById('task-input');
  const clearLink = document.getElementById('tasks-clear');
  if (!list) return;

  let tasks = loadTasks();
  const save = () => { try { localStorage.setItem(TASK_KEY, JSON.stringify(tasks)); } catch { /* ignore */ } };

  const PRI_LABEL = { high: 'HIGH', med: 'MEDIUM', low: 'LOW' };

  const render = () => {
    list.innerHTML = '';
    if (!tasks.length) {
      const li = document.createElement('li');
      li.className = 'task-empty';
      li.textContent = '全部完了 — all clear ✓';
      list.appendChild(li);
      return;
    }
    tasks.forEach((t, i) => {
      const li = document.createElement('li');
      li.className = 'task' + (t.done ? ' done' : '');

      const check = document.createElement('span');
      check.className = 'tcheck';

      const body = document.createElement('div');
      body.className = 't-body';
      const b = document.createElement('b');
      b.textContent = t.text;
      const small = document.createElement('small');
      small.textContent = t.tag || 'Personal';
      body.appendChild(b);
      body.appendChild(small);

      const badge = document.createElement('span');
      badge.className = 'badge ' + (t.done ? 'donev' : (t.pri || 'low'));
      badge.textContent = t.done ? 'DONE' : (PRI_LABEL[t.pri] || 'LOW');

      const del = document.createElement('button');
      del.className = 't-del';
      del.textContent = '×';
      del.title = 'Delete task';
      del.addEventListener('click', (e) => {
        e.stopPropagation();
        tasks.splice(i, 1);
        save();
        render();
        toast('Task deleted');
      });

      li.appendChild(check);
      li.appendChild(body);
      li.appendChild(badge);
      li.appendChild(del);

      li.addEventListener('click', () => {
        t.done = !t.done;
        save();
        render();
        toast(t.done ? '完了 — task done ✓' : 'Task reopened');
      });

      list.appendChild(li);
    });
  };

  input?.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const text = input.value.trim();
    if (!text) return;
    tasks.unshift({ text, tag: 'Personal', pri: 'med', done: false });
    input.value = '';
    save();
    render();
    toast('Task added ✓');
  });

  clearLink?.addEventListener('click', (e) => {
    e.preventDefault();
    const before = tasks.length;
    tasks = tasks.filter(t => !t.done);
    if (tasks.length !== before) {
      save();
      render();
      toast('Done tasks cleared');
    } else {
      toast('Nothing to clear');
    }
  });

  render();
}

function startSidebar() {
  document.querySelectorAll('.side-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.side-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const url = btn.dataset.url;
      if (url) { openUrl(url); return; }
      if (btn.dataset.act === 'core') toast('禅 — Syron at your service');
      if (btn.dataset.act === 'home') toast('ホーム — you are home');
    });
  });

  /* upcoming events → Google Calendar */
  document.querySelectorAll('.event[data-url]').forEach((ev) => {
    ev.style.cursor = 'pointer';
    ev.addEventListener('click', () => openUrl(ev.dataset.url));
  });
}

const PLAYLIST = [
  { title: 'Merry-Go-Round of Life', artist: 'Joe Hisaishi' },
  { title: "One Summer's Day",       artist: 'Joe Hisaishi' },
  { title: 'Path of the Wind',       artist: 'Joe Hisaishi' },
  { title: 'Itsumo Nando Demo',      artist: 'Youmi Kimura' },
  { title: 'Kiki\'s Delivery Service — A Town with an Ocean View', artist: 'Joe Hisaishi' },
];

function startMusic() {
  const play = document.getElementById('m-play');
  const prev = document.getElementById('m-prev');
  const next = document.getElementById('m-next');
  const bar = document.getElementById('m-bar');
  const art = document.getElementById('m-art');
  const row = document.getElementById('m-row');
  const title = document.getElementById('m-title');
  const artist = document.getElementById('m-artist');

  let idx = 0;
  let playing = false;
  let progress = 35;
  let timer = null;

  const showTrack = () => {
    const t = PLAYLIST[idx];
    if (title) title.textContent = t.title;
    if (artist) artist.textContent = t.artist;
    if (bar) bar.style.width = progress + '%';
  };

  const setPlaying = (v) => {
    playing = v;
    if (play) play.textContent = playing ? '❚❚' : '▶';
    art?.classList.toggle('playing', playing);
    clearInterval(timer);
    if (playing) {
      timer = setInterval(() => {
        progress += 0.6;
        if (progress >= 100) { skip(1, true); return; }
        if (bar) bar.style.width = progress + '%';
      }, 500);
    }
  };

  const skip = (dir, auto = false) => {
    idx = (idx + dir + PLAYLIST.length) % PLAYLIST.length;
    progress = 0;
    showTrack();
    if (!auto) toast(`♪ ${PLAYLIST[idx].title}`);
    if (playing) setPlaying(true); /* restart interval */
  };

  play?.addEventListener('click', () => setPlaying(!playing));
  prev?.addEventListener('click', () => skip(-1));
  next?.addEventListener('click', () => skip(1));

  /* clicking the track opens it on YouTube */
  row?.addEventListener('click', () => {
    const t = PLAYLIST[idx];
    openUrl(`https://www.youtube.com/results?search_query=${encodeURIComponent(t.artist + ' ' + t.title)}`);
  });

  showTrack();
}

/* =========================================================================
   BOOT
   ========================================================================= */

document.addEventListener('DOMContentLoaded', () => {
  const leavesCanvas = document.getElementById('leaves');
  if (leavesCanvas) new Leaves(leavesCanvas);

  startClock();
  startWidgets();
  startQuickActions();
  startDock();
  startPalette();
  startAICard();
  startTasks();
  startSidebar();
  startMusic();
});
