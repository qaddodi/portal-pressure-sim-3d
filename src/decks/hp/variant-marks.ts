// A slide's marks follow its compare buttons (capture 94f3447 item 7, Meso-Rex 10: under "Rex" the figure still named the distal splenorenal shunt, its words pointing at a dot in empty space,
// and the bypass the button opened had no name). A mark is the slide's own words for a vessel; a button that puts the model in another state can close the shunt a mark names, or open one the
// slide never marks. Under a pressed button, against the slide's own state: a mark whose every vessel is a shunt the button closed goes, and a shunt the button opened is named by its own name
// (topology EDGES `label`; a stent by its own stent label) in the same kind as the mark it replaces. The slide's own state keeps its marks as written (a mark may name a stent before it is
// placed). Pure: figure-link.ts applies it before figurePlan; tests/variant-marks.test.ts presses every compare button of every talk.
import { EDGES, deviceInPlace, isCoveredStent } from '../../engine/hales/portal/topology.js';

type Params = Record<string, unknown>;
type Mark = Record<string, unknown> & { edges?: unknown; kind?: unknown };
interface Edge { id: string; kind: string; label?: string; shunt?: string }
const SHUNTS = (EDGES as readonly Edge[]).filter((e) => e.kind === 'shunt' && e.label);
const listOf = (v: unknown): Mark[] => (Array.isArray(v) ? v : v ? [v] : []).filter((m): m is Mark => !!m && typeof m === 'object');
const edgesOf = (m: Mark): string[] => (Array.isArray(m.edges) ? (m.edges as unknown[]).filter((e): e is string => typeof e === 'string') : []);

/** The shunts a state has in place that the other has not: [closed by `now`, opened by `now`]. */
export function shuntsMoved(own: Params, now: Params): [Edge[], Edge[]] {
  const inOwn = (e: Edge) => deviceInPlace(e, own), inNow = (e: Edge) => deviceInPlace(e, now);
  return [SHUNTS.filter((e) => inOwn(e) && !inNow(e)), SHUNTS.filter((e) => !inOwn(e) && inNow(e))];
}

/** The slide with its marks as they stand under the state shown (`now`), against the slide's own (`own`); the slide itself where nothing moved or either is not in. */
export function marksFollow<S extends { mark?: unknown; marks?: unknown }>(slide: S, own: Params | null | undefined, now: Params | null | undefined): S {
  if (!own || !now || own === now) return slide;
  const [closed, opened] = shuntsMoved(own, now);
  if (!closed.length && !opened.length) return slide;
  const gone = new Set(closed.map((e) => e.id)), marks = listOf(slide.marks ?? slide.mark);
  const kept = marks.filter((m) => { const es = edgesOf(m); return !(es.length && es.every((e) => gone.has(e))); });
  const kind = marks.find((m) => !kept.includes(m))?.kind ?? 'treat';
  const named = new Set(kept.flatMap(edgesOf));
  // (a TIPS or DIPS the button placed is named by its own stent label, stent-labels.ts "TIPS 10 mm": no mark beside it)
  const added = opened.filter((e) => !named.has(e.id) && !isCoveredStent(e)).map((e) => ({ edges: [e.id], label: e.label, kind }));
  if (kept.length === marks.length && !added.length) return slide;
  const out = { ...slide, marks: [...kept, ...added] };
  delete out.mark;
  return out;
}
