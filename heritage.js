(() => {
  'use strict';

  const ITEMS = window.HERITAGE || [];
  const RAMP = ' .:-=+*#%@';
  const CELL_ASPECT = 0.59;
  const FONT_STACK = 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace';
  const BG = '#05060a';
  const DANCHEONG = ['#d9473a', '#3fa36a', '#3b7cc4', '#e8b23a', '#f2efe6'];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];

  const canvas = document.getElementById('art');
  const ctx = canvas.getContext('2d');
  const track = document.getElementById('track');
  const stage = track.querySelector('.stage');
  const heroEl = document.getElementById('hero');
  const panelEl = document.getElementById('panel');
  const qrBtn = document.getElementById('p-qr');
  const $ = (id) => document.getElementById(id);

  // slide 0 is the "KOREA" title; slides 1..n are heritage items
  const slides = [{ hero: true }, ...ITEMS.map((item) => ({ item }))];
  slides.forEach((s) => Object.assign(s, { cells: null, palette: null, bmp: null, bmpKey: '', geo: null, showQR: false, t: 0, qr: null }));
  slides.forEach((s) => { s.has3d = !!(s.item && window.Heritage3D && Heritage3D.has(s.item.key)); });
  const N = slides.length;
  const CELL_W_3D = { desktop: 4.5, mobile: 3.2 }; // css px per character on 3D slides
  const SPIN = 0.22; // rad/s

  const L = {};
  const state = { p: 0, cur: -1, lastSweep: 0, sweepStart: -10, dirty: true };

  // ---------------------------------------------------------------------------
  // Layout
  // ---------------------------------------------------------------------------
  function resize() {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const mobile = W < 900;
    Object.assign(L, {
      W, H, dpr, mobile,
      art: mobile
        ? { x: 12, y: H * 0.05, w: W - 24, h: H * 0.44 }
        : { x: W * 0.04, y: H * 0.09, w: W * 0.58, h: H * 0.82 },
      hero: mobile
        ? { x: 12, y: H * 0.14, w: W - 24, h: H * 0.42 }
        : { x: W * 0.05, y: H * 0.1, w: W * 0.9, h: H * 0.56 },
    });
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    stage.style.height = `${H}px`;
    track.style.height = `${N * H}px`;
    state.dirty = true;
  }

  // ---------------------------------------------------------------------------
  // Cells (character + color per grid cell)
  // ---------------------------------------------------------------------------
  function ensureCells(s) {
    if (s.cells) return;
    s.cells = s.hero ? heroCells() : decode(s.item);
    s.palette = buildPalette(s.cells);
  }

  function decode(item) {
    const { c: cols, r: rows, d, flat } = item.grid;
    const jitter = flat ? 0 : 0.9; // no jitter keeps flat shapes crisp
    const bin = atob(d);
    const n = cols * rows;
    const chars = new Uint8Array(n);
    const colors = new Array(n);
    const rgb = new Uint8Array(n * 3);
    for (let i = 0; i < n; i++) {
      const r = bin.charCodeAt(i * 3);
      const g = bin.charCodeAt(i * 3 + 1);
      const b = bin.charCodeAt(i * 3 + 2);
      rgb[i * 3] = r; rgb[i * 3 + 1] = g; rgb[i * 3 + 2] = b;
      const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      const idx = flat && lum < 0.04 ? 0 // illustrations keep a clean, empty background
        : clamp(Math.floor(Math.pow(lum, 0.6) * (RAMP.length - 1) + 0.8 + (hash(i, 7) - 0.5) * jitter), 1, RAMP.length - 1);
      chars[i] = RAMP.charCodeAt(idx);
      colors[i] = liftColor(r, g, b, 0.28);
    }
    return { cols, rows, chars, colors, rgb };
  }

  // Big "KOREA" lettering filled with dancheong colors
  function heroCells() {
    const cols = L.mobile ? 64 : 120;
    const rows = L.mobile ? 26 : 34;
    const SS = 4; // supersample for clean letter edges
    const off = document.createElement('canvas');
    off.width = cols * SS;
    off.height = rows * SS;
    const g = off.getContext('2d');
    g.scale(SS, SS);
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `900 100px Arial Black, Arial, sans-serif`;
    const w100 = g.measureText('KOREA').width;
    const size = Math.min((cols * 0.94 * 100) / w100, (rows * 0.95) / CELL_ASPECT / 0.75);
    g.font = `900 ${size}px Arial Black, Arial, sans-serif`;
    g.save();
    g.scale(1, CELL_ASPECT);
    g.fillText('KOREA', cols / 2, rows / 2 / CELL_ASPECT);
    g.restore();
    const raw = g.getImageData(0, 0, cols * SS, rows * SS).data;
    const a = new Float32Array(cols * rows * 4);
    for (let y = 0; y < rows * SS; y++) for (let x = 0; x < cols * SS; x++) {
      a[(Math.floor(y / SS) * cols + Math.floor(x / SS)) * 4 + 3] += raw[(y * cols * SS + x) * 4 + 3] / (SS * SS);
    }
    const n = cols * rows;
    const chars = new Uint8Array(n).fill(32);
    const colors = new Array(n).fill('#2a2a2e');
    const rgb = new Uint8Array(n * 3);
    const glyphs = '#%@&8';
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        const alpha = a[i * 4 + 3] / 255;
        if (alpha > 0.4) {
          const band = Math.floor((c + r * 0.6) / (cols / 15)) % DANCHEONG.length;
          const col = DANCHEONG[band];
          chars[i] = glyphs.charCodeAt(Math.floor(hash(c, r) * glyphs.length));
          colors[i] = col;
          const v = parseInt(col.slice(1), 16);
          rgb[i * 3] = v >> 16; rgb[i * 3 + 1] = (v >> 8) & 255; rgb[i * 3 + 2] = v & 255;
        } else if (hash(c * 3, r * 5) < 0.07) {
          chars[i] = 46; // '.'
          rgb[i * 3] = rgb[i * 3 + 1] = rgb[i * 3 + 2] = 60;
        }
      }
    }
    return { cols, rows, chars, colors, rgb };
  }

  // Bright colors taken from the artwork, used to paint QR modules
  function buildPalette(cells) {
    const { cols, rows, rgb } = cells;
    let best = null;
    let bestScore = -1;
    for (let i = 0; i < cols * rows; i += 3) {
      const [h, s, l] = rgbToHsl(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]);
      const score = s * (1 - Math.abs(l - 0.5));
      if (score > bestScore) { bestScore = score; best = [h, s, l]; }
    }
    return {
      finder: best && best[1] > 0.25 ? hsl(best[0], Math.max(0.65, best[1]), 0.62) : '#e8b23a',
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
  function geometry(cells, box) {
    const ch = Math.min(box.h / cells.rows, box.w / (cells.cols * CELL_ASPECT));
    const cw = ch * CELL_ASPECT;
    return { cw, ch, fs: ch * 1.02, x0: (box.w - cw * cells.cols) / 2, y0: (box.h - ch * cells.rows) / 2 };
  }

  function ensureBitmap(s, box) {
    const key = `${Math.round(box.w)}x${Math.round(box.h)}@${L.dpr}`;
    if (s.bmp && s.bmpKey === key) return;
    if (s.hero) s.cells = null; // hero grid size depends on the viewport
    ensureCells(s);
    const off = document.createElement('canvas');
    off.width = Math.round(box.w * L.dpr);
    off.height = Math.round(box.h * L.dpr);
    const g = off.getContext('2d');
    g.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
    const { cols, rows, chars, colors } = s.cells;
    const geo = geometry(s.cells, box);
    g.font = `700 ${geo.fs}px ${FONT_STACK}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let last = '';
    for (let r = 0; r < rows; r++) {
      const y = geo.y0 + (r + 0.5) * geo.ch;
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        if (chars[i] === 32) continue;
        if (colors[i] !== last) { g.fillStyle = colors[i]; last = colors[i]; }
        g.fillText(String.fromCharCode(chars[i]), geo.x0 + (c + 0.5) * geo.cw, y);
      }
    }
    s.bmp = off;
    s.bmpKey = key;
    s.geo = geo;
  }

  // Rotating 3D model, re-rendered at most 30 times a second
  function ensure3D(s, box, now) {
    const bw = Math.round(box.w * L.dpr), bh = Math.round(box.h * L.dpr), key = `${bw}x${bh}`;
    if (s.bmp && s.bmpKey === key && now - s.t3d < 1 / 30) return;
    if (!s.r3d) s.r3d = Heritage3D.create(s.item.key);
    const out = s.r3d.frame(bw, bh, (L.mobile ? CELL_W_3D.mobile : CELL_W_3D.desktop) * L.dpr, 0.7 + (reducedMotion ? 0 : now * SPIN));
    s.bmp = out.canvas;
    s.bmpKey = key;
    s.t3d = now;
    if (!s.palette) { s.cells = { cols: out.cols, rows: out.rows, rgb: out.rgb }; s.palette = buildPalette(s.cells); }
  }

  function drawSweep(s, box, prog) {
    const { cols, rows, chars, rgb } = s.cells;
    const geo = s.geo;
    const band = 0.05;
    const pos = -0.1 + prog * 1.2;
    ctx.font = `700 ${geo.fs}px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const d = (c / cols) * 0.6 + (r / rows) * 0.4 - pos;
        if (d > band || d < -band) continue;
        const i = r * cols + c;
        if (chars[i] === 32 || chars[i] === 46 || chars[i] === 58) continue; // leave faint background alone
        const k = 1 - Math.abs(d) / band;
        const x = box.x + geo.x0 + (c + 0.5) * geo.cw;
        const y = box.y + geo.y0 + (r + 0.5) * geo.ch;
        ctx.fillStyle = BG;
        ctx.fillRect(x - geo.cw / 2, y - geo.ch / 2, geo.cw, geo.ch);
        const m = 0.15 + 0.4 * k;
        ctx.fillStyle = `rgb(${mixc(rgb[i * 3], m)}, ${mixc(rgb[i * 3 + 1], m)}, ${mixc(rgb[i * 3 + 2], m)})`;
        ctx.fillText(String.fromCharCode(chars[i]), x, y);
      }
    }
  }

  function drawQR(s, box, dx, t) {
    if (!s.qr) {
      const q = qrcode(0, 'M');
      q.addData(s.item.url, 'Byte');
      q.make();
      const n = q.getModuleCount();
      const dark = new Uint8Array(n * n);
      const colors = new Array(n * n);
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        dark[r * n + c] = q.isDark(r, c) ? 1 : 0;
        colors[r * n + c] = isFinder(r, c, n) ? s.palette.finder : s.palette.at(r, c, n);
      }
      s.qr = { n, dark, colors };
    }
    const { n, dark, colors } = s.qr;
    const size = Math.min(box.w, box.h) * 0.74;
    const m = size / n;
    const x0 = box.x + dx + (box.w - size) / 2;
    const y0 = box.y + (box.h - size) / 2 - m * 2;

    ctx.globalAlpha = smooth(clamp(t * 2.2, 0, 1));
    ctx.fillStyle = BG;
    roundRect(ctx, x0 - m * 2, y0 - m * 2, size + m * 4, size + m * 4, m * 1.5);
    ctx.globalAlpha = 1;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const i = r * n + c;
        if (!dark[i]) continue;
        const h = hash(r * 31 + 7, c * 17 + 3);
        const dist = Math.hypot(r - n / 2, c - n / 2) / (n * 0.71);
        const local = clamp((t - (h * 0.3 + dist * 0.3)) / 0.4, 0, 1);
        if (local <= 0) continue;
        const sz = (m + 0.4) * easeOutBack(local);
        ctx.fillStyle = colors[i];
        ctx.fillRect(x0 + c * m + (m - sz) / 2, y0 + r * m + (m - sz) / 2, sz, sz);
      }
    }
    ctx.globalAlpha = clamp((t - 0.6) / 0.4, 0, 1) * 0.8;
    ctx.fillStyle = '#c9c6bd';
    ctx.font = `500 ${L.mobile ? 11 : 13}px ui-sans-serif, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('Scan for visitor info · 방문 정보 (VisitKorea)', x0 + size / 2, y0 + size + m * 2 + 8);
    ctx.globalAlpha = 1;
  }

  function draw(now) {
    ctx.globalAlpha = 1;
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, L.W, L.H);
    for (let i = 0; i < N; i++) {
      const s = slides[i];
      const d = i - state.p;
      if (Math.abs(d) > 1.25) continue;
      const box = s.hero ? L.hero : L.art;
      if (s.has3d) ensure3D(s, box, now); else ensureBitmap(s, box);
      const ad = Math.min(1, Math.abs(d));
      const dx = d * L.W * 0.85;
      const scale = 1 - 0.12 * ad;
      const artAlpha = (1 - smooth(Math.min(1, Math.abs(d) * 1.15))) * (1 - smooth(clamp(s.t * 1.7, 0, 1)));
      if (artAlpha > 0.001) {
        ctx.globalAlpha = artAlpha;
        ctx.drawImage(s.bmp, box.x + dx + (box.w * (1 - scale)) / 2, box.y + (box.h * (1 - scale)) / 2, box.w * scale, box.h * scale);
        ctx.globalAlpha = 1;
      }
      const settled = Math.abs(d) < 0.01;
      if (settled && s.t === 0 && !reducedMotion && !s.has3d) {
        const prog = (now - state.sweepStart) / 1.4;
        if (prog >= 0 && prog <= 1) drawSweep(s, box, prog);
      }
      if (s.t > 0.001 && !s.hero) drawQR(s, box, dx, s.t);
    }
  }

  // ---------------------------------------------------------------------------
  // Panel + navigation
  // ---------------------------------------------------------------------------
  const dotsEl = $('dots');
  ITEMS.forEach((it, k) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `${it.nameEn} · ${it.nameKo}`);
    b.title = `${it.nameEn} · ${it.nameKo}`;
    b.addEventListener('click', () => go(k + 1));
    li.appendChild(b);
    dotsEl.appendChild(li);
  });
  const dotEls = [...dotsEl.querySelectorAll('button')];

  let panelTimer = 0;
  function setCurrent(k) {
    if (k === state.cur) return;
    const prev = slides[state.cur];
    if (prev) prev.showQR = false;
    state.cur = k;
    state.sweepStart = performance.now() / 1000 + 0.4;
    dotEls.forEach((d, i) => d.setAttribute('aria-current', String(i + 1 === k)));
    clearTimeout(panelTimer);
    if (k === 0) {
      panelEl.classList.add('out');
      panelTimer = setTimeout(() => { panelEl.hidden = true; }, 350);
      return;
    }
    panelEl.hidden = false;
    panelEl.classList.add('out');
    panelTimer = setTimeout(() => {
      fillPanel(slides[k].item, k);
      panelEl.classList.remove('out');
    }, panelEl.hidden ? 0 : 180);
  }

  function fillPanel(it, k) {
    $('p-index').textContent = `${String(k).padStart(2, '0')} / ${String(ITEMS.length).padStart(2, '0')}`;
    $('p-unesco').hidden = !it.unesco;
    $('p-name').textContent = it.nameEn;
    $('p-name-ko').textContent = it.nameKo;
    $('p-meta').textContent = `${it.era} · ${it.place}`;
    $('p-en').textContent = it.en;
    $('p-ko').textContent = it.ko;
    const note = $('p-note');
    note.hidden = !it.note;
    note.textContent = it.note ? `${it.note} ${it.noteKo || ''}` : '';
    $('p-link').href = it.url;
    const credit = $('p-credit');
    credit.href = it.image.page;
    credit.textContent = slides[k].has3d ? 'Original 3D model · 직접 만든 3D 모델' : it.grid.flat ? 'Original illustration · 직접 그린 일러스트' : `Image: Wikimedia Commons · ${it.image.license}`;
    syncQrButton();
  }

  function syncQrButton() {
    const s = slides[state.cur];
    const on = !!(s && s.showQR);
    qrBtn.setAttribute('aria-pressed', String(on));
    qrBtn.textContent = on ? 'Show artwork · 작품 보기' : 'Show QR · QR 보기';
  }

  function toggleQR() {
    const s = slides[state.cur];
    if (!s || s.hero) return;
    s.showQR = !s.showQR;
    syncQrButton();
  }

  function go(k) {
    k = clamp(k, 0, N - 1);
    window.scrollTo({ top: k * L.H, behavior: reducedMotion ? 'auto' : 'smooth' });
  }

  // Flick to the next slide: when scrolling stops, finish the move in the direction the user
  // started, however small. (CSS snapping springs back to the nearest slide on small swipes.)
  let anchor = 0, touching = false, settleTimer = 0;
  function settle() {
    if (touching) return;
    const p = window.scrollY / L.H;
    if (p > N - 1 + 0.01) return; // footer scrolls freely
    const k = Math.round(p);
    if (Math.abs(p - k) < 0.01) { anchor = k; return; }
    go(p > anchor ? Math.ceil(p) : Math.floor(p));
  }
  window.addEventListener('scroll', () => { clearTimeout(settleTimer); settleTimer = setTimeout(settle, 140); }, { passive: true });
  window.addEventListener('touchstart', () => { touching = true; }, { passive: true });
  window.addEventListener('touchend', () => { touching = false; settle(); }, { passive: true });
  window.addEventListener('touchcancel', () => { touching = false; }, { passive: true });

  qrBtn.addEventListener('click', toggleQR);
  canvas.addEventListener('click', (e) => {
    const s = slides[state.cur];
    if (!s) return;
    if (s.hero) { go(1); return; }
    const b = L.art;
    if (e.clientX >= b.x && e.clientX <= b.x + b.w && e.clientY >= b.y && e.clientY <= b.y + b.h) toggleQR();
  });
  window.addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input, textarea')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(state.cur + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(state.cur - 1); }
    if ((e.key === 'q' || e.key === 'Q') && state.cur > 0) toggleQR();
  });

  // ---------------------------------------------------------------------------
  // Loop
  // ---------------------------------------------------------------------------
  let lastT = performance.now() / 1000;
  function frame(ms) {
    const now = ms / 1000;
    const dt = Math.min(0.05, now - lastT);
    lastT = now;

    const p = clamp(window.scrollY / L.H, 0, N - 1);
    if (p !== state.p) { state.p = p; state.dirty = true; }
    setCurrent(Math.round(p));
    panelEl.classList.toggle('moving', Math.abs(p - Math.round(p)) > 0.18);

    heroEl.style.opacity = String(clamp(1 - p * 2.2, 0, 1));

    for (const s of slides) {
      const target = s.showQR ? 1 : 0;
      if (s.t !== target) {
        s.t = clamp(s.t + Math.sign(target - s.t) * (dt / 0.85), 0, 1);
        state.dirty = true;
      }
    }
    // light sweep across the current artwork every few seconds
    if (!reducedMotion) {
      if (now - state.sweepStart > 7) state.sweepStart = now;
      if (now - state.sweepStart >= 0 && now - state.sweepStart <= 1.45) state.dirty = true;
    }
    if (!reducedMotion && slides.some((s, i) => s.has3d && Math.abs(i - p) < 1.25 && s.t < 1)) state.dirty = true;
    if (state.dirty) {
      state.dirty = false;
      draw(now);
    }
    requestAnimationFrame(frame);
  }

  // ---------------------------------------------------------------------------
  // Credits
  // ---------------------------------------------------------------------------
  const creditsEl = $('credits');
  for (const it of ITEMS) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = it.image.page;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = it.image.file;
    li.append(`${it.nameEn} (${it.nameKo}) — `, a, ` · ${it.image.credit || 'unknown'} · ${it.image.license}`);
    creditsEl.appendChild(li);
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function easeOutBack(t) { const k = 1.7; return 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2); }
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

  // ---------------------------------------------------------------------------
  // Boot
  // ---------------------------------------------------------------------------
  window.addEventListener('resize', resize);
  resize();
  setCurrent(0);
  requestAnimationFrame(frame);
})();
