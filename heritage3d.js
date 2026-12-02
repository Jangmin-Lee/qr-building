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
  function roof(m, A, B, y0, H, up, ridge) {
    const step = 0.3, pitch = 1.1, rip = 0.13;
    const height = (x, z) => {
      const ax = Math.abs(x), az = Math.abs(z), dx = A - ax, dz = B - az;
      const t = Math.min(1, Math.min(dx, dz) / (B * 0.95));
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
      vert(m, x, height(x, z), z, n[0], n[1], n[2], TILE);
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
    roof(m, o.roof[0], o.roof[1], top + 0.7, o.roof[2], o.roof[3], o.ridge);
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

  function rng(seed) { return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296); }

  // ---------------------------------------------------------------------------
  // Models
  // ---------------------------------------------------------------------------
  const MODELS = {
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

    // Suwon Hwaseong: gate tower, half-moon outer wall (ongseong), battlemented walls, banners
    hwaseong() {
      const m = mesh(), rand = rng(11);
      stoneMass(m, -6, 6, 0, 7, -5, 5, [{ cx: 0, hw: 2, spring: 3.4 }], rand, 0.5, 1.6);
      for (let x = -5.8; x < 5.8; x += 1.6) for (const z of [-4.8, 4.8]) boxA(m, x, 7, z - 0.25, x + 1.1, 7.9, z + 0.25, STONE[2]);
      const flags = [RED, YELLOW, BLUE, C(0x3fa36a), C(0xf2efe6)];
      let f = 0;
      for (const sgn of [-1, 1]) {
        const pts = [];
        for (let k = 0; k <= 8; k++) { const ax = 6 + k * 1.6; pts.push([sgn * ax, -0.02 * (ax - 6) * (ax - 6)]); }
        wallPath(m, pts, 5, 3.2, rand, sgn);
        for (const k of [2, 6]) {
          const [px, pz] = pts[k];
          cyl(m, px, pz - 1.2, 0.12, 5, 10, CREAM, 6);
          face(m, [[px, 10, pz - 1.2], [px + sgn * 2.4, 9.3, pz - 1.2], [px, 8.4, pz - 1.2]], flags[f++ % flags.length]);
        }
      }
      // half-moon outer wall in front of the gate, open on one side
      const ring = [];
      for (let k = 0; k <= 14; k++) { const a = 0.55 + ((Math.PI - 0.55) * k) / 14; ring.push([9 * Math.cos(a), 1.5 + 9 * Math.sin(a)]); }
      wallPath(m, ring.reverse(), 4.2, 1.6, rand, 1);
      pavilion(m, { w: 10, d: 6, y0: 7, h: 2.8, bays: 3, roof: [7.6, 4.8, 2.8, 1.5] });
      pavilion(m, { w: 7, d: 4, y0: 12.9, h: 2.4, bays: 3, roof: [6, 3.8, 3.8, 1.4], ridge: true });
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
  };

  // ---------------------------------------------------------------------------
  // Renderer
  // ---------------------------------------------------------------------------
  function create(key) {
    const { m, spec, amb = 0.3 } = MODELS[key]();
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
      for (let a = 0; a < TAU; a += TAU / 16) {
        transform(a, 1, 0, 0, 1, 1, false);
        for (let v = 0; v < nv; v++) { mx = Math.max(mx, Math.abs(vx[v])); lo = Math.min(lo, vy[v]); hi = Math.max(hi, vy[v]); }
      }
      return { mx, lo, hi };
    }

    // to sample space (x right, y down); lighting per vertex
    function transform(yaw, k, ox, oy, sw, sh, light = true) {
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(PITCH), sp = Math.sin(PITCH);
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
        const li = (amb + (1.15 - amb) * dif + fill) * fog;
        const r = Cc[v * 3], g = Cc[v * 3 + 1], b = Cc[v * 3 + 2];
        vr[v] = r * li + sp2; vg[v] = g * li + sp2; vb[v] = b * li + sp2;
        vl[v] = li * (0.5 + 0.5 * (0.2126 * r + 0.7152 * g + 0.0722 * b)) + sp2;
      }
    }

    const out = { canvas: document.createElement('canvas'), cols: 0, rows: 0, rgb: null };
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
      const dz = Rs * 0.035;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const id = r * cols + c;
        if (!cover[id]) continue;
        let code;
        // outline: this cell sits clearly in front of a neighbour (depth step) or on a sharp light change
        const zl = c > 0 ? cd[id - 1] : -2 * Rs, zr = c < cols - 1 ? cd[id + 1] : -2 * Rs;
        const zu = r > 0 ? cd[id - cols] : -2 * Rs, zd = r < rows - 1 ? cd[id + cols] : -2 * Rs;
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

    out.frame = (bw, bh, cellW, yaw) => {
      if (!B || B.bw !== bw || B.bh !== bh || B.cw !== Math.max(3, Math.round(cellW))) setup(bw, bh, cellW);
      transform(yaw, B.k, B.ox, B.oy, B.cw / SS, B.ch / SS);
      raster();
      cellsToPixels();
      return out;
    };
    return out;
  }

  function norm3(x, y, z) { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }
  function norm2(x, y) { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; }

  window.Heritage3D = { has: (key) => key in MODELS, create };
})();
