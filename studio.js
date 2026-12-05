// Shortform Studio: renders a heritage model as a 1080x1920 ASCII video on a canvas and records it
// with captureStream + MediaRecorder. Every frame is a pure function of t, so preview and recording match.
(() => {
  'use strict';

  const ITEMS = window.HERITAGE || [];
  const REGIONS = window.REGIONS || [];
  const W = 1080, H = 1920, FPS = 30, CELL = 8; // px per glyph in the video
  const BG = '#05060a', INK = '#f2efe6', MUTED = '#9a9789';
  const DAN = ['#d9473a', '#3fa36a', '#3b7cc4', '#e8b23a', '#f2efe6'];
  const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace';
  const SANS = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  // end-card domain: the public SITE_URL from site-config.js, else wherever the studio runs
  const SITE = (window.SITE_URL || location.origin).replace(/^https?:\/\//, '');
  const SPONSOR = ''; // set the sponsor's name here; empty = no credit is drawn or captioned
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const $ = (id) => document.getElementById(id);
  const cv = $('video'), ctx = cv.getContext('2d');
  const byKey = Object.fromEntries(ITEMS.map((it) => [it.key, it]));
  const regionOf = Object.fromEntries(REGIONS.map((r) => [r.key, r]));
  const models = {};
  const model = (k) => models[k] || (models[k] = Heritage3D.create(k));
  const mapR = model('korea');

  const clamp = (x) => Math.max(0, Math.min(1, x));
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const ease = (x) => x * x * (3 - 2 * x);
  const fact = (it) => (it.en.match(/^.*?[.!?](?=\s|$)/) || [it.en])[0];
  const tagify = (s) => '#' + s.replace(/[^\p{L}\p{N}]/gu, '');

  // ---------------------------------------------------------------------------
  // Hooks and captions: built only from data/heritage.js, so nothing unverifiable goes out
  // ---------------------------------------------------------------------------
  const dated = (era) => /century|\d{3,4}/.test(era) && !/ m$|^Building/.test(era); // a real date, not "Lava tube" or "1,947 m"
  const pureText = (it) => `${it.nameEn} (${it.nameKo}), rendered in pure text`;
  const HOOKS = [
    (it) => `This is ${it.nameEn}. It's made of text.`,
    (it) => (dated(it.era) ? `${it.era}. Now in 3D ASCII.` : pureText(it)),
    (it) => (it.unesco ? 'A UNESCO World Heritage site, typed out in letters' : pureText(it)),
    (it) => `${it.nameEn}, drawn with nothing but letters`,
    (it) => `Korea like you've never seen it: ${regionOf[it.region].nameEn}`,
  ];
  const SPIN_HOOKS = [() => 'Can you guess what this is?', (it) => `Guess what this is. Hint: ${regionOf[it.region].nameEn}.`];
  const hookFor = (it, i, tpl) => (tpl === 'spin' ? SPIN_HOOKS[i % 2](it) : HOOKS[i % HOOKS.length](it));
  const top5Of = (rk) => ITEMS.filter((x) => x.region === rk).sort((a, b) => (b.unesco ? 1 : 0) - (a.unesco ? 1 : 0)).slice(0, 5);
  const top5Hook = (rk) => `${top5Of(rk).length} places to see in ${regionOf[rk].nameEn}`;

  function hashtags(cfg) {
    const r = regionOf[cfg.region];
    const base = ['#Korea', '#KoreaTravel', '#VisitKorea', '#한국여행', tagify(r.nameEn), tagify(r.nameKo + '여행'), '#ASCIIart', '#KoreanHeritage'];
    if (cfg.tpl === 'top5') return base.concat(top5Of(cfg.region).some((x) => x.unesco) ? ['#UNESCO'] : []).join(' ');
    const it = byKey[cfg.item];
    return base.concat([tagify(it.nameEn), tagify(it.nameKo)], it.unesco ? ['#UNESCO'] : []).join(' ');
  }
  function caption(cfg) {
    const lines = [cfg.hook, ''];
    if (cfg.tpl === 'top5') {
      { const top = top5Of(cfg.region); top.slice().reverse().forEach((it, i) => lines.push(`${top.length - i}. ${it.nameEn} (${it.nameKo})`)); }
    } else {
      const it = byKey[cfg.item];
      lines.push(`${it.nameEn} · ${it.nameKo}`, fact(it), `${it.era} · ${it.place}`);
    }
    lines.push('', `All ${ITEMS.length} heritage sites in rotating 3D ASCII → link in bio`);
    if (cfg.sponsor && SPONSOR) lines.push(`Presented by ${SPONSOR} #ad`);
    return lines.join('\n') + '\n\n' + hashtags(cfg);
  }

  // ---------------------------------------------------------------------------
  // Drawing helpers (all in video pixels)
  // ---------------------------------------------------------------------------
  // background (vignette + scanlines) is painted once; a per-frame gradient costs ~20 ms on CPU canvases
  const layer = (paint) => { const c = document.createElement('canvas'); c.width = W; c.height = H; paint(c.getContext('2d')); return c; };
  const BG_LAYER = layer((g) => {
    g.fillStyle = BG; g.fillRect(0, 0, W, H);
    const r = g.createRadialGradient(W / 2, H * 0.4, 100, W / 2, H * 0.4, H * 0.75);
    r.addColorStop(0, 'rgba(40,46,70,0.35)'); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,0.035)';
    for (let y = 0; y < H; y += 6) g.fillRect(0, y, W, 1);
  });
  // bloom from the renderer's per-cell colours (one pixel per glyph, stretched with smoothing):
  // a blur filter costs ~60 ms per frame without a GPU, this costs ~1 ms
  const CH = Math.round(CELL / 0.59); // glyph height, as heritage3d.js derives it
  const glowC = document.createElement('canvas'), glowG = glowC.getContext('2d');
  let glowImg = null;
  function glow(out, x, y, w, h, cut) {
    const { cols, rows, rgb } = out;
    if (!glowImg || glowImg.width !== cols || glowImg.height !== rows) { glowC.width = cols; glowC.height = rows; glowImg = glowG.createImageData(cols, rows); }
    const d = glowImg.data;
    for (let i = 0; i < cols * rows; i++) {
      d[i * 4] = rgb[i * 3]; d[i * 4 + 1] = rgb[i * 3 + 1]; d[i * 4 + 2] = rgb[i * 3 + 2];
      d[i * 4 + 3] = rgb[i * 3] | rgb[i * 3 + 1] | rgb[i * 3 + 2] ? 255 : 0;
    }
    glowG.putImageData(glowImg, 0, 0);
    const x0 = x + Math.floor((w - cols * CELL) / 2), y0 = y + Math.floor((h - rows * CH) / 2);
    const vr = Math.max(0, Math.min(rows, Math.ceil((y + cut - y0) / CH)));
    if (!vr) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = GLOW_A; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(glowC, 0, 0, cols, vr, x0 - CELL * 2, y0 - CH, (cols + 4) * CELL, (vr + 2) * CH);
    ctx.restore();
  }
  const GLOW_A = 0.22;
  function background() { ctx.globalAlpha = 1; ctx.drawImage(BG_LAYER, 0, 0); }

  function stripe(x, y, w, h, p = 1) { // dancheong bar, drawn left to right
    const sw = w / DAN.length;
    DAN.forEach((c, i) => { const f = clamp(p * DAN.length - i); if (f > 0) { ctx.fillStyle = c; ctx.fillRect(x + i * sw, y, sw * f, h); } });
  }
  function brand(a = 1) { // watermark, inside the safe zone
    ctx.globalAlpha = a * 0.9;
    stripe(60, 236, 150, 8);
    ctx.fillStyle = INK; ctx.font = `700 34px ${MONO}`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText('KOREA IN ASCII', 60, 290);
    ctx.globalAlpha = 1;
  }
  function wrap(text, maxW) {
    const words = text.split(' '), lines = [];
    let cur = '';
    for (const w of words) {
      const t = cur ? cur + ' ' + w : w;
      if (cur && ctx.measureText(t).width > maxW) { lines.push(cur); cur = w; } else cur = t;
    }
    if (cur) lines.push(cur);
    return lines;
  }
  // text block with an optional typewriter (p = share of characters shown); returns the bottom y
  function textBlock(text, x, y, { weight, size, mono = false, color = INK, maxW = 900, lh = 1.3, p = 1, align = 'left', cursor = false }) {
    ctx.font = `${weight} ${size}px ${mono ? MONO : SANS}`;
    ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'top';
    const lines = wrap(text, maxW);
    let left = Math.round(p * text.length);
    lines.forEach((ln, i) => {
      const s = ln.slice(0, Math.max(0, left));
      left -= ln.length + 1;
      ctx.fillText(s, x, y + i * size * lh);
      if (cursor && p < 1 && left < 0 && left > -ln.length - 2) {
        const cx = align === 'center' ? x + ctx.measureText(ln).width / 2 - ctx.measureText(ln.slice(s.length)).width : x + ctx.measureText(s).width;
        ctx.fillRect(cx + 4, y + i * size * lh, size * 0.5, size);
      }
    });
    return y + lines.length * size * lh;
  }
  function fitFont(text, weight, family, max, maxW) {
    ctx.font = `${weight} ${max}px ${family}`;
    return Math.min(max, Math.floor((max * maxW) / ctx.measureText(text).width));
  }

  // model into a box with an optional scanline reveal (p 0..1)
  function drawModel(key, x, y, w, h, yaw, p = 1, view = null) {
    const out = model(key).frame(w, h, CELL, yaw, view), src = out.canvas;
    const e = ease(clamp(p)), cut = Math.round(h * e);
    if (e < 1) { ctx.globalAlpha = 0.1; ctx.drawImage(src, x, y); ctx.globalAlpha = 1; }
    if (cut > 0) {
      glow(out, x, y, w, h, cut); // soft colour wash under the glyphs, so thin ASCII still reads after compression
      ctx.drawImage(src, 0, 0, w, cut, x, y, w, cut);
    }
    if (e > 0 && e < 1) {
      const g = ctx.createLinearGradient(0, y + cut - 120, 0, y + cut);
      g.addColorStop(0, 'rgba(242,239,230,0)'); g.addColorStop(1, 'rgba(242,239,230,0.22)');
      ctx.fillStyle = g; ctx.fillRect(x, y + cut - 120, w, 120);
      ctx.fillStyle = DAN[3]; ctx.fillRect(x, y + cut - 2, w, 4);
    }
    return out;
  }

  function nameBlock(it, y, a, color) {
    ctx.globalAlpha = a;
    const ko = fitFont(it.nameKo, 800, SANS, 120, 960);
    ctx.font = `800 ${ko}px ${SANS}`; ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(it.nameKo, 60, y);
    ctx.fillStyle = color; ctx.fillRect(60, y + ko * 1.22, 90, 8);
    let yy = textBlock(it.nameEn, 60, y + ko * 1.22 + 30, { weight: 700, mono: true, size: 46, maxW: 900, lh: 1.15 });
    yy = textBlock(`${it.era} · ${it.place}`, 60, yy + 14, { weight: 500, size: 32, color: MUTED, maxW: 900 });
    ctx.globalAlpha = 1;
    return yy;
  }

  function introCard(hook, t, t1, sub) { // t in seconds from 0; fades out at t1
    const a = 1 - seg(t, t1 - 0.35, t1);
    if (a <= 0) return;
    ctx.globalAlpha = a;
    stripe(60, 640, 960, 14, seg(t, 0, 0.6));
    ctx.globalAlpha = a;
    ctx.font = `700 40px ${MONO}`; ctx.fillStyle = DAN[3]; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(sub, 60, 700);
    textBlock(hook, 60, 780, { weight: 800, size: 92, maxW: 920, lh: 1.12, p: seg(t, 0.25, 0.25 + hook.length / 34), cursor: true });
    ctx.globalAlpha = 1;
  }

  function outro(t, t0, cfg) {
    const a = seg(t, t0, t0 + 0.4);
    if (a <= 0) return;
    ctx.globalAlpha = a; ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
    stripe(60, 640, 960, 14, seg(t, t0 + 0.1, t0 + 0.8));
    ctx.globalAlpha = a;
    ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = INK;
    ctx.font = `800 120px ${MONO}`; ctx.fillText('KOREA', 60, 700); ctx.fillText('IN ASCII', 60, 830);
    textBlock(`All ${ITEMS.length} heritage sites, rotating in 3D. Free, in your browser.`, 60, 990, { weight: 500, size: 46, maxW: 900, color: '#cfcab9' });
    ctx.fillStyle = DAN[3]; ctx.font = `700 58px ${SANS}`; ctx.fillText('Link in bio →', 60, 1170);
    ctx.fillStyle = MUTED; ctx.font = `500 40px ${MONO}`; ctx.fillText(SITE, 60, 1250);
    if (cfg.sponsor && SPONSOR) { ctx.fillStyle = INK; ctx.font = `600 36px ${SANS}`; ctx.fillText(`Presented by ${SPONSOR}`, 60, 1370); }
    ctx.globalAlpha = 1;
  }

  function factLine(it, y, t, t0) {
    const s = fact(it);
    return textBlock(s, 60, y, { weight: 500, size: 44, maxW: 940, lh: 1.32, color: '#e3dfd3', p: seg(t, t0, t0 + s.length / 45) });
  }

  // ---------------------------------------------------------------------------
  // Templates: dur (s) and draw(t)
  // ---------------------------------------------------------------------------
  const TEMPLATES = {
    reveal: { dur: 13, draw(t, cfg) {
      const it = byKey[cfg.item], col = mapR.regions[it.region].color;
      if (t > 2) {
        drawModel(it.key, 0, 320, 1080, 780, 0.6 + t * 0.32, seg(t, 2.3, 4.4));
        const y = nameBlock(it, 1110 + 30 * (1 - ease(seg(t, 4.2, 5))), ease(seg(t, 4.2, 5)), col);
        factLine(it, y + 26, t, 5.6);
      }
      introCard(cfg.hook, t, 2.4, `#${ITEMS.indexOf(it) + 1}/${ITEMS.length} · ${regionOf[it.region].nameEn.toUpperCase()}`);
      outro(t, 10.6, cfg);
    } },
    spin: { dur: 10, draw(t, cfg) {
      const it = byKey[cfg.item], col = mapR.regions[it.region].color;
      if (t > 1.6) {
        drawModel(it.key, 0, 300, 1080, 1000, 0.6 + ((t - 1.6) / 6.4) * Math.PI * 2, seg(t, 1.7, 2.5));
        // the answer arrives late, so viewers watch to the end
        const a = ease(seg(t, 5.2, 5.8));
        if (a > 0) nameBlock(it, 1290, a, col);
        else { ctx.font = `800 90px ${MONO}`; ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText('? ? ?', 60, 1330); }
      }
      introCard(cfg.hook, t, 1.9, 'GUESS IT BEFORE THE REVEAL');
      outro(t, 8, cfg);
    } },
    map: { dur: 14, draw(t, cfg) {
      const it = byKey[cfg.item], g = mapR.regions[it.region], r = regionOf[it.region];
      if (t > 1.8 && t < 7) {
        const z = ease(seg(t, 2.6, 5.2)), box = { x: 0, y: 300, w: 1080, h: 1080 };
        ctx.globalAlpha = 1 - seg(t, 6.2, 6.9);
        mapR.frame(box.w, box.h, CELL, 0.12 * Math.sin(t * 0.5) * (1 - z), { at: g.at, r: g.r, e: z, fit: 230, sx: 540, sy: 520, dim: 0.88 });
        ctx.drawImage(mapR.canvas, box.x, box.y);
        const [px, py] = mapR.project(g.at), la = seg(t, 3.6, 4.2) * (1 - seg(t, 6.2, 6.9));
        ctx.globalAlpha = la; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
        ctx.font = `800 84px ${SANS}`; ctx.fillStyle = INK; ctx.fillText(r.nameEn, box.x + px, box.y + py - 260);
        ctx.font = `600 52px ${SANS}`; ctx.fillStyle = g.color; ctx.fillText(r.nameKo, box.x + px, box.y + py - 190);
        ctx.globalAlpha = 1;
        textBlock(r.en, 60, 1290, { weight: 500, size: 40, maxW: 940, color: '#cfcab9', p: seg(t, 4.2, 6.2) * (1 - seg(t, 6.2, 6.9)) });
      }
      if (t > 6.6) {
        drawModel(it.key, 0, 320, 1080, 780, 0.6 + t * 0.32, seg(t, 6.7, 8.4));
        const y = nameBlock(it, 1110, ease(seg(t, 8, 8.6)), g.color);
        factLine(it, y + 26, t, 8.9);
      }
      introCard(cfg.hook, t, 1.9, 'WHERE IN KOREA?');
      outro(t, 11.6, cfg);
    } },
    top5: { dur: 21, draw(t, cfg) {
      const list = top5Of(cfg.region).reverse(), r = regionOf[cfg.region], col = mapR.regions[cfg.region].color;
      const k = Math.floor((t - 2) / 3.3);
      if (t > 2 && k < list.length) {
        const it = list[k], lt = t - 2 - k * 3.3;
        ctx.font = `800 300px ${MONO}`; ctx.fillStyle = col; ctx.textAlign = 'right'; ctx.textBaseline = 'top';
        ctx.globalAlpha = 0.95 * ease(seg(lt, 0, 0.3)); ctx.fillText(String(list.length - k), 1020, 300); ctx.globalAlpha = 1;
        drawModel(it.key, 0, 420, 1080, 780, 0.6 + t * 0.4, seg(lt, 0.05, 0.75));
        nameBlock(it, 1200, ease(seg(lt, 0.5, 0.9)), col);
      }
      introCard(cfg.hook, t, 2.1, `${r.nameEn.toUpperCase()} · ${r.nameKo}`);
      outro(t, 18.6, cfg);
    } },
  };

  function render(t) {
    background();
    const tp = TEMPLATES[cfg.tpl];
    tp.draw(Math.min(t, tp.dur - 0.001), cfg);
    if (t < tp.dur - 2.4) brand(seg(t, 0, 0.4));
  }

  // ---------------------------------------------------------------------------
  // UI
  // ---------------------------------------------------------------------------
  const cfg = { tpl: 'reveal', item: ITEMS[0].key, region: ITEMS[0].region, hook: '', sponsor: false };
  const itemSel = $('item'), regionSel = $('region'), hookIn = $('hook'), scrub = $('scrub'), playBtn = $('play');
  for (const r of REGIONS) {
    const og = document.createElement('optgroup');
    og.label = `${r.nameEn} · ${r.nameKo}`;
    ITEMS.filter((it) => it.region === r.key).forEach((it) => og.append(new Option(`${it.nameEn} · ${it.nameKo}`, it.key)));
    itemSel.append(og);
    regionSel.append(new Option(`${r.nameEn} · ${r.nameKo}`, r.key));
  }

  let t = 0, playing = !reduced, last = 0, lastDraw = -1, rec = null;
  function setHook() {
    const it = byKey[cfg.item];
    cfg.hook = cfg.tpl === 'top5' ? top5Hook(cfg.region) : hookFor(it, ITEMS.indexOf(it), cfg.tpl);
    hookIn.value = cfg.hook;
  }
  function sync() {
    const tp = TEMPLATES[cfg.tpl];
    document.querySelectorAll('input[name=tpl]').forEach((el) => { el.checked = el.value === cfg.tpl; });
    itemSel.value = cfg.item; regionSel.value = cfg.region;
    $('item-wrap').hidden = cfg.tpl === 'top5';
    $('region-wrap').hidden = cfg.tpl !== 'top5';
    scrub.max = String(tp.dur);
    $('caption').value = caption(cfg);
    cv.setAttribute('aria-label', `Video preview, ${tp.dur} seconds: ${cfg.hook}`);
    if (!playing) t = tp.dur * 0.45; // a representative still for reduced motion / paused
    lastDraw = -1;
  }
  function load(next) {
    Object.assign(cfg, next);
    if (next.item && !next.region) cfg.region = byKey[cfg.item].region;
    if (playing) t = 0;
    setHook(); sync();
  }

  document.querySelectorAll('input[name=tpl]').forEach((el) => el.addEventListener('change', () => load({ tpl: el.value })));
  itemSel.addEventListener('change', () => load({ item: itemSel.value }));
  regionSel.addEventListener('change', () => load({ region: regionSel.value }));
  hookIn.addEventListener('input', () => { cfg.hook = hookIn.value; $('caption').value = caption(cfg); lastDraw = -1; });
  $('safe-on').addEventListener('change', (e) => { $('safe').hidden = !e.target.checked; });
  $('sponsor-on').addEventListener('change', (e) => { cfg.sponsor = e.target.checked; $('caption').value = caption(cfg); lastDraw = -1; });
  scrub.addEventListener('input', () => { t = +scrub.value; setPlaying(false); });
  function setPlaying(p) {
    playing = p;
    playBtn.textContent = p ? '❚❚' : '▶';
    playBtn.setAttribute('aria-label', p ? 'Pause preview' : 'Play preview');
  }
  playBtn.addEventListener('click', () => { if (t >= TEMPLATES[cfg.tpl].dur - 0.05) t = 0; setPlaying(!playing); });

  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const dur = TEMPLATES[cfg.tpl].dur;
    if (rec) {
      t = (now - rec.t0) / 1000;
      $('prog').value = Math.min(1, t / dur);
      $('rec-status').textContent = `Recording… ${Math.min(t, dur).toFixed(1)} / ${dur} s — keep this tab visible`;
      if (t >= dur + 0.2) { rec.r.stop(); rec = null; } // a few frames of hold on the end card
    } else if (playing) {
      t += dt;
      if (t >= dur) t = 0;
    }
    if (Math.abs(t - lastDraw) < 1 / (FPS + 1) && lastDraw >= 0) return;
    lastDraw = t;
    render(t);
    scrub.value = String(Math.min(t, dur));
    $('time').textContent = `${Math.min(t, dur).toFixed(1)} s`;
  }

  // ---------------------------------------------------------------------------
  // Recording
  // ---------------------------------------------------------------------------
  // H.264 MP4 first (what TikTok/Reels/Shorts ingest best); plain 'video/mp4' is skipped because Chromium builds
  // without H.264 answer it with VP9-in-MP4, which some apps reject. WebM is the fallback.
  const TYPES = ['video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  const canRecord = typeof MediaRecorder !== 'undefined' && !!cv.captureStream;
  const mime = canRecord ? TYPES.find((x) => MediaRecorder.isTypeSupported(x)) : null;
  $('fmt').textContent = mime
    ? `Exports ${mime.startsWith('video/mp4') ? 'MP4' : 'WebM'} · 1080×1920 · ${FPS} fps, no sound (add a track in the app).`
    : 'This browser cannot record canvas video. Try a recent Chrome, Edge or Safari.';
  $('rec').disabled = !mime;

  $('rec').addEventListener('click', () => {
    if (rec || !mime) return;
    const stream = cv.captureStream(FPS);
    const r = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 10e6 });
    const chunks = [];
    r.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    r.onstop = () => {
      stream.getTracks().forEach((tr) => tr.stop());
      const blob = new Blob(chunks, { type: mime }), ext = mime.startsWith('video/mp4') ? 'mp4' : 'webm';
      const a = $('dl'), old = a.href;
      if (old) URL.revokeObjectURL(old);
      a.href = URL.createObjectURL(blob);
      a.download = `korea-in-ascii-${cfg.tpl === 'top5' ? cfg.region + '-top5' : cfg.item + '-' + cfg.tpl}.${ext}`;
      a.textContent = `Download ${ext.toUpperCase()} (${(blob.size / 1048576).toFixed(1)} MB)`;
      a.hidden = false;
      $('prog').hidden = true;
      $('rec').disabled = false; $('rec').textContent = '● Record again';
      $('rec-status').textContent = `Done: ${a.download}`;
      window.__lastRecording = { size: blob.size, type: mime, name: a.download }; // read by the headless check
      setPlaying(!reduced);
      a.focus();
    };
    $('rec').disabled = true; $('dl').hidden = true; $('prog').hidden = false; $('prog').value = 0;
    setPlaying(false);
    r.start(500);
    rec = { r, t0: performance.now() };
  });

  // ---------------------------------------------------------------------------
  // Captions to clipboard
  // ---------------------------------------------------------------------------
  async function copy(text, what) {
    try { await navigator.clipboard.writeText(text); }
    catch { const ta = document.createElement('textarea'); ta.value = text; document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove(); } // http / old browsers
    $('copy-status').textContent = `${what} copied.`;
  }
  $('copy-cap').addEventListener('click', () => copy($('caption').value, 'Caption'));
  $('copy-tags').addEventListener('click', () => copy(hashtags(cfg), 'Hashtags'));

  // ---------------------------------------------------------------------------
  // Content calendar: 40 posts, one per item, regions interleaved
  // ---------------------------------------------------------------------------
  const ROT = ['reveal', 'map', 'spin'];
  const TPL_NAME = { reveal: 'Reveal', spin: 'Spin', map: 'Map → place', top5: '5 to see' };
  const queues = REGIONS.map((r) => ITEMS.filter((it) => it.region === r.key));
  const plan = [];
  for (let i = 0; plan.length < ITEMS.length; i++) for (const q of queues) if (q[i]) plan.push(q[i]);
  const posts = plan.map((it, d) => { const tpl = ROT[d % ROT.length]; return { it, tpl, hook: hookFor(it, d, tpl) }; });
  console.assert(new Set(posts.map((p) => p.it.key)).size === ITEMS.length, 'calendar must cover every item once');

  const startIn = $('start');
  { const d = new Date(); startIn.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; } // local date; valueAsDate would use UTC
  const dateOf = (d) => { const x = startIn.valueAsDate || new Date(); x.setUTCDate(x.getUTCDate() + d); return x; };
  function renderCal() {
    const ol = $('cal');
    ol.textContent = '';
    posts.forEach((p, d) => {
      const li = document.createElement('li'), dt = dateOf(d);
      li.style.setProperty('--c', mapR.regions[p.it.region].color);
      li.innerHTML = `<p class="when"><b>Day ${d + 1}</b> · <time datetime="${dt.toISOString().slice(0, 10)}">${dt.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })}</time><span class="badge"></span></p>
        <h3></h3><p class="ko"></p><p class="hook"></p><button type="button" class="btn small-btn">Open in studio</button>`;
      li.querySelector('.badge').textContent = TPL_NAME[p.tpl];
      li.querySelector('h3').textContent = p.it.nameEn;
      li.querySelector('.ko').textContent = `${p.it.nameKo} · ${regionOf[p.it.region].nameEn}`;
      li.querySelector('.hook').textContent = `“${p.hook}”`;
      li.querySelector('button').setAttribute('aria-label', `Open day ${d + 1}, ${p.it.nameEn}, in the studio`);
      li.querySelector('button').addEventListener('click', () => {
        load({ tpl: p.tpl, item: p.it.key }); cfg.hook = p.hook; hookIn.value = p.hook; sync();
        if (!reduced) { setPlaying(true); t = 0; }
        $('main').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
        playBtn.focus({ preventScroll: true });
      });
      ol.append(li);
    });
  }
  startIn.addEventListener('change', renderCal);
  $('csv').addEventListener('click', () => {
    const q = (s) => `"${String(s).replace(/"/g, '""')}"`;
    const rows = [['day', 'date', 'template', 'item', 'name_en', 'name_ko', 'region', 'hook', 'caption']].concat(posts.map((p, d) => [d + 1, dateOf(d).toISOString().slice(0, 10), TPL_NAME[p.tpl], p.it.key, p.it.nameEn, p.it.nameKo, p.it.region, p.hook,
      caption({ tpl: p.tpl, item: p.it.key, region: p.it.region, hook: p.hook, sponsor: false })]));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + rows.map((r) => r.map(q).join(',')).join('\n')], { type: 'text/csv' }));
    a.download = 'korea-in-ascii-content-calendar.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  // deep link: studio.html?tpl=map&item=bulguksa  or  ?tpl=top5&region=jeju
  const qs = new URLSearchParams(location.search);
  const init = {};
  if (Object.hasOwn(TEMPLATES, qs.get('tpl') || '')) init.tpl = qs.get('tpl');
  if (Object.hasOwn(byKey, qs.get('item') || '')) init.item = qs.get('item');
  if (Object.hasOwn(regionOf, qs.get('region') || '')) init.region = qs.get('region');
  if (qs.has('sponsor')) { init.sponsor = true; $('sponsor-on').checked = true; } // sponsored-series links
  setPlaying(playing && !qs.has('t'));
  load(init);
  if (qs.has('t')) t = Math.min(+qs.get('t') || 0, TEMPLATES[cfg.tpl].dur);
  renderCal();
  requestAnimationFrame(loop);
})();
