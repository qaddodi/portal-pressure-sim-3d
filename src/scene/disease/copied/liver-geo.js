// Copied from the 2D app at b3058ef3 (src/ui/liver-geo.js). Kept here since 28 Nov 2026: edit this file directly.
// The liver's surface: its outline sampled from the artwork and the sites of the regenerative nodules. Both follow
// from the artwork alone, so they are computed ahead (scripts/liver-geo.mjs writes liver-geo-data.js) rather than on
// every load, which spent most of a second (several on a phone) before the figure appeared. If the outline in
// anatomy.js changes, its hash no longer matches and the stage computes them live until the data is regenerated.

// A seeded random stream, so the surface is the same on every load.
export const seeded = (seed) => () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };   // alloc-rare: geometry made once: called by the stage's sampleLiver only while the liver's base is not yet built (morphLiver: if (!baseLiver)), the result kept; the stored geometry (liver-geo-data.js) replaces nodularSites


// Spacing of the grid the sites are bucketed in.
const G = 13;
// The nodules' size (organ picks, 20 Oct: "a little bit larger cells"): every site's spacing scaled by it. Changing it
// changes the sites: run scripts/liver-geo.mjs again. (1.4 on the picked liver; 1.29 on his smaller outline, so it keeps about as many.)
export const NODULE_SIZE = 1.29;
// Regenerative nodules as a packing of irregular polygons (a Voronoi diagram of dart-thrown
// sites, each with its own random spacing, so nodule sizes mix evenly over the whole
// liver). These are the sites, [[x, y]], inside (or just outside) the outline.
export function nodularSites(outline) {
  // Even-odd test, with the outline's edges bucketed into horizontal bands so each test walks only
  // the few edges that span its row (the same edges and arithmetic as a full walk, so the same answer).
  // A full walk per test froze the first load for seconds.
  const BAND = 4, bands = new Map();   // alloc-rare: geometry made once: called by the stage's sampleLiver only while the liver's base is not yet built (morphLiver: if (!baseLiver)), the result kept; the stored geometry (liver-geo-data.js) replaces nodularSites
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const yi = outline[i][1], yj = outline[j][1];
    for (let b = Math.floor(Math.min(yi, yj) / BAND), e = Math.floor(Math.max(yi, yj) / BAND); b <= e; b++) {
      if (bands.has(b)) bands.get(b).push(i, j); else bands.set(b, [i, j]);   // alloc-rare: geometry made once: called by the stage's sampleLiver only while the liver's base is not yet built (morphLiver: if (!baseLiver)), the result kept; the stored geometry (liver-geo-data.js) replaces nodularSites
    }
  }
  const r = seeded(53), inside = (x, y) => {   // alloc-rare: geometry made once: called by the stage's sampleLiver only while the liver's base is not yet built (morphLiver: if (!baseLiver)), the result kept; the stored geometry (liver-geo-data.js) replaces nodularSites
    let w = false;
    const es = bands.get(Math.floor(y / BAND));
    if (!es) return false;
    for (let k = 0; k < es.length; k += 2) {
      const [xi, yi] = outline[es[k]], [xj, yj] = outline[es[k + 1]];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) w = !w;
    }
    return w;
  };
  const near = (x, y) => inside(x, y) || inside(x + 10, y) || inside(x - 10, y) || inside(x, y + 10) || inside(x, y - 10);   // alloc-rare: geometry made once: called by the stage's sampleLiver only while the liver's base is not yet built (morphLiver: if (!baseLiver)), the result kept; the stored geometry (liver-geo-data.js) replaces nodularSites
  // Dart throwing, with a grid of accepted sites so each try checks only its neighbours.
  const sites = [], grid = new Map();   // alloc-rare: geometry made once: called by the stage's sampleLiver only while the liver's base is not yet built (morphLiver: if (!baseLiver)), the result kept; the stored geometry (liver-geo-data.js) replaces nodularSites
  for (let k = 0; k < 160000 && sites.length < 4600; k++) {
    const x = 290 + 620 * r(), y = 150 + 390 * r(), d = (5 + 4.5 * r()) * NODULE_SIZE;
    const gx = Math.floor(x / G), gy = Math.floor(y / G);
    let ok = true;
    for (let i = -1; i <= 1 && ok; i++) for (let j = -1; j <= 1 && ok; j++) {
      for (const [sx, sy, sd] of grid.get((gx + i) * 1000 + gy + j) || []) if (Math.hypot(sx - x, sy - y) <= (d + sd) / 2) { ok = false; break; }   // alloc-rare: geometry made once: called by the stage's sampleLiver only while the liver's base is not yet built (morphLiver: if (!baseLiver)), the result kept; the stored geometry (liver-geo-data.js) replaces nodularSites
    }
    if (!ok || !near(x, y)) continue;
    const site = [x, y, d], key = gx * 1000 + gy;   // alloc-rare: geometry made once: called by the stage's sampleLiver only while the liver's base is not yet built (morphLiver: if (!baseLiver)), the result kept; the stored geometry (liver-geo-data.js) replaces nodularSites
    sites.push(site);
    if (grid.has(key)) grid.get(key).push(site); else grid.set(key, [site]);   // alloc-rare: geometry made once: called by the stage's sampleLiver only while the liver's base is not yet built (morphLiver: if (!baseLiver)), the result kept; the stored geometry (liver-geo-data.js) replaces nodularSites
  }
  return sites.map(([x, y]) => [x, y]);   // alloc-rare: geometry made once: called by the stage's sampleLiver only while the liver's base is not yet built (morphLiver: if (!baseLiver)), the result kept; the stored geometry (liver-geo-data.js) replaces nodularSites
}

