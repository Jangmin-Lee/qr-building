// Trip planner page: pick heritage items (rotating ASCII models), get a day-by-day route on the
// ASCII map, share it by URL hash, or export it as an ASCII travel poster.
(() => {
  'use strict';

  const ITEMS = window.HERITAGE, REGIONS = window.REGIONS, T = window.TripPlan;
  const BY = Object.fromEntries(ITEMS.map((it) => [it.key, it]));
  const REG = Object.fromEntries(REGIONS.map((r) => [r.key, r]));
  const FONT = 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace';
  const SANS = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  const DAN = ['#d9473a', '#3fa36a', '#3b7cc4', '#e8b23a', '#f2efe6'];
  const BG = '#05060a';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const dprOf = () => Math.min(window.devicePixelRatio || 1, 2);
  const pad2 = (n) => String(n).padStart(2, '0');
  qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];

  const mapR = Heritage3D.create('korea');
  const COLOR = (r) => mapR.regions[r].color;
  // shortcut: pushes to a dataLayer nobody reads yet; wire GA4 / Plausible here before launch
  const track = (event, data) => (window.dataLayer = window.dataLayer || []).push({ event, ...data });

  const PRESETS = {
    palaces: { keys: ['gyeongbokgung', 'changdeokgung', 'jongmyo', 'sungnyemun', 'pensive', 'moonjar', 'celadon'], days: 2, from: 'seoul' },
    classic: { keys: ['gyeongbokgung', 'changdeokgung', 'pensive', 'bulguksa', 'seokguram', 'cheomseongdae', 'wolji', 'crown', 'gamcheon', 'yonggungsa', 'jagalchi'], days: 5, from: 'seoul' },
    jeju: { keys: ['seongsan', 'manjanggul', 'hallasan', 'jusangjeolli', 'jeongbang', 'seongeup', 'haenyeo'], days: 3, from: 'jeju' },
  };
  const FREE = {
    seoul: 'Free time: Bukchon hanok lanes, Insadong tea houses, a night walk along the old city wall.',
    gyeongju: 'Free time: bike between the tumuli, then Hwangnidan-gil cafés at dusk.',
    busan: 'Free time: Haeundae beach, Gwangalli bridge lights at night, a fish-market lunch.',
    jeju: 'Free time: walk a stretch of the Olle trail, black-pork dinner, beach cafés.',
  };
  const TOUR = {
    seoul: 'Hanbok rental: palaces are free in hanbok',
    gyeongju: 'Gyeongju e-bike rental or Silla day tour',
    busan: 'Busan City Tour bus pass',
    jeju: 'Jeju car rental or east-coast day tour',
  };

  // ---------------------------------------------------------------------------
  // State: URL hash (shared link) > localStorage (also written by heritage.html) > empty
  // ---------------------------------------------------------------------------
  const S = { keys: [], days: 3, from: 'seoul', auto: true, filter: 'all' };
  let P = null; // current plan

  function setState(o, auto) {
    if (!o) return;
    S.keys = [...new Set((Array.isArray(o.keys) ? o.keys : []).filter((k) => BY[k]))];
    S.from = T.ENTRY[o.from] ? o.from : 'seoul';
    S.auto = auto || !(+o.days > 0);
    if (!S.auto) S.days = Math.max(1, Math.min(T.MAX_DAYS, Math.round(+o.days)));
  }
  function readHash() {
    const h = new URLSearchParams(location.hash.slice(1));
    return h.has('trip') ? { keys: h.get('trip').split(','), days: h.get('days'), from: h.get('from') } : null;
  }
  function readStore() {
    try { return JSON.parse(localStorage.getItem('koreaTrip')); } catch { return null; }
  }
  const shareUrl = () => `${location.origin}${location.pathname}#trip=${S.keys.join(',')}&days=${S.days}&from=${S.from}`;
  function persist() {
    history.replaceState(null, '', S.keys.length ? shareUrl() : location.pathname);
    try { localStorage.setItem('koreaTrip', JSON.stringify({ keys: S.keys, days: S.auto ? 0 : S.days, from: S.from })); } catch { /* private mode */ }
  }

  // ---------------------------------------------------------------------------
  // Cards: one rotating model per item, rendered only while on screen
  // ---------------------------------------------------------------------------
  const grid = $('grid');
  const cards = ITEMS.map((it, i) => {
    const el = document.createElement('article');
    el.className = 'card';
    el.style.setProperty('--c', COLOR(it.region));
    el.innerHTML = `
      <div class="art">${it.unesco ? '<span class="unesco">UNESCO</span>' : ''}</div>
      <button type="button" class="heart" aria-pressed="false"><span aria-hidden="true">♥</span><b>Add</b></button>
      <div class="txt">
        <p class="reg">${esc(REG[it.region].nameEn)} · ${esc(REG[it.region].nameKo)}</p>
        <h3>${esc(it.nameEn)}</h3>
        <p class="ko">${esc(it.nameKo)}</p>
        <p class="era">${esc(it.era)}</p>
      </div>
      <a class="vk" href="${esc(it.url)}" target="_blank" rel="noopener">VisitKorea ↗</a>`;
    const c = { it, el, art: el.querySelector('.art'), heart: el.querySelector('.heart'), r: null, t: -1, phase: i * 0.9 };
    el.addEventListener('click', (e) => { if (!e.target.closest('a')) toggle(it.key); });
    grid.appendChild(el);
    el._c = c;
    return c;
  });
  const visible = new Set();
  const io = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? visible.add(e.target._c) : visible.delete(e.target._c))), { rootMargin: '120px' });
  cards.forEach((c) => io.observe(c.el));

  function drawCard(c, now) {
    const w = c.art.clientWidth, h = c.art.clientHeight;
    if (!w || !h) return;
    const dpr = dprOf();
    if (!c.r) { c.r = Heritage3D.create(c.it.key); c.art.prepend(c.r.canvas); c.r.canvas.setAttribute('aria-hidden', 'true'); }
    c.r.frame(Math.round(w * dpr), Math.round(h * dpr), (w < 200 ? 2.8 : 3.4) * dpr, 0.7 + c.phase * 0.3 + (reduced ? 0 : now * 0.32));
    c.t = now;
  }

  // filters
  const filters = [['all', 'All'], ...REGIONS.map((r) => [r.key, r.nameEn]), ['picked', '♥ Picked']];
  $('filters').innerHTML = filters.map(([k, n]) => `<button type="button" data-f="${k}" aria-pressed="${k === 'all'}"${REG[k] ? ` style="--c:${COLOR(k)}"` : ''}>${n}<span class="n"></span></button>`).join('');
  $('filters').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    S.filter = b.dataset.f;
    applyFilter();
  });
  function applyFilter() {
    for (const b of $('filters').children) b.setAttribute('aria-pressed', String(b.dataset.f === S.filter));
    for (const c of cards) c.el.hidden = !(S.filter === 'all' || c.it.region === S.filter || (S.filter === 'picked' && S.keys.includes(c.it.key)));
  }

  // ---------------------------------------------------------------------------
  // Actions
  // ---------------------------------------------------------------------------
  function toggle(key) {
    const on = !S.keys.includes(key);
    S.keys = on ? [...S.keys, key] : S.keys.filter((k) => k !== key);
    track(on ? 'trip_add' : 'trip_remove', { key });
    update();
    if (on) toast(`Added ${BY[key].nameEn}`);
  }
  document.querySelector('.presets').addEventListener('click', (e) => {
    const b = e.target.closest('[data-preset]');
    if (!b) return;
    setState(PRESETS[b.dataset.preset]);
    track('trip_preset', { preset: b.dataset.preset });
    update();
    if (window.innerWidth < 1000) $('trip').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  });
  $('from').innerHTML = Object.entries(T.ENTRY).map(([k, e]) => `<button type="button" role="radio" data-k="${k}" style="--c:${COLOR(k)}">${REG[k].nameEn}<small>${e.airport.match(/\((\w+)\)/)[1]}</small></button>`).join('');
  $('from').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) { S.from = b.dataset.k; update(); }
  });
  $('days-minus').addEventListener('click', () => { S.days = Math.max(1, S.days - 1); S.auto = false; update(); });
  $('days-plus').addEventListener('click', () => { S.days = Math.min(T.MAX_DAYS, S.days + 1); S.auto = false; update(); });
  $('warn').addEventListener('click', (e) => {
    if (e.target.closest('button')) { S.days = P.needed; S.auto = false; update(); }
  });
  $('itin').addEventListener('click', (e) => {
    const b = e.target.closest('[data-remove]');
    if (b) { S.keys = S.keys.filter((k) => !b.dataset.remove.split(',').includes(k)); update(); return; }
    const a = e.target.closest('[data-affiliate]');
    if (a) {
      // shortcut: partner links are href="#" placeholders until affiliate IDs exist
      e.preventDefault();
      track('affiliate_click', { partner: a.dataset.affiliate, slot: a.dataset.slot });
      toast('Partner link placeholder: not live yet');
    }
  });
  $('copy-btn').addEventListener('click', async () => {
    track('trip_share_link', { n: S.keys.length });
    try { await navigator.clipboard.writeText(shareUrl()); toast('Link copied. Anyone with it sees this plan.'); } catch { window.prompt('Copy this link', shareUrl()); }
  });
  $('print-btn').addEventListener('click', () => { track('trip_print', {}); window.print(); });
  $('poster-btn').addEventListener('click', openPoster);
  $('poster-close').addEventListener('click', () => $('poster-dlg').close());
  window.addEventListener('hashchange', () => { const h = readHash(); if (h) { setState(h); update(); } });

  let toastT = 0;
  function toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('on'), 2200);
  }

  // ---------------------------------------------------------------------------
  // Plan -> DOM
  // ---------------------------------------------------------------------------
  const thumbs = {}; // key -> renderer, drawn once per update
  function thumb(key) {
    const r = thumbs[key] || (thumbs[key] = Heritage3D.create(key));
    const dpr = dprOf();
    r.frame(Math.round(84 * dpr), Math.round(64 * dpr), 2 * dpr, 0.7);
    r.canvas.setAttribute('aria-hidden', 'true');
    return r.canvas;
  }
  const cta = (slot, partner, tag, text) =>
    `<a class="cta" href="#" data-affiliate="${partner}" data-partner-id="PARTNER_ID_TODO" data-slot="${slot}" rel="sponsored nofollow"><b>${tag}</b><span>${esc(text)}<i>Partner link · placeholder</i></span></a>`;

  function update() {
    if (S.auto && S.keys.length) S.days = Math.max(1, Math.min(T.MAX_DAYS, T.plan(ITEMS, S.keys, 1, S.from).needed));
    P = T.plan(ITEMS, S.keys, S.days, S.from);
    persist();

    for (const c of cards) {
      const on = S.keys.includes(c.it.key);
      c.el.classList.toggle('on', on);
      c.heart.setAttribute('aria-pressed', String(on));
      c.heart.setAttribute('aria-label', `${on ? 'Remove' : 'Add'} ${c.it.nameEn} ${on ? 'from' : 'to'} my trip`);
      c.heart.querySelector('b').textContent = on ? 'Added' : 'Add';
    }
    for (const b of $('filters').children) {
      const k = b.dataset.f, n = k === 'picked' ? S.keys.length : S.keys.filter((x) => k === 'all' || BY[x].region === k).length;
      b.querySelector('.n').textContent = n ? ` ${n}` : '';
    }
    if (S.filter === 'picked') applyFilter();
    for (const b of $('from').children) b.setAttribute('aria-checked', String(b.dataset.k === S.from));
    $('days').textContent = S.days;

    const has = S.keys.length > 0;
    $('empty').hidden = has;
    $('share').hidden = !has;
    $('tray').hidden = !has;
    const n = S.keys.length;
    $('tray-txt').innerHTML = `<b>♥ ${n}</b> place${n === 1 ? '' : 's'} · ${P.days.length} day${P.days.length === 1 ? '' : 's'}`;
    $('route-line').textContent = has
      ? `${P.days.length} day${P.days.length === 1 ? '' : 's'} · ${[P.from !== P.route[0] ? `${T.ENTRY[P.from].airport.match(/\((\w+)\)/)[1]} ✈` : '', ...P.route.map((r) => REG[r].nameEn)].filter(Boolean).join(' → ')} · ${n} place${n === 1 ? '' : 's'}`
      : 'Your route will appear on the map.';
    const warn = $('warn');
    warn.hidden = !P.short;
    if (P.short) warn.innerHTML = `This is packed. The route fits better in <b>${P.needed} days</b>. <button type="button">Make it ${P.needed} days</button>`;

    const itin = $('itin');
    itin.innerHTML = '';
    let toured = {};
    for (const d of P.days) {
      const li = document.createElement('li');
      li.className = 'day';
      li.style.setProperty('--c', COLOR(d.region));
      const r = REG[d.region], moves = [], ctas = [];
      if (d.arrive) moves.push(`<p class="move"><b>ARRIVE</b><span>${esc(d.arrive.airport)} · ${esc(d.arrive.hint)} ${esc(d.arrive.time)}</span></p>`);
      if (d.leg) moves.push(`<p class="move"><b>${d.leg.mode === 'rail' ? (d.leg.label.startsWith('KTX') ? 'KTX' : 'TRAIN') : 'FLY'}</b><span>${esc(d.leg.label)} · ${esc(d.leg.time)} <em>approx.</em></span></p>`);
      if (d.n === 1) ctas.push(cta('day1', 'esim', 'ESIM', 'Korea eSIM or pocket Wi-Fi, pick up at the airport'));
      if (d.leg) ctas.push(d.leg.mode === 'rail' ? cta('leg', 'rail', 'RAIL', 'KTX tickets or Korail Pass') : cta('leg', 'flights', 'FLY', `Compare flights: ${d.leg.label.replace(/^Flight /, '')}`));
      if (d.dayInRegion === 1) ctas.push(cta('stay', 'hotel', 'STAY', `Hotels & hanok stays in ${r.nameEn}`));
      if (!toured[d.region] && (d.dayInRegion === 2 || d.daysInRegion === 1 || !d.stops.length)) { toured[d.region] = 1; ctas.push(cta('tour', 'klook', 'TOUR', TOUR[d.region])); }
      li.innerHTML = `
        <div class="day-h"><span class="dno">DAY ${pad2(d.n)}</span><span class="rule" aria-hidden="true"></span><span class="city">${esc(r.nameEn.toUpperCase())} <i lang="ko">${esc(r.nameKo)}</i></span></div>
        ${moves.join('')}
        ${d.stops.length ? '<ul class="stops"></ul>' : `<p class="free">${esc(FREE[d.region])}</p>`}
        <div class="ctas">${ctas.slice(0, 3).join('')}</div>`;
      const ul = li.querySelector('.stops');
      for (const s of d.stops) {
        const sl = document.createElement('li');
        const [first, ...more] = s.items;
        sl.innerHTML = `<span class="th"></span><div class="st"><b>${esc(first.nameEn)}</b>${more.length ? `<span class="more">+ ${more.map((m) => esc(m.nameEn)).join(', ')}</span>` : ''}<span>${esc(first.nameKo)} · ${esc(s.place)}</span></div><button type="button" class="rm" data-remove="${s.items.map((m) => m.key).join(',')}" aria-label="Remove ${esc(s.items.map((m) => m.nameEn).join(', '))}">×</button>`;
        sl.querySelector('.th').appendChild(thumb(first.key));
        ul.appendChild(sl);
      }
      itin.appendChild(li);
    }
  }

  // ---------------------------------------------------------------------------
  // Map with the route on top (shared by the page and the poster)
  // ---------------------------------------------------------------------------
  function drawRoute(g, k, x0, y0, s, t) {
    if (!P || !P.route.length) return;
    const pt = (r) => { const [x, y] = mapR.project(mapR.regions[r].at); return [x0 + x * k, y0 + y * k]; };
    const stops = P.route.map((r) => ({ r, p: pt(r) }));
    const start = P.from !== P.route[0] ? { r: P.from, p: pt(P.from) } : null;
    const path = (start ? [start, ...stops] : stops).map((q) => q.p);
    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    if (path.length > 1) {
      g.strokeStyle = 'rgba(5,6,10,0.85)';
      g.lineWidth = 7 * s;
      g.beginPath(); path.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
      g.strokeStyle = '#f2efe6';
      g.lineWidth = 2.2 * s;
      g.setLineDash([7 * s, 6 * s]);
      g.lineDashOffset = -t * 18 * s;
      g.beginPath(); path.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
      g.setLineDash([]);
    }
    if (start) {
      g.fillStyle = BG; g.strokeStyle = '#f2efe6'; g.lineWidth = 1.5 * s;
      g.beginPath(); g.arc(start.p[0], start.p[1], 6 * s, 0, Math.PI * 2); g.fill(); g.stroke();
    }
    const fs = 12 * s;
    g.textBaseline = 'middle';
    stops.forEach(({ r, p: [x, y] }, i) => {
      const days = P.days.filter((d) => d.region === r).map((d) => d.n);
      const label = `${REG[r].nameEn.toUpperCase()}  D${days[0]}${days.length > 1 ? `–${days[days.length - 1]}` : ''}`;
      const col = COLOR(r);
      g.fillStyle = col;
      g.strokeStyle = BG; g.lineWidth = 3 * s;
      g.beginPath(); g.arc(x, y, 11 * s, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = BG;
      g.font = `700 ${fs}px ${FONT}`;
      g.textAlign = 'center';
      g.fillText(String(i + 1), x, y + 0.5 * s);
      // labels go west of Seoul (open sea) and east of the rest, unless that runs off the canvas
      const w = g.measureText(label).width, left = r === 'seoul' || x + 18 * s + w + 6 * s > g.canvas.width;
      const lx = left ? x - 18 * s - w : x + 18 * s, ly = r === 'busan' ? y + 18 * s : y;
      g.fillStyle = 'rgba(5,6,10,0.82)';
      g.fillRect(lx - 5 * s, ly - fs * 0.85, w + 10 * s, fs * 1.7);
      g.fillStyle = col;
      g.textAlign = 'left';
      g.fillText(label, lx, ly + 0.5 * s);
    });
    g.restore();
  }

  const mapCv = $('map'), mapG = mapCv.getContext('2d');
  function drawMap(now) {
    const w = mapCv.clientWidth, h = mapCv.clientHeight, dpr = dprOf();
    if (!w || !h) return;
    const bw = Math.round(w * dpr), bh = Math.round(h * dpr);
    if (mapCv.width !== bw || mapCv.height !== bh) { mapCv.width = bw; mapCv.height = bh; }
    mapR.frame(bw, bh, 4 * dpr, reduced ? 0 : 0.17 * Math.sin(now * 0.35));
    mapG.clearRect(0, 0, bw, bh);
    mapG.filter = 'brightness(1.6)'; // the land is grey stone; lift it on the small map (ignored where unsupported)
    mapG.drawImage(mapR.canvas, 0, 0);
    mapG.filter = 'none';
    drawRoute(mapG, 1, 0, 0, dpr, reduced ? 0 : now);
  }

  // ---------------------------------------------------------------------------
  // Poster: 1080 x 1920 ASCII travel poster with the route and a QR back to this plan
  // ---------------------------------------------------------------------------
  function drawPoster() {
    const W = 1080, H = 1920, cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    g.fillStyle = BG; g.fillRect(0, 0, W, H);

    // dancheong border made of glyphs
    const cw = 18, ch = 30, pat = '=+=#=+=-';
    g.font = `700 24px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let x = cw; x < W - cw / 2; x += cw) {
      const i = Math.round(x / cw);
      g.fillStyle = DAN[Math.floor(i / 3) % 5];
      g.fillText(pat[i % pat.length], x, ch * 0.8);
      g.fillText(pat[i % pat.length], x, H - ch * 0.8);
    }
    for (let y = ch * 1.8; y < H - ch * 1.5; y += ch) {
      const i = Math.round(y / ch);
      g.fillStyle = DAN[(i + 2) % 5];
      g.fillText('|', cw * 0.9, y); g.fillText('|', W - cw * 0.9, y);
    }

    // title
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillStyle = '#e8b23a'; g.font = `700 30px ${FONT}`;
    g.fillText('MY KOREA', 70, 130);
    g.fillStyle = '#f2efe6'; g.font = `800 92px ${FONT}`;
    g.fillText('HERITAGE', 64, 225);
    g.fillText('TRIP', 64, 320);
    g.fillStyle = '#9a9789'; g.font = `500 32px ${SANS}`;
    g.fillText('나의 한국 유산 여행', 70, 375);
    // big day count on the right
    g.textAlign = 'right';
    g.fillStyle = COLOR(P.route[0]); g.font = `800 180px ${FONT}`;
    g.fillText(String(P.days.length), W - 70, 300);
    g.fillStyle = '#f2efe6'; g.font = `700 30px ${FONT}`;
    g.fillText(P.days.length === 1 ? 'DAY' : 'DAYS', W - 74, 345);

    // map + route
    const mx = 40, my = 400, mw = W - 80, mh = 640;
    mapR.frame(mw, mh, 6.2, 0.12);
    g.filter = 'brightness(1.6)';
    g.drawImage(mapR.canvas, mx, my);
    g.filter = 'none';
    drawRoute(g, 1, mx, my, 2.2, 0);

    // days
    let y = my + mh + 20;
    const listH = 1650 - y, rowH = Math.min(150, listH / P.days.length), big = rowH >= 90;
    g.fillStyle = '#67655c'; g.fillRect(70, y - 6, W - 140, 2);
    for (const d of P.days) {
      const col = COLOR(d.region), it = d.stops[0] && d.stops[0].items[0];
      let tx = 70;
      if (big && it) {
        const r = Heritage3D.create(it.key), tw = Math.round(rowH * 1.35), th = Math.round(rowH - 14);
        r.frame(tw, th, 4, 0.7);
        g.drawImage(r.canvas, 70, y + 7);
        tx = 70 + tw + 26;
      } else if (big) {
        g.fillStyle = col; g.font = `700 22px ${FONT}`; g.textAlign = 'center';
        g.fillText('~ free ~', 70 + rowH * 0.675, y + rowH / 2 + 8);
        tx = 70 + Math.round(rowH * 1.35) + 26;
      }
      g.textAlign = 'left';
      const fsz = big ? 30 : Math.max(18, rowH * 0.36);
      g.fillStyle = col; g.font = `800 ${fsz}px ${FONT}`;
      const head = `DAY ${pad2(d.n)}  ${REG[d.region].nameEn.toUpperCase()}`;
      const hy = big ? y + rowH * 0.36 : y + rowH * 0.66;
      g.fillText(head, tx, hy);
      let names = d.stops.flatMap((s) => s.items.map((m) => m.nameEn)).join(' · ') || 'Free day';
      if (d.leg) names = `${d.leg.label.replace(/ \(.*?\)/g, '')} · ${names}`;
      g.fillStyle = '#ece9e2';
      if (big) {
        g.font = `500 24px ${SANS}`;
        wrap(g, names, W - 70 - tx, 2).forEach((l, i) => g.fillText(l, tx, hy + 38 + i * 30));
      } else {
        // compact rows (many days): one line after the day heading
        g.font = `500 ${Math.max(15, rowH * 0.3)}px ${SANS}`;
        g.fillText(wrap(g, names, W - 70 - (tx + 250), 1)[0], tx + 250, hy);
      }
      y += rowH;
    }

    // footer: QR back to the plan
    const qr = qrcode(0, 'L');
    qr.addData(shareUrl(), 'Byte');
    qr.make();
    const n = qr.getModuleCount(), qs = 210, cell = qs / (n + 4), qx = W - 70 - qs, qy = 1668;
    g.fillStyle = '#f2efe6'; g.fillRect(qx, qy, qs, qs);
    g.fillStyle = BG;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) g.fillRect(qx + (c + 2) * cell, qy + (r + 2) * cell, Math.ceil(cell), Math.ceil(cell));
    g.textAlign = 'left';
    g.fillStyle = '#e8b23a'; g.font = `700 30px ${FONT}`;
    g.fillText('SCAN TO OPEN THIS PLAN  ▸', 70, qy + 50);
    g.fillStyle = '#ece9e2'; g.font = `500 26px ${SANS}`;
    g.fillText('Plan yours with 40 heritage sites in 3D ASCII', 70, qy + 98);
    g.fillStyle = '#9a9789'; g.font = `500 22px ${FONT}`;
    g.fillText(`${location.host || 'korea-in-ascii'} / plan`, 70, qy + 140);
    g.fillText('Travel times approximate.', 70, qy + 176);
    return cv;
  }
  function wrap(g, text, maxW, maxLines) {
    const words = text.split(' '), lines = [];
    let cur = '';
    for (const w of words) {
      const t = cur ? `${cur} ${w}` : w;
      if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
    }
    if (cur) lines.push(cur);
    if (lines.length > maxLines) {
      lines.length = maxLines;
      let l = lines[maxLines - 1];
      while (l && g.measureText(`${l} …`).width > maxW) l = l.slice(0, -1);
      lines[maxLines - 1] = `${l.trim()} …`;
    }
    return lines;
  }

  let posterUrl = '';
  function openPoster() {
    if (!P || !P.days.length) return;
    track('trip_poster', { days: P.days.length, n: S.keys.length });
    const cv = drawPoster();
    cv.toBlob((blob) => {
      if (posterUrl) URL.revokeObjectURL(posterUrl);
      posterUrl = URL.createObjectURL(blob);
      $('poster-img').src = posterUrl;
      $('poster-img').alt = `Travel poster: ${P.days.length} days, ${P.route.map((r) => REG[r].nameEn).join(' to ')}, ${S.keys.length} heritage places, with a QR code to this plan.`;
      $('poster-dl').href = posterUrl;
      const file = new File([blob], 'korea-heritage-trip.png', { type: 'image/png' });
      const sh = $('poster-share');
      sh.hidden = !(navigator.canShare && navigator.canShare({ files: [file] }));
      sh.onclick = () => navigator.share({ files: [file], title: 'My Korea heritage trip', url: shareUrl() }).catch(() => {});
      $('poster-dlg').showModal();
    }, 'image/png');
  }

  // Intro art: one big model, changing every few seconds (static first model with reduced motion)
  const HERO = ['gyeongbokgung', 'bulguksa', 'seongsan', 'moonjar', 'yonggungsa'], heroR = {};
  const heroCv = $('hero-art'), heroG = heroCv.getContext('2d');
  let heroOn = true;
  new IntersectionObserver(([e]) => { heroOn = e.isIntersecting; }).observe(heroCv);
  function drawHero(now) {
    const w = heroCv.clientWidth, h = heroCv.clientHeight, dpr = dprOf();
    if (!heroOn || !w || !h) return;
    const bw = Math.round(w * dpr), bh = Math.round(h * dpr);
    if (heroCv.width !== bw || heroCv.height !== bh) { heroCv.width = bw; heroCv.height = bh; }
    const i = reduced ? 0 : Math.floor(now / 6) % HERO.length, key = HERO[i];
    const r = heroR[key] || (heroR[key] = Heritage3D.create(key));
    r.frame(bw, bh, 3.6 * dpr, 0.7 + (reduced ? 0 : now * 0.4));
    heroG.clearRect(0, 0, bw, bh);
    heroG.globalAlpha = reduced ? 1 : Math.min(1, (now % 6) * 2, (6 - (now % 6)) * 2); // fade between models
    heroG.drawImage(r.canvas, 0, 0);
    heroG.globalAlpha = 1;
    $('hero-cap').textContent = `${BY[key].nameEn} · ${REG[BY[key].region].nameEn}`;
  }

  // mobile tray hides while the route is on screen
  new IntersectionObserver(([e]) => document.body.classList.toggle('trip-in-view', e.isIntersecting), { threshold: 0.15 }).observe($('trip'));

  // ---------------------------------------------------------------------------
  // Loop: map every frame, a few cards per frame at ~15 fps each
  // ---------------------------------------------------------------------------
  let rr = 0;
  function loop(ms) {
    const now = ms / 1000;
    drawMap(now);
    drawHero(now);
    const vis = [...visible].filter((c) => !c.el.hidden);
    let budget = 3;
    for (let i = 0; i < vis.length && budget > 0; i++) {
      const c = vis[(rr + i) % vis.length];
      if (c.t < 0 || (!reduced && now - c.t > 1 / 15)) { drawCard(c, now); budget--; }
    }
    rr++;
    requestAnimationFrame(loop);
  }

  setState(readHash() || readStore() || null);
  if (readHash()) track('trip_open_shared', { n: S.keys.length });
  update();
  applyFilter();
  requestAnimationFrame(loop);
})();
