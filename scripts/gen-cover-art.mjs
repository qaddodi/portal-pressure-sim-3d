// @ts-check

// Draws the loading cover's picture (liver, spleen, portal veins) from the figure's own shapes, as the rest camera sees them, so the cover can hand over to the figure in place.
// Run by hand when the anatomy moves: bake-organs.mjs, this, then startup-images.py.
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const { NETWORK } = await import('../src/scene/vessels/network.ts');
const { decodeOrgans } = await import('../src/scene/organs/baked.ts');
const { SHOTS } = await import('../src/scene/camera/shots.ts');

// The rest camera's eye: the Fit shot's target and distance (the room pulls it a little farther, which moves a point of these shallow depths by under a pixel).
const [XT, YT, ZT] = SHOTS.play.target, D = SHOTS.play.r;
/** Art units to a scene unit. */
const S = 100;
/** @param {number} x @param {number} y @param {number} z @returns {[number, number]} */
const view = (x, y, z) => { const k = D / (D - (z - ZT)); return [XT + (x - XT) * k, YT + (y - YT) * k]; };

/** An organ's outline as the camera sees it: its triangles laid on a fine grid, the edge of the largest piece walked. @param {import('three').BufferGeometry} g */
function silhouette(g, cell = 1 / 400) {
  const p = g.getAttribute('position').array, ix = /** @type {ArrayLike<number>} */ (g.index?.array);
  const v = /** @type {number[][]} */ ([]); for (let i = 0; i < p.length; i += 3) v.push(view(p[i], p[i + 1], p[i + 2]));
  const x0 = Math.min(...v.map((q) => q[0])) - 2 * cell, y0 = Math.min(...v.map((q) => q[1])) - 2 * cell;
  const W = Math.ceil((Math.max(...v.map((q) => q[0])) - x0) / cell) + 3, H = Math.ceil((Math.max(...v.map((q) => q[1])) - y0) / cell) + 3;
  const on = new Uint8Array(W * H);
  for (let t = 0; t < ix.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((e) => { const q = v[ix[t + e]]; return [(q[0] - x0) / cell, (q[1] - y0) / cell]; });
    const det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (!det) continue;
    for (let y = Math.floor(Math.min(a[1], b[1], c[1])); y <= Math.ceil(Math.max(a[1], b[1], c[1])); y++) for (let x = Math.floor(Math.min(a[0], b[0], c[0])); x <= Math.ceil(Math.max(a[0], b[0], c[0])); x++) {
      const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / det, w = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / det;
      if (u >= -0.02 && w >= -0.02 && u + w <= 1.02) on[y * W + x] = 1;
    }
  }
  // Moore-neighbour walk from the lowest-left filled cell of every piece; the longest walk is the outline.
  const N = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]], seen = new Uint8Array(W * H);
  let best = /** @type {number[][]} */ ([]);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (!on[y * W + x] || on[y * W + x - 1] || seen[y * W + x]) continue;
    const walk = []; let cx = x, cy = y, dir = 6;
    for (let guard = 0; guard < 8 * (W + H); guard++) {
      walk.push([cx, cy]); seen[cy * W + cx] = 1;
      let found = false;
      for (let i = 0; i < 8; i++) { const d = (dir + 6 + i) % 8, nx = cx + N[d][0], ny = cy + N[d][1]; if (on[ny * W + nx]) { cx = nx; cy = ny; dir = d; found = true; break; } }
      if (!found || (cx === x && cy === y)) break;
    }
    if (walk.length > best.length) best = walk;
  }
  return best.map(([x, y]) => [x0 + x * cell, y0 + y * cell]);
}

/** Douglas-Peucker. @param {number[][]} pts @param {number} eps @returns {number[][]} */
function thin(pts, eps) {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts[pts.length - 1]], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
  let far = 0, at = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = l ? Math.abs((pts[i][0] - a[0]) * dy - (pts[i][1] - a[1]) * dx) / l : Math.hypot(pts[i][0] - a[0], pts[i][1] - a[1]);
    if (d > far) { far = d; at = i; }
  }
  return far <= eps ? [a, b] : [...thin(pts.slice(0, at + 1), eps).slice(0, -1), ...thin(pts.slice(at), eps)];
}

// ---- what is drawn, in flow order: each run of engine veins, the share of the progress it fills over, and the end that fades as the figure's does -----------------------------
const RUNS = [
  { ids: ['V_INT', 'V_INT_1', 'SMV_CONF'], a: 0, b: 0.56, tone: 'in', fade: 'start' },
  { ids: ['V_SPL', 'V_SPL_1', 'SV_MID', 'SV_CONF'], a: 0, b: 0.56, tone: 'in', fade: 'start' },
  { ids: ['V_COL', 'V_IMV'], a: 0, b: 0.36, tone: 'in', fade: 'start' },
  { ids: ['LGV_CONF'], a: 0.05, b: 0.56, tone: 'in', fade: 'start' },
  { ids: ['PV_TRUNK_1', 'PV_TRUNK'], a: 0.53, b: 0.76, tone: 'trunk', fade: '' },
  { ids: ['PVH_R', 'PVH_R_1', 'PVH_R_2'], a: 0.74, b: 1, tone: 'out', fade: 'end' },
  { ids: ['PVH_L', 'PVH_L_1', 'PVH_L_2', 'PVH_L_3'], a: 0.74, b: 1, tone: 'out', fade: 'end' },
  ...NETWORK.filter((v) => v.feeder && /^PVH_/.test(v.host)).map((v) => ({ ids: [v.id], a: 0.84, b: 1, tone: 'tip', fade: 'end' })),
];
/** A vein's width against its lumen, and its outline: as the figure draws them, so the hand-over has no thick vein over a thin one (1 Jan 2027). */
const WIDE = 0.76, WALL = 1.1;

const file = gunzipSync(readFileSync(join(ROOT, 'public/anatomy/organs-baked.bin')));
const baked = decodeOrgans(/** @type {ArrayBuffer} */ (file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength)));
if (!baked) throw new Error('public/anatomy/organs-baked.bin did not decode: run node scripts/bake-organs.mjs');
const organ = (/** @type {string} */ id) => thin(silhouette(/** @type {(typeof baked.organs)[number]} */ (baked.organs.find(([i]) => i === id))[1]), 1 / 300);
const organs = { liver: organ('liver'), spleen: organ('spleen') };
const byId = new Map(NETWORK.map((v) => [v.id, v]));
// (edges of one width in a row are one path: two round ends over each other show as a knot where the paint is faint)
const runs = RUNS.map((r) => ({ ...r, edges: r.ids.reduce((out, id) => {
  const v = byId.get(id);
  if (!v) throw new Error(`gen-cover-art: the network has no ${id}`);
  const w = 2 * v.radius * WIDE, pts = v.pts.map(([x, y, z]) => view(x, y, z)), last = out.at(-1);
  if (last && Math.abs(last.w - w) < 1e-4) last.pts.push(...pts.slice(1)); else out.push({ w, pts });
  return out;
}, /** @type {{ w: number; pts: number[][] }[]} */ ([])).map((e) => ({ w: e.w, pts: thin(e.pts, 1 / 400) })) }));

const all = [...organs.liver, ...organs.spleen, ...runs.flatMap((r) => r.edges.flatMap((e) => e.pts))];
const PAD = 0.04;
const minX = Math.min(...all.map((p) => p[0])) - PAD, maxX = Math.max(...all.map((p) => p[0])) + PAD;
const minY = Math.min(...all.map((p) => p[1])) - PAD, maxY = Math.max(...all.map((p) => p[1])) + PAD;
const W = Math.round((maxX - minX) * S), H = Math.round((maxY - minY) * S);
const art = (/** @type {number[]} */ p) => [(p[0] - minX) * S, (maxY - p[1]) * S];
const n = (/** @type {number} */ x) => String(Math.round(x * 10) / 10);
const frac = (/** @type {number} */ x) => Math.round(x * 1000) / 1000;
const xy = (/** @type {number[]} */ p) => `${n(p[0])} ${n(p[1])}`;
const mid = (/** @type {number[]} */ a, /** @type {number[]} */ b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
/** A smooth path through a polyline: a curve at each point, from the middle of one side to the middle of the next. */
function path(/** @type {number[][]} */ pts, closed = false) {
  const q = pts.map(art);
  if (closed) return `M${xy(mid(q[q.length - 1], q[0]))}${q.map((p, i) => `Q${xy(p)} ${xy(mid(p, q[(i + 1) % q.length]))}`).join('')}Z`;
  if (q.length < 3) return `M${q.map(xy).join('L')}`;
  return `M${xy(q[0])}${q.slice(1, -1).map((p, i) => `Q${xy(p)} ${xy(i === q.length - 3 ? q[q.length - 1] : mid(p, q[i + 2]))}`).join('')}`;
}

// ---- the fill: windows that slide along each vein, so the blood has one moving front (no piece fades in on its own) -----------------------------------------------------------------
/** The soft edge of the front, in art units. */
const SOFT = 7;
const hyp = (/** @type {number[]} */ a, /** @type {number[]} */ b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
/** @typedef {{ p: number[], w: number, s: number }} Pt */

/** A run as one polyline in art units, with the width and the length gone at every point. */
const lines = runs.map((r) => {
  /** @type {{ p: number[]; w: number; s: number }[]} */
  const out = [];
  for (const e of r.edges) for (const q of e.pts.map(art)) {
    const last = out.at(-1);
    out.push({ p: q, w: e.w * S, s: last ? last.s + hyp(last.p, q) : 0 });
  }
  return out.filter((v, i) => !i || v.s > out[i - 1].s);
});
// (a twig starts to fill when the front of the vein it leaves reaches it, and runs on at that vein's speed: never a loose piece ahead of the blood)
runs.forEach((r, ri) => {
  const v = byId.get(r.ids[0]);
  if (r.tone !== 'tip' || !v?.host) return;
  const hi = runs.findIndex((h) => h.ids.includes(v.host)), h = runs[hi], root = lines[ri][0].p;
  const near = lines[hi].reduce((a, b) => (hyp(b.p, root) < hyp(a.p, root) ? b : a));
  const whole = /** @type {Pt} */ (lines[hi].at(-1)).s;
  r.a = h.a + (h.b - h.a) * (near.s / whole);
  r.b = Math.min(1, r.a + (h.b - h.a) * (/** @type {Pt} */ (lines[ri].at(-1)).s / whole));
});

/** Where a run is cut so that each part goes one way: every step of a part is within 70 degrees of its end-to-end line. @param {{ p: number[] }[]} l */
function cuts(l) {
  const out = [0];
  const straight = (/** @type {number} */ i, /** @type {number} */ j) => {
    const cx = l[j].p[0] - l[i].p[0], cy = l[j].p[1] - l[i].p[1], c = Math.hypot(cx, cy);
    for (let k = i; k < j; k++) {
      const x = l[k + 1].p[0] - l[k].p[0], y = l[k + 1].p[1] - l[k].p[1];
      if ((x * cx + y * cy) < 0.34 * c * Math.hypot(x, y)) return false;
    }
    return true;
  };
  for (let j = 2; j < l.length; j++) if (!straight(/** @type {number} */ (out.at(-1)), j)) out.push(j - 1);
  return [...out, l.length - 1];
}

// ---- the veins as one shape: drawn as strokes, the wider trunk's round end showed as a nub at every join ---------------------------------------------------------------------------
/** The shape's grid, in art units; how far a corner is rounded; how long a vein takes to reach a join's width. */
const CELL = 0.25, ROUND = 3.5, RAMP = 11;
// (where runs end together, each takes the second widest of their widths there, so no end sticks out past the others)
const ends = lines.flatMap((l, ri) => [{ ri, end: l[0] }, { ri, end: /** @type {Pt} */ (l.at(-1)) }]);
const radii = lines.map((l) => l.map((q) => q.w / 2));
for (const [ri, l] of lines.entries()) for (const end of [l[0], /** @type {Pt} */ (l.at(-1))]) {
  const met = ends.filter((o) => hyp(o.end.p, end.p) < 1.5).map((o) => o.end.w / 2).sort((a, b) => b - a);
  if (met.length < 2) continue;
  l.forEach((q, i) => {
    const t = Math.min(1, Math.abs(q.s - end.s) / RAMP), k = t * t * (3 - 2 * t);
    radii[ri][i] = met[1] + (radii[ri][i] - met[1]) * k;
  });
}
const GW = Math.ceil(W / CELL) + 1, GH = Math.ceil(H / CELL) + 1;
/** Signed distance to each run alone (negative inside), near it. */
const dist = lines.map((l, ri) => {
  const d = new Float32Array(GW * GH).fill(1e3);
  for (let i = 1; i < l.length; i++) {
    const a = l[i - 1].p, b = l[i].p, ra = radii[ri][i - 1], rb = radii[ri][i], far = Math.max(ra, rb) + 2 * ROUND;
    const dx = b[0] - a[0], dy = b[1] - a[1], ll = dx * dx + dy * dy || 1;
    for (let y = Math.max(0, Math.floor((Math.min(a[1], b[1]) - far) / CELL)); y <= Math.min(GH - 1, Math.ceil((Math.max(a[1], b[1]) + far) / CELL)); y++) {
      for (let x = Math.max(0, Math.floor((Math.min(a[0], b[0]) - far) / CELL)); x <= Math.min(GW - 1, Math.ceil((Math.max(a[0], b[0]) + far) / CELL)); x++) {
        const px = x * CELL - a[0], py = y * CELL - a[1], t = Math.max(0, Math.min(1, (px * dx + py * dy) / ll));
        const v = Math.hypot(px - t * dx, py - t * dy) - (ra + (rb - ra) * t);
        if (v < d[y * GW + x]) d[y * GW + x] = v;
      }
    }
  }
  return d;
});
const nearest = new Float32Array(GW * GH).fill(1e3);
for (const d of dist) for (let i = 0; i < d.length; i++) if (d[i] < nearest[i]) nearest[i] = d[i];

/** Squared distance from every cell to the nearest cell where `on` is 0 (Felzenszwalb and Huttenlocher: rows, then columns). @param {Uint8Array} on */
function away(on) {
  const out = Float64Array.from(on, (v) => (v ? 1e12 : 0));
  const pass = (/** @type {number} */ count, /** @type {number} */ len, /** @type {(k: number, i: number) => number} */ at) => {
    const f = new Float64Array(len), v = new Int32Array(len), z = new Float64Array(len + 1);
    for (let k = 0; k < count; k++) {
      for (let i = 0; i < len; i++) f[i] = out[at(k, i)];
      let n = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
      for (let q = 1; q < len; q++) {
        let s = (f[q] + q * q - (f[v[n]] + v[n] * v[n])) / (2 * q - 2 * v[n]);
        while (s <= z[n]) { n--; s = (f[q] + q * q - (f[v[n]] + v[n] * v[n])) / (2 * q - 2 * v[n]); }
        v[++n] = q; z[n] = s; z[n + 1] = Infinity;
      }
      for (let q = 0, j = 0; q < len; q++) { while (z[j + 1] < q) j++; out[at(k, q)] = (q - v[j]) ** 2 + f[v[j]]; }
    }
  };
  pass(GH, GW, (y, x) => y * GW + x);
  pass(GW, GH, (x, y) => y * GW + x);
  return out;
}
// (grown by ROUND and shrunk back: inside corners fill as curves, outside edges stay where they were)
// (the grid's own rim counts as outside: a vein end near the edge would otherwise be grown out to it)
const grown = away(Uint8Array.from(nearest, (v, i) => (v <= ROUND && i % GW && i % GW < GW - 1 && i >= GW && i < GW * (GH - 1) ? 1 : 0)));
const shape = Float32Array.from(nearest, (v, i) => Math.min(v, ROUND - Math.sqrt(grown[i]) * CELL));

/** The closed outlines where `f` is zero (marching squares), each thinned. @param {(i: number) => number} f */
function outlines(f) {
  /** @type {Map<string, { p: number[]; to: string[] }>} */
  const at = new Map();
  const cross = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ side) => {
    // (side 0 the top edge of the cell, 1 the right, 2 the bottom, 3 the left; an edge is named once for both its cells)
    const [ex, ey, down] = side === 0 ? [x, y, 0] : side === 1 ? [x + 1, y, 1] : side === 2 ? [x, y + 1, 0] : [x, y, 1];
    const key = `${ex},${ey},${down}`;
    if (!at.has(key)) {
      const a = f(ey * GW + ex), b = f((ey + down) * GW + ex + 1 - down), t = a / (a - b);
      at.set(key, { p: [(ex + (down ? 0 : t)) * CELL, (ey + (down ? t : 0)) * CELL], to: [] });
    }
    return key;
  };
  const join = (/** @type {string} */ a, /** @type {string} */ b) => { at.get(a)?.to.push(b); at.get(b)?.to.push(a); };
  for (let y = 0; y < GH - 1; y++) for (let x = 0; x < GW - 1; x++) {
    const v = [f(y * GW + x), f(y * GW + x + 1), f((y + 1) * GW + x + 1), f((y + 1) * GW + x)];
    const hit = [0, 1, 2, 3].filter((s) => v[s] <= 0 !== v[(s + 1) % 4] <= 0);
    if (hit.length === 2) join(cross(x, y, hit[0]), cross(x, y, hit[1]));
    else if (hit.length === 4) { const k = v[0] <= 0 ? [[0, 1], [2, 3]] : [[0, 3], [1, 2]]; for (const [a, b] of k) join(cross(x, y, a), cross(x, y, b)); }
  }
  const seen = new Set(), loops = [];
  for (const start of at.keys()) {
    if (seen.has(start)) continue;
    const loop = [];
    for (let k = start; k && !seen.has(k);) { seen.add(k); const v = /** @type {{ p: number[]; to: string[] }} */ (at.get(k)); loop.push(v.p);
      k = /** @type {string} */ (v.to.find((n) => !seen.has(n))); }
    if (loop.length < 8) continue;
    // (thinned in short stretches: over a long one the two sides of a narrow vein would fold onto each other)
    const round = [...loop, loop[0]], out = [];
    for (let i = 0; i < loop.length; i += 16) out.push(...thin(round.slice(i, i + 17), 0.22).slice(0, -1));
    loops.push(out);
  }
  return loops;
}
/** A closed outline in art units, curved through the middles of its sides; written in steps from the last point, in tenths, to keep the page small. @param {number[][]} q */
function smooth(q) {
  const ten = (/** @type {number[]} */ p) => [Math.round(p[0] * 10), Math.round(p[1] * 10)];
  const num = (/** @type {number} */ v) => String(v / 10).replace(/^(-?)0\./, '$1.');
  const list = (/** @type {number[]} */ v) => v.map(num).join(' ').replace(/ -/g, '-');
  let at = ten(mid(q[q.length - 1], q[0]));
  let d = `M${list(at)}q`;
  const steps = [];
  for (let i = 0; i < q.length; i++) {
    const c = ten(q[i]), to = ten(mid(q[i], q[(i + 1) % q.length]));
    steps.push(c[0] - at[0], c[1] - at[1], to[0] - at[0], to[1] - at[1]);
    at = to;
  }
  return `${d}${list(steps)}z`;
}
const outline = (/** @type {(i: number) => number} */ f) => outlines(f).map(smooth).join('');

const BLUE = 'var(--art-blue)', VIOLET = 'var(--art-violet)';
/** The colours a run's blood starts and ends in. @param {{ tone: string }} r */
const tones = (r) => [r.tone === 'in' || r.tone === 'tip' ? VIOLET : BLUE, r.tone === 'out' || r.tone === 'tip' ? VIOLET : BLUE];
/** The distance from a point to a polyline. @param {number[]} p @param {{ p: number[] }[]} l */
const off = (p, l) => Math.min(...l.slice(1).map((b, i) => {
  const a = l[i].p, dx = b.p[0] - a[0], dy = b.p[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return hyp(p, [a[0] + t * dx, a[1] + t * dy]);
}));
/** Where a run leaves the side of another: the colour and strength the other has there (so nothing steps at the join), else null. @param {number} ri @param {number[]} p */
function host(ri, p) {
  const hi = lines.findIndex((l, i) => i !== ri && runs[i].tone !== 'tip' && off(p, l) < 1.5 && hyp(p, l[0].p) > 4 && hyp(p, /** @type {Pt} */ (l.at(-1)).p) > 4);
  if (hi < 0) return null;
  const h = runs[hi], a = lines[hi][0].p, b = /** @type {Pt} */ (lines[hi].at(-1)).p;
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / hyp(a, b) ** 2));
  // (the same stops as the run's own paint below)
  const u = h.fade === 'start' ? Math.max(0, (t - 0.2) / 0.8) : h.fade === 'end' ? Math.min(1, t / 0.55) : t;
  const [from, to] = tones(h);
  return { colour: from === to ? from : `color-mix(in srgb,${to} ${Math.round(u * 100)}%,${from})`, strength: h.fade === 'end' ? Math.min(1, (1 - t) / 0.45) : 1 };
}
/** For a twig, the run it leaves. */
const twigOf = runs.map((r) => (r.tone === 'tip' ? runs.findIndex((h) => h.ids.includes(byId.get(r.ids[0])?.host ?? '')) : -1));
const defs = /** @type {string[]} */ ([]), ink = /** @type {string[]} */ ([]), bed = /** @type {string[]} */ ([]), lumen = /** @type {string[]} */ ([]),
  blood = /** @type {{ a: number, html: string }[]} */ ([]);
runs.forEach((r, ri) => {
  const first = art(r.edges[0].pts[0]), last = art(/** @type {number[]} */ (r.edges[r.edges.length - 1].pts.at(-1)));
  // (each run's three paints share one line from its first point to its last; the open end fades as the figure's does)
  const starts = r.tone === 'tip' ? host(ri, lines[ri][0].p) : null, ends = r.tone === 'in' ? host(ri, /** @type {Pt} */ (lines[ri].at(-1)).p) : null,
    weak = Math.round((starts?.strength ?? 1) * 100) / 100;
  const grad = (/** @type {string} */ id, /** @type {string} */ from, /** @type {string} */ to) => {
    const stop = (/** @type {number} */ o, /** @type {string} */ c, /** @type {number} */ a) => `<stop offset="${o}" style="stop-color:${c}" stop-opacity="${a}"/>`;
    const open = r.fade === 'start' ? [stop(0, from, 0), stop(0.2, from, 1)] : [stop(0, from, weak)];
    const close = r.fade === 'end' ? [stop(0.55, to, weak), stop(1, to, 0)] : [stop(1, to, 1)];
    defs.push(`<linearGradient id="${id}${ri}" gradientUnits="userSpaceOnUse" x1="${n(first[0])}" y1="${n(first[1])}" x2="${n(last[0])}" y2="${n(last[1])}">${[...open, ...close].join('')}</linearGradient>`);
  };
  grad('ai', 'var(--art-ink)', 'var(--art-ink)'); grad('ae', 'var(--art-empty)', 'var(--art-empty)');
  const [from, to] = tones(r);
  grad('ab', starts?.colour ?? from, ends?.colour ?? to);
  // (this run's part of the one shape: what is no nearer to another run, with a hair of overlap so no seam shows)
  // (a fading vein keeps its whole width where a twig leaves it, and the twig starts at its side: two faint paints never meet half and half)
  const mine = (/** @type {number} */ k, /** @type {number} */ i) => dist[k][i] - nearest[i] - 0.6;
  const own = (/** @type {number} */ i) => (twigOf[ri] >= 0 ? Math.max(mine(ri, i), -0.3 - dist[twigOf[ri]][i])
    : twigOf.some((h) => h === ri) ? Math.min(mine(ri, i), dist[ri][i]) : mine(ri, i));
  // (each outline is written once and used by the bed, the blood and the wall layer over it)
  defs.push(`<path id="art-o${ri}" d="${outline((i) => Math.max(shape[i] - WALL, own(i)))}"/>`, `<path id="art-l${ri}" d="${outline((i) => Math.max(shape[i], own(i)))}"/>`);
  const use = (/** @type {string} */ id, /** @type {string} */ fill) => `<use href="#art-${id}${ri}" fill="url(#${fill}${ri})"/>`;
  ink.push(use('o', 'ai'));
  bed.push(use('l', 'ae'));
  lumen.push(`<use href="#art-l${ri}"/>`);
  // (past the lumen, under the wall layer: a turned window can land a pixel off, and no pale line may show along a side)
  // (only outside the lumen: a faded end painted twice would show a rim)
  const paint = `<use href="#art-l${ri}" fill="url(#ab${ri})"/><g mask="url(#art-cut)"><use href="#art-l${ri}" fill="none" stroke="url(#ab${ri})" stroke-width="${WALL}" stroke-linejoin="round"/></g>`;
  const l = lines[ri], whole = /** @type {Pt} */ (l.at(-1)).s, cut = cuts(l);
  cut.slice(1).forEach((j, k) => {
    const part = l.slice(cut[k], j + 1), from = part[0], to = /** @type {Pt} */ (part.at(-1));
    // (the window is turned to lie along the part; `u` runs along it and `v` across)
    const t = Math.atan2(to.p[1] - from.p[1], to.p[0] - from.p[0]), c = Math.cos(t), sn = Math.sin(t);
    const u = part.map((q) => q.p[0] * c + q.p[1] * sn), v = part.map((q) => q.p[1] * c - q.p[0] * sn), m = Math.max(...part.map((q) => q.w)) / 2 + 2 + ROUND;
    const u0 = Math.min(...u) - m, v0 = Math.min(...v) - m, len = Math.max(...u) + m + SOFT - u0, across = Math.max(...v) + m - v0;
    const cx = (u0 + len / 2) * c - (v0 + across / 2) * sn, cy = (u0 + len / 2) * sn + (v0 + across / 2) * c;
    const pc = (/** @type {number} */ x, /** @type {number} */ of) => `${Math.round((x / of) * 10000) / 100}%`;
    const turn = n((t * 180) / Math.PI), a = r.a + (r.b - r.a) * (from.s / whole), b = r.a + (r.b - r.a) * (to.s / whole);
    blood.push({ a, html: `<div data-a="${frac(a)}" data-b="${frac(b)}" style="left:${pc(cx - len / 2, W)};top:${pc(cy - across / 2, H)};width:${pc(len, W)};height:${pc(across, H)};`
      + `transform:rotate(${turn}deg);--s:${pc(len - SOFT, len)}"><div><div><svg viewBox="${n(cx - len / 2)} ${n(cy - across / 2)} ${n(len)} ${n(across)}" preserveAspectRatio="none">`
      + `<g transform="rotate(${n(-turn)} ${n(cx)} ${n(cy)})">${paint}</g></svg></div></div></div>` });
  });
});
blood.sort((p, q) => p.a - q.a);

const organPaint = ['liver', 'spleen'].map((o) => `<linearGradient id="art-${o}" x1="0" y1="0" x2="0.5" y2="1"><stop offset="0" style="stop-color:var(--art-${o}-1)"/><stop offset="1" style="stop-color:var(--art-${o}-2)"/></linearGradient>`).join('');
// (the root of the vein, where the percent stands: the far end of the superior mesenteric vein)
const root = art(runs[0].edges[0].pts[0]);
const markup = [
  '<!-- cover-art:begin (scripts/gen-cover-art.mjs: never edited by hand) -->',
  `  <div id="boot-art" aria-hidden="true"><svg class="boot-bed" viewBox="0 0 ${W} ${H}">`,
  `<defs>${organPaint}`,
  ...defs,
  '</defs>',
  ...['liver', 'spleen'].map((o) => `<path class="boot-${o}" fill="url(#art-${o})" d="${path(organs[/** @type {keyof typeof organs} */ (o)], true)}"/>`),
  '<g>', ...ink, ...bed, '</g></svg>',
  ...blood.map((p) => p.html),
  // (the walls again, over the blood; off until the fill starts, so the first paint stays the launch picture)
  `<svg class="boot-wall" viewBox="0 0 ${W} ${H}"><mask id="art-cut" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/>`,
  '<g fill="#000">', ...lumen, '</g></mask><g mask="url(#art-cut)">', ...ink, '</g></svg>',
  '</div>',
  '  <!-- cover-art:end -->',
].join('\n');

const page = join(ROOT, 'index.html');
/** Puts `text` between `<!-- name:begin` and `<!-- name:end -->`. @param {string} html @param {string} name @param {string} text */
function between(html, name, text) {
  const i = html.indexOf(`<!-- ${name}:begin`), end = `<!-- ${name}:end -->`, j = html.indexOf(end);
  if (i < 0 || j < 0) throw new Error(`gen-cover-art: index.html has no ${name} markers`);
  return html.slice(0, i) + text + html.slice(j + end.length);
}
// (the picture's shape and root, in the head: the first paint may come before the picture itself is read)
const vars = `<!-- cover-art-vars:begin -->\n  <style>#boot, #boot-art { --art-r: ${frac(H / W)}; --art-rx: ${frac(root[0] / W)}; --art-ry: ${frac(root[1] / H)}; }</style>\n  <!-- cover-art-vars:end -->`;
writeFileSync(page, between(between(readFileSync(page, 'utf8'), 'cover-art-vars', vars), 'cover-art', markup));
writeFileSync(join(ROOT, 'src/boot/cover-art.generated.ts'), `// Written by scripts/gen-cover-art.mjs: where the cover's picture lies in the scene, for the hand-over to the figure.
/** The art's top-left corner (scene x, y at depth z), its size in art units, and the scene's size of one art unit. */
export const COVER_ART = { x: ${minX}, y: ${maxY}, z: ${ZT}, w: ${W}, h: ${H}, unit: ${1 / S} } as const;
`);
console.log(`cover art ${W} x ${H}, ${blood.length} pieces, ${Math.round(markup.length / 1024)} kB, root at ${frac(root[0] / W)}, ${frac(root[1] / H)}`);
