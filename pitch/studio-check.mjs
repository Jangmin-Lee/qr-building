// Headless check for studio.html, the script used to verify this branch. Needs playwright-core and the
// Chromium path below; serve the site on :8815 first (python3 -m http.server 8815).
// usage: node studio-check.mjs frames <outdir> "tpl:item-or-region:t[:extra-query]" ...   -> full-res PNG frames
//        node studio-check.mjs record <tpl> <key>   -> records, decodes the file in a <video>, prints size/duration
import { chromium } from 'playwright-core';
import fs from 'fs';
const [mode, ...rest] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: process.env.HOME + '/.cache/ms-playwright/chromium-1223/chrome-linux/chrome' });
const p = await b.newPage({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && errs.push(m.text()));
const base = 'http://localhost:8815/studio.html';
if (mode === 'frames') {
  const [dir, ...specs] = rest;
  for (const s of specs) {
    const [tpl, k, t, extra = ''] = s.split(':');
    await p.goto(`${base}?tpl=${tpl}&${tpl === 'top5' ? 'region' : 'item'}=${k}&t=${t}&${extra}`); await p.waitForTimeout(700);
    const url = await p.evaluate(() => document.getElementById('video').toDataURL('image/png'));
    fs.writeFileSync(`${dir}/${tpl}-${k}-${t}.png`, Buffer.from(url.split(',')[1], 'base64'));
    console.log(s, 'ok');
  }
} else {
  const [tpl, k] = rest;
  await p.goto(`${base}?tpl=${tpl}&${tpl === 'top5' ? 'region' : 'item'}=${k}`); await p.waitForTimeout(800);
  const t0 = Date.now();
  await p.click('#rec');
  await p.waitForFunction(() => window.__lastRecording, null, { timeout: 60000, polling: 500 });
  const r = await p.evaluate(() => window.__lastRecording);
  // decode the file back in a <video> to check it plays and has the right size
  const meta = await p.evaluate(async () => {
    const v = document.createElement('video'); v.muted = true; v.src = document.getElementById('dl').href;
    await new Promise((res, rej) => { v.onloadedmetadata = res; v.onerror = () => rej(new Error('video error ' + v.error?.code)); });
    if (v.duration === Infinity) { v.currentTime = 1e9; await new Promise(res => { v.ontimeupdate = res; }); }
    return { w: v.videoWidth, h: v.videoHeight, dur: v.duration };
  });
  const dl = p.waitForEvent('download'); await p.click('#dl'); const d = await dl; await d.saveAs('/tmp/sf/rec.' + r.name.split('.').pop());
  console.log(JSON.stringify({ ...r, ...meta, wallSec: (Date.now() - t0) / 1000, status: await p.textContent('#rec-status') }));
}
console.log(errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no console errors'); await b.close();
