(() => {
  'use strict';

  const ITEMS = window.HERITAGE || [];
  const REGIONS = window.REGIONS || [];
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
  const hintEl = document.getElementById('hint');
  const cueEl = heroEl.querySelector('.cue');
  let hintUsed = false; // the cue goes away for good once the visitor has found the QR
  const $ = (id) => document.getElementById(id);

  // slide 0 is home: the "KOREA" title, which turns into the region map on click (mt 0 -> 1).
  // Picking a region fills slides 1..n with that region's items.
  // focus: region zoomed in on the map (zt 0 -> 1); fkey keeps it while zooming back out.
  const home = { hero: true, map: false, mt: 0, focus: null, fkey: null, zt: 0, t: 0, bmp: null, bmpKey: '', anchors: [] };
  const newSlide = (item) => ({ item, cells: null, palette: null, bmp: null, bmpKey: '', showQR: false, t: 0, qr: null });
  let slides = [home];
  let N = 1;
  let region = null;
  const mapR = Heritage3D.create('korea');
  const CELL_W_3D = { desktop: 4.5, mobile: 3.2 }; // css px per character
  const SPIN = 0.22; // rad/s
  const pace = Heritage3D.pace; // shared DPR cap / fps / adaptive quality (heritage3d.js)

  const L = {};
  const state = { p: 0, cur: -1, dirty: true };

  // ---------------------------------------------------------------------------
  // Layout
  // ---------------------------------------------------------------------------
  function resize() {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const dpr = pace.dpr();
    const mobile = W < 900;
    Object.assign(L, {
      W, H, dpr, mobile,
      art: mobile
        ? { x: 12, y: H * 0.05, w: W - 24, h: H * 0.44 }
        : { x: W * 0.04, y: H * 0.09, w: W * 0.58, h: H * 0.82 },
      hero: mobile
        ? { x: 12, y: H * 0.14, w: W - 24, h: H * 0.42 }
        : { x: W * 0.05, y: H * 0.1, w: W * 0.9, h: H * 0.56 },
      // phones: the map box is wider than the screen; the fit allows for a full turn, but the map only sways, so it fills the width
      map: mobile ? { x: -W * 0.15, y: H * 0.03, w: W * 1.3, h: H * 0.94 } : { x: 0, y: H * 0.03, w: W, h: H * 0.94 },
      // where the focused region lands, and how big (px radius)
      // desktop: a little above centre, so tall plateaus (Jeonju) end above the pager dots
      focus: mobile ? { x: W * 0.5, y: H * 0.26, r: W * 0.2 } : { x: W * 0.3, y: H * 0.4, r: Math.min(W, H) * 0.17 },
    });
    cueEl.textContent = mobile ? 'tap' : 'click';
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    stage.style.height = `${H}px`;
    track.style.height = `${N * H}px`;
    hintEl.style.left = `${L.art.x + L.art.w / 2}px`;
    hintEl.style.top = `${L.art.y + L.art.h}px`;
    regionEls.forEach((el, i) => { el.className = `region ${labelSide(REGIONS[i])}`; });
    state.dirty = true;
  }

  // ---------------------------------------------------------------------------
  // Title: big "KOREA" lettering filled with dancheong colors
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

  function ensureTitle(s, box) {
    const key = `${Math.round(box.w)}x${Math.round(box.h)}@${L.dpr}`;
    if (s.bmp && s.bmpKey === key) return;
    s.cells = heroCells(); // grid size depends on the viewport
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
  }

  // Rotating 3D model, re-rendered at most 30 times a second
  function ensureModel(s, box, now) {
    const bw = Math.round(box.w * L.dpr), bh = Math.round(box.h * L.dpr), key = `${bw}x${bh}`;
    if (s.bmp && s.bmpKey === key && now - s.t3d < 1 / pace.fps) return;
    if (!s.r3d) s.r3d = Heritage3D.create(s.item.key);
    const out = s.r3d.frame(bw, bh, (L.mobile ? CELL_W_3D.mobile : CELL_W_3D.desktop) * L.dpr * pace.cell, 0.7 + (reducedMotion ? 0 : now * SPIN));
    s.bmp = out.canvas;
    s.bmpKey = key;
    s.t3d = now;
    if (!s.palette) { s.cells = { cols: out.cols, rows: out.rows, rgb: out.rgb }; s.palette = buildPalette(s.cells); }
  }

  // Region map, swaying gently; labels follow the projected region tops
  function drawHome(s, d, now) {
    const ad = Math.min(1, Math.abs(d)), dx = d * L.W * 0.85, scale = 1 - 0.12 * ad;
    const alpha = 1 - smooth(Math.min(1, ad * 1.15)), mt = smooth(s.mt);
    const place = (box) => [box.x + dx + (box.w * (1 - scale)) / 2, box.y + (box.h * (1 - scale)) / 2, box.w * scale, box.h * scale];
    if (mt < 1) {
      ensureTitle(s, L.hero);
      ctx.globalAlpha = alpha * (1 - mt);
      ctx.drawImage(s.bmp, ...place(L.hero));
    }
    if (mt > 0) {
      const box = L.map, bw = Math.round(box.w * L.dpr), bh = Math.round(box.h * L.dpr);
      const zt = smooth(s.zt), g = s.fkey && mapR.regions[s.fkey];
      const view = g ? { at: g.at, r: g.r, e: zt, fit: L.focus.r * L.dpr, sx: (L.focus.x - box.x) * L.dpr, sy: (L.focus.y - box.y) * L.dpr, dim: 0.88 } : null;
      mapR.frame(bw, bh, (L.mobile ? CELL_W_3D.mobile : CELL_W_3D.desktop) * L.dpr * pace.cell, reducedMotion ? 0 : 0.17 * (1 - 0.7 * zt) * Math.sin(now * 0.35), view);
      const [x, y, w, h] = place(box), k = w / bw;
      ctx.globalAlpha = alpha * mt;
      ctx.drawImage(mapR.canvas, x, y, w, h);
      s.anchors = REGIONS.map((r) => {
        // label anchor: above the top (default), under the foot ('below') or beside the west edge ('left')
        const side = labelSide(r), g = mapR.regions[r.key], [px, py] = mapR.project(g.at), [lx, ly] = mapR.project(side === 'below' ? g.foot : side === 'left' ? [g.at[0] - g.r * 1.2, g.foot[1], g.at[2]] : g.at);
        return { key: r.key, x: x + px * k, y: y + py * k, lx: x + lx * k, ly: y + ly * k };
      });
    }
    ctx.globalAlpha = 1;
    const la = alpha * mt * (1 - smooth(s.zt));
    const widths = regionEls.map((el) => el.offsetWidth); // all layout reads before the style writes below (one layout, not one per label)
    regionEls.forEach((el, i) => {
      const a = s.anchors[i];
      if (!a) return;
      // keep the label on screen: the phone map runs to the edges
      const side = labelSide(REGIONS[i]), w = widths[i], x = side === 'left' ? Math.max(a.lx, w + 4) : clamp(a.lx, w / 2 + 4, L.W - w / 2 - 4);
      el.style.transform = `translate(${x}px, ${a.ly}px) ${{ below: 'translate(-50%, 0)', left: 'translate(-100%, -50%)' }[side] || 'translate(-50%, -100%)'}`;
      el.style.opacity = String(la);
      el.style.pointerEvents = la > 0.6 ? 'auto' : 'none';
      el.tabIndex = la > 0.6 ? 0 : -1;
    });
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
    const y0 = box.y + (box.h - size) / 2;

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
  }

  function draw(now) {
    ctx.globalAlpha = 1;
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, L.W, L.H);
    for (let i = 0; i < N; i++) {
      const s = slides[i];
      const d = i - state.p;
      if (Math.abs(d) > 1.25) continue;
      if (s.hero) { drawHome(s, d, now); continue; }
      const box = L.art;
      ensureModel(s, box, now);
      const ad = Math.min(1, Math.abs(d));
      const dx = d * L.W * 0.85;
      const scale = 1 - 0.12 * ad;
      const artAlpha = (1 - smooth(Math.min(1, Math.abs(d) * 1.15))) * (1 - smooth(clamp(s.t * 1.7, 0, 1)));
      if (artAlpha > 0.001) {
        ctx.globalAlpha = artAlpha;
        ctx.drawImage(s.bmp, box.x + dx + (box.w * (1 - scale)) / 2, box.y + (box.h * (1 - scale)) / 2, box.w * scale, box.h * scale);
        ctx.globalAlpha = 1;
      }
      if (s.t > 0.001) drawQR(s, box, dx, s.t);
    }
  }

  // ---------------------------------------------------------------------------
  // Panel + navigation
  // ---------------------------------------------------------------------------
  const dotsEl = $('dots');
  let dotEls = [];
  function buildDots() {
    dotsEl.replaceChildren();
    dotEls = slides.slice(1).map(({ item: it }, k) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', `${it.nameEn} · ${it.nameKo}`);
      b.title = `${it.nameEn} · ${it.nameKo}`;
      b.addEventListener('click', () => go(k + 1));
      li.appendChild(b);
      dotsEl.appendChild(li);
      return b;
    });
  }

  // label side: 'below' / 'left' / '' (above); labelPhone overrides it on phones (Jeju: above the island it sits on the peninsula)
  const labelSide = (r) => (L.mobile && r.labelPhone) || r.label || '';
  const regionEls = REGIONS.map((r) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `region ${labelSide(r)}`;
    b.tabIndex = -1;
    b.style.setProperty('--c', mapR.regions[r.key].color);
    b.innerHTML = '<b></b><span></span>';
    b.firstChild.textContent = r.nameEn;
    b.lastChild.textContent = r.nameKo;
    b.addEventListener('click', () => focusRegion(r.key));
    $('regions').appendChild(b);
    return b;
  });

  // Levels: title -> map -> region. Each step down is a history entry, so the browser / phone
  // back button and the breadcrumb both walk back up.
  const crumbsEl = $('crumbs');
  const level = () => (home.focus ? 2 : home.map ? 1 : 0);
  function openMap() {
    if (home.map) return;
    home.map = true;
    history.pushState({ v: 'map' }, '');
    syncCrumbs();
    state.dirty = true;
  }
  function up(to) { // to: 0 title, 1 map
    if (level() > to) history.go(to - level());
  }
  window.addEventListener('popstate', (e) => {
    const st = e.state || {};
    if (st.v === 'region') { if (home.focus !== st.key) focusRegion(st.key, false); }
    else if (home.focus) unfocus();
    home.map = !!st.v;
    go(0);
    syncCrumbs();
    state.dirty = true;
  });
  history.scrollRestoration = 'manual'; // levels decide the scroll position, not the browser
  if (history.state) history.replaceState(null, ''); // a reload starts at the title again
  function syncCrumbs() {
    crumbsEl.hidden = !home.map;
    const at = home.focus ? (state.cur === 0 ? 'region' : '') : 'map';
    for (const b of crumbsEl.querySelectorAll('button')) {
      if (b.dataset.to === at) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    }
    for (const el of crumbsEl.querySelectorAll('.in-region')) el.hidden = !home.focus;
  }
  crumbsEl.addEventListener('click', (e) => {
    const to = e.target.dataset && e.target.dataset.to;
    if (!to || e.target.getAttribute('aria-current')) return;
    if (to === 'region') go(0); else up(to === 'map' ? 1 : 0);
  });

  // Zoom into a region: its slides are built right away, so scrolling on also enters them
  const rpanelEl = $('rpanel');
  function focusRegion(key, push = true) {
    region = REGIONS.find((r) => r.key === key);
    home.focus = home.fkey = key;
    slides = [home, ...ITEMS.filter((it) => it.region === key).map(newSlide)];
    N = slides.length;
    const color = mapR.regions[key].color;
    rpanelEl.style.setProperty('--c', color);
    crumbsEl.style.setProperty('--c', color);
    crumbsEl.querySelector('button.in-region').textContent = region.nameEn;
    if (push) history.pushState({ v: 'region', key }, '');
    $('r-count').textContent = `${N - 1} places`;
    $('r-name').textContent = region.nameEn;
    $('r-name-ko').textContent = region.nameKo;
    $('r-en').textContent = region.en;
    $('r-ko').textContent = region.ko;
    $('r-guide').href = `regions/${key}.html`;
    $('r-places').replaceChildren(...slides.slice(1).map((s, k) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = s.item.nameEn;
      b.addEventListener('click', () => go(k + 1));
      li.appendChild(b);
      return li;
    }));
    rpanelEl.hidden = false;
    buildDots();
    resize();
    syncCrumbs();
  }
  function unfocus() {
    home.focus = null;
    slides = [home];
    N = 1;
    buildDots();
    resize();
  }
  $('r-go').addEventListener('click', () => go(1));

  let panelTimer = 0;
  function setCurrent(k) {
    if (k === state.cur) return;
    const prev = slides[state.cur];
    if (prev) prev.showQR = false;
    hintEl.setAttribute('aria-pressed', 'false');
    state.cur = k;
    syncCrumbs();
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
    $('p-index').textContent = `${String(k).padStart(2, '0')} / ${String(N - 1).padStart(2, '0')}`;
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
    $('p-guide').href = `places/${it.key}.html`;
    $('p-card').href = `postcard.html?m=${it.key}#make`;
  }

  function toggleQR() {
    const s = slides[state.cur];
    if (!s || s.hero) return;
    s.showQR = !s.showQR;
    hintUsed = true;
    hintEl.setAttribute('aria-pressed', String(s.showQR));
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
    const k = Math.round(p);
    if (Math.abs(p - k) < 0.01) { anchor = k; return; }
    go(p > anchor ? Math.ceil(p) : Math.floor(p));
  }
  window.addEventListener('scroll', () => { clearTimeout(settleTimer); settleTimer = setTimeout(settle, 140); }, { passive: true });
  window.addEventListener('touchstart', () => { touching = true; }, { passive: true });
  window.addEventListener('touchend', () => { touching = false; settle(); }, { passive: true });
  window.addEventListener('touchcancel', () => { touching = false; }, { passive: true });

  hintEl.addEventListener('click', toggleQR);
  canvas.addEventListener('click', (e) => {
    const s = slides[state.cur];
    if (!s) return;
    if (s.hero) {
      if (!home.map) openMap();
      else {
        const k = regionAt(e);
        if (home.focus) { if (k === home.focus) go(1); else up(1); }
        else if (k) focusRegion(k);
      }
      return;
    }
    if (onArt(e)) toggleQR();
  });
  canvas.addEventListener('mousemove', (e) => {
    const hot = state.cur === 0 ? !home.map || !!regionAt(e) : onArt(e);
    canvas.style.cursor = hot ? 'pointer' : '';
  });
  // nearest region top within reach of the pointer
  function regionAt(e) {
    let best = null, bd = Infinity;
    for (const a of home.anchors) {
      const reach = a.key === home.focus && home.zt > 0.5 ? L.focus.r * 1.4 : Math.min(L.W, L.H) * 0.09;
      const dd = Math.hypot(e.clientX - a.x, e.clientY - a.y - 10);
      if (dd < reach && dd < bd) { bd = dd; best = a.key; }
    }
    return best;
  }
  window.addEventListener('wheel', (e) => { if (!home.map && e.deltaY > 0) openMap(); }, { passive: true });
  function onArt(e) {
    const b = L.art;
    return !L.mobile && e.clientX >= b.x && e.clientX <= b.x + b.w && e.clientY >= b.y && e.clientY <= b.y + b.h;
  }
  window.addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input, textarea')) return;
    if (!home.map && ['Enter', ' ', 'ArrowRight', 'ArrowDown'].includes(e.key)) { e.preventDefault(); openMap(); return; }
    if (e.key === 'Escape') { if (state.cur > 0) go(0); else if (level() > 0) up(level() - 1); return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); go(state.cur + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(state.cur - 1); }
    if ((e.key === 'q' || e.key === 'Q') && state.cur > 0 && !L.mobile) toggleQR();
  });

  // ---------------------------------------------------------------------------
  // Loop
  // ---------------------------------------------------------------------------
  let lastT = performance.now() / 1000, lastDraw = 0;
  function frame(ms) {
    requestAnimationFrame(frame);
    if (!pace.tick(ms)) return;
    const now = ms / 1000;
    const dt = Math.min(0.05, now - lastT);
    lastT = now;

    const p = clamp(window.scrollY / L.H, 0, N - 1);
    if (p !== state.p) { state.p = p; state.dirty = true; }
    setCurrent(Math.round(p));
    const moving = Math.abs(p - Math.round(p)) > 0.18;
    panelEl.classList.toggle('moving', moving);
    hintEl.classList.toggle('off', hintUsed || moving || state.cur === 0);

    heroEl.style.opacity = String(clamp(1 - p * 2.2, 0, 1) * (1 - home.mt));
    const mtTarget = home.map ? 1 : 0;
    if (home.mt !== mtTarget) { home.mt = clamp(home.mt + Math.sign(mtTarget - home.mt) * (dt / 0.9), 0, 1); state.dirty = true; }
    // idle sway / spin redraws at pace.fps; scrolling and transitions (state.dirty) redraw every frame
    let anim = home.mt > 0 && p < 1.25 && !reducedMotion;
    const ztTarget = home.focus ? 1 : 0;
    if (home.zt !== ztTarget) {
      home.zt = clamp(home.zt + Math.sign(ztTarget - home.zt) * (dt / 0.8), 0, 1);
      if (home.zt === 0 && !home.focus) home.fkey = null; // a first frame with dt <= 0 must not drop a new focus
      state.dirty = true;
    }
    rpanelEl.classList.toggle('out', !(state.cur === 0 && home.focus && home.zt > 0.6 && !moving));

    for (const s of slides) {
      const target = s.showQR ? 1 : 0;
      if (s.t !== target) {
        s.t = clamp(s.t + Math.sign(target - s.t) * (dt / 0.85), 0, 1);
        state.dirty = true;
      }
    }
    if (!reducedMotion && slides.some((s, i) => !s.hero && Math.abs(i - p) < 1.25 && s.t < 1)) anim = true;
    if (state.dirty || (anim && now - lastDraw >= 1 / pace.fps - 0.004)) {
      state.dirty = false;
      lastDraw = now;
      draw(now);
      pace.drew();
    }
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function easeOutBack(t) { const k = 1.7; return 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2); }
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
  // deep link from the landing page (korea.html): heritage.html#seoul opens straight on that region
  const deep = REGIONS.find((r) => `#${r.key}` === location.hash);
  if (deep) { openMap(); home.mt = 1; focusRegion(deep.key); }
  requestAnimationFrame(frame);
})();
