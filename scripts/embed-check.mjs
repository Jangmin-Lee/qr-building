// Browser self-check for embed.js: lazy loading, script-only form, bad key, link target.
// Run: python3 -m http.server 8814 & node scripts/embed-check.mjs  (needs playwright-core and Chromium; CHROME=path to override)
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const b = await chromium.launch({ executablePath: process.env.CHROME || process.env.HOME + '/.cache/ms-playwright/chromium-1223/chrome-linux/chrome' });
const p = await b.newPage({ viewport: { width: 390, height: 400 } });
const errs = []; p.on('pageerror', e => errs.push(e.message));
const loaded = []; p.on('request', r => loaded.push(r.url()));
await p.goto('http://localhost:8814/embed-demo.html'); await p.waitForTimeout(1200);
assert(!loaded.some(u => u.endsWith('heritage3d.js')), 'model must not load before a widget is near the viewport');
await p.evaluate(() => document.querySelector('.kia-embed-host').scrollIntoView()); await p.waitForTimeout(1500);
assert.equal(loaded.filter(u => u.endsWith('heritage3d.js')).length, 1);
const href = await p.evaluate(() => document.querySelector('.kia-embed-host > a').href);
assert.equal(href, 'http://localhost:8814/places/bulguksa.html');

const q = await b.newPage();
q.on('pageerror', e => errs.push(e.message));
await q.setContent(`<style>a{color:red!important}*{font-family:fantasy}</style><p>host</p>
<script async src="http://localhost:8814/embed.js" data-place="hallasan" data-theme="light"></script>
<script async src="http://localhost:8814/embed.js" data-place="nope<b>"></script>`);
await q.waitForTimeout(2500);
const r = await q.evaluate(() => [...document.querySelectorAll('.kia-embed-host')].map(h => ({
  a: h.querySelector('a').href, h3: h.shadowRoot.querySelector('h3').textContent, desc: h.shadowRoot.querySelector('.desc').textContent,
  canvas: !!h.shadowRoot.querySelector('canvas') })));
console.log(r);
assert.equal(r.length, 2);
assert.equal(r[0].h3, 'Hallasan Mountain'); assert(r[0].canvas); assert(r[0].a.endsWith('/places/hallasan.html'));
assert(r[1].desc.startsWith('Unknown place "nopeb"')); assert(!r[1].canvas);
assert.deepEqual(errs, []);
console.log('ok');
await b.close();
