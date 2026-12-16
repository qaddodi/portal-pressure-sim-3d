// How a figure label is set: the 2D app's type, copied (names.copied.ts LABEL_STYLE). A label is no pill: its words stand on the figure with a
// halo (the look's own halo colour round every letter), a small name in the quiet ink and the reading large and bold. Sizes are the 2D roles
// (reading, name, caption) at this screen's short side; gaps and the line height scale as the 2D app's do. Pure: node judges all of it.
import { LABEL_NAMES } from './names.copied.ts';
// lint-ok scene-imports-ui: the label inks read the one look table's ink twins, as lenses/tokens.copied.ts reads its ramps (tests/palette-one-source.test.ts)
import { tokensOfLook } from '../../ui/charts/looks2d/theme-tokens.js';

export const LS = LABEL_NAMES.LABEL_STYLE;
export type Role = 'cap' | 'lab' | 'val';
export interface Vp { w: number; h: number }

/** A run's role from its design size (the 2D app's roleOf): readings are 'val', names 'lab', units and captions 'cap'. */
export const roleOf = (size: number): Role => (size >= LS.ROLE_VAL_FROM ? 'val' : size >= LS.ROLE_LAB_FROM ? 'lab' : 'cap');
/** How far the screen is from a phone (0) to a laptop (1), by its short side. */
export const fluid = (vp: Vp): number => Math.min(1, Math.max(0, (Math.min(vp.w, vp.h) - LS.FLUID_FROM) / LS.FLUID_SPAN));
/** A run's size on screen, px. */
export const fontPx = (size: number, vp: Vp): number => { const [a, b] = LS.ROLES[roleOf(size)]; return a + (b - a) * fluid(vp); };

/** A role's size at this screen, px (the 2D rolePx). */
export const rolePx = (role: keyof typeof LS.ROLES, vp: Vp): number => { const [a, b] = LS.ROLES[role]; return a + (b - a) * fluid(vp); };

export type RunKind = 'name' | 'val' | 'unit' | 'delta' | 'alert' | 'note' | 'rev' | 'organ';
// (`k`: a screen's own enlargement of this run, the Lobule's readings, LOBULE_K; 1 when absent)
export interface Run {
  k?: number; kind: RunKind; text: string; size: number; weight: number;
  /** space before it, in label-size units (the 2D gap) */ gap: number; /** letter spacing in em */ track: number }

const run = (kind: RunKind, text: string, size: number, weight: number, gap = 0, track = 0): Run => ({ kind, text, size, weight, gap, track });
export const nameRun = (text: string): Run => run('name', text, LS.NAME.size, LS.NAME.weight);
/** The reading, laid out at its widest (two digits before the point), so a value ticking from 9.8 to 10.2 keeps its box. */
export const valueRun = (text: string, first = true): Run => run('val', text, LS.VALUE.size, LS.VALUE.weight, first ? 0 : LS.NAME_TO_VALUE);
/** The unit after a reading (2D lb-unit: 10 px / 500, 2.5 gap), the change badge (lb-delta: 10.5 / 650, 6), an alert (lb-alert, as the badge), and words standing in for the number (a note: the unit's type, joined to the name by the name's gap). */
export const unitRun = (text: string): Run => run('unit', text, LS.UNIT.size, LS.UNIT.weight, LS.UNIT.gap);
export const deltaRun = (text: string): Run => run('delta', text, LS.DELTA.size, LS.DELTA.weight, LS.DELTA.gap);
export const alertRun = (text: string): Run => run('alert', text, LS.DELTA.size, LS.DELTA.weight, LS.DELTA.gap);
export const noteRun = (text: string): Run => run('note', text, LS.UNIT.size, LS.UNIT.weight, LS.NAME_TO_VALUE);
export const revRun = (): Run => run('rev', '⟲', LS.REVERSED.size, LS.REVERSED.weight, LS.REVERSED.gap);
export const organRun = (text: string): Run => run('organ', text.toUpperCase(), LS.ORGAN.size, LS.ORGAN.weight, 0, LS.ORGAN.track);

/** What a station says after its name (readings.ts decides; the layout reserves the widest of each): the number (laid out as wide as `value`), the unit, the change badge (laid out as wide as `delta`), an alert, or a note in place of the number. */
export interface Say { value?: string; unit?: string; delta?: string; alert?: string; note?: string }
export const NO_SAY: Say = Object.freeze({});

/** A station's line: its name, its reading (when it has one), the unit, the change badge, an alert, and the reversal mark last, when its blood runs backwards (2D: the mark stays through every shortening). */
export function stationRuns(name: string, hasValue: boolean, reversed: boolean, value = '00.0', say: Say = NO_SAY): Run[] {
  const runs: Run[] = [];
  if (name) runs.push(nameRun(name));
  if (say.note) runs.push({ ...noteRun(say.note), gap: name ? LS.NAME_TO_VALUE : 0 });
  else if (hasValue) {
    runs.push({ ...valueRun(say.value ?? value), gap: name ? LS.NAME_TO_VALUE : 0 });
    if (say.unit) runs.push(unitRun(say.unit));
    if (say.delta) runs.push(deltaRun(say.delta));
    if (say.alert) runs.push(alertRun(say.alert));
  }
  if (reversed) runs.push(revRun());
  return runs;
}

export type Measure = (text: string, size: number, weight: number, trackPx?: number) => number;

/** A label's own size: the line's width and height (the 2D lineW and LINE_H), without padding. */
export function lineSize(runs: readonly Run[], vp: Vp, measure: Measure): { w: number; h: number } {
  let w = 0, hi = 0;
  runs.forEach((r, i) => {
    const px = fontPx(r.size, vp) * (r.k ?? 1);
    w += measure(r.text, px, r.weight, r.track * px) + (i ? r.gap * LS.LABEL_K : 0);
    hi = Math.max(hi, px);
  });
  return { w, h: hi * LS.LINE_H };
}

/** The box a label takes on the figure: its line and the 2D padding round it. */
export function boxSize(runs: readonly Run[], vp: Vp, measure: Measure, organ = false): { w: number; h: number; padX: number; padY: number } {
  const { w, h } = lineSize(runs, vp, measure);
  const padX = organ ? LS.ORGAN.padX : LS.PAD.x, padY = organ ? LS.ORGAN.padY : LS.PAD.y;
  return { w: w + padX * 2, h: h + padY * 2, padX, padY };
}

/** Where the baseline stands from the top of a label's box (the 2D app writes text at 0.78 of its line). `above` is the height of the line or lines a two-line name stands on top of (nameAbove): the baseline is the last line's. */
export const baselineAt = (boxH: number, padY: number, above = 0): number => padY + above + LS.BASELINE * (boxH - padY * 2 - above);

/** Names that may take two lines where one line has no room: the first line stands over the second, which carries the reading. Empty since 4 Dec: the one name it held, "Right sinusoids"
 *  (Mohammad, 25 Nov, "Yes": "Right" over "sinusoids 7.0"), is "Sinusoids" now, one word (Mohammad, 4 Dec: "sinusoids are sinusoids for pressure"; docs/approved/key-station-labels.md). */
export const TWO_LINES: Readonly<Record<string, string>> = {};
/** How high the lines above a name's last line stand at this screen (px): one line of the name at the 2D line height for each. */
export const nameAbove = (lines: number, vp: Vp): number => Math.max(0, lines - 1) * fontPx(LS.NAME.size, vp) * LS.LINE_H;
/** The number of lines a form's words are written on. */
export const linesOf = (word: string): number => (word.match(/\n/g)?.length ?? 0) + 1;

/** The halo's width round a letter, px (the 2D stroke: at least 2, else 3 times the label size). */
export const haloPx = (): number => Math.max(LS.HALO.min, LS.HALO.perK * LS.LABEL_K);

/** The weight of the name of the stent point the Doppler samples (class lb-gate): 600, the ladder's heaviest (docs/approved/type.md weights 400, 500, 600; 2D drew 750; 4 Dec review T-02). */
export const GATE_WEIGHT = 600;

/** A slide's ring on the figure (2D lobule-zoom-labels.js RING_STROKE): the stroke of its ring and of its leader, px. The one source: the stylesheet reads it as `--co-w` (typeVars), figure-cards.ts as this. */
export const RING_STROKE = 4;

/** How much larger the Lobule's readings stand than the figure's, and how heavy its names
 *  (Mohammad, 8 Dec 2026, Lobule 2: "arrows and numbers and labels should look easier to read"). The names keep their
 *  size (a larger name crowds the tract's three names past the 60 degree rule: tests/scene-lobule-captions-anchors.test.ts) and gain weight and halo; the readings and the zone numbers grow. The one
 *  source: the box sizes (captions.ts lobuleBox) and the stylesheet's vars (lobuleTypeVars) both read it, so a word never outgrows its box. */
export const LOBULE_K = 1.1;
export const LOBULE_NAME_WEIGHT = 700;
export const LOBULE_HALO_K = 1.3;
/** The zone numbers 1 2 3 stand this many times the name's size (the step numbers' 1.75, a size up so they read over the vessels). */
export const ZONE_NUM_K = 2.3;
/** A Lobule run as it is set: readings and units larger, names heavier. */
export const lobuleRun = (r: Run): Run => r.kind === 'name' ? { ...r, weight: LOBULE_NAME_WEIGHT } : r.kind === 'val' || r.kind === 'unit' ? { ...r, k: LOBULE_K } : r;
/** typeVars for the Lobule's layer. */
export function lobuleTypeVars(vp: Vp): Record<string, string> {
  const v = typeVars(vp), px = (n: number) => `${Math.round(n * 100) / 100}px`;
  for (const k of ['--lb-f-val', '--lb-f-unit']) v[k] = px(parseFloat(v[k]!) * LOBULE_K);
  v['--lb-w-name'] = String(LOBULE_NAME_WEIGHT); v['--zm-k'] = String(ZONE_NUM_K);
  v['--lb-halo-w'] = px(haloPx() * LOBULE_HALO_K);
  return v;
}

/** The custom properties a layer carries so its stylesheet holds no number of its own: sizes at this screen, weights, gaps, halo, ring. */
export function typeVars(vp: Vp): Record<string, string> {
  const px = (n: number) => `${Math.round(n * 100) / 100}px`;
  return {
    '--lb-f-name': px(fontPx(LS.NAME.size, vp)), '--lb-w-name': String(LS.NAME.weight), '--lb-w-gate': String(GATE_WEIGHT),
    '--lb-f-val': px(fontPx(LS.VALUE.size, vp)), '--lb-w-val': String(LS.VALUE.weight),
    '--lb-f-rev': px(fontPx(LS.REVERSED.size, vp)), '--lb-w-rev': String(LS.REVERSED.weight),
    '--lb-f-unit': px(fontPx(LS.UNIT.size, vp)), '--lb-w-unit': String(LS.UNIT.weight), '--lb-g-unit': px(LS.UNIT.gap * LS.LABEL_K),
    '--lb-f-delta': px(fontPx(LS.DELTA.size, vp)), '--lb-w-delta': String(LS.DELTA.weight), '--lb-g-delta': px(LS.DELTA.gap * LS.LABEL_K),
    '--lb-f-organ': px(fontPx(LS.ORGAN.size, vp)), '--lb-w-organ': String(LS.ORGAN.weight), '--lb-track-organ': `${LS.ORGAN.track}em`,
    '--lb-g-val': px(LS.NAME_TO_VALUE * LS.LABEL_K), '--lb-g-rev': px(LS.REVERSED.gap * LS.LABEL_K),
    '--lb-halo-w': px(haloPx()),
    '--lb-ring': px(LS.RING.r * 2 + LS.RING.stroke), '--lb-ring-w': px(LS.RING.stroke), '--lb-lead-w': px(LS.LEADER_WIDTH),
    '--lb-pad-x': px(LS.PAD.x), '--lb-pad-y': px(LS.PAD.y),
    '--co-w': px(RING_STROKE),
  };
}

/** A colour's ink twin from the one look table (`flow-reversed-ink`, `danger-ink`: the colour mixed toward the text, 4.5:1 as a word),
 *  as one concrete value: the table's recipe with its var()s read from this look's own row. */
export function inkTwin(look: string, name: string, row: Record<string, string>): string {
  const recipe = (tokensOfLook(look) as Record<string, string>)[name];
  if (!recipe) throw new Error(`no ink "${name}" in the look "${look}"`);
  return recipe.replace(/var\(--([\w-]+)\)/g, (_m, k: string) => row[k] ?? `var(--${k})`);
}

/** The ink, halo and ring colours of a look at this screen, as the custom properties the stylesheet reads. */
export function lookVars(look: string, vp: Vp): Record<string, string> {
  const t = (LS.LOOKS as Record<string, Record<string, string>>)[look];
  if (!t) throw new Error(`no label ink for the look "${look}"`);
  return {
    // (the reversed-flow mark and an alert are WORDS: each wears its colour's ink twin from the one look table, 4.5:1 on every card
    //  and the page; the strokes keep the raw colour)
    '--lb-halo': t['label-halo'], '--lb-leader': t['leader'], '--lb-rev': inkTwin(look, 'flow-reversed-ink', t), '--lb-ring-fill': t['stage-bg'],
    '--lb-name': t['text-2'], '--lb-val': t['text'], '--lb-alert': inkTwin(look, 'danger-ink', t), '--lb-accent': t['accent-ink'],
    '--lb-organ': t['text-3'],
  };
}
