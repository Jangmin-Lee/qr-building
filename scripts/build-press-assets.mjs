// Renders the press-kit model PNGs: press/models/<key>-dark.png (site background) and <key>-transparent.png,
// 1080x1080, for the 8 signature models below (one or more per region). press.html lists whatever is in press/models/.
// Needs a running static server and playwright-core with a Chromium (not a repo dependency):
//   python3 -m http.server 8802 & node scripts/build-press-assets.mjs http://localhost:8802 [chromium path]
import { chromium } from 'playwright-core';
import fs from 'node:fs';

const SIGNATURE = ['gyeongbokgung', 'hwaseong', 'jeonjuhanok', 'hahoe', 'bulguksa', 'seokguram', 'gamcheon', 'seongsan'];
const [base = 'http://localhost:8802', exe] = process.argv.slice(2);
const dir = new URL('../press/models/', import.meta.url);
const b = await chromium.launch(exe ? { executablePath: exe } : {});
const p = await b.newPage();
await p.goto(`${base}/og.html`); // loads heritage3d.js and the data files
await p.waitForSelector('body[data-ready]');
const out = []; // render everything before touching press/models/, so a failed run keeps the committed PNGs
for (const key of SIGNATURE) {
  for (const bg of ['dark', 'transparent']) {
    const url = await p.evaluate(([k, dark]) => {
      const c = document.createElement('canvas'), g = c.getContext('2d');
      c.width = c.height = 1080;
      if (dark) { g.fillStyle = '#05060a'; g.fillRect(0, 0, 1080, 1080); }
      g.drawImage(Heritage3D.create(k).frame(1080, 1080, 6, 0.7).canvas, 0, 0);
      return c.toDataURL('image/png');
    }, [key, bg === 'dark']);
    out.push([`${key}-${bg}.png`, Buffer.from(url.split(',')[1], 'base64')]);
  }
}
await b.close();
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });
for (const [name, buf] of out) fs.writeFileSync(new URL(name, dir), buf);
console.log(`wrote ${SIGNATURE.length * 2} PNGs to press/models/`);
