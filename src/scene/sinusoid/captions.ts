// The sinusoid's names as the label layer writes them (SinusoidCaptions.tsx): the layout (names.ts) given what the figure knows (where the plane stands on the canvas, the free room the cards leave,
// the model's numbers, the name a tap explained), and the words, lines and sizes of each name. Pure: no DOM, no three.js, so a test reads what the layer writes.
import { notesNames } from '../labels/notes-names.ts';
import { type Measure, type Vp, LS, lineSize, nameRun, valueRun } from '../labels/type.ts';
import { LYMPH_UNIT, lymphText } from '../../ui/charts/fluid/lymph-day.generated.js';
import { sinusoidUnsettled } from '../lobule/model.ts';
import { microText, type MicroAt, type MicroLens, type MicroModel } from '../lobule/lens-reading.ts';
import { type NameKey, type NamePlacement, type NamesInput, type Rect, SV_NOTE } from './names.ts';
import { MARK_GAP, MARK_PX, calloutOf } from './legend.ts';

/** The numbers the names read (the lobule's model: the pressures at the ends and in the sinusoid, the hepatic lymph and its protein). */
export interface CapModel extends MicroModel { lymph: number; lyProt: number; unsettled?: boolean;
  /** what the lobule's model carries of the lesion (model.ts sinusoidUnsettled reads them) */ psvdU?: number; fibPre?: number; fibSin?: number; septU?: number; sigma?: number }
/** The numbers the names read, out of the lobule's model (the slide's pressures in place: read-model.ts). */
export const capOf = (m: CapModel): CapModel => ({ P1: m.P1, P2: m.P2, P3: m.P3, P4: m.P4, oxy: m.oxy, Qs: m.Qs, Q0: m.Q0, lymph: m.lymph, lyProt: m.lyProt, unsettled: sinusoidUnsettled(m) });

/** What the layer needs of the view: its names layout and where a place of the plane (µm along, µm across with y down as the shader has it) is on the canvas. */
export interface CapView {
  names(inp: Omit<NamesInput, 'g' | 'act' | 'portrait'>): NamePlacement[];
  readonly porosity: number;
  /** What the portal venule's inlet is called while it is drawn (sinusoid/view.ts), null when it is not. */
  readonly inletWords: string | null;
}
export interface CapCtx {
  view: CapView;
  /** a place of the plane on the canvas now, CSS px */
  proj(xum: number, yDown: number): [number, number];
  vp: Vp & { safe?: { top: number } };
  measure: Measure;
  /** the canvas's size, the free room the cards leave (px) and the top inset the names stay under */
  stage: { w: number; h: number };
  free: Rect;
  insTop: number;
  /** the screen's visible sides and the boxes over the figure (the ends' names stand at the vessel's visible ends between them) */
  edge?: NamesInput['edge'];
  walls?: NamesInput['walls'];
  /** the model, or null before the first frame (the readings read "?") */
  model: CapModel | null;
  /** the three readings say their unit (the lens key in force does not) */
  pUnit?: boolean;
  /** what the three readings print, by the lens the sinusoid wears, and the node pressures Congestion counts from (lobule/lens-reading.ts: one rule with the lobule's names) */
  lens?: MicroLens;
  ref?: ArrayLike<number> | null;
  /** A caption's size on the canvas as drawn (px), when the layer can measure its own element: the stylesheet sets the type, so its box is the page's. Without it the box comes from the label type. */
  size?(key: NameKey, name: string, value: string, note: string | null, inline?: boolean): readonly [number, number];
  /** the name a tap explained (it takes one more line), and the terms a slide lights */
  explain?: NameKey | null;
  lit?: ReadonlySet<string>;
}

/** The lymph protein's word, and what its share is a share of. */
export const PROTEIN_WORD = 'Protein', PROTEIN_OF = 'of plasma';
/** What the pores and the lymph read in a portal-venule disease (model.ts sinusoidUnsettled): no source gives either for it, so no number. */
const NOT_ESTABLISHED = '—~not established';

/** The readings, as the original writes them (`value~unit`).
 *  `pUnit`: the three pressures say mmHg wherever the lens key in force does not (labels/unit-rule.ts pressureSays;
 *  2 Dec: bare numbers under the velocity lens read as cm/s). */
export function readings(m: CapModel | null, porosity: number, pUnit = false, lens: MicroLens = 'pressure', ref: ArrayLike<number> | null = null, inlet: string | null = null): NamesInput['text'] {
  const pct = m?.unsettled ? NOT_ESTABLISHED : `${Math.round(Math.min(1, Math.max(0, porosity)) * 100)}%~open`;
  if (!m) return { inValue: '?', outValue: '?', sin: '?', fen: pct, lymph: '?', lymphTall: '?', inlet: null };
  // (the lymph's protein is a share of the plasma's, and says so: Mohammad, 14 Dec 2026, H5 item 21, "45% of plasma", beside words that say the fluid "carries little protein".
  // The printed notes set it as a station is, the word over its reading: "Protein", then "45% of plasma" (regionTree's `word|figure~unit` line). The screen keeps "Protein 45%"
  // for now: the portrait phone's lymph slot in the plate holds no wider a caption (label-keepout.test.ts, iPhone SE); design lead, 14 Dec 2026: the screen follows once that slot is re-placed)
  const share = Math.round(m.lyProt * 100), lym = `${lymphText(m.lymph)}~${LYMPH_UNIT}`, prot = `${PROTEIN_WORD}|${share}%~${PROTEIN_OF}`;
  const paper = notesNames.on, screenProt = `${PROTEIN_WORD} ${share}%`;
  // (each end and the sinusoid print the quantity the lens names: the pressure, the drop across the bed, the pressure above healthy, the saturation or the bed's flow; Mohammad, 4 Dec, M4/M5)
  const r = (at: MicroAt) => microText(at, lens, m, ref, pUnit, '~');
  const ly = m.unsettled ? NOT_ESTABLISHED : paper ? `${lym} · ${prot}` : `${lym} · ${screenProt}`;
  // (the inlet's drop is the model's two nodes, the portal venule's and the sinusoids', never a gradient measured inside the narrowed vessel)
  return { inValue: r('P1'), outValue: r('P3'), sin: r('P2'), fen: pct, lymph: ly, lymphTall: ly,
    inlet: inlet ? { name: inlet, value: `Drop across the inlet|${(m.P1 - m.P2).toFixed(1)}~mmHg` } : null };
}

/** What a reading changes about where the names may stand: only how many characters each prints, never its value (the pulse and a treatment move a pressure by a tenth all the time, and a place
 *  solved again for every tenth made the names jump: the same cause as the lobule names' flash, 20 Nov). The text is written again in place (SinusoidCaptions refreshReadings). */
export function readingsSig(m: CapModel | null, pUnit = false, lens: MicroLens = 'pressure', ref: ArrayLike<number> | null = null, inlet: string | null = null): string {
  const t = readings(m, 0.5, pUnit, lens, ref, inlet);
  return [lens, t.inValue, t.outValue, t.sin, t.lymph, t.lymphTall, t.inlet?.name ?? '', t.inlet?.value ?? ''].map((x) => x.length).join(',');
}
/** The reading a placed name carries now (empty for a name with none). */
export function readingOf(
  key: string, m: CapModel | null, porosity: number, tall: boolean, pUnit = false, lens: MicroLens = 'pressure', ref: ArrayLike<number> | null = null, inlet: string | null = null,
): string | null {
  const t = readings(m, porosity, pUnit, lens, ref, inlet);
  if (key === 'inlet') return t.inlet?.value ?? null;
  return key === 'in' ? t.inValue : key === 'out' ? t.outValue : key === 'sin' ? t.sin : key === 'fen' ? t.fen : key === 'lymph' ? (tall ? t.lymphTall : t.lymph) : null;
}

/** The lines a name is written in: its words (one a line), then each reading (a figure and its unit), then, while it is explained, the one line saying what the part is. */
export interface Lines { name: string[]; value: string[]; note: string | null }
export function linesOf(name: string, value: string, key: NameKey, explain: NameKey | null | undefined): Lines {
  return {
    name: name.split('\n'),
    // (a `word|figure~unit` reading is two lines, the word over its reading: regionTree)
    value: value ? value.split(' · ').flatMap((l) => l.split('|')).map((l) => l.replace('~', ' ')) : [],
    note: explain === key ? SV_NOTE[key] ?? null : null,
  };
}
/** A name's box on the canvas: each line at the label type's size, the original padding round them. */
export function boxOf(l: Lines, vp: Vp, measure: Measure): [number, number] {
  const rows = [...l.name.map((t) => lineSize([nameRun(t)], vp, measure)), ...l.value.map((t) => lineSize([valueRun(t)], vp, measure)), ...(l.note ? [lineSize([nameRun(l.note)], vp, measure)] : [])];
  const w = Math.max(...rows.map((r) => r.w), 0), h = rows.reduce((s, r) => s + r.h, 0);
  return [w + LS.PAD.x * 2, h + LS.PAD.y * 2];
}

/** Lays the sinusoid's names out for the canvas as it stands. A tall canvas runs the sinusoid top to bottom; the names are always level (no turn is ever written to one). */
export function buildSinusoidNames(c: CapCtx): NamePlacement[] {
  const o = c.proj(0, 0), a = c.proj(1, 0);
  const k = Math.hypot(a[0] - o[0], a[1] - o[1]);
  if (!(k > 0)) return [];
  return c.view.names({
    W: c.stage.w, H: c.stage.h, C: o, k, free: c.free, insTop: c.insTop, edge: c.edge, walls: c.walls,
    text: readings(c.model, c.view.porosity, c.pUnit, c.lens, c.ref ?? null, c.view.inletWords), lit: c.lit,
    measure: (key, name, value, inline) => {
      if (c.size) return c.size(key, name, value, c.explain === key ? SV_NOTE[key] ?? null : null, inline);
      const [w, h] = boxOf(linesOf(name, value, key, c.explain), c.vp, c.measure);
      // (a key entry's name wears its circle beside the word: its width and the gap)
      return [w + (calloutOf(key) ? MARK_PX + MARK_GAP : 0), h];
    },
  });
}

/** Whether the names are on: only while the sinusoid is the view and drawn (nothing of them stands in the lobule, the body or the Circuit). */
/** `held`: the dive into the sinusoid is still waiting for its parts, so the camera has not flown to it: the names are not placed against the picture as it stands (the Lobule's captions, the same rule). */
export const namesOn = (view: string, drawn: boolean, held = false): boolean => view === 'sinusoid' && drawn && !held;
/** A name's translate and size on the canvas (px): its box's corner. Never a turn: a tall screen's names read across. */
export const placeOf = (p: Pick<NamePlacement, 'cx' | 'cy' | 'w' | 'hh'>): { x: number; y: number; w: number; h: number } => ({ x: p.cx - p.w / 2, y: p.cy - p.hh / 2, w: p.w, h: p.hh });

/** the original side margin of the room the names stand in (sinusoid-view.js freeRect: l = 12, r = W - 12) and the breathing room under the top bar (its `+ 8`). */
export const NAMES_SIDE = 12, NAMES_TOP = 8;
/** Air between the names and the foot note over them (px). */
export const FOOT_GAP = 6;
/** The room the names keep to: the figure's own room (the one the camera frames the sinusoid in: the screen less the top bar and the foot, or what the cards leave in a talk), kept 12 px in from its sides
 *  and 8 under its top, as the original's freeRect keeps it. It is NOT `boxes.free` (the cards' plan): in free play that is never published, stays empty, and put every name against the left edge. */
export function namesFree(room: { x: number; y: number; w: number; h: number } | null | undefined, stage: { w: number; h: number }, note?: { y0: number } | null): Rect {
  const r = room && room.w > 1 && room.h > 1 ? room : { x: 0, y: 0, w: stage.w, h: stage.h };
  const l = r.x + NAMES_SIDE, t = r.y + NAMES_TOP, rr = r.x + r.w - NAMES_SIDE, b = r.y + r.h;
  // the foot note, while it shows, is a floor the names keep over (original stands a note over the dock; a name under it cannot be read)
  const floor = note ? Math.min(b, note.y0 - FOOT_GAP) : b;
  return { l: Math.round(l), t: Math.round(t), r: Math.round(Math.max(l + 80, rr)), b: Math.round(Math.max(t + 80, floor)) };
}
