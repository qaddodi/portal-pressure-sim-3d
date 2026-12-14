// The Doppler on paper (the printed lecture notes; owner, 1 Dec 2026: "every card we can add"). The slide's own spectrum, drawn by the very model the card runs (model.ts frameFor), from the
// recording the build made of the slide's own state (charts/baked/notes-make.ts): the model reads it from a feed of its own and a source of its own, so printing never touches the live app's
// record, probe or stores. The picture is the card's, written as SVG shapes (no GPU), on the app's light paper like every monitor on the notes, not the bedside's black.
import { Chart } from '../../charts/Chart.tsx';
import type { Frame, Shape } from '../../charts/scene.ts';
import type { Palette } from '../../charts/palette.ts';
import type { Rgba } from '../../charts/colour.ts';
import { SampleFeed } from '../feed.ts';
import { DopplerModel, dopModeOf, dopplerChartName, type DopMode } from './model.ts';
import { PAD_L, PAD_R, EI } from './copied/doppler-tables.copied.js';
import { EDGES } from '../../../engine/hales/portal/topology.js';
import { lcFirst } from '../../../engine/hales/portal/lc-first.js';
import { samplesOf, type DopNote } from '../../charts/baked/notes.ts';
import { makeSpectrum, spectrumOf, PRINT_DPR } from './print-gl.ts';

/** The picture's height at the notes' chart width (the card's 1.6 to 1 box), and the room over the trace the card gives its words (2D --dop-ov: the strip). */
const BOX_H = 200, TOP = 12, WINDOW_W = 330;
export type Tool = Parameters<DopplerModel['configure']>[0];

/** A recording back as the engine's own samples: the first one's time, a step between. */
function feedOf(n: DopNote): SampleFeed {
  const f = new SampleFeed();
  f.adopt({ jump: false, probe: n.probe, samples: samplesOf(n.rec) });
  return f;
}

const spread = (c: Rgba): number => Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]);
const lum = (c: Rgba): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
/** The monitor's black plate and its white ink on the app's light paper: the plate takes the paper's panel colour, a white or grey stroke, fill or word (the spectrum's grain, the baseline, the scale)
 *  takes the ink with the alpha it had, and a colour (the toward and away of the colour modes, the marks) stays. */
export function onPaperFrame(f: Frame, pal: Palette): Frame {
  const plate = pal.tok('surface-2'), ink = pal.tok('text'), toInk = (c: Rgba): Rgba => [ink[0], ink[1], ink[2], c[3]];
  const fix = (c: Rgba | undefined): Rgba | undefined => (!c ? c : spread(c) < 0.12 && lum(c) > 0.55 ? toInk(c) : spread(c) < 0.12 && lum(c) < 0.12 ? [plate[0], plate[1], plate[2], c[3]] : c);
  const shapes = (f.shapes as readonly Shape[]).map((s): Shape => {
    switch (s.k) {
      case 'rect': return s.key === 'plate' ? { ...s, fill: plate } : { ...s, fill: fix(s.fill), pen: s.pen ? { ...s.pen, color: fix(s.pen.color)! } : s.pen };
      case 'line': return { ...s, pen: { ...s.pen, color: fix(s.pen.color)! } };
      case 'path': return { ...s, fill: fix(s.fill), pen: s.pen ? { ...s.pen, color: fix(s.pen.color)! } : s.pen };
      case 'text': return { ...s, color: fix(s.color)!, halo: s.halo ? { ...s.halo, color: fix(s.halo.color)! } : s.halo };
      default: return s;
    }
  });
  // (the plate, as the card's own rounded rectangle, first)
  return { ...f, shapes };
}

/** What the recording holds: no samples at all, flow on none of them (the vessel carries none: a hepatic vein shut in Budd-Chiari), or flow. */
export function dopplerFlow(n: DopNote): 'none' | 'still' | 'flow' {
  const v = n.rec.ch.vel;
  if (!v || !v.length) return 'none';
  return v.every((x) => Math.abs(x) < 0.5) ? 'still' : 'flow';
}
const vesselOf = (n: DopNote): string => String((EDGES as Record<number, { label?: string }>)[(EI as Record<string, number>)[n.probe]!]?.label ?? '').trim();
/** The sentence that stands for a Doppler that records no flow, in place of a black box (owner's rule: print nothing empty; the text says it). */
export function dopplerNoFlowLine(n: DopNote): string {
  const vessel = vesselOf(n);
  return vessel ? `No flow is recorded on Doppler in the ${lcFirst(vessel)}.` : 'No flow is recorded on Doppler in this vessel.';
}
/** The figure's caption in a textbook's words: the mode, the vessel it samples and what the axes are; never a reading (the figure shows them, the slide's key line says them once). */
export function dopplerCaption(n: DopNote, mode: DopMode): string {
  const vessel = vesselOf(n);
  const of = vessel ? ` of the ${lcFirst(vessel)}` : '';
  const colour = mode === 'velocity' ? ' Flow toward the probe is orange-red and away from it blue.' : '';
  return `${dopplerChartName(mode)}${of}: velocity (cm/s) against time.${colour}`;
}

/** The model at rest on a recording and its frame, w px wide (gpu: the spectrum's pixels are the shader's, drawn under the shapes; otherwise the shapes lay them). */
function build(n: DopNote, tool: Tool, w: number, pal: Palette, gpu: boolean): { m: DopplerModel; frame: Frame } {
  const m = new DopplerModel({ probe: n.probe, gate: n.gate, params: n.params });
  m.gpu = gpu; m.dpr = gpu ? PRINT_DPR : 1;
  m.configure(tool);
  m.ovTop = TOP;
  m.ingest({ clock: 'hemo', running: false, speed: 1, settling: false, morphing: false, parkSecs: 0, D: n.D, Q: n.Q, metrics: {} }, feedOf(n));
  // (the window is the one a 330 px card starts on, 3 s, whatever width the notes lay the picture out at: a wider page would pick 6 s and show a second sweep of the same recording)
  m.pickWindow(WINDOW_W - (PAD_L as number) - (PAD_R as number));
  return { m, frame: m.frameFor(w, BOX_H, 0, dopplerChartName(m.mode), pal.has('doppler') ? pal.tok('doppler') : undefined) };
}

/** Draws a recording's spectrum with the app's shader ahead of the notes (made once for each note; the page that writes the notes cannot wait for a drawing). */
export async function prepareSpectrum(n: DopNote, tool: Tool, w: number, pal: Palette): Promise<boolean> {
  const { m } = build(n, tool, w, pal, true);
  return m.spec ? makeSpectrum(n, m.spec, w, BOX_H) : false;
}

/** The frame of a slide's Doppler at rest on its recording, w px wide. With the app's own spectrum made ahead (prepareSpectrum) the picture is the black monitor, its corners rounded to the card's
 *  own (a spectral Doppler is an image, and a textbook prints it as one), with the scale, the baseline and the marks over it as vector; otherwise the stand-in from shapes. */
export function dopplerPaperFrame(n: DopNote, tool: Tool, w: number, pal: Palette): Frame {
  const { m, frame } = build(n, tool, w, pal, true);
  // (the shader's display: a recording shown as a spectrum and as color is two pictures)
  const href = spectrumOf(n, m.mode === 'spectrum' ? 0 : m.mode === 'velocity' ? 1 : 2);
  if (href) return { ...frame, caption: dopplerCaption(n, m.mode), picture: { href, x: 0, y: 0, w, h: BOX_H, r: 12 } };
  const stand = build(n, tool, w, pal, false);
  return { ...onPaperFrame(stand.frame, pal), caption: dopplerCaption(n, stand.m.mode) };
}

export function DopplerPaper({ note, tool }: { note: DopNote; tool: Tool }) {
  const label = dopplerChartName(dopModeOf((tool as { mode?: string } | null | undefined)?.mode));
  return <Chart tag="doppler-paper" label={label} glide={false} deps={[note, tool]} build={(c) => dopplerPaperFrame(note, tool, c.w, c.pal)} />;
}
