// Shared by the chart tests: a context for any look and width, and the checks every chart frame must pass.
import assert from 'node:assert/strict';
import { LOOK_IDS, type LookId } from '../src/looks/looks.ts';
import { paletteOf } from '../src/ui/charts/palette.ts';
import { chartType } from '../src/ui/charts/type.ts';
import { tessellate, meshBounds } from '../src/ui/charts/geometry.ts';
import { contrast } from '../src/ui/charts/colour.ts';
import type { ChartCtx } from '../src/ui/charts/Chart.tsx';
import type { Frame, TextShape } from '../src/ui/charts/scene.ts';

export const ctxOf = (look: LookId, w = 330, device: 'desktop' | 'phone-portrait' | 'phone-landscape' | 'tablet-portrait' = 'desktop'): ChartCtx => ({ w, pal: paletteOf(look), type: chartType(device), look });
export const eachLook = (fn: (look: LookId) => void) => { for (const l of LOOK_IDS) fn(l); };

/** The big filled rectangles of a frame with square corners, that no rounded clip holds: on paper a grey slab with sharp corners (his rule, 13 Dec: no sharp-cornered rectangle in a figure,
 *  rounded or faded; Ascites Fig. 17, 17 Dec review). A rule line, a bar, a tube's end or one strip of a fade is under `minW` x `minH` px and not counted (a slab is a tinted area); a rect that is clipped by a plot's rounded `clip` is; a zone background marked `square` is his plain rectangle (18 Dec). */
export function squareSlabs(f: Frame, minW = 48, minH = 24): string[] {
  const out: string[] = [];
  let rounded = false;
  for (const s of f.shapes) {
    if (s.k === 'clip') rounded = !!s.r && s.r >= 3;
    else if (s.k === 'unclip') rounded = false;
    else if (s.k === 'rect' && s.fill && s.fill[3] > 0.02 && s.w >= minW && s.h >= minH && !s.square && !(s.r && s.r >= 3) && !rounded) out.push(`${Math.round(s.w)}x${Math.round(s.h)} at ${Math.round(s.x)},${Math.round(s.y)}`);
  }
  return out;
}

/** Every frame: words at least 12 px, nothing drawn outside the box (beyond a pen's half width), every colour finite, and words that read on the card (4.5:1) unless they sit on a tint. */
export function judge(f: Frame, look: LookId, opts: { onCard?: boolean; slack?: number; tubes?: boolean } = {}) {
  const words = f.shapes.filter((s): s is TextShape => s.k === 'text');
  for (const t of words) {
    assert.ok(t.size >= 12, `${look}: "${t.s}" is ${t.size} px, under the 12 px floor`);
    assert.ok(Number.isFinite(t.x) && Number.isFinite(t.y), `${look}: "${t.s}" has no place`);
    if (opts.onCard !== false) {
      const c = contrast(t.color, paletteOf(look).tok('surface'));
      assert.ok(c >= 4.5, `${look}: "${t.s}" reads ${c.toFixed(2)}:1 on the card, under 4.5`);
    }
  }
  const m = tessellate(f);
  const b = meshBounds(m);
  if (b) {
    const s = opts.slack ?? 2;
    assert.ok(b.x0 >= -s && b.y0 >= -s && b.x1 <= f.w + s && b.y1 <= f.h + s, `${look}: drawn outside the box ${JSON.stringify(b)} vs ${f.w}×${f.h}`);
  }
  for (const v of m.verts) assert.ok(Number.isFinite(v), `${look}: a vertex is not a number`);
  // (`tubes`: a figure of veins drawn as rectangles (the TIPS card's two veins, faded at their outer ends): its tubes are not slabs)
  const slabs = opts.tubes ? [] : squareSlabs(f);
  assert.equal(slabs.length, 0, `${look}: a filled rectangle with square corners (${slabs.join('; ')}): round it with the plot's clip (plotR) or give it a radius`);
  return { words, mesh: m };
}

/** The engine's own metrics, node pressures and fingerprint for a patient with the left, right, all or no hepatic vein shut at its ostium (the EUS-PPG's cases, audit H3). `reopen` shuts the left vein
 *  and opens it again (a thrombus set to 0 and the same vein back). Each call builds an engine, about 300 ms. */
export async function eusCase(which: 'normal' | 'left' | 'right' | 'all' | 'budd-chiari' | 'reopened'): Promise<{ m: any; P: ArrayLike<number>; fp: any }> {
  const { PRESETS, defaultParams } = await import('../src/engine/hales/portal/scenario.js');
  const { Engine } = await import('../src/engine/hales/portal/engine.js');
  const { computeMetrics } = await import('../src/engine/hales/portal/metrics.js');
  const { fingerprintOf } = await import('../src/engine/hales/portal/fingerprint.js');
  let p: any = defaultParams();
  const shut = (...v: string[]) => { for (const k of v) p.thrombus[`${k}_IVC`] = 1; };
  if (which === 'left') shut('LHV');
  else if (which === 'right') shut('RHV');
  else if (which === 'all') shut('RHV', 'MHV', 'LHV');
  else if (which === 'reopened') { shut('LHV'); p.thrombus.LHV_IVC = 0; }
  else if (which === 'budd-chiari') p = (PRESETS as any[]).find((x) => x.id === 'budd-chiari').apply(p);
  const e = new Engine({ params: p }), m = computeMetrics(e), P = e.Pf || e.P;
  return { m, P, fp: fingerprintOf(m, { P }) };
}
