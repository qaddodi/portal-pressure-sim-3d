// The Doppler on paper (the printed lecture notes; owner, 1 Dec 2026: "every card we can add"). The slide's own spectrum, drawn by the very model the card runs (model.ts frameFor), from the
// recording the build made of the slide's own state (charts/baked/notes-make.ts): the model reads it from a feed of its own and a source of its own, so printing never touches the live app's
// record, probe or stores. The picture is the card's, written as SVG shapes (no GPU), on the app's light paper like every monitor on the notes, not the bedside's black.
import { Chart } from '../../charts/Chart.tsx';
import type { Frame, Shape } from '../../charts/scene.ts';
import type { Palette } from '../../charts/palette.ts';
import type { Rgba } from '../../charts/colour.ts';
import { SampleFeed } from '../feed.ts';
import { DopplerModel } from './model.ts';
import { PAD_L, PAD_R } from './copied/doppler-tables.copied.js';
import type { DopNote } from '../../charts/baked/notes.ts';

/** The picture's height at the notes' chart width (the card's 1.6 to 1 box), and the room over the trace the card gives its words (2D --dop-ov: the strip). */
const BOX_H = 200, TOP = 12;
type Tool = Parameters<DopplerModel['configure']>[0];

/** A recording back as the engine's own samples: the first one's time, a step between. */
function feedOf(n: DopNote): SampleFeed {
  const { t0, dt, ch } = n.rec, len = ch.vel?.length ?? ch.ph?.length ?? 0, f = new SampleFeed();
  const t = Array.from({ length: len }, (_, i) => Math.round((t0 + i * dt) * 1e6) / 1e6);
  f.adopt({ jump: false, probe: n.probe, samples: { t, ph: ch.ph, vel: ch.vel, pvVel: ch.pvVel, hvVel: ch.hvVel } } as never);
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

/** The frame of a slide's Doppler at rest on its recording, w px wide. */
export function dopplerPaperFrame(n: DopNote, tool: Tool, w: number, pal: Palette): Frame {
  const m = new DopplerModel({ probe: n.probe, gate: n.gate, params: n.params });
  m.gpu = false; m.dpr = 1;
  m.configure(tool);
  m.ovTop = TOP;
  m.ingest({ clock: 'hemo', running: false, speed: 1, settling: false, morphing: false, parkSecs: 0, D: n.D, Q: n.Q, metrics: {} }, feedOf(n));
  m.pickWindow(w - (PAD_L as number) - (PAD_R as number));
  const f = m.frameFor(w, BOX_H, 0, 'Spectral Doppler', pal.has('doppler') ? pal.tok('doppler') : undefined);
  return onPaperFrame(f, pal);
}

export function DopplerPaper({ note, tool }: { note: DopNote; tool: Tool }) {
  return <Chart tag="doppler-paper" label="Spectral Doppler" glide={false} deps={[note, tool]} build={(c) => dopplerPaperFrame(note, tool, c.w, c.pal)} />;
}
