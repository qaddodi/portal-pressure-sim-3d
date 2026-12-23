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
  const v = []; for (let i = 0; i < p.length; i += 3) v.push(view(p[i], p[i + 1], p[i + 2]));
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
/** A vein is drawn this much wider than its lumen: the figure's own wall and line. */
const WIDE = 1.12, WALL = 1.5;

const file = gunzipSync(readFileSync(join(ROOT, 'public/anatomy/organs-baked.bin')));
const baked = decodeOrgans(/** @type {ArrayBuffer} */ (file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength)));
if (!baked) throw new Error('public/anatomy/organs-baked.bin did not decode: run node scripts/bake-organs.mjs');
const organ = (/** @type {string} */ id) => thin(silhouette(baked.organs.find(([i]) => i === id)[1]), 1 / 300);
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
function path(pts, closed = false) {
  const q = pts.map(art);
  if (closed) return `M${xy(mid(q[q.length - 1], q[0]))}${q.map((p, i) => `Q${xy(p)} ${xy(mid(p, q[(i + 1) % q.length]))}`).join('')}Z`;
  if (q.length < 3) return `M${q.map(xy).join('L')}`;
  return `M${xy(q[0])}${q.slice(1, -1).map((p, i) => `Q${xy(p)} ${xy(i === q.length - 3 ? q[q.length - 1] : mid(p, q[i + 2]))}`).join('')}`;
}

// ---- the fill: windows that slide along each vein, so the blood has one moving front (no piece fades in on its own) -----------------------------------------------------------------
/** The soft edge of the front, in art units. */
const SOFT = 7;
const hyp = (/** @type {number[]} */ a, /** @type {number[]} */ b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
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
  const whole = lines[hi].at(-1).s;
  r.a = h.a + (h.b - h.a) * (near.s / whole);
  r.b = Math.min(1, r.a + (h.b - h.a) * (lines[ri].at(-1).s / whole));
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
  for (let j = 2; j < l.length; j++) if (!straight(out.at(-1), j)) out.push(j - 1);
  return [...out, l.length - 1];
}

const defs = [], ink = [], bed = [], lumen = [], blood = [];
runs.forEach((r, ri) => {
  const first = art(r.edges[0].pts[0]), last = art(r.edges[r.edges.length - 1].pts.at(-1));
  // (each run's three paints share one line from its first point to its last; the open end fades as the figure's does)
  const grad = (/** @type {string} */ id, /** @type {string} */ from, /** @type {string} */ to) => {
    const stop = (/** @type {number} */ o, /** @type {string} */ c, /** @type {number} */ a) => `<stop offset="${o}" style="stop-color:var(${c})" stop-opacity="${a}"/>`;
    const open = r.fade === 'start' ? [stop(0, from, 0), stop(0.2, from, 1)] : [stop(0, from, 1)];
    const close = r.fade === 'end' ? [stop(0.55, to, 1), stop(1, to, 0)] : [stop(1, to, 1)];
    defs.push(`<linearGradient id="${id}${ri}" gradientUnits="userSpaceOnUse" x1="${n(first[0])}" y1="${n(first[1])}" x2="${n(last[0])}" y2="${n(last[1])}">${[...open, ...close].join('')}</linearGradient>`);
  };
  grad('ai', '--art-ink', '--art-ink'); grad('ae', '--art-empty', '--art-empty');
  grad('ab', r.tone === 'in' || r.tone === 'tip' ? '--art-violet' : '--art-blue', r.tone === 'out' || r.tone === 'tip' ? '--art-violet' : '--art-blue');
  const paint = r.edges.map((e) => {
    const d = path(e.pts), w = e.w * S;
    ink.push(`<path d="${d}" stroke="url(#ai${ri})" stroke-width="${n(w + 2 * WALL)}"/>`);
    bed.push(`<path d="${d}" stroke="url(#ae${ri})" stroke-width="${n(w)}"/>`);
    lumen.push(`<path d="${d}" stroke-width="${n(w - 0.5)}"/>`);
    // (wider than the lumen, under the wall layer: a turned window can land a pixel off, and no pale line may show along a side)
    return `<path d="${d}" stroke="url(#ab${ri})" stroke-width="${n(w + WALL)}"/>`;
  }).join('');
  const l = lines[ri], whole = l.at(-1).s, cut = cuts(l);
  cut.slice(1).forEach((j, k) => {
    const part = l.slice(cut[k], j + 1), from = part[0], to = part.at(-1);
    // (the window is turned to lie along the part; `u` runs along it and `v` across)
    const t = Math.atan2(to.p[1] - from.p[1], to.p[0] - from.p[0]), c = Math.cos(t), sn = Math.sin(t);
    const u = part.map((q) => q.p[0] * c + q.p[1] * sn), v = part.map((q) => q.p[1] * c - q.p[0] * sn), m = Math.max(...part.map((q) => q.w)) / 2 + 1;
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
  ...['liver', 'spleen'].map((o) => `<path class="boot-${o}" fill="url(#art-${o})" d="${path(organs[o], true)}"/>`),
  '<g fill="none" stroke-linecap="round"><g id="art-walls">', ...ink, '</g>', ...bed, '</g></svg>',
  ...blood.map((p) => p.html),
  // (the walls again, over the blood, with every lumen cut out; off until the fill starts, so the first paint stays the launch picture)
  `<svg class="boot-wall" viewBox="0 0 ${W} ${H}"><mask id="art-cut" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/>`,
  '<g fill="none" stroke="#000" stroke-linecap="round">', ...lumen, '</g></mask><g fill="none" stroke-linecap="round" mask="url(#art-cut)"><use href="#art-walls"/></g></svg>',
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
