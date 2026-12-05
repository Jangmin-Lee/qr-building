/*! Korea in ASCII — embeddable 3D ASCII landmark widget. Free with the attribution link kept visible.
 * Recommended snippet (the link stays in your HTML, so it works without JS too):
 *   <a class="kia-embed" href="https://<site>/places/bulguksa.html" data-place="bulguksa" data-theme="dark" data-size="m">3D ASCII by Korea in ASCII</a>
 *   <script async src="https://<site>/embed.js"></script>
 * Short form: <script async src="https://<site>/embed.js" data-place="bulguksa" data-theme="light"></script>
 * The model and data (heritage3d.js, data/heritage.js) load only when a widget scrolls near the viewport.
 */
(() => {
  'use strict';
  const me = document.currentScript;
  const G = window.__kiaEmbed || (window.__kiaEmbed = { widgets: [], lib: null, loop: false });
  if (!G.base && me && me.src) G.base = new URL('.', me.src).href;
  const BASE = G.base || new URL('.', location.href).href;
  const SIZES = { s: 280, m: 360, l: 480 }; // max card width, css px
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SPIN = 0.35; // rad/s
  const FPS = 30;

  const CSS = `
:host{all:initial;display:block;margin:1.5em auto;max-width:var(--w);width:100%;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI","Apple SD Gothic Neo","Malgun Gothic",sans-serif;-webkit-font-smoothing:antialiased}
.card{--bg:#0b0d14;--fg:#ece9e2;--mut:#a3a092;--line:rgba(255,255,255,.12);background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:12px;overflow:hidden;box-shadow:0 6px 24px rgba(0,0,0,.18)}
.card.light{--bg:#f7f4ec;--fg:#17181c;--mut:#55534b;--line:rgba(0,0,0,.14)}
.bar{display:flex;height:4px}.bar i{flex:1}
.view{position:relative;aspect-ratio:4/3;background:#05060a;margin:0}
.light .view{margin:10px 10px 0;border-radius:8px;overflow:hidden}
:host(.fill) .card{box-sizing:border-box;height:100vh;display:flex;flex-direction:column;box-shadow:none}
:host(.fill) .view{aspect-ratio:auto;flex:1;min-height:0}
canvas{display:block;width:100%;height:100%}
.ctl{position:absolute;right:8px;bottom:8px;width:32px;height:32px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:rgba(5,6,10,.7);color:#f2efe6;font:14px/1 ui-monospace,monospace;cursor:pointer;display:grid;place-items:center;padding:0}
.ctl:focus-visible,::slotted(a:focus-visible){outline:2px solid #e8b23a;outline-offset:2px}
.txt{padding:12px 14px 12px}
.meta{margin:0 0 4px;font:600 10.5px/1.3 ui-monospace,"SF Mono",Menlo,Consolas,monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--mut)}
.u{color:#e8b23a}.light .u{color:#8a5a00}
h3{margin:0;font-size:16px;line-height:1.25;font-weight:700}
.ko{margin:2px 0 0;font-size:13px;color:var(--mut)}
.desc{margin:6px 0 10px;font-size:13px;line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.att{display:flex;align-items:center;gap:6px;border-top:1px solid var(--line);padding-top:9px;font:11.5px/1.3 ui-monospace,"SF Mono",Menlo,Consolas,monospace;color:var(--mut)}
@media (max-width:340px){h3{font-size:15px}.desc{font-size:12.5px}}`;
  const DANCHEONG = ['#d9473a', '#3fa36a', '#3b7cc4', '#e8b23a', '#f2efe6'];

  // --- library: model + data, loaded once per page, only when needed ---
  function loadScript(src) {
    return new Promise((ok, fail) => {
      const s = document.createElement('script');
      s.src = BASE + src; s.async = true; s.onload = ok; s.onerror = () => fail(new Error('kia-embed: could not load ' + src));
      document.head.appendChild(s);
    });
  }
  const lib = () => G.lib || (G.lib = Promise.all([
    window.HERITAGE ? 0 : loadScript('data/heritage.js'),
    window.Heritage3D ? 0 : loadScript('heritage3d.js'),
  ]));

  // --- mount ---
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => {
    for (const e of es) { const w = e.target.__kia; if (w) { w.visible = e.isIntersecting; if (w.visible) start(w); } }
    kick();
  }, { rootMargin: '200px' }) : null;

  function mount(el) {
    if (el.dataset.kia) return;
    el.dataset.kia = '1';
    const key = String(el.dataset.place || '').toLowerCase().replace(/[^a-z0-9-]/g, '');
    const theme = el.dataset.theme === 'light' ? 'light' : 'dark';
    const w = SIZES[el.dataset.size] || (el.dataset.size === 'fill' ? 9999 : SIZES.m);
    let a = el.tagName === 'A' ? el : null;
    if (!a) { a = document.createElement('a'); a.textContent = '3D ASCII by Korea in ASCII'; }
    a.href = BASE + 'places/' + key + '.html'; // canonical place page; the attribution backlink
    a.target = '_blank'; a.rel = 'noopener';
    a.style.cssText = 'color:inherit;font:inherit;text-decoration:underline;text-underline-offset:2px'; // host-page link styles would beat ::slotted
    const host = document.createElement('div');
    host.className = 'kia-embed-host';
    host.style.setProperty('--w', w + 'px');
    if (w > 1000) { host.style.margin = '0'; host.classList.add('fill'); } // fill: the iframe page; the model takes the height left
    el.parentNode.insertBefore(host, el);
    host.appendChild(a); // stays in light DOM, shown through the slot
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>${CSS}</style><figure class="card ${theme}" role="group" style="margin:0">
<div class="bar" aria-hidden="true">${DANCHEONG.map((c) => `<i style="background:${c}"></i>`).join('')}</div>
<div class="view"><button class="ctl" type="button" hidden></button></div>
<figcaption class="txt"><p class="meta"></p><h3>Korea in ASCII</h3><p class="ko"></p><p class="desc">Loading 3D model…</p>
<p class="att" style="margin:0"><span aria-hidden="true">▚</span><span><slot></slot> ↗</span></p></figcaption></figure>`;
    const wdg = { key, root, host, a, visible: !io, playing: !reduced, yaw: 0.7, r: null, started: false, last: 0, drawn: false };
    host.__kia = wdg;
    G.widgets.push(wdg);
    if (io) io.observe(host); else start(wdg);
  }

  function start(w) {
    if (w.started) return;
    w.started = true;
    lib().then(() => {
      const it = (window.HERITAGE || []).find((x) => x.key === w.key);
      const $ = (s) => w.root.querySelector(s);
      if (!it) { $('.desc').textContent = 'Unknown place "' + w.key + '". Pick one at Korea in ASCII.'; w.a.href = BASE + 'embed-builder.html'; return; }
      const reg = (window.REGIONS || []).find((r) => r.key === it.region);
      $('.meta').innerHTML = '';
      $('.meta').append((reg ? reg.nameEn : it.place) + ' · ' + it.era);
      if (it.unesco) { const u = document.createElement('span'); u.className = 'u'; u.textContent = ' · UNESCO'; $('.meta').append(u); }
      $('h3').textContent = it.nameEn;
      $('.ko').textContent = it.nameKo;
      $('.ko').lang = 'ko';
      $('.desc').textContent = (it.en.match(/^.+?[.!?](?=\s|$)/) || [it.en])[0];
      $('figure').setAttribute('aria-label', '3D ASCII model of ' + it.nameEn);
      w.a.setAttribute('aria-label', it.nameEn + ' guide on Korea in ASCII (opens in new tab)');
      w.r = Heritage3D.create(it.key);
      const cv = w.r.canvas;
      cv.setAttribute('aria-hidden', 'true');
      const ctl = $('.ctl');
      $('.view').prepend(cv);
      ctl.hidden = false;
      const sync = () => {
        ctl.textContent = w.playing ? '❚❚' : '▶';
        ctl.setAttribute('aria-label', (w.playing ? 'Pause' : 'Play') + ' rotation');
      };
      ctl.onclick = () => { w.playing = !w.playing; sync(); kick(); };
      sync();
      draw(w);
      kick();
    }, (e) => { w.root.querySelector('.desc').textContent = 'Could not load the 3D model.'; console.warn(e); });
  }

  function draw(w) {
    const v = w.root.querySelector('.view');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = v.clientWidth, ch = v.clientHeight;
    if (!cw || !ch) return;
    // ~80 glyph columns whatever the card size
    w.r.frame(Math.round(cw * dpr), Math.round(ch * dpr), Math.max(2.6, Math.min(4.5, cw / 80)) * dpr, w.yaw);
    w.drawn = true;
  }

  // one shared loop for every widget on the page; stops when nothing visible is playing
  function kick() {
    if (G.loop || !G.widgets.some((w) => w.r && w.visible && w.playing)) return;
    G.loop = true;
    let prev = performance.now();
    const tick = (now) => {
      const active = G.widgets.filter((w) => w.r && w.visible && w.playing);
      if (!active.length || document.hidden) { G.loop = false; return; }
      const dt = Math.min(0.1, (now - prev) / 1000);
      if (dt >= 1 / FPS - 0.004) {
        prev = now;
        for (const w of active) { w.yaw += dt * SPIN; draw(w); }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  if (!G.vis) { G.vis = true; document.addEventListener('visibilitychange', kick); addEventListener('resize', () => G.widgets.forEach((w) => w.r && draw(w))); }

  function scan() { document.querySelectorAll('a.kia-embed[data-place]').forEach(mount); }
  if (me && me.dataset.place) mount(me);
  scan();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan);
})();
