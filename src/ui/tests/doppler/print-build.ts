// The printed Doppler's model at rest on a slide's recording, apart from its picture (print.tsx draws it; a .ts file, so node tests read the same build): the model the card runs, fed the
// recording the build made of the slide's own state, and the one velocity axis every strip of a kind of vessel in the talk shares (print-axis.ts).
import type { Frame } from '../../charts/scene.ts';
import type { Palette } from '../../charts/palette.ts';
import { SampleFeed } from '../feed.ts';
import { DopplerModel, dopplerChartName } from './model.ts';
import { PAD_L, PAD_R } from './copied/doppler-tables.copied.js';
import { notesOf, samplesOf, type DopNote, type NotesDeck } from '../../charts/baked/notes.ts';
import { PRINT_DPR } from './print-gl.ts';
import { copiedOf } from '../../../decks/hp/copied-of.ts';
import { sharedAxes, type Strip, type StripAxis } from './print-axis.ts';

/** The picture's height at the notes' chart width (the card's 1.6 to 1 box), and the room over the trace the card gives its words (2D --dop-ov: the strip). */
export const BOX_H = 200, TOP = 12, WINDOW_W = 330;
export type Tool = Parameters<DopplerModel['configure']>[0];

/** A recording back as the engine's own samples: the first one's time, a step between. */
function feedOf(n: DopNote): SampleFeed {
  const f = new SampleFeed();
  f.adopt({ jump: false, probe: n.probe, samples: samplesOf(n.rec) });
  return f;
}

/** What the recording holds: no samples at all, flow on none of them (the vessel carries none: a hepatic vein shut in Budd-Chiari), or flow. */
export function dopplerFlow(n: DopNote): 'none' | 'still' | 'flow' {
  const v = n.rec.ch.vel;
  if (!v || !v.length) return 'none';
  return v.every((x) => Math.abs(x) < 0.5) ? 'still' : 'flow';
}

/** The model at rest on a recording and its frame, w px wide (gpu: the spectrum's pixels are the shader's, drawn under the shapes; otherwise the shapes lay them). `axis`: the velocity axis
 *  the talk's strips of this kind of vessel share (print-axis.ts); null: the strip fits its own signal. */
export function build(n: DopNote, tool: Tool, w: number, pal: Palette | null, gpu: boolean, axis: StripAxis | null = null): { m: DopplerModel; frame: Frame } {
  const m = new DopplerModel({ probe: n.probe, gate: n.gate, params: n.params });
  m.gpu = gpu; m.dpr = gpu ? PRINT_DPR : 1; m.trace = gpu;
  m.configure(tool);
  m.axis = axis;
  m.ovTop = TOP;
  m.ingest({ clock: 'hemo', running: false, speed: 1, settling: false, morphing: false, parkSecs: 0, D: n.D, Q: n.Q, metrics: {} }, feedOf(n));
  // (the window is the one a 330 px card starts on, 3 s, whatever width the notes lay the picture out at: a wider page would pick 6 s and show a second sweep of the same recording)
  m.pickWindow(WINDOW_W - (PAD_L as number) - (PAD_R as number));
  return { m, frame: m.frameFor(w, BOX_H, 0, dopplerChartName(m.mode), pal?.has('doppler') ? pal.tok('doppler') : undefined) };
}

/** The strips of a talk's printed notes, each with the axis it reads on: one axis for each kind of vessel (print-axis.ts), worked out once for each notes file (a new file, a new answer). */
const axesMemo = new WeakMap<NotesDeck, Map<string, StripAxis | null>>();
/** The velocity axis a slide's printed Doppler reads on: the one every strip of its kind of vessel in the talk shares; null for a slide with its own fixed scale, or off the notes. */
export function dopplerAxisOf(deckId: string, slideId: string): StripAxis | null {
  const notes = notesOf(deckId);
  if (!notes) return null;
  let axes = axesMemo.get(notes);
  if (!axes) { axes = talkAxes(notes, copiedOf(deckId)?.slides ?? []); axesMemo.set(notes, axes); }
  return axes.get(slideId) ?? null;
}
/** Every printed Doppler strip of a talk on its shared axis: each recording is first drawn as it fits itself, to read the extremes it asks a scale to hold (model.ts `want`). */
export function talkAxes(notes: NotesDeck, slides: readonly unknown[]): Map<string, StripAxis | null> {
  const strips: Strip[] = [];
  for (const s of slides as { id?: string; tool?: Tool & { kind?: string; scale?: unknown; pair?: unknown } }[]) {
    const n = s.id ? notes.doppler[s.id] : undefined;
    if (s.tool?.kind !== 'doppler' || !n || dopplerFlow(n) !== 'flow') continue;
    const { m } = build(n, s.tool, WINDOW_W, null, false);
    strips.push({ key: s.id!, probe: n.probe, pair: !!s.tool.pair, fixed: Number(s.tool.scale) > 0, want: { ...m.want } });
  }
  return sharedAxes(strips);
}
