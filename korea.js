// Landing page: a cinematic front door to the heritage atlas.
// Hero: one big rotating ASCII model that cycles through icons with a scan-line wipe.
// Story: a sticky canvas; scrolling through the steps zooms the Korea map into each region,
// then turns through three featured treasures per region. Collection: every model as a tile.
(() => {
  'use strict';

  const ITEMS = window.HERITAGE, REGIONS = window.REGIONS, T = window.I18N;
  const ROUTE = ['seoul', 'suwon', 'andong', 'gyeongju', 'busan', 'jeonju', 'jeju']; // a loop: down the east side, back up the west, then the island
  const HERO_KEYS = ['gyeongbokgung', 'bulguksa', 'dolhareubang', 'gwangan', 'moonjar'];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SPIN = 0.24; // rad/s
  const $ = (id) => document.getElementById(id);
  const byKey = Object.fromEntries(ITEMS.map((it) => [it.key, it]));
  const mapR = Heritage3D.create('korea');
  const regionColor = (k) => mapR.regions[k].color;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const smooth = (t) => t * t * (3 - 2 * t);
  // shortcut: analytics is a dataLayer stub (ANALYTICS_TODO); wire GA4 / Plausible once consent is decided
  const track = (event, p = {}) => (window.dataLayer = window.dataLayer || []).push({ event, ...p });

  // ---------------------------------------------------------------------------
  // Language
  // ---------------------------------------------------------------------------
  const CODES = T.langs.map(([c]) => c);
  const pick = () => {
    const q = new URLSearchParams(location.search).get('lang');
    if (CODES.includes(q)) return q;
    try { const s = localStorage.getItem('lang'); if (CODES.includes(s)) return s; } catch (e) { /* private mode */ }
    for (const l of navigator.languages || []) {
      const s = l.toLowerCase(), c = /^zh-(hant|tw|hk|mo)/.test(s) ? 'zh-hant' : s.slice(0, 2);
      if (CODES.includes(c)) return c;
    }
    return 'en';
  };
  let lang = pick();
  const ui = (k) => T.ui[lang][k] ?? T.ui.en[k];
  const htmlLang = (c) => ({ zh: 'zh-Hans', 'zh-hant': 'zh-Hant' })[c] || c;
  // guide pages exist per locale (ja/places/…); other languages use the English guide
  const guide = (path) => (T.guideLangs.includes(lang) ? `${lang}/${path}` : path);

  function regionText(key) {
    const R = REGIONS.find((r) => r.key === key), t = T.regions[key][lang] || {}, ko = lang === 'ko';
    return { name: t.name || (ko ? R.nameKo : R.nameEn), alt: ko ? R.nameEn : R.nameKo, tag: t.tag || T.regions[key].en.tag, line: t.line || (ko ? R.ko : R.en) };
  }
  function itemText(it) {
    if (lang === 'ko') return { name: it.nameKo, alt: it.nameEn, era: T.koEra[it.key] || it.era, line: it.ko };
    const t = (T.items[it.key] || {})[lang];
    return t ? { name: t.name, alt: it.nameKo, era: t.era, line: t.line } : { name: it.nameEn, alt: it.nameKo, era: it.era, line: it.en };
  }

  const langEl = document.querySelector('.lang');
  langEl.innerHTML = T.langs.map(([c, label]) => `<button type="button" data-lang="${c}" lang="${htmlLang(c)}">${label}</button>`).join('');
  langEl.addEventListener('click', (e) => {
    const c = e.target.closest('button')?.dataset.lang;
    if (!c || c === lang) return;
    lang = c;
    try { localStorage.setItem('lang', c); } catch (err) { /* private mode */ }
    const u = new URL(location.href);
    u.searchParams.set('lang', c);
    history.replaceState(null, '', u);
    track('lang_switch', { lang: c });
    applyLang();
  });

  function applyLang() {
    document.documentElement.lang = htmlLang(lang);
    document.title = ui('title');
    for (const a of document.querySelectorAll('[data-guide]')) a.setAttribute('href', guide(a.dataset.guide));
    for (const el of document.querySelectorAll('[data-i18n]')) { if (el._s) { clearInterval(el._s); el._s = 0; } el.textContent = ui(el.dataset.i18n); }
    for (const el of document.querySelectorAll('[data-i18n-html]')) el.innerHTML = ui(el.dataset.i18nHtml); // trusted local copy
    for (const b of langEl.children) b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
    buildSteps();
    buildRail();
    buildGridLabels();
    buildSeason();
    hero.name = '';
    geo = null;
  }

  // "Now in Korea" banner: the season guide for today's month (northern-hemisphere seasons)
  const SEASON = window.SEASONS.find((s) => s.months.includes(new Date().getMonth() + 1));
  function buildSeason() {
    const el = $('season-now'), [name, line] = SEASON.banner[lang] || SEASON.banner.en;
    el.href = `seasons/${SEASON.key}.html`;
    el.style.setProperty('--sc', SEASON.color);
    el.innerHTML = `<i aria-hidden="true">${esc(SEASON.icon)}</i> <b>${esc(name)}</b> <span>${esc(line)}</span> <u>${esc(ui('season_cta'))} →</u>`;
    el.hidden = false;
  }

  // ---------------------------------------------------------------------------
  // Rendering helpers
  // ---------------------------------------------------------------------------
  const renderers = {};
  const R3 = (key) => (renderers[key] ||= Heritage3D.create(key));
  const pace = Heritage3D.pace; // shared DPR cap / fps / adaptive quality (heritage3d.js)
  const DPR = pace.dpr;
  const mobile = () => innerWidth < 900;

  // W, H: CSS size, measured outside the frame loop (layout cache `geo` below, or the tile's ResizeObserver size)
  function sizeCanvas(cv, W, H) {
    const d = DPR(), w = Math.round(W * d), h = Math.round(H * d);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    return { W, H, d };
  }
  // draw `b` over `a`, revealed top-down to t (0..1), with a glowing scan line at the seam
  // a / b: [canvas, x, y] in device px; the seam runs over the whole canvas width
  function wipe(g, a, b, t) {
    const W = g.canvas.width, yy = Math.round(g.canvas.height * smooth(t));
    if (a && t < 1) { g.save(); g.beginPath(); g.rect(0, yy, W, g.canvas.height); g.clip(); g.drawImage(...a); g.restore(); }
    g.save(); g.beginPath(); g.rect(0, 0, W, yy); g.clip(); g.drawImage(...b); g.restore();
    if (t > 0 && t < 1) {
      const d = DPR(), gr = g.createLinearGradient(0, yy - 40 * d, 0, yy);
      gr.addColorStop(0, 'rgba(232,178,58,0)'); gr.addColorStop(1, 'rgba(232,178,58,0.22)');
      g.fillStyle = gr; g.fillRect(0, yy - 40 * d, W, 40 * d);
      g.fillStyle = '#e8b23a'; g.fillRect(0, yy - d, W, 1.5 * d);
    }
  }
  // cheap bloom: shrink the frame, let upscaling blur it, add it back on top (CRT glow)
  // The 8x high-quality upscale was the costliest call of a hero frame: now high quality to half size, then
  // bilinear (measured: half the time, at most 2/255 off per channel). Slow devices (pace.level > 0) skip the first step.
  const glowCv = document.createElement('canvas'), glowG = glowCv.getContext('2d');
  const midCv = document.createElement('canvas'), midG = midCv.getContext('2d');
  function bloom(g) {
    const w = Math.max(1, Math.round(g.canvas.width / 8)), h = Math.max(1, Math.round(g.canvas.height / 8));
    if (glowCv.width !== w || glowCv.height !== h) { glowCv.width = w; glowCv.height = h; } else glowG.clearRect(0, 0, w, h);
    glowG.drawImage(g.canvas, 0, 0, w, h);
    let src = glowCv;
    if (!pace.level) {
      if (midCv.width !== w * 4 || midCv.height !== h * 4) { midCv.width = w * 4; midCv.height = h * 4; } else midG.clearRect(0, 0, w * 4, h * 4);
      midG.imageSmoothingQuality = 'high';
      midG.drawImage(glowCv, 0, 0, w * 4, h * 4);
      src = midCv;
    }
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.55; g.imageSmoothingQuality = 'low';
    g.drawImage(src, 0, 0, g.canvas.width, g.canvas.height); g.restore();
  }
  const countGlyphs = (out) => { let n = 0; for (let i = 0; i < out.rgb.length; i += 3) if (out.rgb[i] | out.rgb[i + 1] | out.rgb[i + 2]) n++; return n; };

  // ---------------------------------------------------------------------------
  // Hero
  // ---------------------------------------------------------------------------
  const heroCv = $('hero-art'), heroG = heroCv.getContext('2d');
  const heroFx = Heritage3D.fx(SEASON.fx); // this season's glyphs falling through the hero
  const hero = { i: 0, prev: null, t: 1, since: 0, yawOff: 0, yawTarget: 0, name: '', visible: true, last: 0, counted: 0 };
  const heroCopy = document.querySelector('.hero-copy');
  // desktop: the model box starts right of the text column, so pill / headline / lead never sit on the glyphs
  const heroBox = (W, H) => {
    // mobile: the model ends above the season pill (the copy block's top), so its base never runs behind it
    if (mobile()) return { x: 0, y: H * 0.09, w: W, h: Math.max(H * 0.2, geo.copyTop - 12 - H * 0.09) };
    const x = Math.max(W * 0.34, geo.copyRight + 16);
    return { x, y: H * 0.08, w: W * 0.98 - x, h: H * 0.86 };
  };
  heroCv.closest('section').addEventListener('pointermove', (e) => { hero.yawTarget = (e.clientX / innerWidth - 0.5) * 0.9; });

  function drawHero(now, dt) {
    const g0 = geo || measure(), { W, H, d } = sizeCanvas(heroCv, g0.hero[0], g0.hero[1]), box = heroBox(W, H);
    const bw = Math.round(box.w * d), bh = Math.round(box.h * d), cell = (mobile() ? 3.6 : 5) * d * pace.cell;
    if (!reduced && now - hero.since > 7) { hero.prev = HERO_KEYS[hero.i]; hero.i = (hero.i + 1) % HERO_KEYS.length; hero.t = 0; hero.since = now; }
    hero.yawOff += (hero.yawTarget - hero.yawOff) * Math.min(1, dt * 3);
    const yaw = 0.6 + (reduced ? 0 : now * SPIN) + hero.yawOff;
    const key = HERO_KEYS[hero.i];
    const outB = R3(key).frame(bw, bh, cell, yaw), b = outB.canvas;
    heroG.clearRect(0, 0, heroCv.width, heroCv.height);
    let a = null;
    if (hero.t < 1) {
      hero.t = Math.min(1, hero.t + dt / 1.1);
      // the outgoing model keeps its own canvas; copy before the next frame overwrites anything
      a = R3(hero.prev).frame(bw, bh, cell, yaw).canvas;
    }
    const at = [Math.round(box.x * d), Math.round(box.y * d)];
    heroFx.step(reduced ? 0 : dt, heroCv.width, heroCv.height);
    heroFx.draw(heroG, false, d);
    wipe(heroG, a && [a, ...at], [b, ...at], hero.t);
    heroFx.draw(heroG, true, d);
    bloom(heroG);
    if (hero.name !== key) {
      hero.name = key;
      const it = byKey[key];
      $('live-name').textContent = `${itemText(it).name} · ${lang === 'ko' ? it.nameEn : it.nameKo}`;
    }
    if (now - hero.counted > 0.5) { hero.counted = now; $('live-count').textContent = countGlyphs(outB).toLocaleString('en-US'); }
  }

  // ---------------------------------------------------------------------------
  // Story
  // ---------------------------------------------------------------------------
  const STEPS = [{ type: 'intro' }];
  ROUTE.forEach((key, n) => {
    STEPS.push({ type: 'region', key, n });
    T.featured[key].forEach((k, j) => STEPS.push({ type: 'item', key: k, region: key, n, j }));
  });
  const stepsEl = $('steps'), storyCv = $('story-art'), storyG = storyCv.getContext('2d');
  const story = { cur: -1, prog: 0, prevKey: null, t: 1, e: 0, focus: null, visible: false, last: 0, labels: [] };

  function buildSteps() {
    const n2 = (v) => String(v).padStart(2, '0');
    stepsEl.innerHTML = STEPS.map((s, i) => {
      if (s.type === 'intro') {
        return `<article class="step intro" data-i="${i}"><div class="card">
          <p class="eyebrow">${esc(ui('intro_kicker'))}</p><h2>${ui('intro_title')}</h2><p class="lead">${esc(ui('intro_body'))}</p></div></article>`;
      }
      const c = regionColor(s.region || s.key);
      if (s.type === 'region') {
        const r = regionText(s.key);
        return `<article class="step region" id="ch-${s.key}" data-i="${i}" style="--c:${c}"><div class="card">
          <p class="eyebrow">${esc(ui('chapter').replace('{n}', n2(s.n + 1)))}</p>
          <h2>${esc(r.name)} <span class="alt" lang="${lang === 'ko' ? 'en' : 'ko'}">${esc(r.alt)}</span></h2>
          <p class="tag">${esc(r.tag)}</p><p>${esc(r.line)}</p>
          <a class="link" href="${guide(`regions/${s.key}.html`)}" data-track="region_guide_click" data-key="${s.key}">${esc(ui('region_guide').replace('{n}', ITEMS.filter((it) => it.region === s.key).length))} →</a>
          <a class="link" href="heritage.html#${s.key}" data-track="region_atlas_click">${esc(ui('nav_atlas'))} →</a></div></article>`;
      }
      const it = byKey[s.key], t = itemText(it), r = regionText(s.region);
      return `<article class="step item" data-i="${i}" style="--c:${c}"><div class="card">
        <p class="eyebrow">${esc(r.name)} · ${n2(s.j + 1)}/03${it.unesco ? ` <span class="badge">${esc(ui('unesco'))}</span>` : ''}</p>
        <h3>${esc(t.name)}</h3><p class="alt" lang="${lang === 'ko' ? 'en' : 'ko'}">${esc(t.alt)}</p>
        <p class="era">${esc(t.era)}</p><p>${esc(t.line)}</p>
        <a class="link" href="${guide(`places/${it.key}.html`)}" data-track="place_guide_click" data-key="${it.key}">${esc(ui('guide'))} →</a>
        <a class="link" href="${esc(it.url)}" target="_blank" rel="noopener" data-track="visitkorea_link_click" data-key="${it.key}">VisitKorea ↗</a></div></article>`;
    }).join('');
    story.cur = -1;
  }

  const railEl = $('rail');
  function buildRail() {
    railEl.innerHTML = ROUTE.map((k, n) => `<li><a href="#ch-${k}" style="--c:${regionColor(k)}"><b>${String(n + 1).padStart(2, '0')}</b><span>${esc(regionText(k).name)}</span></a></li>`).join('');
  }
  // labels on the overview map, placed over each raised region
  const labelsEl = document.createElement('div');
  labelsEl.className = 'maplabels';
  labelsEl.setAttribute('aria-hidden', 'true');
  storyCv.parentNode.appendChild(labelsEl);

  function updateStory() {
    const vh = innerHeight, els = stepsEl.children;
    // the active step is the one whose card is nearest the middle of the screen; on mobile cards dock at the
    // bottom (korea.css), so it is the last card that has risen into view and the model above it stays clear
    let cur = 0, best = Infinity;
    for (let i = 0; i < els.length; i++) {
      const c = els[i].firstElementChild.getBoundingClientRect(), dd = Math.abs((c.top + c.bottom) / 2 - vh / 2);
      if (mobile() ? c.top < vh * 0.88 : dd < best) { best = dd; cur = i; }
    }
    const r = els[cur].getBoundingClientRect();
    story.prog = clamp((vh - r.top) / (r.height + vh), 0, 1);
    const sr = stepsEl.getBoundingClientRect();
    $('progress-bar').style.transform = `scaleX(${clamp((vh * 0.55 - sr.top) / sr.height, 0, 1)})`;
    if (cur === story.cur) return;
    const prev = STEPS[story.cur], s = STEPS[cur];
    const keyOf = (st) => (st && st.type === 'item' ? st.key : 'korea');
    if (prev && keyOf(prev) !== keyOf(s)) { story.prevKey = keyOf(prev); story.t = reduced ? 1 : 0; if (keyOf(s) === 'korea') story.e = 0.3; }
    story.cur = cur;
    geo = null; // the docked card (mobile) is a different height
    for (let i = 0; i < els.length; i++) els[i].classList.toggle('on', i === cur);
    const reg = s.region || (s.type === 'region' ? s.key : null);
    if (reg) story.focus = reg;
    document.querySelector('.story').style.setProperty('--c', reg ? regionColor(reg) : '#e8b23a');
    for (const a of railEl.querySelectorAll('a')) a.toggleAttribute('aria-current', a.hash === `#ch-${reg}`);
    if (s.type === 'region') track('chapter_view', { region: s.key });
  }

  function drawStory(now, dt) {
    const g0 = geo || measure(), { W, H, d } = sizeCanvas(storyCv, g0.story[0], g0.story[1]), m = mobile();
    const s = STEPS[Math.max(0, story.cur)];
    // items sit in a box beside the card; the map gets a bigger box that runs off screen when zoomed
    // on mobile the chapter rail is a row under the header: items start below it
    const top = m ? g0.railBottom + 12 : 0;
    // desktop: the item box ends left of the chapter rail, so wide models never run under it
    // mobile: the item fills the space between the rail and the top of the docked card
    const dock = m ? H - g0.card - H * 0.05 - 12 : 0;
    const ibox = m ? { x: 0, y: top, w: W, h: Math.max(H * 0.25, dock - top) } : { x: W * 0.32, y: H * 0.06, w: Math.min(W * 0.58, g0.railLeft - 16 - W * 0.32), h: H * 0.9 };
    // the map starts below the rail too (overview labels sit above each region, so leave them room)
    const mbox = m ? { x: -8, y: top + 18, w: W + 16, h: H * 0.62 - top - 18 } : { x: W * 0.14, y: H * 0.07, w: W * 0.86, h: H * 0.92 };
    const px = (b) => [Math.round(b.w * d), Math.round(b.h * d)], cell = (m ? 3.4 : 4.6) * d * pace.cell;
    const [ibw, ibh] = px(ibox), [mbw, mbh] = px(mbox), box = mbox;
    const isMap = s.type !== 'item';
    const eTarget = s.type === 'region' ? 1 : 0;
    story.e = reduced ? eTarget : clamp(story.e + Math.sign(eTarget - story.e) * dt / 0.9, Math.min(story.e, eTarget), Math.max(story.e, eTarget));
    // scrolling through a step turns the model: scroll-driven rotation on top of the slow spin
    const yawItem = 0.7 + (reduced ? 0 : now * SPIN * 0.6) + story.prog * 1.8;
    const yawMap = reduced ? 0 : 0.17 * (1 - 0.7 * story.e) * Math.sin(now * 0.35) + (story.prog - 0.5) * 0.25;
    const g = mapR.regions[story.focus || 'seoul'];
    const fit = Math.min(ibox.w, ibox.h) * (m ? 0.22 : 0.16) * d;
    // zoom target: the middle of the item box
    const view = { at: g.at, r: g.r, e: smooth(story.e), fit, sx: (ibox.x + ibox.w / 2 - mbox.x) * d, sy: (ibox.y + ibox.h / 2 - mbox.y) * d, dim: 0.85 };
    const frameOf = (key) => (key === 'korea'
      ? [mapR.frame(mbw, mbh, cell, yawMap, view).canvas, Math.round(mbox.x * d), Math.round(mbox.y * d)]
      : [R3(key).frame(ibw, ibh, cell, yawItem).canvas, Math.round(ibox.x * d), Math.round(ibox.y * d)]);
    storyG.clearRect(0, 0, storyCv.width, storyCv.height);
    const curKey = isMap ? 'korea' : s.key;
    let a = null;
    if (story.t < 1) { story.t = Math.min(1, story.t + dt / 0.9); if (story.prevKey !== curKey) a = frameOf(story.prevKey); }
    wipe(storyG, a, frameOf(curKey), story.t);
    bloom(storyG);
    // overview labels
    const la = s.type === 'intro' && story.t >= 1 ? 1 - smooth(story.e) : 0;
    labelsEl.style.opacity = String(la);
    if (la > 0) {
      if (!labelsEl.children.length) labelsEl.innerHTML = ROUTE.map(() => '<span></span>').join('');
      ROUTE.forEach((k, n) => {
        // label: 'below' (data/heritage.js) hangs it under the plateau, as on heritage.html; 'left' (Suwon) also goes
        // below here, because the stage clips labels left of the map and this map is drawn larger
        const below = !!REGIONS.find((r) => r.key === k).label, g = mapR.regions[k];
        const [px, py] = mapR.project(below ? g.foot : g.at), el = labelsEl.children[n];
        el.textContent = `${String(n + 1).padStart(2, '0')} ${regionText(k).name}`;
        el.style.setProperty('--c', regionColor(k));
        el.style.transform = `translate(${box.x + px / d}px, ${box.y + py / d}px) translate(-50%, ${below ? '30%' : '-140%'})`;
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Collection grid: each tile renders one still frame when it scrolls into view, spins on hover
  // ---------------------------------------------------------------------------
  const gridEl = $('grid');
  const ORDER = ROUTE.flatMap((k) => ITEMS.filter((it) => it.region === k));
  gridEl.innerHTML = ORDER.map((it) => `<li><a class="tile" href="places/${it.key}.html" style="--c:${regionColor(it.region)}" data-key="${it.key}" data-track="place_tile_click">
    <canvas aria-hidden="true"></canvas><span class="t-name"></span><span class="t-alt"></span></a></li>`).join('');
  const tiles = [...gridEl.querySelectorAll('.tile')].map((el) => ({ el, cv: el.querySelector('canvas'), key: el.dataset.key, drawn: false, spin: false, yaw: 0.7 }));
  function buildGridLabels() {
    for (const t of tiles) {
      const it = byKey[t.key], x = itemText(it);
      t.el.querySelector('.t-name').textContent = x.name;
      t.el.querySelector('.t-alt').textContent = `${x.alt} · ${regionText(it.region).name}`;
      t.el.setAttribute('aria-label', `${x.name} (${x.alt}), ${regionText(it.region).name}`);
      t.el.setAttribute('href', guide(`places/${t.key}.html`));
    }
  }
  function drawTile(t) {
    if (!t.W) { const r = t.cv.getBoundingClientRect(); t.W = r.width; t.H = r.height; } // before its first ResizeObserver callback
    const { d } = sizeCanvas(t.cv, t.W, t.H), g = t.cv.getContext('2d');
    const out = R3(t.key).frame(t.cv.width, t.cv.height, 3.2 * d * pace.cell, t.yaw);
    g.clearRect(0, 0, t.cv.width, t.cv.height);
    g.drawImage(out.canvas, 0, 0);
    t.drawn = true;
  }
  // render a few tiles per frame so scrolling into the grid never stalls
  const queue = [];
  const tileIO = new IntersectionObserver((ents) => {
    for (const e of ents) { const t = tiles.find((x) => x.el === e.target); if (e.isIntersecting && !t.drawn && !queue.includes(t)) queue.push(t); }
  }, { rootMargin: '300px' });
  for (const t of tiles) {
    tileIO.observe(t.el);
    const on = () => { if (!reduced) t.spin = true; };
    const off = () => { t.spin = false; };
    t.el.addEventListener('pointerenter', on); t.el.addEventListener('pointerleave', off);
    t.el.addEventListener('focus', on); t.el.addEventListener('blur', off);
  }

  // ---------------------------------------------------------------------------
  // Micro-interactions, share, analytics
  // ---------------------------------------------------------------------------
  const GL = '#%@*+=-:./\\|';
  function scramble(el) {
    if (reduced || el._s) return;
    const final = el.textContent;
    let f = 0;
    el._s = setInterval(() => {
      f++;
      el.textContent = [...final].map((c, i) => (/[A-Za-z]/.test(c) && i >= (f / 8) * final.length ? GL[(Math.random() * GL.length) | 0] : c)).join('');
      if (f >= 8) { clearInterval(el._s); el._s = 0; el.textContent = final; }
    }, 32);
  }
  document.addEventListener('pointerover', (e) => {
    const b = e.target.closest('.btn, .bar-nav a, .rail a');
    if (b && !b.contains(e.relatedTarget)) scramble(b.querySelector('[data-i18n]') || b.querySelector('span') || b);
  });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-track]');
    if (a) track(a.dataset.track, { key: a.dataset.key, lang });
  });
  // share.js: utm_source=share&utm_medium=<native|copy>; ?lang= and #hash are kept
  const shareData = () => ({ title: 'Korea, drawn in text', url: shareLink(location.href, 'native') });
  async function copy() {
    const url = shareLink(location.href, 'copy');
    try { await navigator.clipboard.writeText(url); $('copied').textContent = ui('copied'); } catch (e) { $('copied').textContent = url; }
    setTimeout(() => { $('copied').textContent = ''; }, 2500);
  }
  $('copy').addEventListener('click', copy);
  $('share').addEventListener('click', async () => {
    if (navigator.share) { try { await navigator.share(shareData()); } catch (e) { /* dismissed */ } } else copy();
  });

  // sponsor slots stay hidden at launch; ?sponsor=1 shows them for sales demos
  if (new URLSearchParams(location.search).get('sponsor') === '1') document.querySelectorAll('[data-sponsor]').forEach((el) => { el.hidden = false; });

  const bar = document.querySelector('.bar');
  const heroSec = heroCv.closest('section');
  function onScroll() {
    if (story.visible) updateStory(); // reads layout first, then the writes below
    bar.classList.toggle('solid', scrollY > 40);
    heroSec.style.setProperty('--hp', String(clamp(scrollY / innerHeight, 0, 1)));
  }
  addEventListener('scroll', onScroll, { passive: true });
  new IntersectionObserver((ents) => { for (const e of ents) (e.target === heroSec ? hero : story).visible = e.isIntersecting; })
    .observe(heroSec);
  new IntersectionObserver((ents) => { for (const e of ents) { story.visible = e.isIntersecting; if (e.isIntersecting) updateStory(); } })
    .observe(stepsEl.parentNode);

  // ---------------------------------------------------------------------------
  // Layout cache: everything the frame loop needs from layout, read once and dropped on resize / language /
  // step change, or when a ResizeObserver sees a box change (web fonts, the docked card)
  // ---------------------------------------------------------------------------
  let geo = null;
  function measure() {
    const hr = heroCv.getBoundingClientRect(), sr = storyCv.getBoundingClientRect(), rp = railEl.parentElement;
    return (geo = {
      hero: [hr.width, hr.height], story: [sr.width, sr.height],
      copyTop: heroCopy.offsetTop, copyRight: heroCopy.getBoundingClientRect().right,
      railBottom: rp.offsetTop + rp.offsetHeight, railLeft: railEl.getBoundingClientRect().left,
      card: stepsEl.children[Math.max(0, story.cur)].firstElementChild.offsetHeight,
    });
  }
  const tileOf = new Map(tiles.map((t) => [t.cv, t]));
  const ro = new ResizeObserver((ents) => {
    geo = null;
    for (const e of ents) { const t = tileOf.get(e.target); if (t) { t.W = e.contentRect.width; t.H = e.contentRect.height; } }
  });
  for (const el of [heroCv, storyCv, heroCopy, railEl, stepsEl, ...tileOf.keys()]) ro.observe(el);

  // ---------------------------------------------------------------------------
  // Loop: each live canvas redraws at most pace.fps times a second (30 unless the device is slow), only while on screen
  // ---------------------------------------------------------------------------
  let lastT = performance.now() / 1000;
  function frame(ms) {
    requestAnimationFrame(frame);
    if (!pace.tick(ms)) return;
    const now = ms / 1000, dt = Math.min(0.1, now - lastT), step = 1 / pace.fps;
    lastT = now;
    if (hero.visible && (now - hero.last > step)) { drawHero(now, now - hero.last > 1 ? 0 : now - hero.last); hero.last = now; pace.drew(); }
    if (story.visible && story.cur >= 0 && now - story.last > step) { drawStory(now, now - story.last > 1 ? 0 : now - story.last); story.last = now; pace.drew(); }
    for (const t of tiles) if (t.spin) { t.yaw += dt * 0.9; drawTile(t); pace.drew(); }
    for (let k = 0; k < 2 && queue.length; k++) drawTile(queue.shift()); // one-off first frames (mesh build) are not judged by pace
  }

  applyLang();
  onScroll();
  addEventListener('resize', () => { geo = null; for (const t of tiles) t.drawn = false; for (const t of tiles) if (t.el.getBoundingClientRect().top < innerHeight + 300) queue.push(t); hero.last = story.last = 0; });
  requestAnimationFrame(frame);
})();
