// Renders an image as the ASCII art heritage.html would draw, into a PNG you can look at.
//   node .claude/skills/heritage-ascii/scripts/preview.js <image> <out.png> [--flat]
// --flat: treat it as our own illustration (more, smaller cells; black stays empty).
const path = require('path');
const sharp = require('sharp');
const { grid, CELL_ASPECT } = require(path.join(__dirname, '../../../../scripts/ascii-grid'));

// Same character and colour rules as decode() / liftColor() in heritage.js; keep them in sync.
const RAMP = ' .:-=+*#%@';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
function hash(a, b) {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul((b | 0) + 0x9e37, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min, s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function lift(r, g, b) {
  const [h, s, l] = rgbToHsl(r, g, b);
  return `hsl(${Math.round(h)} ${Math.round(s * Math.min(1, 0.4 + l * 2) * 100)}% ${Math.round((0.28 + 0.72 * Math.pow(l, 0.75)) * 100)}%)`;
}

(async () => {
  const [src, out] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  if (!src || !out) { console.error('usage: preview.js <image> <out.png> [--flat]'); process.exit(1); }
  const flat = process.argv.includes('--flat');
  const g = await grid(src, flat);
  const bin = Buffer.from(g.d, 'base64');
  const ch = flat ? 9 : 12, cw = ch * CELL_ASPECT;
  const parts = [];
  for (let i = 0; i < g.c * g.r; i++) {
    const r = bin[i * 3], gg = bin[i * 3 + 1], b = bin[i * 3 + 2];
    const lum = (0.2126 * r + 0.7152 * gg + 0.0722 * b) / 255;
    const idx = flat && lum < 0.04 ? 0
      : clamp(Math.floor(Math.pow(lum, 0.6) * (RAMP.length - 1) + 0.8 + (hash(i, 7) - 0.5) * (flat ? 0 : 0.9)), 1, RAMP.length - 1);
    if (!idx) continue;
    const x = ((i % g.c) + 0.5) * cw, y = (Math.floor(i / g.c) + 0.5) * ch;
    parts.push(`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" fill="${lift(r, gg, b)}">${RAMP[idx]}</text>`);
  }
  const W = Math.ceil(g.c * cw), H = g.r * ch;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#05060a"/>
<g font-family="Consolas, Menlo, monospace" font-weight="700" font-size="${ch}" text-anchor="middle" dominant-baseline="central">${parts.join('')}</g></svg>`;
  await sharp(Buffer.from(svg)).png().toFile(out);
  console.log(`${g.c}x${g.r} cells -> ${out}`);
})();
