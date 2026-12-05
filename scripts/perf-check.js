#!/usr/bin/env node
// Core Web Vitals / animation cost check for the pages with live 3D ASCII canvases (optional: needs a
// Chromium + playwright-core, not part of the build). Serve the site first, e.g. `python3 -m http.server 8921`.
//   node scripts/perf-check.js                                   table + fail if over budget (pitch/perf-after.json +20%)
//   node scripts/perf-check.js --url http://localhost:8922 --out pitch/perf-before.json --no-budget
// Method: fresh context per run, CDP CPU throttling 4x on both profiles, phone 390x844 DPR 3 (touch) and
// desktop 1440x900 DPR 1; median of --runs (default 3). Per page and profile:
//   lcp ms (largest-contentful-paint at 5 s) + the LCP element, cls (layout-shift without input),
//   longMs = total long-task time in the first 5 s (tbt = the part over 50 ms per task),
//   frameMs = mean rAF interval during 5 s of idle animation (5-10 s), busy = main-thread busy % in that window,
//   heapMB = JS heap after 10 s (after a GC), kb = bytes transferred (cold cache, uncompressed static server).
// env: PLAYWRIGHT (playwright-core path), CHROME (browser binary)
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');

const PAGES = ['korea.html', 'places/gyeongbokgung.html', 'regions/busan.html', 'food/busan.html', 'food/index.html', 'seasons/winter.html', 'heritage.html', 'hangul.html'];
const PROFILES = {
  mobile: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
};
const METRICS = ['lcp', 'cls', 'longMs', 'tbt', 'frameMs', 'busy', 'heapMB', 'kb'];
// budget = AFTER * 1.2, but never tighter than AFTER + this slack (run-to-run noise on near-zero numbers)
const SLACK = { lcp: 150, cls: 0.01, longMs: 150, tbt: 100, frameMs: 3, busy: 6, heapMB: 2, kb: 5 };
const budgetOf = (m, base) => Math.max(base * 1.2, base + SLACK[m]);
assert.strictEqual(budgetOf('lcp', 1000), 1200); assert.strictEqual(budgetOf('cls', 0), 0.01); assert.strictEqual(budgetOf('kb', 10), 15);

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg('--url', 'http://localhost:8921').replace(/\/$/, '');
const OUT = arg('--out');
const RUNS = +arg('--runs', 3);
const ONLY = arg('--pages');
const BUDGET = path.join(__dirname, '..', 'pitch', 'perf-after.json');

let chromium;
try { ({ chromium } = require(process.env.PLAYWRIGHT || 'playwright-core')); } catch {
  try { ({ chromium } = require('/tmp/shot/node_modules/playwright-core')); } catch {
    console.error('perf-check: playwright-core not found (set PLAYWRIGHT=/path/to/node_modules/playwright-core). Skipped.');
    process.exit(2);
  }
}
const CHROME = process.env.CHROME || path.join(os.homedir(), '.cache/ms-playwright/chromium-1223/chrome-linux/chrome');

// registered before any page script: buffered LCP / layout shifts / long tasks
const OBSERVE = () => {
  const p = (window.__perf = { lcp: 0, lcpEl: '', cls: 0, long: [] });
  const tag = (el) => (el ? el.tagName.toLowerCase() + (el.id ? '#' + el.id : el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : '') : '');
  new PerformanceObserver((l) => { for (const e of l.getEntries()) { p.lcp = e.startTime; p.lcpEl = tag(e.element); } }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) p.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) p.long.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true });
};

async function measure(browser, prof, url) {
  const ctx = await browser.newContext(PROFILES[prof]);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const cdp = await ctx.newCDPSession(page);
  let bytes = 0;
  cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; });
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Performance.enable');
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.addInitScript(OBSERVE);
  await page.goto(url, { waitUntil: 'load' });
  const busyAt = async () => (await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'TaskDuration').value;
  await page.waitForFunction(() => performance.now() > 5000, null, { polling: 100, timeout: 30000 });
  const early = await page.evaluate(() => {
    const p = window.__perf, long = p.long.filter(([t]) => t < 5000);
    return { lcp: p.lcp, lcpEl: p.lcpEl, cls: p.cls, longMs: long.reduce((s, [, d]) => s + d, 0), tbt: long.reduce((s, [, d]) => s + Math.max(0, d - 50), 0) };
  });
  const b0 = await busyAt(), w0 = Date.now();
  const frameMs = await page.evaluate(() => new Promise((done) => {
    const t0 = performance.now(); let n = 0;
    const f = (t) => { n++; if (t - t0 < 5000) requestAnimationFrame(f); else done((t - t0) / n); };
    requestAnimationFrame(f);
  }));
  const busy = (100 * (await busyAt() - b0)) / ((Date.now() - w0) / 1000);
  await cdp.send('HeapProfiler.collectGarbage');
  const heap = (await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'JSHeapUsedSize').value;
  await ctx.close();
  return { ...early, frameMs, busy, heapMB: heap / 2 ** 20, kb: bytes / 1024, errors };
}

const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[s.length >> 1]; };
const round = (m, v) => +v.toFixed(m === 'cls' ? 4 : m === 'frameMs' || m === 'heapMB' ? 1 : 0);

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME });
  const res = {};
  let errs = 0;
  for (const pg of ONLY ? ONLY.split(',') : PAGES) {
    for (const prof of Object.keys(PROFILES)) {
      const runs = [];
      for (let i = 0; i < RUNS; i++) runs.push(await measure(browser, prof, `${BASE}/${pg}`));
      const r = { lcpEl: runs[0].lcpEl };
      for (const m of METRICS) r[m] = round(m, median(runs.map((x) => x[m])));
      const e = [...new Set(runs.flatMap((x) => x.errors))];
      if (e.length) { r.errors = e; errs += e.length; }
      (res[pg] ||= {})[prof] = r;
      process.stderr.write(`${pg} ${prof} done\n`);
    }
  }
  await browser.close();
  const base = !process.argv.includes('--no-budget') && fs.existsSync(BUDGET) ? JSON.parse(fs.readFileSync(BUDGET, 'utf8')).pages : null;
  const over = [];
  console.log(['page', 'profile', ...METRICS, 'lcp element'].join('\t'));
  for (const [pg, ps] of Object.entries(res)) for (const [prof, r] of Object.entries(ps)) {
    const cells = METRICS.map((m) => {
      const b = base && base[pg] && base[pg][prof] && base[pg][prof][m];
      if (b != null && r[m] > budgetOf(m, b)) { over.push(`${pg} ${prof} ${m} ${r[m]} > ${round(m, budgetOf(m, b))}`); return `${r[m]}!`; }
      return String(r[m]);
    });
    console.log([pg, prof, ...cells, r.lcpEl].join('\t'));
  }
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ method: 'scripts/perf-check.js: CPU 4x, mobile 390x844@3 / desktop 1440x900@1, median of ' + RUNS, url: BASE, date: new Date().toISOString().slice(0, 10), pages: res }, null, 1) + '\n');
  if (errs) console.error(`console errors: ${errs}`);
  if (over.length) { console.error('over budget:\n  ' + over.join('\n  ')); process.exit(1); }
  if (errs) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
