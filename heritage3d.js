// Rotating 3D heritage models drawn as ASCII: a tiny software rasterizer (z-buffer, Gouraud
// shading) renders into a grid of cells; each cell becomes a shaded glyph, and edges in the
// depth/light buffers become outline glyphs ( | / \ - ) so the shapes read as solid objects.
(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const RAMP = ' .:-=+*#%@';
  const GLYPHS = RAMP + '|/\\_';
  const CELL_ASPECT = 0.59;
  const FONT_STACK = 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace';
  const PITCH = 0.4; // camera looks down ~23°
  const SS = 2; // samples per cell side
  const LIGHT = norm3(-0.45, 0.75, 0.5); // view space, upper left, toward the viewer
  const HALF = norm3(LIGHT[0], LIGHT[1], LIGHT[2] + 1);
  const FILL = norm3(0.6, -0.15, 0.8); // soft fill from the lower right

  // ---------------------------------------------------------------------------
  // Mesh building
  // ---------------------------------------------------------------------------
  const C = (hex) => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
  const RED = C(0xb5392c), WOOD = C(0x4e1d16), GREEN = C(0x2f8f6a), BLUE = C(0x2f6fb0);
  const YELLOW = C(0xd9a52e), CREAM = C(0xe6dfcb), TILE = C(0x5b6272), RIDGE = C(0xd8d8d2), RIM = C(0xc9ccd2);
  const STONE = [C(0xd8ccb0), C(0xcbbd9f), C(0xe2d7be), C(0xc2b497)];

  function mesh() { return { p: [], n: [], c: [], i: [] }; }
  function vert(m, x, y, z, nx, ny, nz, c) {
    m.p.push(x, y, z); m.n.push(nx, ny, nz); m.c.push(c[0], c[1], c[2]);
    return m.p.length / 3 - 1;
  }
  function face(m, pts, col) {
    const [a, b] = pts, d = pts[pts.length - 1];
    const n = norm3(
      (b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]),
      (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]),
      (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]));
    const k = pts.map((q) => vert(m, q[0], q[1], q[2], n[0], n[1], n[2], col));
    for (let j = 1; j < k.length - 1; j++) m.i.push(k[0], k[j], k[j + 1]);
  }
  // box standing on (cx, y0, cz), size sx·sy·sz, turned by yaw around its vertical axis
  function box(m, cx, y0, cz, sx, sy, sz, col, yaw = 0) {
    const c = Math.cos(yaw), s = Math.sin(yaw), hx = sx / 2, hz = sz / 2;
    const P = (x, y, z) => [cx + x * c + z * s, y0 + y, cz - x * s + z * c];
    const v = [P(-hx, 0, -hz), P(hx, 0, -hz), P(hx, 0, hz), P(-hx, 0, hz), P(-hx, sy, -hz), P(hx, sy, -hz), P(hx, sy, hz), P(-hx, sy, hz)];
    face(m, [v[4], v[5], v[6], v[7]], col);
    face(m, [v[0], v[1], v[5], v[4]], col);
    face(m, [v[1], v[2], v[6], v[5]], col);
    face(m, [v[2], v[3], v[7], v[6]], col);
    face(m, [v[3], v[0], v[4], v[7]], col);
  }
  const boxA = (m, x0, y0, z0, x1, y1, z1, col) => box(m, (x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, col);

  function cyl(m, cx, cz, r, y0, y1, col, seg = 10) {
    for (let k = 0; k < seg; k++) {
      const a0 = (k / seg) * TAU, a1 = ((k + 1) / seg) * TAU;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const i0 = vert(m, cx + r * c0, y0, cz + r * s0, c0, 0, s0, col);
      const i1 = vert(m, cx + r * c1, y0, cz + r * s1, c1, 0, s1, col);
      const i2 = vert(m, cx + r * c1, y1, cz + r * s1, c1, 0, s1, col);
      const i3 = vert(m, cx + r * c0, y1, cz + r * s0, c0, 0, s0, col);
      m.i.push(i0, i1, i2, i0, i2, i3);
    }
  }

  // surface of revolution; prof = [[r, y], ...] bottom to top
  function lathe(m, prof, seg, colorAt, wobble) {
    const base = m.p.length / 3;
    for (let j = 0; j < prof.length; j++) {
      const up = prof[Math.min(prof.length - 1, j + 1)], dn = prof[Math.max(0, j - 1)];
      const [nr, ny] = norm2(up[1] - dn[1], -(up[0] - dn[0]));
      for (let k = 0; k <= seg; k++) {
        const a = (k / seg) * TAU, y = prof[j][1], r = prof[j][0] * wobble(a, y);
        vert(m, r * Math.cos(a), y, r * Math.sin(a), nr * Math.cos(a), ny, nr * Math.sin(a), colorAt(a, y));
      }
    }
    for (let j = 0; j < prof.length - 1; j++) for (let k = 0; k < seg; k++) {
      const a = base + j * (seg + 1) + k, c = a + seg + 1;
      m.i.push(a, a + 1, c + 1, a, c + 1, c);
    }
  }

  // flat ring of quads (used for the jar's open mouth)
  function plaza(m, R, rings, seg, colAt) {
    for (let j = 0; j < rings; j++) for (let k = 0; k < seg; k++) {
      const r0 = (R * j) / rings, r1 = (R * (j + 1)) / rings, a0 = (k / seg) * TAU, a1 = ((k + 1) / seg) * TAU;
      face(m, [[r0 * Math.cos(a0), 0, r0 * Math.sin(a0)], [r1 * Math.cos(a0), 0, r1 * Math.sin(a0)],
        [r1 * Math.cos(a1), 0, r1 * Math.sin(a1)], [r0 * Math.cos(a1), 0, r0 * Math.sin(a1)]], colAt(j, k));
    }
  }

  // Korean hipped roof: concave slopes, eaves curling up toward the corners, tile rows running
  // down the slope, a pale rim of end tiles along the eaves.
  function roof(m, A, B, y0, H, up, ridge, col = TILE, rip = 0.13) {
    const step = Math.min(0.3, B / 6), pitch = 1.1;
    const height = (x, z) => {
      const ax = Math.abs(x), az = Math.abs(z), dx = A - ax, dz = B - az;
      const t = Math.max(0, Math.min(1, Math.min(dx, dz) / (B * 0.95))); // max: float error at the eave can make dx < 0 (pow -> NaN)
      let h = y0 + H * Math.pow(t, 1.6);
      h += up * Math.max(Math.pow(ax / A, 3), Math.pow(az / B, 3)) * Math.pow(1 - t, 2);
      if (t < 0.97) h += rip * (0.5 + 0.5 * Math.cos((TAU * (dz < dx ? x : z)) / pitch));
      return h;
    };
    const nx = Math.ceil((2 * A) / step), nz = Math.ceil((2 * B) / step);
    const base = m.p.length / 3, e = 0.04;
    for (let j = 0; j <= nz; j++) for (let k = 0; k <= nx; k++) {
      const x = -A + (2 * A * k) / nx, z = -B + (2 * B * j) / nz;
      const gx = (height(x + e, z) - height(x - e, z)) / (2 * e), gz = (height(x, z + e) - height(x, z - e)) / (2 * e);
      const n = norm3(-gx, 1, -gz);
      vert(m, x, height(x, z), z, n[0], n[1], n[2], col);
    }
    for (let j = 0; j < nz; j++) for (let k = 0; k < nx; k++) {
      const a = base + j * (nx + 1) + k, c = a + nx + 1;
      m.i.push(a, a + 1, c + 1, a, c + 1, c);
    }
    // eave rim
    const edge = [];
    for (let k = 0; k <= nx; k++) edge.push([-A + (2 * A * k) / nx, -B]);
    for (let j = 1; j <= nz; j++) edge.push([A, -B + (2 * B * j) / nz]);
    for (let k = nx - 1; k >= 0; k--) edge.push([-A + (2 * A * k) / nx, B]);
    for (let j = nz - 1; j >= 0; j--) edge.push([-A, -B + (2 * B * j) / nz]);
    for (let q = 0; q < edge.length - 1; q++) {
      const [x0, z0] = edge[q], [x1, z1] = edge[q + 1], h0 = height(x0, z0), h1 = height(x1, z1);
      face(m, [[x0, h0, z0], [x1, h1, z1], [x1, h1 - 0.4, z1], [x0, h0 - 0.4, z0]], RIM);
    }
    if (ridge) {
      const L = A - B * 0.95;
      boxA(m, -L, y0 + H - 0.1, -0.35, L, y0 + H + 0.6, 0.35, RIDGE);
      boxA(m, -L - 0.4, y0 + H - 0.1, -0.4, -L + 0.3, y0 + H + 1.5, 0.4, RIDGE);
      boxA(m, L - 0.3, y0 + H - 0.1, -0.4, L + 0.4, y0 + H + 1.5, 0.4, RIDGE);
    }
  }

  // Wooden hall: red columns, lattice doors, painted (dancheong) bracket band, roof
  function pavilion(m, o) {
    const { w, d, y0, h, bays } = o, hw = w / 2, hd = d / 2, top = y0 + h;
    boxA(m, -hw + 0.35, y0, -hd + 0.35, hw - 0.35, top, hd - 0.35, WOOD);
    const bay = w / bays;
    for (let k = 0; k <= bays; k++) for (const z of [-hd, hd]) cyl(m, -hw + bay * k, z, 0.3, y0, top, RED);
    const side = Math.max(1, Math.round(d / bay));
    for (let k = 1; k < side; k++) for (const x of [-hw, hw]) cyl(m, x, -hd + (d * k) / side, 0.3, y0, top, RED);
    // lattice doors on the long sides
    for (let k = 0; k < bays; k++) for (const sgn of [-1, 1]) {
      const x0 = -hw + bay * k + 0.35, x1 = x0 + bay - 0.7, z = sgn * (hd - 0.35);
      for (let q = 1; q < 4; q++) { const x = x0 + ((x1 - x0) * q) / 4; boxA(m, x - 0.05, y0 + 0.3, z - 0.06, x + 0.05, top - 0.3, z + 0.06, CREAM); }
      for (const f of [0.35, 0.7]) { const y = y0 + h * f; boxA(m, x0, y - 0.05, z - 0.06, x1, y + 0.05, z + 0.06, CREAM); }
    }
    boxA(m, -hw - 0.5, top, -hd - 0.5, hw + 0.5, top + 0.8, hd + 0.5, GREEN);
    const paint = [RED, BLUE, YELLOW];
    let n = 0;
    for (let x = -hw; x <= hw + 1e-6; x += 0.9, n++) for (const z of [-hd - 0.7, hd + 0.7]) boxA(m, x - 0.22, top + 0.15, z - 0.2, x + 0.22, top + 0.65, z + 0.2, paint[n % 3]);
    for (let z = -hd + 0.9; z <= hd - 0.9 + 1e-6; z += 0.9, n++) for (const x of [-hw - 0.7, hw + 0.7]) boxA(m, x - 0.2, top + 0.15, z - 0.22, x + 0.2, top + 0.65, z + 0.22, paint[n % 3]);
    roof(m, o.roof[0], o.roof[1], top + 0.7, o.roof[2], o.roof[3], o.ridge, o.tile, o.rip);
  }

  // Stone mass built course by course, with arched tunnels (openings) running through along z
  function stoneMass(m, x0, x1, y0, y1, z0, z1, openings, rand, course = 0.5, block = 2) {
    for (let y = y0; y < y1 - 1e-6; y += course) {
      const yt = Math.min(y1, y + course), ym = (y + yt) / 2;
      let spans = [[x0, x1]];
      for (const o of openings) {
        const dy = ym - o.spring;
        const hw = dy <= 0 ? o.hw : dy < o.hw ? Math.sqrt(o.hw * o.hw - dy * dy) : 0;
        if (hw <= 0) continue;
        spans = spans.flatMap(([a, b]) => {
          const l = o.cx - hw, r = o.cx + hw;
          if (r <= a || l >= b) return [[a, b]];
          return [...(l > a ? [[a, l]] : []), ...(r < b ? [[r, b]] : [])];
        });
      }
      for (const [a, b] of spans) {
        for (let x = a; x < b - 1e-6;) {
          const nx = Math.min(b, x + block * (0.5 + 0.8 * rand()));
          boxA(m, x, y, z0, nx, yt, z1, STONE[(rand() * STONE.length) | 0]);
          x = nx;
        }
      }
    }
  }

  // Stone wall along a polyline, with battlements (and gun holes) on the outer side
  function wallPath(m, pts, h, thick, rand, outer = 1) {
    for (let q = 0; q < pts.length - 1; q++) {
      const [ax, az] = pts[q], [bx, bz] = pts[q + 1];
      const len = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax);
      const cx = (ax + bx) / 2, cz = (az + bz) / 2, s = Math.sin(yaw), c = Math.cos(yaw);
      for (let y = 0; y < h - 1e-6; y += 0.5) box(m, cx, y, cz, len + 0.02, Math.min(0.5, h - y), thick, STONE[(rand() * STONE.length) | 0], yaw);
      const oz = (outer * (thick / 2 - 0.25));
      box(m, cx + oz * s, h, cz + oz * c, len - 0.4, 1.1, 0.5, STONE[2], yaw);
      const hz = outer * (thick / 2 + 0.02);
      box(m, cx + hz * s, h + 0.35, cz + hz * c, 0.32, 0.32, 0.06, C(0x2a2620), yaw);
    }
  }

  const mark = (m) => m.p.length / 3;
  // turn (yaw), scale and move every vertex added since `from`
  function move(m, from, { x = 0, y = 0, z = 0, yaw = 0, sx = 1, sy = 1, sz = 1 } = {}) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    for (let v = from; v < m.p.length / 3; v++) {
      const px = m.p[v * 3] * sx, py = m.p[v * 3 + 1] * sy, pz = m.p[v * 3 + 2] * sz;
      m.p[v * 3] = x + px * c + pz * s; m.p[v * 3 + 1] = y + py; m.p[v * 3 + 2] = z - px * s + pz * c;
      const [nx, ny, nz] = norm3(m.n[v * 3] / sx, m.n[v * 3 + 1] / sy, m.n[v * 3 + 2] / sz);
      m.n[v * 3] = nx * c + nz * s; m.n[v * 3 + 1] = ny; m.n[v * 3 + 2] = -nx * s + nz * c;
    }
  }
  function ball(m, x, y, z, r, col, o = {}) {
    const from = mark(m), prof = [];
    for (let j = 0; j <= 8; j++) { const t = -Math.PI / 2 + (Math.PI * j) / 8; prof.push([r * Math.cos(t), r * Math.sin(t)]); }
    lathe(m, prof, o.seg || 12, () => col, () => 1);
    move(m, from, { x, y, z, sx: o.sx || 1, sy: o.sy || 1, sz: o.sz || 1 });
  }
  // cylinder between two points (limbs, branches, chains)
  function tube(m, a, b, r0, col, r1 = r0, seg = 8) {
    const d = norm3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const t = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const u = norm3(d[1] * t[2] - d[2] * t[1], d[2] * t[0] - d[0] * t[2], d[0] * t[1] - d[1] * t[0]);
    const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    for (let k = 0; k < seg; k++) {
      const q = [k, k + 1].map((j) => { const ang = (j / seg) * TAU, c = Math.cos(ang), s = Math.sin(ang); return [c * u[0] + s * v[0], c * u[1] + s * v[1], c * u[2] + s * v[2]]; });
      const i = [
        vert(m, a[0] + q[0][0] * r0, a[1] + q[0][1] * r0, a[2] + q[0][2] * r0, ...q[0], col),
        vert(m, a[0] + q[1][0] * r0, a[1] + q[1][1] * r0, a[2] + q[1][2] * r0, ...q[1], col),
        vert(m, b[0] + q[1][0] * r1, b[1] + q[1][1] * r1, b[2] + q[1][2] * r1, ...q[1], col),
        vert(m, b[0] + q[0][0] * r1, b[1] + q[0][1] * r1, b[2] + q[0][2] * r1, ...q[0], col)];
      m.i.push(i[0], i[1], i[2], i[0], i[2], i[3]);
    }
  }
  // limb chain with round joints
  function limb(m, pts, r, col) {
    for (let k = 0; k < pts.length - 1; k++) tube(m, pts[k], pts[k + 1], r, col);
    for (const p of pts) ball(m, p[0], p[1], p[2], r * 1.05, col, { seg: 8 });
  }
  // terrain / curved sheet: y = h(x, z), colour per vertex
  function field(m, x0, z0, x1, z1, step, h, colAt) {
    const nx = Math.ceil((x1 - x0) / step), nz = Math.ceil((z1 - z0) / step), base = mark(m), e = step / 4;
    for (let j = 0; j <= nz; j++) for (let k = 0; k <= nx; k++) {
      const x = x0 + ((x1 - x0) * k) / nx, z = z0 + ((z1 - z0) * j) / nz, y = h(x, z);
      const n = norm3(-(h(x + e, z) - h(x - e, z)) / (2 * e), 1, -(h(x, z + e) - h(x, z - e)) / (2 * e));
      vert(m, x, y, z, n[0], n[1], n[2], colAt(x, z, y));
    }
    for (let j = 0; j < nz; j++) for (let k = 0; k < nx; k++) {
      const a = base + j * (nx + 1) + k, c = a + nx + 1;
      m.i.push(a, a + 1, c + 1, a, c + 1, c);
    }
  }
  // parametric sheet P(u, v) -> [x, y, z], u and v in 0..1 (ribbons, folded cakes); colAt(u, v)
  function surf(m, nu, nv, P, colAt) {
    const base = mark(m), e = 1e-3;
    for (let j = 0; j <= nv; j++) for (let k = 0; k <= nu; k++) {
      const u = k / nu, v = j / nv, p = P(u, v), pu = P(u + e, v), pv = P(u, v + e);
      const a = [pu[0] - p[0], pu[1] - p[1], pu[2] - p[2]], b = [pv[0] - p[0], pv[1] - p[1], pv[2] - p[2]];
      const n = norm3(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]);
      vert(m, p[0], p[1], p[2], n[0], n[1], n[2], colAt(u, v));
    }
    for (let j = 0; j < nv; j++) for (let k = 0; k < nu; k++) { const a = base + j * (nu + 1) + k, c = a + nu + 1; m.i.push(a, a + 1, c + 1, a, c + 1, c); }
  }
  // flat ring of quads standing upright, facing +z (halos)
  function halo(m, cx, cy, cz, R, rings, seg, colAt) {
    for (let j = 0; j < rings; j++) for (let k = 0; k < seg; k++) {
      const r0 = (R * j) / rings, r1 = (R * (j + 1)) / rings, a0 = (k / seg) * TAU, a1 = ((k + 1) / seg) * TAU;
      face(m, [[cx + r0 * Math.cos(a0), cy + r0 * Math.sin(a0), cz], [cx + r1 * Math.cos(a0), cy + r1 * Math.sin(a0), cz],
        [cx + r1 * Math.cos(a1), cy + r1 * Math.sin(a1), cz], [cx + r0 * Math.cos(a1), cy + r0 * Math.sin(a1), cz]], colAt(j, k));
    }
  }
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const fract = (v) => v - Math.floor(v);
  function hash2(a, b) { let h = Math.imul(a | 0, 374761393) ^ Math.imul((b | 0) + 0x9e37, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  const GOLD = C(0xe0b043), GILT = C(0xb38d4a), INK = C(0x2a2622), WHITE = C(0xebe6da), SKIN = C(0xd29f78), HAT = C(0x3c3a38);
  const LEAF = C(0x3d6b3a), PINE = C(0x2f5a3a), BARK = C(0x5a4030), WATER = C(0x2f6f93), GRANITE = C(0xd9d3c4);

  function inPoly(x, z, poly) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, zi] = poly[i], [xj, zj] = poly[j];
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
    }
    return c;
  }
  // land / plateau cut out along a polygon: top y = h(x, z) on a grid, walls down to y0 along the outline
  function slab(m, poly, step, y0, h, colAt, side) {
    const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    const nx = Math.ceil((x1 - x0) / step), nz = Math.ceil((z1 - z0) / step), base = mark(m), e = step / 4;
    for (let j = 0; j <= nz; j++) for (let k = 0; k <= nx; k++) {
      const x = x0 + ((x1 - x0) * k) / nx, z = z0 + ((z1 - z0) * j) / nz, y = h(x, z);
      const n = norm3(-(h(x + e, z) - h(x - e, z)) / (2 * e), 1, -(h(x, z + e) - h(x, z - e)) / (2 * e));
      vert(m, x, y, z, n[0], n[1], n[2], colAt(x, z, y));
    }
    for (let j = 0; j < nz; j++) for (let k = 0; k < nx; k++) {
      if (!inPoly(x0 + ((x1 - x0) * (k + 0.5)) / nx, z0 + ((z1 - z0) * (j + 0.5)) / nz, poly)) continue;
      const a = base + j * (nx + 1) + k, c = a + nx + 1;
      m.i.push(a, a + 1, c + 1, a, c + 1, c);
    }
    for (let q = 0; q < poly.length; q++) {
      const [ax, az] = poly[q], [bx, bz] = poly[(q + 1) % poly.length], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
      for (let t = 0; t < n; t++) {
        const xa = ax + ((bx - ax) * t) / n, za = az + ((bz - az) * t) / n, xb = ax + ((bx - ax) * (t + 1)) / n, zb = az + ((bz - az) * (t + 1)) / n;
        face(m, [[xa, y0, za], [xb, y0, zb], [xb, h(xb, zb), zb], [xa, h(xa, za), za]], side);
      }
    }
  }

  function rng(seed) { return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296); }

  // ---------------------------------------------------------------------------
  // Models
  // ---------------------------------------------------------------------------
  function pine(m, x, y, z, s = 1) {
    cyl(m, x, z, 0.25 * s, y, y + 2 * s, BARK, 6);
    for (let k = 0; k < 3; k++) {
      const f0 = mark(m);
      lathe(m, [[0.1, 0], [2 * s * (1 - k * 0.22), 0.4 * s], [0, 2.4 * s]], 9, () => (k % 2 ? PINE : LEAF), (a) => 1 + 0.15 * Math.sin(3 * a + k));
      move(m, f0, { x, y: y + (1.5 + k * 1.3) * s, z });
    }
  }
  // small hanok house: stone base sunk into the slope, white walls, wooden posts, tiled or thatched roof
  function hanok(m, x, y, z, yaw, w, d, thatch) {
    const f0 = mark(m), hw = w / 2, hd = d / 2;
    boxA(m, -hw - 0.3, -1.5, -hd - 0.3, hw + 0.3, 0.4, hd + 0.3, STONE[1]);
    boxA(m, -hw, 0.4, -hd, hw, 2.4, hd, thatch ? C(0xd9cfb4) : CREAM);
    for (let k = 0; k <= 3; k++) for (const sz of [-1, 1]) boxA(m, -hw + (w * k) / 3 - 0.12, 0.4, sz * hd - 0.12, -hw + (w * k) / 3 + 0.12, 2.4, sz * hd + 0.12, WOOD);
    if (thatch) roof(m, hw + 0.7, hd + 0.7, 2.3, 1.6, 0, false, C(0xb59a5c), 0.04);
    else roof(m, hw + 1, hd + 1, 2.4, 1.8, 0.7, true, TILE, 0.1);
    move(m, f0, { x, y, z, yaw });
  }
  // rippled water surface, lighter on the crests
  function sea(m, x0, z0, x1, z1, y, step = 1) {
    field(m, x0, z0, x1, z1, step, (x, z) => y + 0.18 * Math.sin(x * 0.8 + z * 0.35) * Math.cos(z * 0.6 - x * 0.2),
      (x, z, yy) => mix(WATER, C(0x7fb4d0), Math.max(0, (yy - y) / 0.18)));
  }
  const smoothstep = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };


  const BASALT = C(0x45423f), BASALT2 = C(0x5b5752);
  const porous = (a, y) => (hash2(Math.floor(a * 9), Math.floor(y * 5)) < 0.3 ? BASALT : BASALT2);
  // dol hareubang: basalt "stone grandfather" with a brimmed hat, bulging eyes, hands on the belly
  // Proportions are exaggerated so it reads at thumbnail size: big head, wide hat brim, raised
  // features a shade lighter than the porous body (they catch the light on the real statues).
  function hareubang(m, x, z, s = 1, yaw = 0) {
    const f0 = mark(m), RAISED = C(0xa59e92);
    boxA(m, -1.6, 0, -1.6, 1.6, 0.45, 1.6, C(0x6b665f));
    lathe(m, [[1.15, 0.45], [1.4, 1.5], [1.35, 2.8], [1.05, 3.6], [0.7, 3.9], [0, 3.95]], 16, porous, (a, y) => 1 + 0.04 * Math.sin(5 * a + y * 3));
    ball(m, 0, 4.85, 0, 1.25, BASALT2, { sy: 1.15, sz: 0.95 });
    // hat: wide flat brim, then a tall rounded crown (the "mushroom" cap)
    { const f1 = mark(m); lathe(m, [[1.1, 0], [1.75, 0.12], [1.7, 0.36], [1.0, 0.46], [0.98, 1.3], [0.7, 1.75], [0, 1.85]], 18, porous, () => 1); move(m, f1, { y: 5.9 }); }
    for (const sx of [-1, 1]) { ball(m, sx * 0.55, 5.25, 1.0, 0.46, RAISED, { sz: 0.8 }); ball(m, sx * 0.55, 5.25, 1.36, 0.2, INK, { seg: 6 }); }
    ball(m, 0, 4.6, 1.1, 0.42, RAISED, { sx: 1.25, sy: 1.5 });
    boxA(m, -0.42, 4.0, 1.0, 0.42, 4.12, 1.12, INK);
    // arms down the sides to two hands across the belly, one held higher than the other
    for (const [sx, y] of [[-1, 2.95], [1, 2.25]]) {
      tube(m, [sx * 1.2, 3.55, 0.2], [sx * 0.75, y + 0.05, 1.05], 0.3, RAISED);
      ball(m, sx * 0.3, y, 1.35, 0.55, RAISED, { sx: 1.55, sy: 0.5, sz: 0.5 });
    }
    move(m, f0, { x, z, yaw, sx: s, sy: s, sz: s });
  }
  // dry-stacked basalt wall along a segment
  function stoneWall(m, ax, az, bx, bz, rand, rows = 2) {
    const len = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax);
    for (let r = 0; r < rows; r++) for (let t = (r % 2) * 0.4; t < len - 0.2;) {
      const l = Math.min(len - t, 0.7 + rand() * 0.5), c = (t + l / 2) / len;
      box(m, ax + (bx - ax) * c, r * 0.45, az + (bz - az) * c, l - 0.06, 0.45, 0.55, rand() < 0.5 ? BASALT : BASALT2, yaw);
      t += l;
    }
  }


  // ---------------------------------------------------------------------------
  // Food (food/<region>.html): bowls, plates, skewers. Steam is drawn by fx('steam'), not modelled.
  // ---------------------------------------------------------------------------
  const EARTH = C(0x4a2c20), PORC = C(0xe8e3d6), STEEL = C(0xaeb4ba), BRASS = C(0xc29a45), CHILI = C(0xc2352a);
  const MILK = C(0xe9e0c8), RICE = C(0xf4f1e8), NORI = C(0x1d2a22), SCALLION = C(0x5fae4a), PORK = C(0xe2bfa8), FAT = C(0xf3e6d8);
  const CRUST = C(0x8f5420), BUN = C(0xd69a45), REDBEAN = C(0x4e2222), YOLK = C(0xf0b12a), NOODLE = C(0xefe2bd);
  // build something with fn(), then place it (x, y, z, yaw, scale)
  const FOOD_PITCH = 0.8; // food is seen from higher up than buildings (~46°), like a photo of a table
  const FOOD_EDGE = 0.08; // at that angle a flat table steps more in depth per row than 0.035: only outline real rims
  const at = (m, o, fn) => { const f = mark(m); fn(); move(m, f, o); };
  // bowl standing on y = 0; with level (0..1) and liq (colour per ring j / segment k) it holds a liquid. Returns its surface { y, r }
  function bowl(m, R, H, col, level = 0, liq = null) {
    lathe(m, [[0.42 * R, 0], [0.5 * R, 0.1 * H], [0.6 * R, 0.14 * H], [0.86 * R, 0.5 * H], [R, H], [0.93 * R, H * 1.02], [0.84 * R, 0.55 * H], [0.56 * R, 0.18 * H], [0, 0.18 * H]], 28, () => col, () => 1);
    const y = 0.18 * H + level * 0.82 * H;
    const r = y < 0.55 * H ? 0.56 * R + (0.28 * R * (y - 0.18 * H)) / (0.37 * H) : 0.84 * R + (0.09 * R * (y - 0.55 * H)) / (0.45 * H);
    if (liq) at(m, { y }, () => plaza(m, r, 4, 28, liq));
    return { y, r };
  }
  // flat plate with a raised rim, top at y = 0.25
  function plate(m, R, col) { lathe(m, [[0.6 * R, 0], [0.66 * R, 0.2], [R, 0.55], [0.95 * R, 0.62], [0.62 * R, 0.25], [0, 0.25]], 32, () => col, () => 1); }
  // round cake (pancakes, buns), slightly irregular; colAt(angle, height)
  function disc(m, x, y, z, r, h, colAt, wob = 0.05) {
    at(m, { x, y, z }, () => lathe(m, [[0, 0], [r * 0.92, 0], [r, h * 0.35], [r * 0.94, h * 0.8], [r * 0.6, h], [0, h]], 24, colAt,
      (a) => 1 + wob * Math.sin(5 * a) + wob * 0.5 * Math.sin(11 * a)));
  }
  // small bits scattered over a disc (spring onion, seeds, flakes)
  function sprinkle(m, n, x, y, z, R, s, cols, rand) {
    for (let k = 0; k < n; k++) {
      const a = rand() * TAU, d = Math.sqrt(rand()) * R;
      box(m, x + d * Math.cos(a), y, z + d * Math.sin(a), s, s * 0.6, s * 1.6, cols[k % cols.length], rand() * TAU);
    }
  }
  // a heap of noodle loops on a soup surface at y
  function noodles(m, y, R, col, rand, rr = 0.18, heap = 1) {
    for (let k = 0; k < 8; k++) {
      const a0 = rand() * TAU, r0 = R * (0.2 + 0.6 * rand()), pts = [];
      for (let j = 0; j <= 16; j++) {
        const a = a0 + (j / 16) * TAU * 1.05, rr0 = r0 + 0.35 * Math.sin(3 * a + k);
        pts.push([rr0 * Math.cos(a), y + 0.15 + heap * 1.4 * (1 - rr0 / R) + 0.25 * Math.sin(j * 0.8 + k) ** 2, rr0 * Math.sin(a)]);
      }
      for (let j = 0; j < pts.length - 1; j++) tube(m, pts[j], pts[j + 1], rr, col, rr, 5);
    }
  }
  // meat slice lying flat, a fat edge along one long side
  function slice(m, x, y, z, w, d, yaw, lean = PORK, fat = FAT) {
    box(m, x, y, z, w, 0.22, d, lean, yaw);
    box(m, x - (d / 2) * Math.sin(yaw), y, z - (d / 2) * Math.cos(yaw), w, 0.26, 0.32, fat, yaw);
  }
  // half a boiled egg, cut side up
  function egg(m, x, y, z, r = 0.9) { ball(m, x, y, z, r, C(0xf3efe2), { sy: 0.55 }); ball(m, x, y + r * 0.35, z, r * 0.5, YOLK, { sy: 0.45 }); }
  // gimbap roll lying along x on y: seaweed outside, rice and a few fillings on the cut ends
  function roll(m, x, y, z, len, r, yaw, fill) {
    at(m, { x, y, z, yaw }, () => {
      tube(m, [-len / 2, r, 0], [len / 2, r, 0], r, NORI, r, 12);
      for (const sx of [-1, 1]) {
        const ring = (cy, cz, rad, dx) => [...Array(10).keys()].map((k) => { const a = ((sx > 0 ? k : -k) / 10) * TAU; return [sx * (len / 2 + dx), r + cy + rad * Math.sin(a), cz + rad * Math.cos(a)]; });
        face(m, ring(0, 0, r * 0.86, 0.01), RICE);
        fill.forEach((c, i) => { const a = (i / fill.length) * TAU; face(m, ring(0.32 * r * Math.sin(a), 0.32 * r * Math.cos(a), r * 0.24, 0.03), c); });
      }
    });
  }
  // grilled pork belly lying on its cut side: skin, fat and lean show as stripes on top
  function belly(m, x, y, z, w, d, yaw) {
    const L = [[0.12, C(0x3a2a24)], [0.22, FAT], [0.28, C(0xcf8473)], [0.16, FAT], [0.22, C(0xd99482)]];
    let o = -d / 2;
    for (const [t, c] of L) { const oz = o + (t * d) / 2; box(m, x + oz * Math.sin(yaw), y, z + oz * Math.cos(yaw), w, 0.9, t * d, c, yaw); o += t * d; }
  }

  const MODELS = {
    // South Korea seen from above, each region raised as a coloured plateau.
    // Not a slide: heritage.js uses it as the region picker (regions[key].at = label anchor).
    korea() {
      const m = mesh();
      const P = ([lon, lat]) => [(lon - 127.75) * 8.1, -(lat - 36) * 10];
      // mainland coastline: KOSTAT 2013 provinces (southkorea/southkorea-maps), unioned, largest part, simplified to 0.05°
      const LAND = [[126.14,35.05],[126.35,35.15],[126.44,35.05],[126.3,35.22],[126.49,35.52],[126.62,35.57],[126.47,35.63],[126.62,35.79],[126.77,35.78],[126.69,35.85],[126.8,35.88],[126.53,35.94],[126.68,36.0],[126.51,36.15],[126.47,36.61],[126.39,36.6],[126.44,36.42],[126.37,36.41],[126.27,36.71],[126.13,36.67],[126.1,36.77],[126.31,36.97],[126.3,36.84],[126.37,36.85],[126.41,36.91],[126.33,36.99],[126.5,37.06],[126.78,36.97],[126.84,36.87],[126.91,36.9],[126.75,37.03],[126.8,37.16],[126.66,37.16],[126.69,37.26],[126.81,37.29],[126.62,37.34],[126.61,37.55],[126.38,37.61],[126.29,37.74],[126.44,37.83],[126.66,37.79],[126.68,37.95],[126.89,38.05],[126.75,38.13],[126.88,38.22],[126.97,38.2],[127.16,38.33],[128.07,38.31],[128.28,38.43],[128.35,38.61],[128.61,38.15],[129.06,37.67],[129.43,37.06],[129.48,36.7],[129.38,36.29],[129.44,36.1],[129.38,36.05],[129.45,35.99],[129.55,36.08],[129.59,36.02],[129.36,35.35],[129.09,35.05],[128.85,35.08],[128.84,35.01],[128.82,35.09],[128.64,35.15],[128.61,35.05],[128.47,35.09],[128.44,34.89],[128.6,34.91],[128.63,35.01],[128.72,35.02],[128.74,34.79],[128.68,34.81],[128.61,34.7],[128.54,34.79],[128.58,34.84],[128.52,34.81],[128.46,34.87],[128.41,34.76],[128.34,34.83],[128.38,34.87],[128.06,34.93],[128.03,35.03],[127.92,34.99],[127.9,34.87],[127.96,34.81],[128.04,34.92],[128.03,34.72],[127.84,34.75],[127.86,34.94],[127.75,34.89],[127.81,34.59],[127.71,34.62],[127.75,34.73],[127.66,34.75],[127.64,34.64],[127.57,34.64],[127.52,34.87],[127.42,34.82],[127.38,34.73],[127.51,34.59],[127.4,34.57],[127.54,34.43],[127.43,34.52],[127.32,34.44],[127.26,34.52],[127.1,34.51],[127.25,34.71],[127.32,34.67],[127.33,34.74],[127.24,34.76],[127.01,34.62],[126.94,34.44],[126.85,34.44],[126.95,34.41],[126.92,34.35],[126.77,34.36],[126.78,34.58],[126.73,34.44],[126.52,34.3],[126.43,34.55],[126.32,34.56],[126.37,34.44],[126.26,34.38],[126.09,34.42],[126.26,34.54],[126.34,34.84],[126.23,34.85],[126.39,35.03],[126.33,35.08],[126.27,34.97],[126.2,35.05],[126.24,34.91],[126.13,34.95]].map(P);
      // distance to a mountain ridge line, for the Taebaek and Sobaek ranges
      const ridge = (a, b) => (x, z) => {
        const [ax, az] = P(a), [bx, bz] = P(b), dx = bx - ax, dz = bz - az;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
        return Math.hypot(x - ax - dx * t, z - az - dz * t);
      };
      const taebaek = ridge([128.55, 38.1], [129.05, 36.4]), sobaek = ridge([128.5, 36.9], [127.55, 35.3]);
      const LOW = C(0x222a26), HIGH = C(0x6b7363), CLIFF = C(0x161a18);
      const land = (x, z) => 0.8 + 3.6 * Math.exp(-((taebaek(x, z) / 2.6) ** 2)) + 2.2 * Math.exp(-((sobaek(x, z) / 2.2) ** 2))
        + 0.3 * Math.sin(x * 1.7 + Math.sin(z * 1.3)) * Math.sin(z * 1.9);
      slab(m, LAND, 0.45, 0, land, (x, z, y) => mix(LOW, HIGH, Math.min(1, (y - 0.5) / 4)), CLIFF);

      // each region's real outline (lon/lat): Seoul, Busan, Jeju from the KOSTAT 2013 province layer, Suwon, Andong, Jeonju,
      // Gyeongju from the municipality layer (districts unioned); main part only, simplified to 0.006–0.01°
      const REG = {
        seoul: { col: C(0xe04b3c), css: '#e04b3c', pts: [[126.77,37.551],[126.808,37.601],[126.853,37.573],[126.878,37.577],[126.904,37.592],[126.915,37.641],[126.949,37.656],[126.979,37.629],[127.018,37.698],[127.097,37.686],[127.095,37.648],[127.11,37.642],[127.12,37.602],[127.104,37.558],[127.176,37.577],[127.184,37.558],[127.143,37.507],[127.163,37.497],[127.149,37.474],[127.054,37.426],[127.038,37.453],[127.005,37.464],[126.965,37.438],[126.928,37.445],[126.905,37.431],[126.87,37.49],[126.824,37.473],[126.824,37.538]] },
        suwon: { col: C(0xa074e0), css: '#a074e0', pts: [[126.931,37.261],[126.935,37.3],[126.966,37.3],[126.983,37.324],[127.021,37.349],[127.036,37.342],[127.042,37.319],[127.063,37.306],[127.064,37.294],[127.092,37.296],[127.091,37.284],[127.069,37.269],[127.087,37.254],[127.069,37.237],[127.042,37.24],[127.025,37.222],[126.975,37.226],[126.952,37.252]] },
        andong: { col: C(0x4fc3d9), css: '#4fc3d9', pts: [[128.431,36.519],[128.465,36.557],[128.494,36.567],[128.504,36.603],[128.531,36.599],[128.526,36.624],[128.607,36.65],[128.6,36.7],[128.631,36.716],[128.73,36.694],[128.738,36.781],[128.761,36.807],[128.844,36.806],[128.893,36.771],[128.945,36.771],[128.992,36.744],[129.001,36.591],[128.983,36.563],[128.994,36.546],[128.975,36.528],[129.0,36.508],[128.97,36.459],[128.986,36.404],[128.964,36.335],[128.933,36.303],[128.892,36.294],[128.88,36.372],[128.854,36.385],[128.832,36.449],[128.75,36.486],[128.712,36.473],[128.709,36.445],[128.599,36.409],[128.554,36.486],[128.493,36.514],[128.462,36.485]] },
        jeonju: { col: C(0xe0709a), css: '#e0709a', pts: [[127.008,35.859],[127.002,35.89],[127.129,35.898],[127.15,35.887],[127.171,35.852],[127.199,35.855],[127.23,35.806],[127.202,35.773],[127.163,35.78],[127.118,35.746],[127.105,35.749],[127.087,35.725],[127.056,35.76],[127.076,35.773],[127.06,35.835],[127.029,35.861]] },
        gyeongju: { col: C(0xe8b23a), css: '#e8b23a', pts: [[128.975,35.734],[128.977,35.768],[129.035,35.868],[129.031,35.902],[129.067,35.938],[129.116,35.921],[129.136,35.928],[129.113,36.002],[129.145,36.008],[129.136,36.031],[129.154,36.052],[129.201,36.038],[129.237,36.047],[129.249,36.071],[129.279,36.076],[129.289,36.059],[129.281,36.03],[129.357,35.87],[129.409,35.855],[129.427,35.881],[129.455,35.845],[129.521,35.839],[129.494,35.784],[129.478,35.683],[129.452,35.648],[129.357,35.677],[129.298,35.641],[129.263,35.651],[129.264,35.689],[129.209,35.718],[129.091,35.699],[129.07,35.656],[129.05,35.647]] },
        busan: { col: C(0x3f8fd8), css: '#3f8fd8', pts: [[128.796,35.155],[128.868,35.164],[128.886,35.211],[128.999,35.231],[129.015,35.27],[129.114,35.306],[129.151,35.361],[129.178,35.349],[129.205,35.385],[129.268,35.383],[129.283,35.338],[129.307,35.326],[129.268,35.315],[129.227,35.183],[129.201,35.175],[129.196,35.158],[129.139,35.15],[129.125,35.097],[129.052,35.12],[129.044,35.105],[129.098,35.057],[129.085,35.047],[129.037,35.081],[128.969,35.03],[128.952,35.075],[128.84,35.077],[128.852,35.03],[128.838,35.01],[128.808,35.017],[128.814,35.037],[128.799,35.051],[128.832,35.069],[128.825,35.096],[128.844,35.105]] },
        jeju: { col: C(0x46b37a), css: '#46b37a', pts: [[126.161,33.289],[126.169,33.343],[126.31,33.463],[126.495,33.518],[126.634,33.535],[126.646,33.553],[126.83,33.557],[126.859,33.524],[126.904,33.523],[126.914,33.471],[126.942,33.459],[126.909,33.388],[126.876,33.368],[126.838,33.305],[126.781,33.303],[126.747,33.275],[126.661,33.268],[126.6,33.233],[126.523,33.237],[126.472,33.219],[126.415,33.24],[126.387,33.228],[126.322,33.235],[126.274,33.191],[126.184,33.256]] },
      };
      const regions = {};
      for (const [key, g] of Object.entries(REG)) {
        const poly = g.pts.map(P), xs = poly.map((q) => q[0]), zs = poly.map((q) => q[1]);
        const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2, y0 = land(cx, cz);
        const rx = (Math.max(...xs) - Math.min(...xs)) / 2, rz = (Math.max(...zs) - Math.min(...zs)) / 2;
        // the region itself: its real outline draped over the terrain, lifted a little, so the top face reads as the shape
        const hTop = (x, z) => land(x, z) + 1.4, LIT = mix(g.col, [1, 1, 1], 0.4);
        slab(m, poly, 0.12, 0, hTop, () => LIT, mix(g.col, [0, 0, 0], 0.3));
        const top = hTop(cx, cz);
        regions[key] = { r: Math.max(rx, rz, 1.2), at: [cx, top + 0.3, cz], foot: [cx, y0, Math.max(...zs) + 0.6], color: g.css };
      }
      return { m, spec: 0.15, amb: 0.4, pitch: 0.85, yaws: [-0.2, 0.2], regions };
    },

    // Daereungwon: grassy royal mounds (the twin Hwangnamdaechong, Cheonmachong with its entrance), pines
    daereungwon() {
      const m = mesh(), G1 = C(0x6a9a46), G2 = C(0x55853a), SAND = C(0xcbb994);
      field(m, -20, -15, 20, 15, 1, () => 0, (x, z) => (Math.abs(z - 0.35 * x - 2) < 1.1 ? SAND : hash2(Math.floor(x), Math.floor(z)) < 0.5 ? C(0x3f6a2e) : C(0x47752f)));
      const mound = (x, z, R, H) => {
        const f0 = mark(m), prof = [];
        for (let j = 0; j <= 16; j++) { const r = R * (1 - j / 16); prof.push([r, H * Math.pow(1 - (r / R) ** 2, 0.65)]); }
        lathe(m, prof, 40, (a) => (Math.floor((a / TAU) * 28) % 2 ? G1 : G2), () => 1);
        move(m, f0, { x, z });
      };
      mound(-7, -5, 8, 6); mound(1.5, -8, 7.5, 5.6);
      mound(11, 4, 5.5, 4.2);
      mound(-12, 8, 3.8, 2.8); mound(-3, 9, 3, 2.2);
      boxA(m, 9.2, 0, 8.6, 12.8, 2.4, 10.2, STONE[0]); boxA(m, 10.2, 0, 10.1, 11.8, 1.9, 10.3, INK);
      for (const [x, z, s] of [[-16, -6, 0.9], [-15, 2, 1], [16, -6, 1.1], [17, 10, 0.8], [5, 12, 0.9], [-17, 12, 1]]) pine(m, x, 0, z, s);
      return { m, spec: 0.08, amb: 0.35 };
    },

    // Donggung Palace and Wolji Pond: three pavilions on stone banks over an irregular pond with islands
    wolji() {
      const m = mesh(), rand = rng(43), GRASS = C(0x3f6a2e);
      const isl = (x, z) => Math.hypot(x - 4, z - 5) < 2.6 || Math.hypot(x + 6, z - 7) < 1.8 || Math.hypot(x - 10, z - 1.5) < 1.4;
      const pond = (x, z) => z > -4.5 + 1.2 * Math.sin(x * 0.45) && z < 11 + 1.5 * Math.sin(x * 0.3 + 1) && x > -15 + Math.sin(z * 0.6) && x < 16 && !isl(x, z);
      field(m, -18, -12, 18, 14, 0.5, (x, z) => (pond(x, z) ? -1 : 0),
        (x, z, y) => (y < -0.5 ? mix(WATER, C(0x5f9cc0), 0.5 + 0.5 * Math.sin(x * 0.8 + z * 0.5)) : GRASS));
      for (const [x, w] of [[-9.5, 7], [0, 9], [9.5, 7]]) {
        const f0 = mark(m);
        stoneMass(m, -w / 2 - 0.6, w / 2 + 0.6, -1, 1, -3, 3, [], rand, 0.5, 1.4);
        pavilion(m, { w, d: 4.6, y0: 1, h: 2.6, bays: 3, roof: [w / 2 + 1.4, 3.6, 2.6, 1.2], ridge: true });
        move(m, f0, { x, z: -6.5 });
      }
      pine(m, 4, 0, 5, 0.7); pine(m, -6, 0, 7, 0.55); pine(m, 10, 0, 1.5, 0.45);
      return { m, spec: 0.2 };
    },

    // Bunhwangsa stone brick pagoda: dark andesite "bricks", stepped eaves, doorways, lions on the base
    bunhwangsa() {
      const m = mesh(), rand = rng(47), GR = [C(0x6b6a66), C(0x7a7872), C(0x5f5e5a)], STN = C(0xa8a296);
      stoneMass(m, -7.5, 7.5, 0, 1.2, -7.5, 7.5, [], rand, 0.6, 2.5);
      let y = 1.2, n = 0;
      const course = (w, h) => { boxA(m, -w / 2, y, -w / 2, w / 2, y + h, w / 2, GR[n++ % 3]); y += h; };
      for (const [w, h] of [[8, 5.1], [6.8, 2.9], [6, 2.3]]) {
        for (let t = 0; t < h - 1e-6; t += 0.34) course(w + (n % 2 ? 0.08 : 0), 0.34);
        for (let k = 1; k <= 4; k++) course(w + k * 0.45, 0.24);
        for (let k = 5; k >= 1; k--) course(w - 1.4 + k * 0.4, 0.22);
      }
      for (let k = 0; k < 4; k++) course(4 - k * 0.8, 0.3);
      { const f0 = mark(m); lathe(m, [[0.9, 0], [1.3, 0.5], [0.6, 0.9], [0.5, 1.5], [0.8, 1.9], [0, 2.3]], 12, () => STN, () => 1); move(m, f0, { y }); }
      for (let q = 0; q < 4; q++) {
        const f0 = mark(m);
        boxA(m, -0.8, 2, 3.95, 0.8, 4.3, 4.12, INK);
        for (const sx of [-1, 1]) boxA(m, sx * 1.3 - 0.4, 1.8, 3.95, sx * 1.3 + 0.4, 4.1, 4.2, STN);
        move(m, f0, { yaw: (q * Math.PI) / 2 });
      }
      for (const [x, z] of [[-6, -6], [6, -6], [6, 6], [-6, 6]]) {
        const d = norm2(x, z);
        ball(m, x, 2, z, 0.85, STN, { sx: 1.3, sz: 1.3 });
        ball(m, x + d[0] * 0.8, 3, z + d[1] * 0.8, 0.6, STN);
      }
      return { m, spec: 0.12 };
    },

    // Yangdong Village: tiled gentry houses along the ridge, thatched houses down the slopes
    yangdong() {
      const m = mesh();
      const hill = (x, z) => 6.5 * Math.exp(-((x + 2) ** 2) / 90 - ((z + 5) ** 2) / 30) + 3.5 * Math.exp(-((x - 10) ** 2) / 30 - ((z + 6) ** 2) / 25);
      field(m, -20, -15, 20, 14, 0.8, hill, (x, z, y) => mix(C(0x3d6630), C(0x6b8a45), Math.min(1, y / 6)));
      for (const [x, z, yaw] of [[-4, -6, 0.1], [4, -6.5, -0.2], [-11, -3.5, 0.4], [11, -7, -0.1]]) hanok(m, x, hill(x, z), z, yaw, 6, 4, false);
      for (const [x, z, yaw] of [[-12, 6, 0.3], [-5, 5, 0], [2, 7, -0.2], [9, 5, -0.4], [15, 1, -0.6], [-16, 0, 0.6], [-1, 11, 0.1]]) hanok(m, x, hill(x, z), z, yaw, 4.4, 3.4, true);
      for (const [x, z] of [[0, -11], [-8, -10.5], [8, -11.5], [14, 9], [-14, 11]]) pine(m, x, hill(x, z), z, 0.9);
      return { m, spec: 0.08, amb: 0.35 };
    },

    // Woljeonggyo: roofed wooden bridge on stone piers, gate towers at both ends
    woljeonggyo() {
      const m = mesh(), rand = rng(59);
      sea(m, -24, -10, 24, 10, -2.2);
      for (const x of [-9, -3, 3, 9]) stoneMass(m, x - 1, x + 1, -2.6, 1.6, -3.4, 3.4, [], rand, 0.5, 1.2);
      boxA(m, -15, 1.6, -3, 15, 2.1, 3, WOOD);
      for (let x = -14; x <= 14.01; x += 2) for (const z of [-2.6, 2.6]) cyl(m, x, z, 0.25, 2.1, 5.4, RED, 8);
      for (const z of [-2.6, 2.6]) {
        boxA(m, -15, 2.9, z - 0.08, 15, 3.05, z + 0.08, CREAM);
        boxA(m, -15, 5.2, z - 0.35, 15, 5.9, z + 0.35, GREEN);
      }
      roof(m, 15.5, 3.8, 5.8, 2.2, 0.9, true);
      for (const sx of [-1, 1]) {
        const f0 = mark(m);
        stoneMass(m, -4, 4, -2.6, 2.1, -4, 4, [{ cx: 0, hw: 1.6, spring: 0.4 }], rand, 0.5, 1.4);
        pavilion(m, { w: 7, d: 6, y0: 2.1, h: 3, bays: 3, roof: [5.4, 4.4, 3.2, 1.3], ridge: true });
        move(m, f0, { x: sx * 19, yaw: Math.PI / 2 });
      }
      return { m, spec: 0.1 };
    },

    // Haedong Yonggungsa: halls, a stone pagoda and a golden Buddha on sea rocks
    yonggungsa() {
      const m = mesh(), rand = rng(61), ROCK = [C(0x6e665c), C(0x857b6e), C(0x5b544c)];
      sea(m, -22, -14, 22, 16, 0);
      for (let k = 0; k < 24; k++) {
        const x = -17 + rand() * 34, z = -9 + rand() * 15;
        ball(m, x, -0.5, z, 2 + rand() * 2.2, ROCK[k % 3], { sx: 1.2, sy: 0.7 + rand() * 0.8, sz: 1 + rand() * 0.4, seg: 9 });
      }
      { const f0 = mark(m); stoneMass(m, -7, 7, -1, 3, -4, 4, [], rand, 0.5, 1.6); pavilion(m, { w: 11, d: 5.6, y0: 3, h: 2.8, bays: 3, roof: [7.8, 4.6, 3, 1.6], ridge: true }); move(m, f0, { x: -2, z: -6 }); }
      { const f0 = mark(m); stoneMass(m, -3.8, 3.8, -1, 2, -3, 3, [], rand, 0.5, 1.4); pavilion(m, { w: 6, d: 4.4, y0: 2, h: 2.4, bays: 2, roof: [4.6, 3.3, 2.3, 1.2] }); move(m, f0, { x: 10, z: -3, yaw: -0.5 }); }
      // three-storey stone pagoda near the water
      { const f0 = mark(m), S = C(0xc9c2b2);
        boxA(m, -1.8, -1, -1.8, 1.8, 2.2, 1.8, S);
        let y = 2.2;
        for (const w of [2.4, 2, 1.7]) { boxA(m, -w / 2, y, -w / 2, w / 2, y + 1.3, w / 2, S); boxA(m, -w / 2 - 0.6, y + 1.3, -w / 2 - 0.6, w / 2 + 0.6, y + 1.6, w / 2 + 0.6, C(0xb5ae9e)); y += 1.6; }
        tube(m, [0, y, 0], [0, y + 1.6, 0], 0.2, S, 0.1);
        move(m, f0, { x: 4, z: 6 }); }
      // seated golden Buddha on a lotus
      { const f0 = mark(m);
        stoneMass(m, -2.4, 2.4, -1, 2.4, -2.4, 2.4, [], rand, 0.6, 1.6);
        const f1 = mark(m);
        lathe(m, [[1.6, 0], [2.2, 0.5], [1.4, 0.9], [0, 1]], 16, () => GILT, (a) => 1 + 0.12 * Math.abs(Math.cos(4 * a)));
        ball(m, 0, 1.8, 0, 1, GOLD, { sx: 1.7, sy: 0.9, sz: 1.2 }); ball(m, 0, 3.3, 0, 1, GOLD, { sx: 1, sy: 1.25, sz: 0.8 }); ball(m, 0, 4.9, 0, 0.65, GOLD); ball(m, 0, 5.6, 0, 0.3, GOLD);
        move(m, f1, { y: 2.4 });
        move(m, f0, { x: -13, z: 1, yaw: 0.6 }); }
      return { m, spec: 0.25 };
    },

    // Beomeosa Iljumun: four stone pillars in a single row holding up one heavy painted roof
    beomeosa() {
      const m = mesh(), rand = rng(67), S = C(0xb9b2a2);
      stoneMass(m, -12, 12, 0, 0.8, -5, 5, [], rand, 0.4, 2.2);
      for (let k = 0; k < 3; k++) boxA(m, -3.2, 0, 5, 3.2, 0.8 - (k + 1) * 0.2, 5 + (k + 1) * 0.8, STONE[k]);
      for (const x of [-6, -2, 2, 6]) {
        const f0 = mark(m);
        lathe(m, [[1.1, 0], [1.1, 0.6], [0.75, 0.8], [0.72, 6.2], [0.8, 6.4], [0.8, 6.6]], 14, () => S, () => 1);
        move(m, f0, { x, y: 0.8 });
        cyl(m, x, 0, 0.55, 7.4, 10, RED, 10);
      }
      boxA(m, -8.5, 10, -0.7, 8.5, 11, 0.7, GREEN);
      const paint = [RED, BLUE, YELLOW, GREEN];
      for (let x = -8.4, n = 0; x <= 8.41; x += 0.7, n++) for (const sz of [-1, 1]) for (let t = 0; t < 2; t++) {
        const z = sz * (0.8 + t * 0.5);
        boxA(m, x - 0.25, 11 + t * 0.5, z - 0.3, x + 0.25, 11.5 + t * 0.5, z + 0.3, paint[(n + t) % 4]);
      }
      boxA(m, -1.6, 8.2, 0.7, 1.6, 10, 0.78, GOLD); boxA(m, -1.35, 8.4, 0.76, 1.35, 9.8, 0.95, INK);
      roof(m, 11, 4.4, 12, 3.6, 2, true);
      for (const [x, z, s] of [[-15, -3, 1.3], [15, -2, 1.2], [-13, 5, 1], [14, 5, 1.1]]) pine(m, x, 0, z, s);
      return { m, spec: 0.1 };
    },

    // Dongnae Eupseong: north gate with its pavilion, walls curving away over the hill
    dongnae() {
      const m = mesh(), rand = rng(71);
      field(m, -22, -14, 22, 14, 1, () => 0, (x, z) => (hash2(Math.floor(x / 2), Math.floor(z / 2)) < 0.5 ? C(0x3f6a2e) : C(0x47752f)));
      stoneMass(m, -6, 6, 0, 5, -4.5, 4.5, [{ cx: 0, hw: 1.8, spring: 2.6 }], rand, 0.5, 1.6);
      for (let x = -5.6; x < 5.6; x += 1.6) for (const z of [-4.3, 4.3]) boxA(m, x, 5, z - 0.25, x + 1.1, 5.8, z + 0.25, STONE[2]);
      pavilion(m, { w: 9, d: 5.4, y0: 5, h: 2.6, bays: 3, roof: [6.8, 4.2, 2.8, 1.5], ridge: true });
      for (const sx of [-1, 1]) {
        const pts = [];
        for (let k = 0; k <= 7; k++) pts.push([sx * (6 + k * 2), -0.18 * k * k]);
        wallPath(m, pts, 4.4, 3, rand, -1);
      }
      for (const [x, z, s] of [[-9, -9, 1.1], [9, -10, 1], [0, -12, 1.2], [-15, 4, 0.9], [15, 4, 1]]) pine(m, x, 0, z, s);
      return { m, spec: 0.1 };
    },

    // Busan Tower on Yongdusan hill: ribbed shaft, glass observation deck, stacked rings, flower clock
    busantower() {
      const m = mesh(), CON = C(0xdcdad2), CON2 = C(0xaeaca3), GLASS = C(0x3a5a78);
      lathe(m, [[16, 0], [14, 1.4], [10, 2.6], [5, 3.2], [0, 3.25]], 36, (a, y) => (y > 3.1 ? C(0x9c9686) : Math.floor((a / TAU) * 20) % 2 ? C(0x3f6a2e) : C(0x4a7a35)), () => 1);
      { const f0 = mark(m); lathe(m, [[1.7, 0], [1.4, 10], [1.2, 22], [1.1, 29]], 16, (a) => (Math.floor((a / TAU) * 16) % 2 ? CON : CON2), () => 1); move(m, f0, { y: 3.2 }); }
      { const f0 = mark(m);
        lathe(m, [[1.1, 0], [3.4, 1.2], [3.6, 1.4], [3.6, 3.6], [3.2, 4], [3.4, 4.4], [1.6, 5.2], [0, 5.3]], 28,
          (a, y) => (y > 1.3 && y < 3.7 ? (Math.floor((a / TAU) * 28) % 2 ? GLASS : C(0x2c4a66)) : CON), () => 1);
        move(m, f0, { y: 32.2 }); }
      for (let k = 0; k < 5; k++) { const f0 = mark(m); lathe(m, [[0.4, 0], [1.4 - k * 0.18, 0.25], [1.4 - k * 0.18, 0.45], [0.4, 0.7]], 14, () => CON2, () => 1); move(m, f0, { y: 37.6 + k * 0.9 }); }
      tube(m, [0, 37.5, 0], [0, 46, 0], 0.25, CON, 0.06);
      { const f0 = mark(m); plaza(m, 1.6, 3, 24, (j, k) => [RED, YELLOW, C(0xd86aa0), CREAM][(j + k) % 4]); move(m, f0, { x: 3.2, y: 3.3, z: 2.8 }); }
      for (const [x, z] of [[-3.5, -2.5], [-3.8, 2.6], [2.8, -3.4]]) pine(m, x, 3.2, z, 0.6);
      return { m, spec: 0.3, amb: 0.4 };
    },

    // Jagalchi Market: glass hall under a white roof of seagull wings, quay and fishing boats
    jagalchi() {
      const m = mesh(), GL = C(0x5d7f9a), WH = C(0xeeeee8);
      boxA(m, -16, -1, -12, 16, 0, -1.5, C(0x8a8a86));
      sea(m, -18, -1.5, 18, 12, -0.6);
      boxA(m, -12, 0, -9, 12, 4.4, -3, GL);
      for (let y = 1.4; y < 4.4; y += 1.5) boxA(m, -12.05, y, -9.05, 12.05, y + 0.15, -2.95, CREAM);
      field(m, -13.5, -10.5, 13.5, -1.5, 0.4, (x, z) => 4.6 + 2.3 * Math.pow(Math.abs(Math.sin((Math.PI * x) / 6.75)), 2) * (0.6 + 0.4 * Math.cos((z + 6) * 0.35)), () => WH);
      const HULL = [RED, BLUE, C(0x2f8f6a), YELLOW];
      for (const [x, z, yaw, k] of [[-11, 4, 0.2, 0], [-4, 7, -0.15, 1], [3, 4.5, 0.1, 2], [10, 7.5, -0.25, 3], [14, 3.5, 0.3, 1]]) {
        box(m, x, -0.7, z, 5, 1, 1.8, HULL[k], yaw);
        box(m, x - 0.6 * Math.cos(yaw), 0.3, z + 0.6 * Math.sin(yaw), 1.8, 1.1, 1.3, WHITE, yaw);
        tube(m, [x + 1.2 * Math.cos(yaw), 0.3, z - 1.2 * Math.sin(yaw)], [x + 1.2 * Math.cos(yaw), 3, z - 1.2 * Math.sin(yaw)], 0.08, INK);
      }
      return { m, spec: 0.35 };
    },

    // Yeongdo Bridge: Korea's first drawbridge, its lifting span raised over open water
    yeongdo() {
      const m = mesh(), rand = rng(73), DECK = C(0x8c8f96), RAIL = C(0x3f78b8);
      sea(m, -24, -10, 24, 10, -2.5);
      for (const x of [-18, -12.5, -7.5, 7.5, 12.5, 18]) stoneMass(m, x - 1, x + 1, -3, 1.6, -3, 3, [], rand, 0.5, 1.4);
      for (const [a, b] of [[-23, -6.5], [6.5, 23]]) {
        boxA(m, a, 1.6, -2.6, b, 2.4, 2.6, DECK);
        for (const z of [-2.5, 2.5]) boxA(m, a, 2.4, z - 0.1, b, 3.2, z + 0.1, RAIL);
        for (let x = a + 2; x < b; x += 4) for (const z of [-2.5, 2.5]) { tube(m, [x, 3.2, z], [x, 6, z], 0.1, INK); ball(m, x, 6.2, z, 0.3, YELLOW, { seg: 6 }); }
      }
      boxA(m, 6.5, 1.6, -3.4, 9.5, 5.4, 3.4, C(0x6d7a8a));
      const th = 1.0, L = 13, ux = -Math.cos(th), uy = Math.sin(th), nx = Math.sin(th), ny = Math.cos(th);
      const P = (t, h, z) => [6.5 + ux * t + nx * h, 2.4 + uy * t + ny * h, z];
      face(m, [P(0, 0, -2.6), P(L, 0, -2.6), P(L, 0, 2.6), P(0, 0, 2.6)], C(0xb8c4d0));
      face(m, [P(0, -0.8, -2.6), P(L, -0.8, -2.6), P(L, -0.8, 2.6), P(0, -0.8, 2.6)], C(0x5a5d63));
      for (const z of [-2.6, 2.6]) face(m, [P(0, 0, z), P(L, 0, z), P(L, -0.8, z), P(0, -0.8, z)], RAIL);
      face(m, [P(L, 0, -2.6), P(L, 0, 2.6), P(L, -0.8, 2.6), P(L, -0.8, -2.6)], DECK);
      for (const z of [-2.5, 2.5]) tube(m, P(0, 0.8, z), P(L, 0.8, z), 0.12, RAIL);
      for (let t = 1; t < L - 0.5; t += 2) face(m, [P(t, 0.03, -0.15), P(t + 1, 0.03, -0.15), P(t + 1, 0.03, 0.15), P(t, 0.03, 0.15)], YELLOW);
      return { m, spec: 0.25 };
    },

    // Gamcheon Culture Village: pastel box houses stacked in terraces up the hillside
    gamcheon() {
      const m = mesh(), rand = rng(79);
      const PASTEL = [C(0xf2a7a0), C(0x9fd8c8), C(0xf4d77a), C(0x9cc3ee), C(0xc7a8e0), C(0xf6efe0), C(0xf0b483)];
      const ground = (z) => ((9 - z) / 3) * 2.2 - 0.6;
      field(m, -18, -12, 18, 10.5, 1, (x, z) => ground(z), () => C(0x56604a));
      for (let r = 0; r < 7; r++) {
        const z = 9 - r * 3, y = ground(z);
        for (let x = -17 + rand() * 1.5; x < 16;) {
          const w = 2.2 + rand() * 1.4, h = 2 + rand() * 1.4, col = PASTEL[(rand() * PASTEL.length) | 0];
          boxA(m, x, y - 1.6, z - 1.3, x + w, y + h, z + 1.3, col);
          boxA(m, x + w * 0.3, y + h * 0.45, z + 1.3, x + w * 0.62, y + h * 0.8, z + 1.38, C(0x2a2f3a));
          if (rand() < 0.35) cyl(m, x + w * 0.7, z - 0.3, 0.45, y + h, y + h + 0.9, BLUE, 8);
          x += w + 0.25;
        }
      }
      return { m, spec: 0.1, amb: 0.4 };
    },

    // UN Memorial Cemetery: lawns with rows of flat markers and roses, flags along the front, memorial hall
    unmemorial() {
      const m = mesh(), LAWN = C(0x4f8a3c), LAWN2 = C(0x5c9846), PLAQ = C(0xc9c5bb), ROSE = C(0xc23a52);
      field(m, -18, -14, 18, 13, 1, () => 0, (x, z) => (Math.abs(x) < 1.4 ? C(0xcfc8b6) : (Math.floor(x / 2) + Math.floor(z / 2)) % 2 ? LAWN : LAWN2));
      for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) {
        const x = sx * (3.6 + i * 2.8), z = -5 + j * 2.4;
        boxA(m, x - 0.8, 0, z - 0.25, x + 0.8, 0.35, z + 0.45, PLAQ);
        ball(m, x, 0.15, z - 0.7, 0.32, ROSE, { sy: 0.6, seg: 6 });
      }
      const FLAG = [RED, BLUE, C(0xf2efe6), YELLOW, C(0x2f8f6a), C(0x203f8a), C(0xd96a2a)];
      for (let k = 0, x = -16; x <= 16; x += 2.3, k++) {
        if (Math.abs(x) < 1.5) continue;
        tube(m, [x, 0, 11], [x, 7, 11], 0.07, C(0xd8d8d8), 0.05, 5);
        const c = FLAG[k % FLAG.length];
        face(m, [[x, 6.9, 11], [x + 0.9, 6.8, 11.15], [x + 0.9, 5.9, 11.15], [x, 6, 11]], c);
        face(m, [[x + 0.9, 6.8, 11.15], [x + 1.7, 6.9, 11], [x + 1.7, 6, 11], [x + 0.9, 5.9, 11.15]], c);
      }
      boxA(m, -6, 0, -13, 6, 0.4, -9.5, GRANITE);
      boxA(m, -5.4, 0.4, -12.6, 5.4, 3.4, -10.4, WHITE);
      for (let x = -5; x <= 5.01; x += 1.25) cyl(m, x, -10, 0.2, 0.4, 3.4, WHITE, 8);
      boxA(m, -6.2, 3.4, -13, 6.2, 3.9, -9.6, C(0xd8d3c6));
      return { m, spec: 0.1, amb: 0.35 };
    },

    // Taejongdae: layered rock cliffs over the sea, pines on top, white lighthouse at the edge
    taejongdae() {
      const m = mesh();
      const coast = (x) => -1 + 2.6 * Math.sin(x * 0.22 + 0.5) + 1.2 * Math.sin(x * 0.61);
      const h = (x, z) => {
        const d = coast(x) - z;
        if (d <= 0) return Math.hypot(x - 7, z - coast(7) - 3.5) < 3 ? 0.35 : -1.2; // flat rock shelf below the cliff
        return 9 * smoothstep(d / 1.4) + 1.6 * Math.exp(-((x + 6) ** 2 + (z + 8) ** 2) / 40);
      };
      const STRATA = [C(0x8a6f58), C(0x6f5a4a), C(0xa08670)];
      field(m, -20, -16, 20, 12, 0.5, h, (x, z, y) => (y > 8.6 ? C(0x3f6a2e) : y > 0.2 ? STRATA[Math.floor(y / 0.6) % 3] : C(0x4a423a)));
      sea(m, -20, -4, 20, 12, 0);
      const lx = 2, lz = coast(2) - 2.2, ly = h(lx, lz);
      { const f0 = mark(m);
        lathe(m, [[1.4, 0], [1.2, 5], [1.0, 7], [1.5, 7.2], [1.5, 7.5], [0.9, 7.5], [0.9, 8.8], [1.1, 9], [0.6, 9.6], [0, 10]], 18,
          (a, y) => (y > 7.6 && y < 8.9 ? C(0x2e4a63) : y > 8.9 ? RED : WHITE), () => 1);
        move(m, f0, { x: lx, y: ly, z: lz }); }
      for (const [x, z, s] of [[-8, -8, 1.1], [-12, -6, 0.9], [-4, -11, 1], [8, -9, 1.2], [13, -10, 0.9], [-15, -12, 1]]) pine(m, x, h(x, z), z, s);
      return { m, spec: 0.12 };
    },

    // Gwangan Bridge: double-deck suspension bridge, two towers, LED-coloured cables over the bay
    gwangan() {
      const m = mesh(), ST = C(0xd5d8de), DK = C(0x707680), LED = [C(0x4f7cff), C(0x9a5cff), C(0x37c6d9)];
      sea(m, -26, -10, 26, 10, 0);
      boxA(m, -26, 5, -1.6, 26, 5.5, 1.6, DK); boxA(m, -26, 7, -1.6, 26, 7.5, 1.6, DK);
      for (const z of [-1.62, 1.62]) { boxA(m, -26, 7.5, z - 0.08, 26, 7.62, z + 0.08, LED[0]); boxA(m, -26, 5.5, z - 0.08, 26, 5.62, z + 0.08, LED[2]); }
      for (let x = -24; x <= 24; x += 4) if (Math.abs(x) > 11) boxA(m, x - 0.5, 0, -1.3, x + 0.5, 5, 1.3, ST);
      for (let x = -24; x <= 24; x += 2) for (const z of [-1.5, 1.5]) boxA(m, x - 0.1, 5.5, z - 0.1, x + 0.1, 7, z + 0.1, ST);
      for (const x of [-10, 10]) {
        for (const z of [-1.9, 1.9]) boxA(m, x - 0.5, 0, z - 0.35, x + 0.5, 22, z + 0.35, ST);
        for (const y of [8.5, 15, 21]) boxA(m, x - 0.45, y, -1.9, x + 0.45, y + 0.8, 1.9, ST);
      }
      const cab = (x) => (Math.abs(x) <= 10 ? 9 + 13 * (x / 10) ** 2 : 22 - (Math.abs(x) - 10));
      for (const z of [-1.9, 1.9]) {
        for (let x = -24; x < 24; x += 1) tube(m, [x, cab(x), z], [x + 1, cab(x + 1), z], 0.14, LED[1], 0.14, 5);
        for (let x = -23; x <= 23; x += 2) if (cab(x) > 8) tube(m, [x, cab(x), z], [x, 7.5, z], 0.05, LED[2], 0.05, 4);
      }
      return { m, spec: 0.3 };
    },

    // Hallasan: broad shield volcano, crater lake Baengnokdam at the top, small parasitic cones (oreum) around
    hallasan() {
      const m = mesh(), rand = rng(107), prof = [];
      for (let j = 0; j <= 24; j++) { const u = j / 24; prof.push([18 * (1 - u) + 3.2 * u, 9.5 * Math.pow(u, 1.25)]); }
      prof.push([2.9, 9.9]);
      const slope = (a, y) => {
        const base = y < 3 ? C(0x2f5a33) : y < 6.5 ? C(0x3f6a38) : y < 8.6 ? C(0x7c7a55) : C(0x8f8a80);
        return mix(base, [0, 0, 0], 0.18 * (0.5 + 0.5 * Math.sin(9 * a)));
      };
      lathe(m, prof, 72, slope, (a, y) => 1 + (0.05 * Math.sin(5 * a + 1) + 0.03 * Math.sin(13 * a)) * (y / 9.5));
      lathe(m, [[2.9, 9.9], [2.4, 9.7], [2.1, 8.8], [0, 8.75]], 32, (a, y) => (y < 8.85 ? WATER : C(0x8f8a80)), () => 1);
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * TAU + rand() * 0.4, r = 11 + rand() * 5, u = (18 - r) / 14.8, y = 9.5 * Math.pow(Math.max(0, u), 1.25);
        const f0 = mark(m);
        lathe(m, [[2.2, 0], [1.4, 1.6], [0.9, 1.8], [0.5, 1.4], [0, 1.4]], 12, () => C(0x4f7a3a), () => 1);
        move(m, f0, { x: r * Math.cos(a), y: y - 0.3, z: r * Math.sin(a) });
      }
      return { m, spec: 0.08 };
    },

    // Seongsan Ilchulbong: a broad tuff cone rising straight from the sea, a wide bowl-shaped crater
    // with a green floor and a jagged rim, sheer sea cliffs, and the low grassy neck to the west (-x).
    // Seen from higher up than other sites so the crater bowl reads.
    seongsan() {
      const m = mesh(), rand = rng(109), TUFF = [C(0x8a603e), C(0xe0c08a), C(0x6f4c32)], GRASS = C(0x4f9a40), FLOOR = C(0xa8dc60);
      const wob = (a) => 1 + 0.05 * Math.sin(3 * a + 0.4) + 0.03 * Math.sin(7 * a);
      const west = (a) => smoothstep((-Math.cos(a) - 0.6) / 0.35); // 1 on the land side, 0 on the cliffs
      const h = (x, z) => {
        const a = Math.atan2(z, x), r = Math.hypot(x, z) / wob(a), w = west(a);
        if (r < 4.8) return 3.6 + 0.04 * r * r; // crater floor
        if (r < 8) return 4.5 + 6 * smoothstep((r - 4.8) / 3.2) + 0.6 * Math.abs(Math.sin(a * 11)) * smoothstep((r - 7) / 1); // bowl, then the jagged rim
        const rim = 10.5 + 0.6 * Math.abs(Math.sin(a * 11)), t = r - 8;
        const cliff = t < 3.4 ? rim - (rim - 0.9) * Math.pow(t / 3.4, 0.8) + 1.1 * Math.abs(Math.sin(a * 17)) * Math.sin((Math.PI * t) / 3.4) : 0.9 - 1.2 * smoothstep((t - 3.4) / 1.2); // gullied cliff
        const slope = t < 6 ? 0.7 + (rim - 0.7) * Math.pow(1 - t / 6, 1.6) : 0.7 - 1.5 * smoothstep((t - 6) / 2);
        let y = cliff + (slope - cliff) * w;
        if (x < -9 && Math.abs(z) < 2.6) y = Math.max(y, 0.75 - 0.08 * z * z); // the neck of land to the island
        return y;
      };
      const disc = [...Array(48).keys()].map((k) => [14.8 * Math.cos((k / 48) * TAU), 14.8 * Math.sin((k / 48) * TAU)]);
      slab(m, disc, 0.4, -0.5, h, (x, z, y) => {
        const a = Math.atan2(z, x), r = Math.hypot(x, z) / wob(a), w = west(a);
        if (y < 0.5) return BASALT;
        if (r < 5.4) return FLOOR;
        if (r < 7.4) return GRASS;
        if (r < 8.9) return TUFF[1]; // pale rim
        if (w > 0.5 || (x < -9 && Math.abs(z) < 2.6)) return Math.abs(z) < 0.4 && x < -6 ? C(0xcbb994) : hash2(Math.floor(x), Math.floor(z)) < 0.2 ? TUFF[0] : GRASS;
        return hash2(Math.floor(a * 40), Math.floor(y / 1.6)) < 0.5 ? TUFF[0] : TUFF[2]; // ribbed cliff face
      }, GRASS);
      plaza(m, 15, 8, 48, (j, k) => mix(WATER, C(0x7fb4d0), (j + k) % 5 ? 0 : 0.6)); // round sea, so the cone fills the frame
      for (let k = 0; k < 18; k++) { const a = -2.2 + (k / 17) * 4.4, r = 11.6 + rand(); ball(m, r * Math.cos(a), 0.1, r * Math.sin(a), 0.7, WHITE, { sy: 0.35, seg: 8 }); }
      return { m, spec: 0.08, amb: 0.45, pitch: 0.62, edge: 0.06 };
    },

    // Manjanggul: lava tube cut open on one side; ropy lava floor, the 7.6 m lava column, lamps
    manjanggul() {
      const m = mesh(), B1 = C(0x3f3c39), B2 = C(0x55504a), B3 = C(0x6b5a48), LAMP = C(0xffc860);
      const R = 5, Lz = 7, nA = 22, nZ = 16, base = mark(m);
      for (let j = 0; j <= nZ; j++) for (let i = 0; i <= nA; i++) {
        const a = Math.PI * 0.3 + (Math.PI * 0.7 * i) / nA, z = -Lz + (2 * Lz * j) / nZ, w = 1 + 0.06 * Math.sin(3 * z + a * 4);
        vert(m, R * Math.cos(a) * w, 0.8 * R * Math.sin(a) * w, z, Math.cos(a), Math.sin(a), 0, hash2(i, j) < 0.4 ? B1 : (Math.sin(a) * 4) % 1 < 0.2 ? B3 : B2);
      }
      for (let j = 0; j < nZ; j++) for (let i = 0; i < nA; i++) { const a = base + j * (nA + 1) + i, c = a + nA + 1; m.i.push(a, a + 1, c + 1, a, c + 1, c); }
      field(m, -R, -Lz, R, Lz, 0.6, (x, z) => 0.15 * Math.sin(z * 1.3 + x * 0.5), (x, z, y) => (y > 0.08 ? B3 : B1));
      // arched rim at both open ends so the tube reads as a tunnel
      for (const z of [-Lz, Lz]) for (let i = 0; i < 12; i++) {
        const a0 = Math.PI * (0.3 + (0.7 * i) / 12), a1 = Math.PI * (0.3 + (0.7 * (i + 1)) / 12);
        tube(m, [R * 1.05 * Math.cos(a0), 0.84 * R * Math.sin(a0), z], [R * 1.05 * Math.cos(a1), 0.84 * R * Math.sin(a1), z], 0.35, B3);
      }
      { const f0 = mark(m);
        lathe(m, [[1.5, 0], [1.1, 0.8], [0.9, 2.2], [1.0, 3.2], [1.6, 3.7], [2.4, 3.95]], 16, (a) => (Math.floor((a / TAU) * 16) % 2 ? B2 : B3), (a, y) => 1 + 0.1 * Math.sin(5 * a + y * 2));
        move(m, f0, { x: 0.6, z: 2 }); }
      for (let z = -6; z <= 6; z += 3) ball(m, -R + 0.7, 0.5, z, 0.25, LAMP, { seg: 6 });
      return { m, spec: 0.15, amb: 0.45 };
    },

    // Daepo Jusangjeolli: hexagonal basalt columns stepping down into the waves
    jusangjeolli() {
      const m = mesh(), rand = rng(97), COL = [C(0x4a4744), C(0x585450), C(0x3d3a37)], TOP = C(0x86817a);
      sea(m, -18, -3, 18, 14, 0);
      boxA(m, -17.5, -1, -17, 17.5, 9.6, -12.8, BASALT);
      boxA(m, -17.5, 9.6, -17, 17.5, 10.1, -12.8, C(0x4f7a3a));
      const r = 0.9, dx = r * Math.sqrt(3);
      for (let j = 0; j < 12; j++) for (let i = 0; i < 20; i++) {
        const x = -16.5 + i * dx + ((j % 2) * dx) / 2, z = -12.4 + j * r * 1.5;
        const hgt = 9 - Math.max(0, z + 5) * 1.05 + rand() * 1.4 + 1.2 * Math.sin(x * 0.5);
        if (hgt < -0.4) continue;
        const f0 = mark(m);
        lathe(m, [[0, hgt], [r * 0.97, hgt], [r * 0.97, -1]], 6, (a, y) => (y > hgt - 0.01 ? TOP : COL[(i + j) % 3]), () => 1);
        move(m, f0, { x, z, yaw: Math.PI / 6 });
      }
      for (let k = 0; k < 10; k++) ball(m, -15 + k * 3.3 + rand(), 0.2, 4.2 + rand() * 2, 0.7, WHITE, { sy: 0.4, seg: 8 });
      return { m, spec: 0.15 };
    },

    // Jeongbang Waterfall: a white sheet of water falling from a basalt cliff straight into the sea
    jeongbang() {
      const m = mesh(), rand = rng(113), FOAM = C(0xe8f2f6);
      const cliffZ = (x) => -2 + 0.8 * Math.sin(x * 0.4);
      const h = (x, z) => {
        const d = cliffZ(x) - z;
        if (d <= 0) return -1;
        return 10 * smoothstep(d / 1.2) - (Math.abs(x) < 1.8 ? 0.6 * smoothstep(d / 1.2) : 0) + 1.2 * Math.exp(-((x + 8) ** 2 + (z + 9) ** 2) / 30);
      };
      field(m, -18, -14, 18, 10, 0.5, h, (x, z, y) => (y > 9.3 ? C(0x3f6a2e) : y > 0.1 ? (hash2(Math.floor(x * 2), Math.floor(y * 1.5)) < 0.5 ? BASALT : BASALT2) : C(0x3a3632)));
      sea(m, -18, -3, 18, 10, 0);
      const z0 = cliffZ(0) + 0.35;
      for (let k = 0; k < 8; k++) { const x0 = -1.8 + k * 0.45; face(m, [[x0, 9.4, z0], [x0 + 0.45, 9.4, z0], [x0 + 0.45, 0.2, z0 + 0.7], [x0, 0.2, z0 + 0.7]], k % 2 ? WHITE : C(0xbfe0ee)); }
      for (let k = 0; k < 7; k++) ball(m, -1.8 + k * 0.6, 0.2, z0 + 1.2 + rand(), 0.65, FOAM, { sy: 0.5, seg: 8 });
      for (const [x, z, s] of [[-7, -7, 1.1], [-12, -5, 0.9], [6, -8, 1], [12, -6, 1.1], [3, -11, 0.9]]) pine(m, x, h(x, z), z, s);
      return { m, spec: 0.2 };
    },

    // Yongduam: a lava rock like a dragon's head rising from the sea, mouth open
    yongduam() {
      const m = mesh(), rand = rng(101);
      sea(m, -16, -12, 16, 12, 0);
      const spine = [[-4, -1, 0], [-3, 3, 0], [-1.5, 6.5, 0.3], [0.8, 8.5, 0.6]], rad = [3, 2.6, 2.1, 1.8];
      for (let k = 0; k < spine.length - 1; k++) tube(m, spine[k], spine[k + 1], rad[k], BASALT2, rad[k + 1], 12);
      for (let k = 0; k < spine.length; k++) ball(m, ...spine[k], rad[k], k % 2 ? BASALT : BASALT2);
      ball(m, 2.6, 8.6, 0.6, 2, BASALT2, { sx: 1.6, sy: 0.9 });
      ball(m, 5.2, 9.1, 0.6, 1.1, BASALT, { sx: 1.7, sy: 0.6 });
      ball(m, 4.8, 7.4, 0.6, 1, BASALT, { sx: 1.5, sy: 0.5 });
      ball(m, 4.7, 8.25, 0.6, 0.75, INK, { sx: 1.5, sy: 0.3 });
      for (const sz of [-1, 1]) ball(m, 3.4, 9.5, 0.6 + sz * 1.55, 0.3, C(0x2a2622));
      for (let k = 0; k < 6; k++) {
        const t = k / 6, p = [-3.6 + t * 5.5, 2 + t * 8, 0.3], f0 = mark(m);
        lathe(m, [[0.7, 0], [0, 1.4 - t * 0.5]], 6, () => BASALT, () => 1);
        move(m, f0, { x: p[0] - 1.6 * (1 - t), y: p[1] + 1.4, z: p[2] });
      }
      for (let k = 0; k < 14; k++) { const a = rand() * TAU, r = 4 + rand() * 6; ball(m, r * Math.cos(a) - 1, -0.3, r * Math.sin(a), 0.8 + rand() * 1.2, k % 2 ? BASALT : BASALT2, { sy: 0.6, seg: 8 }); }
      for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; ball(m, -3.5 + 3.6 * Math.cos(a), 0.15, 3.6 * Math.sin(a), 0.6, WHITE, { sy: 0.35, seg: 8 }); }
      return { m, spec: 0.15, amb: 0.4 };
    },

    // Dol hareubang: one basalt "stone grandfather" on a low plinth, filling the frame so the hat, eyes,
    // nose and hands read. Turned so it faces the viewer at the yaw the still tiles are drawn at (0.7).
    dolhareubang() {
      const m = mesh();
      hareubang(m, 0, 0, 1, -0.7);
      return { m, spec: 0.12, amb: 0.5 };
    },

    // Seongeup Folk Village: thatched houses behind black basalt walls, an old tree, hareubang at the gate
    seongeup() {
      const m = mesh(), rand = rng(89);
      field(m, -20, -15, 20, 15, 1, () => 0, (x, z) => (Math.abs(z - 1) < 1.2 ? C(0x9c8f78) : C(0x4a7a35)));
      for (const [x, z] of [[-10, -7], [0, -8], [10, -7], [-11, 8], [-1, 9], [10, 8]]) {
        hanok(m, x, 0, z, 0, 5.6, 3.6, true);
        const s = z < 0 ? 1 : -1, x0 = x - 4.4, x1 = x + 4.4, zb = z - s * 3.6, zf = z + s * 3.4;
        stoneWall(m, x0, zb, x1, zb, rand); stoneWall(m, x0, zb, x0, zf, rand); stoneWall(m, x1, zb, x1, zf, rand);
        stoneWall(m, x0, zf, x - 0.9, zf, rand); stoneWall(m, x + 0.9, zf, x1, zf, rand);
      }
      tube(m, [5, 0, 2.8], [5.3, 3.5, 3], 0.45, BARK); limb(m, [[5.3, 3.5, 3], [3.5, 5.5, 2.5]], 0.25, BARK); limb(m, [[5.3, 3.5, 3], [7, 5.2, 3.6]], 0.25, BARK);
      for (const [x, y, z, r] of [[5.2, 6.2, 3, 2.6], [3.4, 5.8, 2.4, 1.8], [7.1, 5.7, 3.6, 1.9]]) ball(m, x, y, z, r, LEAF, { sy: 0.7, seg: 10 });
      hareubang(m, -17.5, -1.2, 0.45, Math.PI / 2); hareubang(m, -17.5, 3.2, 0.45, Math.PI / 2);
      return { m, spec: 0.08, amb: 0.36 };
    },

    // Gwandeokjeong, Jeju Mokgwana: the island's oldest building, wide eaves on a stone terrace
    mokgwana() {
      const m = mesh(), rand = rng(103);
      boxA(m, -16, -0.4, -12, 16, 0, 12, C(0x9c9686));
      stoneMass(m, -9, 9, 0, 1.2, -6, 6, [], rand, 0.4, 1.8);
      for (let k = 0; k < 3; k++) boxA(m, -2.5, 0, 6, 2.5, 1.2 - (k + 1) * 0.3, 6 + (k + 1) * 0.6, STONE[k]);
      pavilion(m, { w: 14, d: 8, y0: 1.2, h: 3.2, bays: 5, roof: [11, 7, 3.4, 1.6], ridge: true });
      hareubang(m, -4.5, 9.5, 0.5); hareubang(m, 4.5, 9.5, 0.5);
      stoneWall(m, -15, -10, 15, -10, rand, 3);
      for (const [x, z] of [[-13, -6], [13, -5], [-13, 6]]) pine(m, x, 0, z, 1);
      return { m, spec: 0.1 };
    },

    // Jeju haenyeo: divers' stone shelter (bulteok) on the black shore, orange floats and divers at sea
    haenyeo() {
      const m = mesh(), rand = rng(83), ORANGE = C(0xf07a2a), SUIT = C(0x1e2226);
      sea(m, -12, -6, 15, 10, 0);
      field(m, -12, -13.5, 15, -5.5, 1, (x, z) => 0.6 + 0.3 * Math.sin(x * 0.7) * Math.cos(z * 0.9), (x, z) => (hash2(Math.floor(x), Math.floor(z)) < 0.5 ? BASALT : BASALT2));
      for (let k = 0; k < 14; k++) ball(m, -11 + rand() * 25, -0.3, -6 + rand() * 2, 1 + rand() * 1.2, k % 2 ? BASALT : BASALT2, { sx: 1.3, sy: 0.5 + rand() * 0.4, seg: 8 });
      for (let t = 0; t < 3; t++) for (let k = 0; k < 22; k++) {
        const a = (k / 22) * TAU + t * 0.15;
        if (a > 1.2 && a < 1.9) continue;
        box(m, -8 + 3.4 * Math.cos(a), 0.6 + t * 0.55, -10 + 3.4 * Math.sin(a), 0.9, 0.55, 0.7, (k + t) % 2 ? BASALT : BASALT2, -a);
      }
      ball(m, -8, 0.8, -10, 0.5, ORANGE, { seg: 6 });
      for (const [x, z] of [[2, 4], [8, 7], [13, 3]]) {
        ball(m, x, 0.3, z, 0.9, ORANGE);
        tube(m, [x, 0, z], [x, -1.4, z], 0.05, INK);
        ball(m, x, -0.7, z + 0.3, 0.5, C(0x3a6a4a), { sy: 0.8, seg: 6 });
      }
      // a haenyeo standing on the rocks with her float and net bag
      { const f0 = mark(m), SKN = SKIN;
        limb(m, [[-0.4, 0, 0], [-0.4, 1.6, 0], [-0.35, 3.1, 0]], 0.38, SUIT); limb(m, [[0.4, 0, 0], [0.45, 1.6, 0.1], [0.35, 3.1, 0]], 0.38, SUIT);
        { const f1 = mark(m); lathe(m, [[0.85, 0], [1.0, 0.8], [0.9, 1.8], [0.55, 2.3], [0, 2.4]], 14, () => SUIT, () => 1); move(m, f1, { y: 3 }); }
        ball(m, 0, 6.1, 0, 0.62, SKN); ball(m, 0, 6.35, 0, 0.66, SUIT, { sy: 0.85 });
        box(m, 0, 6.45, 0.5, 1.0, 0.35, 0.2, C(0x9fd0e8));
        limb(m, [[-0.9, 5.1, 0], [-1.5, 3.9, 0.4], [-1.9, 3.1, 0.9]], 0.26, SUIT);
        limb(m, [[0.9, 5.1, 0], [1.4, 4.0, 0.2], [1.5, 3.2, 0.3]], 0.26, SUIT);
        ball(m, -2.4, 2.3, 1.2, 1.15, ORANGE);
        ball(m, 1.6, 2.0, 0.4, 0.8, C(0x3a6a4a), { sy: 1.2, seg: 8 });
        move(m, f0, { x: -1, y: 0.8, z: -8, yaw: 0.3, sx: 1.8, sy: 1.8, sz: 1.8 }); }
      ball(m, 3.2, 0.35, 4.6, 0.45, SUIT);
      box(m, 3.2, 0.25, 5.0, 0.6, 0.25, 0.1, C(0x9fd0e8));
      ball(m, 3.2, -0.15, 4.6, 0.6, SUIT, { sx: 1.4, sy: 0.6 });
      limb(m, [[9.2, -0.3, 8.5], [9.5, 1.3, 8.6]], 0.2, SUIT); limb(m, [[9.7, -0.3, 8.5], [10.1, 1.2, 8.3]], 0.2, SUIT);
      box(m, 9.5, 1.3, 8.6, 0.5, 0.7, 0.08, SUIT); box(m, 10.1, 1.2, 8.3, 0.5, 0.7, 0.08, SUIT);
      return { m, spec: 0.2 };
    },

    // Gwanghwamun, the main gate of Gyeongbokgung
    gyeongbokgung() {
      const m = mesh(), rand = rng(7);
      stoneMass(m, -15, 15, 0, 7, -6, 6, [{ cx: -7.2, hw: 1.7, spring: 3.6 }, { cx: 0, hw: 2.0, spring: 3.9 }, { cx: 7.2, hw: 1.7, spring: 3.6 }], rand);
      // low stone parapet around the top of the platform
      for (let x = -14.6; x < 14.6; x += 1.7) for (const z of [-5.8, 5.8]) boxA(m, x, 7, z - 0.25, x + 1.2, 7.8, z + 0.25, STONE[2]);
      for (let z = -4.9; z < 4.9; z += 1.7) for (const x of [-14.8, 14.8]) boxA(m, x - 0.25, 7, z, x + 0.25, 7.8, z + 1.2, STONE[2]);
      pavilion(m, { w: 20, d: 8.4, y0: 7, h: 3.2, bays: 5, roof: [14, 8.2, 3.4, 2] });
      pavilion(m, { w: 14, d: 6, y0: 13.8, h: 3, bays: 3, roof: [10.5, 6.4, 5.2, 1.8], ridge: true });
      return { m, spec: 0.1 };
    },

    // Joseon white porcelain moon jar on a wooden stand
    moonjar() {
      const m = mesh();
      for (let k = 0; k < 5; k++) boxA(m, -6 + (k * 12) / 5, 0, -6, -6 + ((k + 1) * 12) / 5, 1.2, 6, k % 2 ? C(0x5b3b26) : C(0x6a452c));
      const prof = [[2.5, 1.2], [2.9, 1.35]];
      for (let j = 0; j <= 40; j++) {
        const u = j / 40;
        prof.push([7.8 * Math.pow(Math.sin(Math.PI * (0.1 + 0.8 * u)), 0.8), 1.5 + 14.6 * u]);
      }
      prof.push([3.4, 16.3], [3.45, 16.7], [2.95, 16.75], [2.8, 16.2]);
      const seam = (a) => 8.8 + 0.22 * Math.sin(a + 0.6);
      const stains = [[0.8, 11.5, 2.2], [2.9, 5.5, 2.8], [4.6, 12.8, 1.6], [5.6, 4.2, 1.8]];
      const GLAZE = C(0xf2eee3), STAIN = C(0xcdb892), SEAM = C(0xc4bcab);
      lathe(m, prof, 72, (a, y) => {
        if (Math.abs(y - seam(a)) < 0.2) return SEAM;
        let k = 0;
        for (const [sa, sy, r] of stains) {
          const da = Math.atan2(Math.sin(a - sa), Math.cos(a - sa)) * 7.5;
          k = Math.max(k, 1 - Math.hypot(da, y - sy) / r);
        }
        k = 0.55 * k * k;
        return [GLAZE[0] + (STAIN[0] - GLAZE[0]) * k, GLAZE[1] + (STAIN[1] - GLAZE[1]) * k, GLAZE[2] + (STAIN[2] - GLAZE[2]) * k];
      }, (a, y) => {
        const bulge = Math.max(0, Math.sin((Math.PI * (y - 1.2)) / 15.5));
        const half = y > seam(a) ? 0.014 : -0.014; // the two thrown halves never match exactly
        return 1 + bulge * (0.025 * Math.sin(2 * a + 0.7) + 0.015 * Math.sin(3 * a + 2) + half * Math.cos(a));
      });
      plaza(m, 2.8, 1, 24, () => C(0x3a352d)); // dark inside of the mouth
      for (let q = m.p.length - 24 * 4 * 3 + 1; q < m.p.length; q += 3) m.p[q] = 16.2;
      return { m, spec: 0.75, amb: 0.55 }; // porcelain glows evenly
    },

    // Changdeokgung Secret Garden: Buyongji pond, Buyongjeong pavilion, island pine, Juhamnu above
    changdeokgung() {
      const m = mesh(), rand = rng(5), GRASS = C(0x34512f);
      boxA(m, -16, -2, -13, -11, 0, 10, GRASS); boxA(m, 11, -2, -13, 16, 0, 10, GRASS);
      boxA(m, -11, -2, 8, 11, 0, 10, GRASS); boxA(m, -11, -2, -13, 11, 0, -8, GRASS);
      for (const [z0, z1] of [[7.4, 8], [-8, -7.4]]) stoneMass(m, -11, 11, -2, 0.2, z0, z1, [], rand, 0.55, 1.5);
      for (const sx of [-1, 1]) { const f0 = mark(m); stoneMass(m, -7.4, 7.4, -2, 0.2, -0.3, 0.3, [], rand, 0.55, 1.5); move(m, f0, { x: sx * 10.7, yaw: Math.PI / 2 }); }
      field(m, -10.4, -7.4, 10.4, 7.4, 0.5, (x, z) => -1.2 + 0.05 * Math.sin(x * 1.3 + z * 0.7), (x, z) => mix(WATER, C(0x4d8fb0), 0.5 + 0.5 * Math.sin(x * 0.9 - z * 0.6)));
      // round island with a pine
      { const f0 = mark(m); lathe(m, [[0, -1.3], [2.6, -1.3], [2.6, 0.1], [2.3, 0.3], [0, 0.4]], 18, () => STONE[1], () => 1); move(m, f0, { x: 3.5, z: -2 }); }
      tube(m, [3.5, 0.3, -2], [3.1, 2.4, -1.6], 0.22, BARK); tube(m, [3.1, 2.4, -1.6], [3.9, 4, -2.2], 0.18, BARK);
      ball(m, 3.9, 4.3, -2.2, 1.6, PINE, { sy: 0.45 }); ball(m, 2.6, 3.2, -1.3, 1.2, PINE, { sy: 0.45 });
      // Buyongjeong: cross-shaped pavilion with two legs standing in the water
      for (const x of [-1.6, 1.6]) boxA(m, x - 0.3, -1.3, 5.6, x + 0.3, 0.6, 6.2, STONE[0]);
      boxA(m, -3, 0.4, 5.4, 3, 0.7, 10, WOOD);
      { const f0 = mark(m); pavilion(m, { w: 6, d: 3.4, y0: 0.7, h: 2, bays: 2, roof: [4.6, 3, 1.6, 0.9] }); move(m, f0, { z: 7.4 }); }
      { const f0 = mark(m); pavilion(m, { w: 4.6, d: 2.6, y0: 0.7, h: 2, bays: 1, roof: [3.6, 2.4, 1.5, 0.8], ridge: true }); move(m, f0, { z: 7.2, yaw: Math.PI / 2 }); }
      // Juhamnu on its terraces above the pond
      for (let k = 0; k < 3; k++) stoneMass(m, -9 + k, 9 - k, k * 0.9, k * 0.9 + 0.9, -13 + k * 0.3, -10 - k * 0.5, [], rand, 0.45, 1.6);
      { const f0 = mark(m); pavilion(m, { w: 11, d: 5, y0: 2.7, h: 2.6, bays: 5, roof: [8, 4.4, 2.2, 1] }); pavilion(m, { w: 9, d: 4, y0: 6.3, h: 2.2, bays: 5, roof: [7, 3.8, 2.8, 1.1], ridge: true }); move(m, f0, { z: -11.5 }); }
      return { m, spec: 0.12 };
    },

    // Jongmyo: the very long hall of royal ancestral tablets on its wide stone terrace
    jongmyo() {
      const m = mesh(), rand = rng(9);
      stoneMass(m, -24, 24, 0, 1.2, -9, 12, [], rand, 0.6, 2.4);
      boxA(m, -1, 1.2, -1, 1, 1.32, 12, STONE[2]); // spirit path
      stoneMass(m, -21.5, 21.5, 1.2, 1.9, -9, -1, [], rand, 0.35, 2.2);
      { const f0 = mark(m); pavilion(m, { w: 40, d: 6.4, y0: 1.9, h: 3.4, bays: 19, roof: [22.5, 5.4, 3.6, 0.7], ridge: true }); move(m, f0, { z: -5 }); }
      for (const sx of [-1, 1]) { const f0 = mark(m); pavilion(m, { w: 11, d: 4, y0: 1.2, h: 2.8, bays: 5, roof: [6.6, 3.3, 2.4, 0.6], ridge: true }); move(m, f0, { x: sx * 22, z: 3.5, yaw: Math.PI / 2 }); }
      return { m, spec: 0.1 };
    },

    // Sungnyemun: single-arch stone gate with a two-storey tower and short stretches of city wall
    sungnyemun() {
      const m = mesh(), rand = rng(13);
      stoneMass(m, -10, 10, 0, 6.5, -5.5, 5.5, [{ cx: 0, hw: 2.2, spring: 3.4 }], rand, 0.5, 1.8);
      for (let x = -9.6; x < 9.6; x += 1.6) for (const z of [-5.3, 5.3]) boxA(m, x, 6.5, z - 0.25, x + 1.1, 7.3, z + 0.25, STONE[2]);
      pavilion(m, { w: 13, d: 6.4, y0: 6.5, h: 2.8, bays: 5, roof: [9.6, 5.6, 2.8, 1.6] });
      pavilion(m, { w: 10, d: 4.2, y0: 12.6, h: 2.6, bays: 5, roof: [8, 4.4, 4.2, 1.5], ridge: true });
      for (const sx of [-1, 1]) { const pts = []; for (let k = 0; k <= 4; k++) pts.push([sx * (10 + k * 1.5), -0.4 * k]); wallPath(m, pts, 4, 3, rand, sx); }
      return { m, spec: 0.1 };
    },

    // Dabotap pagoda, Bulguksa: stairs, pillars, square and octagonal railings, lotus, finial
    bulguksa() {
      const m = mesh(), rand = rng(17), S = C(0xcfc7b5), S2 = C(0xbdb4a0);
      stoneMass(m, -5, 5, 0, 1.2, -5, 5, [], rand, 0.4, 1.5);
      for (let q = 0; q < 4; q++) {
        const f0 = mark(m);
        for (let k = 0; k < 4; k++) boxA(m, -1.2, k * 0.3, 5 + (3 - k) * 0.6, 1.2, k * 0.3 + 0.3, 5 + (4 - k) * 0.6, k % 2 ? S : S2);
        move(m, f0, { yaw: (q * Math.PI) / 2 });
      }
      for (const x of [-3.2, 3.2]) for (const z of [-3.2, 3.2]) boxA(m, x - 0.45, 1.2, z - 0.45, x + 0.45, 5, z + 0.45, S);
      boxA(m, -0.8, 1.2, -0.8, 0.8, 5, 0.8, S2);
      boxA(m, -4.8, 5, -4.8, 4.8, 5.5, 4.8, S); boxA(m, -4.2, 5.5, -4.2, 4.2, 5.9, 4.2, S2);
      for (let k = -3; k <= 3; k += 1.5) for (const z of [-3.6, 3.6]) { boxA(m, k - 0.15, 5.9, z - 0.15, k + 0.15, 7.1, z + 0.15, S); boxA(m, z - 0.15, 5.9, k - 0.15, z + 0.15, 7.1, k + 0.15, S); }
      for (const z of [-3.6, 3.6]) { boxA(m, -3.6, 6.8, z - 0.1, 3.6, 7, z + 0.1, S2); boxA(m, z - 0.1, 6.8, -3.6, z + 0.1, 7, 3.6, S2); }
      lathe(m, [[2.2, 5.9], [2.2, 7.8], [2.6, 8], [0, 8.1]], 8, () => S, () => 1);
      for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; boxA(m, 2.6 * Math.cos(a) - 0.12, 8, 2.6 * Math.sin(a) - 0.12, 2.6 * Math.cos(a) + 0.12, 9, 2.6 * Math.sin(a) + 0.12, S2); }
      for (let k = 0; k < 8; k++) { const a = ((k + 0.5) / 8) * TAU; cyl(m, 1.5 * Math.cos(a), 1.5 * Math.sin(a), 0.22, 8, 9.6, S, 6); }
      lathe(m, [[1, 9.4], [2.4, 9.7], [2.7, 10.2], [0, 10.25]], 32, () => S2, (a) => 1 + 0.08 * Math.abs(Math.cos(4 * a)));
      lathe(m, [[0, 10.3], [3.1, 10.3], [3.1, 10.6], [2.2, 11], [0, 11.2]], 8, () => S, () => 1);
      cyl(m, 0, 0, 0.5, 11.2, 11.8, S2); ball(m, 0, 12.2, 0, 0.7, S); lathe(m, [[0, 12.8], [1, 12.8], [1, 13], [0, 13]], 8, () => S2, () => 1);
      ball(m, 0, 13.5, 0, 0.5, S); tube(m, [0, 13.8, 0], [0, 15.6, 0], 0.18, S2, 0.08);
      return { m, spec: 0.12 };
    },

    // Seokguram: the seated granite Buddha on a lotus pedestal, with the lotus halo behind
    seokguram() {
      const m = mesh(), G = GRANITE, G2 = C(0xcfc8b8);
      lathe(m, [[0, 0], [5.4, 0], [5.4, 1], [4.6, 1.3], [3.8, 1.3], [3.6, 2.8], [4.4, 3.2], [5.2, 3.7], [0, 3.8]], 32, (a, y) => (y > 3 ? G2 : G), (a, y) => (y > 3 ? 1 + 0.06 * Math.abs(Math.cos(8 * a)) : 1));
      ball(m, 0, 4.6, 0.6, 1, G, { sx: 4.6, sy: 1.1, sz: 3 });                  // crossed legs
      { const f0 = mark(m); lathe(m, [[2.4, 0], [2.6, 1.4], [2.9, 2.8], [2.5, 3.5], [1, 3.9], [0.7, 4.2]], 24, () => G, () => 1); move(m, f0, { y: 4.8, sz: 0.72 }); }
      ball(m, 0, 10.2, 0.2, 1.45, G, { sy: 1.1 }); ball(m, 0, 11.6, 0.1, 0.8, G2);  // head, ushnisha
      for (const sx of [-1, 1]) boxA(m, sx * 1.45 - 0.15, 9.4, -0.1, sx * 1.45 + 0.15, 10.6, 0.4, G2);
      limb(m, [[2.6, 7.9, 0], [3.1, 6, 0.9], [2.6, 4.8, 2.6]], 0.55, G);       // right hand touching the earth
      limb(m, [[-2.6, 7.9, 0], [-2.7, 6.1, 1], [-0.6, 5.3, 1.6]], 0.55, G);    // left hand in the lap
      ball(m, 0, 5.4, 1.7, 0.6, G2, { sx: 1.4 });
      halo(m, 0, 10.4, -3.2, 3.6, 4, 32, (j, k) => (j === 3 ? (k % 2 ? G : G2) : j % 2 ? G2 : G));
      tube(m, [0, 0, -3.2], [0, 6.8, -3.2], 0.3, G2);
      return { m, spec: 0.2, amb: 0.38 };
    },

    // Cheomseongdae: bottle-shaped observatory of 27 stone courses with its south window
    cheomseongdae() {
      const m = mesh(), rand = rng(21);
      stoneMass(m, -5.2, 5.2, 0, 0.8, -5.2, 5.2, [], rand, 0.8, 2.6);
      stoneMass(m, -4.5, 4.5, 0.8, 1.6, -4.5, 4.5, [], rand, 0.8, 2.2);
      const prof = [];
      for (let j = 0; j < 27; j++) {
        const u = j / 26, r = 1.6 + 1.5 * Math.pow(1 - u, 1.7) + 0.25 * Math.sin(Math.PI * Math.min(1, u * 2.2));
        prof.push([r, 1.6 + j * 0.55], [r, 1.6 + j * 0.55 + 0.5], [r - 0.06, 1.6 + j * 0.55 + 0.55]);
      }
      lathe(m, prof, 40, (a, y) => {
        const j = Math.floor((y - 1.6) / 0.55);
        if (j >= 12 && j <= 14 && Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2))) < 0.3) return C(0x1c1a17);
        return STONE[(hash2(Math.floor(fract(a / TAU + j * 0.37) * 14), j) * 4) | 0];
      }, () => 1);
      const top = 1.6 + 27 * 0.55;
      for (let t = 0; t < 2; t++) {
        const y = top + t * 1.2;
        for (const z of [-1.2, 1.2]) boxA(m, -2.2, y, z - 0.3, 2.2, y + 0.6, z + 0.3, STONE[t * 2]);
        for (const x of [-1.2, 1.2]) boxA(m, x - 0.3, y + 0.6, -2.2, x + 0.3, y + 1.2, 2.2, STONE[1 + t]);
      }
      return { m, spec: 0.1 };
    },

    // Gilt-bronze Pensive Bodhisattva: half cross-legged, fingers resting at the cheek
    pensive() {
      const m = mesh(), B = C(0xa98a52), B2 = C(0x8c7142);
      { const f0 = mark(m); lathe(m, [[0, 0], [1.2, 0], [1.3, 0.4], [0.9, 0.7], [0, 0.75]], 16, () => B2, (a) => 1 + 0.08 * Math.abs(Math.cos(4 * a))); move(m, f0, { x: -0.9, z: 2.9 }); } // lotus footrest
      lathe(m, [[2.4, 0], [2.4, 0.4], [1.5, 1.4], [1.3, 3], [2, 3.7], [2.1, 4.1], [0, 4.2]], 24, () => B2, () => 1);   // stool
      lathe(m, [[2.7, 2.2], [2.5, 3.1], [2.1, 4], [1.5, 4.5], [1.05, 4.9]], 48, () => B, (a, y) => 1 + (0.06 * Math.sin(10 * a) * (4.9 - y)) / 2.7); // draped skirt
      { const f0 = mark(m); lathe(m, [[1.05, 0], [0.95, 0.6], [1.15, 1.8], [1.35, 2.5], [0.9, 2.9], [0.42, 3.05], [0.42, 3.5]], 24, () => B, () => 1); move(m, f0, { y: 4.8, sz: 0.72 }); }
      ball(m, 0, 8.65, 0.25, 0.9, B, { sy: 1.15 });
      for (const [x, z] of [[0, 1], [-0.75, 0.4], [0.75, 0.4]]) boxA(m, x - 0.28, 9.5, z * 0.6 + 0.05, x + 0.28, 10.1, z * 0.6 + 0.22, GOLD); // low three-peaked crown
      limb(m, [[-0.75, 4.4, 0.3], [-0.85, 4.2, 2.1], [-0.9, 1, 2.7]], 0.42, B);             // pendant left leg
      ball(m, -0.9, 0.85, 3.05, 0.42, B, { sz: 1.6 });
      limb(m, [[0.75, 4.6, 0.3], [2.1, 4.9, 1.7], [-0.4, 4.75, 2.3]], 0.4, B);               // right leg crossed over
      limb(m, [[1.3, 7.3, 0], [1.9, 5.3, 1.5], [0.65, 8.3, 0.9]], 0.26, B);                  // right arm, hand at the cheek
      limb(m, [[-1.3, 7.3, 0], [-1.6, 5.7, 0.9], [-0.3, 4.95, 2.2]], 0.26, B);               // left hand on the ankle
      return { m, spec: 0.55, amb: 0.34 };
    },

    // Silla gold crown: headband, three 出-shaped uprights, two antlers, jade and spangles, pendants
    crown() {
      const m = mesh(), R = 4.2, JADE = C(0x47a375), rand = rng(31);
      cyl(m, 0, 0, R, 0, 1.3, GOLD, 48);
      for (let k = 0; k < 36; k++) { const a = (k / 36) * TAU; ball(m, (R + 0.08) * Math.cos(a), 0.65, (R + 0.08) * Math.sin(a), 0.15, k % 3 ? GOLD : JADE, { seg: 6 }); }
      const place = (from, a) => move(m, from, { x: R * Math.cos(a), y: 1.2, z: R * Math.sin(a), yaw: Math.atan2(Math.cos(a), Math.sin(a)) });
      const deco = (h) => {
        for (let k = 0; k < 9; k++) {
          const y = 0.6 + rand() * (h - 1), x = (rand() - 0.5) * 2;
          if (rand() < 0.4) ball(m, x, y, 0.12, 0.2, JADE, { seg: 6, sy: 1.4 }); else boxA(m, x - 0.15, y - 0.15, 0.02, x + 0.15, y + 0.15, 0.1, C(0xc9952e));
        }
      };
      for (const a of [Math.PI / 2, Math.PI / 2 + 1.3, Math.PI / 2 - 1.3]) {
        const f0 = mark(m);
        boxA(m, -0.25, 0, -0.04, 0.25, 7.2, 0.04, GOLD);
        for (const y of [2, 3.9, 5.8]) for (const sx of [-1, 1]) { boxA(m, Math.min(0, sx * 1.3), y, -0.04, Math.max(0, sx * 1.3), y + 0.3, 0.04, GOLD); boxA(m, sx * 1.3 - 0.15, y, -0.04, sx * 1.3 + 0.15, y + 1.6, 0.04, GOLD); }
        ball(m, 0, 7.5, 0, 0.45, GOLD, { sz: 0.2, seg: 8 });
        deco(7);
        place(f0, a);
      }
      for (const a of [-Math.PI / 2 + 0.55, -Math.PI / 2 - 0.55]) {
        const f0 = mark(m);
        tube(m, [0, 0, 0], [0, 6.4, 0], 0.16, GOLD, 0.1, 6);
        for (const [y, x, y2] of [[1.8, 1.3, 3.4], [3, -1.3, 4.6], [4.2, 1.1, 5.8]]) tube(m, [0, y, 0], [x, y2, 0], 0.12, GOLD, 0.07, 6);
        place(f0, a);
      }
      for (const a of [0.15, Math.PI - 0.15]) {
        const x = (R + 0.1) * Math.cos(a), z = (R + 0.1) * Math.sin(a);
        for (let k = 0; k < 6; k++) { tube(m, [x, -k * 0.8, z], [x, -(k + 1) * 0.8, z], 0.05, GOLD, 0.05, 4); ball(m, x, -(k + 1) * 0.8, z, 0.22, k === 5 ? JADE : GOLD, { seg: 6 }); }
      }
      return { m, spec: 0.85, amb: 0.3 };
    },

    // Goryeo celadon incense burner: rabbit feet, lotus body, openwork sphere
    celadon() {
      const m = mesh(), J = C(0xa3cbb6), J2 = C(0x86b29c), HOLE = C(0x1d2b25);
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * TAU + 0.5, x = 2.5 * Math.cos(a), z = 2.5 * Math.sin(a);
        ball(m, x, 0.55, z, 0.55, J, { sx: 1.4 });
        ball(m, x * 1.25, 0.95, z * 1.25, 0.35, J);
        tube(m, [x * 1.25, 1.1, z * 1.25], [x * 1.2, 1.7, z * 1.2], 0.1, J2, 0.06, 5); tube(m, [x * 1.3, 1.1, z * 1.3], [x * 1.33, 1.65, z * 1.33], 0.1, J2, 0.06, 5);
      }
      lathe(m, [[0, 1], [3.4, 1], [3.6, 1.3], [3.1, 1.5], [0, 1.55]], 48, () => J2, (a) => 1 + 0.05 * Math.cos(3 * a));
      lathe(m, [[0.8, 1.5], [1.2, 2.2], [2.6, 3.2], [3.3, 4.3], [3.2, 4.9], [2.6, 5.1]], 64, () => J,
        (a, y) => 1 + 0.09 * Math.pow(Math.abs(Math.cos(5 * a + (y > 3.6 ? 0.31 : 0))), 3));
      lathe(m, [[2.5, 5.1], [2.6, 5.45], [0, 5.5]], 40, () => J2, () => 1);
      const prof = [];
      for (let j = 0; j <= 16; j++) { const t = -Math.PI / 2 + (Math.PI * j) / 16; prof.push([2.3 * Math.cos(t), 7.6 + 2.3 * Math.sin(t)]); }
      lathe(m, prof, 64, (a, y) => {
        const u = (a / TAU) * 10, v = (y - 5.3) / 0.92;
        const d = Math.hypot(fract(u) - 0.5, fract(v) - 0.5), d2 = Math.hypot(fract(u + 0.5) - 0.5, fract(v + 0.5) - 0.5);
        return Math.min(d, d2) < 0.2 ? HOLE : J;
      }, () => 1);
      return { m, spec: 0.7, amb: 0.4 };
    },

    // Hunminjeongeum Haerye: the book lying open, columns of text and ruled frames
    hunminjeongeum() {
      const m = mesh(), PAPER = C(0xe8dcbc), RULE = C(0x8a4a33), COVER = C(0x8a6a3a);
      boxA(m, -6.4, -0.3, -4.6, 6.4, 0, 4.6, COVER);
      const h = (x) => 0.7 + 0.55 * Math.sin((Math.min(1, Math.abs(x) / 1.8) * Math.PI) / 2) - 0.12 * Math.pow(Math.abs(x) / 6, 2);
      field(m, -6, -4.25, 6, 4.25, 0.11, (x) => h(x), (x, z) => {
        const ax = Math.abs(x), az = Math.abs(z);
        if (ax < 0.25) return C(0xc9bc9a);
        if ((ax > 5.45 && ax < 5.6) || (az > 3.75 && az < 3.9 && ax > 0.6 && ax < 5.6)) return RULE;
        if (ax < 0.6 || ax > 5.6 || az > 3.75) return PAPER;
        const col = Math.floor((ax - 0.6) / 0.62), fx = fract((ax - 0.6) / 0.62);
        if (fx < 0.08) return RULE;
        const row = Math.floor((z + 3.6) / 0.62), fz = fract((z + 3.6) / 0.62);
        const used = hash2(col * 7 + (x < 0 ? 100 : 0), row) < 0.78;
        return used && fx > 0.25 && fx < 0.85 && fz > 0.12 && fz < 0.82 && hash2(col * 13 + Math.floor(fx * 4), row * 5 + Math.floor(fz * 4)) < 0.6 ? INK : PAPER;
      });
      for (const sx of [-1, 1]) for (let k = 0; k < 6; k++) {
        const y0 = (k / 6) * h(6) * 0.98, y1 = ((k + 1) / 6) * h(6) * 0.98;
        face(m, [[sx * 6, y0, -4.25], [sx * 6, y0, 4.25], [sx * 6, y1, 4.25], [sx * 6, y1, -4.25]], k % 2 ? PAPER : C(0xd6c9a6));
      }
      for (const z of [-4.25, 4.25]) for (const sx of [-1, 1]) face(m, [[0, 0, z], [sx * 6, 0, z], [sx * 6, h(6), z], [sx * 3, h(3), z], [sx * 1.2, h(1.2), z], [sx * 0.3, h(0.3), z]], C(0xd9ccaa));
      return { m, spec: 0.05, amb: 0.45 };
    },

    // Sacred Bell of King Seongdeok hanging in its painted frame
    bell() {
      const m = mesh(), BR = C(0x7f7d5e), BR2 = C(0x99977a), rand = rng(37);
      stoneMass(m, -11, 11, 0, 0.8, -4, 4, [], rand, 0.4, 2.2);
      for (const x of [-9.5, 9.5]) boxA(m, x - 0.6, 0.8, -0.6, x + 0.6, 18, 0.6, RED);
      boxA(m, -10.6, 18, -0.8, 10.6, 19.2, 0.8, GREEN);
      for (let k = 0; k <= 14; k++) { const x = -10 + k * 1.43; boxA(m, x - 0.3, 18.3, -0.85, x + 0.3, 18.9, 0.85, [RED, BLUE, YELLOW][k % 3]); }
      const seat = (a) => Math.min(Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))));
      const onSeat = (a, y) => Math.hypot(seat(a) * 4.6, y - 6.2) < 1.1;
      lathe(m, [[0, 15.4], [3.4, 15.4], [3.9, 15], [4.1, 14.2], [4.3, 11], [4.7, 7], [5.1, 4.2], [5.2, 3.6], [4.9, 3.5]], 64, (a, y) => {
        if ((y > 13.6 && y < 14.6) || (y > 3.6 && y < 4.6)) return fract(a * 6) < 0.5 ? BR2 : BR;
        const box4 = fract((a / TAU) * 4 + 0.125);
        if (y > 10.8 && y < 13.4 && box4 > 0.38 && box4 < 0.62) return hash2(Math.floor(box4 * 30), Math.floor(y * 3)) < 0.45 ? BR2 : BR;
        return onSeat(a, y) ? BR2 : BR;
      }, (a, y) => 1 + (onSeat(a, y) ? 0.03 : 0));
      tube(m, [0, 15.4, 0], [-1.4, 16.6, 0], 0.45, BR); tube(m, [-1.4, 16.6, 0], [0.4, 17.6, 0], 0.4, BR); tube(m, [0.4, 17.6, 0], [1.2, 16.4, 0], 0.32, BR);
      ball(m, 1.2, 16.2, 0, 0.5, BR, { sx: 1.4 }); cyl(m, -1.6, 0.9, 0.45, 15.4, 17.4, BR2, 8);
      tube(m, [0, 17.4, 0], [0, 18, 0], 0.25, C(0x55524a));
      return { m, spec: 0.4, amb: 0.32 };
    },

    // Inwangjesaekdo: Inwangsan's great rock after rain, mist around its foot, pines and a house
    inwang() {
      const m = mesh(), rand = rng(41), ROCK = C(0x9a9993), ROCK2 = C(0x5b5b57), FOREST = C(0x3f4c3e);
      const H = (x, z) => {
        const dome = 11 * Math.pow(Math.max(0, 1 - ((x + 2) * (x + 2)) / 70 - ((z + 2) * (z + 2)) / 40), 0.55);
        return dome + 4.2 * Math.exp(-((x - 9) * (x - 9)) / 18 - ((z + 4) * (z + 4)) / 25) + 3 * Math.exp(-((x + 11) * (x + 11)) / 20 - ((z - 3) * (z - 3)) / 30)
          + 0.8 * Math.exp(-((z - 8) * (z - 8)) / 20) - (dome > 3 ? 0.35 * Math.abs(Math.sin(x * 1.6 + z * 0.3)) : 0);
      };
      field(m, -16, -12, 16, 12, 0.36, H, (x, z, y) => (y > 3.4 ? (Math.abs(Math.sin(x * 1.6 + z * 0.3)) > 0.75 ? ROCK2 : ROCK) : FOREST));
      for (let k = 0; k < 34; k++) {
        const x = -15 + rand() * 30, z = -11 + rand() * 22, y = H(x, z);
        if (y > 3.2) continue;
        tube(m, [x, y, z], [x, y + 0.8, z], 0.12, BARK, 0.1, 5);
        const f0 = mark(m); lathe(m, [[0, 0], [0.9, 0], [0.5, 0.9], [0.7, 0.9], [0, 2.2]], 8, () => PINE, () => 1); move(m, f0, { x, y: y + 0.7, z });
      }
      for (const [x, z, rx, rz] of [[-6, 7, 6, 1.8], [6, 6, 5, 1.6], [-12, -4, 3, 2.5], [11, 2, 3.5, 2.6]]) {
        const f0 = mark(m); plaza(m, 1, 2, 24, (j) => (j ? C(0xe9e9e4) : C(0xf4f4f0))); move(m, f0, { x, y: 2.4, z, sx: rx, sz: rz });
      }
      { const f0 = mark(m); boxA(m, -1.6, 0, -1, 1.6, 1.4, 1, WHITE); roof(m, 2.4, 1.7, 1.3, 1.2, 0.5, true); move(m, f0, { x: 10, y: H(10, 8), z: 8, yaw: 0.4 }); }
      return { m, spec: 0.08, amb: 0.36 };
    },

    // Kim Hong-do's Ssireum: two wrestlers locked together inside a ring of onlookers
    ssireum() {
      const m = mesh(), rand = rng(43), SAND = [C(0xb39f78), C(0xa38f69)];
      plaza(m, 10, 5, 48, (j, k) => SAND[(j + k) % 2]);
      const wrestler = (yaw, cloth) => {
        const f0 = mark(m);
        for (const sz of [-1, 1]) limb(m, [[-1.4, 2.6, sz * 0.45], [-2.1, 1.4, sz * 0.85], [-2.6, 0.2, sz * 0.85]], 0.32, cloth);
        tube(m, [-1.4, 2.5, 0], [-0.3, 4.1, 0], 0.75, cloth, 0.85, 10);
        ball(m, -1.4, 2.6, 0, 0.62, C(0xcfc7b2), { sz: 1.2 });
        ball(m, 0.05, 4.45, 0.7, 0.5, SKIN); ball(m, 0.05, 4.95, 0.65, 0.2, HAT);
        for (const sz of [-1, 1]) limb(m, [[-0.3, 4.1, sz * 0.8], [0.5, 3.4, sz * 1.05], [1.3, 2.7, sz * 0.5]], 0.22, SKIN);
        move(m, f0, { yaw });
      };
      wrestler(0, WHITE); wrestler(Math.PI, C(0xd9d2c0));
      const seated = (x, z, yaw, hat) => {
        const f0 = mark(m);
        lathe(m, [[1.2, 0], [1.15, 0.5], [0.85, 1.4], [0.55, 2.2], [0.3, 2.35]], 12, () => (hat ? WHITE : C(0xcdbf9f)), () => 1);
        ball(m, 0, 2.75, 0, 0.45, SKIN);
        if (hat) { lathe(m, [[0, 3.05], [1.1, 3.05], [1.1, 3.12], [0, 3.12]], 16, () => HAT, () => 1); cyl(m, 0, 0, 0.35, 3.1, 3.7, HAT, 8); }
        else ball(m, 0, 3.15, 0, 0.18, HAT);
        move(m, f0, { x, z, yaw });
      };
      for (let k = 0; k < 18; k++) {
        if (k === 4 || k === 13) continue;
        const a = (k / 18) * TAU + 0.2, r = 8 + rand() * 1.2;
        seated(r * Math.cos(a), r * Math.sin(a), Math.atan2(-Math.cos(a), -Math.sin(a)), rand() < 0.6);
      }
      { // the boy selling yeot, tray in hand
        const f0 = mark(m);
        for (const sz of [-0.3, 0.3]) limb(m, [[0, 0, sz], [0, 1.3, sz]], 0.22, WHITE);
        tube(m, [0, 1.3, 0], [0, 2.6, 0], 0.45, WHITE); ball(m, 0, 3, 0, 0.38, SKIN); boxA(m, 0.3, 2, -0.7, 1.3, 2.15, 0.7, C(0x8a6a3a));
        move(m, f0, { x: 9.5 * Math.cos(1.8), z: 9.5 * Math.sin(1.8), yaw: -1.8 });
      }
      return { m, spec: 0.08, amb: 0.36 };
    },

    // --- Suwon ---------------------------------------------------------------
    // Hwaseong Fortress: brick-parapet wall winding over a hill to a hollow watchtower (gongsimdon), banners
    hwaseong() {
      const m = mesh(), rand = rng(211), BRICK = C(0x8d8a82);
      const hill = (x, z) => 2.2 * Math.exp(-((x + 4) ** 2) / 120 - ((z + 2) ** 2) / 60);
      field(m, -15, -10, 15, 12, 0.8, hill, (x, z, y) => mix(C(0x3f6a2e), C(0x5f8a40), Math.min(1, y / 2.2)));
      const pts = [];
      for (let k = 0; k <= 10; k++) { const x = -15 + k * 3; pts.push([x, 4 * Math.sin(x * 0.18) - 1]); }
      { const f0 = mark(m); wallPath(m, pts, 3.2, 2.6, rand, 1); move(m, f0, { y: 0.6 }); }
      // gongsimdon: tapered brick tower with a small lookout pavilion
      { const f0 = mark(m); lathe(m, [[3.4, 0], [3.2, 6], [2.7, 9.5], [2.9, 9.7], [0, 9.7]], 16, (a, y) => (hash2(Math.floor(a * 4), Math.floor(y * 1.5)) < 0.15 ? INK : BRICK), () => 1); move(m, f0, { x: 3, z: 4.5 }); }
      { const f0 = mark(m); pavilion(m, { w: 3.6, d: 3.6, y0: 9.7, h: 1.8, bays: 1, roof: [2.8, 2.8, 2.2, 0.8] }); move(m, f0, { x: 3, z: 4.5 }); }
      // banners along the parapet (the walls are hung with coloured flags)
      [RED, YELLOW, BLUE, CREAM, GREEN].forEach((col, k) => {
        const [x, z] = pts[2 * k + 1];
        cyl(m, x, z + 1, 0.12, 0.6, 7.8, WOOD, 6);
        box(m, x + 0.9, 6.2, z + 1, 1.8, 1.5, 0.08, col);
      });
      for (const [x, z, s] of [[-12, 8, 1], [12, -8, 1.1], [-8, -8, 0.9], [12, 9, 0.9]]) pine(m, x, hill(x, z), z, s);
      return { m, spec: 0.1, pitch: 0.5, edge: 0.08 };
    },

    // Temporary Palace (Hwaseong Haenggung): Sinpungnu gate tower, a courtyard and the main hall behind it
    haenggung() {
      const m = mesh(), rand = rng(223), SAND = C(0xcdbf9c);
      boxA(m, -17, -0.4, -13, 17, 0, 13, SAND);
      stoneMass(m, -8, 8, 0, 1.2, -11, -5, [], rand, 0.4, 1.8);
      { const f0 = mark(m); pavilion(m, { w: 14, d: 5.2, y0: 1.2, h: 3, bays: 5, roof: [10, 4.2, 2.8, 1.4], ridge: true }); move(m, f0, { z: -8 }); }
      // Sinpungnu: gate below, open pavilion above
      boxA(m, -6, 0, 6.5, 6, 3.6, 9.5, CREAM);
      for (const x of [-3.6, 0, 3.6]) boxA(m, x - 1, 0, 6.4, x + 1, 2.8, 9.6, WOOD);
      for (let x = -6; x <= 6.01; x += 2) for (const z of [6.5, 9.5]) cyl(m, x, z, 0.25, 3.6, 6.2, RED, 8);
      boxA(m, -6.3, 3.6, 6.2, 6.3, 3.9, 9.8, WOOD);
      boxA(m, -6.5, 6.1, 6, 6.5, 6.7, 10, GREEN);
      { const f0 = mark(m); roof(m, 8.4, 3.2, 6.6, 2.4, 1.3, true); move(m, f0, { z: 8 }); }
      // side halls (barracks) framing the courtyard
      for (const sx of [-1, 1]) { const f0 = mark(m); pavilion(m, { w: 9, d: 3.4, y0: 0, h: 2.4, bays: 4, roof: [6, 2.8, 1.8, 0.6], ridge: true }); move(m, f0, { x: sx * 12.5, z: 2, yaw: Math.PI / 2 }); }
      for (const [x, z] of [[-14, -10], [14, -10], [-14.5, 10], [14.5, 10]]) pine(m, x, 0, z, 0.9);
      return { m, spec: 0.1 };
    },

    // Paldalmun: south gate with its two-storey tower, ringed by a crescent outer wall (ongseong) open at the centre
    paldalmun() {
      const m = mesh(), rand = rng(227), BRICK = C(0x8d8a82);
      boxA(m, -18, -0.4, -14, 18, 0, 14, C(0x5b5e60));
      stoneMass(m, -9, 9, 0, 6, -5, 5, [{ cx: 0, hw: 2, spring: 3.2 }], rand, 0.5, 1.7);
      for (let x = -8.6; x < 8.6; x += 1.5) for (const z of [-4.8, 4.8]) boxA(m, x, 6, z - 0.25, x + 1, 6.8, z + 0.25, BRICK);
      pavilion(m, { w: 12, d: 6, y0: 6, h: 2.6, bays: 5, roof: [9, 5.2, 2.6, 1.6] });
      pavilion(m, { w: 9.4, d: 4, y0: 11.8, h: 2.4, bays: 5, roof: [7.4, 4.2, 4, 1.5], ridge: true });
      // ongseong: semicircle in front of the gate with its own gateway in the middle (left open)
      const arc = (a0, a1) => { const p = []; for (let k = 0; k <= 5; k++) { const a = a0 + ((a1 - a0) * k) / 5; p.push([10 * Math.cos(a), 5 + 7 * Math.sin(a)]); } return p; };
      wallPath(m, arc(0, Math.PI / 2 - 0.22), 3.6, 2, rand, -1);
      wallPath(m, arc(Math.PI / 2 + 0.22, Math.PI), 3.6, 2, rand, -1);
      for (const sx of [-1, 1]) { const p = []; for (let k = 0; k <= 3; k++) p.push([sx * (9 + k * 2.4), -0.3 * k * k]); wallPath(m, p, 4, 2.6, rand, sx); }
      return { m, spec: 0.1 };
    },

    // Banghwasuryujeong: the many-gabled corner pavilion on a rock above Yongyeon pond and its round island
    banghwa() {
      const m = mesh(), rand = rng(229), GRASS = C(0x426e32);
      const pond = (x, z) => Math.hypot((x + 5) / 6.5, (z - 4.5) / 4.2) < 1;
      field(m, -13, -10, 13, 10, 0.5, (x, z) => (pond(x, z) ? -1 : 0), (x, z, y) => (y < -0.5 ? mix(WATER, C(0x5f9cc0), 0.5 + 0.5 * Math.sin(x * 0.8 + z * 0.5)) : GRASS));
      { const f0 = mark(m); lathe(m, [[0, -1], [1.8, -1], [1.8, 0.1], [0, 0.3]], 16, () => STONE[1], () => 1); move(m, f0, { x: -5, z: 4.5 }); }
      tube(m, [-5, 0.3, 4.5], [-5.2, 2.2, 4.6], 0.2, BARK); ball(m, -5.2, 2.9, 4.6, 1.5, LEAF, { sy: 0.6 });
      // stone rampart under the pavilion, the wall running off it
      stoneMass(m, -1, 8, 0, 2.4, -4.5, 2.5, [], rand, 0.6, 1.6);
      wallPath(m, [[-13, -7], [-6, -7], [-1, -4]], 2.4, 2, rand, -1);
      // the pavilion: a cross of two halls whose roofs meet, so it looks different from every side
      { const f0 = mark(m); pavilion(m, { w: 7.6, d: 3.8, y0: 2.4, h: 2.4, bays: 3, roof: [5.6, 2.8, 2.4, 1.3], ridge: true }); move(m, f0, { x: 3.5, z: -1 }); }
      { const f0 = mark(m); pavilion(m, { w: 6.6, d: 3.4, y0: 2.4, h: 2.4, bays: 2, roof: [4.8, 2.6, 2.9, 1.4], ridge: true }); move(m, f0, { x: 3.5, z: -1, yaw: Math.PI / 2 }); }
      for (const [x, z] of [[-11, 8], [11, 7]]) { tube(m, [x, 0, z], [x + 0.3, 2.4, z], 0.22, BARK); ball(m, x + 0.3, 3.4, z, 1.8, C(0x6f9a4a), { sy: 0.9, seg: 10 }); }
      return { m, spec: 0.1, amb: 0.34 };
    },

    // --- Jeonju ---------------------------------------------------------------
    // Jeonju Hanok Village: a dense cluster of curved giwa (tile) roofs over white walls, lanes between,
    // Omokdae pavilion on the wooded hill behind. Seen from higher up so the roofscape fills the frame.
    jeonjuhanok() {
      const m = mesh(), LANE = C(0xb3a78f), rand = rng(263);
      const hill = (x, z) => 4.5 * Math.exp(-((x - 7) ** 2) / 40 - ((z + 12) ** 2) / 10);
      field(m, -15, -15, 15, 11, 0.7, hill, (x, z, y) => (y > 0.3 ? mix(C(0x3d6630), C(0x5b8040), y / 4.5) : Math.abs(x) < 0.9 ? LANE : C(0x5f5a4f)));
      // rows of houses packed eave to eave (the view from Omokdae is a sea of dark tile roofs), a lane through the middle
      for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
        const x = -10.5 + i * 7 + (i > 1 ? 0.8 : -0.8) + (rand() - 0.5), z = -5 + j * 6.4 + (rand() - 0.5), yaw = (rand() - 0.5) * 0.1;
        hanok(m, x, 0, z, yaw, 5 + rand() * 0.6, 3, false);
        if ((i + j) % 3 === 0) hanok(m, x + (i < 2 ? -2.2 : 2.2), 0, z + 2.4, yaw + Math.PI / 2, 2.6, 2.4, false); // ㄱ-shaped compound
      }
      { const f0 = mark(m); pavilion(m, { w: 3.6, d: 2.8, y0: hill(7, -12), h: 1.6, bays: 2, roof: [2.8, 2.2, 1.6, 0.8] }); move(m, f0, { x: 7, z: -12 }); }
      for (const [x, z] of [[12, -12], [2, -13], [-12, -12], [-6, -13]]) pine(m, x, hill(x, z), z, 0.8);
      return { m, spec: 0.1, amb: 0.36, pitch: 0.52, edge: 0.06 };
    },

    // Gyeonggijeon: red spiked gate (hongsalmun), walled courtyard, the portrait hall and tall trees
    gyeonggijeon() {
      const m = mesh(), rand = rng(233), GRASS = C(0x3f6a2e), WALL = C(0xb9ab8c);
      boxA(m, -18, -0.4, -14, 18, 0, 14, GRASS);
      boxA(m, -1.2, 0, -10, 1.2, 0.08, 13, STONE[2]); // spirit path
      // hongsalmun: two red posts, a crossbar and a row of red spikes
      for (const x of [-4, 4]) cyl(m, x, 11, 0.3, 0, 7, RED, 8);
      boxA(m, -4.4, 5.6, 10.8, 4.4, 6, 11.2, RED);
      for (let x = -3.6; x <= 3.61; x += 0.6) boxA(m, x - 0.07, 6, 10.93, x + 0.07, 7.6, 11.07, RED);
      ball(m, 0, 6.8, 11, 0.45, YELLOW);
      // compound wall with a gate, the hall inside on a stone platform
      for (const [ax, az, bx, bz] of [[-11, 6, -2, 6], [2, 6, 11, 6], [11, 6, 11, -12], [11, -12, -11, -12], [-11, -12, -11, 6]]) {
        const len = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax);
        box(m, (ax + bx) / 2, 0, (az + bz) / 2, len + 0.5, 2.2, 0.6, WALL, yaw);
        box(m, (ax + bx) / 2, 2.2, (az + bz) / 2, len + 0.9, 0.35, 1.1, TILE, yaw);
      }
      { const f0 = mark(m); pavilion(m, { w: 3.6, d: 2, y0: 0, h: 2.6, bays: 1, roof: [2.6, 1.8, 1.4, 0.6], ridge: true }); move(m, f0, { z: 6 }); }
      stoneMass(m, -6, 6, 0, 1, -9, -3.5, [], rand, 0.5, 1.6);
      { const f0 = mark(m); pavilion(m, { w: 10, d: 4.4, y0: 1, h: 2.8, bays: 3, roof: [7.2, 3.6, 2.6, 1.2], ridge: true }); move(m, f0, { z: -6.2 }); }
      for (const [x, z, s] of [[-15, -9, 1.3], [15, -8, 1.2], [-15, 4, 1.1], [15, 5, 1.2], [-8, 11, 0.9], [9, 12, 1]]) {
        tube(m, [x, 0, z], [x, 4 * s, z], 0.35 * s, BARK);
        ball(m, x, 5.6 * s, z, 2.6 * s, LEAF, { sy: 0.85, seg: 10 }); ball(m, x + 1, 4.8 * s, z + 0.6, 1.8 * s, PINE, { sy: 0.8 });
      }
      return { m, spec: 0.1, amb: 0.34 };
    },

    // Jeondong Cathedral: red-and-grey brick Romanesque front, three towers with Byzantine domes, arched windows
    jeondong() {
      const m = mesh(), BRICK = C(0xa04a35), BAND = C(0xb9b4aa), DOME = C(0x4a6f7a);
      boxA(m, -16, -0.4, -16, 16, 0, 14, C(0x8f8572));
      boxA(m, -5.5, 0, -14, 5.5, 8, 3, BRICK); // nave
      { const f0 = mark(m); roof(m, 6.4, 9, 8, 3, 0, false, C(0x4e5560), 0.05); move(m, f0, { z: -5.5, yaw: 0 }); }
      boxA(m, -8, 0, -11, 8, 6, -8, BRICK); // transept
      for (let y = 1.6; y < 8; y += 2.2) boxA(m, -5.6, y, -14.1, 5.6, y + 0.35, 3.1, BAND);
      for (let z = -12; z <= 1; z += 3) for (const sx of [-1, 1]) { boxA(m, sx * 5.5 - 0.12, 3, z - 0.6, sx * 5.5 + 0.12, 6, z + 0.6, INK); ball(m, sx * 5.5, 6, z, 0.6, INK, { sx: 0.3 }); }
      // west front: central tower and two side towers, each with a dome and cross
      const tower = (x, w, h, r) => {
        boxA(m, x - w / 2, 0, 2.5, x + w / 2, h, 2.5 + w, BRICK);
        for (let y = 1.6; y < h; y += 2.2) boxA(m, x - w / 2 - 0.1, y, 2.4, x + w / 2 + 0.1, y + 0.35, 2.6 + w, BAND);
        boxA(m, x - 0.5, h - 3.2, 2.5 + w, x + 0.5, h - 1.2, 2.62 + w, INK);
        const f0 = mark(m); lathe(m, [[r, 0], [r, 0.4], [r * 0.95, 1.2], [r * 0.6, 2.3], [r * 0.15, 3], [0.1, 3.4]], 14, () => DOME, () => 1); move(m, f0, { x, y: h, z: 2.5 + w / 2 });
        boxA(m, x - 0.08, h + 3.4, 2.42 + w / 2, x + 0.08, h + 5, 2.58 + w / 2, GOLD);
        boxA(m, x - 0.6, h + 4.2, 2.42 + w / 2, x + 0.6, h + 4.4, 2.58 + w / 2, GOLD);
      };
      tower(0, 4.4, 12, 2.2); tower(-6.4, 3, 8.5, 1.5); tower(6.4, 3, 8.5, 1.5);
      boxA(m, -1.1, 0, 6.86, 1.1, 3.6, 7, WOOD); ball(m, 0, 3.6, 6.93, 1.1, WOOD, { sz: 0.1 });
      for (const [x, z] of [[-12, 8], [12, 9], [-12, -6], [12, -7]]) { tube(m, [x, 0, z], [x, 3.5, z], 0.3, BARK); ball(m, x, 5, z, 2.4, LEAF, { sy: 0.9 }); }
      return { m, spec: 0.12, amb: 0.34 };
    },

    // Pungnammun: the one gate left of Jeonju's walls, standing alone on a round island in the traffic
    pungnammun() {
      const m = mesh(), rand = rng(239), ROAD = C(0x4a4c4e);
      boxA(m, -18, -0.4, -18, 18, 0, 18, ROAD);
      { const f0 = mark(m); lathe(m, [[0, 0], [13.5, 0], [13.5, 0.3], [13, 0.4], [0, 0.4]], 32, () => C(0x4f7a38), () => 1); move(m, f0, {}); }
      for (let k = 0; k < 24; k++) { const a = (k / 24) * TAU; box(m, 15.6 * Math.cos(a), 0, 15.6 * Math.sin(a), 0.9, 0.04, 0.25, WHITE, -a); }
      stoneMass(m, -8, 8, 0.4, 6, -4.5, 4.5, [{ cx: 0, hw: 1.9, spring: 3.4 }], rand, 0.5, 1.6);
      for (let x = -7.6; x < 7.6; x += 1.5) for (const z of [-4.3, 4.3]) boxA(m, x, 6, z - 0.25, x + 1, 6.7, z + 0.25, STONE[2]);
      pavilion(m, { w: 11, d: 5.6, y0: 6, h: 2.6, bays: 3, roof: [8.4, 4.8, 2.6, 1.6] });
      pavilion(m, { w: 8, d: 3.6, y0: 11.8, h: 2.2, bays: 3, roof: [6.4, 3.8, 3.8, 1.5], ridge: true });
      for (const sx of [-1, 1]) wallPath(m, [[sx * 8, 0], [sx * 11.5, 0]], 4.4, 3, rand, sx);
      return { m, spec: 0.1 };
    },

    // --- Andong ---------------------------------------------------------------
    // Hahoe: the village packed onto a round peninsula that the Nakdong wraps on three sides; tile-roofed
    // yangban houses in the middle, thatched houses around them, the old zelkova, a sandbank, and the
    // layered Buyongdae cliff across the water. Compact and seen from higher up so the river bend reads.
    hahoe() {
      const m = mesh();
      const d = (x, z) => Math.hypot(x, z + 1);
      const river = (x, z) => Math.abs(d(x, z) - 10.5) < 2.4 && z < 7;
      field(m, -15, -15, 15, 12, 0.6, (x, z) => (river(x, z) ? -1 : 0.25 * Math.sin(x * 0.4) * Math.cos(z * 0.3)),
        (x, z, y) => (y < -0.5 ? mix(WATER, C(0x5f9cc0), 0.5 + 0.5 * Math.sin(x * 0.6 + z * 0.4)) : d(x, z) > 7.4 && d(x, z) < 8.2 && z < 7 ? C(0xe2d7b4) : C(0x4a7a35)));
      // Buyongdae: layered cliff on the outer bank, to the north (-z)
      for (let k = 0; k < 6; k++) {
        const a = -Math.PI * 0.8 + (k / 5) * Math.PI * 0.6, r = 14, x = r * Math.cos(a), z = r * Math.sin(a) - 1, h = 3.6 + 0.8 * Math.sin(k * 1.7);
        boxA(m, x - 1.9, 0, z - 1.1, x + 1.9, h, z + 1.1, [C(0x8a7c68), C(0x9a8b72), C(0x7a6e5c)][k % 3]);
        boxA(m, x - 2, h, z - 1.2, x + 2, h + 0.5, z + 1.2, PINE);
      }
      for (const [x, z, yaw] of [[-1.5, -2.5, 0.2], [3, -4.6, -0.3], [2.6, 1.6, 0.1], [-4, 1.2, 0.5]]) hanok(m, x, 0, z, yaw, 4.2, 2.8, false);
      for (const [x, z, yaw] of [[-4.6, -5, 0.6], [6.4, -1.4, -0.6], [5.6, 3.8, -0.2], [-1, 5.4, 0.2], [-6.4, -1.6, 0.8], [1.2, -7.2, -0.1], [-3.6, 4.6, 0.4]]) hanok(m, x, 0, z, yaw, 3.4, 2.6, true);
      tube(m, [0.6, 0, -0.6], [0.6, 3.6, -0.6], 0.5, BARK); ball(m, 0.6, 5, -0.6, 2.2, LEAF, { sy: 0.8 }); // Samsindang zelkova
      for (const [x, z] of [[-8, 4.6], [-6.4, 6.6], [-9, 2]]) pine(m, x, 0, z, 0.6); // Mansongjeong pine grove
      return { m, spec: 0.08, amb: 0.35, pitch: 0.65, edge: 0.08 };
    },

    // Byeongsan Seowon: Mandaeru, a long open pavilion on posts, the lecture hall behind, the river and cliff in front
    byeongsan() {
      const m = mesh(), rand = rng(241);
      const slope = (x, z) => Math.max(0, -z * 0.18);
      field(m, -14, -13, 14, 6, 0.8, slope, (x, z, y) => mix(C(0x4a7a35), C(0x6b8a45), Math.min(1, y / 2.5)));
      field(m, -14, 6, 14, 8.5, 1, () => 0, () => C(0xd8cfae));
      sea(m, -14, 8.5, 14, 12, -0.6);
      // the wooded slope across the river
      field(m, -14, 12, 14, 15, 0.8, (x, z) => -0.6 + (z - 12) * (1.3 + 0.25 * Math.sin(x * 0.45)), (x, z, y) => mix(PINE, LEAF, 0.5 + 0.5 * Math.sin(x * 0.7 + y)));
      // Mandaeru: raised floor on stone-based posts, open sides, one long roof
      for (let x = -9; x <= 9.01; x += 3) for (const z of [-1.8, 1.8]) { boxA(m, x - 0.45, 0, z - 0.45, x + 0.45, 0.5, z + 0.45, STONE[0]); cyl(m, x, z, 0.32, 0.5, 6.2, WOOD, 8); }
      boxA(m, -9.6, 2.6, -2.2, 9.6, 3, 2.2, WOOD);
      for (const z of [-2.1, 2.1]) boxA(m, -9.6, 3, z - 0.06, 9.6, 3.8, z + 0.06, C(0x6b4a2e));
      boxA(m, -9.8, 6, -2.4, 9.8, 6.5, 2.4, C(0x6b4a2e));
      roof(m, 11.5, 3.8, 6.4, 2.4, 0.9, true);
      { const f0 = mark(m); stoneMass(m, -7, 7, 0, 1, -2.6, 2.6, [], rand, 0.5, 1.6); pavilion(m, { w: 11, d: 4, y0: 1, h: 2.4, bays: 5, roof: [7.6, 3.4, 2.2, 0.8], ridge: true }); move(m, f0, { y: slope(0, -9), z: -9 }); }
      for (const [x, z] of [[-12.5, -11], [12.5, -11], [-12.5, -3], [12.5, -2]]) pine(m, x, slope(x, z), z, 0.9);
      return { m, spec: 0.08, amb: 0.34, pitch: 0.5, edge: 0.08 };
    },

    // Dosan Seowon: small buildings stepped up the hillside on stone terraces, the lake and the Sisadan islet in front
    dosan() {
      const m = mesh(), rand = rng(251);
      field(m, -14, -15, 14, 4, 1, () => 0, () => C(0x4a7a35));
      sea(m, -14, 4, 14, 13, -0.6);
      for (let k = 0; k < 4; k++) stoneMass(m, -12 + k, 12 - k, k * 1.4, k * 1.4 + 1.4, -14, -1 - k * 3.2, [], rand, 0.7, 2);
      for (const [x, z, w, k] of [[-6, -2.5, 5, 0], [5, -2.5, 6, 0], [-4, -6, 6, 1], [4.5, -6, 4.4, 1], [0, -9, 7, 2], [0, -12.5, 5, 3]]) {
        const f0 = mark(m); pavilion(m, { w, d: 2.8, y0: (k + 1) * 1.4, h: 2, bays: Math.max(1, Math.round(w / 2.4)), roof: [w / 2 + 1, 2.4, 1.6, 0.6], ridge: true }); move(m, f0, { x, z });
      }
      // Sisadan: a small roofed stele pavilion on a mound across the water
      { const f0 = mark(m); lathe(m, [[3.4, -0.6], [3.2, 0.4], [2, 1.6], [0, 1.9]], 18, () => C(0x55853a), () => 1); move(m, f0, { x: 8, z: 11 }); }
      { const f0 = mark(m); pavilion(m, { w: 2, d: 2, y0: 1.6, h: 1.6, bays: 1, roof: [1.7, 1.7, 1.4, 0.6] }); move(m, f0, { x: 8, z: 11 }); }
      for (const [x, z] of [[-13, -12], [13, -11], [-13, -3], [13, -2], [6.5, 9.5]]) pine(m, x, 0, z, 0.85);
      return { m, spec: 0.08, amb: 0.34, pitch: 0.5, edge: 0.08 };
    },

    // Bongjeongsa: Geungnakjeon, the oldest wooden hall in Korea (simple gabled roof), a stone pagoda in front
    bongjeongsa() {
      const m = mesh(), rand = rng(257), GRASS = C(0x3f6a2e);
      boxA(m, -16, -0.4, -14, 16, 0, 14, C(0xbfae8c));
      stoneMass(m, -7, 7, 0, 1.2, -6, 3, [], rand, 0.4, 1.6);
      // Geungnakjeon: three bays, plain posts, earthen walls, gabled (matbae) roof with deep eaves
      boxA(m, -4.6, 1.2, -3.6, 4.6, 4.6, 1.2, C(0xd9cfb4));
      for (const x of [-4.6, -1.5, 1.5, 4.6]) for (const z of [-3.6, 1.2]) cyl(m, x, z, 0.3, 1.2, 4.8, WOOD, 8);
      boxA(m, -1.2, 1.2, 1.22, 1.2, 4, 1.32, WOOD);
      for (const sx of [-1, 1]) boxA(m, sx * 3 - 0.6, 2.4, 1.22, sx * 3 + 0.6, 3.6, 1.3, INK);
      boxA(m, -5, 4.6, -4, 5, 5.2, 1.6, GREEN);
      const zc = -1.2, eave = 4.6, ridge = 8.4, half = 4.4, L = 6.2, rows = 8;
      for (const sz of [-1, 1]) for (let k = 0; k < rows; k++) {
        const t0 = k / rows, t1 = (k + 1) / rows, y0 = ridge - (ridge - eave) * t0, y1 = ridge - (ridge - eave) * t1, z0 = zc + sz * half * t0, z1 = zc + sz * half * t1;
        face(m, sz > 0 ? [[-L, y0, z0], [-L, y1, z1], [L, y1, z1], [L, y0, z0]] : [[L, y0, z0], [L, y1, z1], [-L, y1, z1], [-L, y0, z0]], k % 2 ? TILE : C(0x6b7282));
      }
      for (const sx of [-1, 1]) face(m, sx > 0 ? [[sx * 5.2, eave, zc - half * 0.85], [sx * 5.2, ridge - 0.2, zc], [sx * 5.2, eave, zc + half * 0.85]] : [[sx * 5.2, eave, zc + half * 0.85], [sx * 5.2, ridge - 0.2, zc], [sx * 5.2, eave, zc - half * 0.85]], WOOD);
      boxA(m, -L - 0.2, ridge - 0.1, zc - 0.35, L + 0.2, ridge + 0.5, zc + 0.35, RIDGE);
      // three-storey stone pagoda in the courtyard
      { const f0 = mark(m); boxA(m, -1.4, 0, -1.4, 1.4, 1.2, 1.4, GRANITE); for (let k = 0; k < 3; k++) { const s = 1 - k * 0.18, y = 1.2 + k * 1.5; boxA(m, -0.8 * s, y, -0.8 * s, 0.8 * s, y + 1, 0.8 * s, GRANITE); boxA(m, -1.3 * s, y + 1, -1.3 * s, 1.3 * s, y + 1.35, 1.3 * s, STONE[1]); } cyl(m, 0, 0, 0.18, 5.7, 7, STONE[1], 6); move(m, f0, { z: 8 }); }
      { const f0 = mark(m); pavilion(m, { w: 7, d: 3, y0: 0, h: 2.2, bays: 3, roof: [5, 2.6, 1.8, 0.8], ridge: true }); move(m, f0, { x: -11, z: 3, yaw: Math.PI / 2 }); }
      boxA(m, -16, 0, -14, 16, 0.02, -9, GRASS);
      for (const [x, z, s] of [[-12, -11, 1.1], [-5, -12, 1.2], [4, -12.5, 1.1], [12, -11, 1.2], [13, 6, 1]]) pine(m, x, 0, z, s);
      return { m, spec: 0.1 };
    },

    // ---- Food (data/food.js): Seoul ----
    // Bindaetteok: a thick mung bean pancake with crisp spots, soy dip on the side
    bindaetteok() {
      const m = mesh(), rand = rng(51);
      plate(m, 8, PORC);
      disc(m, -0.6, 0.25, -0.4, 5.4, 1.2, (a, y) => (hash2(Math.floor(a * 7), Math.floor(y * 9)) < 0.3 ? CRUST : BUN), 0.07);
      sprinkle(m, 16, -0.6, 1.35, -0.4, 4, 0.4, [SCALLION, CHILI, C(0x6b4a2a)], rand);
      at(m, { x: 5.6, y: 0.25, z: 4.6 }, () => bowl(m, 1.9, 1.3, PORC, 0.7, () => C(0x3a2416)));
      return { m, spec: 0.3, amb: 0.48, pitch: FOOD_PITCH, edge: FOOD_EDGE };
    },
    // Mayak gimbap: finger-sized rolls round a dipping sauce, ends showing rice and fillings
    mayakgimbap() {
      const m = mesh(), FILL = [C(0xe8862a), C(0x3f8a3a), C(0xf2d23a)];
      plate(m, 7.5, C(0xd9d2c0));
      // spokes round the dip, so cut ends face out at every angle
      for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; roll(m, 3.4 * Math.cos(a), 0.25, 3.4 * Math.sin(a), 3, 0.7, -a, FILL); }
      at(m, { x: 0, y: 0.25, z: 0 }, () => bowl(m, 1.3, 1, PORC, 0.7, () => C(0xc9a23a)));
      return { m, spec: 0.45, amb: 0.46, pitch: FOOD_PITCH, edge: FOOD_EDGE };
    },
    // Samgyetang: a whole small chicken in milky broth in an earthenware pot, jujube and ginseng
    samgyetang() {
      const m = mesh(), rand = rng(53), CHICK = C(0xead5b2), JUJUBE = C(0x9a2a22);
      const s = bowl(m, 6, 5, EARTH, 0.78, (j, k) => (j === 3 && k % 3 === 0 ? C(0xd9cba8) : MILK));
      ball(m, 0, s.y, 0, 2.6, CHICK, { sx: 1.25, sy: 0.75 });
      for (const sz of [-1, 1]) { tube(m, [1.6, s.y + 0.6, sz * 0.8], [3.4, s.y + 1.6, sz * 1.1], 0.45, CHICK, 0.35); ball(m, 3.5, s.y + 1.7, sz * 1.1, 0.5, C(0xf2e6cc)); }
      ball(m, -1.2, s.y + 1.75, 1.2, 0.55, JUJUBE); ball(m, -2.8, s.y + 0.2, -2, 0.55, JUJUBE);
      tube(m, [-1, s.y + 1.7, -0.6], [-3.2, s.y + 0.6, -2.6], 0.3, C(0xd7c08a), 0.16, 6);
      sprinkle(m, 26, 0, s.y + 0.05, 0, s.r * 0.95, 0.4, [SCALLION, C(0x3f8a3a)], rand);
      return { m, spec: 0.35, amb: 0.48, pitch: FOOD_PITCH, edge: FOOD_EDGE };
    },
    // Tteokbokki: rice cakes, fish cake and eggs in red sauce in a wide pan
    tteokbokki() {
      const m = mesh(), rand = rng(54), CAKE = C(0xe0705a);
      const s = bowl(m, 8, 2.2, C(0x3a3d42), 0.7, (j, k) => ((j + k) % 5 === 0 ? C(0xd0402e) : C(0xb8281f)));
      for (let k = 0; k < 18; k++) {
        const a = rand() * TAU, d = Math.sqrt(rand()) * s.r * 0.8, yaw = rand() * TAU, x = d * Math.cos(a), z = d * Math.sin(a);
        const dx = Math.cos(yaw) * 1.2, dz = Math.sin(yaw) * 1.2;
        tube(m, [x - dx, s.y + 0.3, z - dz], [x + dx, s.y + 0.3, z + dz], 0.4, CAKE);
      }
      for (let k = 0; k < 4; k++) { const a = k * 1.6 + 0.4; box(m, 4 * Math.cos(a), s.y + 0.1, 4 * Math.sin(a), 2.4, 0.22, 1.6, C(0xd9a860), a); }
      egg(m, -2.2, s.y + 0.3, 2.4); egg(m, 2.6, s.y + 0.3, -1.4);
      sprinkle(m, 20, 0, s.y + 0.6, 0, s.r * 0.8, 0.38, [SCALLION], rand);
      return { m, spec: 0.55, amb: 0.46, pitch: FOOD_PITCH, edge: FOOD_EDGE };
    },
    // Hotteok: three griddle pancakes, one split to show its dark sugar syrup
    hotteok() {
      const m = mesh(), top = (a, y) => (y > 0.6 && hash2(Math.floor(a * 5), Math.floor(y * 6)) < 0.4 ? C(0xb06a28) : BUN);
      plate(m, 7, C(0xd9d2c0));
      disc(m, -2.3, 0.25, -1.3, 3.2, 1.0, top); disc(m, 2.4, 0.25, -0.8, 3.1, 1.0, top); disc(m, 0, 1.15, 1.4, 3.3, 1.1, top);
      ball(m, 0.4, 2.1, 1.6, 1.4, C(0x5e2c10), { sx: 1.4, sy: 0.35 });
      return { m, spec: 0.4, amb: 0.48, pitch: FOOD_PITCH, edge: FOOD_EDGE };
    },

    // ---- Food: Gyeongju ----
    // Hwangnam bread: a gift box of round buns with the combed pattern on top
    hwangnamppang() {
      const m = mesh(), BOXW = C(0xc9a46a), PAPER = C(0xefe7d4);
      boxA(m, -7.4, 0, -5.6, 7.4, 0.3, 5.6, BOXW);
      for (const [x0, z0, x1, z1] of [[-7.4, -5.6, 7.4, -5.2], [-7.4, 5.2, 7.4, 5.6], [-7.4, -5.6, -7, 5.6], [7, -5.6, 7.4, 5.6]]) boxA(m, x0, 0.3, z0, x1, 1.6, z1, BOXW);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
        const x = -5.1 + i * 3.4, z = -3.4 + j * 3.4;
        boxA(m, x - 1.6, 0.3, z - 1.6, x + 1.6, 0.4, z + 1.6, PAPER);
        disc(m, x, 0.4, z, 1.45, 1.1, (a, y) => (y > 0.8 ? (Math.floor((a / TAU) * 16) % 2 ? C(0xe7b061) : C(0xa8641f)) : C(0xc98535)), 0.01);
      }
      return { m, spec: 0.3, amb: 0.50, pitch: FOOD_PITCH, edge: FOOD_EDGE };
    },
    // Chalbori-ppang: barley pancakes sandwiching red bean paste, stacked on a plate
    chalboribbang() {
      const m = mesh(), BARLEY = C(0xb98a52), BARLEY2 = C(0x8f6236);
      plate(m, 7, PORC);
      const sandwich = (x, y, z) => {
        disc(m, x, y, z, 2.2, 0.55, () => BARLEY, 0.02);
        cyl(m, x, z, 1.95, y + 0.5, y + 0.95, REDBEAN, 16);
        disc(m, x, y + 0.9, z, 2.2, 0.6, (a, yy) => (yy > 0.45 ? BARLEY2 : BARLEY), 0.02);
      };
      sandwich(-2.4, 0.25, -1.5); sandwich(2.4, 0.25, -1.2); sandwich(0, 0.25, 2.2); sandwich(-0.1, 1.75, -0.2); sandwich(0.2, 3.25, 0.1);
      return { m, spec: 0.25, amb: 0.48, pitch: FOOD_PITCH, edge: FOOD_EDGE };
    },
    // Ssambap: a basket of leaves, rice, soybean stew and side dishes on a low table
    ssambap() {
      const m = mesh(), rand = rng(57), LEAVES = [C(0x7cc04f), C(0x3f7a3a), C(0x7a3a4a), C(0xa6d07a)];
      boxA(m, -9.5, -0.6, -7, 9.5, 0, 7, C(0x6b4a2e));
      at(m, { x: -4.6, z: -2.4 }, () => {
        bowl(m, 3.8, 1.8, C(0xa07a45));
        for (let k = 0; k < 7; k++) {
          const a = (k / 7) * TAU;
          at(m, { x: 1.2 * Math.cos(a), y: 1 + (k % 2) * 0.3, z: 1.2 * Math.sin(a), yaw: -a }, () =>
            field(m, -1.6, -1.1, 1.6, 1.1, 0.4, (x, z) => 0.3 * x + 0.18 * z * z + 0.12 * Math.sin(5 * x + 3 * z), () => LEAVES[k % 4]));
        }
      });
      at(m, { x: 4.4, z: -2.8 }, () => { const s = bowl(m, 2.8, 2.4, EARTH, 0.8, () => C(0x8a5a2a)); sprinkle(m, 8, 0, s.y + 0.1, 0, s.r * 0.7, 0.6, [C(0xf1ece0), SCALLION], rand); });
      at(m, { x: 0.2, z: 1 }, () => { bowl(m, 2, 1.8, PORC); ball(m, 0, 1.6, 0, 1.6, RICE, { sy: 0.5 }); });
      [[-6, 4.2, CHILI], [-2.2, 4.8, C(0x4f8a3a)], [2.6, 4.8, C(0xd9b25a)], [6.2, 3.8, C(0x6b4a2a)]].forEach(([x, z, c]) => at(m, { x, z }, () => {
        plate(m, 1.9, PORC); ball(m, 0, 0.3, 0, 1.1, c, { sy: 0.45 });
      }));
      return { m, spec: 0.25, amb: 0.48, pitch: FOOD_PITCH, edge: FOOD_EDGE };
    },
    // Gondalbi bibimbap: a brass bowl of rice under coloured vegetable sectors, herb, egg yolk and chili paste
    gondalbi() {
      const m = mesh(), rand = rng(58);
      const TOP = [C(0x3f7a32), C(0x6b4a2a), C(0xe8862a), C(0xf2efe2), C(0x7fae3f), C(0x2a2a24), C(0x5a9a3a), C(0xb5392c)];
      const s = bowl(m, 6, 4, BRASS, 0.85, (j, k) => (j === 0 ? CHILI : TOP[Math.floor(k / 3.5) % 8]));
      ball(m, 0, s.y + 0.2, 0, 1.5, C(0xf4f1e8), { sy: 0.3 }); ball(m, 0, s.y + 0.55, 0, 0.75, YOLK, { sy: 0.55 });
      ball(m, 1.9, s.y + 0.3, 1.2, 0.7, CHILI, { sy: 0.6 });
      sprinkle(m, 24, 0, s.y + 0.15, 0, s.r * 0.9, 0.45, [C(0x3f7a32), C(0x5a9a3a)], rand);
      return { m, spec: 0.7, amb: 0.46, pitch: FOOD_PITCH, edge: FOOD_EDGE };
    },
    // Gyodong beopju: a white porcelain bottle and two small cups of golden rice wine on a tray
    beopju() {
      const m = mesh(), CERA = C(0xe3dccb), WINE = C(0xd9b25a);
      plate(m, 7.5, C(0x5a3020));
      at(m, { x: -2.2, y: 0.25, z: -0.6 }, () => lathe(m, [[0, 0], [1.6, 0], [2.4, 1.2], [2.6, 3], [2.2, 4.6], [1, 5.6], [0.6, 6.6], [0.8, 7.4], [0.6, 7.5], [0, 7.4]], 28,
        (a, y) => (y > 3.4 && y < 3.9 ? C(0x3b5a8a) : CERA), () => 1));
      at(m, { x: 2.8, y: 0.25, z: 1.8 }, () => bowl(m, 1.6, 1.3, CERA, 0.75, () => WINE));
      at(m, { x: 3.2, y: 0.25, z: -2.2 }, () => bowl(m, 1.6, 1.3, CERA, 0.75, () => WINE));
      return { m, spec: 0.6, amb: 0.52, pitch: FOOD_PITCH, edge: FOOD_EDGE };
    },

    // ---- Food: Busan ----
    // Dwaeji gukbap: milky pork-bone soup with pork slices, spring onion and chili paste; chives and salted shrimp on the side
    dwaejigukbap() {
      const m = mesh(), rand = rng(61);
      const s = bowl(m, 6, 4.8, EARTH, 0.8, (j, k) => (j === 3 && k % 4 === 0 ? C(0xd8ccb0) : MILK));
      for (let k = 0; k < 6; k++) { const a = k * 0.9 - 1.2; slice(m, 2.3 * Math.cos(a), s.y + 0.1 + k * 0.07, 2.3 * Math.sin(a), 2.6, 1.6, a + 1.57); }
      ball(m, -2, s.y + 0.2, -1.6, 0.9, CHILI, { sy: 0.45 });
      sprinkle(m, 40, -0.8, s.y + 0.35, 0.8, 2.4, 0.38, [SCALLION, C(0x8ccf6a)], rand);
      at(m, { x: 5, z: 4.4 }, () => bowl(m, 1.5, 1.2, PORC, 0.7, () => C(0xe9c3b0)));
      return { m, spec: 0.35, amb: 0.48, pitch: FOOD_PITCH, edge: FOOD_EDGE };
    },
    // Milmyeon: a steel bowl of cold broth with ice, a heap of wheat noodles, chili sauce, egg, cucumber
    milmyeon() {
      const m = mesh(), rand = rng(62);
      const s = bowl(m, 6.2, 4, STEEL, 0.72, (j, k) => (hash2(j, k) < 0.15 ? C(0xe9eef0) : C(0xc8a675)));
      for (let k = 0; k < 6; k++) { const a = rand() * TAU; box(m, s.r * 0.8 * Math.cos(a), s.y - 0.1, s.r * 0.8 * Math.sin(a), 0.8, 0.5, 0.8, C(0xeef4f6), a); }
      noodles(m, s.y, s.r * 0.75, NOODLE, rand, 0.2);
      ball(m, 0, s.y + 1.6, 0, 1.0, CHILI, { sy: 0.6 });
      egg(m, 1.5, s.y + 1.3, 1, 0.8);
      for (let k = 0; k < 6; k++) box(m, -1.6 + k * 0.18, s.y + 1.1, -1.2 + k * 0.22, 2.2, 0.26, 0.26, C(0x4f9a3a), 0.6 + k * 0.1);
      slice(m, -1.4, s.y + 1.2, 1.5, 1.8, 1.2, 0.4, C(0xa86a50), C(0xd8b8a0));
      return { m, spec: 0.75, amb: 0.48, pitch: FOOD_PITCH, edge: FOOD_EDGE };
    },
    // Eomuk: skewers of fish-cake sheets folded back and forth (the Busan street-stall zigzag),
    // standing in a steel pot of broth and fanning out of it; steam comes from fx('steam')
    eomuk() {
      const m = mesh(), CAKE = C(0xe0aa5c), FOLD = C(0xa8702e), STICK = C(0xd9c49a);
      // straight-sided steel pot with a rolled rim and two handles, broth near the top
      lathe(m, [[0, 0], [5, 0], [5.3, 0.3], [5.4, 4.4], [5.8, 4.6], [5.6, 4.75], [5.1, 4.5], [5, 0.4], [0, 0.4]], 32, (a, y) => (y > 1.2 && y < 1.5 ? C(0x7d848b) : STEEL), () => 1);
      for (const sx of [-1, 1]) tube(m, [sx * 5.4, 3.6, -0.8], [sx * 6.6, 3.8, 0], 0.2, STEEL, 0.2, 6), tube(m, [sx * 6.6, 3.8, 0], [sx * 5.4, 3.6, 0.8], 0.2, STEEL, 0.2, 6);
      at(m, { y: 3.9 }, () => plaza(m, 5.1, 4, 32, (j, k) => ((j + k) % 6 ? C(0xb98a3e) : C(0xdcb86a))));
      const s = { y: 3.9 };
      for (let k = 0; k < 6; k++) {
        const a = (k / 5) * TAU + 0.3, c = k === 5, lean = c ? 0 : 0.55, r0 = c ? 0 : 2.4;
        const d = [lean * Math.cos(a), 1, lean * Math.sin(a)], l = Math.hypot(...d), dir = d.map((q) => q / l);
        const p0 = [r0 * Math.cos(a), s.y - 1, r0 * Math.sin(a)], at3 = (t) => p0.map((q, i) => q + dir[i] * t);
        tube(m, p0, at3(c ? 12 : 11), 0.14, STICK, 0.14, 5);
        // the sheet zigzags sideways (side) as it climbs the stick; wd is its width
        const side = norm3(-Math.sin(a), 0, Math.cos(a)), wd = norm3(dir[1] * side[2] - dir[2] * side[1], dir[2] * side[0] - dir[0] * side[2], dir[0] * side[1] - dir[1] * side[0]);
        surf(m, 40, 2, (u, v) => {
          const t = 1.8 + u * 6.4, q = at3(t), o = 1 * Math.sin(u * TAU * 3), wv = (v - 0.5) * 1.9;
          return [q[0] + side[0] * o + wd[0] * wv, q[1] + side[1] * o + wd[1] * wv, q[2] + side[2] * o + wd[2] * wv];
        }, (u) => (Math.abs(Math.sin(u * TAU * 3)) > 0.93 ? FOLD : CAKE));
      }
      return { m, spec: 0.4, amb: 0.48, pitch: FOOD_PITCH, edge: FOOD_EDGE };
    },
    // Ssiat hotteok: a flat round griddle pancake folded in half like a taco and split open at the top,
    // standing in a short paper cup, a heap of seeds and nuts in the opening; steam from fx('steam').
    // Turned so the round face shows at the yaw the still thumbnails are drawn at (0.7).
    ssiathotteok() {
      const m = mesh(), rand = rng(64), CUP = C(0xf2ead8), SEEDS = [C(0x4f8a3a), C(0xe6d6a8), C(0x9a6a32), C(0x6aa04a), C(0xcfa266)];
      const f0 = mark(m), R = 4.6, fold = 1.4;
      lathe(m, [[0, 0], [2.4, 0], [3.3, 3.6], [3.5, 3.75], [3.35, 3.8], [2.25, 0.25], [0, 0.25]], 28, (a, y) => (y > 2.3 && y < 2.9 ? CHILI : CUP), () => 1);
      // the two halves: a half disc each, rising from the fold inside the cup and leaning apart
      for (const sd of [-1, 1]) {
        const P = (u, v) => { const a = Math.PI * u, x = R * v * Math.cos(a), h = R * v * Math.sin(a); return [x, fold + h, sd * (0.2 + 0.2 * h)]; };
        surf(m, 24, 6, P, (u, v) => (v > 0.86 || hash2(Math.floor(u * 14), Math.floor(v * 6) + sd * 9) < 0.28 ? CRUST : BUN));
        for (let k = 0; k < 24; k++) { const a = P(k / 24, 1), b = P((k + 1) / 24, 1); tube(m, a, b, 0.32, CRUST, 0.32, 6); } // puffy crisp rim
      }
      // seeds heaped in the opening, spilling over the top
      for (let k = 0; k < 90; k++) {
        const x = (rand() - 0.5) * R * 1.5, top = fold + Math.sqrt(Math.max(0, R * R - x * x)), y = top - 1.6 + rand() * 2.1;
        ball(m, x, y, (rand() - 0.5) * (0.4 + 0.4 * (y - fold)), 0.3, SEEDS[k % 5], { seg: 6, sx: 1.5, sy: 0.7 });
      }
      move(m, f0, { yaw: -0.45 });
      return { m, spec: 0.35, amb: 0.5, pitch: FOOD_PITCH, edge: FOOD_EDGE };
    },
    // Hoe: raw fish slices fanned around shredded radish on a dark platter, chojang and wasabi
    hoe() {
      const m = mesh(), FISH = [C(0xf4eee6), C(0xf2c9bd), C(0xe8dccf), C(0xf0d8c8)];
      plate(m, 9, C(0x2a3a4a));
      at(m, { y: 0.25 }, () => lathe(m, [[0, 0], [2.4, 0], [1.4, 1.4], [0, 2]], 18, (a, y) => (hash2(Math.floor(a * 9), Math.floor(y * 6)) < 0.3 ? C(0xdedad0) : C(0xf6f4ee)), (a) => 1 + 0.12 * Math.sin(7 * a)));
      for (const [n, r, h] of [[18, 5.6, 0.3], [12, 3.7, 0.7]]) for (let k = 0; k < n; k++) {
        const a = (k / n) * TAU;
        box(m, r * Math.cos(a), h + (k % 2) * 0.12, r * Math.sin(a), 2.4, 0.26, 1.3, FISH[k % 4], -a + 0.35);
      }
      for (let k = 0; k < 5; k++) { const a = k * 1.3; at(m, { x: 7 * Math.cos(a), y: 0.6, z: 7 * Math.sin(a), yaw: -a }, () => field(m, -1, -0.7, 1, 0.7, 0.35, (x, z) => 0.2 * z * z, () => C(0x3f7a3a))); }
      at(m, { x: 7.4, y: 0.25, z: 5.6 }, () => bowl(m, 1.6, 1.1, PORC, 0.7, () => C(0xc8392b)));
      ball(m, 5.6, 0.6, 7.2, 0.55, C(0x9ac04a));
      return { m, spec: 0.6, amb: 0.48, pitch: FOOD_PITCH, edge: FOOD_EDGE };
    },

    // ---- Food: Jeju ----
    // Heukdwaeji: thick black-pork belly with the skin on, on a grill over coals; ferns and a pot of meljeot
    heukdwaeji() {
      const m = mesh(), rand = rng(66), GRILL = C(0x3a3a3c);
      lathe(m, [[0, 0], [5.5, 0], [6.2, 2.6], [6.4, 2.8], [0, 2.8]], 28, (a, y) => (y > 2.7 && hash2(Math.floor(a * 9), 1) < 0.35 ? C(0xd8582a) : C(0x26231f)), () => 1);
      for (let k = -6; k <= 6; k++) { const z = k * 0.9, w = Math.sqrt(Math.max(0, 36 - z * z)); tube(m, [-w, 3, z], [w, 3, z], 0.1, GRILL, 0.1, 4); }
      [[-2.2, -1.6, 0.3], [1.6, -2.2, -0.2], [2.4, 1.4, 0.5], [-1.8, 2, -0.4], [0, 0, 1.2]].forEach(([x, z, yaw]) => belly(m, x, 3.1, z, 3.8, 1.8, yaw));
      for (let k = 0; k < 5; k++) { const a = rand() * TAU, x = 4 * Math.cos(a), z = 4 * Math.sin(a); tube(m, [x, 3.15, z], [x + 1.8 * Math.cos(a + 1.6), 3.2, z + 1.8 * Math.sin(a + 1.6)], 0.15, C(0x6b4a2a), 0.12, 5); }
      at(m, { x: 4.6, y: 3.1, z: 3 }, () => bowl(m, 1.3, 1.2, STEEL, 0.7, () => C(0x7a7466)));
      return { m, spec: 0.5, amb: 0.48, pitch: FOOD_PITCH, edge: FOOD_EDGE };
    },
    // Gogi guksu: thick noodles in pork-bone broth, boiled pork slices fanned on top
    gogiguksu() {
      const m = mesh(), rand = rng(67);
      const s = bowl(m, 6.4, 4, PORC, 0.75, () => MILK);
      noodles(m, s.y, s.r * 0.8, NOODLE, rand, 0.26, 0.5);
      for (let k = 0; k < 4; k++) slice(m, 1.6 + k * 0.5, s.y + 0.9 + k * 0.15, -0.8 + k * 0.7, 3, 2, 0.7 + k * 0.12);
      sprinkle(m, 26, -1.4, s.y + 1, 0.6, 1.8, 0.36, [SCALLION, C(0x222222), CHILI], rand);
      return { m, spec: 0.35, amb: 0.50, pitch: FOOD_PITCH, edge: FOOD_EDGE };
    },
    // Jeonbok-juk: green-tinged abalone porridge with abalone slices; an abalone shell beside the bowl
    jeonbokjuk() {
      const m = mesh(), rand = rng(68);
      const s = bowl(m, 6, 4.4, EARTH, 0.82, (j, k) => (hash2(j * 7, k) < 0.25 ? C(0x9a9a5a) : C(0xc9c48a)));
      for (let k = 0; k < 6; k++) { const a = 2.4 + (k / 9) * TAU; ball(m, 2.6 * Math.cos(a), s.y + 0.1, 2.4 * Math.sin(a), 0.9, C(0xe6d6b0), { sx: 1.3, sy: 0.25 }); }
      sprinkle(m, 30, 0, s.y + 0.1, 0, s.r * 0.6, 0.3, [C(0x222222), C(0xf2e6c8), SCALLION], rand);
      at(m, { x: 1.4, y: s.y + 0.15, z: 1.2, yaw: 0.6, sx: 0.55, sy: 0.55, sz: 0.55 }, () => lathe(m, [[0, 0.1], [2.4, 0.3], [2.8, 0.9], [2.6, 1], [0, 0.45]], 24,
        (a, y) => mix(C(0x8fa6a8), C(0xc9a6b8), 0.5 + 0.5 * Math.sin(a * 3 + y * 4)), (a) => 1 + 0.35 * Math.cos(a)));
      return { m, spec: 0.55, amb: 0.48, pitch: FOOD_PITCH, edge: FOOD_EDGE };
    },
    // Galchi: a whole grilled beltfish lying in a gentle S on a long dark plate: pointed head with a
    // big eye, a long flat silver ribbon of a body with a bright lateral line, a thread-thin tail
    galchi() {
      const m = mesh(), SILVER = C(0xc3cad2), SHEEN = C(0xf4f7fa), CHAR = C(0x6a4a2e), FIN = C(0xd8c48a);
      at(m, { sx: 2.2, sz: 0.85 }, () => plate(m, 6.2, C(0x1c222b)));
      // centreline from the head (u = 0, +x) to the tail (u = 1), body depth w(u) across it
      const cx = (u) => 11.5 - 23 * u, cz = (u) => 2 * Math.sin(u * 5.2 - 0.6);
      const w = (u) => (u < 0.1 ? 0.4 + 2.4 * Math.sqrt(u / 0.1) : u < 0.4 ? 2.8 : 2.8 * Math.pow((1 - u) / 0.6, 1.3) + 0.08);
      surf(m, 90, 8, (u, v) => {
        const dx = -23, dz = (cz(u + 1e-3) - cz(u)) / 1e-3, l = Math.hypot(dx, dz), s = 2 * v - 1;
        return [cx(u) + (-dz / l) * s * w(u) * 0.5, 0.35 + 0.7 * Math.sqrt(Math.max(0, 1 - s * s)) * Math.min(1, w(u)), cz(u) + (dx / l) * s * w(u) * 0.5];
      }, (u, v) => {
        if (v > 0.85 && u > 0.08) return FIN; // dorsal fin edge
        if (u > 0.12 && u < 0.7 && fract(u * 16 + v * 0.4) < 0.12) return CHAR; // grill bars
        return Math.abs(v - 0.5) < 0.13 ? SHEEN : SILVER;
      });
      ball(m, 10.6, 1.0, cz(0.04), 0.55, WHITE, { seg: 8, sy: 0.5 }); ball(m, 10.6, 1.2, cz(0.04), 0.3, INK, { seg: 6 });
      tube(m, [11.5, 0.5, cz(0)], [12.6, 0.45, cz(0) - 0.4], 0.22, SILVER, 0.05, 6); // jutting lower jaw
      // a lemon wedge and a sprig of greens at the tail end
      ball(m, -12.5, 0.7, 2.6, 1.1, YOLK, { sx: 1.3, sy: 0.5, sz: 0.7 });
      for (let k = 0; k < 3; k++) at(m, { x: -11 + k * 0.6, y: 0.6, z: -2.2 - k * 0.5, yaw: 0.5 + k }, () => field(m, -0.9, -0.5, 0.9, 0.5, 0.3, (x, z) => 0.25 * z * z, () => C(0x3f7a3a)));
      return { m, spec: 0.6, amb: 0.5, pitch: FOOD_PITCH, edge: FOOD_EDGE };
    },
    // Hallabong: knobbed Jeju citrus with leaves in a shallow basket
    hallabong() {
      const m = mesh(), LEAFG = C(0x2f6a32);
      bowl(m, 8, 2.6, C(0xa57a42));
      const fruit = (x, y, z, s) => at(m, { x, y, z, sx: s, sy: s, sz: s }, () => {
        lathe(m, [[0, 0], [1.6, 0.2], [2.4, 1], [2.6, 2], [2.2, 3], [1.2, 3.4], [1, 3.6], [1.1, 4.2], [0.6, 4.7], [0, 4.8]], 24,
          (a, yy) => (hash2(Math.floor(a * 20), Math.floor(yy * 8)) < 0.3 ? C(0xe0761a) : C(0xf08a1c)), () => 1);
        tube(m, [0, 4.7, 0], [0.2, 5.3, 0], 0.15, C(0x4a3a20), 0.12, 5);
        at(m, { x: 0.9, y: 5.1 }, () => field(m, 0, -0.5, 2, 0.5, 0.33, (xx, zz) => 0.3 * xx - 0.4 * zz * zz, () => LEAFG));
      });
      fruit(-2.6, 0.45, -1.4, 1); fruit(2.5, 0.45, -1, 1); fruit(0, 0.45, 2.4, 1);
      return { m, spec: 0.45, amb: 0.48, pitch: FOOD_PITCH, edge: FOOD_EDGE };
    },
  };

  // ---------------------------------------------------------------------------
  // Renderer
  // ---------------------------------------------------------------------------
  function create(key) {
    const { m, spec, amb = 0.3, pitch = PITCH, yaws = null, regions = null, edge = 0.035 } = MODELS[key](); // edge: depth step (x model radius) drawn as an outline
    const P = Float32Array.from(m.p), Nn = Float32Array.from(m.n), Cc = Float32Array.from(m.c), I = Uint32Array.from(m.i);
    const nv = P.length / 3;
    let minY = Infinity, maxY = -Infinity, rad = 0;
    for (let v = 0; v < nv; v++) {
      minY = Math.min(minY, P[v * 3 + 1]); maxY = Math.max(maxY, P[v * 3 + 1]);
      rad = Math.max(rad, Math.hypot(P[v * 3], P[v * 3 + 2]));
    }
    const yc = (minY + maxY) / 2, Rs = Math.hypot(rad, (maxY - minY) / 2), D = Rs * 5.5;
    const vx = new Float32Array(nv), vy = new Float32Array(nv), vz = new Float32Array(nv);
    const vr = new Float32Array(nv), vg = new Float32Array(nv), vb = new Float32Array(nv), vl = new Float32Array(nv);

    // projected extents over a full turn, at unit scale, to fit the box
    let ext = null;
    function extents() {
      let mx = 0, lo = Infinity, hi = -Infinity;
      const turns = yaws ? [0, 1, 2, 3, 4, 5, 6, 7, 8].map((q) => yaws[0] + ((yaws[1] - yaws[0]) * q) / 8) : [...Array(16).keys()].map((q) => (q * TAU) / 16);
      for (const a of turns) {
        transform(a, 1, 0, 0, 1, 1, false);
        for (let v = 0; v < nv; v++) { mx = Math.max(mx, Math.abs(vx[v])); lo = Math.min(lo, vy[v]); hi = Math.max(hi, vy[v]); }
      }
      return { mx, lo, hi };
    }

    // to sample space (x right, y down); lighting per vertex
    function transform(yaw, k, ox, oy, sw, sh, light = true) {
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      for (let v = 0; v < nv; v++) {
        const x = P[v * 3], y = P[v * 3 + 1] - yc, z = P[v * 3 + 2];
        const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
        const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
        const f = D / (D - z2);
        vx[v] = (ox + x1 * f * k) / sw;
        vy[v] = (oy - y2 * f * k) / sh;
        vz[v] = z2;
        if (!light) continue;
        const nx0 = Nn[v * 3], ny0 = Nn[v * 3 + 1], nz0 = Nn[v * 3 + 2];
        let nx = nx0 * cy + nz0 * sy, nz1 = -nx0 * sy + nz0 * cy;
        let ny = ny0 * cp - nz1 * sp, nz = ny0 * sp + nz1 * cp;
        if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; } // two-sided
        const dif = Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]);
        const sp2 = spec * Math.pow(Math.max(0, nx * HALF[0] + ny * HALF[1] + nz * HALF[2]), 36);
        const fog = 0.62 + 0.38 * ((z2 + Rs) / (2 * Rs));
        const fill = 0.3 * Math.max(0, nx * FILL[0] + ny * FILL[1] + nz * FILL[2]);
        let li = (amb + (1.15 - amb) * dif + fill) * fog;
        if (focus) li *= 1 - focus.dim * smoothstep((Math.hypot(P[v * 3] - focus.at[0], P[v * 3 + 2] - focus.at[2]) - focus.r) / (focus.r * 1.5));
        const r = Cc[v * 3], g = Cc[v * 3 + 1], b = Cc[v * 3 + 2];
        vr[v] = r * li + sp2; vg[v] = g * li + sp2; vb[v] = b * li + sp2;
        vl[v] = li * (0.5 + 0.5 * (0.2126 * r + 0.7152 * g + 0.0722 * b)) + sp2;
      }
    }

    const out = { canvas: document.createElement('canvas'), cols: 0, rows: 0, rgb: null, regions };
    let lastYaw = 0, view = { k: 0, ox: 0, oy: 0 }, focus = null;
    let B = null; // buffers for the current size

    function setup(bw, bh, cellW) {
      const cw = Math.max(3, Math.round(cellW)), ch = Math.round(cw / CELL_ASPECT);
      const cols = Math.floor(bw / cw), rows = Math.floor(bh / ch);
      const W = cols * SS, H = rows * SS, n = W * H;
      out.canvas.width = bw; out.canvas.height = bh;
      out.cols = cols; out.rows = rows; out.rgb = new Uint8Array(cols * rows * 3);
      const g = out.canvas.getContext('2d');
      // glyph masks at the cell size
      const gc = document.createElement('canvas');
      gc.width = cw; gc.height = ch;
      const gg = gc.getContext('2d', { willReadFrequently: true });
      gg.font = `700 ${ch}px ${FONT_STACK}`;
      gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillStyle = '#fff';
      const masks = {};
      for (const chr of GLYPHS) {
        gg.clearRect(0, 0, cw, ch);
        gg.fillText(chr, cw / 2, ch / 2 + ch * 0.04);
        const d = gg.getImageData(0, 0, cw, ch).data, a = new Uint8Array(cw * ch);
        for (let q = 0; q < a.length; q++) a[q] = d[q * 4 + 3];
        masks[chr.charCodeAt(0)] = a;
      }
      ext = ext || extents();
      const k = Math.min((bw * 0.94) / (2 * ext.mx), (bh * 0.94) / (ext.hi - ext.lo));
      const ox = bw / 2, oy = bh / 2 - ((ext.hi + ext.lo) / 2) * k; // ext is in screen-down units
      const x0 = Math.floor((bw - cols * cw) / 2), y0 = Math.floor((bh - rows * ch) / 2);
      B = {
        bw, bh, cw, ch, cols, rows, W, H, k, ox: ox - x0, oy: oy - y0, x0, y0, g, masks,
        depth: new Float32Array(n), sr: new Float32Array(n), sg: new Float32Array(n), sb: new Float32Array(n), sl: new Float32Array(n),
        cd: new Float32Array(cols * rows), cl: new Float32Array(cols * rows),
        img: g.createImageData(bw, bh),
      };
      B.px = new Uint32Array(B.img.data.buffer);
    }

    function raster() {
      const { W, H, depth, sr, sg, sb, sl } = B;
      depth.fill(-Infinity);
      for (let t = 0; t < I.length; t += 3) {
        const a = I[t], b = I[t + 1], c = I[t + 2];
        const ax = vx[a], ay = vy[a], bx = vx[b], by = vy[b], cx = vx[c], cy = vy[c];
        const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
        if (Math.abs(area) < 1e-6) continue;
        const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx)));
        const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(H - 1, Math.ceil(Math.max(ay, by, cy)));
        if (x0 > x1 || y0 > y1) continue;
        const inv = 1 / area;
        for (let y = y0; y <= y1; y++) {
          const py = y + 0.5;
          for (let x = x0; x <= x1; x++) {
            const px = x + 0.5;
            const w0 = ((bx - px) * (cy - py) - (cx - px) * (by - py)) * inv;
            const w1 = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) * inv;
            const w2 = 1 - w0 - w1;
            if (w0 < 0 || w1 < 0 || w2 < 0) continue;
            const z = w0 * vz[a] + w1 * vz[b] + w2 * vz[c];
            const q = y * W + x;
            if (z <= depth[q]) continue;
            depth[q] = z;
            sr[q] = w0 * vr[a] + w1 * vr[b] + w2 * vr[c];
            sg[q] = w0 * vg[a] + w1 * vg[b] + w2 * vg[c];
            sb[q] = w0 * vb[a] + w1 * vb[b] + w2 * vb[c];
            sl[q] = w0 * vl[a] + w1 * vl[b] + w2 * vl[c];
          }
        }
      }
    }

    function cellsToPixels() {
      const { cols, rows, W, depth, sr, sg, sb, sl, cd, cl, cw, ch, x0, y0, bw, masks, px } = B;
      const rgb = out.rgb, n2 = SS * SS;
      const cover = new Uint8Array(cols * rows);
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        let cov = 0, R = 0, G = 0, Bb = 0, Lm = 0, Z = 0;
        for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) {
          const q = (r * SS + j) * W + c * SS + i;
          if (depth[q] === -Infinity) continue;
          cov++; R += sr[q]; G += sg[q]; Bb += sb[q]; Lm += sl[q]; Z += depth[q];
        }
        const id = r * cols + c;
        cover[id] = cov;
        if (!cov) { cd[id] = -2 * Rs; cl[id] = 0; rgb[id * 3] = rgb[id * 3 + 1] = rgb[id * 3 + 2] = 0; continue; }
        cd[id] = Z / cov; cl[id] = (Lm / cov) * (0.4 + (0.6 * cov) / n2);
        rgb[id * 3] = Math.min(255, 255 * ((R / cov) * 1.08 + 0.05));
        rgb[id * 3 + 1] = Math.min(255, 255 * ((G / cov) * 1.08 + 0.05));
        rgb[id * 3 + 2] = Math.min(255, 255 * ((Bb / cov) * 1.08 + 0.05));
      }
      px.fill(0);
      const dz = Rs * edge;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const id = r * cols + c;
        if (!cover[id]) continue;
        let code;
        // outline: this cell sits clearly in front of a neighbour (depth step) or on a sharp light change
        // the buffer border is not an edge of the model (matters when the zoomed map runs off it)
        const zl = c > 0 ? cd[id - 1] : cd[id], zr = c < cols - 1 ? cd[id + 1] : cd[id];
        const zu = r > 0 ? cd[id - cols] : cd[id], zd = r < rows - 1 ? cd[id + cols] : cd[id];
        const gx = (c < cols - 1 ? cl[id + 1] : 0) - (c > 0 ? cl[id - 1] : 0);
        const gy = (r < rows - 1 ? cl[id + cols] : 0) - (r > 0 ? cl[id - cols] : 0);
        const front = cd[id] - Math.min(zl, zr, zu, zd) > dz;
        if (front || Math.hypot(gx, gy) > 0.62) {
          const ex = front ? (zl - zr) : -gx, ey = front ? (zu - zd) : -gy;
          const ang = Math.atan2(ey / ch, ex / cw); // gradient direction, screen space
          const o = ((Math.round(ang / (Math.PI / 4)) % 4) + 4) % 4;
          code = '|/_\\'.charCodeAt(o);
        } else {
          const v = Math.max(0, Math.min(1, cl[id]));
          code = RAMP.charCodeAt(Math.max(1, Math.min(RAMP.length - 1, Math.round(Math.pow(v, 0.75) * (RAMP.length - 1)))));
        }
        const mask = masks[code], cr = rgb[id * 3], cg = rgb[id * 3 + 1], cb = rgb[id * 3 + 2];
        const colr = (cb << 16) | (cg << 8) | cr;
        const base = (y0 + r * ch) * bw + x0 + c * cw;
        for (let yy = 0; yy < ch; yy++) {
          const row = base + yy * bw, mr = yy * cw;
          for (let xx = 0; xx < cw; xx++) { const al = mask[mr + xx]; if (al) px[row + xx] = ((al << 24) | colr) >>> 0; }
        }
      }
      B.g.putImageData(B.img, 0, 0);
    }

    out.frame = (bw, bh, cellW, yaw, v) => {
      if (!B || B.bw !== bw || B.bh !== bh || B.cw !== Math.max(3, Math.round(cellW))) setup(bw, bh, cellW);
      // optional zoom: v = { at, r, e (0..1), fit (px radius for r at e = 1), sx, sy (px target for at), dim }
      let k = B.k, ox = B.ox, oy = B.oy;
      focus = null;
      if (v && v.e > 0) {
        const [ax, ay] = unit(v.at, yaw), [rx, ry] = unit([v.at[0] + v.r, v.at[1], v.at[2]], yaw);
        const z = Math.pow(Math.max(1, v.fit / (Math.hypot(rx - ax, ry - ay) * B.k)), v.e);
        const sx0 = B.x0 + B.ox + ax * B.k, sy0 = B.y0 + B.oy - ay * B.k;
        k = B.k * z;
        ox = sx0 + (v.sx - sx0) * v.e - B.x0 - ax * k;
        oy = sy0 + (v.sy - sy0) * v.e - B.y0 + ay * k;
        if (v.dim) focus = { at: v.at, r: v.r, dim: v.dim * v.e };
      }
      view = { k, ox, oy };
      lastYaw = yaw;
      transform(yaw, k, ox, oy, B.cw / SS, B.ch / SS);
      raster();
      cellsToPixels();
      return out;
    };
    // model point -> pixel in the last frame's canvas
    // model point -> [x * f, y * f] at unit scale (perspective included)
    function unit([x, y, z], yaw) {
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y2 = (y - yc) * cp - z1 * sp, z2 = (y - yc) * sp + z1 * cp, f = D / (D - z2);
      return [x1 * f, y2 * f];
    }
    out.project = (p) => {
      const [ux, uy] = unit(p, lastYaw);
      return [B.x0 + view.ox + ux * view.k, B.y0 + view.oy - uy * view.k];
    };
    return out;
  }

  function norm3(x, y, z) { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }
  function norm2(x, y) { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; }

  // ---------------------------------------------------------------------------
  // Seasonal weather drawn in glyphs around a model: falling petals, rain + fireflies, maple
  // leaves, snow. Speeds are in canvas heights per second, sizes in CSS px (times s = dpr).
  // fx(kind) -> { step(dt, w, h), draw(ctx, front, s) }; draw the back layer before the model.
  // ---------------------------------------------------------------------------
  const FX = {
    petals: [{ n: 160, g: "*+.'", c: ['#f6a9c2', '#ffd3de', '#f2efe6', '#e7869f'], vy: [0.05, 0.11], vx: 0.03, sway: 0.04, spin: 2 }],
    rain: [{ n: 160, g: '/', c: ['#6f9fd6', '#3b7cc4', '#9cc2ea'], vy: [0.9, 1.4], vx: -0.28, sway: 0, alpha: 0.55 },
      { n: 30, g: '.*', c: ['#f3e96b', '#c9f26b'], vy: [-0.01, 0.01], vx: 0, sway: 0.03, blink: 1, size: 0.8 }],
    leaves: [{ n: 90, g: '&%*@', c: ['#d9473a', '#e8b23a', '#e0742c', '#b5392c'], vy: [0.06, 0.13], vx: 0.05, sway: 0.07, spin: 3, size: 1.25 }],
    snow: [{ n: 220, g: '**.+', c: ['#f2efe6', '#ffffff', '#cfe3f5'], vy: [0.03, 0.08], vx: -0.01, sway: 0.015, spin: 0.6 }],
    // hot food: wisps rise from the middle (x: spawn band, y0: start height, fading toward the top)
    steam: [{ n: 70, g: "~()~'", c: ['#f2efe6', '#d9dee2', '#e8e2d4'], vy: [-0.05, -0.1], vx: 0, sway: 0.03, spin: 0.5, x: [0.3, 0.7], y0: 0.45, alpha: 0.95, size: 1.15 }],
  };
  const pick = (a) => a[(Math.random() * a.length) | 0];
  function fx(kind) {
    const layers = FX[kind];
    if (!layers) return null;
    let W = 0, H = 0, t = 0;
    const ps = [];
    function spawn(p, top) {
      const L = p.L;
      p.z = Math.random(); // depth: < 0.5 behind the model, larger and brighter in front
      p.x = L.x ? W * (L.x[0] + Math.random() * (L.x[1] - L.x[0])) : Math.random() * W;
      p.y = L.y0 != null ? H * L.y0 * (top ? 1 : Math.random()) : top ? -0.05 * H : Math.random() * H;
      p.v = L.vy[0] + Math.random() * (L.vy[1] - L.vy[0]);
      p.g = pick(L.g); p.c = pick(L.c); p.ph = Math.random() * TAU; p.a = Math.random() * TAU;
    }
    return {
      step(dt, w, h) {
        if (w !== W || h !== H) { // (re)seed over the whole canvas; fewer particles on small screens
          W = w; H = h; ps.length = 0;
          const k = Math.min(1, Math.max(0.7, (w * h) / 900000));
          for (const L of layers) for (let i = 0; i < Math.round(L.n * k); i++) { const p = { L }; spawn(p, false); ps.push(p); }
        }
        t += dt;
        for (const p of ps) {
          const L = p.L, d = 0.55 + p.z * 0.75; // nearer falls faster
          p.y += p.v * d * H * dt;
          p.x += (L.vx + L.sway * Math.sin(t * 1.3 + p.ph)) * d * H * dt;
          p.a += (L.spin || 0) * dt * (p.ph > Math.PI ? 1 : -1);
          if (p.y > H * 1.05 || p.y < -H * 0.05 || (L.blink && Math.random() < dt * 0.05)) spawn(p, !L.blink);
          if (p.x < -20) p.x += W + 40; else if (p.x > W + 20) p.x -= W + 40;
        }
      },
      draw(ctx, front, s = 1) {
        ctx.save();
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const base = ctx.getTransform();
        for (const p of ps) {
          if ((p.z >= 0.5) !== front) continue;
          const L = p.L, size = (9 + p.z * 17) * (L.size || 1) * s;
          let a = (front ? 0.75 : 0.38) + p.z * 0.25;
          if (L.alpha) a *= L.alpha;
          if (L.y0 != null) a *= Math.min(1, 0.2 + p.y / (H * L.y0));
          if (L.blink) a *= 0.5 + 0.5 * Math.sin(t * 2.4 + p.ph * 3);
          ctx.globalAlpha = Math.max(0, Math.min(1, a));
          ctx.fillStyle = p.c;
          ctx.font = `700 ${size.toFixed(1)}px ${FONT_STACK}`;
          if (L.blink) { ctx.shadowColor = p.c; ctx.shadowBlur = 8 * s; } else ctx.shadowBlur = 0;
          if (L.spin) { ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillText(p.g, 0, 0); ctx.setTransform(base); }
          else ctx.fillText(p.g, p.x, p.y);
        }
        ctx.restore();
      },
    };
  }

  // ---------------------------------------------------------------------------
  // Shared pacing for every page that animates these canvases (site.js, korea.js, heritage.js, hangul.js).
  // Pages call tick(ms) at the top of each rAF callback and drew() when they drew something. The time from
  // a drawing frame to the next rAF is what that frame cost (script + canvas + commit).
  // - Full quality (DPR <= 2, 30 fps) unless drawing frames average over 45 ms in a 1 s window: then one step
  //   down to DPR 1.5 at 20 fps, then DPR 1 at 12 fps with 20% larger cells. A step fires 'resize', so pages
  //   resize their canvases on the path they already have.
  // - After a drawing frame, the next one waits about as long as that frame took, so slow devices still
  //   spend at least half the main thread on input and scrolling (no effect at 60 Hz: frames cost < 1 vsync).
  // - Save-Data starts one step down; reduced motion redraws at 10 fps (nothing spins); hidden tabs draw nothing.
  // ---------------------------------------------------------------------------
  const LEVELS = [{ dpr: 2, fps: 30, cell: 1 }, { dpr: 1.5, fps: 20, cell: 1 }, { dpr: 1, fps: 12, cell: 1.2 }];
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let since = 0, prev = 0, drew = false, sum = 0, n = 0, rest = 0;
  const pace = {
    level: navigator.connection && navigator.connection.saveData ? 1 : 0,
    get fps() { return still ? 10 : LEVELS[pace.level].fps; },
    get cell() { return LEVELS[pace.level].cell; },
    dpr: () => Math.min(window.devicePixelRatio || 1, LEVELS[pace.level].dpr),
    // false = draw nothing this frame (hidden tab, or resting after a slow frame)
    tick(ms) {
      if (document.hidden) { prev = 0; drew = false; return false; }
      if (!prev) { since = ms + 1000; rest = sum = n = 0; } // the first second after load / tab return is not judged
      const gap = ms - prev;
      prev = ms;
      if (drew) {
        drew = false;
        rest = ms + Math.min(gap, 250) - 20; // ms is already one frame cost after that frame began; a frame within a 60 Hz vsync (+ jitter) needs no rest
        if (ms > since) { sum += gap; n++; }
        if (n > 1 && ms - since > 1000) {
          if (sum / n > 45 && pace.level < LEVELS.length - 1) { pace.level++; window.dispatchEvent(new Event('resize')); }
          since = ms; sum = n = 0;
        }
      }
      return ms >= rest;
    },
    drew() { drew = true; },
  };
  document.addEventListener('visibilitychange', () => { prev = 0; drew = false; }); // rAF rarely runs while hidden, so reset here

  window.Heritage3D = { create, fx, pace, FX_KINDS: Object.keys(FX) };
})();
