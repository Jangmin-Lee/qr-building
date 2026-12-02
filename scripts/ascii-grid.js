// Image -> RGB character grid, the data format heritage.js draws as ASCII art.
// Shared by scripts/build-heritage.js and the heritage-ascii skill's preview script.
const sharp = require('sharp');

const CELL_BUDGET = 8000; // cells per photo
const CELL_ASPECT = 0.59; // character cell width / height

// flat = our own SVG illustration: more, smaller cells and a clean empty background
async function grid(file, flat = false) {
  const img = sharp(file).flatten({ background: '#000000' });
  const { width, height } = await img.metadata();
  const ratio = (height / width) * CELL_ASPECT;
  const budget = flat ? CELL_BUDGET * 2.5 : CELL_BUDGET;
  const cols = Math.max(40, Math.min(flat ? 280 : 170, Math.round(Math.sqrt(budget / ratio))));
  const rows = Math.max(24, Math.min(flat ? 220 : 140, Math.round(cols * ratio)));
  const data = await img.resize(cols, rows, { fit: 'fill', kernel: 'lanczos3' }).removeAlpha().raw().toBuffer();
  return { c: cols, r: rows, d: data.toString('base64'), ...(flat && { flat: true }) };
}

module.exports = { grid, CELL_ASPECT };
