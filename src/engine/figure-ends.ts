// The ends the app reads an engine edge between. The engine models the lobes' arterial plexus (PBP_R, PBP_L, engine topology ARTERIAL_PLEXUS) inside the hepatic
// artery's bed: the lobar artery runs into it, and the plexus feeds the sinusoids and the diffuse arterioportal shunt. The app reads the plexus collapsed, as the
// figure has always drawn it: an edge that ends at a plexus ends where the plexus feeds (the hepatic artery ends at the sinusoids, on the figure, the skins,
// the Circuit and its card), and an edge that leaves a plexus leaves where the artery into it starts (the arterioportal shunt leaves the hepatic artery).
// The plexus edges keep their own ends: they are modelled, never drawn (anatomy/source.ts HIDDEN_EDGES). Every reader of where an edge starts or ends reads
// FIGURE_EDGES (or figureEdge), never the engine's own ends (tests/figure-ends.test.ts).
import { EDGES } from './hales/portal/topology.js';

interface EngineEdge { id: string; from: string; to: string; plexus?: boolean }
const ALL = EDGES as readonly EngineEdge[];
const PLEXUS = ALL.filter((e) => e.plexus);
/** The engine's plexus edges (modelled, not drawn). */
export const PLEXUS_EDGES: readonly string[] = PLEXUS.map((e) => e.id);
/** A plexus node -> the node it feeds (an edge into it ends there) and the node its artery starts at (an edge out of it starts there). */
const FEEDS: ReadonlyMap<string, string> = new Map(PLEXUS.map((e) => [e.from, e.to] as const));
const FED_FROM: ReadonlyMap<string, string> = new Map(PLEXUS.map((p) => {
  const into = ALL.filter((o) => o.to === p.from && !o.plexus);
  if (into.length !== 1) throw new Error(`figure-ends: the plexus ${p.from} has ${into.length} arteries into it, not one`);
  return [p.from, into[0]!.from] as const;
}));
/** The engine's edges, in the engine's order, with the ends the app reads; an edge with no moved end is the engine's own object. */
export const FIGURE_EDGES: readonly EngineEdge[] = ALL.map((e) =>
  (e.plexus || (!FEEDS.has(e.to) && !FED_FROM.has(e.from)) ? e : { ...e, from: FED_FROM.get(e.from) ?? e.from, to: FEEDS.get(e.to) ?? e.to }));
const BY_ID = new Map(FIGURE_EDGES.map((e) => [e.id, e]));
/** One edge with the ends the app reads. */
export const figureEdge = (id: string): EngineEdge => BY_ID.get(id)!;
