// The Doppler on paper (the printed lecture notes; owner, 1 Dec 2026: "every card we can add"). The slide's own spectrum, drawn by the very model the card runs (model.ts frameFor), from the
// recording the build made of the slide's own state (charts/baked/notes-make.ts): the model reads it from a feed of its own and a source of its own, so printing never touches the live app's
// record, probe or stores. The picture is the card's, written as SVG shapes (no GPU), on the app's light paper like every monitor on the notes, not the bedside's black.
import { Chart } from '../../charts/Chart.tsx';
import { dopModeOf, dopplerChartName } from './model.ts';
import type { DopNote } from '../../charts/baked/notes.ts';
import type { StripAxis } from './print-axis.ts';
import { dopplerPaperFrame } from './print-frame.ts';
import type { Tool } from './print-build.ts';
export { dopplerFlow, dopplerAxisOf, talkAxes, type Tool } from './print-build.ts';
export { onPaperFrame, dopplerNoFlowLine, dopplerCaption, prepareSpectrum, dopplerPaperFrame } from './print-frame.ts';

export function DopplerPaper({ note, tool, axis = null }: { note: DopNote; tool: Tool; axis?: StripAxis | null }) {
  const label = dopplerChartName(dopModeOf((tool as { mode?: string } | null | undefined)?.mode));
  return <Chart tag="doppler-paper" label={label} glide={false} deps={[note, tool, axis]} build={(c) => dopplerPaperFrame(note, tool, c.w, c.pal, axis)} />;
}
