(() => {
  'use strict';
  const ITEMS = window.HERITAGE || [];
  const REGIONS = window.REGIONS || [];
  const WIDTH = { s: 280, m: 360, l: 480 };
  const iframeH = (w) => Math.round(w * 0.75 + 180); // model 4:3 + text block; in an iframe the model takes what is left
  const BASE = new URL('.', location.href).href; // the snippet points wherever this page is hosted
  const $ = (id) => document.getElementById(id);
  const form = $('form');
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

  for (const r of REGIONS) {
    const g = document.createElement('optgroup');
    g.label = r.nameEn;
    for (const it of ITEMS.filter((x) => x.region === r.key)) g.append(new Option(it.nameEn, it.key));
    $('place').append(g);
  }
  const want = new URLSearchParams(location.search).get('place');
  $('place').value = ITEMS.some((x) => x.key === want) ? want : 'bulguksa';

  function update() {
    const key = $('place').value, it = ITEMS.find((x) => x.key === key);
    const theme = form.theme.value, size = form.size.value, fmt = form.fmt.value, w = WIDTH[size], h = iframeH(w);
    const page = `${BASE}places/${key}.html`, label = `${it.nameEn} in 3D ASCII · Korea in ASCII`;
    const credit = '3D ASCII by Korea in ASCII'; // brand anchor: Google treats keyword-rich widget links as link spam
    const src = `${BASE}embed.html?place=${key}&theme=${theme}`;
    $('code').value = fmt === 'script'
      ? `<a class="kia-embed" href="${page}" data-place="${key}" data-theme="${theme}" data-size="${size}">${credit}</a>\n<script async src="${BASE}embed.js"></script>`
      : `<iframe src="${esc(src)}" width="${w}" height="${h}" style="border:0;max-width:100%" loading="lazy" title="${esc(label)}"></iframe>\n<p><a href="${page}">${credit}</a></p>`;
    $('fmt-note').textContent = fmt === 'script'
      ? 'Works without JavaScript too: readers and search engines still get the link. Paste it several times for several places; the script loads once.'
      : 'For platforms that strip scripts. Keep the link line under the frame; it is the credit.';
    const f = $('frame');
    if (f.dataset.src !== src) { f.src = src; f.dataset.src = src; }
    f.width = w; f.height = h;
    $('stage').className = 'stage ' + theme;
    $('dims').textContent = `${w} × ${fmt === 'iframe' ? h : 'auto'} px`;
    $('copied').textContent = '';
    history.replaceState(null, '', '?place=' + key);
  }
  form.addEventListener('change', update);
  update();

  $('copy').addEventListener('click', async () => {
    const t = $('code');
    try { await navigator.clipboard.writeText(t.value); } catch { t.select(); document.execCommand('copy'); }
    $('copied').textContent = 'Copied. Paste it into your page’s HTML.';
  });
  $('code').addEventListener('focus', (e) => e.target.select());
})();
