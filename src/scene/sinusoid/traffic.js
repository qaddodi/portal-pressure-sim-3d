// @ts-check
// env: S (the state, eased: lum, pinch, col, por, v, filt ...), geo ({ xs, xk, pores: [up, down] }), VW ({ vis: [from, to] µm }), model ({ lyProt }), UM, rng, clamp, lerp, smooth, poreOpenness.

/** @typedef {import('./layout.ts').Pore} Pore */
/** @typedef {(x: number) => number} Along */
/** @typedef {{ kind: string; side: number; x: number; t: number; y: number; ph: number }} Mover */
/** @typedef {{ S: { lum: number; pinch: number; col: number }; geo: { xs: number }; UM: { lum: number; disse: number; endo: number } }} GeomEnv */
/** @typedef {{ lum: number; por: number; v: number; filt: number }} TrafficState */
/** @typedef {{ S: TrafficState; geo: { pores: readonly (readonly Pore[])[] }; VW: { vis: readonly number[] }; model: { lyProt: number } }} TrafficData */
/** @typedef {{ rng: (seed: number) => () => number; clamp: (x: number, a: number, b: number) => number; lerp: (a: number, b: number, t: number) => number }} TrafficMath */
/** @typedef {{ smooth: (a: number, b: number, x: number) => number; poreOpenness: (th: number, por: number) => number; halfW: Along; wallIn: Along; hepIn: Along }} TrafficShape */
/** @typedef {TrafficData & TrafficMath & TrafficShape & { poreShut?: Along; along?: Along }} TrafficEnv */

export function createGeom(/** @type {GeomEnv} */ env) {
  const { S, geo, UM } = env;
  const halfW = (/** @type {number} */ x) => UM.lum * S.lum * (1 - S.pinch * Math.exp(-(((x - geo.xs) / 11) ** 2))) + 0.15 * Math.sin(x * 0.11 + 1.3);
  const disseW = (/** @type {number} */ x) => UM.disse * (1 + 0.25 * S.col) + 0.2 * Math.sin(x * 0.07);
  const wallIn = (/** @type {number} */ x) => halfW(x) + UM.endo;            // Disse's lumen side (under the endothelium)
  const hepIn = (/** @type {number} */ x) => wallIn(x) + disseW(x);          // the hepatocytes' face on Disse
  return { halfW, disseW, wallIn, hepIn };
}

export function createTraffic(/** @type {TrafficEnv} */ env) {
  const { S, geo, VW, model, rng, clamp, lerp, smooth, poreOpenness, halfW, wallIn, hepIn } = env;
  const shut = env.poreShut ?? (() => 0), along = env.along ?? ((/** @type {number} */ s) => s);   // (the inlet's venule has no fenestrae, and the stream speeds through its narrowing: inlet.ts)
  // ── What moves ──
  // The blood: the shader's shimmer, at the flow. Albumin rides in it (amber dots), each at
  // its lane's speed (parabolic: fastest in the middle). Plasma crosses the wall into Disse: its water
  // wherever it can (not drawn), albumin only through open fenestrae; at a closed wall albumin is turned back.
  // In Disse the lymph runs back toward the portal triad, carrying what crossed.
  let flowX = 0, lymX = 0, spawnAcc = 0, bounceAcc = 0;
  // movers: { kind: 'a' albumin | 'b' albumin turned back, side, x, y (depth in Disse, 0…1), t, ph }
  const albs = /** @type {{ u: number; y: number; ph: number }[]} */ ([]), movers = /** @type {Mover[]} */ ([]);
  const rnd = rng(17);
  { const R = rng(23); for (let i = 0; i < 150; i++) albs.push({ u: R(), y: R() * 1.9 - 0.95, ph: R() * Math.PI * 2 }); }
  const poreW = (/** @type {Pore} */ p) => p.w * poreOpenness(p.th, S.por) * (1 - shut(p.x));
  const WTS = /** @type {number[]} */ ([]);   // (each pore's weight, kept; it grows to the most pores once)
  function pickPore(/** @type {number} */ side, /** @type {boolean} */ albumin) {
    const pores = geo.pores[side < 0 ? 0 : 1];
    let tot = 0;
    const wts = WTS;
    for (let i = 0; i < pores.length; i++) {
      const p = pores[i];
      const w = p.x > VW.vis[0] && p.x < VW.vis[1] ? poreW(p) : 0, k = albumin ? (w > 0.22 ? w * w : 0) : w > 0.02 ? w + 0.06 : 0;
      wts[i] = k; tot += k;
    }
    if (tot <= 0) return null;
    let r = rnd() * tot;
    for (let i = 0; i < pores.length; i++) { r -= wts[i]; if (r <= 0 && wts[i] > 0) return pores[i]; }
    return null;
  }
  function stepMovers(/** @type {number} */ dt) {
    const span = VW.vis[1] - VW.vis[0], vB = S.v * 24, vL = -(1.5 + 4.5 * Math.min(S.filt, 4));   // µm/s: blood, and lymph (back toward the portal triad)
    flowX += vB * dt; lymX += vL * dt;
    // Filtration: crossings per second over this stretch of both walls, rising with the lymph; the share of albumin among
    // them is the lymph's protein (what the dots in Disse show is its concentration, not its amount).
    const rate = 0.07 * span * Math.sqrt(S.filt), pA = 0.5 * clamp((model.lyProt - 0.3) / 0.62, 0, 1) ** 2;
    spawnAcc += rate * dt;
    while (spawnAcc >= 1) {
      spawnAcc -= 1;
      if (movers.length > 900) continue;
      if (rnd() >= pA) continue;   // water: it crosses too, but only the albumin is drawn
      const side = rnd() < 0.5 ? -1 : 1, p = pickPore(side, true);
      if (!p) { bounceAcc += 1; continue; }   // nowhere for it to go: it is turned back
      addMover('a', side, p.x, 0.15 + 0.7 * rnd(), rnd() * Math.PI * 2);
    }
    // Albumin turned back at a sealed wall: it comes up to the lining and goes back into the stream.
    bounceAcc += 0.1 * span * (1 - S.por) * dt;
    while (bounceAcc >= 1) {
      bounceAcc -= 1;
      if (movers.length > 900) continue;
      addMover('b', rnd() < 0.5 ? -1 : 1, lerp(VW.vis[0] + 4, VW.vis[1] - 4, rnd()), 0, 0);
    }
    // (Each one steps, and those done leave: the others close up in order, the objects go back to the pool.)
    let w = 0;
    for (let i = 0; i < movers.length; i++) {
      const q = movers[i];
      q.t += dt;
      let gone;
      if (q.kind === 'b') { q.x += vB * 0.6 * dt; gone = q.t > BT; }
      else {
        // Through the wall (0.5 s, carried a little by the blood), then along Disse with the lymph.
        if (q.t < 0.5) q.x += vB * 0.25 * dt; else q.x += vL * (0.85 + 0.3 * Math.sin(q.ph)) * dt;
        gone = q.x < VW.vis[0] - 4 || q.x > VW.vis[1] + 4;
      }
      if (gone) movPool.push(q); else movers[w++] = q;
    }
    movers.length = w;
  }
  const movPool = /** @type {Mover[]} */ ([]);
  function addMover(/** @type {string} */ kind, /** @type {number} */ side, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ ph) {
    const q = movPool.pop() || { kind: 'a', side: 1, x: 0, t: 0, y: 0, ph: 0 };
    q.kind = kind; q.side = side; q.x = x; q.t = 0; q.y = y; q.ph = ph;
    movers.push(q);
  }
  // The sprites for this frame: (x, y, radius, alpha, kind) — 0 albumin, 2 the flash at a sealed wall.
  const pts = new Float32Array(1400 * 5);
  const BT = 1.6;   // how long an albumin turned back at a sealed wall is shown (s)
  let albN = -1, spriteDt = 0;
  let spN = 0;
  function put(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r, /** @type {number} */ a, /** @type {number} */ k) {
    if (spN >= 1400 || a <= 0.01) return;
    const o = spN * 5; pts[o] = x; pts[o + 1] = y; pts[o + 2] = r; pts[o + 3] = a; pts[o + 4] = k; spN++;
  }
  function sprites() {
    spN = 0;
    const [v0, v1] = VW.vis, span = v1 - v0 + 8;
    // How many ride in the stream follows the stretch shown; the count eases, so a dot fades in or out rather than popping.
    const nT = albs.length * clamp(span / 300, 0.15, 1);
    albN = albN < 0 ? nT : albN + (nT - albN) * Math.min(1, spriteDt / 0.8);
    const nA = Math.min(albs.length, Math.ceil(albN));
    for (let i = 0; i < nA; i++) {
      const a = albs[i], sp = 1.5 * (1 - a.y * a.y) + 0.08, x = along(v0 - 4 + ((((a.u * span + flowX * sp) % span) + span) % span));
      const y = clamp(a.y + 0.05 * Math.sin(flowX * 0.05 + a.ph), -0.96, 0.96) * (halfW(x) - 0.5);
      put(x, y, 0.36, clamp(albN - i, 0, 1), 0);
    }
    for (const q of movers) {
      if (q.kind === 'b') {
        // Up to the lining and back: an albumin dot with a small flash where it meets the sealed wall.
        // (It comes out of the stream and goes back into it, fading in and out there: never appearing or vanishing at once.)
        const u = Math.sin(Math.PI * clamp(q.t / BT, 0, 1)), y = q.side * lerp(halfW(q.x) - 2.6, halfW(q.x) - 0.45, u);
        const fa = smooth(0, 0.45, q.t) * smooth(BT, BT - 0.45, q.t);
        if (u > 0.8) put(q.x, y, 1.1, (u - 0.8) * 5 * fa, 2);   // (the glow under the dot)
        put(q.x, y, 0.38, fa, 0);
        continue;
      }
      const tIn = clamp(q.t / 0.5, 0, 1), e = tIn * tIn * (3 - 2 * tIn);
      const y = q.side * lerp(halfW(q.x) - 1.6, lerp(wallIn(q.x), hepIn(q.x), q.y), e) + q.side * 0.15 * Math.sin(q.t * 2 + q.ph);
      const al = smooth(-0.15, 0.45, q.t) * clamp((q.x - v0) / 6, 0, 1);   // (out of the stream, fading in: never appearing at once)
      put(q.x, y, 0.38, al, 0);
    }
    return spN;
  }

  return { stepMovers, sprites, pts, get flowX() { return flowX; }, get lymX() { return lymX; }, setDt(/** @type {number} */ v) { spriteDt = v; } };
}
