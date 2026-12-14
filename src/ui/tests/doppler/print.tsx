// The Doppler on paper (the printed lecture notes; owner, 1 Dec 2026: "every card we can add"). The slide's own spectrum, drawn by the very model the card runs (model.ts frameFor), from the
// recording the build made of the slide's own state (charts/baked/notes-make.ts): the model reads it from a feed of its own and a source of its own, so printing never touches the live app's
// record, probe or stores. The picture is the card's, written as SVG shapes (no GPU), on the app's light paper like every monitor on the notes, not the bedside's black.
import { Chart } from '../../charts/Chart.tsx';
import type { Frame, Shape } from '../../charts/scene.ts';
import type { Palette } from '../../charts/palette.ts';
import type { Rgba } from '../../charts/colour.ts';
import { SampleFeed } from '../feed.ts';
import { DopplerModel, dopModeOf, dopplerChartName } from './model.ts';
import { PAD_L, PAD_R, EI } from './copied/doppler-tables.copied.js';
import { EDGES } from '../../../engine/hales/portal/topology.js';
import { lcFirst } from '../../../engine/hales/portal/lc-first.js';
import { samplesOf, type DopNote } from '../../charts/baked/notes.ts';
import { canPicture, spectrumPicture, PRINT_DPR } from './print-gl.ts';

/** The picture's height at the notes' chart width (the card's 1.6 to 1 box), and the room over the trace the card gives its words (2D --dop-ov: the strip). */
const BOX_H = 200, TOP = 12;
type Tool = Parameters<DopplerModel['configure']>[0];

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

/** The frame of a slide's Doppler at rest on its recording, w px wide. Where a picture can be made (a page with WebGL2) the spectrum is the app's own, drawn with its shader into the black monitor
 *  (rounded, the app's look: a spectral Doppler is an image, and a textbook prints it as one) with the scale, the baseline and the marks over it as vector; otherwise the stand-in from shapes. */
/** The figure's caption in a textbook's words: the mode, the vessel it samples and what the axes are; never a reading (the figure shows them, the slide's key line says them once). */
export function dopplerCaption(n: DopNote, mode: string): string {
  const vessel = String((EDGES as Record<number, { label?: string }>)[(EI as Record<string, number>)[n.probe]!]?.label ?? '').trim();
  const what = mode === 'velocity' ? 'Colour Doppler' : mode === 'variance' ? 'Variance Doppler' : 'Spectral Doppler';
  const of = vessel ? ` of the ${lcFirst(vessel)}` : '';
  const colour = mode === 'velocity' ? ' Flow toward the probe is orange-red and away from it blue.' : '';
  return `${what}${of}: velocity (cm/s) against time.${colour}`;
}

export function dopplerPaperFrame(n: DopNote, tool: Tool, w: number, pal: Palette): Frame {
  const m = new DopplerModel({ probe: n.probe, gate: n.gate, params: n.params });
  const make = (gpu: boolean): Frame => {
    m.gpu = gpu; m.dpr = gpu ? PRINT_DPR : 1;
    m.configure(tool);
    m.ovTop = TOP;
    m.ingest({ clock: 'hemo', running: false, speed: 1, settling: false, morphing: false, parkSecs: 0, D: n.D, Q: n.Q, metrics: {} }, feedOf(n));
    m.pickWindow(w - (PAD_L as number) - (PAD_R as number));
    return m.frameFor(w, BOX_H, 0, dopplerChartName(m.mode), pal.has('doppler') ? pal.tok('doppler') : undefined);
  };
  if (canPicture()) {
    const f = make(true), href = m.spec ? spectrumPicture(m.spec, w, BOX_H) : null;
    if (href) return { ...f, caption: dopplerCaption(n, m.mode), picture: { href, x: 0, y: 0, w, h: BOX_H, r: 12 } };
  }
  return { ...onPaperFrame(make(false), pal), caption: dopplerCaption(n, m.mode) };
}

export function DopplerPaper({ note, tool }: { note: DopNote; tool: Tool }) {
  const label = dopplerChartName(dopModeOf((tool as { mode?: string } | null | undefined)?.mode));
  return <Chart tag="doppler-paper" label={label} glide={false} deps={[note, tool]} build={(c) => dopplerPaperFrame(note, tool, c.w, c.pal)} />;
}
