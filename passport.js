// Heritage Passport: stamp book stored in localStorage, check-in by QR (#stamp=<key>&code=<code>)
// or by location, region badges, and a shareable progress card. Seals are the item's 3D ASCII model
// (heritage3d.js) pressed in one ink colour, framed like a Korean dojang with its Hangul name.
(() => {
  'use strict';

  const ITEMS = window.HERITAGE || [];
  const REGIONS = window.REGIONS || [];
  const SITES = window.PASSPORT_SITES || {};
  const { codeFor, distanceKm, badgeLevel, parseHash } = window.PassportCore;
  const $ = (id) => document.getElementById(id);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace';
  const SERIF_KO = '"Nanum Myeongjo", "Noto Serif KR", "AppleMyungjo", Batang, "WenQuanYi Zen Hei", serif';
  // deep ink on the cream pages, bright ink (the map's region colours) on dark
  const INK = { seoul: '#b8322a', gyeongju: '#9a640a', busan: '#245b98', jeju: '#1f7a49' };
  const BRIGHT = { seoul: '#e04b3c', gyeongju: '#e8b23a', busan: '#3f8fd8', jeju: '#46b37a' };
  const TIER = ['', 'Explorer', 'Master'];
  const byKey = Object.fromEntries(ITEMS.map((it) => [it.key, it]));
  const regionOf = Object.fromEntries(REGIONS.map((r) => [r.key, r]));
  const itemsIn = (rk) => ITEMS.filter((it) => it.region === rk);

  // ---------------------------------------------------------------------------
  // Store. ?demo=1 uses its own key, seeded with sample stamps, so a pitch never touches real progress.
  const demo = new URLSearchParams(location.search).has('demo');
  const STORE = demo ? 'heritage-passport-demo' : 'heritage-passport';
  function load() {
    try { return JSON.parse(localStorage.getItem(STORE)) || { stamps: {} }; } catch { return { stamps: {} }; }
  }
  const book = load();
  if (demo && !Object.keys(book.stamps).length) {
    const seed = ['gyeongbokgung', 'changdeokgung', 'jongmyo', 'moonjar', 'pensive', 'bulguksa', 'cheomseongdae', 'crown', 'gamcheon', 'hallasan', 'seongsan', 'dolhareubang'];
    seed.forEach((k, i) => { book.stamps[k] = { t: new Date(Date.now() - (seed.length - i) * 864e5).toISOString(), via: 'demo' }; });
  }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(book)); } catch { /* private mode: stamps last for this visit */ }
  }
  save();
  const has = (k) => Boolean(book.stamps[k]);
  const countIn = (rk) => itemsIn(rk).filter((it) => has(it.key)).length;
  const total = () => ITEMS.filter((it) => has(it.key)).length;

  // ---------------------------------------------------------------------------
  // Seal: model frozen at a per-item angle, tinted with ink, inside a double frame with the Hangul name
  const models = new Map();
  const model = (k) => { if (!models.has(k)) models.set(k, window.Heritage3D.create(k)); return models.get(k); };
  const rand = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const seedOf = (k) => [...k].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const tilt = (k) => ((seedOf(k) % 13) - 6) * 1.1; // degrees, fixed per item

  function seal(it, px, ink, opts = {}) {
    const c = document.createElement('canvas');
    c.width = c.height = px;
    const g = c.getContext('2d');
    const pad = px * 0.06, bandY = px * 0.665;
    // model
    const aw = Math.round(px * 0.8), ah = Math.round(bandY - pad * 2.2);
    const art = model(it.key).frame(aw, ah, Math.max(3, px / 56), 0.75 + (seedOf(it.key) % 7) * 0.12);
    g.drawImage(art.canvas, (px - aw) / 2, pad * 1.6);
    // frame + text, then tint everything drawn with the ink
    g.strokeStyle = '#000';
    g.lineWidth = px * 0.035;
    roundRect(g, pad, pad, px - pad * 2, px - pad * 2, px * 0.05); g.stroke();
    g.lineWidth = px * 0.01;
    roundRect(g, pad * 1.9, pad * 1.9, px - pad * 3.8, px - pad * 3.8, px * 0.03); g.stroke();
    g.beginPath(); g.moveTo(pad * 1.9, bandY); g.lineTo(px - pad * 1.9, bandY); g.stroke();
    g.fillStyle = '#000';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    fitText(g, it.nameKo, px / 2, bandY + px * 0.08, px - pad * 5, px * 0.12, `800 SIZEpx ${SERIF_KO}`);
    g.font = `700 ${px * 0.046}px ${MONO}`;
    const sub = opts.date ? `${opts.date} · ${regionOf[it.region].nameEn.toUpperCase()}` : 'NOT YET STAMPED';
    g.fillText(sub, px / 2, bandY + px * 0.165);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = ink;
    g.fillRect(0, 0, px, px);
    // worn ink: knock out speckles so it reads as a pressed stamp, not a print
    g.globalCompositeOperation = 'destination-out';
    const r = rand(seedOf(it.key));
    for (let n = 0; n < px * 1.6; n++) {
      g.globalAlpha = 0.35 + r() * 0.65;
      g.beginPath(); g.arc(r() * px, r() * px, px * (0.002 + r() * 0.008), 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    return c;
  }
  function fitText(g, text, x, y, maxW, size, font) {
    let s = size;
    g.font = font.replace('SIZE', s);
    while (g.measureText(text).width > maxW && s > 6) { s -= 1; g.font = font.replace('SIZE', s); }
    g.fillText(text, x, y);
  }
  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  const fmtDate = (iso) => iso.slice(0, 10).replace(/-/g, '.');

  // ---------------------------------------------------------------------------
  // Book: one cream page per region, 10 slots each; seals render lazily as slots scroll into view
  const bookEl = $('book'), tabsEl = $('tabs');
  const slotEls = {};
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { paintSlot(e.target.dataset.key); seen.unobserve(e.target); }
  }, { rootMargin: '300px' });

  function buildBook() {
    REGIONS.forEach((r, ri) => {
      const page = document.createElement('article');
      page.className = 'page';
      page.id = `page-${r.key}`;
      page.style.setProperty('--ink', INK[r.key]);
      page.dataset.ko = r.nameKo;
      page.innerHTML = `<header class="page-h"><div><p class="page-no">P. ${String(ri * 2 + 2).padStart(2, '0')}</p>
        <h2>${r.nameEn} <span>${r.nameKo}</span></h2></div><p class="page-count"><b></b> / 10</p></header><ol class="slots"></ol>`;
      const ol = page.querySelector('.slots');
      itemsIn(r.key).forEach((it) => {
        const li = document.createElement('li');
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'slot';
        b.dataset.key = it.key;
        b.innerHTML = '<span class="seal-box"></span><span class="slot-en"></span><span class="slot-ko"></span>';
        b.querySelector('.slot-en').textContent = it.nameEn;
        b.querySelector('.slot-ko').textContent = it.nameKo;
        b.addEventListener('click', () => openSheet(it.key));
        li.appendChild(b);
        ol.appendChild(li);
        slotEls[it.key] = b;
        seen.observe(b);
      });
      bookEl.appendChild(page);
      const a = document.createElement('a');
      a.href = `#page-${r.key}`;
      a.style.setProperty('--c', BRIGHT[r.key]);
      a.innerHTML = `${r.nameEn} <span>${r.nameKo}</span> <b></b>`;
      tabsEl.appendChild(a);
    });
  }

  function paintSlot(k) {
    const b = slotEls[k], it = byKey[k], s = book.stamps[k];
    const box = b.querySelector('.seal-box');
    const cv = seal(it, Math.round(box.clientWidth * dpr) || 300, s ? INK[it.region] : '#3a3229', { date: s && fmtDate(s.t) });
    cv.setAttribute('aria-hidden', 'true');
    cv.style.transform = `rotate(${tilt(k)}deg)`;
    box.replaceChildren(cv);
    b.classList.toggle('got', Boolean(s));
    b.setAttribute('aria-label', `${it.nameEn}, ${s ? `stamped ${fmtDate(s.t)}` : 'not stamped yet'}`);
    b.dataset.painted = '1';
  }

  function refresh() {
    $('count').textContent = total();
    $('total').textContent = ITEMS.length;
    REGIONS.forEach((r, i) => {
      const n = countIn(r.key);
      $(`page-${r.key}`).querySelector('.page-count b').textContent = n;
      tabsEl.children[i].querySelector('b').textContent = `${n}/10`;
    });
    for (const k in slotEls) if (slotEls[k].dataset.painted && slotEls[k].classList.contains('got') !== has(k)) paintSlot(k);
    renderBadges();
  }

  // Badges: ring fills one tenth per stamp; Explorer at 5, Master at 10
  function renderBadges() {
    $('badges').replaceChildren(...REGIONS.map((r) => {
      const all = itemsIn(r.key).length, n = countIn(r.key), lv = badgeLevel(n, all);
      const li = document.createElement('li');
      li.className = `badge lv${lv}`;
      li.style.setProperty('--c', BRIGHT[r.key]);
      li.style.setProperty('--p', `${(n / all) * 360}deg`);
      li.innerHTML = `<div class="medal"><span class="m-ko"></span><span class="m-n">${n}/${all}</span></div>
        <p class="b-name"></p><p class="b-tier">${lv ? TIER[lv] : `${Math.ceil(all / 2) - n} to Explorer`}</p>`;
      li.querySelector('.m-ko').textContent = r.nameKo;
      li.querySelector('.b-name').textContent = r.nameEn;
      li.setAttribute('aria-label', `${r.nameEn} badge: ${n} of ${all} stamps${lv ? `, ${TIER[lv]}` : ''}`);
      return li;
    }));
  }

  // ---------------------------------------------------------------------------
  // Cover: the region map from the main page, swaying, with a stamp count over each region
  const cover = $('cover-map'), coverCtx = cover.getContext('2d'), mapR = window.Heritage3D.create('korea');
  const labelEls = REGIONS.map((r) => {
    const d = document.createElement('span');
    d.style.setProperty('--c', BRIGHT[r.key]);
    $('cover-labels').appendChild(d);
    return d;
  });
  let coverT = 0;
  function drawCover(now) {
    const w = cover.clientWidth, h = cover.clientHeight;
    if (!w || !h || cover.getBoundingClientRect().bottom < 0) return; // off screen
    const bw = Math.round(w * dpr), bh = Math.round(h * dpr);
    if (cover.width !== bw || cover.height !== bh) { cover.width = bw; cover.height = bh; }
    const out = mapR.frame(bw, bh, 3.4 * dpr, reducedMotion ? 0 : 0.17 * Math.sin(now * 0.35));
    coverCtx.clearRect(0, 0, bw, bh);
    coverCtx.drawImage(out.canvas, 0, 0);
    REGIONS.forEach((r, i) => {
      const [x, y] = mapR.project(mapR.regions[r.key].at);
      labelEls[i].style.transform = `translate(${x / dpr}px, ${y / dpr}px) translate(-50%, -130%)`;
      labelEls[i].textContent = `${countIn(r.key)}/10`;
    });
  }

  // Sheet: one item, live rotating model in its own colours, check-in actions
  const sheet = $('sheet'), sArt = $('s-art'), sCtx = sArt.getContext('2d');
  let sheetKey = null, sheetR = null;
  function openSheet(k) {
    const it = byKey[k], s = book.stamps[k], r = regionOf[it.region];
    sheetKey = k;
    sheetR = window.Heritage3D.create(k);
    sheet.style.setProperty('--c', BRIGHT[it.region]);
    $('s-region').textContent = `${r.nameEn.toUpperCase()} · ${r.nameKo}`;
    $('s-unesco').hidden = !it.unesco;
    $('s-name').textContent = it.nameEn;
    $('s-name-ko').textContent = it.nameKo;
    $('s-meta').textContent = `${it.era} · ${it.place}`;
    $('s-en').textContent = it.en;
    $('s-link').href = it.url;
    $('s-state').textContent = s ? `✓ Stamped ${fmtDate(s.t)}` : 'Not stamped yet';
    $('s-state').classList.toggle('got', Boolean(s));
    $('s-checkin').hidden = Boolean(s);
    $('s-demo').hidden = !demo;
    $('s-msg').textContent = '';
    sArt.setAttribute('aria-label', `Rotating ASCII model of ${it.nameEn}`);
    if (!sheet.open) sheet.showModal();
  }
  sheet.addEventListener('close', () => { sheetKey = null; sheetR = null; });
  sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); }); // backdrop
  function drawSheet(now) {
    if (!sheetR) return;
    const w = sArt.clientWidth, h = sArt.clientHeight, bw = Math.round(w * dpr), bh = Math.round(h * dpr);
    if (!bw || !bh) return;
    if (sArt.width !== bw || sArt.height !== bh) { sArt.width = bw; sArt.height = bh; }
    const out = sheetR.frame(bw, bh, 3.6 * dpr, 0.7 + (reducedMotion ? 0 : now * 0.35));
    sCtx.clearRect(0, 0, bw, bh);
    sCtx.drawImage(out.canvas, 0, 0);
  }

  $('s-here').addEventListener('click', () => {
    const k = sheetKey, site = SITES[k], msg = $('s-msg');
    if (!navigator.geolocation || !site) { msg.textContent = 'Location is not available here. Scan the QR sign at the site instead.'; return; }
    msg.textContent = 'Checking your location…';
    navigator.geolocation.getCurrentPosition((p) => {
      const d = distanceKm([p.coords.latitude, p.coords.longitude], site);
      const limit = (site[2] || 1.5) + Math.min(0.5, (p.coords.accuracy || 0) / 1000);
      if (d <= limit) { sheet.close(); stamp(k, 'gps'); }
      else msg.textContent = `You seem to be ${d < 10 ? d.toFixed(1) : Math.round(d)} km away. Come within ${site[2] || 1.5} km, or scan the QR sign there.`;
    }, () => { msg.textContent = 'Could not get your location. Scan the QR sign at the site instead.'; },
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  });
  $('s-demo').addEventListener('click', () => { sheet.close(); location.hash = `stamp=${sheetKey}&code=${codeFor(sheetKey)}`; });

  // ---------------------------------------------------------------------------
  // Stamp: save, then the seal slams down on a paper card
  const stampedEl = $('stamped');
  function stamp(k, via) {
    const it = byKey[k], fresh = !has(k);
    const before = badgeLevel(countIn(it.region), itemsIn(it.region).length);
    if (fresh) { book.stamps[k] = { t: new Date().toISOString(), via }; save(); }
    const n = countIn(it.region), all = itemsIn(it.region).length, lv = badgeLevel(n, all), r = regionOf[it.region];
    const sealPx = Math.round(Math.min(260, window.innerWidth * 0.6) * dpr);
    const cv = seal(it, sealPx, INK[it.region], { date: fmtDate(book.stamps[k].t) });
    const holder = $('st-seal');
    holder.width = cv.width; holder.height = cv.height;
    holder.getContext('2d').drawImage(cv, 0, 0);
    holder.setAttribute('aria-label', `Seal of ${it.nameEn}`);
    holder.style.setProperty('--tilt', `${tilt(k)}deg`);
    $('st-title').firstChild.textContent = fresh ? 'Stamped! ' : 'Already in your passport ';
    $('st-name').textContent = `${it.nameEn} · ${it.nameKo}`;
    const toNext = lv === 0 ? `${Math.ceil(all / 2) - n} more for the ${r.nameEn} Explorer badge` : lv === 1 ? `${all - n} more to become a ${r.nameEn} Master` : `${r.nameEn} complete`;
    $('st-progress').textContent = `${n} / ${all} in ${r.nameEn} · ${toNext}`;
    $('st-badge').hidden = !(fresh && lv > before);
    $('st-badge').textContent = `New badge: ${r.nameEn} ${TIER[lv]} · ${r.nameKo} 배지 획득`;
    stampedEl.style.setProperty('--ink', INK[it.region]);
    stampedEl.classList.remove('play', 'err');
    if (!stampedEl.open) stampedEl.showModal();
    void stampedEl.offsetWidth; // restart the CSS animation
    stampedEl.classList.add('play');
    if (fresh && navigator.vibrate && navigator.userActivation?.hasBeenActive && !reducedMotion) setTimeout(() => navigator.vibrate(35), 380);
    refresh();
  }
  function stampError() {
    stampedEl.classList.add('err');
    $('st-title').firstChild.textContent = 'This stamp code did not work ';
    $('st-name').textContent = 'The QR link may be incomplete or out of date. Try scanning the sign again, or use “I’m here” on the item.';
    $('st-progress').textContent = '';
    $('st-badge').hidden = true;
    if (!stampedEl.open) stampedEl.showModal();
  }
  stampedEl.addEventListener('close', () => {
    if (stampedEl.returnValue === 'share') openShare();
    else if (stampedEl.returnValue === 'book') bookEl.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
    stampedEl.returnValue = '';
  });

  // #stamp=<key>&code=<code> from the QR sign; #item=<key> from the main page
  function route() {
    const h = parseHash(location.hash);
    if (h.stamp) {
      history.replaceState(null, '', location.pathname + location.search); // a reload must not re-stamp
      if (byKey[h.stamp] && h.code === codeFor(h.stamp)) stamp(h.stamp, 'qr'); else stampError();
    } else if (h.item && byKey[h.item]) {
      openSheet(h.item);
    }
  }
  window.addEventListener('hashchange', route);

  // ---------------------------------------------------------------------------
  // Share card, 1080x1350 (Instagram portrait): bright seals for collected items, empty frames for the rest
  async function openShare() {
    const W = 1080, H = 1350, c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = '#05060a'; g.fillRect(0, 0, W, H);
    const r = rand(42);
    g.font = `700 16px ${MONO}`; g.fillStyle = '#1a1c24';
    for (let n = 0; n < 500; n++) g.fillText('.:+*'[Math.floor(r() * 4)], r() * W, r() * H);
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#e8b23a'; g.font = `700 30px ${MONO}`;
    g.fillText('KOREA HERITAGE PASSPORT', 80, 120);
    g.fillStyle = '#9a9789'; g.font = `600 28px ${SERIF_KO}`;
    g.fillText('문화유산 여권', 80, 165);
    g.fillStyle = '#ece9e2'; g.font = `800 132px ${MONO}`;
    const t = String(total());
    g.fillText(t, 80, 320);
    const tw = g.measureText(t).width;
    g.fillStyle = '#9a9789'; g.font = `600 40px ${MONO}`;
    g.fillText(`/ ${ITEMS.length} stamps`, 80 + tw + 20, 318);
    const cell = 88, gap = 4, x0 = (W - (cell * 10 + gap * 9)) / 2;
    REGIONS.forEach((rg, i) => {
      const y = 410 + i * 222, n = countIn(rg.key), lv = badgeLevel(n, 10);
      g.fillStyle = BRIGHT[rg.key]; g.font = `700 28px ${MONO}`;
      g.fillText(`${rg.nameEn.toUpperCase()}`, x0, y);
      const nw = g.measureText(`${rg.nameEn.toUpperCase()} `).width;
      g.fillStyle = '#9a9789'; g.font = `600 26px ${SERIF_KO}`;
      g.fillText(rg.nameKo, x0 + nw, y);
      g.textAlign = 'right'; g.font = `700 26px ${MONO}`; g.fillStyle = lv ? BRIGHT[rg.key] : '#67655c';
      g.fillText(`${lv ? `${TIER[lv].toUpperCase()} · ` : ''}${n}/10`, W - x0, y);
      g.textAlign = 'left';
      itemsIn(rg.key).forEach((it, j) => {
        const x = x0 + j * (cell + gap), yy = y + 24;
        if (has(it.key)) {
          g.save();
          g.translate(x + cell / 2, yy + cell / 2); g.rotate((tilt(it.key) * Math.PI) / 180);
          g.drawImage(seal(it, cell * 2, BRIGHT[rg.key], { date: fmtDate(book.stamps[it.key].t) }), -cell / 2, -cell / 2, cell, cell);
          g.restore();
        } else {
          g.strokeStyle = '#2a2c34'; g.lineWidth = 2; g.setLineDash([6, 6]);
          roundRect(g, x + 8, yy + 8, cell - 16, cell - 16, 8); g.stroke(); g.setLineDash([]);
        }
      });
    });
    g.fillStyle = '#67655c'; g.font = `600 24px ${MONO}`;
    g.fillText('Collect yours →', 80, H - 70);
    g.fillStyle = '#ece9e2';
    g.fillText(`${location.host || 'korea-in-ascii'}${location.pathname}`, 80 + g.measureText('Collect yours → ').width, H - 70);
    const url = c.toDataURL('image/png');
    $('sc-img').src = url;
    $('sc-img').alt = `Passport card: ${total()} of ${ITEMS.length} heritage stamps collected`;
    $('sc-dl').href = url;
    shareBlob = await new Promise((res) => c.toBlob(res, 'image/png'));
    const file = shareBlob && new File([shareBlob], 'korea-heritage-passport.png', { type: 'image/png' });
    $('sc-share').hidden = !(file && navigator.canShare && navigator.canShare({ files: [file] }));
    if (!$('sharecard').open) $('sharecard').showModal();
  }
  let shareBlob = null;
  $('share-btn').addEventListener('click', openShare);
  $('sc-share').addEventListener('click', () => {
    const file = new File([shareBlob], 'korea-heritage-passport.png', { type: 'image/png' });
    navigator.share({ files: [file], title: 'Korea Heritage Passport', text: `${total()} of ${ITEMS.length} Korean heritage stamps collected.`, url: location.origin + location.pathname })
      .catch(() => { /* user cancelled */ });
  });
  $('sharecard').addEventListener('click', (e) => { if (e.target === $('sharecard')) $('sharecard').close(); });

  // ---------------------------------------------------------------------------
  function loop(ms) {
    const now = ms / 1000;
    if (now - coverT > 1 / 30) { coverT = now; drawCover(now); drawSheet(now); }
    requestAnimationFrame(loop);
  }

  $('demo-chip').hidden = !demo;
  buildBook();
  refresh();
  route();
  requestAnimationFrame(loop);
})();
