// The pressures the lobule's and the sinusoid's names print, one source for both views. On a slide the names read the slide's own state (its fingerprint's node pressures,
// `fp.at.P`: the breath and beat averaged readings the slide's cards print), never the live frame, whose pressure pulses with every beat: the sinusoid read 22.6 on the figure and 22.1
// on its card (Lobule deck, slide 5.2, 23 Nov). Off a slide (free play) the live model stands, as before, and moves with the pulse and the treatments.
import { NODES } from '../../engine/hales/portal/topology.js';

const NI: Record<string, number> = Object.fromEntries((NODES as { id: string }[]).map((n, i) => [n.id, i]));
/** The nodes the three names stand on (model.ts LOBE: the portal venule, the sinusoids, the central vein). */
const AT = { P1: NI.RPV!, P2: NI.SIN_R!, P3: NI.CV_R!, P4: NI.RHV! } as const;

let slide: ArrayLike<number> | null = null, slideLymph: number | null = null;
/** The slide on screen gives its state's node pressures and its hepatic lymph, mL/min (null off a slide, or before its state is in). The lymph is one more reading the live frame moves with the breath
 *  (the belly's pressure swings it), so a label read it at its own instant: 1,280 mL/day on a Mac and 1,340 on an iPad, one slide and one patient (capture 9a029117, Two inflows 3). */
export function setSlidePressures(P: ArrayLike<number> | null, lymph: number | null = null): void { slide = P; slideLymph = lymph != null && Number.isFinite(lymph) ? lymph : null; }

let liveReads = false;
/** While the slide's cards follow the live model (ui/talk/slide-live.ts: a held strain, a slider mid-drag, a model that has drifted off the slide's state), the names read the live model too, as the
 *  tiles, the words and the callout do: one source per number (rule 11). Off again, the slide's own state is read. (7 Dec: the cards said WHVP 17.8 and sinusoids 18.2, the lobule 18.2 and 18.6.) */
export function setLiveReads(on: boolean): void { liveReads = on; }

/** The model the names read: the live one with its three pressures replaced by the slide's, when a slide's state is in. The same object when there is none. */
export function readModel<M extends { P1: number; P2: number; P3: number; P4?: number; lymph?: number }>(m: M | null | undefined): M | null | undefined {
  if (!m || liveReads) return m;
  const ly = slideLymph != null && m.lymph !== undefined ? { lymph: slideLymph } : null;
  if (!slide) return ly ? { ...m, ...ly } : m;
  const a = slide[AT.P1], b = slide[AT.P2], c = slide[AT.P3];
  if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(c)) return ly ? { ...m, ...ly } : m;
  // (the hepatic vein too, where the model has it: the central vein's drop under the Pressure drop lens is counted to it, lens-reading.ts)
  const d = slide[AT.P4], p4 = m.P4 !== undefined && Number.isFinite(d) ? { P4: d! } : null;
  return { ...m, P1: a!, P2: b!, P3: c!, ...p4, ...ly };
}
