(() => {
  'use strict';

  // ---------------------------------------------------------------------------
  // Themes: the three tree colors you can pick from the panel.
  // ---------------------------------------------------------------------------
  const THEMES = {
    evergreen: {
      body: { h: 134, s: 70, l0: 16, l1: 56 },
      ornaments: ['#ff3b5c', '#ffb347', '#47a6ff', '#f4f4f4', '#ff5fd2'],
      star: '#ffab40',
      light: '#fff6c8',
      finder: '#ff3355',
    },
    candy: {
      body: { h: 130, s: 50, l0: 18, l1: 62 },
      ornaments: ['#ff3d8b', '#ff7ab6', '#ffd1e6', '#ffffff'],
      star: '#ffe3f1',
      light: '#ffffff',
      finder: '#ff3d8b',
    },
    golden: {
      body: { h: 36, s: 92, l0: 18, l1: 56 },
      ornaments: ['#ff3b30', '#ffffff', '#d7263d', '#fff0b8'],
      star: '#fff4d0',
      light: '#fffbe6',
      finder: '#ff7438',
    },
  };

  const SHADES = 6;
  for (const t of Object.values(THEMES)) {
    const { h, s, l0, l1 } = t.body;
    t.shades = Array.from({ length: SHADES }, (_, i) => `hsl(${h} ${s}% ${l0 + ((l1 - l0) * i) / (SHADES - 1)}%)`);
    t.module = `hsl(${h} ${s}% 60%)`; // brighter than the tree so phones can scan it
    t.ornamentsHi = t.ornaments.map((c) => mix(c, '#ffffff', 0.55));
    t.starHi = mix(t.star, '#ffffff', 0.6);
  }

  // ---------------------------------------------------------------------------
  // Tree geometry (world units: tree height ~= 1, y up, x right).
  // Each tier is a cone slice; the front hem dips by TILT to fake a camera
  // looking slightly down at the tree.
  // ---------------------------------------------------------------------------
  const TIERS = [
    { y0: 0.0, y1: 0.4, r0: 0.44, r1: 0.17 },
    { y0: 0.27, y1: 0.62, r0: 0.35, r1: 0.11 },
    { y0: 0.49, y1: 0.82, r0: 0.26, r1: 0.06 },
    { y0: 0.69, y1: 0.97, r0: 0.17, r1: 0.0 },
  ];
  const TILT = 0.11;
  const STAR = { y: 1.05, ro: 0.105, ri: 0.05 };
  const WORLD_TOP = STAR.y + STAR.ro + 0.01;
  const WORLD_BOTTOM = -0.06;
  const HALF_W = 0.46;
  const RAMP = '.:-=+*#%@';
  const STAR_CHARS = '####%@';
  const TAU = Math.PI * 2;

  const rand = mulberry32(20261225);
  const ORNAMENTS = [];
  const counts = [24, 18, 13, 7];
  TIERS.forEach((t, ti) => {
    const fMax = ti === TIERS.length - 1 ? 0.75 : 0.6;
    for (let i = 0; i < counts[ti]; i++) {
      const f = 0.08 + rand() * (fMax - 0.08);
      ORNAMENTS.push({
        t: ti,
        y: t.y0 + f * (t.y1 - t.y0),
        th: rand() * TAU,
        c: Math.floor(rand() * 20),
        s: 0.02 + rand() * 0.013,
      });
    }
  });

  // ---------------------------------------------------------------------------
  // DOM + state
  // ---------------------------------------------------------------------------
  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d');
  const layer = document.createElement('canvas');
  const lctx = layer.getContext('2d');
  const glow = document.createElement('canvas');
  const gctx = glow.getContext('2d');
  const supportsFilter = typeof ctx.filter === 'string';

  const hintEl = document.getElementById('hint');
  const panelEl = document.getElementById('panel');
  const linkEl = document.getElementById('link');
  const snowEl = document.getElementById('snow');
  const swatchEls = [...document.querySelectorAll('.swatch')];

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const BASE_SPIN = reducedMotion ? 0.12 : 0.45; // rad/s, always turning slowly
  const SELECT_SPIN = reducedMotion ? 3 : 13; // rad/s burst when a color is picked
  const WAVE_TIME = 1.1; // s, color sweep from bottom to top
  const DEFAULT_LINK = 'https://example.com';

  const params = new URLSearchParams(location.search);
  const state = {
    themeFrom: 'evergreen',
    themeTo: 'evergreen',
    waveStart: -10,
    rot: 0.4,
    spin: 0,
    jump: 0,
    showQR: params.get('view') === 'qr',
    modeT: params.get('view') === 'qr' ? 1 : 0,
    snow: true,
    qr: null,
    qrText: '',
    qrError: '',
  };

  const L = {}; // layout

  // ---------------------------------------------------------------------------
  // Persistence (best effort)
  // ---------------------------------------------------------------------------
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
  };

  const initialTheme = [params.get('theme'), store.get('tree.theme')].find((t) => t && THEMES[t]) || 'evergreen';
  state.themeFrom = state.themeTo = initialTheme;
  linkEl.value = params.get('link') || store.get('tree.link') || '';
  const savedSnow = store.get('tree.snow');
  if (savedSnow !== null) state.snow = savedSnow === '1';
  snowEl.checked = state.snow;

  // ---------------------------------------------------------------------------
  // UI wiring
  // ---------------------------------------------------------------------------
  function syncSwatches() {
    for (const el of swatchEls) {
      const on = el.dataset.theme === state.themeTo;
      el.setAttribute('aria-checked', String(on));
      el.tabIndex = on ? 0 : -1;
    }
    document.documentElement.style.setProperty('--accent', swatchEls.find((e) => e.dataset.theme === state.themeTo).style.getPropertyValue('--c'));
  }

  function selectTheme(name, now) {
    if (!THEMES[name]) return;
    // The last picked palette becomes the "from" side of the color sweep.
    state.themeFrom = state.themeTo;
    state.themeTo = name;
    state.waveStart = now;
    state.spin = SELECT_SPIN;
    state.jump = 1;
    store.set('tree.theme', name);
    syncSwatches();
  }

  swatchEls.forEach((el, i) => {
    el.addEventListener('click', () => selectTheme(el.dataset.theme, performance.now() / 1000));
    el.addEventListener('keydown', (e) => {
      const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!dir) return;
      e.preventDefault();
      const next = swatchEls[(i + dir + swatchEls.length) % swatchEls.length];
      next.focus();
      next.click();
    });
  });

  let linkTimer = 0;
  linkEl.addEventListener('input', () => {
    clearTimeout(linkTimer);
    linkTimer = setTimeout(() => {
      store.set('tree.link', linkEl.value.trim());
      buildQR();
    }, 180);
  });
  linkEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      buildQR();
      setMode(true);
      linkEl.blur();
    }
  });

  snowEl.addEventListener('change', () => {
    state.snow = snowEl.checked;
    store.set('tree.snow', state.snow ? '1' : '0');
  });

  function setMode(qr) {
    state.showQR = qr;
    hintEl.textContent = qr ? 'Tap to see the tree' : 'Tap the tree to see QR code';
    canvas.setAttribute('aria-label', qr ? `QR 코드: ${state.qrText}. 탭하면 트리로 돌아갑니다.` : '크리스마스트리. 탭하면 QR 코드가 보입니다.');
  }

  let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener('pointerup', (e) => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    down = null;
    if (moved < 10) setMode(!state.showQR);
  });
  canvas.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setMode(!state.showQR);
    }
  });

  // ---------------------------------------------------------------------------
  // QR
  // ---------------------------------------------------------------------------
  function buildQR() {
    const text = linkEl.value.trim() || DEFAULT_LINK;
    try {
      qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
      const q = qrcode(0, 'M');
      q.addData(text, 'Byte');
      q.make();
      const n = q.getModuleCount();
      const dark = new Uint8Array(n * n);
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) dark[r * n + c] = q.isDark(r, c) ? 1 : 0;
      state.qr = { n, dark };
      state.qrText = text;
      state.qrError = '';
    } catch (err) {
      state.qrError = '링크가 너무 길어요';
    }
    setMode(state.showQR);
  }

  function isFinder(r, c, n) {
    return (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
  }

  // ---------------------------------------------------------------------------
  // Layout
  // ---------------------------------------------------------------------------
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = window.innerWidth;
    const H = window.innerHeight;
    const mobile = W < 760;
    const panelRect = panelEl.getBoundingClientRect();
    const panelW = mobile ? 0 : W - panelRect.left;
    const top = mobile ? 44 : 50;
    const bottom = mobile ? H - panelRect.height - 24 : H - 20;
    const sceneW = W - panelW;
    const sceneH = Math.max(160, bottom - top);
    document.documentElement.style.setProperty('--panel-w', `${panelW}px`);

    for (const c of [canvas, layer]) {
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
    }
    glow.width = Math.max(1, Math.round((W * dpr) / 3));
    glow.height = Math.max(1, Math.round((H * dpr) / 3));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    lctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Tree + its reflection take ~1.35 world units of height.
    const S = Math.min((sceneH * 0.9) / 1.4, (sceneW * 0.92) / (HALF_W * 2 + 0.1));
    const fs = clamp(Math.round(S / 58), 6, 15);
    lctx.font = `700 ${fs}px ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace`;
    const cw = lctx.measureText('M').width || fs * 0.6;
    const ch = fs * 1.02;

    Object.assign(L, {
      W, H, dpr, mobile, S, fs, cw, ch,
      cx: sceneW / 2,
      baseY: top + sceneH * 0.5 + S * 0.5,
      midY: top + sceneH / 2,
      sceneW, sceneH,
      font: lctx.font,
      C: Math.ceil((HALF_W * S) / cw) + 1,
      rMin: Math.floor((WORLD_BOTTOM * S) / ch),
      rMax: Math.ceil((WORLD_TOP * S) / ch),
    });
    L.cols = L.C * 2;
    L.rows = L.rMax - L.rMin;
    L.gridColor = new Int16Array(L.cols * L.rows);
    L.gridChar = new Uint8Array(L.cols * L.rows);
    initSnow();
  }

  // ---------------------------------------------------------------------------
  // Snow
  // ---------------------------------------------------------------------------
  let flakes = [];
  function initSnow() {
    const count = Math.round(clamp((L.W * L.H) / 9000, 60, 220));
    flakes = Array.from({ length: count }, () => newFlake(true));
  }
  function newFlake(anywhere) {
    const z = Math.random();
    return {
      x: Math.random() * L.W,
      y: anywhere ? Math.random() * L.H : -4,
      r: 0.5 + z * 1.4,
      v: 12 + z * 34,
      a: 0.25 + z * 0.65,
      ph: Math.random() * TAU,
    };
  }
  function drawSnow(dt, t) {
    ctx.fillStyle = '#ffffff';
    for (const f of flakes) {
      f.y += f.v * dt;
      f.x += Math.sin(t * 0.6 + f.ph) * 8 * dt;
      if (f.y > L.H + 4) Object.assign(f, newFlake(false));
      ctx.globalAlpha = f.a;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // ---------------------------------------------------------------------------
  // Color index (so we can batch fillText calls by color)
  // ---------------------------------------------------------------------------
  const colorList = [];
  const colorIdx = new Map();
  const buckets = [];
  function cid(color) {
    let i = colorIdx.get(color);
    if (i === undefined) {
      i = colorList.length;
      colorList.push(color);
      colorIdx.set(color, i);
      buckets.push([]);
    }
    return i;
  }
  const CHAR_CACHE = Array.from({ length: 128 }, (_, i) => String.fromCharCode(i));

  function waveProgress(now) {
    return clamp((now - state.waveStart) / WAVE_TIME, 0, 1);
  }

  // ---------------------------------------------------------------------------
  // Tree rendering
  // ---------------------------------------------------------------------------
  function renderTree(now, alpha) {
    const { S, cw, ch, cx, C, rMin, rMax, cols, gridColor, gridChar } = L;
    const wp = waveProgress(now);
    const waveActive = wp > 0 && wp < 1;
    const waveY = WORLD_BOTTOM - 0.05 + easeInOut(wp) * (WORLD_TOP - WORLD_BOTTOM + 0.1);
    const from = THEMES[state.themeFrom];
    const to = THEMES[state.themeTo];
    const rot = state.rot;
    const sparkle = cid('#ffffff');
    const starScale = Math.max(0.22, Math.abs(Math.cos(rot)));
    const hop = state.jump > 0 ? Math.sin((1 - state.jump) * Math.PI) * 0.035 : 0;
    const baseY = L.baseY - hop * S;

    for (const b of buckets) b.length = 0;
    gridColor.fill(-1);

    for (let r = rMin; r < rMax; r++) {
      const y = ((r + 0.5) * ch) / S;
      const py = baseY - (r + 0.5) * ch;
      const gr = r - rMin;
      const th_ = y < waveY ? to : from;
      const onWave = waveActive && Math.abs(y - waveY) < 0.016;

      for (let c = -C; c < C; c++) {
        const x = ((c + 0.5) * cw) / S;
        const px = cx + (c + 0.5) * cw;
        let color = -1;
        let chCode = 0;

        // Star (spins with the tree by squashing horizontally)
        if (y > STAR.y - STAR.ro) {
          const dx = x / starScale;
          const dy = y - STAR.y;
          const rho = Math.hypot(dx, dy);
          if (rho < STAR.ro) {
            const seg = TAU / 5;
            const phi = Math.atan2(dx, dy) + seg / 2;
            const a = (((phi % seg) + seg) % seg) - seg / 2;
            const edge = STAR.ri + (STAR.ro - STAR.ri) * Math.pow(1 - Math.abs(a) / (seg / 2), 2.2);
            if (rho < edge) {
              const k = rho / edge;
              color = onWave ? sparkle : cid(k < 0.45 ? th_.starHi : th_.star);
              chCode = STAR_CHARS.charCodeAt(Math.floor(hash2(c, r + Math.floor(now * 1.5)) * STAR_CHARS.length));
            }
          }
        }

        if (color < 0) {
          // Find the outermost tier at this (x, y)
          let rr = -1;
          let ti = -1;
          const ax = Math.abs(x);
          for (let k = 0; k < TIERS.length; k++) {
            const T = TIERS[k];
            if (y > T.y1 || ax >= T.r0) continue;
            let rad;
            if (y < T.y0) {
              const hem = T.y0 - TILT * Math.sqrt(T.r0 * T.r0 - x * x);
              if (y < hem) continue;
              rad = T.r0;
            } else {
              rad = T.r0 + ((T.r1 - T.r0) * (y - T.y0)) / (T.y1 - T.y0);
            }
            if (ax < rad && rad > rr) { rr = rad; ti = k; }
          }
          if (ti < 0) continue;

          const T = TIERS[ti];
          const z = Math.sqrt(rr * rr - x * x);
          const th = Math.atan2(x, z) + rot;
          const nx = x / rr;
          const nz = z / rr;
          const tf = clamp((y - T.y0) / (T.y1 - T.y0), 0, 1);

          if (onWave) {
            color = sparkle;
            chCode = 42; // '*'
          } else {
            // Ornaments
            for (let i = 0; i < ORNAMENTS.length; i++) {
              const o = ORNAMENTS[i];
              if (o.t !== ti) continue;
              const dy = y - o.y;
              if (dy > o.s || dy < -o.s) continue;
              const da = angDiff(th, o.th) * rr;
              const d2 = da * da + dy * dy;
              if (d2 < o.s * o.s) {
                const d = Math.sqrt(d2) / o.s;
                const oc = o.c % th_.ornaments.length;
                const hi = dy > 0 && da < 0 && d < 0.75;
                color = cid(hi ? th_.ornamentsHi[oc] : th_.ornaments[oc]);
                chCode = d < 0.45 ? 64 : d < 0.8 ? 48 : 111; // @ 0 o
                break;
              }
            }
          }

          if (color < 0) {
            const ui = Math.floor(th / 0.075);
            const h = hash2(ui, r);
            // Twinkling fairy lights
            if (h < 0.03) {
              const tw = Math.sin(now * 3.4 + h * 900);
              if (tw > -0.1) {
                color = cid(th_.light);
                chCode = tw > 0.6 ? 42 : 43; // * +
              }
            }
            if (color < 0) {
              let lam = 0.3 + 0.55 * nz - 0.22 * nx + (0.22 - 0.3 * tf);
              lam += (h - 0.5) * 0.35;
              lam = clamp(lam, 0, 0.999);
              color = cid(th_.shades[Math.min(SHADES - 1, Math.floor(lam * SHADES))]);
              chCode = RAMP.charCodeAt(Math.floor(lam * RAMP.length));
            }
          }
        }

        buckets[color].push(chCode, px, py);
        const gi = gr * cols + (c + C);
        gridColor[gi] = color;
        gridChar[gi] = chCode;
      }
    }

    lctx.globalAlpha = alpha;
    lctx.textAlign = 'center';
    lctx.textBaseline = 'middle';
    lctx.font = L.font;

    // Ground: a dotted ellipse under the tree
    const groundRows = Math.round((0.2 * S) / ch);
    const floorY = baseY - (rMin + 0.5) * ch;
    lctx.fillStyle = to.shades[1];
    for (let k = 0; k < groundRows; k++) {
      const v = (k + 0.5) / groundRows;
      const half = 0.62 * Math.sqrt(1 - v * v);
      lctx.globalAlpha = alpha * 0.45 * (1 - v);
      for (let c = -C - 6; c < C + 6; c++) {
        const x = ((c + 0.5) * cw) / S;
        if (Math.abs(x) > half || hash2(c, k + 991) > 0.5) continue;
        lctx.fillText('.', cx + (c + 0.5) * cw, floorY + (k + 0.6) * ch);
      }
    }

    // Reflection: mirrored rows from the bottom of the tree, squashed 2:1
    for (let k = 1; k < groundRows; k++) {
      const src = k * 2 - 1;
      if (src >= L.rows) break;
      lctx.globalAlpha = alpha * 0.22 * (1 - k / groundRows);
      const py = floorY + k * ch;
      let last = -1;
      for (let c = 0; c < cols; c++) {
        const col = gridColor[src * cols + c];
        if (col < 0) continue;
        if (col !== last) { lctx.fillStyle = colorList[col]; last = col; }
        lctx.fillText(CHAR_CACHE[gridChar[src * cols + c]], cx + (c - C + 0.5) * cw, py);
      }
    }

    // The tree itself
    lctx.globalAlpha = alpha;
    for (let i = 0; i < buckets.length; i++) {
      const b = buckets[i];
      if (!b.length) continue;
      lctx.fillStyle = colorList[i];
      for (let j = 0; j < b.length; j += 3) lctx.fillText(CHAR_CACHE[b[j]], b[j + 1], b[j + 2]);
    }
    lctx.globalAlpha = 1;
  }

  // ---------------------------------------------------------------------------
  // QR rendering
  // ---------------------------------------------------------------------------
  function renderQR(now, t) {
    if (state.qrError) {
      lctx.globalAlpha = t;
      lctx.fillStyle = '#ff7a7a';
      lctx.font = `600 15px ui-sans-serif, system-ui, sans-serif`;
      lctx.textAlign = 'center';
      lctx.fillText(state.qrError, L.cx, L.midY);
      lctx.globalAlpha = 1;
      return;
    }
    if (!state.qr) return;
    const { n, dark } = state.qr;
    const size = Math.min(L.sceneW * (L.mobile ? 0.84 : 0.66), L.sceneH * 0.72, 560);
    const m = size / n;
    const x0 = L.cx - size / 2;
    const y0 = L.midY - size / 2 - (L.mobile ? 0 : 10);
    const wp = waveProgress(now);
    const waveRow = n - easeInOut(wp) * (n + 4); // sweeps bottom -> top
    const from = THEMES[state.themeFrom];
    const to = THEMES[state.themeTo];

    // Dark quiet zone so snow and glow never bleed into the gaps (keeps it scannable)
    const pad = m * 2;
    lctx.globalAlpha = smooth(clamp(t * 2, 0, 1));
    lctx.fillStyle = '#04050a';
    roundRect(lctx, x0 - pad, y0 - pad, size + pad * 2, size + pad * 2, m * 1.5);
    lctx.globalAlpha = 1;

    for (let r = 0; r < n; r++) {
      const th_ = r > waveRow ? to : from;
      const onWave = wp > 0 && wp < 1 && Math.abs(r - waveRow) < 0.8;
      for (let c = 0; c < n; c++) {
        if (!dark[r * n + c]) continue;
        const h = hash2(r * 31 + 7, c * 17 + 3);
        const dist = Math.hypot(r - n / 2, c - n / 2) / (n * 0.71);
        const local = clamp((t - (h * 0.35 + dist * 0.3)) / 0.35, 0, 1);
        if (local <= 0) continue;
        const sc = easeOutBack(local);
        let color;
        if (onWave) color = '#ffffff';
        else if (isFinder(r, c, n)) color = th_.finder;
        else if (h < 0.075) color = th_.ornaments[Math.floor(hash2(c, r) * th_.ornaments.length)];
        else if (h > 0.985) color = th_.light;
        else color = th_.module;
        const s = (m + 0.6) * sc;
        lctx.fillStyle = color;
        lctx.fillRect(x0 + c * m + (m - s) / 2, y0 + r * m + (m - s) / 2, s, s);
      }
    }

    lctx.globalAlpha = clamp((t - 0.6) / 0.4, 0, 1) * 0.7;
    lctx.fillStyle = '#c9ccd8';
    lctx.font = `500 12px ui-sans-serif, system-ui, sans-serif`;
    lctx.textAlign = 'center';
    lctx.textBaseline = 'top';
    lctx.fillText(truncate(state.qrText, 48), L.cx, y0 + size + 18);
    lctx.globalAlpha = 1;
  }

  // ---------------------------------------------------------------------------
  // Frame loop
  // ---------------------------------------------------------------------------
  let last = performance.now() / 1000;
  function frame(ms) {
    const now = ms / 1000;
    const dt = Math.min(0.05, now - last);
    last = now;

    state.spin *= Math.exp(-dt * 1.5);
    state.rot += (BASE_SPIN + state.spin) * dt;
    state.jump = Math.max(0, state.jump - dt * 1.8);
    const target = state.showQR ? 1 : 0;
    const speed = 1 / 0.9;
    state.modeT += clamp(target - state.modeT, -speed * dt, speed * dt);

    lctx.clearRect(0, 0, L.W, L.H);
    const treeAlpha = 1 - smooth(clamp(state.modeT * 1.8, 0, 1));
    if (treeAlpha > 0.001) renderTree(now, treeAlpha);
    if (state.modeT > 0.001) renderQR(now, state.modeT);

    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#04050a';
    ctx.fillRect(0, 0, L.W, L.H);
    if (state.snow) drawSnow(dt, now);

    // Soft glow: blurred, downscaled copy of the layer added on top
    if (supportsFilter) {
      gctx.setTransform(1, 0, 0, 1, 0, 0);
      gctx.clearRect(0, 0, glow.width, glow.height);
      gctx.filter = `blur(${Math.max(2, L.fs / 4)}px)`;
      gctx.drawImage(layer, 0, 0, glow.width, glow.height);
      gctx.filter = 'none';
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.55;
      ctx.drawImage(glow, 0, 0, L.W, L.H);
      ctx.globalAlpha = 1;
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(layer, 0, 0, L.W, L.H);
    ctx.globalCompositeOperation = 'source-over';

    requestAnimationFrame(frame);
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function easeOutBack(t) { const k = 1.7; return 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2); }
  function angDiff(a, b) { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU; return d; }
  function hash2(a, b) {
    let h = Math.imul(a | 0, 374761393) ^ Math.imul((b | 0) + 0x9e37, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function mulberry32(seed) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function mix(a, b, k) {
    const pa = parseInt(a.slice(1), 16);
    const pb = parseInt(b.slice(1), 16);
    const ch = (s) => Math.round(((pa >> s) & 255) * (1 - k) + ((pb >> s) & 255) * k);
    return `rgb(${ch(16)}, ${ch(8)}, ${ch(0)})`;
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
  function truncate(s, n) { return s.length > n ? `${s.slice(0, n - 1)}…` : s; }

  // ---------------------------------------------------------------------------
  // Boot
  // ---------------------------------------------------------------------------
  window.addEventListener('resize', resize);
  resize();
  syncSwatches();
  buildQR();
  // Intro: a little spin + color sweep on load
  state.themeFrom = state.themeTo;
  state.spin = SELECT_SPIN * 0.5;
  requestAnimationFrame(frame);
})();
