// What the Kidney screens work out from the view for their slots (the Sodium bar's labels, the Blood picture's heights, the Fluid split's names), once per view.
// The geometry is the card's own (round 18 C2, round 19 pick B); it left the pane's render so a number can change with no render.
import { BLOOD_NORMAL, WORDS, type KidneyView, type NaPart, type Reading } from './model.ts';
import { measure } from '../../charts/measure.ts';
import { placeRow } from './place-row.ts';
import { kidneySvg, kidneyVesselsSvg } from './kidney-figure.ts';

/** The Sodium bar's labels are placed for the narrowest screen they meet, the iPhone 18 Pro's (a wider screen only spreads them): the bar's width there, px (its 386 px sheet less the pane's
 *  and the screen's sides, round 19); words measured in Inter at the card's phone sizes (charts/measure.ts): names 13, numbers 20 (18 in a narrow part), the foot's words 15. */
export const NA_W = 322;
export const NA = { name: 13, num: 20, narrow: 18, lab: 15 } as const;
export const NA_ORDER: NaPart[] = ['other', 'own', 'diu', 'kept'];
export const NA_NAME: Record<NaPart, string> = { other: WORDS.nonUrinary, own: WORDS.kidney, diu: WORDS.diuretic, kept: WORDS.retained };
export const NO_READING: Reading = { n: '', unit: '', range: '', dir: 0 };

const once = <T>(f: (v: KidneyView) => T): ((v: KidneyView) => T) => {
  const seen = new WeakMap<KidneyView, T>();
  return (v) => { let r = seen.get(v); if (r === undefined) { r = f(v); seen.set(v, r); } return r; };
};

export interface NaDerived {
  ends: { other: number; own: number; diu: number }; fit: Record<NaPart, 'two' | 'num' | 'none'>
  under: Partial<Record<NaPart, { word: string; x: number }>>; footAt: 'urine' | 'names' | 'own'
}
/** The Sodium screen's own working: which parts name themselves inside, the names under the bar (placed so none lies over the one before), and where the foot stands. */
export const naOf = once((v: KidneyView): NaDerived => {
  const n = v.na, P = n.parts;
  const ends = { other: P.other.x + P.other.w, own: P.own.x + P.own.w, diu: P.diu.x + P.diu.w };
  const fitOf = (id: NaPart): 'two' | 'num' | 'none' => {
    const px = P[id].w * NA_W;
    const name = measure(NA_NAME[id], NA.name, 500), num = measure(String(P[id].v), NA.num, 600), narrow = measure(String(P[id].v), NA.narrow, 600);
    return P[id].v <= 0 ? 'none' : px >= Math.max(name, num) + 18 ? 'two' : px >= narrow + 14 ? 'num' : 'none';
  };
  const fit = { other: fitOf('other'), own: fitOf('own'), diu: fitOf('diu'), kept: fitOf('kept') };
  // the names under the bar: each narrow part's, at its left edge, kept in the bar's width (placeRow; placed in px on the Pro's bar, then as its share)
  const named = NA_ORDER.filter((id) => P[id].v > 0 && fit[id] !== 'two').map((id) => {
    const word = `${NA_NAME[id].toLowerCase()}${fit[id] === 'none' ? ` ${P[id].v}` : ''}`;
    return { id, word, x: P[id].x, w: measure(word, NA.name, 500) };
  });
  const at = placeRow(named, NA_W, 12), under: NaDerived['under'] = {};
  named.forEach((u, i) => { under[u.id] = { word: u.word, x: at[i]! }; });
  const last = named.length ? at[named.length - 1]! * NA_W + named[named.length - 1]!.w : 0;
  // the foot at the right (round 19): on the urine sodium's line where both fit, else on the names' line, else under the urine sodium; it glides between them (kidney.css data-at)
  const uEnd = n.urine.x * NA_W + measure(WORDS.urineNa, NA.lab, 500) + 4 + measure(v.una, NA.num, 600), fW = NA_W - measure(n.foot, NA.lab, n.warm ? 600 : 500);
  return { ends, fit, under, footAt: uEnd + 14 <= fW ? 'urine' : last + 16 <= fW ? 'names' : 'own' };
});

/** The Blood picture (round 19 pick B, 9 Dec 2026: "the gap is the perfusion"): px units, no viewBox. The kidney hangs from the right edge at x 100%;
 *  the artery and vein come in from the left at their pressures on one mmHg scale and bend into the hilum, so the gap is the artery less the vein. */
export const BP = (() => {
  const h = 216, sc = 1, X = -100 * sc - 10, Y = (h - 160 * sc) / 2, A = 70, V = 90;
  // the scale: 0 mmHg 46 px over the picture's foot, 1.3 px a mmHg (100 mmHg 40 px under its top; the highest artery the engine gives, 94, still clears the title line)
  const y0 = h - 46, k = 1.3, x1 = X + 22 * sc + 1, bend = 46;
  return { h, sc, X, Y, A, V, ay: Y + A * sc, vy: Y + V * sc, y0, k, x1, xb: x1 - bend, bend };
})();
export const BLOOD_FIG = kidneySvg(BP.X, BP.Y, BP.sc, 'kd-kidb', true) + kidneyVesselsSvg(BP.X, BP.Y, BP.sc, BP.A, BP.V, true);
/** A pressure's height in the picture, mmHg to px (kept between 0 and 100 mmHg). */
export const atMmHg = (p: number): number => BP.y0 - Math.max(0, Math.min(100, p)) * BP.k;
export const MAP_FLOOR = atMmHg(BLOOD_NORMAL.mapMin);
export const MAP_LEADER = 106;
export const MAP_LABEL_Y = 11;
export const READING_X = 24;
/** The width of a picture reading's number and unit at the phone's sizes (the answer 32, units 13), for the name set beside it. */
export const heroW = (r: Reading): number => measure(r.n, 32, 600) + (r.dir ? measure('↑', 32, 600) + 1 : 0) + (r.unit ? 6 + measure(r.unit, 13, 500) : 0);

/** Reserve the guide through every pulse. Both perfusion layouts share an anchor so their crossfade also stays below the line. */
export function bloodPositions(artery: number, vein: number) {
  const yA = atMmHg(artery), yV = atMmHg(vein);
  // The stacked words extend 22 px above and 29 below their anchor. Leave 4 px at the guide and clear both vessels' casings.
  const top = Math.max(MAP_FLOOR + 26, yA + 29);
  const stacked = top <= yV - 37;
  const ideal = (yA + yV) / 2;
  const mid = stacked ? Math.max(top, Math.min(ideal, yV - 37)) : Math.max(MAP_FLOOR + 26, Math.min(yV - 27, Math.max(yA + 26, ideal)));
  const artAt = Math.min(yA, MAP_FLOOR);
  const veinAt = Math.min(BP.h - 52, Math.max(yV, mid + 22));
  return { yA, yV, mid, stacked, artAt, veinAt };
}

export const bloodOf = once((v: KidneyView) => {
  const b = v.blood;
  return { iapN: b?.iapN ?? 5, ...bloodPositions(b ? Number(b.art.n) : 90, b ? Number(b.vein.n) : 8) };
});

export interface SplitPart { name: string; n: string; i: number; x: number; nx: number; end: number }
/** The split of the volume above dry weight (round 19 pick B), placed for the iPhone 18 Pro's screen as the Sodium bar is: each part's name over its number, under its own part, left to
 *  right, never over the one before nor past the bar's end (placeRow). Under 0.05 L above dry weight there is nothing to split: the bar stands empty and the names stand at its thirds. */
export const splitOf = once((v: KidneyView): SplitPart[] => {
  const tot = v.dryParts.reduce((a, p) => a + p.v, 0), some = tot > 0.05;
  let at = 0;
  const shares = v.dryParts.map((p, i) => { if (!some) return { x: i / 3, w: 0 }; const x = at; at += p.v / tot; return { x, w: p.v / tot }; });
  const lefts = placeRow(v.dryParts.map((p, i) => ({ x: shares[i]!.x, w: Math.max(measure(p.name, NA.name, 500), measure(p.n, NA.num, 600)) })), NA_W, 14);
  return v.dryParts.map((p, i) => ({ name: p.name, n: p.n, i, x: shares[i]!.x, nx: lefts[i]!, end: some ? Math.min(1, shares[i]!.x + shares[i]!.w) : 0 }));
});
