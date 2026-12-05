// Korea in ASCII Live (kiosk.html): full-screen attract loop for lobby / arrival-hall screens.
// Cycles 3D ASCII models with a bilingual title and a QR code to the place's guide page; a tap opens a place card.
// Config: ?region=<key>&lang=en|ja|zh|th (default: rotate)&orientation=portrait|landscape (default: screen)&interval=<s>&brand=<venue>
// Everything it needs is in the page's own scripts, so after load it makes no network requests.
(() => {
  'use strict';
  const LANGS = ['en', 'ja', 'zh', 'th'];
  const LANG_NAME = { en: 'EN', ja: '日本語', zh: '中文', th: 'ไทย' };
  // shortcut: ja/zh/th kiosk strings have had no native review; check them before a venue goes live
  const UI = {
    en: { scan: 'Scan to read the guide on your phone', hint: 'Touch the screen to explore', prev: 'Previous', next: 'Next', close: 'Close' },
    ja: { scan: 'スマートフォンで\u200bスキャンして\u200bガイドを読む', hint: '画面にタッチして詳しく見る', prev: '前へ', next: '次へ', close: '閉じる' },
    zh: { scan: '用手机扫码\u200b阅读导览', hint: '触摸屏幕了解更多', prev: '上一个', next: '下一个', close: '关闭' },
    th: { scan: 'สแกนเพื่ออ่านคู่มือบนโทรศัพท์ของคุณ', hint: 'แตะหน้าจอเพื่อดูเพิ่มเติม', prev: 'ก่อนหน้า', next: 'ถัดไป', close: 'ปิด' },
  };

  // URL params -> settings; anything unknown falls back to a safe default
  function config(search, regionKeys) {
    const q = new URLSearchParams(search);
    const n = parseFloat(q.get('interval'));
    const brand = (q.get('brand') || '').trim().slice(0, 40);
    return {
      region: regionKeys.includes(q.get('region')) ? q.get('region') : null,
      lang: LANGS.includes(q.get('lang')) ? q.get('lang') : null, // null: rotate EN → 日本語 → 中文 → ไทย
      orientation: ['portrait', 'landscape'].includes(q.get('orientation')) ? q.get('orientation') : 'auto',
      interval: Number.isFinite(n) ? Math.min(120, Math.max(6, n)) : 12,
      brand: /_TODO/.test(brand) ? '' : brand, // an unsold placeholder name never reaches the screen
    };
  }
  // a region's places (4-10), or the featured ones (they have JA/ZH names) across all regions
  const playlist = (cfg, items, i18n) => (cfg.region
    ? items.filter((it) => it.region === cfg.region)
    : Object.values(i18n.featured).flat().map((k) => items.find((it) => it.key === k)));
  // text for one place in one language; *Lang says which language the string really is (fallback is English)
  function text(it, lang, regions, i18n) {
    const tr = (i18n.items[it.key] || {})[lang] || {}, r = regions.find((x) => x.key === it.region), rt = (i18n.regions[it.region] || {})[lang] || {};
    const rEn = (i18n.regions[it.region] || {}).en || {};
    return {
      name: tr.name || it.nameEn, nameLang: tr.name ? lang : 'en',
      line: tr.line || it.en, lineLang: tr.line ? lang : 'en',
      era: tr.era || it.era,
      region: `${rt.name || r.nameEn} · ${rt.tag || rEn.tag || ''}`, regionLang: rt.tag ? lang : 'en',
    };
  }
  const guideUrl = (site, key) => `${site.replace(/\/$/, '')}/places/${key}.html?utm_source=kiosk&utm_medium=qr`;
  window.Kiosk = { config, playlist, text, guideUrl, LANGS, UI };
  if (typeof document === 'undefined') return; // loaded by scripts/build-pages.js for its self-checks

  const cfg = config(location.search, window.REGIONS.map((r) => r.key));
  const list = playlist(cfg, window.HERITAGE, window.I18N);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const IDLE = 60; // s without a touch before the card closes and the loop resumes
  const $ = (id) => document.getElementById(id);
  const kiosk = $('kiosk'), card = $('card');
  qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];

  let idx = 0, n = 0, langNow = cfg.lang || 'en', t0 = performance.now(), lastInput = 0, swapping = false;
  const renderers = {};
  const R3 = (key) => (renderers[key] ||= Heritage3D.create(key));

  if (cfg.brand) { $('brand').textContent = cfg.brand; $('brand').hidden = false; }
  const orient = () => {
    const o = cfg.orientation === 'auto' ? (innerHeight > innerWidth ? 'portrait' : 'landscape') : cfg.orientation;
    document.body.dataset.orientation = o;
  };
  orient();
  addEventListener('resize', orient);

  function drawQR(cv, url) {
    const q = qrcode(0, 'M');
    q.addData(url, 'Byte');
    q.make();
    const m = q.getModuleCount(), quiet = 3, size = Math.round(cv.clientWidth * dpr) || 400;
    cv.width = cv.height = size;
    const g = cv.getContext('2d'), u = size / (m + quiet * 2);
    g.fillStyle = '#fff'; g.fillRect(0, 0, size, size); // dark on light: what every phone camera reads best
    g.fillStyle = '#05060a';
    for (let r = 0; r < m; r++) for (let c = 0; c < m; c++) if (q.isDark(r, c)) g.fillRect(Math.floor((c + quiet) * u), Math.floor((r + quiet) * u), Math.ceil(u), Math.ceil(u));
    cv.setAttribute('aria-label', `QR code to ${url}`);
  }

  function fill(prefix, it, lang) {
    document.body.dataset.region = it.region;
    const t = text(it, lang, window.REGIONS, window.I18N), set = (id, s, l) => { const el = $(prefix + id); el.textContent = s; if (l) el.lang = l; };
    set('region', t.region, t.regionLang);
    set('name', t.name, t.nameLang);
    $(prefix + 'name').classList.toggle('long', t.name.length > 20);
    set('nameko', it.nameKo);
    set('line', t.line, t.lineLang);
    set('meta', `${t.era} · ${it.place}${it.unesco ? ' · UNESCO' : ''}`);
    set('scan', UI[lang].scan, lang);
    drawQR($(prefix + (prefix ? 'qrc' : 'qr')), guideUrl(window.SITE_URL, it.key));
  }

  function show() {
    const it = list[idx];
    langNow = cfg.lang || LANGS[n % LANGS.length];
    fill('', it, langNow);
    $('hint').textContent = UI[langNow].hint; $('hint').lang = langNow;
    $('count').textContent = `${String(idx + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`;
    $('model').setAttribute('aria-label', `Rotating 3D ASCII model of ${it.nameEn}`);
    t0 = performance.now();
  }
  function advance(step) {
    if (swapping) return;
    swapping = true;
    kiosk.classList.add('swap');
    setTimeout(() => {
      kiosk.classList.remove('swap');
      swapping = false;
      if (card.open) return; // visitor tapped during the swap: keep the card's place and language
      idx = (idx + step + list.length) % list.length; n++;
      show();
    }, reduced ? 0 : 450);
  }

  // touch mode: the place card
  function fillCard() {
    const it = list[idx];
    fill('c-', it, langNow);
    $('c-url').textContent = guideUrl(window.SITE_URL, it.key).replace(/^https?:\/\//, '').replace(/\?.*$/, '');
    $('c-model').setAttribute('aria-label', `Rotating 3D ASCII model of ${it.nameEn}`);
    $('c-prev').querySelector('span').textContent = UI[langNow].prev;
    $('c-next').querySelector('span').textContent = UI[langNow].next;
    $('c-close').setAttribute('aria-label', UI[langNow].close);
    $('c-list').querySelectorAll('button').forEach((b, i) => {
      const t = text(list[i], langNow, window.REGIONS, window.I18N);
      b.textContent = t.name; b.lang = t.nameLang;
      b.setAttribute('aria-current', i === idx ? 'true' : 'false');
    });
    $('c-list').querySelector('[aria-current="true"]').scrollIntoView({ inline: 'center', block: 'nearest' });
    edges();
    $('c-langs').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.value === langNow ? 'true' : 'false'));
  }
  // fade a chip-row edge only while chips are hidden past it, so the first / last chip is never dimmed
  const edges = () => {
    const l = $('c-list');
    l.classList.toggle('fl', l.scrollLeft > 1);
    l.classList.toggle('fr', l.scrollLeft + l.clientWidth < l.scrollWidth - 1);
  };
  $('c-list').addEventListener('scroll', edges, { passive: true });
  $('c-list').innerHTML = list.map((it, i) => `<button type="button" data-i="${i}"></button>`).join('');
  $('c-list').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { idx = +b.dataset.i; fillCard(); } });
  $('c-langs').innerHTML = LANGS.map((l) => `<button type="button" value="${l}" lang="${l}">${LANG_NAME[l]}</button>`).join('');
  $('c-langs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { langNow = b.value; fillCard(); } });
  $('c-prev').addEventListener('click', () => { idx = (idx - 1 + list.length) % list.length; fillCard(); });
  $('c-next').addEventListener('click', () => { idx = (idx + 1) % list.length; fillCard(); });
  $('c-close').addEventListener('click', () => card.close());
  $('tap').addEventListener('click', () => { lastInput = performance.now(); card.showModal(); fillCard(); });
  card.addEventListener('close', () => { n = Math.max(0, LANGS.indexOf(langNow)); show(); }); // resume the loop on the place the visitor left
  ['pointerdown', 'keydown'].forEach((ev) => card.addEventListener(ev, () => { lastInput = performance.now(); }));
  addEventListener('keydown', (e) => {
    if (card.open) { if (e.key === 'ArrowRight') $('c-next').click(); if (e.key === 'ArrowLeft') $('c-prev').click(); return; }
    if (e.key === 'ArrowRight') advance(1);
    if (e.key === 'ArrowLeft') advance(-1);
  });
  document.addEventListener('contextmenu', (e) => e.preventDefault()); // long-press menus on touch screens

  // keep the screen on where the browser allows it (secure context only); signage players usually do this themselves
  const wake = () => navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => {});
  wake();
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && wake());

  function render(cv, key, t) {
    const bw = Math.round(cv.clientWidth * dpr), bh = Math.round(cv.clientHeight * dpr);
    if (!bw || !bh) return;
    if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
    const cell = Math.max(3 * dpr, Math.min(bw, bh * 1.4) / 150); // about 150 columns at any screen size
    const out = R3(key).frame(bw, bh, cell, 0.7 + (reduced ? 0 : t * 0.22), null);
    const g = cv.getContext('2d');
    g.clearRect(0, 0, bw, bh);
    g.drawImage(out.canvas, 0, 0);
  }

  let last = 0;
  function loop(ms) {
    requestAnimationFrame(loop);
    if (ms - last < 1000 / 31) return; // ~30 fps is plenty for a slow turn
    last = ms;
    const t = ms / 1000;
    if (card.open) {
      render($('c-model'), list[idx].key, t);
      if (ms - lastInput > IDLE * 1000) card.close();
      return;
    }
    render($('model'), list[idx].key, t);
    const p = (ms - t0) / (cfg.interval * 1000);
    $('bar').style.transform = `scaleX(${Math.min(1, p)})`;
    if (p >= 1) advance(1);
  }
  show();
  requestAnimationFrame(loop);
})();
