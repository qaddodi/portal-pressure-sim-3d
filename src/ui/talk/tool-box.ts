// The kind on a data card's tool box (original presenter-tools.js: `box.dataset.kind`): the slide's tool kind, the procedure's graph taking the flow-time chart's box. None for a slide with no tool.
import type { Slide } from '../../decks/schema.ts';

// A summary on the plane (visual: 'plane') has no tool but still needs the box: the box measures the room its centred panel leaves the picture
// and hands it down (tool-room.ts), so the plot gives up height before the panel's fit has to zoom (charts/plane/frame.ts: never taller than the room).
// With no box the room was 0 and Masld 10 stood 38 px past its panel at 440 x 736, the fit already at its 12 px floor.
export const toolBoxKind = (slide: Pick<Slide, 'tool' | 'visual'>): string | null => {
  if (slide.tool) return slide.tool.kind === 'evgraph' ? 'flowtime' : slide.tool.kind;
  return slide.visual === 'plane' ? 'plane-summary' : null;
};
