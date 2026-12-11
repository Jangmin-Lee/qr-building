// Home page: the travel-guide front door. The sections are static HTML from scripts/build-pages.js; this file
// draws the one live 3D ASCII model in the hero (it cycles through a few icons with a scan-line wipe),
// translates the page for ?lang= (data/i18n.js) and keeps the current-season cue in step with today's date.
(() => {
  'use strict';

  const ITEMS = window.HERITAGE, REGIONS = window.REGIONS, T = window.I18N;
  const HERO_KEYS = ['gyeongbokgung', 'bulguksa', 'dolhareubang', 'gwangan', 'moonjar'];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SPIN = 0.24; // rad/s
  const $ = (id) => document.getElementById(id);
  const byKey = Object.fromEntries(ITEMS.map((it) => [it.key, it]));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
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
    return { name: t.name || (ko ? R.nameKo : R.nameEn), tag: t.tag || T.regions[key].en.tag };
  }
  const itemName = (it) => (lang === 'ko' ? it.nameKo : ((T.items[it.key] || {})[lang] || {}).name || it.nameEn);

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

  // "Now in Korea" banner + the "Now" season card: today's month (northern-hemisphere seasons)
  const SEASON = window.SEASONS.find((s) => s.months.includes(new Date().getMonth() + 1));
  const monthFmt = () => new Intl.DateTimeFormat(htmlLang(lang), { month: 'short' });

  function applyLang() {
    const fill = (el, s) => s.replace('{n}', el.dataset.n).replace('{region}', el.dataset.r ? regionText(el.dataset.r).name : '');
    document.documentElement.lang = htmlLang(lang);
    document.title = ui('title');
    for (const a of document.querySelectorAll('[data-guide]')) a.setAttribute('href', guide(a.dataset.guide));
    for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = fill(el, ui(el.dataset.i18n));
    for (const el of document.querySelectorAll('[data-i18n-html]')) el.innerHTML = ui(el.dataset.i18nHtml); // trusted local copy
    for (const el of document.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', ui(el.dataset.i18nAria));
    langEl.setAttribute('aria-label', ui('lang_label'));
    for (const el of document.querySelectorAll('[data-rn]')) el.textContent = regionText(el.dataset.rn).name;
    for (const el of document.querySelectorAll('[data-rt]')) el.textContent = regionText(el.dataset.rt).tag;
    for (const el of document.querySelectorAll('[data-in]')) el.textContent = itemName(byKey[el.dataset.in]);
    const fmt = monthFmt();
    for (const s of window.SEASONS) {
      const [name, line] = s.banner[lang] || s.banner.en, card = document.querySelector(`[data-season="${s.key}"]`);
      if (!card) continue;
      card.querySelector('[data-sn]').textContent = name;
      card.querySelector('[data-sl]').textContent = line;
      const m = s.months;
      card.querySelector('[data-months]').textContent = `${fmt.format(new Date(2000, m[0] - 1, 1))} – ${fmt.format(new Date(2000, m[m.length - 1] - 1, 1))}`;
      card.classList.toggle('now', s === SEASON);
    }
    // card images: alt text names what the card names
    for (const img of document.querySelectorAll('.card img')) img.alt = ui('img_alt').replace('{name}', img.parentNode.querySelector('b').textContent);
    for (const b of langEl.children) b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
    for (const o of fMonth.options) o.textContent = new Intl.DateTimeFormat(htmlLang(lang), { month: 'long' }).format(new Date(2000, o.value - 1, 1));
    buildFinder();
    buildRecent();
    buildSeason();
    hero.name = '';
    hero.last = 0;
  }

  // ---------------------------------------------------------------------------
  // Trip finder: "I'm visiting [region] in [month]" -> window.tripPicks (data/seasons.js), the same ranking the
  // build stamps for Seoul + the build month. Markup matches pickCard() in scripts/build-pages.js.
  // ---------------------------------------------------------------------------
  const fForm = document.querySelector('.finder-form'), fRegion = $('f-region'), fMonth = $('f-month'), fFull = $('f-full');
  const fOut = $('finder-out'), COLORS = Object.fromEntries([...document.querySelectorAll('.card[data-track="region_guide_click"]')].map((a) => [a.dataset.key, a.style.getPropertyValue('--c')]));
  // a fresh visit starts at this month; a month the browser restored (back button) is kept
  if (fMonth.selectedOptions[0].defaultSelected) fMonth.value = String(new Date().getMonth() + 1);
  $('f-go').hidden = true; // results update on change; the full-guide link replaces the no-JS submit (a form of selects has no implicit submit)
  // ♡ save: same markup as saveMini() in build-pages.js; mylist.js wires it up (window.myListSync)
  const pickCard = ({ it, why }, i) => `<li class="has-save"><button type="button" class="save-mini" data-save="${it.key}" aria-pressed="false" aria-label="${esc(`Save ${itemName(it)} to My list`)}" hidden><span aria-hidden="true">♡</span></button><a class="card pick" href="${guide(`places/${it.key}.html`)}" data-guide="places/${it.key}.html" data-track="trip_pick_click" data-key="${it.key}" data-rank="${i + 1}">
          <img src="og/${it.key}.jpg" width="1200" height="630" loading="lazy" decoding="async" alt="${esc(ui('img_alt').replace('{name}', itemName(it)))}">
          <span class="cbody">${why ? `<span class="kick">${esc(ui(why === 'season' ? 'why_season' : 'unesco'))}</span>` : ''}<b data-in="${it.key}">${esc(itemName(it))}</b> <span class="ko" lang="ko">${esc(it.nameKo)}</span>
          <span class="go">${esc(ui('open_guide'))} <span aria-hidden="true">→</span></span></span></a></li>`;
  function buildFinder() {
    const r = fRegion.value;
    fForm.classList.toggle('allyear', !window.hasSeasonPicks(ITEMS, window.SEASONS, r)); // CSS swaps the month for the note
    fOut.style.setProperty('--c', COLORS[r]);
    fOut.querySelector('ul').innerHTML = window.tripPicks(ITEMS, window.SEASONS, r, +fMonth.value).map(pickCard).join('');
    fFull.dataset.guide = `regions/${r}.html`;
    fFull.href = guide(fFull.dataset.guide);
    fFull.dataset.key = r;
    fFull.firstElementChild.textContent = ui('finder_full').replace('{region}', regionText(r).name);
    if (window.myListSync) window.myListSync();
  }
  fForm.addEventListener('change', () => { buildFinder(); track('trip_finder_switch', { region: fRegion.value, month: +fMonth.value, lang }); });

  // Recently viewed (written by site.js on place pages, this device only)
  const recentEl = $('recent');
  function buildRecent() {
    let list = [];
    try { list = JSON.parse(localStorage.getItem('recentPlaces')) || []; } catch (e) { /* private mode / bad JSON */ }
    list = (Array.isArray(list) ? list : []).filter((r) => r && byKey[r.k]).slice(0, 6);
    recentEl.querySelector('ul').innerHTML = list.map((r) => `<li><a href="${guide(`places/${r.k}.html`)}" data-guide="places/${r.k}.html" data-track="recent_place_click" data-key="${r.k}">${esc(itemName(byKey[r.k]))} <span aria-hidden="true">→</span></a></li>`).join('');
    recentEl.hidden = !list.length;
  }
  recentEl.querySelector('.recent-clear').addEventListener('click', () => {
    try { localStorage.removeItem('recentPlaces'); } catch (e) { /* private mode */ }
    buildRecent();
    fRegion.focus(); // the row is gone: keep keyboard focus nearby
  });

  function buildSeason() {
    const el = $('season-now'), [name, line] = SEASON.banner[lang] || SEASON.banner.en;
    el.href = `seasons/${SEASON.key}.html`;
    el.style.setProperty('--sc', SEASON.color);
    el.innerHTML = `<i aria-hidden="true">${esc(SEASON.icon)}</i> <b>${esc(name)}</b> <span>${esc(line)}</span> <u>${esc(ui('season_cta'))} →</u>`;
  }

  // ---------------------------------------------------------------------------
  // Hero: one live model
  // ---------------------------------------------------------------------------
  const renderers = {};
  const R3 = (key) => (renderers[key] ||= Heritage3D.create(key));
  const pace = Heritage3D.pace; // shared DPR cap / fps / adaptive quality (heritage3d.js)
  const DPR = pace.dpr;
  const mobile = () => innerWidth < 900;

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
  // high quality to half size, then bilinear; slow devices (pace.level > 0) skip the first step.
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

  const heroCv = $('hero-art'), heroG = heroCv.getContext('2d'), heroSec = heroCv.closest('section');
  const heroCopy = document.querySelector('.hero-copy'), liveEl = $('live-name');
  const hero = { i: 0, prev: null, t: 1, since: 0, yawOff: 0, yawTarget: 0, name: '', visible: true, last: 0 };
  // layout cache, dropped on resize / language change (ResizeObserver)
  let geo = null;
  // mobile: the model name sits above the copy, so the model ends above it
  const measure = () => {
    const hr = heroCv.getBoundingClientRect();
    return (geo = { W: hr.width, H: hr.height, copyTop: mobile() ? liveEl.offsetTop : heroCopy.offsetTop, copyRight: heroCopy.getBoundingClientRect().right });
  };
  // desktop: the model box starts right of the text column; mobile: it ends above the copy block
  const heroBox = (W, H) => {
    if (mobile()) return { x: 0, y: H * 0.09, w: W, h: Math.max(H * 0.2, geo.copyTop - 12 - H * 0.09) };
    const x = Math.max(W * 0.34, geo.copyRight + 16);
    return { x, y: H * 0.1, w: W * 0.98 - x, h: H * 0.8 };
  };
  if (!reduced) heroSec.addEventListener('pointermove', (e) => { hero.yawTarget = (e.clientX / innerWidth - 0.5) * 0.9; });

  function drawHero(now, dt) {
    const g0 = geo || measure(), d = DPR(), cw = Math.round(g0.W * d), ch = Math.round(g0.H * d);
    if (heroCv.width !== cw || heroCv.height !== ch) { heroCv.width = cw; heroCv.height = ch; }
    const box = heroBox(g0.W, g0.H), bw = Math.round(box.w * d), bh = Math.round(box.h * d), cell = (mobile() ? 3.6 : 5) * d * pace.cell;
    if (!reduced && now - hero.since > 7) { hero.prev = HERO_KEYS[hero.i]; hero.i = (hero.i + 1) % HERO_KEYS.length; hero.t = 0; hero.since = now; }
    hero.yawOff += (hero.yawTarget - hero.yawOff) * Math.min(1, dt * 3);
    const yaw = 0.6 + (reduced ? 0 : now * SPIN) + hero.yawOff;
    const key = HERO_KEYS[hero.i];
    const b = R3(key).frame(bw, bh, cell, yaw).canvas;
    heroG.clearRect(0, 0, cw, ch);
    let a = null;
    if (hero.t < 1) {
      hero.t = Math.min(1, hero.t + dt / 1.1);
      a = R3(hero.prev).frame(bw, bh, cell, yaw).canvas; // the outgoing model keeps its own canvas
    }
    const at = [Math.round(box.x * d), Math.round(box.y * d)];
    wipe(heroG, a && [a, ...at], [b, ...at], hero.t);
    bloom(heroG);
    if (hero.name !== key) {
      hero.name = key;
      const it = byKey[key];
      liveEl.dataset.guide = `places/${key}.html`;
      liveEl.href = guide(liveEl.dataset.guide);
      liveEl.innerHTML = `${esc(itemName(it))} <span lang="${lang === 'ko' ? 'en' : 'ko'}">${esc(lang === 'ko' ? it.nameEn : it.nameKo)}</span> <span aria-hidden="true">→</span>`;
    }
  }

  // ---------------------------------------------------------------------------
  // Analytics, header
  // ---------------------------------------------------------------------------
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-track]:not([data-share])'); // share.js sends page_share
    if (a) track(a.dataset.track, { key: a.dataset.key, lang, ...(a.dataset.rank && { rank: +a.dataset.rank }) });
  });
  const bar = document.querySelector('.bar');
  addEventListener('scroll', () => bar.classList.toggle('solid', scrollY > 40), { passive: true });
  new IntersectionObserver((ents) => { for (const e of ents) hero.visible = e.isIntersecting; }).observe(heroSec);
  new ResizeObserver(() => { geo = null; hero.last = 0; }).observe(heroCopy);
  addEventListener('resize', () => { geo = null; hero.last = 0; });

  // ---------------------------------------------------------------------------
  // Loop: at most pace.fps frames a second, only while the hero is on screen;
  // reduced motion: one still frame, redrawn only after a resize or language change
  // ---------------------------------------------------------------------------
  function frame(ms) {
    requestAnimationFrame(frame);
    if (!hero.visible || (reduced && hero.last) || !pace.tick(ms)) return;
    const now = ms / 1000;
    if (now - hero.last > 1 / pace.fps) { drawHero(now, now - hero.last > 1 ? 0 : now - hero.last); hero.last = now; pace.drew(); }
  }

  applyLang();
  bar.classList.toggle('solid', scrollY > 40);
  requestAnimationFrame(frame);
})();
