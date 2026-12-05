// Screenshots og.html into og/<key>.jpg (1200x630 social cards) for every item, og/region-<key>.jpg per region,
// og/food-<region|index>.jpg, og/season-<key|index>.jpg and og/page-<key>.jpg (hand-written and hub pages).
// Needs a running static server and playwright-core with a Chromium (not a repo dependency):
//   python3 -m http.server 8802 & node scripts/build-og.mjs http://localhost:8802 [chromium path]
// OG_ONLY=<regex> renders only the cards whose file name matches, e.g. OG_ONLY=^page- for the page cards.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const [base = 'http://localhost:8802', exe] = process.argv.slice(2);
const win = {};
for (const f of ['heritage', 'seasons', 'food']) vm.runInNewContext(fs.readFileSync(new URL(`../data/${f}.js`, import.meta.url), 'utf8'), { window: win });
fs.mkdirSync(new URL('../og/', import.meta.url), { recursive: true });

const b = await chromium.launch(exe ? { executablePath: exe } : {});
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
const jobs = [...win.HERITAGE.map((it) => [`key=${it.key}`, it.key]), ...win.REGIONS.map((r) => [`region=${r.key}`, `region-${r.key}`]),
  ...[...Object.keys(win.FOOD_REGIONS), 'index'].map((k) => [`food=${k}`, `food-${k}`]), // only regions with dishes
  ...[...win.SEASONS.map((s) => s.key), 'index'].map((k) => [`season=${k}`, `season-${k}`]),
  // keep in step with PAGES in og.html; build-pages.js asserts every indexable page's og:image exists
  ...['home', 'map', 'places', 'postcard', 'hangul', 'kiosk', 'press', 'gallery'].map((k) => [`page=${k}`, `page-${k}`])]
  .filter(([, name]) => !process.env.OG_ONLY || new RegExp(process.env.OG_ONLY).test(name));
for (const [qs, name] of jobs) {
  await p.goto(`${base}/og.html?${qs}`);
  await p.waitForSelector('body[data-ready]');
  await p.screenshot({ path: fileURLToPath(new URL(`../og/${name}.jpg`, import.meta.url)), type: 'jpeg', quality: 82 });
}
await b.close();
console.log(`wrote ${jobs.length} cards to og/`);
