// Korea in ASCII — shop prototype. Every product image is drawn from a live Heritage3D model
// (heritage3d.js) into a print layout (poster / garment art / phone wallpaper) in a colourway.
// Commerce pieces are placeholders: prices are examples, checkout and email capture send nothing.
(() => {
  'use strict';

  const ITEMS = window.HERITAGE || [];
  const REGIONS = window.REGIONS || [];
  const byKey = Object.fromEntries(ITEMS.map((it, i) => [it.key, { ...it, n: i + 1 }]));
  const regionOf = Object.fromEntries(REGIONS.map((r) => [r.key, r]));
  const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace';
  const SANS = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  const SPIN = 0.22; // rad/s, same as heritage.html
  const DEG = Math.PI / 180;
  const $ = (id) => document.getElementById(id);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // art: null keeps the model's own colours; one colour = mono ink; two = gradient
  const CW = {
    dancheong: { name: 'Dancheong', ko: '단청', bg: '#05060a', art: null, text: '#f2efe6', seal: '#d9473a', tee: '#121316' },
    hanji: { name: 'Hanji Ink', ko: '한지', bg: '#eee6d3', art: ['#1d1b17'], text: '#1d1b17', seal: '#c8362b', tee: '#ebe5d6', light: true },
    celadon: { name: 'Celadon', ko: '청자', bg: '#0c1c18', art: ['#c3ecdb', '#4f9c83'], text: '#cfe9de', seal: '#5aa58b', tee: '#17322b' },
    gold: { name: 'Gold Leaf', ko: '금박', bg: '#0b0a08', art: ['#fbe39a', '#b07a22'], text: '#e9d7a6', seal: '#c99a3a', tee: '#111111' },
    neon: { name: 'Neon Seoul', ko: '네온 서울', bg: '#0d0a24', art: ['#ff4fa3', '#41d1ff'], text: '#f1eeff', seal: '#ff4fa3', tee: '#18153d', diag: true },
  };
  const CW_KEYS = Object.keys(CW);
  // [id, label, example price USD, poster width cm, aspect w/h]
  const TYPES = {
    poster: { name: 'Poster', layout: 'poster', sizes: [['30x40', '30 × 40 cm · 12 × 16 in', 29, 30, 3 / 4], ['50x70', '50 × 70 cm · 20 × 28 in', 45, 50, 5 / 7], ['61x91', '61 × 91 cm · 24 × 36 in', 59, 61, 2 / 3]] },
    tee: { name: 'T-shirt', layout: 'art', sizes: ['XS', 'S', 'M', 'L', 'XL', '2XL'].map((s) => [s, s, 35]) },
    tote: { name: 'Tote bag', layout: 'art', sizes: [['one', 'One size · 38 × 42 cm', 28]] },
    wall: { name: 'Wallpaper', layout: 'wall', sizes: [['phone', 'Phone · 1170 × 2532 px', 0]] },
  };
  const money = (v) => (v ? `$${v}` : 'Free');
  // ANALYTICS_TODO: load GA4 / Plausible; until then events only land in dataLayer
  const track = (event, params = {}) => (window.dataLayer = window.dataLayer || []).push({ event, ...params });

  // ---------------------------------------------------------------------------
  // Print rendering
  // ---------------------------------------------------------------------------
  const tmp = document.createElement('canvas');
  const tg = tmp.getContext('2d');

  function paintArt(g, src, x, y, cw) {
    if (!cw.art) { // the model's own colours, lifted a little so they read on paper
      g.filter = 'brightness(1.3) saturate(1.2)';
      g.drawImage(src, x, y);
      g.filter = 'none';
      return;
    }
    if (tmp.width !== src.width || tmp.height !== src.height) { tmp.width = src.width; tmp.height = src.height; } else tg.clearRect(0, 0, tmp.width, tmp.height);
    tg.drawImage(src, 0, 0);
    tg.globalCompositeOperation = 'source-in';
    let fill = cw.art[0];
    if (cw.art.length > 1) {
      fill = cw.diag ? tg.createLinearGradient(0, 0, tmp.width, tmp.height) : tg.createLinearGradient(0, 0, 0, tmp.height);
      fill.addColorStop(0, cw.art[0]); fill.addColorStop(1, cw.art[1]);
    }
    tg.fillStyle = fill;
    tg.fillRect(0, 0, tmp.width, tmp.height);
    tg.globalCompositeOperation = 'source-over';
    g.drawImage(tmp, x, y);
  }

  // word-wrap into at most `max` lines, shrinking the font until it fits
  function wrap(g, text, weight, size, maxW, max, font = MONO) {
    for (let k = 0; k < 8; k++, size *= 0.9) {
      g.font = `${weight} ${size}px ${font}`;
      const lines = [];
      let line = '';
      for (const w of text.split(' ')) {
        const t = line ? `${line} ${w}` : w;
        if (line && g.measureText(t).width > maxW) { lines.push(line); line = w; } else line = t;
      }
      lines.push(line);
      if (lines.length <= max && lines.every((l) => g.measureText(l).width <= maxW)) return { lines, size };
    }
    return { lines: [text], size };
  }

  function drawPrint(g, W, H, r3d, it, cw, layout, yaw) {
    g.clearRect(0, 0, W, H);
    if (layout !== 'art') { g.fillStyle = cw.bg; g.fillRect(0, 0, W, H); }
    const p = W * 0.07;
    const box = layout === 'poster' ? [p, p, W - 2 * p, H * 0.7 - p]
      : layout === 'wall' ? [W * 0.05, H * 0.3, W * 0.9, H * 0.44]
        : [0, 0, W, H * 0.86];
    const bw = Math.round(box[2]), bh = Math.round(box[3]);
    const out = r3d.frame(bw, bh, Math.max(2.5, bw / 84), yaw);
    paintArt(g, out.canvas, Math.round(box[0]), Math.round(box[1]), cw);

    g.fillStyle = cw.text;
    g.textBaseline = 'alphabetic';
    const name = it.nameEn.toUpperCase();
    if (layout === 'poster') {
      const y0 = H * 0.72, seal = W * 0.085;
      g.globalAlpha = 0.45; g.fillRect(p, y0, W - 2 * p, Math.max(1, W * 0.003)); g.globalAlpha = 1;
      const t = wrap(g, name, 700, W * 0.056, W - 2 * p - seal - W * 0.04, 2);
      let y = y0 + W * 0.04 + t.size;
      g.textAlign = 'left';
      for (const l of t.lines) { g.fillText(l, p, y); y += t.size * 1.15; }
      g.font = `400 ${W * 0.032}px ${SANS}`;
      g.globalAlpha = 0.8;
      g.fillText(`${it.nameKo}  ·  ${it.era}`, p, y + W * 0.012, W - 2 * p);
      g.font = `500 ${W * 0.022}px ${MONO}`;
      g.globalAlpha = 0.6;
      g.fillText('KOREA IN ASCII', p, H - W * 0.055);
      g.textAlign = 'right';
      g.fillText(`${(regionOf[it.region]?.nameEn || '').toUpperCase()} · No. ${String(it.n).padStart(2, '0')}/${ITEMS.length}`, W - p, H - W * 0.055);
      g.globalAlpha = 1;
      // seal stamp, like a painter's red chop
      const sx = W - p - seal, sy = y0 + W * 0.04;
      g.fillStyle = cw.seal;
      g.fillRect(sx, sy, seal, seal);
      g.fillStyle = cw.bg;
      g.font = `700 ${seal * 0.62}px ${SANS}`;
      g.textAlign = 'center';
      g.fillText('한', sx + seal / 2, sy + seal * 0.74);
    } else if (layout === 'wall') {
      g.textAlign = 'center';
      const t = wrap(g, name, 700, W * 0.05, W * 0.8, 2);
      let y = H * 0.8;
      for (const l of t.lines) { g.fillText(l, W / 2, y); y += t.size * 1.2; }
      g.font = `400 ${W * 0.034}px ${SANS}`;
      g.globalAlpha = 0.75;
      g.fillText(it.nameKo, W / 2, y + W * 0.01);
      g.font = `500 ${W * 0.024}px ${MONO}`;
      g.globalAlpha = 0.5;
      g.fillText('KOREA IN ASCII', W / 2, H * 0.94);
      g.globalAlpha = 1;
    } else {
      g.textAlign = 'center';
      const t = wrap(g, name, 700, W * 0.05, W * 0.92, 1);
      g.globalAlpha = 0.9;
      g.fillText(t.lines[0], W / 2, H * 0.96);
      g.globalAlpha = 1;
    }
  }

  // ---------------------------------------------------------------------------
  // Live canvases (hero, grid, wallpaper preview): rendered only while visible,
  // oldest first within a per-frame time budget, so many cards stay smooth.
  // ---------------------------------------------------------------------------
  let paused = reducedMotion;
  const lives = [];
  const io = new IntersectionObserver((es) => es.forEach((e) => { e.target._live.vis = e.isIntersecting; }), { rootMargin: '120px' });
  function addLive(cv, key, cw, layout, yaw0 = 0.7) {
    const l = { cv, key, cw, layout, yaw0, r3d: null, vis: false, last: 0, drawn: false };
    cv._live = l;
    lives.push(l);
    io.observe(cv);
    return l;
  }
  function dropDetached() {
    for (let k = lives.length - 1; k >= 0; k--) if (!lives[k].cv.isConnected) { io.unobserve(lives[k].cv); lives.splice(k, 1); }
  }
  const dpr = () => Math.min(window.devicePixelRatio || 1, 2);
  function fitCanvas(cv) {
    const w = Math.round(cv.clientWidth * dpr()), h = Math.round(cv.clientHeight * dpr());
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    return w > 0 && h > 0;
  }
  function renderLive(l, t) {
    if (!fitCanvas(l.cv)) return;
    drawPrint(l.cv.getContext('2d'), l.cv.width, l.cv.height, l.r3d, byKey[l.key], CW[l.cw], l.layout, l.yaw0 + (paused ? 0 : t * SPIN));
    l.drawn = true;
    l.last = t;
  }

  // ---------------------------------------------------------------------------
  // Product page
  // ---------------------------------------------------------------------------
  const pd = { key: null, type: 'poster', cw: 'dancheong', size: null, deg: 40, frozen: false, r3d: null, t0: 0 };
  const pdCanvas = document.createElement('canvas');
  pdCanvas.setAttribute('role', 'img');
  const stage = $('stage');
  const holder = { poster: $('pd-frame'), tee: $('pd-tee'), tote: $('pd-tote'), wall: $('pd-phone') };

  function buildOptions() {
    const types = $('pd-types');
    for (const [k, t] of Object.entries(TYPES)) {
      const lab = document.createElement('label');
      lab.innerHTML = `<input type="radio" name="type" value="${k}"><span>${t.name}</span>`;
      types.append(lab);
    }
    const cws = $('pd-cws');
    for (const k of CW_KEYS) {
      const c = CW[k], lab = document.createElement('label');
      lab.title = c.name;
      lab.innerHTML = `<input type="radio" name="cw" value="${k}"><span class="sw" style="--bg:${c.bg};--a:${c.art ? c.art[0] : '#d9473a'};--b:${c.art ? c.art[c.art.length - 1] : '#3b7cc4'}"></span><span class="sr">${c.name}</span>`;
      cws.append(lab);
    }
    types.addEventListener('change', (e) => { pd.type = e.target.value; pd.size = null; applyProduct(); });
    cws.addEventListener('change', (e) => { pd.cw = e.target.value; applyProduct(); });
    $('pd-size').addEventListener('change', (e) => { pd.size = e.target.value; applyProduct(); });
    $('pd-angle').addEventListener('input', (e) => { pd.deg = +e.target.value; setFrozen(true); });
    $('pd-play').addEventListener('click', () => setFrozen(!pd.frozen));
    $('pd-add').addEventListener('click', addToBag);
  }

  function setFrozen(f) {
    if (!f) pd.t0 = performance.now() / 1000 - pd.deg * DEG / SPIN; // resume from the current angle
    pd.frozen = f;
    $('pd-play').textContent = f ? '▶ Spin again' : '❚❚ Freeze angle';
    $('pd-play').setAttribute('aria-pressed', String(f));
    syncUrl();
  }

  function openProduct(key, q) {
    const it = byKey[key], reg = regionOf[it.region];
    if (pd.key !== key) pd.r3d = Heritage3D.create(key);
    pd.key = key;
    pd.type = TYPES[q.get('type')] ? q.get('type') : 'poster';
    pd.cw = CW[q.get('cw')] ? q.get('cw') : 'dancheong';
    pd.size = q.get('size');
    pd.deg = q.has('a') ? ((+q.get('a') % 360) + 360) % 360 || 0 : 40;
    setFrozen(q.has('a') || reducedMotion);
    $('pd-eyebrow').textContent = `${reg.nameEn} · ${reg.nameKo}${it.unesco ? ' · UNESCO' : ''}`;
    $('pd-name').textContent = it.nameEn;
    $('pd-ko').textContent = it.nameKo;
    $('pd-meta').textContent = `${it.era} · ${it.place}`;
    $('pd-en').textContent = it.en;
    $('pd-ko-desc').textContent = it.ko;
    $('pd-visit').href = it.url;
    $('pd-crumb').textContent = it.nameEn;
    $('pd-region').textContent = reg.nameEn;
    $('pd-region').href = '#collection';
    $('pd-region').dataset.region = reg.key;
    document.title = `${it.nameEn} — ASCII poster, tee & tote | Korea in ASCII`;
    // more from the same region
    const same = ITEMS.filter((x) => x.region === it.region);
    const at = same.findIndex((x) => x.key === key);
    $('more-h').textContent = `More from ${reg.nameEn}`;
    $('more').replaceChildren(...[1, 2, 3, 4].map((d) => card(same[(at + d) % same.length], CW_KEYS[(at + d) % CW_KEYS.length])));
    dropDetached();
    applyProduct();
    track('view_item', { item_id: key });
  }

  function applyProduct() {
    const t = TYPES[pd.type], it = byKey[pd.key];
    if (!t.sizes.some((s) => s[0] === pd.size)) pd.size = t.sizes[pd.type === 'poster' ? 1 : pd.type === 'tee' ? 3 : 0][0];
    const size = t.sizes.find((s) => s[0] === pd.size);
    for (const r of document.querySelectorAll('#pd-types input')) r.checked = r.value === pd.type;
    for (const r of document.querySelectorAll('#pd-cws input')) r.checked = r.value === pd.cw;
    $('pd-cw-name').textContent = `${CW[pd.cw].name} · ${CW[pd.cw].ko}`;
    $('pd-size').replaceChildren(...t.sizes.map(([v, label, price]) => new Option(`${label}${price ? ` — $${price}` : ''}`, v, false, v === pd.size)));
    $('pd-price').textContent = money(size[2]);
    const wall = pd.type === 'wall';
    $('pd-size-row').hidden = wall || t.sizes.length < 2;
    $('pd-add').hidden = wall;
    $('pd-wp-form').hidden = !wall;
    $('pd-add').textContent = `Add to bag — ${money(size[2])}`;
    stage.dataset.type = pd.type;
    stage.style.setProperty('--tee', CW[pd.cw].tee);
    stage.classList.toggle('light-cloth', !!CW[pd.cw].light);
    if (pd.type === 'poster') {
      holder.poster.style.width = `calc(${size[3]} * var(--cm))`;
      holder.poster.style.aspectRatio = String(size[4]);
    }
    holder.wall.style.color = CW[pd.cw].text;
    holder[pd.type].append(pdCanvas);
    pdCanvas.setAttribute('aria-label', `${t.name} mockup: ${it.nameEn} in ASCII art, ${CW[pd.cw].name} colourway, angle ${Math.round(pd.deg)}°`);
    syncUrl();
  }

  function syncUrl() {
    if (!pd.key) return;
    const a = pd.frozen ? `&a=${Math.round(pd.deg)}` : '';
    history.replaceState(null, '', `#/design/${pd.key}?type=${pd.type}&cw=${pd.cw}&size=${pd.size}${a}`);
  }

  let lastAngleUi = 0;
  function renderProduct(now) {
    if (!pd.frozen) pd.deg = (((now - pd.t0) * SPIN) / DEG) % 360;
    if (!fitCanvas(pdCanvas)) return;
    drawPrint(pdCanvas.getContext('2d'), pdCanvas.width, pdCanvas.height, pd.r3d, byKey[pd.key], CW[pd.cw], TYPES[pd.type].layout, pd.deg * DEG);
    if (now - lastAngleUi > 0.2 || pd.frozen) {
      lastAngleUi = now;
      if (!pd.frozen) $('pd-angle').value = Math.round(pd.deg);
      $('pd-angle-val').textContent = `${Math.round(pd.deg)}°${pd.frozen ? ' · frozen' : ''}`;
    }
  }

  // ---------------------------------------------------------------------------
  // Bag (localStorage)
  // ---------------------------------------------------------------------------
  const BAG_KEY = 'korea-ascii-bag-v1';
  let bag = [];
  try { bag = JSON.parse(localStorage.getItem(BAG_KEY)) || []; } catch { bag = []; }
  if (!Array.isArray(bag)) bag = [];

  function saveBag() {
    try { localStorage.setItem(BAG_KEY, JSON.stringify(bag)); } catch { /* private mode: bag lives for this visit only */ }
    renderBag();
  }

  function addToBag() {
    const t = TYPES[pd.type], size = t.sizes.find((s) => s[0] === pd.size), deg = Math.round(pd.deg);
    const id = [pd.key, pd.type, pd.size, pd.cw, deg].join('|');
    const line = bag.find((l) => l.id === id);
    if (line) line.qty++;
    else {
      const th = document.createElement('canvas');
      th.width = 96; th.height = 128;
      const g = th.getContext('2d');
      g.fillStyle = pd.type === 'poster' ? CW[pd.cw].bg : CW[pd.cw].tee;
      g.fillRect(0, 0, 96, 128);
      const k = Math.min(96 / pdCanvas.width, 128 / pdCanvas.height);
      g.drawImage(pdCanvas, (96 - pdCanvas.width * k) / 2, (128 - pdCanvas.height * k) / 2, pdCanvas.width * k, pdCanvas.height * k);
      bag.push({ id, key: pd.key, type: pd.type, size: pd.size, sizeLabel: size[1], cw: pd.cw, deg, price: size[2], qty: 1, thumb: th.toDataURL('image/jpeg', 0.8) });
    }
    setFrozen(true); // what's in the bag is this exact angle
    track('add_to_cart', { item_id: pd.key, variant: id, price: size[2] });
    saveBag();
    openBag();
  }

  function renderBag() {
    const n = bag.reduce((s, l) => s + l.qty, 0);
    $('bag-count').textContent = n;
    $('bag-btn').setAttribute('aria-label', `Bag, ${n} item${n === 1 ? '' : 's'}`);
    $('bag-empty').hidden = n > 0;
    $('checkout').classList.toggle('disabled', n === 0);
    $('bag-sub').textContent = `$${bag.reduce((s, l) => s + l.qty * l.price, 0)}`;
    $('bag-lines').replaceChildren(...bag.map((l, i) => {
      const li = document.createElement('li'), it = byKey[l.key];
      li.innerHTML = `<img alt="" width="48" height="64"><div><p class="ln"></p><p class="lv"></p><div class="qty"><button type="button" data-d="-1" aria-label="One less">−</button><span></span><button type="button" data-d="1" aria-label="One more">+</button><button type="button" class="rm" data-d="rm">Remove</button></div></div><b class="lp"></b>`;
      li.querySelector('img').src = l.thumb;
      li.querySelector('.ln').textContent = it ? it.nameEn : l.key;
      li.querySelector('.lv').textContent = `${TYPES[l.type].name} · ${l.sizeLabel} · ${CW[l.cw]?.name} · ${l.deg}°`;
      li.querySelector('.qty span').textContent = l.qty;
      li.querySelector('.lp').textContent = `$${l.price * l.qty}`;
      li.dataset.i = i;
      return li;
    }));
  }

  $('bag-lines').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const i = +b.closest('li').dataset.i, d = b.dataset.d;
    if (d === 'rm') bag.splice(i, 1);
    else { bag[i].qty += +d; if (bag[i].qty < 1) bag.splice(i, 1); }
    saveBag();
    $('bag-close').focus();
  });

  const shell = [$('main'), document.querySelector('.top'), document.querySelector('.foot')];
  function openBag() {
    $('bag').hidden = false; $('scrim').hidden = false;
    requestAnimationFrame(() => document.body.classList.add('bag-open'));
    shell.forEach((el) => { el.inert = true; });
    $('bag-btn').setAttribute('aria-expanded', 'true');
    $('checkout-msg').textContent = '';
    $('bag-close').focus();
  }
  function closeBag() {
    document.body.classList.remove('bag-open');
    shell.forEach((el) => { el.inert = false; });
    $('bag-btn').setAttribute('aria-expanded', 'false');
    setTimeout(() => { $('bag').hidden = true; $('scrim').hidden = true; }, reducedMotion ? 0 : 250);
    $('bag-btn').focus();
  }
  $('bag-btn').addEventListener('click', openBag);
  $('bag-close').addEventListener('click', closeBag);
  $('scrim').addEventListener('click', closeBag);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('bag').hidden) closeBag(); });
  $('checkout').addEventListener('click', (e) => {
    e.preventDefault();
    if (!bag.length) return;
    track('begin_checkout', { value: bag.reduce((s, l) => s + l.qty * l.price, 0) });
    // TODO: POST the bag to a serverless fn that creates a Stripe Checkout session (or open the
    // STRIPE_PAYMENT_LINK_TODO) and, on payment, sends each line's print file to the POD partner.
    $('checkout-msg').textContent = 'Checkout is not connected in this prototype (Stripe Payment Link + print-on-demand partner TODO). Your bag is saved on this device.';
  });

  // ---------------------------------------------------------------------------
  // Free wallpaper (lead magnet)
  // ---------------------------------------------------------------------------
  function exportWallpaper(key, cw, yaw) {
    const c = document.createElement('canvas');
    c.width = 1170; c.height = 2532;
    drawPrint(c.getContext('2d'), c.width, c.height, Heritage3D.create(key), byKey[key], CW[cw], 'wall', yaw);
    const a = document.createElement('a');
    a.download = `korea-in-ascii-${key}-${cw}.png`;
    a.href = c.toDataURL('image/png');
    a.click();
  }
  for (const f of document.querySelectorAll('.wp-form')) {
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!f.checkValidity()) { f.reportValidity(); return; }
      const onProduct = f.id === 'pd-wp-form';
      const key = onProduct ? pd.key : wpLive.key, cw = onProduct ? pd.cw : wpLive.cw;
      const yaw = onProduct ? pd.deg * DEG : wpLive.yaw0 + (paused ? 0 : performance.now() / 1000 * SPIN);
      // ESP_TODO: send {email, design: key} to the mailing-list provider (double opt-in) here
      track('generate_lead', { item_id: key, colourway: cw });
      exportWallpaper(key, cw, yaw);
      f.querySelector('.form-msg').textContent = 'Wallpaper downloaded. (Prototype: your email was not sent anywhere.)';
    });
  }

  // ---------------------------------------------------------------------------
  // Home: grid, filters, hero
  // ---------------------------------------------------------------------------
  function card(it, cw) {
    const li = document.createElement('li');
    li.dataset.region = it.region;
    li.innerHTML = `<a class="card"><div class="thumb"><canvas aria-hidden="true"></canvas></div><div class="info"><h3></h3><p class="ko" lang="ko"></p><p class="from"></p></div></a>`;
    li.querySelector('a').href = `#/design/${it.key}?type=poster&cw=${cw}`;
    li.querySelector('h3').textContent = it.nameEn;
    li.querySelector('.ko').textContent = `${it.nameKo} · ${regionOf[it.region]?.nameEn || ''}`;
    li.querySelector('.from').textContent = `${CW[cw].name} · poster, tee, tote · from $${TYPES.poster.sizes[0][2]}*`;
    li.querySelector('.thumb').style.background = CW[cw].bg;
    addLive(li.querySelector('canvas'), it.key, cw, 'poster', 0.7 + (byKey[it.key].n * 1.3) % 6.28);
    return li;
  }
  $('grid').append(...ITEMS.map((it, i) => card(it, CW_KEYS[i % CW_KEYS.length])));

  function setFilter(reg) {
    for (const b of $('filters').children) b.setAttribute('aria-pressed', String(b.dataset.r === reg));
    for (const li of $('grid').children) li.hidden = reg !== 'all' && li.dataset.region !== reg;
  }
  $('filters').append(...[{ key: 'all', nameEn: 'All', nameKo: '전체' }, ...REGIONS].map((r) => {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.r = r.key;
    b.innerHTML = `${r.nameEn} <span lang="ko">${r.nameKo}</span>`;
    return b;
  }));
  $('filters').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setFilter(b.dataset.r); });
  setFilter('all');
  $('pd-region').addEventListener('click', (e) => setFilter(e.currentTarget.dataset.region));

  for (const cv of document.querySelectorAll('.hero-wall canvas')) addLive(cv, cv.dataset.live, cv.dataset.cw, cv.dataset.layout, 0.4);
  const wpLive = addLive($('wp-canvas'), 'gyeongbokgung', 'neon', 'wall', 0.9);
  $('wp-design').append(...ITEMS.map((it) => new Option(`${it.nameEn} · ${it.nameKo}`, it.key)));
  $('wp-design').value = wpLive.key;
  const wpLabel = () => $('wp-canvas').setAttribute('aria-label', `Phone wallpaper preview: ${byKey[wpLive.key].nameEn} in ASCII art`);
  wpLabel();
  $('wp-design').addEventListener('change', (e) => { wpLive.key = e.target.value; wpLive.r3d = null; wpLive.drawn = false; wpLabel(); });
  $('wp-canvas').parentElement.style.color = CW.neon.text;

  // ---------------------------------------------------------------------------
  // Motion toggle, routing, main loop
  // ---------------------------------------------------------------------------
  function setPaused(p) {
    paused = p;
    $('motion').setAttribute('aria-pressed', String(p));
    $('motion').firstChild.textContent = p ? '▶' : '❚❚';
    $('motion').title = p ? 'Play animation' : 'Pause animation';
    $('motion').querySelector('.sr').textContent = $('motion').title;
    lives.forEach((l) => { l.drawn = false; });
  }
  $('motion').addEventListener('click', () => setPaused(!paused));
  setPaused(paused);

  function route() {
    const m = location.hash.match(/^#\/design\/([a-z0-9]+)(?:\?(.*))?$/);
    const isProduct = !!(m && byKey[m[1]]);
    $('home').hidden = isProduct;
    $('product').hidden = !isProduct;
    if (isProduct) {
      openProduct(m[1], new URLSearchParams(m[2] || ''));
      window.scrollTo(0, 0);
      return;
    }
    pd.key = null;
    pdCanvas.remove();
    document.title = 'Korea in ASCII — Heritage Posters, Tees & Totes';
    const el = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (el) el.scrollIntoView(); else window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  window.addEventListener('resize', () => lives.forEach((l) => { l.drawn = false; }));
  buildOptions();
  renderBag();
  route();

  function loop(ms) {
    const now = ms / 1000, stop = performance.now() + 12;
    if (pd.key) renderProduct(now);
    let built = false;
    const due = lives.filter((l) => l.vis && (!paused || !l.drawn)).sort((a, b) => a.last - b.last);
    for (const l of due) {
      if (l.drawn && performance.now() > stop) break;
      if (!l.r3d) { if (built) continue; l.r3d = Heritage3D.create(l.key); built = true; } // one model build per frame
      renderLive(l, now);
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
