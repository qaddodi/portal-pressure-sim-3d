// What the notes page (notes-page.ts) and its Mac-size figure frame (frame-walk.ts) say to each other, one message at a time over postMessage on the same origin. Pure.
export type FigureMsg =
  /** the frame's app is up */
  | { nf: 'hello' }
  /** the page asks the frame to walk a talk and draw the figures of `asks` (block ids, in order), at `ratio` times the frame's CSS size */
  | { nf: 'start'; deck: string; ratio: number }
  /** figure `i` is being drawn now */
  | { nf: 'at'; i: number }
  /** figure `i`, drawn */
  | { nf: 'shot'; i: number; svg: string }
  /** an instrument's picture of a slide (the scope), drawn in the frame at the slide's state: `key` is `scope:<slide id>` (INSTRUMENT_PREFIX) */
  | { nf: 'extra'; key: string; svg: string }
  /** figure `i` could not be drawn (it prints none, never a wrong one) */
  | { nf: 'miss'; i: number }
  /** every figure has been asked for */
  | { nf: 'done' }
  /** the frame could not walk the talk at all */
  | { nf: 'failed'; why: string }
  /** draw no more */
  | { nf: 'stop' };

/** The start of the key an instrument's picture is kept under beside the slides' figures (a block id never starts so). */
export const INSTRUMENT_PREFIX = 'scope:';
export const isInstrumentKey = (k: string): boolean => k.startsWith(INSTRUMENT_PREFIX);

const str = (v: unknown): v is string => typeof v === 'string';
const int = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;

/** A message of this protocol, well formed (anything else on the channel is ignored). */
export function isFigureMsg(v: unknown): v is FigureMsg {
  if (!v || typeof v !== 'object') return false;
  const m = v as Record<string, unknown>;
  switch (m.nf) {
    case 'hello': case 'done': case 'stop': return true;
    case 'start': return str(m.deck) && typeof m.ratio === 'number' && m.ratio >= 1 && m.ratio <= 3;
    case 'at': case 'miss': return int(m.i);
    case 'shot': return int(m.i) && str(m.svg) && m.svg.startsWith('<svg');
    case 'extra': return str(m.key) && m.key.startsWith(INSTRUMENT_PREFIX) && str(m.svg) && m.svg.startsWith('<svg');
    case 'failed': return str(m.why);
    default: return false;
  }
}
