// @ts-check
// env: S, model ({ hide, P2 }), cssv(name, fallback) -> a token's text or null, rgb(text | [r,g,b]) -> [r, g, b] in 0..1, pressureColor(P) -> [r, g, b].
// `bump()` says the tokens changed (a new look): the next `palette(dark)` reads them all again.

/** @typedef {number[]} Rgb */
/** @typedef {(name: string, fallback?: string) => string} CssVar */
/** @typedef {{ S: { prot?: number }; model: { hide: boolean; P2: number }; cssv: CssVar; rgb: (c: string | Rgb) => Rgb; pressureColor: (P: number) => Rgb }} PaletteEnv */
/** @typedef {'cBg' | 'cShade' | 'cLumen' | 'cLymph' | 'cCell' | 'cUnder' | 'uI0' | 'uI1' | 'uF0' | 'uF1' | 'uEnd' | 'uWedge' | 'uRev' | 'uDet'} Kept */
/** @typedef {'cNuc' | 'cCol' | 'cBm' | 'cBile' | 'cEndo' | 'cEndoS' | 'cEndoE' | 'cEndoN' | 'cHscQ' | 'cHscA' | 'cHscN' | 'cKup' | 'cKupN'} Read */
/** @typedef {'cKupE' | 'cRbc' | 'cEndF' | 'cEndE' | 'cAlb' | 'cAlbE' | 'cWedge' | 'uEndA'} ReadToo */
/** @typedef {Record<Kept, Rgb> & Record<Read | ReadToo, Rgb | null> & Record<'aBm' | 'uShim' | 'uStreak' | 'uDark', number>} Pal */

export function createPalette(/** @type {PaletteEnv} */ env) {
  const { S, model, cssv, rgb, pressureColor } = env;
  const lerp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => a + (b - a) * t;
  let cssEpoch = 0, cssMiss = false;
  function blendRgb(/** @type {Rgb} */ dst, /** @type {Rgb} */ a, /** @type {Rgb} */ b, /** @type {number} */ t) { for (let i = 0; i < 3; i++) dst[i] = lerp(a[i], b[i], t); return dst; }
  function copyRgb(/** @type {Rgb} */ dst, /** @type {Rgb} */ a) { dst[0] = a[0]; dst[1] = a[1]; dst[2] = a[2]; return dst; }
  const rgb3 = () => [0, 0, 0];
  const PAL = /** @type {Pal} */ ({
    cBg: rgb3(), cShade: rgb3(), cLumen: rgb3(), cLymph: rgb3(), cCell: rgb3(), cUnder: rgb3(), cNuc: null, cCol: null, cBm: null, aBm: 0,
    cBile: null, cEndo: null, cEndoS: null, cEndoE: null, cEndoN: null, cHscQ: null, cHscA: null, cHscN: null, cKup: null, cKupN: null, cKupE: null,
    cRbc: null, cEndF: null, cEndE: null, cAlb: null, cAlbE: null, uShim: 0, uStreak: 0, uDark: 0,
    // (the camera and the reveal, written in place each frame)
    uI0: rgb3(), uI1: rgb3(), uF0: rgb3(), uF1: rgb3(), uEnd: [0, 0, 0, 0], uWedge: [0, 0, 0, 0], cWedge: null, uRev: [0, 0, 0, 0], uDet: [0, 0], uEndA: null,
  });
  const LY = /** @type {{ lo: Rgb | null; mid: Rgb | null; hi: Rgb | null; bg: Rgb | null }} */ ({ lo: null, mid: null, hi: null, bg: null });
  let palDark = /** @type {boolean | null} */ (null), palEpoch = -1;
  function palette(/** @type {boolean} */ dark) {
    const m = model, U = PAL;
    if (palDark !== dark || palEpoch !== cssEpoch) {
      palDark = dark; palEpoch = cssEpoch;
      const bg = rgb(cssv('--stage-bg', cssv('--bg')));
      LY.bg = bg; LY.lo = rgb(cssv('--sv-gl-lymph-lo')); LY.mid = rgb(cssv('--sv-gl-lymph-mid')); LY.hi = rgb(cssv('--sv-gl-lymph-hi'));
      const gap = rgb(cssv('--og-liver-2'));
      const cell = copyRgb(TCELL, rgb(cssv('--og-liver-1')));
      if (dark) blendRgb(cell, gap, cell, 0.5);
      // The hepatocytes keep the lobule's colours; on a light page the clefts between them are drawn deeper, so each cell reads.
      const under = blendRgb(TUNDER, bg, gap, dark ? 0.55 : 0.5);
      copyRgb(U.cBg, bg);
      if (dark) copyRgb(U.cShade, bg); else blendRgb(U.cShade, bg, rgb(cssv('--sv-gl-shade')), 0.9);
      blendRgb(U.cCell, under, cell, dark ? 0.85 : 0.94);
      if (dark) copyRgb(U.cUnder, under); else blendRgb(U.cUnder, bg, gap, 0.8);
      U.cNuc = rgb(cssv('--sv-gl-nucleus'));
      U.cCol = rgb(cssv('--collagen')); U.cBm = rgb(cssv('--sv-gl-basement')); U.aBm = dark ? 0.6 : 0.8;
      U.cBile = rgb(cssv('--sv-gl-bile'));
      U.cEndo = rgb(cssv('--sv-gl-endothelium')); U.cEndoS = rgb(cssv('--sv-gl-endo-sheet')); U.cEndoE = rgb(cssv('--sv-gl-endo-edge')); U.cEndoN = rgb(cssv('--sv-gl-endo-nucleus'));
      U.cHscQ = rgb(cssv('--sv-gl-hsc-quiet')); U.cHscA = rgb(cssv('--sv-gl-hsc-active')); U.cHscN = rgb(cssv('--sv-gl-hsc-nucleus'));
      U.cKup = rgb(cssv('--sv-gl-kupffer')); U.cKupN = rgb(cssv('--sv-gl-kupffer-nucleus')); U.cKupE = rgb(cssv('--sv-gl-kupffer-edge'));
      U.cRbc = rgb(cssv('--sv-gl-rbc'));
      // The end arrows are inked as their labels: the text's colour inside the labels' halo.
      U.cEndF = rgb(cssv('--text')); U.cEndE = rgb(cssv('--label-halo'));
      U.cWedge = rgb(cssv('--tr-wedge'));
      U.cAlb = rgb(cssv('--sv-gl-albumin')); U.cAlbE = rgb(cssv('--sv-gl-albumin-edge'));
      U.uShim = dark ? 0.3 : 0.5; U.uStreak = dark ? 0.3 : 0.85; U.uDark = dark ? 1 : 0;
      if (cssMiss) palEpoch = -1;   // (a value not read yet: made again once it is)
    }
    // Pressure only: this view has no other lens.
    copyRgb(U.cLumen, rgb(m.hide ? cssv('--sv-lumen-hidden') : pressureColor(m.P2)));
    // Lymph: clear and faintly green, deeper with more protein (as the lobule's lymphatics).
    const pr = S.prot ?? 1;
    if (pr < 0.45) blendRgb(LYMPH, /** @type {Rgb} */ (LY.lo), /** @type {Rgb} */ (LY.mid), pr / 0.45);
    else blendRgb(LYMPH, /** @type {Rgb} */ (LY.mid), /** @type {Rgb} */ (LY.hi), (pr - 0.45) / 0.55);
    if (dark) blendRgb(U.cLymph, /** @type {Rgb} */ (LY.bg), LYMPH, 0.34); else copyRgb(U.cLymph, LYMPH);
    return U;
  }
  const LYMPH = [0, 0, 0], TCELL = [0, 0, 0], TUNDER = [0, 0, 0];
  return { palette, PAL, bump() { cssEpoch++; } };
}
