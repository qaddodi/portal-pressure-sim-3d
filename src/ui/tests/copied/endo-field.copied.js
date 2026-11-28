// Copied from the 2D app at b3058ef3 (endo-render.js lines 14-97). Kept here since 28 Nov 2026: edit this file directly.
export const TAU = Math.PI * 2;
export const T = 1.55;          // tan(half field of view)
export const NCOL = 4;

export function h2(x, y) {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
// Value noise; x wraps with period P so there is no seam around the lumen.
export function nz(x, y, P) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const x0 = ((ix % P) + P) % P, x1 = (x0 + 1) % P;
  const a = h2(x0, iy), b = h2(x1, iy), c = h2(x0, iy + 1), d = h2(x1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
export const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const wrapPi = (a) => { a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; };

// The seeded generator, one state kept here (makeColumns restarts it at 7 each call, as a new generator was).
let seedX = 7;
export function rnd() { seedX = (seedX * 1664525 + 1013904223) >>> 0; return seedX / 4294967296; }

// Columns for a given engorgement (grow 0..1) and band count. The four column records are kept and written again each time (renderEndo
// reads them within its call and keeps none).
export const COLS = [];
for (let c = 0; c < NCOL; c++) COLS.push({ a0: 0, ph: 0, ph2: 0, ph3: 0, A1: 0, A2: 0, f1: 0, f2: 0, w0: 0, amp: 0, zb: [], ampK: 0, vk: 0 });
export function makeColumns(grow, bands) {
  seedX = 7 >>> 0;
  const A1 = 0.025 + 0.3 * grow;
  for (let c = 0; c < NCOL; c++) {
    const nb = Math.floor(bands / NCOL) + (c < bands % NCOL ? 1 : 0), col = COLS[c];
    col.a0 = (c / NCOL) * TAU + 0.5 + (rnd() - 0.5) * 0.5;
    col.ph = rnd() * 6.28; col.ph2 = rnd() * 6.28; col.ph3 = rnd() * 6.28;
    col.A1 = A1; col.A2 = A1 * 0.45;
    col.f1 = 1.15 + rnd() * 0.5; col.f2 = 2.6 + rnd() * 0.8;
    col.w0 = 0.055 + 0.27 * grow + (rnd() - 0.5) * 0.015;
    col.amp = 0.03 + 0.28 * grow;
    col.zb.length = 0;
    for (let k = 0; k < Math.min(nb, 4); k++) col.zb.push(2.8 * Math.pow(1.4, k));
    // A banded column is strangulated: its own vein deflates (the knuckle stands where it was).
    col.ampK = col.amp;
    col.vk = 0;
    if (nb > 0) { col.amp *= 0.3; col.w0 *= 0.8; col.vk = 0.45; }
  }
  return COLS;
}

export function centre(col, z) { return col.a0 + col.A1 * Math.sin(col.f1 * z + col.ph) + col.A2 * Math.sin(col.f2 * z + col.ph2); }

// Height of the wall bulging into the lumen at (theta, z). With `o`, also reports what is there.
export function field(th, z, cols, grow, beaded, o) {
  let hh = 0;
  // Faint longitudinal mucosal ripples.
  hh += 0.017 * Math.sin(th * 9 + 2.2 * nz(th / TAU * 6, z * 0.3, 6)) * sstep(0.5, 1.2, z);
  const near = sstep(0.42, 0.95, z);
  if (o) { o.vein = 0; o.u = 0; o.c = -1; o.dom = 0; o.q = 9; o.qc = -1; o.halo = 0; }
  for (let c = 0; c < NCOL; c++) {
    const col = cols[c];
    const d = wrapPi(th - centre(col, z));
    const bead = beaded ? 1 + 0.3 * Math.sin(2.3 * z + col.ph3) : 1;
    const w = col.w0 * bead;
    const u = d / w, au = Math.abs(u);
    if (au < 2.6) {
      const p = Math.exp(-Math.pow(au, 2.6));
      hh += col.amp * bead * near * p;
      if (o && p > o.vein) { o.vein = p; o.u = u; o.c = c; }
    }
    // Banded knuckles: dusky domes standing on the column, band ring at the base.
    for (const zb of col.zb) {
      // Round on screen: radial extent ~ dz / z^2 and angular extent ~ dtheta / z, so dz scales with z.
      const dz = z - zb, wp = col.w0 * 1.5 + 0.06, lp = wp * zb * 0.95;
      const dd = wrapPi(th - centre(col, zb));
      const q = (dd / wp) * (dd / wp) + (dz / lp) * (dz / lp);
      if (q < 4) {
        if (q < 1) hh += (col.ampK * 0.9 + 0.07) * Math.pow(1 - q, 0.6);
        if (o) { if (q < o.q) { o.q = q; o.qc = c; o.dd = dd; o.dz = dz; } }
      }
    }
  }
  return hh;
}

