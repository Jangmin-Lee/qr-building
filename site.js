// Guide pages: draws every <canvas data-model> with the heritage3d.js renderer.
// data-spin canvases turn while on screen; card thumbnails turn on hover / focus only.
// data-focus="<region>" zooms the 'korea' map onto that region.
// data-season="<petals|rain|leaves|snow>" adds falling glyphs behind and in front of the model.
(() => {
  'use strict';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pace = Heritage3D.pace; // shared DPR cap / fps / adaptive quality (heritage3d.js)
  const SPIN = 0.22; // rad/s, same as heritage.html
  const views = [];
  // ad slots and partner-ID placeholders stay hidden until sold; ?sponsor=1 shows them for sales demos (hangul.js has the same rule)
  if (new URLSearchParams(location.search).get('sponsor') === '1') document.querySelectorAll('[data-ad-slot], [data-sponsor-only]').forEach((el) => { el.hidden = false; });

  function view(cv) {
    // w / h: CSS size from the ResizeObserver below, so the frame loop never reads layout
    const v = { cv, ctx: cv.getContext('2d'), r: null, on: false, hover: false, spin: cv.hasAttribute('data-spin'), t: 0, yaw0: 0.7, drawn: false, w: 0, h: 0 };
    v.draw = (now) => {
      const dpr = pace.dpr(), bw = Math.round(v.w * dpr), bh = Math.round(v.h * dpr);
      if (!bw || !bh) return;
      if (!v.r) v.r = Heritage3D.create(cv.dataset.model);
      if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
      const small = v.w < 500;
      const cell = (small ? 3.4 : window.innerWidth < 900 ? 3.2 : 4.5) * dpr * pace.cell;
      let yaw = v.yaw0 + v.t * SPIN, zoom = null;
      const g = cv.dataset.focus && v.r.regions && v.r.regions[cv.dataset.focus];
      if (g) {
        yaw = reduced ? 0 : 0.05 * Math.sin(v.t * 0.35);
        // zoomed in on the region so its real outline is readable, the surrounding land dimmed
        zoom = { at: g.at, r: g.r, e: 1, fit: Math.min(bw, bh) * 0.38, sx: bw * 0.5, sy: bh * 0.5, dim: 0.85 };
      }
      const out = v.r.frame(bw, bh, cell, yaw, zoom);
      v.ctx.clearRect(0, 0, bw, bh);
      if (cv.dataset.season) {
        v.fx = v.fx || Heritage3D.fx(cv.dataset.season);
        v.fx.step(reduced || !v.fxAt ? 0 : Math.min(0.1, now - v.fxAt), bw, bh);
        v.fxAt = now;
        v.fx.draw(v.ctx, false, dpr);
      }
      v.ctx.drawImage(out.canvas, 0, 0);
      if (v.fx) v.fx.draw(v.ctx, true, dpr);
      if (g) { // label over the raised region, like the map on heritage.html; data-label-pos="below" hangs it under the foot (Busan: above sits on Gyeongju)
        const below = cv.dataset.labelPos === 'below', [x, y] = out.project(below ? g.foot : g.at), c = v.ctx, fs = 13 * dpr;
        c.font = `700 ${fs}px ui-monospace, Menlo, Consolas, monospace`;
        c.textAlign = 'center';
        c.fillStyle = g.color;
        c.fillText(cv.dataset.label.toUpperCase().split('').join(' '), x, below ? y + fs * 2.6 : y - fs * 2.2);
        c.fillRect(x - dpr / 2, below ? y + fs * 0.4 : y - fs * 1.6, dpr, fs * 1.2);
      }
      v.drawn = true;
    };
    return v;
  }

  document.querySelectorAll('canvas[data-model]').forEach((cv) => {
    const v = view(cv);
    views.push(v);
    const host = cv.closest('a') || cv;
    host.addEventListener('pointerenter', () => { v.hover = true; });
    host.addEventListener('pointerleave', () => { v.hover = false; });
    host.addEventListener('focus', () => { v.hover = true; });
    host.addEventListener('blur', () => { v.hover = false; });
  });

  const io = new IntersectionObserver((es) => es.forEach((e) => {
    const v = views.find((x) => x.cv === e.target);
    v.on = e.isIntersecting;
  }), { rootMargin: '200px' });
  const ro = new ResizeObserver((es) => es.forEach((e) => {
    const v = views.find((x) => x.cv === e.target);
    v.w = e.contentRect.width; v.h = e.contentRect.height; v.drawn = false;
  }));
  views.forEach((v) => { io.observe(v.cv); ro.observe(v.cv); });
  window.addEventListener('resize', () => views.forEach((v) => { v.drawn = false; }));
  // thumbnails (no data-spin) wait until the page has loaded and gone idle: the hero and the text come first
  let thumbs = false;
  const idle = window.requestIdleCallback || ((f) => setTimeout(f, 200));
  window.addEventListener('load', () => idle(() => { thumbs = true; }, { timeout: 1500 }));

  // one loop for all canvases, at most pace.fps (30 unless the device is slow); one first frame per tick so the page stays responsive
  let last = 0;
  function loop(ms) {
    requestAnimationFrame(loop);
    if (!pace.tick(ms)) return;
    const now = ms / 1000, dt = Math.min(0.1, now - last);
    if (dt < 1 / (pace.fps + 1)) return;
    last = now;
    let fresh = 0;
    for (const v of views) {
      if (!v.on) continue;
      const moving = !reduced && (v.spin || v.hover);
      if (moving) v.t += dt;
      if (moving || !v.drawn) {
        if (!v.drawn && (++fresh > 1 || (!v.spin && !thumbs))) continue;
        if (v.drawn) pace.drew(); // one-off first frames (mesh build) are not judged by pace
        v.draw(now);
      }
    }
  }
  requestAnimationFrame(loop);

  // season calendars: mark this month
  const m = document.querySelector(`.cal [data-month="${new Date().getMonth() + 1}"]`);
  if (m) { m.classList.add('now'); m.setAttribute('aria-current', 'date'); }

  // Recently viewed: place pages remember themselves on this device only (korea.js shows the same list on the home);
  // pages with #recent (region guides) list them. Entries are { k: place key, n: name as shown on that page }.
  const RECENT = 'recentPlaces';
  let recent = [];
  try { recent = JSON.parse(localStorage.getItem(RECENT)) || []; } catch { /* private mode / bad JSON */ }
  recent = Array.isArray(recent) ? recent.filter((r) => r && /^[a-z0-9]+$/.test(r.k) && typeof r.n === 'string') : [];
  const here = location.pathname.match(/\/places\/([a-z0-9]+)\.html$/), h1 = document.querySelector('h1');
  if (here && h1) {
    recent = [{ k: here[1], n: h1.textContent.trim() }, ...recent.filter((r) => r.k !== here[1])].slice(0, 8);
    try { localStorage.setItem(RECENT, JSON.stringify(recent)); } catch { /* private mode */ }
  }
  const recentEl = document.getElementById('recent');
  if (recentEl && recent.length) {
    recentEl.querySelector('ul').replaceChildren(...recent.slice(0, 6).map((r) => {
      const li = document.createElement('li'), a = li.appendChild(document.createElement('a'));
      a.href = `../places/${r.k}.html`; a.dataset.track = 'recent_place_click'; a.dataset.key = r.k; a.textContent = `${r.n} →`;
      return li;
    }));
    recentEl.hidden = false;
    recentEl.querySelector('.recent-clear').addEventListener('click', () => {
      try { localStorage.removeItem(RECENT); } catch { /* private mode */ }
      recentEl.hidden = true;
    });
  }

  // Copy the Korean name for taxi / map apps, or the order phrase on food pages
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-copy]');
    if (b) {
      b.dataset.label ||= b.textContent; // button text is localized by the page
      // data-track: text_copy (taxi / order card) or press_text_copy (press kit), so press copies are not conversions
      (window.dataLayer = window.dataLayer || []).push({ event: b.dataset.track, text: b.dataset.copy, page: location.pathname, ...(b.dataset.slot && { slot: b.dataset.slot }) });
      try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = b.dataset.copied || 'Copied ✓'; } catch { b.textContent = b.dataset.copy; }
      setTimeout(() => { b.textContent = b.dataset.label; }, 1800);
      return;
    }
    // data-share buttons only label their event here: share.js sends page_share once the share is done
    const t = e.target.closest('[data-track]:not([data-share])');
    if (!t) return;
    // one push per click; affiliate placeholders (data-track="affiliate_click") go nowhere until partner links exist
    const a = { ...(t.dataset.slot && { slot: t.dataset.slot }), ...(t.dataset.affiliate && { partner: t.dataset.affiliate }) };
    (window.dataLayer = window.dataLayer || []).push({ event: t.dataset.track, page: location.pathname, ...(t.dataset.key && { key: t.dataset.key }), ...a });
    if (t.dataset.affiliate && t.getAttribute('href') === '#') e.preventDefault();
    if (t.dataset.cardPng) saveCard(t);
  });

  // "Save card for offline": the taxi / order card as a PNG, drawn here on the device, for when there is no data
  function saveCard(b) {
    const W = 1080, H = 1350, c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = W; c.height = H;
    g.fillStyle = '#fffdf6'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#c8102e'; g.fillRect(0, 0, W, 24);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const font = (w, px, fam) => { g.font = `${w} ${px}px ${fam}`; };
    const KO = '"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic","WenQuanYi Zen Hei",sans-serif';
    const fit = (text, w, max, fam) => { let px = max; do { font(w, px, fam); px -= 4; } while (g.measureText(text).width > W - 120 && px > 24); };
    g.fillStyle = '#111'; fit(b.dataset.ko, 800, 180, KO); g.fillText(b.dataset.ko, W / 2, H * (b.dataset.say ? 0.36 : 0.42));
    // taxi cards: the whole request in Korean ("경복궁으로 가 주세요"), as on the page, so the driver can read it off the phone
    if (b.dataset.say) { g.fillStyle = '#c8102e'; fit(b.dataset.say, 700, 84, KO); g.fillText(b.dataset.say, W / 2, H * 0.50); }
    g.fillStyle = '#333'; fit(b.dataset.line, 500, 52, 'system-ui,sans-serif'); g.fillText(b.dataset.line, W / 2, H * 0.62);
    g.fillStyle = '#666'; fit(b.dataset.place, 500, 40, 'system-ui,sans-serif'); g.fillText(b.dataset.place, W / 2, H * 0.70);
    font(400, 28, 'ui-monospace,monospace'); g.fillText('Korea in ASCII', W / 2, H - 60);
    c.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = `korea-${b.dataset.cardPng}.png`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      b.dataset.label ||= b.textContent;
      b.textContent = b.dataset.done;
      setTimeout(() => { b.textContent = b.dataset.label; }, 2400);
    }, 'image/png');
  }
})();
