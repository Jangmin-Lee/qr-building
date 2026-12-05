// ASCII photo booth: a photo (upload, camera or a procedural sample scene) becomes coloured
// ASCII art in a heritage frame with a rotating 3D landmark badge, exported as a PNG.
// Everything runs in this tab; the image is never sent anywhere.
(() => {
  'use strict';

  const SITE_URL = 'koreainascii.example'; // DOMAIN_TODO: real domain for the watermark
  const TAG = '#KoreaInASCII';
  const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace';
  const SANS = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  const RAMP = ' .:-=+*o#%@';
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((b) => (b + 0.5) / 16 - 0.5);
  const DAN = ['#d9473a', '#3fa36a', '#3b7cc4', '#e8b23a', '#f2efe6'];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FORMATS = {
    story: { W: 1080, H: 1920, photo: [96, 176, 888, 1236], badge: [96, 1512, 320], text: 460, y: [1590, 1668, 1722, 1842], ko: 84 },
    square: { W: 1080, H: 1080, photo: [96, 150, 888, 600], badge: [96, 864, 190], text: 320, y: [912, 962, 1000, 1046], ko: 60 },
  };
  const HEX = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const DANRGB = DAN.map(HEX);

  // ---------------------------------------------------------------------------
  // Styles: background, glyph colour per cell, frame rings (inside out)
  // ---------------------------------------------------------------------------
  // photo colour: brighten dark cells (glyph density already carries brightness) and push saturation
  const lift = (r, g, b) => {
    const k = Math.max(1, Math.min(3, 170 / Math.max(1, r, g, b))), m = (r + g + b) / 3;
    return [r, g, b].map((v) => Math.min(255, (m + (v - m) * 1.4) * k));
  };
  function hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    if (!d) return [0, 0, l];
    const s = d / (1 - Math.abs(2 * l - 1));
    const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, s, l];
  }
  // nearest dancheong pigment by hue; greys fall to cream (light) or blue (dark)
  function dancheong(r, g, b) {
    const [h, s, l] = hsl(r, g, b);
    if (s < 0.16 || l > 0.86) return DANRGB[l > 0.42 ? 4 : 2];
    const hues = [[8, 0], [345, 0], [45, 3], [70, 3], [140, 1], [175, 1], [215, 2], [265, 2]];
    let best = 0, bd = 999;
    for (const [hh, i] of hues) { const dd = Math.min(Math.abs(h - hh), 360 - Math.abs(h - hh)); if (dd < bd) { bd = dd; best = i; } }
    return DANRGB[best];
  }
  function rgbOf(h, s, l) {
    const f = (n) => { const k = (n + h / 30) % 12; return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))); };
    return [f(0), f(8), f(4)];
  }
  const NEON = [[60, 20, 140], [255, 43, 214], [32, 227, 255], [255, 255, 255]];
  function neon(t) {
    const x = Math.min(0.999, t) * (NEON.length - 1), i = Math.floor(x), f = x - i, a = NEON[i], b = NEON[i + 1];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  }

  const STYLES = {
    photo: {
      name: 'Photo colour', sw: 'linear-gradient(90deg,#e07a5f,#81b29a,#3d5a80)',
      bg: '#05060a', ink: '#ece9e2', muted: '#9a9789', accent: '#e8b23a',
      cell: (r, g, b) => lift(r, g, b),
      rings: 'dancheong',
    },
    dancheong: {
      name: 'Dancheong', sw: `linear-gradient(90deg,${DAN.join(',')})`,
      bg: '#05060a', ink: '#ece9e2', muted: '#9a9789', accent: '#d9473a',
      cell: dancheong,
      rings: 'dancheong',
    },
    hanji: {
      name: 'Hanji ink', sw: 'linear-gradient(90deg,#efe6d3 50%,#1b1814 50%)',
      bg: '#efe6d3', ink: '#1b1814', muted: '#6b6152', accent: '#b8322a', invert: true, gamma: 1.5, // ink only where the photo is dark; light areas stay paper
      cell: (r, g, b, t) => { const [h, s] = hsl(r, g, b); return s > 0.45 && (h < 20 || h > 330) && t > 0.25 ? [184, 50, 42] : [27 + 60 * (1 - t), 24 + 55 * (1 - t), 20 + 50 * (1 - t)]; },
      rings: 'ink',
    },
    neon: {
      name: 'Neon Seoul', sw: 'linear-gradient(90deg,#ff2bd6,#20e3ff)',
      bg: '#07030f', ink: '#f4ecff', muted: '#a99cc8', accent: '#20e3ff', glow: true,
      // saturated cells keep their hue at full neon; greys follow a violet-pink-cyan ramp
      cell: (r, g, b, t) => { const [h, s] = hsl(r, g, b); return s > 0.35 ? rgbOf(h, 1, 0.42 + 0.4 * t) : neon(t); },
      rings: 'neon',
    },
  };
  // frame rings around the photo: [gap from photo, horizontal glyphs, vertical glyphs, colours, cells per colour]
  const RINGS = {
    dancheong: [[14, '-', '|', ['#f2efe6'], 1], [34, '<>', '<>', ['#d9473a', '#e8b23a'], 3], [54, '=', '=', DAN, 1], [74, '#', '#', ['#3b7cc4', '#3fa36a'], 4]],
    ink: [[16, '-', '|', ['#1b1814'], 1], [30, '-', '|', ['#1b1814'], 1], [58, '.', '.', ['#8a7d68'], 1]],
    neon: [[18, '=', '=', ['#20e3ff'], 1], [42, '-', '|', ['#ff2bd6'], 1], [70, '.', '.', ['#6b3cff', '#20e3ff'], 2]],
  };

  // ---------------------------------------------------------------------------
  // Photo -> ASCII
  // ---------------------------------------------------------------------------
  const tmp = document.createElement('canvas');
  const tctx = tmp.getContext('2d', { willReadFrequently: true });
  function monoAdvance(ctx, px) { ctx.font = `700 ${px}px ${MONO}`; return ctx.measureText('M').width / px; }

  function ascii(ctx, src, rect, cols, style, pan) {
    const [x0, y0, w, h] = rect;
    const cw = w / cols, rows = Math.max(1, Math.round(h / (cw / 0.6))), ch = h / rows;
    // cover crop, shifted by pan (-1..1)
    const sw0 = src.width, sh0 = src.height, s = Math.max(w / sw0, h / sh0);
    const cwSrc = w / s, chSrc = h / s;
    const sx = ((sw0 - cwSrc) / 2) * (1 + pan[0]), sy = ((sh0 - chSrc) / 2) * (1 + pan[1]);
    tmp.width = cols; tmp.height = rows;
    tctx.imageSmoothingQuality = 'high';
    tctx.drawImage(src, sx, sy, cwSrc, chSrc, 0, 0, cols, rows);
    const d = tctx.getImageData(0, 0, cols, rows).data, n = cols * rows;
    // luma with a 2%..98% stretch so dull phone photos still use the whole ramp
    const L = new Float32Array(n), hist = new Uint32Array(256);
    for (let i = 0; i < n; i++) { const l = 0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]; L[i] = l; hist[l | 0]++; }
    let lo = 0, hi = 255, acc = 0;
    for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc > n * 0.02) { lo = v; break; } }
    acc = 0;
    for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc > n * 0.02) { hi = v; break; } }
    const span = Math.max(24, hi - lo);

    const layer = style.glow ? document.createElement('canvas') : null;
    const g = layer ? layer.getContext('2d') : ctx;
    if (layer) { layer.width = ctx.canvas.width; layer.height = ctx.canvas.height; }
    const fs = cw / monoAdvance(g, 100);
    g.font = `700 ${fs}px ${MONO}`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c, t = Math.min(1, Math.max(0, (L[i] - lo) / span));
      const v = style.invert ? 1 - t : t;
      // ordered dither so smooth skies mix glyphs instead of printing flat stripes
      const k = v < 0.06 ? 0 : Math.max(0, Math.min(RAMP.length - 1, Math.round(Math.pow(v, style.gamma || 0.85) * (RAMP.length - 1) + BAYER[(r & 3) * 4 + (c & 3)])));
      if (!k) continue;
      const [cr, cg, cb] = style.cell(d[i * 4], d[i * 4 + 1], d[i * 4 + 2], t);
      g.fillStyle = `rgb(${cr | 0},${cg | 0},${cb | 0})`;
      g.fillText(RAMP[k], x0 + (c + 0.5) * cw, y0 + (r + 0.5) * ch);
    }
    if (layer) {
      ctx.save();
      ctx.filter = 'blur(7px)'; ctx.globalAlpha = 0.85; ctx.drawImage(layer, 0, 0);
      ctx.filter = 'none'; ctx.globalAlpha = 1; ctx.drawImage(layer, 0, 0);
      ctx.restore();
    }
    return { cols, rows };
  }

  // ---------------------------------------------------------------------------
  // Frame, text, badge
  // ---------------------------------------------------------------------------
  function rings(ctx, rect, kind, glow) {
    const [x, y, w, h] = rect, cell = 16;
    ctx.save();
    ctx.font = `700 ${cell * 1.45}px ${MONO}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (glow) { ctx.shadowBlur = 14; }
    for (const [gap, hz, vt, cols, per] of RINGS[kind]) {
      const L = x - gap, T = y - gap, R = x + w + gap, B = y + h + gap;
      const nx = Math.round((R - L) / cell), ny = Math.round((B - T) / (cell * 1.5));
      let k = 0;
      const put = (chs, px, py) => {
        ctx.fillStyle = cols[Math.floor(k / per) % cols.length];
        if (glow) ctx.shadowColor = ctx.fillStyle;
        ctx.fillText(chs[k % chs.length], px, py); k++;
      };
      for (let i = 0; i <= nx; i++) put(hz, L + ((R - L) * i) / nx, T);
      for (let j = 1; j < ny; j++) put(vt, R, T + ((B - T) * j) / ny);
      for (let i = nx; i >= 0; i--) put(hz, L + ((R - L) * i) / nx, B);
      for (let j = ny - 1; j > 0; j--) put(vt, L, T + ((B - T) * j) / ny);
    }
    ctx.restore();
  }

  function fitText(ctx, text, x, y, maxW, px, weight, family, color, minPx = 18) {
    let size = px;
    do { ctx.font = `${weight} ${size}px ${family}`; } while (ctx.measureText(text).width > maxW && (size -= 2) > minPx);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  const renderers = {};
  function drawBadge(ctx, F, item, style, yaw) {
    const [bx, by, bs] = F.badge, cx = bx + bs / 2, cy = by + bs / 2;
    ctx.save();
    ctx.fillStyle = style.invert ? '#1b1814' : '#0d0f18';
    ctx.beginPath(); ctx.arc(cx, cy, bs / 2, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = style.accent; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, bs / 2 - 10, 0, Math.PI * 2); ctx.lineWidth = 1.5; ctx.setLineDash([4, 6]); ctx.stroke();
    ctx.restore();
    const r3 = renderers[item.key] || (renderers[item.key] = Heritage3D.create(item.key));
    const inner = Math.round(bs * 0.8);
    const out = r3.frame(inner, inner, Math.max(3, bs / 52), yaw);
    ctx.filter = 'brightness(1.45) saturate(1.2)'; // the 3D shading is tuned for a full screen; lift it for a small badge
    ctx.drawImage(out.canvas, cx - inner / 2, cy - inner / 2);
    ctx.filter = 'none';
  }

  function regionOf(item) { return REGIONS.find((r) => r.key === item.region); }

  // everything except the spinning badge
  function composeBase(c, src, st) {
    const F = FORMATS[st.fmt], style = STYLES[st.style], item = HERITAGE.find((h) => h.key === st.key), reg = regionOf(item);
    c.width = F.W; c.height = F.H;
    const ctx = c.getContext('2d');
    ctx.fillStyle = style.bg; ctx.fillRect(0, 0, F.W, F.H);
    if (style.invert) { // hanji fibres
      const rnd = rng(7);
      ctx.fillStyle = 'rgba(120,100,70,0.07)';
      for (let i = 0; i < 900; i++) ctx.fillRect(rnd() * F.W, rnd() * F.H, 1 + rnd() * 18, 1);
    }
    const [px, py, pw, ph] = F.photo;
    ascii(ctx, src, F.photo, st.cols, style, st.pan);
    rings(ctx, F.photo, style.rings, style.glow);

    // header
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = `700 ${st.fmt === 'story' ? 30 : 26}px ${MONO}`;
    ctx.fillStyle = style.ink;
    const hy = st.fmt === 'story' ? 52 : 34;
    ctx.fillText('KOREA IN ASCII', px - 40, hy);
    ctx.textAlign = 'right';
    ctx.font = `600 ${st.fmt === 'story' ? 28 : 24}px ${SANS}`;
    ctx.fillStyle = style.accent;
    ctx.fillText(`${reg.nameEn.toUpperCase()} · ${reg.nameKo}`, px + pw + 40, hy);

    // seal (hanji): red square with 한국
    if (style.invert) {
      const s = st.fmt === 'story' ? 96 : 76, sx = px + pw - s - 20, sy = py + ph - s - 20;
      ctx.fillStyle = '#b8322a'; ctx.fillRect(sx, sy, s, s);
      ctx.fillStyle = '#efe6d3'; ctx.textAlign = 'center';
      ctx.font = `700 ${s * 0.36}px ${SANS}`;
      ctx.fillText('한', sx + s / 2, sy + s * 0.3); ctx.fillText('국', sx + s / 2, sy + s * 0.72);
    }

    // caption
    const [tx, maxW, [y1, y2, y3, y4]] = [F.text, F.W - F.text - 70, F.y];
    ctx.textAlign = 'left';
    fitText(ctx, item.nameKo, tx, y1, maxW, F.ko, 800, SANS, style.ink, 30);
    fitText(ctx, item.nameEn, tx, y2, maxW, st.fmt === 'story' ? 38 : 28, 600, SANS, style.ink, 16);
    fitText(ctx, `${item.era} · ${item.place}`, tx, y3, maxW, st.fmt === 'story' ? 26 : 20, 500, SANS, style.muted, 14);
    ctx.font = `700 ${st.fmt === 'story' ? 28 : 22}px ${MONO}`;
    ctx.fillStyle = style.accent;
    ctx.fillText(TAG, tx, y4);
    ctx.textAlign = 'right';
    ctx.fillStyle = style.muted;
    ctx.font = `600 ${st.fmt === 'story' ? 26 : 20}px ${MONO}`;
    ctx.fillText(SITE_URL, F.W - 70, y4);
    return { F, item, style };
  }

  // ---------------------------------------------------------------------------
  // Procedural sample scenes (drawn by code, so no image rights involved)
  // ---------------------------------------------------------------------------
  function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function grad(ctx, y0, y1, stops) { const g = ctx.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; }
  function glowDisc(ctx, x, y, r, core, halo) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
    g.addColorStop(0, core); g.addColorStop(0.33, core); g.addColorStop(0.36, halo); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
  }
  // curved Korean roof silhouette with a dancheong band under the eaves
  function roofLine(ctx, cx, y, w, h, col) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, y - h * 0.35);
    ctx.quadraticCurveTo(cx - w * 0.38, y + h * 0.1, cx - w * 0.2, y);
    ctx.lineTo(cx - w * 0.12, y - h); ctx.lineTo(cx + w * 0.12, y - h); ctx.lineTo(cx + w * 0.2, y);
    ctx.quadraticCurveTo(cx + w * 0.38, y + h * 0.1, cx + w / 2, y - h * 0.35);
    ctx.lineTo(cx + w * 0.42, y + h * 0.18); ctx.lineTo(cx - w * 0.42, y + h * 0.18); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 4; i++) { ctx.fillStyle = DAN[i]; ctx.fillRect(cx - w * 0.4, y + h * (0.18 + i * 0.07), w * 0.8, h * 0.07); }
  }

  const SCENES = {
    seoul(c) {
      const W = c.width, H = c.height, ctx = c.getContext('2d'), r = rng(3);
      ctx.fillStyle = grad(ctx, 0, H * 0.75, [[0, '#0a0726'], [0.5, '#35165f'], [0.82, '#c2417a'], [1, '#ff9a5c']]); ctx.fillRect(0, 0, W, H);
      glowDisc(ctx, W * 0.76, H * 0.14, W * 0.06, '#fff4d6', 'rgba(255,220,180,0.25)');
      for (let i = 0; i < 80; i++) { ctx.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`; ctx.fillRect(r() * W, r() * H * 0.4, 2, 2); }
      // Namsan and its tower
      ctx.fillStyle = '#1b1238'; ctx.beginPath(); ctx.ellipse(W * 0.32, H * 0.72, W * 0.5, H * 0.16, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#e8e2ff'; ctx.fillRect(W * 0.315, H * 0.36, W * 0.012, H * 0.22); ctx.fillRect(W * 0.3195, H * 0.29, W * 0.003, H * 0.08);
      ctx.fillStyle = '#ff5fa8'; ctx.beginPath(); ctx.ellipse(W * 0.321, H * 0.41, W * 0.035, H * 0.018, 0, 0, Math.PI * 2); ctx.fill();
      // towers with lit windows
      let x = 0;
      while (x < W) {
        const bw = W * (0.05 + r() * 0.08), bh = H * (0.12 + r() * 0.26), top = H * 0.8 - bh;
        ctx.fillStyle = r() < 0.5 ? '#120c28' : '#1a1036'; ctx.fillRect(x, top, bw, bh + H);
        for (let wy = top + 10; wy < H * 0.8; wy += 16) for (let wx = x + 6; wx < x + bw - 6; wx += 12) if (r() < 0.45) { ctx.fillStyle = r() < 0.7 ? '#ffd36b' : '#5de8ff'; ctx.fillRect(wx, wy, 5, 7); }
        x += bw + 4;
      }
      ctx.fillStyle = '#06040d'; ctx.fillRect(0, H * 0.86, W, H);
      roofLine(ctx, W * 0.5, H * 0.84, W * 1.1, H * 0.12, '#06040d');
      for (let i = 0; i < 6; i++) glowDisc(ctx, W * (0.1 + i * 0.16), H * 0.93, W * 0.018, '#ff6b3d', 'rgba(255,90,40,0.3)'); // lanterns
    },
    jeju(c) {
      const W = c.width, H = c.height, ctx = c.getContext('2d'), r = rng(11);
      ctx.fillStyle = grad(ctx, 0, H * 0.62, [[0, '#1c2a5c'], [0.45, '#7b4a8a'], [0.75, '#f08a4b'], [1, '#ffd37a']]); ctx.fillRect(0, 0, W, H);
      glowDisc(ctx, W * 0.42, H * 0.6, W * 0.1, '#fff3b8', 'rgba(255,200,120,0.35)');
      // Seongsan crater
      ctx.fillStyle = '#2b2a3c'; ctx.beginPath(); ctx.moveTo(W * 0.52, H * 0.62); ctx.lineTo(W * 0.62, H * 0.47); ctx.quadraticCurveTo(W * 0.78, H * 0.43, W * 0.92, H * 0.47); ctx.lineTo(W * 1.05, H * 0.62); ctx.fill();
      ctx.fillStyle = '#3c5a45'; ctx.fillRect(W * 0.64, H * 0.465, W * 0.27, H * 0.012);
      // sea and sun path
      ctx.fillStyle = grad(ctx, H * 0.62, H, [[0, '#f2a05a'], [0.4, '#3d4f7c'], [1, '#101a33']]); ctx.fillRect(0, H * 0.62, W, H);
      for (let i = 0; i < 60; i++) { const y = H * (0.63 + r() * 0.25), w = W * (0.04 + r() * 0.14); ctx.fillStyle = `rgba(255,230,160,${0.25 + r() * 0.5})`; ctx.fillRect(W * 0.42 - w / 2 + (r() - 0.5) * W * 0.16, y, w, 3); }
      // basalt rocks and canola flowers
      ctx.fillStyle = '#0d0d12';
      for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse(W * (i * 0.13), H * (0.9 + r() * 0.05), W * (0.08 + r() * 0.06), H * 0.06, 0, 0, Math.PI * 2); ctx.fill(); }
      for (let i = 0; i < 260; i++) { ctx.fillStyle = r() < 0.8 ? '#ffd52e' : '#7ab648'; ctx.beginPath(); ctx.arc(W * (0.55 + r() * 0.5), H * (0.86 + r() * 0.14), 4 + r() * 6, 0, Math.PI * 2); ctx.fill(); }
      // dol hareubang
      ctx.fillStyle = '#16161c';
      ctx.beginPath(); ctx.ellipse(W * 0.2, H * 0.83, W * 0.09, H * 0.12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(W * 0.2, H * 0.67, W * 0.07, H * 0.06, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(W * 0.2, H * 0.615, W * 0.075, H * 0.03, 0, Math.PI, 0); ctx.fill();
    },
    gyeongju(c) {
      const W = c.width, H = c.height, ctx = c.getContext('2d'), r = rng(5);
      ctx.fillStyle = grad(ctx, 0, H * 0.7, [[0, '#5fb3d9'], [0.7, '#cfe8ef'], [1, '#f7dcc6']]); ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#9db7a8'; ctx.beginPath(); ctx.moveTo(0, H * 0.62); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, H * (0.56 - 0.04 * Math.sin(x / W * 5))); ctx.lineTo(W, H * 0.7); ctx.lineTo(0, H * 0.7); ctx.fill();
      // royal tomb mounds
      for (const [mx, mw, mh] of [[0.18, 0.34, 0.12], [0.62, 0.48, 0.17], [1.0, 0.3, 0.1]]) {
        ctx.fillStyle = grad(ctx, H * (0.72 - mh), H * 0.72, [[0, '#8cc56a'], [1, '#3f7a35']]);
        ctx.beginPath(); ctx.ellipse(W * mx, H * 0.72, W * mw, H * mh, 0, Math.PI, 0); ctx.fill();
      }
      ctx.fillStyle = grad(ctx, H * 0.7, H, [[0, '#6fa356'], [1, '#2e5a2a']]); ctx.fillRect(0, H * 0.72, W, H);
      ctx.fillStyle = '#e9dcc0'; ctx.beginPath(); ctx.moveTo(W * 0.45, H); ctx.lineTo(W * 0.55, H * 0.72); ctx.lineTo(W * 0.6, H * 0.72); ctx.lineTo(W * 0.85, H); ctx.fill();
      // Cheomseongdae: bottle of stone courses
      const cx = W * 0.4, base = H * 0.78, th = H * 0.3;
      for (let i = 0; i < 24; i++) {
        const t = i / 23, rad = W * (0.085 - 0.04 * Math.pow(t, 0.8)), y = base - t * th;
        ctx.fillStyle = i % 2 ? '#9c845a' : '#7d6844'; ctx.fillRect(cx - rad, y - th / 24, rad * 2, th / 24 + 1);
      }
      ctx.fillStyle = '#6e5b3c'; ctx.fillRect(cx - W * 0.05, base - th - H * 0.03, W * 0.1, H * 0.03);
      ctx.fillStyle = '#2a2218'; ctx.fillRect(cx - W * 0.02, base - th * 0.55, W * 0.04, H * 0.03);
      // cherry blossom branch
      ctx.strokeStyle = '#4a2c22'; ctx.lineWidth = W * 0.02; ctx.beginPath(); ctx.moveTo(W, H * 0.05); ctx.quadraticCurveTo(W * 0.7, H * 0.15, W * 0.45, H * 0.12); ctx.stroke();
      for (let i = 0; i < 420; i++) {
        const t = r(), bx = W - t * W * 0.6 + (r() - 0.5) * W * 0.25, by = H * (0.05 + 0.08 * t) + (r() - 0.4) * H * 0.14;
        ctx.fillStyle = ['#f7a8c4', '#ffd3e2', '#e5779f', '#fff0f5'][i % 4]; ctx.beginPath(); ctx.arc(bx, by, 5 + r() * 9, 0, Math.PI * 2); ctx.fill();
      }
    },
  };
  const SAMPLES = [
    { scene: 'seoul', name: 'Seoul at dusk', style: 'neon', key: 'sungnyemun' },
    { scene: 'jeju', name: 'Jeju sunrise', style: 'dancheong', key: 'seongsan' },
    { scene: 'gyeongju', name: 'Gyeongju in spring', style: 'hanji', key: 'cheomseongdae' },
  ];
  function sceneCanvas(name) { const c = document.createElement('canvas'); c.width = 900; c.height = 1500; SCENES[name](c); return c; }

  // ---------------------------------------------------------------------------
  // UI
  // ---------------------------------------------------------------------------
  const $ = (s) => document.querySelector(s);
  const out = $('#out'), octx = out.getContext('2d'), base = document.createElement('canvas');
  const statusEl = $('#status');
  const st = { fmt: 'story', style: 'neon', key: 'sungnyemun', cols: 100, pan: [0, 0], src: null, srcName: '' };
  let composed = null, yaw = 0.7, dirty = true, visible = true;

  // style chips
  $('#styles').innerHTML = Object.entries(STYLES).map(([k, s]) =>
    `<label class="chip"><input type="radio" name="style" value="${k}"><i style="background:${s.sw}"></i><span>${s.name}</span></label>`).join('');
  // landmark select, grouped by region
  $('#landmark').innerHTML = REGIONS.map((r) => `<optgroup label="${r.nameEn} · ${r.nameKo}">${HERITAGE.filter((h) => h.region === r.key)
    .map((h) => `<option value="${h.key}">${h.nameEn} · ${h.nameKo}</option>`).join('')}</optgroup>`).join('');

  function syncControls() {
    document.querySelectorAll('input[name=style]').forEach((i) => { i.checked = i.value === st.style; });
    document.querySelectorAll('input[name=fmt]').forEach((i) => { i.checked = i.value === st.fmt; });
    $('#landmark').value = st.key;
    $('#detail').value = st.cols; $('#detail-out').value = st.cols;
    $('#src-name').textContent = st.srcName;
  }

  function render() {
    if (!st.src) return;
    composed = composeBase(base, st.src, st);
    out.width = base.width; out.height = base.height;
    out.style.aspectRatio = `${base.width} / ${base.height}`;
    // touch: let the page scroll along the axis the crop cannot move in
    // shortcut: when the crop moves vertically the preview blocks page scroll on touch; add a pan mode toggle if users complain
    const [, , pw, ph] = composed.F.photo, k = Math.max(pw / st.src.width, ph / st.src.height);
    out.style.touchAction = st.src.height * k - ph > 1 ? 'pan-x' : 'pan-y';
    const it = composed.item;
    out.setAttribute('aria-label', `Preview: your photo as ${composed.style.name} ASCII art, framed, with a 3D ${it.nameEn} (${it.nameKo}) badge and ${TAG}`);
    dirty = false;
    paint();
  }
  function paint() {
    octx.drawImage(base, 0, 0);
    drawBadge(octx, composed.F, composed.item, composed.style, yaw);
  }
  let queued = false;
  function update() { dirty = true; if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; render(); }); } }

  let last = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    if (reduced || !visible || !composed || now - last < 50) return;
    last = now;
    yaw += 0.04;
    paint();
  }
  requestAnimationFrame(loop);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(out);

  function setSource(src, name, preset) {
    st.src = src; st.srcName = name; st.pan = [0, 0];
    if (preset) Object.assign(st, preset);
    syncControls(); update();
  }

  // controls
  $('#controls').addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'style') st.style = t.value;
    else if (t.name === 'fmt') { st.fmt = t.value; st.pan = [0, 0]; }
    else if (t.id === 'landmark') st.key = t.value;
    else return;
    update();
  });
  $('#detail').addEventListener('input', (e) => { st.cols = +e.target.value; $('#detail-out').value = st.cols; update(); });

  // drag to reposition the crop
  let drag = null;
  out.addEventListener('pointerdown', (e) => { if (!st.src) return; drag = { x: e.clientX, y: e.clientY, pan: st.pan.slice() }; out.setPointerCapture(e.pointerId); });
  out.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const F = FORMATS[st.fmt], k = out.clientWidth / F.W, [, , pw, ph] = F.photo;
    const s = Math.max(pw / st.src.width, ph / st.src.height);
    const spareX = st.src.width * s - pw, spareY = st.src.height * s - ph; // overflow in output px
    const clamp = (v) => Math.max(-1, Math.min(1, v));
    st.pan = [spareX > 1 ? clamp(drag.pan[0] - (2 * (e.clientX - drag.x)) / (k * spareX)) : 0, spareY > 1 ? clamp(drag.pan[1] - (2 * (e.clientY - drag.y)) / (k * spareY)) : 0];
    update();
  });
  const endDrag = () => { drag = null; };
  out.addEventListener('pointerup', endDrag); out.addEventListener('pointercancel', endDrag);
  out.tabIndex = 0;
  out.addEventListener('keydown', (e) => { // keyboard pan
    const d = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key];
    if (!d || !st.src) return;
    e.preventDefault();
    st.pan = [Math.max(-1, Math.min(1, st.pan[0] + d[0])), Math.max(-1, Math.min(1, st.pan[1] + d[1]))];
    update();
  });

  // files
  const fileIn = $('#file');
  document.querySelectorAll('.js-upload').forEach((b) => b.addEventListener('click', () => fileIn.click()));
  fileIn.addEventListener('change', () => { if (fileIn.files[0]) loadFile(fileIn.files[0]); fileIn.value = ''; });
  const drop = $('#drop');
  drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f) loadFile(f); });

  function say(msg) { statusEl.textContent = msg; }
  function loadFile(f) {
    if (!/^image\//.test(f.type)) { say('That file is not an image. Try a JPG or PNG.'); return; }
    const url = URL.createObjectURL(f), img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      // cap the working copy at 2048 px; the ASCII grid never needs more
      const k = Math.min(1, 2048 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      setSource(c, `Your photo: ${f.name}`);
      say('Photo loaded. Drag the preview to reposition.');
      $('#booth').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    };
    img.onerror = () => { URL.revokeObjectURL(url); say('This browser could not open that image (HEIC?). Try a JPG or PNG, or take a screenshot of it.'); };
    img.src = url;
  }

  // camera (optional; falls back to the file picker, which offers the camera on phones)
  const cam = $('#cam'), video = $('#video');
  let stream = null, facing = 'environment';
  async function openCam() {
    if (!navigator.mediaDevices?.getUserMedia) { fileIn.setAttribute('capture', 'environment'); fileIn.click(); fileIn.removeAttribute('capture'); return; }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1920 } }, audio: false });
      video.srcObject = stream; video.classList.toggle('mirror', facing === 'user');
      if (!cam.open) cam.showModal();
      await video.play();
    } catch (err) {
      closeCam();
      say('Camera not available or permission denied. You can upload a photo instead.');
    }
  }
  function closeCam() { stream?.getTracks().forEach((t) => t.stop()); stream = null; if (cam.open) cam.close(); }
  document.querySelectorAll('.js-camera').forEach((b) => b.addEventListener('click', openCam));
  $('#flip').addEventListener('click', () => { facing = facing === 'user' ? 'environment' : 'user'; stream?.getTracks().forEach((t) => t.stop()); openCam(); });
  $('#cam-close').addEventListener('click', closeCam);
  cam.addEventListener('close', closeCam);
  $('#snap').addEventListener('click', () => {
    if (!video.videoWidth) return;
    const c = document.createElement('canvas'); c.width = video.videoWidth; c.height = video.videoHeight;
    const g = c.getContext('2d');
    if (facing === 'user') { g.translate(c.width, 0); g.scale(-1, 1); }
    g.drawImage(video, 0, 0);
    closeCam();
    setSource(c, 'Camera photo');
    say('Photo taken. Drag the preview to reposition.');
    $('#booth').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  });

  // export
  function fileName() { return `korea-in-ascii-${st.key}-${st.fmt}.png`; }
  function toBlob() { if (dirty) render(); else paint(); return new Promise((res) => out.toBlob(res, 'image/png')); }
  function caption() { const it = HERITAGE.find((h) => h.key === st.key); return `${it.nameEn} · ${it.nameKo} in ASCII ${TAG} #VisitKorea ${SITE_URL}`; }
  $('#save').addEventListener('click', async () => {
    const blob = await toBlob(), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = fileName(); a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    say(`Saved ${fileName()} (${composed.F.W}×${composed.F.H}).`);
  });
  const probe = typeof File === 'function' && new File([''], 'x.png', { type: 'image/png' });
  if (navigator.canShare && probe && navigator.canShare({ files: [probe] })) {
    const btn = $('#share'); btn.hidden = false;
    btn.addEventListener('click', async () => {
      const file = new File([await toBlob()], fileName(), { type: 'image/png' });
      try { await navigator.share({ files: [file], text: caption() }); say('Shared.'); } catch (e) { if (e.name !== 'AbortError') say('Sharing failed; use Save PNG instead.'); }
    });
  }
  $('#copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(caption()); say('Caption copied.'); } catch { say(caption()); }
  });

  // hero samples
  const samplesEl = document.querySelector('.samples');
  const scenes = {};
  SAMPLES.forEach((s, i) => {
    scenes[s.scene] = sceneCanvas(s.scene);
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'sample'; b.style.setProperty('--i', i);
    const it = HERITAGE.find((h) => h.key === s.key);
    b.setAttribute('aria-label', `Sample: ${s.name}, ${STYLES[s.style].name} style with ${it.nameEn}. Open in the booth.`);
    const c = document.createElement('canvas');
    const r = composeBase(c, scenes[s.scene], { fmt: 'story', style: s.style, key: s.key, cols: 90, pan: [0, 0] });
    drawBadge(c.getContext('2d'), r.F, r.item, r.style, 0.7 + i);
    const cap = document.createElement('span'); cap.textContent = s.name;
    b.append(c, cap);
    b.addEventListener('click', () => {
      setSource(scenes[s.scene], `Sample scene: ${s.name} (drawn by code)`, { style: s.style, key: s.key, fmt: 'story', cols: 100 });
      $('#booth').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    });
    samplesEl.append(b);
  });

  setSource(scenes.seoul, 'Sample scene: Seoul at dusk (drawn by code). Upload your own photo to replace it.');
})();
