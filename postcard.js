// "Make your Korea ASCII postcard": name -> Hangul (romanize.js), drawn as ASCII letters over a
// rotating heritage model (heritage3d.js), exported as a 1080x1920 / 1080x1080 PNG with a
// watermark + QR back to this page.
(() => {
  'use strict';

  const ITEMS = window.HERITAGE || [];
  const REGIONS = window.REGIONS || [];
  const byKey = Object.fromEntries(ITEMS.map((it) => [it.key, it]));
  const regionOf = Object.fromEntries(REGIONS.map((r) => [r.key, r]));
  const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace';
  const KO = '"Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", "Noto Sans CJK KR", "WenQuanYi Zen Hei", sans-serif';
  const CELL_ASPECT = 0.59;
  const SIZES = { story: [1080, 1920], square: [1080, 1080] };
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // watermark + QR point at the public domain (site-config.js); without it, at wherever this page runs
  const PAGE_URL = (window.SITE_URL || location.origin + location.pathname.replace(/[^/]*$/, '').replace(/\/$/, '')) + '/postcard.html';
  const PAGE_LABEL = PAGE_URL.replace(/^https?:\/\//, '').replace(/\.html$/, '');
  const $ = (id) => document.getElementById(id);
  // placeholder: analytics not connected; events queue here for whatever tag manager is added later
  const track = (event, props) => (window.dataLayer = window.dataLayer || []).push({ event, ...props });

  const THEMES = {
    // first = default: the most legible style
    hanji: { label: 'Ink & Hanji', ko: '먹·한지', bg: '#f1ead8', ink: '#1b1a17', muted: '#6d665a', accent: '#c23a2b', shadow: '#d8cdb2',
      name: ['#c23a2b', '#c23a2b', '#a82f22'], tint: { mode: 'solid', c: '#26241f' } },
    dancheong: { label: 'Dancheong', ko: '단청', dark: true, bg: '#05060a', ink: '#f2efe6', muted: '#8d8a7e', accent: '#e8b23a', shadow: '#000000',
      name: ['#d9473a', '#3fa36a', '#3b7cc4', '#e8b23a', '#f2efe6'], tint: null },
    celadon: { label: 'Celadon', ko: '청자', dark: true, bg: '#06120e', ink: '#e4f3ea', muted: '#7fa596', accent: '#8fd3b6', shadow: '#010605',
      name: ['#8fd3b6', '#c9eedc', '#5fb08f', '#e4f3ea'], tint: { mode: 'color', c: '#79c9a6' } },
    neon: { label: 'Neon Seoul', ko: '네온', dark: true, bg: '#0b0716', ink: '#f7f0ff', muted: '#9b8fb8', accent: '#ff4fa3', shadow: '#000000',
      name: ['#ff4fa3', '#38e1ff', '#fff27a', '#b26bff'], tint: { mode: 'color', c: '#38e1ff' } },
  };

  qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];

  // ---------------------------------------------------------------------------
  // Postcard drawing. Everything is in output pixels, scaled from a 1080-wide design.
  // ---------------------------------------------------------------------------
  function layout(fmt, W, H) {
    if (fmt === 'square') {
      const m = W * 0.05;
      return { m, stamp: { x: W - m - W * 0.14, y: m, w: W * 0.14, h: W * 0.17 }, model: { x: W * 0.2, y: H * 0.09, w: W * 0.6, h: H * 0.44 },
        name: { x: W * 0.05, y: H * 0.47, w: W * 0.9, h: H * 0.26 }, pair: H * 0.755, item: null, qr: W * 0.085, cell: W * 0.0068, ncell: W * 0.0092, head: W * 0.026 };
    }
    const m = W * 0.06;
    return { m, stamp: { x: W - m - W * 0.19, y: m, w: W * 0.19, h: W * 0.23 }, model: { x: 0, y: H * 0.15, w: W, h: H * 0.46 },
      name: { x: W * 0.04, y: H * 0.565, w: W * 0.92, h: H * 0.18 }, pair: H * 0.77, item: H * 0.83, qr: W * 0.12, cell: W * 0.0072, ncell: W * 0.0098, head: W * 0.032 };
  }

  const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const font = (w, px, fam = MONO) => `${w} ${px}px ${fam}, ${KO}`;

  // text centred at (cx, y), shrunk to fit maxW
  function fitText(g, text, cx, y, px, maxW, weight = 700) {
    g.font = font(weight, px);
    const w = g.measureText(text).width;
    if (w > maxW) g.font = font(weight, (px * maxW) / w);
    g.fillText(text, cx, y);
  }

  // Hangul name -> coverage per ASCII cell (supersampled), 1 or 2 lines
  function nameCoverage(text, cols, rows) {
    const SS = 4, off = document.createElement('canvas');
    off.width = cols * SS; off.height = rows * SS;
    const g = off.getContext('2d', { willReadFrequently: true });
    const words = text.split(' ');
    g.scale(SS, SS);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `900 100px ${KO}`;
    // one line, or first name / rest on two lines: whichever gives bigger letters
    const fit = (ls) => {
      const w100 = Math.max(...ls.map((l) => g.measureText(l).width)) || 1;
      return Math.min((cols * 0.9 * 100) / w100, (rows / ls.length * 0.86) / CELL_ASPECT);
    };
    let lines = [text];
    if (words.length > 1 && fit([words[0], words.slice(1).join(' ')]) > fit(lines)) lines = [words[0], words.slice(1).join(' ')];
    const lineH = rows / lines.length, size = fit(lines);
    g.font = `900 ${size}px ${KO}`;
    g.scale(1, CELL_ASPECT);
    g.strokeStyle = '#fff'; g.lineWidth = size * 0.07; g.lineJoin = 'round'; // faux bold: system Korean fonts vary in weight
    lines.forEach((l, k) => {
      const y = (lineH * (k + 0.5) + size * CELL_ASPECT * 0.04) / CELL_ASPECT;
      g.fillText(l, cols / 2, y); g.strokeText(l, cols / 2, y);
    });
    const raw = g.getImageData(0, 0, off.width, off.height).data, a = new Float32Array(cols * rows);
    for (let y = 0; y < off.height; y++) for (let x = 0; x < off.width; x++) {
      a[Math.floor(y / SS) * cols + Math.floor(x / SS)] += raw[(y * off.width + x) * 4 + 3] / (255 * SS * SS);
    }
    return a;
  }

  // Name built from the letters of the Latin name, with a cut-out halo and a drop shadow
  function drawName(g, st, T, box, cw0) {
    const n = (st.hangul || '코리아').replace(/ /g, '').length;
    // long names: finer cells keep the letters readable; dark styles use bigger cells (thin glyphs on black blur together)
    const cw = cw0 * (T.dark ? 1.15 : 1) * Math.max(0.72, Math.min(1, Math.sqrt(4 / Math.max(1, n))));
    const ch = cw / CELL_ASPECT, cols = Math.floor(box.w / cw), rows = Math.floor(box.h / ch);
    const a = nameCoverage(st.hangul || '코리아', cols, rows);
    const x0 = box.x + (box.w - cols * cw) / 2, y0 = box.y + (box.h - rows * ch) / 2;
    const letters = (st.latin || 'KOREA').toUpperCase().replace(/[^A-Z]/g, '') || 'KOREA';
    const on = (c, r) => c >= 0 && r >= 0 && c < cols && r < rows && a[r * cols + c] > 0.22;
    // halo: a blocky cut-out so the name reads over the model
    g.fillStyle = T.bg; g.globalAlpha = T.dark ? 1 : 0.84;
    for (let r = -1; r <= rows; r++) for (let c = -1; c <= cols; c++) {
      let near = false;
      for (let dr = -1; dr <= 1 && !near; dr++) for (let dc = -1; dc <= 1 && !near; dc++) near = on(c + dc, r + dr);
      if (near) g.fillRect(x0 + c * cw - 0.5, y0 + r * ch - 0.5, cw + 1, ch + 1);
    }
    g.globalAlpha = 1;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = font(800, ch * 0.9);
    const cells = [];
    let k = 0;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const v = a[r * cols + c];
      if (v <= 0.22) continue;
      const band = Math.floor((c + r * 0.7) / (cols / 13)) % T.name.length;
      cells.push([c, r, v > 0.5 ? letters[k++ % letters.length] : ':', T.name[band], v > 0.5 ? 1 : 0.55]);
    }
    // tinted block under each glyph: the Hangul reads as a solid shape from afar, ASCII up close
    for (const [c, r, , col, al] of cells) {
      g.globalAlpha = (al === 1 ? 0.34 : 0.14) * (T.dark ? 1 : 0.5); g.fillStyle = col;
      g.fillRect(x0 + c * cw, y0 + r * ch, cw + 0.5, ch + 0.5);
    }
    const sx = cw * 0.22, sy = ch * 0.16; // drop shadow: a second, darker copy down-right
    g.fillStyle = T.shadow; g.globalAlpha = T === THEMES.hanji ? 0.9 : 0.75;
    for (const [c, r, s] of cells) g.fillText(s, x0 + (c + 0.5) * cw + sx, y0 + (r + 0.5) * ch + sy);
    for (const [c, r, s, col, al] of cells) {
      g.globalAlpha = al; g.fillStyle = col;
      g.fillText(s, x0 + (c + 0.5) * cw, y0 + (r + 0.5) * ch);
    }
    g.globalAlpha = 1;
  }

  function drawStamp(g, T, box, item) {
    const { x, y, w, h } = box, rg = regionOf[item.region] || { nameEn: 'Korea', nameKo: '한국' }, p = w * 0.045;
    g.fillStyle = T.accent;
    g.fillRect(x, y, w, h);
    g.fillStyle = T.bg; // perforated edge
    const n = 9, nh = Math.round((n * h) / w);
    for (let k = 0; k <= n; k++) for (const yy of [y, y + h]) { g.beginPath(); g.arc(x + (w * k) / n, yy, p, 0, Math.PI * 2); g.fill(); }
    for (let k = 0; k <= nh; k++) for (const xx of [x, x + w]) { g.beginPath(); g.arc(xx, y + (h * k) / nh, p, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = T.bg; g.lineWidth = w * 0.012;
    g.strokeRect(x + w * 0.1, y + w * 0.1, w * 0.8, h - w * 0.2);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = font(700, w * 0.085); g.fillText('KOREA · 대한민국', x + w / 2, y + h * 0.2);
    fitText(g, rg.nameKo, x + w / 2, y + h * 0.5, w * 0.3, w * 0.7, 900);
    g.font = font(700, w * 0.1); g.fillText(rg.nameEn.toUpperCase(), x + w / 2, y + h * 0.77);
  }

  function qrModules(text) {
    const q = qrcode(0, 'L');
    q.addData(text, 'Byte'); q.make();
    return q;
  }

  // static parts: background (under the model) and everything on top of it
  function drawUnder(g, st, W, H) {
    const T = THEMES[st.theme];
    g.fillStyle = T.bg; g.fillRect(0, 0, W, H);
    const step = W / 54;
    g.fillStyle = T.muted; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = font(400, step * 0.8);
    for (let y = step / 2; y < H; y += step / CELL_ASPECT * 0.6) for (let x = step / 2; x < W; x += step) {
      const h = hash(Math.round(x / step), Math.round(y / step));
      if (h > 0.09) continue;
      g.globalAlpha = 0.12 + h * 2;
      g.fillText(h < 0.03 ? '+' : '·', x, y);
    }
    g.globalAlpha = 1;
  }

  function drawOver(g, st, W, H, fmt) {
    const T = THEMES[st.theme], Ly = layout(fmt, W, H), item = byKey[st.key], rg = regionOf[item.region];
    const m = Ly.m;
    drawName(g, st, T, Ly.name, Ly.ncell);
    // header
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillStyle = T.muted; g.font = font(700, Ly.head * 0.62);
    g.fillText('GREETINGS FROM', m, m + Ly.head * 0.6);
    g.fillStyle = T.ink; g.font = font(800, Ly.head * 1.35);
    g.fillText(`${rg.nameEn.toUpperCase()}, KOREA`, m, m + Ly.head * 2.1);
    g.fillStyle = T.accent; g.font = font(700, Ly.head * 0.62);
    g.fillText(`${rg.nameKo} · 한국에서 보내는 엽서`, m, m + Ly.head * 3.05);
    drawStamp(g, T, Ly.stamp, item);
    // name pair
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const latin = (st.latin || '').trim().toUpperCase() || 'YOU';
    g.fillStyle = T.ink;
    fitText(g, `${latin}  →  ${st.hangul}`, W / 2, Ly.pair, W * 0.042, W - 2 * m, 800);
    g.fillStyle = T.muted; g.font = font(600, W * 0.021);
    g.fillText('my name in Korean · 한글 이름', W / 2, Ly.pair + W * 0.045);
    // landmark
    if (Ly.item) {
      g.fillStyle = T.ink;
      fitText(g, item.nameEn.toUpperCase(), W / 2, Ly.item, W * 0.03, W - 2 * m, 800);
      g.fillStyle = T.muted;
      fitText(g, `${item.nameKo} · ${item.era}`, W / 2, Ly.item + W * 0.045, W * 0.023, W - 2 * m, 600);
    }
    // footer: dashed rule, QR back to the maker, watermark
    const fy = H - m - Ly.qr;
    g.fillStyle = T.muted; g.font = font(400, W * 0.02); g.globalAlpha = 0.6;
    g.fillText('- '.repeat(60), W / 2, fy - W * 0.035);
    g.globalAlpha = 1;
    const q = qrModules(`${PAGE_URL}?m=${st.key}&s=${st.theme}`), n = q.getModuleCount(), u = Ly.qr / n;
    g.fillStyle = T.ink;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect(m + c * u, fy + r * u, u + 0.4, u + 0.4);
    const tx = m + Ly.qr + W * 0.03;
    g.textAlign = 'left';
    g.fillStyle = T.ink; g.font = font(800, W * 0.027);
    g.fillText(fmt === 'square' ? `${item.nameEn}` : 'Make your own postcard →', tx, fy + Ly.qr * 0.25, W - tx - m);
    g.fillStyle = T.accent; g.font = font(700, W * 0.023);
    g.fillText(PAGE_LABEL, tx, fy + Ly.qr * 0.55, W - tx - m);
    g.fillStyle = T.muted; g.font = font(600, W * 0.02);
    g.fillText('#KoreaInASCII', tx, fy + Ly.qr * 0.85);
  }

  const renderers = new Map();
  function modelFrame(key, bw, bh, cell, yaw) {
    const id = `${key}|${bw}x${bh}`;
    if (!renderers.has(id)) renderers.set(id, Heritage3D.create(key));
    return renderers.get(id).frame(bw, bh, cell, yaw).canvas;
  }

  // model glyphs recoloured for themes that need it (keeps glyph shapes and alpha)
  function tinted(src, tint) {
    if (!tint) return src;
    const c = tinted.c || (tinted.c = document.createElement('canvas')), g = c.getContext('2d');
    if (c.width !== src.width || c.height !== src.height) { c.width = src.width; c.height = src.height; }
    g.globalCompositeOperation = 'copy'; g.drawImage(src, 0, 0);
    g.globalCompositeOperation = tint.mode === 'solid' ? 'source-in' : 'color';
    g.fillStyle = tint.c; g.fillRect(0, 0, c.width, c.height);
    if (tint.mode !== 'solid') { g.globalCompositeOperation = 'destination-in'; g.drawImage(src, 0, 0); }
    g.globalCompositeOperation = 'source-over';
    return c;
  }

  // Full postcard into a canvas of W x H; layers cached on the canvas between frames
  function render(canvas, st, fmt, yaw) {
    const [W, H] = [canvas.width, canvas.height], g = canvas.getContext('2d');
    const sig = JSON.stringify([st.latin, st.hangul, st.key, st.theme, fmt, W, H]);
    if (canvas._sig !== sig) {
      const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
      canvas._under = canvas._under || mk(); canvas._over = canvas._over || mk();
      for (const c of [canvas._under, canvas._over]) { c.width = W; c.height = H; }
      drawUnder(canvas._under.getContext('2d'), st, W, H);
      drawOver(canvas._over.getContext('2d'), st, W, H, fmt);
      canvas._sig = sig;
    }
    const Ly = layout(fmt, W, H), b = Ly.model;
    g.drawImage(canvas._under, 0, 0);
    const art = modelFrame(st.key, Math.round(b.w), Math.round(b.h), Ly.cell, yaw);
    g.drawImage(tinted(art, THEMES[st.theme].tint), b.x, b.y);
    g.drawImage(canvas._over, 0, 0);
  }

  // ---------------------------------------------------------------------------
  // State + controls
  // ---------------------------------------------------------------------------
  const st = { latin: '', hangul: '', source: 'none', override: false, key: 'gyeongbokgung', theme: 'hanji', fmt: 'story' };
  const DEMO = 'Emma';

  const nameEl = $('name'), hangulEl = $('hangul'), placeEl = $('place'), noteEl = $('hangul-note');
  const NOTES = {
    list: 'Common spelling of this name in Korean. Edit it if yours differs.',
    rules: 'Spelled by sound rules, so it may be off. A Korean friend would know: edit it here.',
    hangul: 'Using your Hangul as typed.',
    none: 'Latin letters only. Or type your name in Hangul here.',
  };

  function setName(v, fromUrlHangul) {
    st.latin = v.trim().slice(0, 24);
    const r = Romanize.toHangul(st.latin || DEMO);
    st.source = st.latin ? r.source : 'list';
    if (fromUrlHangul) { st.hangul = fromUrlHangul; st.override = fromUrlHangul !== r.hangul; }
    else if (!st.override) st.hangul = r.hangul;
    if (!st.latin && !st.override) st.hangul = r.hangul;
    hangulEl.value = st.hangul;
    hangulEl.placeholder = r.hangul || '이름';
    $('hangul-reset').hidden = !st.override;
    noteEl.textContent = st.override ? 'Your own spelling.' : (st.latin && !r.hangul ? NOTES.none : NOTES[st.source]);
    noteEl.dataset.source = st.override ? 'edit' : st.source;
    changed();
  }

  nameEl.addEventListener('input', () => setName(nameEl.value));
  hangulEl.addEventListener('input', () => {
    st.hangul = hangulEl.value.replace(/[^가-힣ㄱ-ㅣ ]/g, '').slice(0, 12);
    st.override = true;
    $('hangul-reset').hidden = false;
    noteEl.textContent = 'Your own spelling.';
    changed();
  });
  $('hangul-reset').addEventListener('click', () => { st.override = false; setName(nameEl.value); hangulEl.focus(); });

  // landmarks grouped by region; phones get the English name only so the whole name fits the closed select
  const shortLabels = matchMedia('(max-width: 600px)').matches;
  for (const r of REGIONS) {
    const og = document.createElement('optgroup');
    og.label = `${r.nameEn} · ${r.nameKo}`;
    for (const it of ITEMS.filter((i) => i.region === r.key)) og.appendChild(new Option(shortLabels ? it.nameEn : `${it.nameEn} · ${it.nameKo}`, it.key));
    placeEl.appendChild(og);
  }
  placeEl.addEventListener('change', () => { st.key = placeEl.value; changed(); });
  $('shuffle').addEventListener('click', () => {
    let k; do k = ITEMS[Math.floor(Math.random() * ITEMS.length)].key; while (k === st.key);
    st.key = placeEl.value = k; changed();
  });

  const themesEl = $('themes');
  for (const [key, T] of Object.entries(THEMES)) {
    const l = document.createElement('label');
    l.className = 'swatch';
    l.innerHTML = '<input type="radio" name="theme"><i aria-hidden="true"></i><span></span>';
    l.firstChild.value = key;
    l.firstChild.checked = key === st.theme;
    l.children[1].style.background = `linear-gradient(135deg, ${T.name.slice(0, 4).join(', ')})`;
    l.children[1].style.boxShadow = `inset 0 0 0 3px ${T.bg}`;
    l.lastChild.textContent = T.label;
    l.lastChild.title = T.ko;
    themesEl.appendChild(l);
  }
  themesEl.addEventListener('change', (e) => { st.theme = e.target.value; changed(); });
  $('formats').addEventListener('change', (e) => { st.fmt = e.target.value; frameEl.className = `preview-frame ${st.fmt}`; sizePreview(); changed(); });

  // ---------------------------------------------------------------------------
  // Preview
  // ---------------------------------------------------------------------------
  const preview = $('preview'), frameEl = $('preview-frame');
  let spinning = !reduced, yaw = 0.7, lastT = 0, lastDraw = 0, onScreen = true;
  function sizePreview() {
    const [W, H] = SIZES[st.fmt], cssW = frameEl.clientWidth || 320;
    const pw = Math.min(W, Math.max(720, Math.round(cssW * Math.min(window.devicePixelRatio || 1, 2.5)))); // downscaled glyphs read better than tiny ones
    preview.width = pw; preview.height = Math.round((pw * H) / W);
    preview._sig = null;
  }
  function changed() {
    preview._sig = null; lastDraw = 0;
    preview.setAttribute('aria-label', `Postcard preview: ${st.latin || DEMO} written ${st.hangul} in Hangul over ${byKey[st.key].nameEn}, ${THEMES[st.theme].label} style`);
    fillVisit();
    clearTimeout(changed.t); changed.t = setTimeout(updateMocks, 400);
  }
  function loop(t) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.1, (t - lastT) / 1000); lastT = t;
    if (spinning) yaw += dt * 0.32;
    if (!onScreen || (t - lastDraw < 40 && preview._sig)) return; // ~25 fps
    if (!spinning && preview._sig && lastDraw) return;
    lastDraw = t;
    render(preview, st, st.fmt, yaw);
  }
  new IntersectionObserver((es) => { onScreen = es[0].isIntersecting; }).observe(frameEl);
  const spinBtn = $('spin');
  function setSpin(on) {
    spinning = on;
    spinBtn.setAttribute('aria-pressed', String(on));
    spinBtn.textContent = on ? '❚❚ Pause to pick the angle' : '▶ Spin';
    lastDraw = 0;
  }
  spinBtn.addEventListener('click', () => setSpin(!spinning));
  if (reduced) setSpin(false);

  // ---------------------------------------------------------------------------
  // Export / share
  // ---------------------------------------------------------------------------
  const statusEl = $('status');
  const fileName = () => `korea-postcard-${(st.latin || 'my-name').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${st.key}-${st.fmt}.png`;
  function exportBlob() {
    const [W, H] = SIZES[st.fmt], c = document.createElement('canvas');
    c.width = W; c.height = H;
    render(c, st, st.fmt, yaw);
    return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('PNG export failed'))), 'image/png'));
  }
  function shareUrl() {
    const p = new URLSearchParams({ n: st.latin || DEMO, m: st.key, s: st.theme, f: st.fmt });
    if (st.override) p.set('h', st.hangul);
    return shareLink(`${PAGE_URL}?${p}`, 'copy'); // share.js: + utm_source=share&utm_medium=copy
  }
  $('download').addEventListener('click', async () => {
    statusEl.textContent = 'Rendering 1080 px PNG…';
    try {
      const blob = await exportBlob(), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = fileName();
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      statusEl.textContent = `Saved ${a.download}. Post it and tag #KoreaInASCII.`;
      track('postcard_download', { key: st.key, theme: st.theme, fmt: st.fmt, source: st.source });
    } catch (e) { statusEl.textContent = `Sorry, the download failed (${e.message}).`; }
  });
  const shareBtn = $('share');
  const canShareFiles = !!(navigator.canShare && navigator.canShare({ files: [new File([''], 'x.png', { type: 'image/png' })] }));
  shareBtn.hidden = !canShareFiles;
  shareBtn.addEventListener('click', async () => {
    try {
      const file = new File([await exportBlob()], fileName(), { type: 'image/png' });
      await navigator.share({ files: [file], title: 'My name in Korean', text: `My name in Korean is ${st.hangul}. Make yours: ${shareLink(PAGE_URL, 'native')}` });
      track('postcard_share', { key: st.key, theme: st.theme, fmt: st.fmt });
    } catch (e) { if (e.name !== 'AbortError') statusEl.textContent = 'Sharing is not available here; use Download instead.'; }
  });
  $('copy').addEventListener('click', async () => {
    const url = shareUrl();
    try { await navigator.clipboard.writeText(url); statusEl.textContent = 'Link copied. Anyone who opens it sees your postcard.'; }
    catch { statusEl.textContent = url; }
    track('postcard_link_copy', { key: st.key });
  });

  // print upsell + affiliate placeholders
  const dlg = $('checkout');
  document.querySelectorAll('[data-checkout]').forEach((b) => b.addEventListener('click', () => {
    track('print_click', { product: b.dataset.checkout, key: st.key });
    if (dlg.showModal) dlg.showModal(); else alert('Printing is not connected yet.');
  }));
  document.querySelectorAll('[data-affiliate]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); track('affiliate_click', { partner: a.dataset.affiliate, key: st.key }); }));

  function updateMocks() {
    document.querySelectorAll('[data-mock]').forEach((c) => {
      const fmt = c.dataset.mock, [W, H] = SIZES[fmt];
      c.width = 360; c.height = Math.round((360 * H) / W);
      render(c, st, fmt, yaw);
    });
  }

  function fillVisit() {
    const it = byKey[st.key];
    $('v-name').textContent = it.nameEn;
    $('v-ko').textContent = it.nameKo;
    $('v-desc').textContent = it.en;
    $('v-meta').textContent = `${it.era} · ${it.place}${it.unesco ? ' · UNESCO' : ''}`;
    $('v-link').href = it.url;
  }

  // ---------------------------------------------------------------------------
  // Hero: quick name box + example postcards
  // ---------------------------------------------------------------------------
  const quickName = $('quick-name'), quickOut = $('quick-out');
  quickName.addEventListener('input', () => {
    const r = Romanize.toHangul(quickName.value);
    quickOut.textContent = r.hangul ? `${quickName.value.trim()} → ${r.hangul}` : '';
  });
  $('quick').addEventListener('submit', (e) => {
    e.preventDefault();
    nameEl.value = quickName.value;
    st.override = false;
    setName(nameEl.value);
    $('make').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    nameEl.focus({ preventScroll: true });
    track('postcard_quickstart_submit', {});
  });

  const EXAMPLES = [
    { latin: 'Emma', key: 'gyeongbokgung', theme: 'dancheong', yaw: 0.5 },
    { latin: 'Liam', key: 'gwangan', theme: 'neon', yaw: 0.9 },
    { latin: 'Sofia', key: 'dolhareubang', theme: 'hanji', yaw: 0.35 },
  ];
  function drawExamples() {
    document.querySelectorAll('[data-ex]').forEach((c) => {
      const ex = EXAMPLES[+c.dataset.ex];
      c.width = 540; c.height = 960;
      render(c, { ...ex, hangul: Romanize.toHangul(ex.latin).hangul }, 'story', ex.yaw);
    });
  }

  // ---------------------------------------------------------------------------
  // Boot: shared link (?n=&h=&m=&s=&f=) pre-fills the maker
  // ---------------------------------------------------------------------------
  const q = new URLSearchParams(location.search);
  if (Object.hasOwn(byKey, q.get('m') || '')) st.key = q.get('m');
  if (Object.hasOwn(THEMES, q.get('s') || '')) st.theme = q.get('s');
  if (Object.hasOwn(SIZES, q.get('f') || '')) st.fmt = q.get('f');
  placeEl.value = st.key;
  themesEl.querySelector(`input[value="${st.theme}"]`).checked = true;
  document.querySelector(`input[name="fmt"][value="${st.fmt}"]`).checked = true;
  frameEl.className = `preview-frame ${st.fmt}`;
  const sharedName = (q.get('n') || '').slice(0, 24), sharedH = (q.get('h') || '').replace(/[^가-힣 ]/g, '').slice(0, 12);
  nameEl.value = sharedName;
  setName(sharedName, sharedH || null);
  if (sharedName) { $('shared').hidden = false; track('postcard_shared_open', { key: st.key }); }

  const start = () => { sizePreview(); drawExamples(); updateMocks(); requestAnimationFrame(loop); };
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(start);
  let rt = 0;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(sizePreview, 150); });
})();
