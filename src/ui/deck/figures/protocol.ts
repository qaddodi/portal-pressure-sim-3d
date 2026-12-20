// What the notes page (notes-page.ts) and its Mac-size figure frame (frame-walk.ts) say to each other, one message at a time over postMessage on the same origin. Pure.
export type FigureMsg =
  /** the frame's app is up */
  | { nf: 'hello' }
  /** the page asks the frame to walk a talk and draw the figures of `asks` (block ids, in order), at `ratio` times the frame's CSS size */
  | { nf: 'start'; deck: string; ratio: number; only?: string[] }
  /** figure `i` is being drawn now */
  | { nf: 'at'; i: number }
  /** figure `i`, drawn; `block` is the figure's own key (the page files it by that: the frame's list can differ from the page's, a slide cut into cards at the frame's size, not the page's) */
  | { nf: 'shot'; i: number; block?: string; svg: string }
  /** an instrument's picture of a slide (the scope), drawn in the frame at the slide's state: `key` is `scope:<slide id>` or `abdomen:<slide id>` (isInstrumentKey) */
  | { nf: 'extra'; key: string; svg: string }
  /** figure `i` could not be drawn (it prints none, never a wrong one) */
  | { nf: 'miss'; i: number; block?: string }
  /** every figure has been asked for */
  | { nf: 'done' }
  /** the frame could not walk the talk at all */
  | { nf: 'failed'; why: string }
  /** draw no more */
  | { nf: 'stop' }
  /** the frame asks to be made wide (WIDE_FRAME) for the figures of a wide view, or the Mac's size again; the page answers `sized` once it is */
  | { nf: 'size'; wide: boolean }
  | { nf: 'sized' };

/** The start of the key an instrument's picture is kept under beside the slides' figures (a block id never starts so): `scope:<slide id>`, `abdomen:<slide id>`. */
export const INSTRUMENT_KINDS = ['scope', 'abdomen'] as const;
export type InstrumentKind = (typeof INSTRUMENT_KINDS)[number];
export const isInstrumentKey = (k: string): boolean => INSTRUMENT_KINDS.some((i) => k.startsWith(`${i}:`));
/** The slide an instrument's key is of. */
export const slideOfKey = (k: string): string => k.slice(k.indexOf(':') + 1);

const str = (v: unknown): v is string => typeof v === 'string';
const int = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;

/** A message of this protocol, well formed (anything else on the channel is ignored). */
export function isFigureMsg(v: unknown): v is FigureMsg {
  if (!v || typeof v !== 'object') return false;
  const m = v as Record<string, unknown>;
  switch (m.nf) {
    case 'hello': case 'done': case 'stop': case 'sized': return true;
    case 'size': return typeof m.wide === 'boolean';
    case 'start':
      return str(m.deck) && typeof m.ratio === 'number' && m.ratio >= 1 && m.ratio <= 3
        && (m.only === undefined || (Array.isArray(m.only) && m.only.every(str)));
    case 'at': return int(m.i);
    case 'miss': return int(m.i) && (m.block === undefined || str(m.block));
    case 'shot': return int(m.i) && (m.block === undefined || str(m.block)) && str(m.svg) && m.svg.startsWith('<svg');
    case 'extra': return str(m.key) && isInstrumentKey(m.key) && str(m.svg) && m.svg.startsWith('<svg');
    case 'failed': return str(m.why);
    default: return false;
  }
}
