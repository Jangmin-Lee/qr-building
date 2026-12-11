// Scripted visitor journeys: does each realistic path convert exactly once, with the right type, or not at all?
// Usage (docs/conversion.md §7):
//   python3 -m http.server 8971 &            # from the repo root
//   PW=/path/to/node_modules/playwright-core CHROME=/path/to/chrome node scripts/journeys.js [shots-dir]
// Per path and viewport (390x844, 1440x900) it asserts: one session_convert of the expected type (or none for
// bounce paths), no console errors, no request that leaves localhost. Prints a table; exit code 1 on any failure.
'use strict';
const PW = process.env.PW || '/tmp/shot/node_modules/playwright-core';
const CHROME = process.env.CHROME || `${process.env.HOME}/.cache/ms-playwright/chromium-1223/chrome-linux/chrome`;
const BASE = process.env.BASE || 'http://localhost:8971';
const SHOTS = process.argv[2] || '';
const { chromium } = require(PW);

const phone = (vp) => vp.width < 700;
const scrollTo = async (p, sel) => { await p.locator(sel).first().scrollIntoViewIfNeeded(); await p.waitForTimeout(300); };
const shot = async (p, vp, name) => { if (SHOTS) await p.screenshot({ path: `${SHOTS}/${name}-${vp.width}.png` }); };

// [name, expected session_convert type or null, steps(page, viewport), events that must also have been sent
//  ("event@slot" also checks the slot)]. "null" means no net conversion: session_convert then session_unconvert is fine.
const PATHS = [
  ['search → place → copy taxi card', 'copy', async (p) => {
    await p.goto(`${BASE}/places/gyeongbokgung.html`);
    await scrollTo(p, '[data-slot="taxi:gyeongbokgung"]');
    await p.click('[data-slot="taxi:gyeongbokgung"]');
  }],
  ['search → place → save taxi card offline', 'download', async (p, vp) => {
    await p.goto(`${BASE}/places/bulguksa.html`);
    await scrollTo(p, '[data-card-png="taxi-bulguksa"]');
    await shot(p, vp, 'taxi-card');
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-card-png="taxi-bulguksa"]')]);
    if (!/^korea-taxi-bulguksa\.png$/.test(dl.suggestedFilename())) throw new Error(`download name ${dl.suggestedFilename()}`);
    if (SHOTS) await dl.saveAs(`${SHOTS}/card-png-${vp.width}.png`);
  }],
  ['search → place → tickets CTA', 'affiliate', async (p) => {
    await p.goto(`${BASE}/places/seokguram.html`);
    await p.click('[data-slot="hero:tours"]');
  }],
  ['home → finder → place → ♡ save', 'save', async (p, vp) => {
    await p.goto(`${BASE}/korea.html`);
    await scrollTo(p, '#finder-out');
    await p.selectOption('#f-region', 'busan');
    await p.waitForTimeout(200);
    await p.click('#finder-out a.card.pick >> nth=0');
    await p.waitForLoadState('load');
    await p.click('.hero [data-save]');
    await p.waitForSelector('.save-toast');
    await shot(p, vp, 'toast');
  }, ['trip_pick_click', 'place_save']],
  ['home → finder card ♡ save', 'save', async (p, vp) => {
    await p.goto(`${BASE}/korea.html`);
    await scrollTo(p, '#finder-out');
    await p.click('#finder-out [data-save] >> nth=0');
    await p.waitForTimeout(300);
    await shot(p, vp, 'finder-save');
  }],
  ['region → Start here → ♡ save → My list → copy link', 'save', async (p, vp) => {
    await p.goto(`${BASE}/regions/seoul.html`);
    await scrollTo(p, '.starthere');
    await p.click('.starthere [data-save] >> nth=0');
    await shot(p, vp, 'starthere');
    await p.goto(`${BASE}/mylist.html`);
    await p.click('main [data-send-link] >> nth=0');
  }, ['list_share', 'list_view']],
  ['shared list URL → import', 'save', async (p) => {
    await p.goto(`${BASE}/mylist.html#list=bulguksa,hallasan,gamcheon`);
    await p.click('[data-import-add]');
  }, ['list_import']],
  ['place → phone bar / desktop box ♡ save', 'save', async (p, vp) => {
    await p.goto(`${BASE}/places/changdeokgung.html`);
    if (phone(vp)) {
      await scrollTo(p, '#book-h');
      await p.waitForSelector('.dock.on');
      await shot(p, vp, 'dock');
      await p.click('.dock [data-save]');
      await p.waitForTimeout(300);
      await shot(p, vp, 'dock-saved');
    } else {
      await scrollTo(p, '.sendbox');
      await p.click('.sendbox [data-save]');
      await p.waitForTimeout(300);
      await shot(p, vp, 'sendbox');
    }
  }],
  ['food page → copy order card', 'copy', async (p) => {
    await p.goto(`${BASE}/food/seoul.html`);
    await scrollTo(p, '[data-slot^="order:"]');
    await p.click('[data-slot^="order:"] >> nth=0');
  }],
  ['food page → save order card offline', 'download', async (p) => {
    await p.goto(`${BASE}/food/jeju.html`);
    await scrollTo(p, '[data-card-png^="order-"]');
    await Promise.all([p.waitForEvent('download'), p.click('[data-card-png^="order-"] >> nth=0')]);
  }],
  ['postcard make → download', 'download', async (p) => {
    await p.goto(`${BASE}/postcard.html?m=bulguksa#make`);
    await p.waitForTimeout(800);
    await scrollTo(p, '#download');
    await Promise.all([p.waitForEvent('download'), p.click('#download')]);
  }],
  ['place → copy taxi, tickets, ♡ save (3 conversions)', 'copy', async (p) => {
    await p.goto(`${BASE}/places/gamcheon.html`);
    await scrollTo(p, '[data-slot="taxi:gamcheon"]');
    await p.click('[data-slot="taxi:gamcheon"]');
    await p.goto(`${BASE}/places/gamcheon.html`);
    await p.click('[data-slot="hero:tours"]');
    await p.click('.hero [data-save]');
    await p.waitForTimeout(300);
    const types = await p.evaluate(() => JSON.parse(sessionStorage.getItem('kia_funnel')).types.join(','));
    if (types !== 'copy,affiliate,save') throw new Error(`per-type record ${types}`);
  }, ['text_copy', 'affiliate_click', 'place_save']],
  // conv-all levers 5-8
  ['search → place → strip: Copy Korean', 'copy', async (p, vp) => {
    await p.goto(`${BASE}/places/gyeongbokgung.html`);
    await shot(p, vp, 'strip');
    await p.click('.glance [data-slot="strip:taxi"][data-copy]');
    if (await p.evaluate(() => navigator.clipboard.readText()) !== '경복궁') throw new Error('clipboard');
  }, ['text_copy@strip:taxi']],
  ['search → place → strip: Save for offline', 'download', async (p, vp) => {
    await p.goto(`${BASE}/places/seongsan.html`);
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('.glance [data-slot="strip:taxi"][data-card-png]')]);
    if (dl.suggestedFilename() !== 'korea-taxi-seongsan.png') throw new Error(`download name ${dl.suggestedFilename()}`);
    if (SHOTS) await dl.saveAs(`${SHOTS}/strip-png-${vp.width}.png`);
  }, ['card_download@strip:taxi']],
  ['place ♡ save → toast → send to phone → copy link', 'save', async (p, vp) => {
    await p.goto(`${BASE}/places/bulguksa.html`);
    await p.click('.hero [data-save]');
    await p.waitForSelector('.save-toast a');
    await p.hover('.save-toast');
    await p.waitForTimeout(6800); // auto-hide is 6 s: hovering pauses it (WCAG 2.2.1)
    if (!(await p.$('.save-toast'))) throw new Error('toast hid while hovered');
    await shot(p, vp, 'toast-send');
    await p.click('.save-toast a');
    await p.waitForLoadState('load');
    await p.waitForTimeout(300);
    if (!(await p.evaluate(() => !!document.activeElement.closest('.ml-send')))) throw new Error('#send did not focus the send action');
    await shot(p, vp, 'send');
    await p.keyboard.press('Enter'); // the focused primary action: Copy link (or Share on a touch device with Web Share)
  }, ['place_save', 'toast_send_click', 'list_share']],
  ['shared list (utm_source=share) → welcome → add', 'save', async (p, vp) => {
    await p.goto(`${BASE}/mylist.html?utm_source=share&utm_medium=copy#list=bulguksa,hallasan,gamcheon`);
    await p.waitForSelector('.share-welcome');
    await shot(p, vp, 'welcome-list');
    await p.click('.ml-import [data-import-add]'); // the welcome line sits in the import box; its Add button is the action
    if (await p.isVisible('.share-welcome')) throw new Error('welcome stayed');
  }, ['share_landing_view', 'share_landing_click', 'list_import']],
  ['shared postcard → welcome → make your own', null, async (p, vp) => {
    await p.goto(`${BASE}/postcard.html?n=Mina&m=bulguksa&s=neon&f=story&utm_source=share&utm_medium=copy`);
    await p.waitForSelector('.share-welcome');
    await shot(p, vp, 'welcome-postcard');
    await p.click('.share-welcome a');
    await p.waitForTimeout(300);
    if (!(await p.evaluate(() => location.hash === '#make'))) throw new Error('CTA did not go to #make');
  }, ['share_landing_view', 'share_landing_click']],
  ['shared Hangul challenge → welcome → start lesson', null, async (p, vp) => {
    await p.goto(`${BASE}/hangul.html?read=gyeongbokgung&utm_source=share&utm_medium=copy`);
    await p.waitForSelector('.share-welcome');
    await shot(p, vp, 'welcome-hangul');
    await p.click('.share-welcome a');
    await p.waitForTimeout(300);
    if (!(await p.evaluate(() => location.hash === '#lesson-1'))) throw new Error('CTA did not go to #lesson-1');
  }, ['share_landing_view', 'share_landing_click']],
  ['place ♡ save then unsave = no save conversion', null, async (p) => {
    await p.goto(`${BASE}/places/hwaseong.html`);
    await p.click('.hero [data-save]');
    await p.waitForTimeout(200);
    await p.click('.hero [data-save]');
    await p.waitForTimeout(200);
    const f = await p.evaluate(() => JSON.parse(sessionStorage.getItem('kia_funnel')));
    if (f.convert || (f.types || []).length) throw new Error(`funnel still converted ${JSON.stringify(f)}`);
  }, ['place_save', 'place_unsave', 'session_unconvert']],
  ['bounce: land on a place and leave', null, async (p) => {
    await p.goto(`${BASE}/places/hwaseong.html`);
    await p.waitForTimeout(500);
  }],
  ['bounce: read the facts only', null, async (p) => {
    await p.goto(`${BASE}/places/hahoe.html`);
    await p.click('.glance a[href="#visit-h"] >> nth=0');
    await scrollTo(p, '.facts');
    await p.mouse.wheel(0, 1500);
    await p.waitForTimeout(500);
  }],
  ['browse: home → region → place, no action', null, async (p) => {
    await p.goto(`${BASE}/korea.html`);
    await p.goto(`${BASE}/regions/jeju.html`);
    await p.click('.starthere a.card, .starthere li a >> nth=0');
    await p.waitForLoadState('load');
    await p.click('.glance a[href="#taxi"]'); // looking at the taxi card is not a conversion; copying / saving it is
    await p.waitForTimeout(300);
  }],
];

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME });
  const rows = [];
  for (const vp of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    for (const [name, want, steps, also = []] of PATHS) {
      const ctx = await browser.newContext({ viewport: vp, acceptDownloads: true, isMobile: phone(vp), hasTouch: phone(vp) });
      await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
      const events = [], errors = [], external = [];
      await ctx.exposeBinding('__ev', (src, e) => events.push(e));
      // analytics.js binds the push it finds, so every event of every page passes through here first
      await ctx.addInitScript(() => { const a = []; a.push = function (...xs) { for (const x of xs) try { window.__ev(JSON.parse(JSON.stringify(x))); } catch (e) { /* */ } return Array.prototype.push.apply(this, xs); }; window.dataLayer = a; });
      await ctx.route('**/*', (r) => {
        const u = r.request().url();
        if (/^(data|blob):/.test(u) || u.startsWith(BASE)) return r.continue();
        external.push(u);
        return r.abort();
      });
      const p = await ctx.newPage();
      p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      p.on('pageerror', (e) => errors.push(String(e)));
      let fail = '';
      try { await steps(p, vp); await p.waitForTimeout(400); } catch (e) { fail = String(e.message || e).split('\n')[0]; }
      await ctx.close();
      const conv = events.filter((e) => e.event === 'session_convert'), un = events.filter((e) => e.event === 'session_unconvert').length;
      const got = conv.map((e) => e.type).join('+') + (un ? `-${un}` : '') || '-';
      const missing = also.filter((ev) => { const [n, slot] = ev.split('@'); return !events.some((e) => e.event === n && (!slot || e.slot === slot)); });
      if (missing.length && !fail) fail = `missing ${missing}`;
      const ok = !fail && !errors.length && !external.length && (want ? conv.length === 1 && !un && conv[0].type === want : conv.length === un);
      rows.push({ vp: `${vp.width}`, name, want: want || '-', got, src: conv.map((e) => e.source).join('+') || '-', n: events.length, err: errors.length, ext: external.length, ok, fail: fail || errors[0] || external[0] || '' });
    }
  }
  await browser.close();
  const w = (s, n) => String(s).padEnd(n).slice(0, n);
  console.log(`${w('vp', 5)}${w('path', 52)}${w('want', 10)}${w('got', 10)}${w('source', 16)}${w('events', 7)}${w('err', 4)}${w('ext', 4)}result`);
  for (const r of rows) console.log(`${w(r.vp, 5)}${w(r.name, 52)}${w(r.want, 10)}${w(r.got, 10)}${w(r.src, 16)}${w(r.n, 7)}${w(r.err, 4)}${w(r.ext, 4)}${r.ok ? 'PASS' : `FAIL ${r.fail}`}`);
  const bad = rows.filter((r) => !r.ok).length;
  console.log(`\n${rows.length - bad}/${rows.length} passed`);
  process.exit(bad ? 1 : 0);
})();
