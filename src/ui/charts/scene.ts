// What a chart is, as data: a Frame, the display list of one moment of one chart. A chart's model is a pure function (inputs, palette, width) → Frame;
// the renderer (gl.ts) draws the shapes on the GPU and the text layer (text-layer.ts) writes the words over them with transform and opacity only.
// Coordinates are CSS px inside the chart's own box (0,0 top left).
import type { Rgba } from './colour.ts';

export interface Pen {
  color: Rgba;
  /** line width, px */
  w: number;
  /** dash lengths, px: [on, off, ...] */
  dash?: readonly number[];
  cap?: 'butt' | 'round';
  join?: 'miter' | 'round';
}

/** `zone`: a tint that is data (a plane's zone, named by its key), never the card's ground, so paper keeps it. `square`: a zone background kept a plain rectangle on paper too (owner, 18 Dec 2026). */
export interface RectShape {
  k: 'rect'; x: number; y: number; w: number; h: number; r?: number; fill?: Rgba; pen?: Pen; key?: string; zone?: boolean; square?: boolean;
}
export interface LineShape { k: 'line'; x1: number; y1: number; x2: number; y2: number; pen: Pen; key?: string }
/** A polyline or polygon. pts is [x0, y0, x1, y1, …]. A fill needs closed. */
export interface PathShape { k: 'path'; pts: readonly number[]; closed?: boolean; fill?: Rgba; pen?: Pen; key?: string }
/** The area between two polylines of the same length, in the same order along x: a series' area, a band. */
export interface BandShape { k: 'band'; top: readonly number[]; bottom: readonly number[]; fill: Rgba; key?: string; square?: boolean }
export interface CircleShape { k: 'circle'; cx: number; cy: number; r: number; fill?: Rgba; pen?: Pen; key?: string }
/** A radial gradient: `stops` from the centre out (r ascending, the first may be 0), each its own colour, blended smoothly between (the picture's soft round things: a wall lit by a tip light, a dome, a spot). */
export interface RadialShape { k: 'radial'; cx: number; cy: number; stops: readonly { r: number; c: Rgba }[]; key?: string }
/** A strip of columns with a colour on every vertex, blended between them on the GPU (a vessel coloured by pressure along its length and lit across it): `xs` the columns' x, each column
 *  `rows` vertices top to bottom, `ys` their y (column-major: column i row j at i * rows + j) and `cs` their colours, straight (not premultiplied) rgba, four numbers a vertex. */
export interface GridShape { k: 'grid'; rows: number; xs: readonly number[]; ys: readonly number[]; cs: readonly number[]; key?: string }
/** Everything after this, up to the matching unclip, is drawn only inside the rounded rectangle (a plot's rounded panel). One clip at a time. */
export interface ClipShape { k: 'clip'; x: number; y: number; w: number; h: number; r?: number }
export interface UnclipShape { k: 'unclip' }

export interface TextShape {
  k: 'text';
  /** the anchor point: where the text sits horizontally (per `anchor`) and its baseline or middle vertically (per `baseline`) */
  x: number; y: number;
  s: string;
  size: number;
  weight?: number;
  color: Rgba;
  /** a measured value set under its column (a flowsheet's cell), never a number of a scale: a row of them is no axis */
  reading?: boolean;
  anchor?: 'start' | 'middle' | 'end';
  baseline?: 'alphabetic' | 'middle' | 'top';
  /** the family: the app's two, or 'math' (STIX Two Math, the one maths exception: an equation's letters, docs/approved/type.md) */
  font?: 'ui' | 'display' | 'math';
  /** a stroke laid under the letters in the plot's colour so a word reads over any fill (paint-order: stroke) */
  halo?: { color: Rgba; w: number };
  upper?: boolean;
  /** letter spacing, em */
  ls?: number;
  italic?: boolean;
  /** tabular figures: only a count that runs in place and must hold its width (the timeline's clock). Every other word is proportional: a tabular "1" is a full-width cell, so ">10" read ">1 0" (23 Nov review). */
  tab?: boolean;
  /** the word turned this many degrees about its anchor point (the station names of a narrow chart, -30) */
  rot?: number;
  /** opacity 0..1 (a label that fades, never slides) */
  alpha?: number;
  key?: string;
  /** the words this one is leaving, on a frame blended mid-glide only (morph.ts): the text layer rolls a number from them,
   *  or crosses other words over (rec 74). A drawn frame of its own never has it. */
  was?: string;
  /** the vessel this word names, as a link key (link.ts, rec 84): pointing at the word lights the vessel on the figure, and the vessel pointed at on the figure marks the word */
  link?: string;
  /** a linked word drawn on a coloured fill (a flows bar's segment, in the segment's contrast ink): pointing at it lights the vessel, but the figure's pointing never retints it (the accent
   *  on the segment's own tone would not read) */
  linkQuiet?: boolean;
}

export type Shape = RectShape | LineShape | PathShape | BandShape | CircleShape | RadialShape | GridShape | ClipShape | UnclipShape | TextShape;

/** A line chart's values at one place across it (frame px): where the hairline stands, what the place is called and each line's point and words. */
export interface ReadAt { x: number; top: number; bottom: number; head: string; dots: readonly { y: number; s: string; color: Rgba }[] }
/** A module's own reading function and the frame's numbers for it: two builds of one frame stay equal as data (a closure would not). */
export interface Read { of: (data: never, x: number) => ReadAt; data: unknown }
export const readable = <D>(of: (data: D, x: number) => ReadAt, data: D): Read => ({ of: of as Read['of'], data });
export const readAt = (r: Read, x: number): ReadAt => (r.of as (data: unknown, x: number) => ReadAt)(r.data, x);

export interface Frame {
  /** the box, px */
  w: number;
  h: number;
  /** the height the chart WANTS, px, when it was held to a room shorter than that (Plan 43): the card judges its pair by it, never by the height the chart was squeezed to */
  want?: number;
  shapes: readonly Shape[];
  /** the values under the iPhone remote's finger (ui/deck/remote/remote-read.ts); in the frame's own px as built, never scaled */
  read?: Read;
  /** the chart in a sentence, for a screen reader (the picture is aria-hidden) */
  label: string;
  /** on paper, a chart too wide for a column to print its words at a readable size (an algorithm of five slots or more): laid out at this width, px, and printed at its natural size across both
   *  columns (notes-pages.ts wideStep), its words as large as the app's */
  wide?: number;
  /** on paper, one of the pictures of a card that prints as a row across both columns (the stent's tube and its pressure profile, side by side): handout.ts sets them in one wide figure */
  row?: true;
  /** on paper, the source the chart no longer prints under itself ("Baveno VIII Fig. 2"): the printed notes put it in the block's source line, once */
  cite?: string;
  /** a chart laid out on time (a trace, the EKG paper): it moves by itself from one frame to the next, so it is never blended with the frame before it (painter.ts `glides`):
   *  blend() pairs the shapes by their place in the list, and when a line of the paper leaves the left edge every line is paired with its neighbour and glides the wrong way */
  scrolls?: true;
  /** a live chart that eases its numbers: the frame at rest on its goal, which the hidden table is read from (the drawn frame is mid-glide, its words are not the numbers the chart is aimed at) */
  tableOf?: Frame;
  /** the chart's numbers are still being worked out: the frame is the box it will fill with one quiet line saying so (fit.ts waitingFrame); Chart.tsx marks its host `data-chart-waiting` */
  pending?: true;
  /**
   * on paper, a picture the chart's own shapes lie over (the Doppler's spectrum, drawn with the app's shader: ui/tests/doppler/print-gl.ts):
   * a raster address and the box it fills, its corners rounded to `r`
   */
  /** on paper, the figure's caption as a textbook words it (the printed notes set it after "Fig. N"): what is plotted, never a reading */
  caption?: string;
  picture?: { href: string; x: number; y: number; w: number; h: number; r?: number };
}

/** A length of the chart's box under its card's fit (`.pz-curve { height: cv-h * var(--pz-fit) }`): a height by the chart's own aspect, or one the card gives it.
 *  A chart under a fit is built at the screen's width and scaled back (fit-frame.ts buildFitted), so its words keep their size; a length in the box's own pixels is then times the fit, in the
 *  built frame's pixels, so the picture keeps the room the card's fit gave it (iPhone: 53 px cut on the stent slides, a height read off the unzoomed width). */
export const fitHeight = (h: number, c: { fit?: number }): number => (c.fit && c.fit > 0 && c.fit < 1 ? h * c.fit : h);

/** The same for a room the card leaves (a length that may be absent: absent stays absent). */
/** On paper, the height the page asks of a chart where it is taller than the chart's own (decisions.md, figures take the blank); else its own. */
export const paperAsk = (own: number, c: { paper?: boolean; paperH?: number }): number => (c.paper && c.paperH && c.paperH > own ? c.paperH : own);
export const fitRoom = (r: number | undefined, c: { fit?: number }): number | undefined => (r === undefined ? r : fitHeight(r, c));

export const pen = (color: Rgba, w = 1, extra: Partial<Pen> = {}): Pen => ({ color, w, ...extra });

/** A frame drawn k times as large, every length of it (coordinates, sizes, pens, dashes, halos). A chart laid out at the screen's own pixels and scaled by 1/fit comes out, under its card's
 *  zoom, at the size it was laid out in: the words of a chart that must never be under 12 px on the screen stay 12 px, whatever the card's fit. */
export function scaleFrame(f: Frame, k: number): Frame {
  if (k === 1) return f;
  const pen = (p: Pen | undefined): Pen | undefined => (p ? { ...p, w: p.w * k, ...(p.dash ? { dash: p.dash.map((d) => d * k) } : {}) } : p);
  const xs = (a: readonly number[]) => a.map((v) => v * k);
  const one = (s: Shape): Shape => {
    switch (s.k) {
      case 'rect': return { ...s, x: s.x * k, y: s.y * k, w: s.w * k, h: s.h * k, ...(s.r !== undefined ? { r: s.r * k } : {}), pen: pen(s.pen) };
      case 'line': return { ...s, x1: s.x1 * k, y1: s.y1 * k, x2: s.x2 * k, y2: s.y2 * k, pen: pen(s.pen)! };
      case 'path': return { ...s, pts: xs(s.pts), pen: pen(s.pen) };
      case 'band': return { ...s, top: xs(s.top), bottom: xs(s.bottom) };
      case 'circle': return { ...s, cx: s.cx * k, cy: s.cy * k, r: s.r * k, pen: pen(s.pen) };
      case 'radial': return { ...s, cx: s.cx * k, cy: s.cy * k, stops: s.stops.map((t) => ({ ...t, r: t.r * k })) };
      case 'grid': return { ...s, xs: xs(s.xs), ys: xs(s.ys) };
      case 'clip': return { ...s, x: s.x * k, y: s.y * k, w: s.w * k, h: s.h * k, ...(s.r !== undefined ? { r: s.r * k } : {}) };
      case 'unclip': return s;
      case 'text': return { ...s, x: s.x * k, y: s.y * k, size: s.size * k, ...(s.halo ? { halo: { ...s.halo, w: s.halo.w * k } } : {}) };
    }
  };
  return { ...f, w: f.w * k, h: f.h * k, ...(f.want !== undefined ? { want: f.want * k } : {}), shapes: f.shapes.map(one) };
}
