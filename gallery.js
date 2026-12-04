(() => {
  'use strict';

  // Western works are deactivated (data kept); remove a country from this list to re-check, or empty the filter to restore all.
  const ACTIVE_COUNTRIES = ['Egypt', 'China', 'South Korea'];
  const DATA = (window.GALLERY || []).filter((it) => ACTIVE_COUNTRIES.includes(it.country));
  const RAMP = ' .:-=+*#%@';
  const FONT_STACK = 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace';
  const BG = '#000000';
  const TRANSITION = 0.85; // s
  const SWEEP_EVERY = [5, 9]; // s, random range between light sweeps
  const SWEEP_TIME = 1.3; // s
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const TYPE_GROUP = (t) => (t === 'painting' ? 'painting' : t === 'sculpture' ? 'sculpture' : 'other');
  const TYPE_KO = {
    painting: '회화', sculpture: '조각', fresco: '프레스코', mural: '벽화', drawing: '드로잉', tapestry: '태피스트리',
    'woodblock print': '목판화', artifact: '유물', handscroll: '두루마리',
  };

  qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];

  const gridEl = document.getElementById('grid');
  const emptyEl = document.getElementById('empty');
  const countEl = document.getElementById('count');
  const qEl = document.getElementById('q');
  const chipEls = [...document.querySelectorAll('.chip')];

  // ---------------------------------------------------------------------------
  // Cards
  // ---------------------------------------------------------------------------
  const cards = DATA.map(createCard);
  cards.forEach((c) => gridEl.appendChild(c.el));

  function createCard(item) {
    const el = document.createElement('article');
    el.className = 'card';
    const host = safeHost(item.url);
    el.innerHTML = `
      <div class="stage" role="button" tabindex="0" aria-pressed="false">
        <canvas></canvas>
        ${item.grid ? '' : '<span class="badge">저작권 보호 작품</span>'}
        <span class="flip-hint">탭해서 QR 보기</span>
      </div>
      <div class="info">
        <h3></h3>
        <span class="orig"></span>
        <span class="by"></span>
        <div class="where"><span class="museum"></span><a target="_blank" rel="noopener">사이트 ↗</a></div>
        ${item.note ? '<p class="note"></p>' : ''}
        ${item.image ? '<a class="src" target="_blank" rel="noopener"></a>' : ''}
      </div>`;
    el.querySelector('h3').textContent = item.titleKo;
    el.querySelector('.orig').textContent = item.title;
    el.querySelector('.by').textContent = `${item.artist} · ${item.year} · ${TYPE_KO[item.type] || item.type}`;
    el.querySelector('.museum').textContent = `${item.museumKo} · ${item.city}`;
    const link = el.querySelector('.where a');
    link.href = item.url;
    link.title = host;
    if (item.note) el.querySelector('.note').textContent = item.note;
    if (item.image) {
      const src = el.querySelector('.src');
      src.href = item.image.page;
      src.textContent = `이미지: Wikimedia Commons · ${item.image.license || 'license'}`;
    }

    const stage = el.querySelector('.stage');
    const canvas = el.querySelector('canvas');
    const card = {
      item, el, stage, canvas,
      ctx: canvas.getContext('2d'),
      host,
      searchText: [item.titleKo, item.title, item.artist, item.museumKo, item.museum, item.city, item.country].join(' ').toLowerCase(),
      group: TYPE_GROUP(item.type),
      showQR: false,
      t: 0,
      visible: false,
      dirty: true,
      base: null, // offscreen canvas with the static ASCII render
      layout: null,
      cells: null, // decoded grid
      qr: null,
      palette: null,
      nextSweep: performance.now() / 1000 + rand(1, SWEEP_EVERY[1]),
      sweepStart: -10,
    };

    const toggle = () => {
      card.showQR = !card.showQR;
      stage.setAttribute('aria-pressed', String(card.showQR));
      stage.querySelector('.flip-hint').textContent = card.showQR ? '탭해서 작품 보기' : '탭해서 QR 보기';
      const badge = stage.querySelector('.badge');
      if (badge) badge.style.opacity = card.showQR ? '0' : '1';
      wake();
    };
    stage.addEventListener('click', toggle);
    stage.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggle();
      }
    });
    stage.setAttribute('aria-label', `${item.titleKo} — 탭하면 ${item.museumKo} 웹사이트 QR 코드`);
    return card;
  }

  // ---------------------------------------------------------------------------
  // Filtering
  // ---------------------------------------------------------------------------
  let filterType = 'all';
  chipEls.forEach((chip) => chip.addEventListener('click', () => {
    filterType = chip.dataset.type;
    chipEls.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
    applyFilter();
  }));
  qEl.addEventListener('input', applyFilter);

  function applyFilter() {
    const q = qEl.value.trim().toLowerCase();
    let shown = 0;
    for (const c of cards) {
      const ok = (filterType === 'all' || c.group === filterType) && (!q || c.searchText.includes(q));
      c.el.hidden = !ok;
      if (ok) shown++;
    }
    countEl.textContent = `${shown}점`;
    emptyEl.hidden = shown > 0;
    wake();
  }

  // ---------------------------------------------------------------------------
  // Visibility + sizing
  // ---------------------------------------------------------------------------
  const byStage = new Map(cards.map((c) => [c.stage, c]));
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const c = byStage.get(e.target);
      c.visible = e.isIntersecting;
      if (c.visible) c.dirty = true;
    }
    wake();
  }, { rootMargin: '200px 0px' });
  const ro = new ResizeObserver((entries) => {
    for (const e of entries) {
      const c = byStage.get(e.target);
      c.base = null;
      c.dirty = true;
    }
    wake();
  });
  cards.forEach((c) => { io.observe(c.stage); ro.observe(c.stage); });

  function ensureLayout(c) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = c.stage.clientWidth;
    const h = c.stage.clientHeight;
    if (!w || !h) return false;
    if (c.base && c.layout.w === w && c.layout.h === h && c.layout.dpr === dpr) return true;
    c.canvas.width = Math.round(w * dpr);
    c.canvas.height = Math.round(h * dpr);
    c.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.layout = { w, h, dpr };
    if (!c.cells) decode(c);
    c.base = renderBase(c);
    return true;
  }

  // ---------------------------------------------------------------------------
  // Artwork data -> per-cell char + color
  // ---------------------------------------------------------------------------
  function decode(c) {
    const it = c.item;
    if (it.grid) {
      const bin = atob(it.grid.d);
      const n = it.grid.c * it.grid.r;
      const chars = new Uint8Array(n);
      const colors = new Array(n);
      const rgb = new Uint8Array(n * 3);
      for (let i = 0; i < n; i++) {
        const r = bin.charCodeAt(i * 3);
        const g = bin.charCodeAt(i * 3 + 1);
        const b = bin.charCodeAt(i * 3 + 2);
        rgb.set([r, g, b], i * 3);
        const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
        // Lift the darks so dark paintings still read on a black background
        let idx = Math.floor(Math.pow(lum, 0.6) * (RAMP.length - 1) + 0.8 + (hash(i, it.id) - 0.5) * 0.9);
        idx = clamp(idx, 1, RAMP.length - 1);
        chars[i] = RAMP.charCodeAt(idx);
        colors[i] = liftColor(r, g, b, 0.3);
      }
      c.cells = { cols: it.grid.c, rows: it.grid.r, chars, colors, rgb };
    } else {
      c.cells = titleCard(it);
    }
    c.palette = buildPalette(c.cells);
  }

  // A text-only card for works that are still under copyright.
  function titleCard(it) {
    const cols = 26;
    const rows = 34;
    const chars = new Uint8Array(cols * rows).fill(32);
    const colors = new Array(cols * rows).fill('#3a3f52');
    const rgb = new Uint8Array(cols * rows * 3);
    const gold = [255, 207, 107];
    const put = (x, y, ch, col = '#3a3f52', rgbv = [58, 63, 82]) => {
      if (x < 0 || y < 0 || x >= cols || y >= rows) return;
      const i = y * cols + x;
      chars[i] = ch.charCodeAt(0) < 128 ? ch.charCodeAt(0) : 35;
      colors[i] = col;
      rgb.set(rgbv, i * 3);
    };
    // Frame
    for (let x = 1; x < cols - 1; x++) { put(x, 2, '='); put(x, rows - 3, '='); }
    for (let y = 2; y < rows - 2; y++) { put(1, y, '|'); put(cols - 2, y, '|'); }
    ['+', '+', '+', '+'].forEach((ch, k) => put(k % 2 ? cols - 2 : 1, k < 2 ? 2 : rows - 3, ch));
    // Dotted canvas texture inside the frame
    for (let y = 4; y < rows - 4; y++) for (let x = 3; x < cols - 3; x++) if (hash(x, y * 7 + it.id) < 0.1) put(x, y, '.', '#2a2e3c', [42, 46, 60]);
    // Title (ASCII only), word-wrapped
    const lines = wrap(asciiOnly(it.title).toUpperCase(), cols - 6).slice(0, 5);
    const by = [...wrap(asciiOnly(it.artist), cols - 6).slice(0, 2), asciiOnly(it.year)];
    const top = Math.floor(rows / 2) - lines.length - 1;
    lines.forEach((ln, k) => [...ln].forEach((ch, j) => put(Math.floor((cols - ln.length) / 2) + j, top + k * 2, ch, '#ffcf6b', gold)));
    by.forEach((ln, k) => [...ln].forEach((ch, j) => put(Math.floor((cols - ln.length) / 2) + j, top + lines.length * 2 + 1 + k, ch, '#c9ccd8', [201, 204, 216])));
    return { cols, rows, chars, colors, rgb, isCard: true };
  }

  // Bright colors taken from the artwork, used to paint the QR modules.
  function buildPalette(cells) {
    const { cols, rows, rgb } = cells;
    if (cells.isCard) {
      return { at: () => '#ffcf6b', finder: '#ffffff' };
    }
    let best = null;
    let bestScore = -1;
    for (let i = 0; i < cols * rows; i += 3) {
      const [h, s, l] = rgbToHsl(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]);
      const score = s * (1 - Math.abs(l - 0.5));
      if (score > bestScore) { bestScore = score; best = [h, s, l]; }
    }
    const finder = best && best[1] > 0.25 ? hsl(best[0], Math.max(0.65, best[1]), 0.62) : '#ffffff';
    return {
      finder,
      // module color: the artwork color under this module, brightened enough to scan
      at(r, c, n) {
        const gr = Math.min(rows - 1, Math.floor(((r + 0.5) / n) * rows));
        const gc = Math.min(cols - 1, Math.floor(((c + 0.5) / n) * cols));
        const i = (gr * cols + gc) * 3;
        const [h, s, l] = rgbToHsl(rgb[i], rgb[i + 1], rgb[i + 2]);
        return hsl(h, Math.min(0.8, s * Math.min(1.2, l * 3)), clamp(0.58 + l * 0.3, 0.6, 0.88));
      },
    };
  }

  // ---------------------------------------------------------------------------
  // Rendering
  // ---------------------------------------------------------------------------
  function cellGeometry(c) {
    const { w, h } = c.layout;
    const { cols, rows } = c.cells;
    const pad = 10;
    // Fit the grid inside the stage keeping the character aspect ratio (0.59)
    const ch = Math.min((h - pad * 2) / rows, (w - pad * 2) / (cols * 0.59));
    const cw = ch * 0.59;
    return { cw, ch, x0: (w - cw * cols) / 2, y0: (h - ch * rows) / 2, fs: ch * 1.02 };
  }

  function renderBase(c) {
    const { w, h, dpr } = c.layout;
    const off = document.createElement('canvas');
    off.width = Math.round(w * dpr);
    off.height = Math.round(h * dpr);
    const g = off.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = BG;
    g.fillRect(0, 0, w, h);
    const { cols, rows, chars, colors } = c.cells;
    const geo = cellGeometry(c);
    c.geo = geo;
    g.font = `700 ${geo.fs}px ${FONT_STACK}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let last = '';
    for (let r = 0; r < rows; r++) {
      const y = geo.y0 + (r + 0.5) * geo.ch;
      for (let col = 0; col < cols; col++) {
        const i = r * cols + col;
        if (chars[i] === 32) continue;
        if (colors[i] !== last) { g.fillStyle = colors[i]; last = colors[i]; }
        g.fillText(String.fromCharCode(chars[i]), geo.x0 + (col + 0.5) * geo.cw, y);
      }
    }
    return off;
  }

  function drawSweep(c, p) {
    // A diagonal band of light running across the artwork
    const g = c.ctx;
    const { cols, rows, chars, rgb } = c.cells;
    const geo = c.geo;
    const band = 0.05;
    g.font = `700 ${geo.fs}px ${FONT_STACK}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const d = (col / cols) * 0.6 + (r / rows) * 0.4 - p;
        if (d > band || d < -band) continue;
        const i = r * cols + col;
        if (chars[i] === 32) continue;
        const k = 1 - Math.abs(d) / band; // 0..1, strongest at the center of the band
        const x = geo.x0 + (col + 0.5) * geo.cw;
        const y = geo.y0 + (r + 0.5) * geo.ch;
        g.fillStyle = BG;
        g.fillRect(x - geo.cw / 2, y - geo.ch / 2, geo.cw, geo.ch);
        const m = 0.12 + 0.38 * k;
        g.fillStyle = `rgb(${mixc(rgb[i * 3], m)}, ${mixc(rgb[i * 3 + 1], m)}, ${mixc(rgb[i * 3 + 2], m)})`;
        g.fillText(k > 0.85 ? '@' : String.fromCharCode(chars[i]), x, y);
      }
    }
  }

  function drawQR(c, t) {
    if (!c.qr) {
      const q = qrcode(0, 'M');
      q.addData(c.item.url, 'Byte');
      q.make();
      const n = q.getModuleCount();
      const dark = new Uint8Array(n * n);
      for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) dark[r * n + col] = q.isDark(r, col) ? 1 : 0;
      const colors = new Array(n * n);
      for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) {
        colors[r * n + col] = isFinder(r, col, n) ? c.palette.finder : c.palette.at(r, col, n);
      }
      c.qr = { n, dark, colors };
    }
    const g = c.ctx;
    const { w, h } = c.layout;
    const { n, dark, colors } = c.qr;
    const size = Math.min(w, h) * 0.76;
    const m = size / n;
    const x0 = (w - size) / 2;
    const y0 = (h - size) / 2 - h * 0.04;

    // dark quiet zone so the artwork underneath never touches the code
    g.globalAlpha = smooth(clamp(t * 2.2, 0, 1));
    g.fillStyle = BG;
    roundRect(g, x0 - m * 2, y0 - m * 2, size + m * 4, size + m * 4, m * 1.5);
    g.globalAlpha = 1;

    for (let r = 0; r < n; r++) {
      for (let col = 0; col < n; col++) {
        const i = r * n + col;
        if (!dark[i]) continue;
        const hsh = hash(r * 31 + 7, col * 17 + 3);
        const dist = Math.hypot(r - n / 2, col - n / 2) / (n * 0.71);
        const local = clamp((t - (hsh * 0.3 + dist * 0.3)) / 0.4, 0, 1);
        if (local <= 0) continue;
        const s = (m + 0.4) * easeOutBack(local);
        g.fillStyle = colors[i];
        g.fillRect(x0 + col * m + (m - s) / 2, y0 + r * m + (m - s) / 2, s, s);
      }
    }

    g.globalAlpha = clamp((t - 0.6) / 0.4, 0, 1) * 0.75;
    g.fillStyle = '#c9ccd8';
    g.font = `500 ${Math.max(10, Math.min(12, w / 22))}px ui-sans-serif, system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'top';
    g.fillText(c.host, w / 2, y0 + size + m * 2 + 6);
    g.globalAlpha = 1;
  }

  function draw(c, now) {
    if (!ensureLayout(c)) return;
    const g = c.ctx;
    const { w, h } = c.layout;
    g.globalAlpha = 1;
    g.fillStyle = BG;
    g.fillRect(0, 0, w, h);

    const artAlpha = 1 - smooth(clamp(c.t * 1.7, 0, 1));
    if (artAlpha > 0.001) {
      g.globalAlpha = artAlpha;
      g.drawImage(c.base, 0, 0, w, h);
      g.globalAlpha = 1;
      const sp = (now - c.sweepStart) / SWEEP_TIME;
      if (sp >= 0 && sp <= 1 && c.t === 0) drawSweep(c, -0.1 + sp * 1.2);
    }
    if (c.t > 0.001) drawQR(c, c.t);
  }

  // ---------------------------------------------------------------------------
  // Loop (only runs while something on screen is changing)
  // ---------------------------------------------------------------------------
  let rafId = 0;
  let lastT = performance.now() / 1000;
  function wake() {
    if (!rafId) {
      lastT = performance.now() / 1000;
      rafId = requestAnimationFrame(frame);
    }
  }

  function frame(ms) {
    rafId = 0;
    const now = ms / 1000;
    const dt = Math.min(0.05, now - lastT);
    lastT = now;
    let busy = false;

    for (const c of cards) {
      if (!c.visible || c.el.hidden) continue;
      const target = c.showQR ? 1 : 0;
      if (c.t !== target) {
        c.t = clamp(c.t + Math.sign(target - c.t) * (dt / TRANSITION), 0, 1);
        c.dirty = true;
        busy = true;
      }
      if (!reducedMotion && !c.showQR && c.t === 0 && c.item.grid) {
        if (now >= c.nextSweep) {
          c.sweepStart = now;
          c.nextSweep = now + SWEEP_TIME + rand(SWEEP_EVERY[0], SWEEP_EVERY[1]);
        }
        if (now - c.sweepStart <= SWEEP_TIME + 0.05) { c.dirty = true; busy = true; }
      }
      if (c.dirty) {
        c.dirty = false;
        draw(c, now);
      }
    }
    // Keep a slow heartbeat for the next light sweep even when nothing is moving
    if (busy) rafId = requestAnimationFrame(frame);
    else setTimeout(wake, 400);
  }

  buildCredits();
  applyFilter();
  wake();

  // ---------------------------------------------------------------------------
  // Credits
  // ---------------------------------------------------------------------------
  function buildCredits() {
    const list = document.getElementById('credit-list');
    for (const it of DATA) {
      const li = document.createElement('li');
      li.value = it.id;
      if (it.image) {
        const a = document.createElement('a');
        a.href = it.image.page;
        a.target = '_blank';
        a.rel = 'noopener';
        a.textContent = it.image.file.replace(/_/g, ' ');
        li.append(`${it.titleKo} — `, a, ` · ${it.image.credit || 'unknown'} · ${it.image.license || ''}`);
      } else {
        li.textContent = `${it.titleKo} — 이미지 없음 (제목 카드)`;
      }
      list.appendChild(li);
    }
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function easeOutBack(t) { const k = 1.7; return 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function mixc(v, k) { return Math.round(v + (255 - v) * k); }
  function hash(a, b) {
    let h = Math.imul(a | 0, 374761393) ^ Math.imul((b | 0) + 0x9e37, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function isFinder(r, c, n) { return (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7); }
  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    if (max === min) return [0, 0, l];
    const d = max - min;
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, s, l];
  }
  function hsl(h, s, l) { return `hsl(${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%)`; }
  function liftColor(r, g, b, floor) {
    const [h, s, l] = rgbToHsl(r, g, b);
    return hsl(h, s * Math.min(1, 0.4 + l * 2), floor + (1 - floor) * Math.pow(l, 0.75));
  }
  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
    g.fill();
  }
  function safeHost(u) { try { return new URL(u).host.replace(/^www\./, ''); } catch { return u; } }
  function asciiOnly(s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\x20-\x7e]/g, ''); }
  function wrap(s, width) {
    const out = [];
    let line = '';
    for (const word of s.split(/\s+/)) {
      if ((line + ' ' + word).trim().length > width) { if (line) out.push(line); line = word; } else line = (line + ' ' + word).trim();
    }
    if (line) out.push(line);
    return out;
  }
})();
