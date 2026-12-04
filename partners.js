// Partner one-pager: live signage preview (rotating model + QR that stamps the passport) for any item.
(() => {
  'use strict';
  const ITEMS = window.HERITAGE || [];
  const REGIONS = window.REGIONS || [];
  const $ = (id) => document.getElementById(id);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];

  const sel = $('sign-item');
  for (const r of REGIONS) {
    const og = document.createElement('optgroup');
    og.label = `${r.nameEn} · ${r.nameKo}`;
    for (const it of ITEMS.filter((i) => i.region === r.key)) og.appendChild(new Option(`${it.nameEn} · ${it.nameKo}`, it.key));
    sel.appendChild(og);
  }
  sel.value = 'bulguksa';

  const art = $('sign-art'), actx = art.getContext('2d');
  let r3d = null;
  function pick() {
    const it = ITEMS.find((i) => i.key === sel.value);
    const url = window.PassportCore.stampUrl(new URL('passport.html', location.href).href, it.key);
    $('sign-en').textContent = it.nameEn;
    $('sign-ko').textContent = it.nameKo;
    $('sign-test').href = url;
    r3d = window.Heritage3D.create(it.key);
    // QR: dark modules on the cream panel so every phone camera reads it
    const q = qrcode(0, 'M');
    q.addData(url, 'Byte');
    q.make();
    const n = q.getModuleCount(), cv = $('sign-qr'), m = Math.ceil(240 / (n + 4)), size = m * (n + 4);
    cv.width = cv.height = size;
    const g = cv.getContext('2d');
    g.fillStyle = '#f2efe6'; g.fillRect(0, 0, size, size);
    g.fillStyle = '#05060a';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect((c + 2) * m, (r + 2) * m, m, m);
  }
  sel.addEventListener('change', pick);
  $('sign-print').addEventListener('click', () => window.print());
  pick();

  let last = 0;
  function loop(ms) {
    const now = ms / 1000;
    if (r3d && now - last > 1 / 30) {
      last = now;
      const bw = Math.round(art.clientWidth * dpr), bh = Math.round(art.clientHeight * dpr);
      if (bw && bh) {
        if (art.width !== bw || art.height !== bh) { art.width = bw; art.height = bh; }
        const out = r3d.frame(bw, bh, 3.4 * dpr, 0.7 + (reducedMotion ? 0 : now * 0.3));
        actx.clearRect(0, 0, bw, bh);
        actx.drawImage(out.canvas, 0, 0);
      }
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
