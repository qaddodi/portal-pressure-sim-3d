// What a slide needs from the rest of the 3D app, derived from the fields the 2D deck gives it, and who builds it.
//
// A slide of the 2D app can ask for a tool in its data card (Doppler, a chart, a monitor), a visual, a procedure played on the figure, compare
// buttons, a slider, a time-lapse, callouts, a lens, a catheter. Most of those belong to other batches (docs/parity-plan.md). This file does not build
// them: it names each one a slide uses as a FEATURE with its owner batch, says whether it has landed, and gives every slide its list of needs. A slide is
// PRESENT when its words, numbers and shot are here; it is WIRED when every feature it needs has landed. A later batch lands a feature by making
// `landed` say so (a test holds each landing to a file that exists).
//
// Rule for this table: a feature is listed once, with ONE owner. A slide that needs a feature nobody owns fails the test, so none is forgotten.
import { chartDone } from '../../ui/charts/kinds.ts';
import { toolEvidence } from '../../ui/talk/tool-landed.ts';
import { PROCEDURE_PLAYS } from '../../scene/procedures/plays.ts';
import { STATIONS, TERM_STATIONS } from '../../scene/labels/stations.ts';
import { LENS_IDS } from '../../scene/lenses/model.ts';
import type { CopiedSlide } from './types.ts';

export interface Feature {
  id: string;
  /** The batch of docs/parity-plan.md that builds it. */
  batch: string;
  /** In words: what the 3D app must do for the slide. */
  what: string;
  /** True once it works in the app (not once it is planned). */
  landed: boolean;
  /** For a landing: a file of this repo that holds it (a test fails a landed feature whose file is missing). */
  evidence?: string;
}

const hook = (id: string, batch: string, what: string): Feature => ({ id, batch, what, landed: false });
const done = (id: string, batch: string, what: string, evidence: string): Feature => ({ id, batch, what, landed: true, evidence });

/** A chart look of batch B10: landed when the chart registry says it is done. */
const chart = (kind: string, what: string): Feature => ({ id: `tool:${kind}`, batch: 'B10', what, landed: chartDone(kind), evidence: chartDone(kind) ? 'src/ui/charts/registry.ts' : undefined });

/** An instrument of batch B11 in the data card: landed when its entry of ui/talk/instruments.ts says it plays from a slide (the pane that carries it is the evidence). */
const instrument = (kind: string, what: string): Feature => ({ id: `tool:${kind}`, batch: 'B11', what, landed: toolEvidence(kind) != null, evidence: toolEvidence(kind) ?? undefined });

const TABLE: Feature[] = [
  // the words and the figure of the slice (already here)
  done('words', 'S3', 'The teaching card: kicker, title, line, equation, ask, terms', 'src/ui/cards/TeachingCard.tsx'),
  done('case', 'S3', 'The case card before the slide', 'src/ui/cards/CaseCard.tsx'),
  done('shot', 'S2', 'The camera flies to the slide\'s shot, fitted into the room the cards leave', 'src/scene/camera/rig.ts'),
  done('lobule-camera', 'B8', 'The lobule and sinusoid views and their camera shots', 'src/scene/lobule/shots.ts'),
  done('wash', 'B8', 'The wedge\'s amber wash along the sinusoid', 'src/scene/lobule/wash.ts'),
  done('lens', 'B3', 'The vessel colour lenses', 'src/scene/lenses/model.ts'),
  done('stations', 'B6', 'Station labels on the figure', 'src/scene/labels/stations.ts'),
  done('cath:route', 'S2', 'The HVPG catheter: route', 'src/scene/catheter.ts'), done('cath:free', 'S2', 'The HVPG catheter: free', 'src/scene/catheter.ts'),
  done('cath:wedge', 'S2', 'The HVPG catheter: wedged', 'src/scene/catheter.ts'), done('cath:result', 'S2', 'The HVPG catheter: result', 'src/scene/catheter.ts'),
  done('cath:blocked', 'B5', 'The HVPG catheter against a blocked hepatic vein (Budd–Chiari)', 'src/ui/deck/procs-link.ts'),
  done('tiles', 'B13b', "The data card of tiles: each reading from the engine on the 2D tile (rating word and colour, scale bar, the change from another state), an instrument card's readings in its header", 'src/ui/cards/TilesCard.tsx'),
  // charts and instruments in the data card
  chart('criteria', 'Guideline rule list with live rows, or the Baveno VIII zones graph'),
  chart('flowtime', 'Lines over days'), chart('trial', 'A trial card'),
  chart('trialpair', 'Two trials side by side in the same rows'), chart('flows', 'Where the portal blood goes'), chart('lumen', 'A vessel cross-section'),
  chart('forest', 'Forest plot of trials'), chart('profile', 'Pressure profile, gut to heart'), chart('path', 'Guideline path map'), chart('curve', 'One quantity against another'),
  chart('plane', 'Two-quantity plane with zones'), chart('shift', 'Change from healthy'), chart('trace', 'The course on one chart'), chart('evgraph', 'Event graph'),
  chart('lobule', 'Across the lobule: the blood\'s path from portal triad to central vein, under the lens the figure wears'),
  instrument('doppler', 'The Doppler spectrum with its probe on the figure'),
  instrument('fibroscan', 'FibroScan reading with the probe on the figure'),
  instrument('hvpg', 'The HVPG monitor tracing'),
  chart('study', 'A paper: year, journal, who was studied, what was counted, what was found, the limit and where'),
  done('tool:vitals', 'B11', 'The bedside monitor: EKG strip over heart rate, pressure, output, hemoglobin', 'src/ui/charts/vitals/VitalsCard.tsx'),
  instrument('abdomen', 'The abdomen picture: ascites and the pressure inside'),
  instrument('reading', 'The measurement card: the pressure monitor following the slide\'s procedure'),
  instrument('scope', 'The endoscopic view at the slide\'s varix state'),
  { id: 'tool:course', batch: 'B10', what: 'A course over days', landed: chartDone('curve'), evidence: chartDone('curve') ? 'src/ui/charts/curve/CurveCard.tsx' : undefined },
  done('visual:table', 'B12', 'The summary table over the dimmed figure', 'src/ui/cards/TableCard.tsx'),
  { id: 'visual:plane', batch: 'B10', what: 'A plane over the dimmed figure', landed: chartDone('plane'), evidence: chartDone('plane') ? 'src/ui/charts/plane/PlaneCard.tsx' : undefined },
  // the figure
  done('procedure:eus', 'B11', 'EUS-PPG: the echoendoscope and needle on the figure', 'src/ui/deck/procs-link.ts'),
  done('procedure:irivc', 'B11', 'Direct PPG: the IVC catheter, then the transhepatic portal needle (the gradients talk\'s slide, in HVPG since 2 Dec 2026)', 'src/scene/procedures/plays.ts'),
  done('procedure:rex', 'B5', 'The Meso-Rex graft growing along its path', 'src/ui/deck/procs-link.ts'),
  done('procedure:evl', 'B5', 'EVL: the scope down the esophagus and the bands settling', 'src/ui/deck/procs-link.ts'),
  done('procedure:tamponade', 'B5', 'Balloon tamponade: the tube in and the gastric balloon up', 'src/ui/deck/procs-link.ts'),
  done('procedure:dips', 'B5', 'DIPS: the stent joining the portal vein to the vena cava', 'src/ui/deck/procs-link.ts'),
  done('procedure:dsrs', 'B5', 'DSRS: the splenorenal shunt drawn', 'src/ui/deck/procs-link.ts'),
  done('procedure:paracentesis', 'B5', 'Paracentesis: the ascites drains and the IAP dial falls', 'src/ui/deck/procs-link.ts'),
  done('mark', 'B6', 'A ring and a callout on a vessel of the figure', 'src/ui/deck/figure-link.ts'),
  done('callout', 'B6', 'A callout with a leader to a place in the lobule', 'src/ui/deck/figure-link.ts'),
  done('glow', 'B3', 'Parts of the figure glow while the slide is up', 'src/ui/deck/figure-link.ts'),
  done('ripple', 'B3', 'Pulse ripples along the vessels (2D draws no halo either: the slide\'s glow is what shows)', 'src/ui/deck/figure-link.ts'),
  done('calipers', 'B11', 'Calipers on a varix or the spleen', 'src/ui/deck/figure-link.ts'),
  done('layers:zones', 'B8', 'The lobule\'s zone bands', 'src/ui/deck/procs-link.ts'),
  done('layers:zonemarks', 'B8', 'The lobule\'s zone numbers 1 2 3 with their arrows', 'src/scene/lobule/captions.ts'),
  done('layers:units', 'B8', 'The lobule unit\'s outline, rings and zones (Classic, Portal, Acinus)', 'src/scene/lobule/mark.ts'),
  done('layers:trichrome', 'B8', 'The lobule\'s trichrome stain, eased on by the slide', 'src/ui/deck/procs-link.ts'),
  done('scales', 'B12', 'The Anatomy / Lobule / Sinusoid scale switch on the slide', 'src/ui/cards/SlideControls.tsx'),
  done('view:circuit', 'B7', 'The Circuit view', 'src/scene/circuit/geometry.ts'),
  // what the person can do on the slide
  done('compare', 'B12', 'Compare buttons that switch the live model between states', 'src/ui/talk/controls-run.ts'),
  done('whatIf', 'B12', 'A slider that drags one parameter of the live model', 'src/ui/cards/SlideControls.tsx'),
  done('response', 'B12', 'The beta-blocker response buttons', 'src/decks/controls.ts'),
  done('time-lapse', 'B12', 'The slide\'s days play on the live figure as a time-lapse', 'src/decks/hp/lapse.ts'),
  done('beats', 'B12', 'A slide with several camera beats: one view of the figure per Next, the words and the data staying', 'src/ui/deck/presenter-machine.ts'),
  { id: 'since', batch: 'B3', what: 'The Since lens: change since another slide\'s state', landed: true, evidence: 'src/scene/lenses/field.ts' },
];

/** The slide-field needs the cards print now, each with the file that prints it (tests/deck-card-fields.test.ts holds the file and the printing). A need is added here only once the card shows
 *  the field the way the 2D card does; the fields' own table is decks/hp/fields.ts. */
export const CARD_LANDED: Readonly<Record<string, string>> = {
  'card:site': 'src/ui/cards/TeachingCard.tsx',          // the level tab and the kicker colour (cards/card-fields.ts siteTag)
  'card:cite': 'src/ui/cards/TeachingCard.tsx',          // the source line under the words
  'card:note': 'src/ui/cards/TableCard.tsx',             // a summary table's note column, named by its head
  'card:pill': 'src/ui/cards/Line.tsx',                  // the line's one pill, and `pill: false` for none (card-fields.ts autoPill)
  'card:steps': 'src/ui/cards/Line.tsx',                 // the {#n} step markers in the words (the figure's numbered glow is fig:glow-steps)
  'card:cohort': 'src/ui/charts/small/AllPatientsCard.tsx',      // the all-patients chart reads the slide's cohort
  'card:chart-foot': 'src/ui/charts/small/AllPatientsCard.tsx',  // and its footnote
  // a time-lapse's graph is its instrument card: the copy gives the slide the flow-time or procedure chart (2D slide-instrument.js), the data card mounts it
  'data:graph': 'src/ui/talk/ToolCard.tsx',
  'visual:plane-options': 'src/ui/talk/ToolCard.tsx',    // the plane visual hands the slide's own plane to the chart
  'data:spans': 'src/scene/labels/figure-cards.ts',      // the Circuit's bracket under a span of stations and its reading (ui/deck/figure-plan.ts spans, figure-calls.ts, labels/span-math.ts)
  'visual:walls': 'src/ui/charts/walls/WallsCard.tsx',   // the two walls
  'reading:res': 'src/ui/talk/table-model.ts',           // the table's intrahepatic resistance column (the engine's rih)
  'reading:wave': 'src/ui/cards/WaveCell.tsx',             // the summary table's Doppler wave column (talk/table-wave.ts)
  'reading:hvpgFall': 'src/decks/hp/derived-tiles.ts',   // the response tile: the fall from the slide `hvpgResp` names
};

export const FEATURES: ReadonlyMap<string, Feature> = new Map(TABLE.map((f) => [f.id, f]));

/** The visuals that are charts: landed when the chart registry says so (the 2D name on the left, the chart kind on the right). */
const VISUAL_CHART: Readonly<Record<string, string>> = { allpatients: 'small', ladders: 'ladder', walls: 'walls', ranked: 'ranked' };

/** The feature a need id stands for: a line of the table, or one of the families the registries keep (a tool kind, a procedure, a visual that is a chart), so a feature that lands in
 *  its registry lands here with no line to add. `null`: nobody owns it (readiness says so, and a test fails on it). */
export function featureOf(id: string): Feature | null {
  const f = FEATURES.get(id);
  if (f) return f;
  const [family, kind = ''] = id.split(':') as [string, string?];
  if (family === 'tool' && kind) {
    const ev = toolEvidence(kind);
    return { id, batch: 'B10', what: `The ${kind} instrument or chart`, landed: ev != null, evidence: ev ?? undefined };
  }
  if (family === 'procedure' && kind) {
    const on = PROCEDURE_PLAYS.has(kind);
    return { id, batch: 'B5', what: `The ${kind} procedure the Play button plays on the figure`, landed: on, evidence: on ? 'src/ui/deck/procs-link.ts' : undefined };
  }
  if (family === 'visual' && kind && VISUAL_CHART[kind]) {
    const on = chartDone(VISUAL_CHART[kind]!);
    return { id, batch: 'B10', what: `The ${kind} visual`, landed: on, evidence: on ? 'src/ui/charts/kinds.ts' : undefined };
  }
  return null;
}

/** Stations the 3D labels know now; a slide that names another has a hook for it (batch B6 adds stations as decks come over). */
const STATION_IDS = new Set(STATIONS.map((s) => s.id));

const toolKind = (t: CopiedSlide['tool']) => (t && typeof t.kind === 'string' ? t.kind : null);
const asList = <T,>(v: T | T[] | null | undefined): T[] => (v == null ? [] : Array.isArray(v) ? v : [v]);

/** Every feature a slide needs, in a stable order, as ids of FEATURES (an unknown one is added to the table by its owner, and a test fails until it is). */
export function needsOf(s: CopiedSlide): string[] {
  const need = new Set<string>(['words', 'shot']);
  if (s.vignette || s.question) need.add('case');
  if (s.data === 'tiles' && s.tiles?.length) need.add('tiles');
  const tk = toolKind(s.tool);
  if (tk) need.add(`tool:${tk}`);
  if (s.visual && s.visual !== 'outline' && s.visual !== 'check') need.add(`visual:${s.visual}`);
  for (const p of asList(s.procedure)) need.add(`procedure:${typeof p === 'string' ? p : (p as { kind: string }).kind}`);
  if (s.cath) need.add(`cath:${s.cath}`);
  if (s.lens) need.add(s.lens === 'since' ? 'since' : 'lens');
  if (s.mark) need.add('mark');
  if (s.callout) need.add('callout');
  if (s.glow) need.add('glow');
  if (s.ripple) need.add('ripple');
  if (s.calipers) need.add('calipers');
  if (s.wash) need.add('wash');
  if (Array.isArray(s.layers) && s.layers.includes('zones')) need.add('layers:zones');
  if (Array.isArray(s.layers) && s.layers.includes('zonemarks')) need.add('layers:zonemarks');
  if (Array.isArray(s.layers) && s.layers.includes('units')) need.add('layers:units');
  if (Array.isArray(s.layers) && s.layers.includes('trichrome')) need.add('layers:trichrome');
  if (s.scales) need.add('scales');
  if (s.view === 'circuit') need.add('view:circuit');
  if (s.compare?.length) need.add('compare');
  if (s.whatIf) need.add('whatIf');
  if (s.response) need.add('response');
  if (s.lapse || s.ramp) need.add('time-lapse');
  if (s.beats) need.add('beats');
  if (typeof s.cam === 'string' && /^(lobule|sinusoid)/.test(s.cam)) need.add('lobule-camera');
  if (s.labels?.length) need.add('stations');
  return [...need];
}

/** Stations a slide's `labels` name that the 3D figure cannot label yet, and terms its words point at that no figure part answers yet (batch B6's tables). */
export function missingStations(s: CopiedSlide): string[] { return (s.labels ?? []).filter((id) => !STATION_IDS.has(id)); }
export function missingTerms(s: CopiedSlide): string[] {
  const t = s.terms;
  const parts = !t ? [] : Array.isArray(t) ? t : Object.values(t);
  return parts.filter((t) => !(t in TERM_STATIONS) && !/^(lobule|sinusoid):/.test(t));
}

/** `unowned` are the needs nobody owns (a typo, or a feature with no line yet): they count as open, so a slide never reads wired on a feature the table does not know. */
export interface Readiness { present: boolean; wired: boolean; needs: Feature[]; open: Feature[]; unowned: string[] }
export function readiness(s: CopiedSlide): Readiness {
  const ids = needsOf(s), found = ids.map((id) => ({ id, f: featureOf(id) }));
  const needs = found.flatMap((x) => (x.f ? [x.f] : []));
  const unowned = found.filter((x) => !x.f).map((x) => x.id);
  const open = needs.filter((f) => !f.landed);
  const gaps = missingStations(s).length + missingTerms(s).length;
  return { present: true, wired: open.length === 0 && unowned.length === 0 && gaps === 0, needs, open, unowned };
}

