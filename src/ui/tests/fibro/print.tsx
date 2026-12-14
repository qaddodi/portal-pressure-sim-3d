// The FibroScan's elastogram on paper (the lecture notes): the map the pane draws, at rest at the slide's own reading, as a picture the shared context drew ahead with the app's shader
// (print-gl.ts), its depth and time words, the fitted line and the reading over it as vector (the same fibroFrame the pane lays). With no picture (a device that cannot draw it) nothing prints.
import { Chart } from '../../charts/Chart.tsx';
import type { Frame } from '../../charts/scene.ts';
import { ORGAN, shearSpeed } from './copied/fibro-model.copied.js';
import { fix1 } from '../copied/num.copied.js';
import { fibroFrame, layoutOf, driftOf, MAP_RADIUS, type OrganId } from './model.ts';
import { elastogramPrint } from './print-gl.ts';
import { lcFirst } from '../../../engine/hales/portal/lc-first.js';

/** The map's height on a page: the pane's plot height at a card's width. */
const MAP_H = 200;
const STILL_T = 3;

export function fibroPaperFrame(organ: OrganId, kpa: number, w: number, pal: Parameters<typeof fibroFrame>[3]): Frame {
  const h = MAP_H, O = ORGAN[organ] as { lo?: number[]; hi?: number[]; widest: string };
  const frame = fibroFrame({ organ, txt: fix1(kpa), kpa, t: STILL_T }, w, h, pal, layoutOf(w, h, O.widest));
  const href = elastogramPrint(`${organ}|${fix1(kpa)}|${w}`, { args: { c: shearSpeed(driftOf(kpa, STILL_T)), t: STILL_T, lo: O.lo, hi: O.hi }, w, h });
  if (!href) return { ...frame, shapes: [] };
  return { ...frame, picture: { href, x: 0, y: 0, w, h, r: MAP_RADIUS } };
}

export function FibroPaperMap({ organ, kpa }: { organ: OrganId; kpa: number }) {
  return <Chart tag="fibro-paper" label={`${organ === 'liver' ? 'Liver' : 'Spleen'} elastogram`} glide={false} deps={[organ, kpa]} build={(c) => fibroPaperFrame(organ, kpa, c.w, c.pal)} />;
}

/** Whose a FibroScan map is, in the caption's words: the case the slide is (its title, where that is a statement rather than a question)
 *  and the zone of Baveno VIII's rule of five the reading falls in. */
export function whoseMap(slide: { title: string }, zone: string): { named: string; zone: string } {
  const title = slide.title.trim(), low = (w: string) => (/^[A-Z][a-z]/.test(w) ? lcFirst(w) : w);
  return { named: title && !/\?$/.test(title) ? `, ${low(title)}` : '', zone: zone ? `: the reading falls in the zone "${low(zone)}"` : '' };
}
