// What the reader's page (run.ts) and the notes' figure frame (frame-child.ts) say to each other, one message at a time over postMessage on the same origin. Pure.
export type FigureMsg =
  /** the frame's app has begun to run */
  | { nf: 'hello' }
  /** the page asks the frame to open a talk */
  | { nf: 'start'; deck: string }
  /** the talk is open in the frame */
  | { nf: 'ready' }
  /** the page asks for the figure of block `i`: the end of slide `slide` (its title for the figure's screen reader words) */
  | { nf: 'take'; i: number; slide: string; title: string }
  /** figure `i`, drawn */
  | { nf: 'shot'; i: number; svg: string }
  /** figure `i` could not be drawn (it prints none, never a wrong one) */
  | { nf: 'miss'; i: number; why: string }
  /** the frame could not open the talk at all */
  | { nf: 'failed'; why: string }
  /** the page is done with the frame */
  | { nf: 'stop' };

const str = (v: unknown): v is string => typeof v === 'string';
const int = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;

/** A message of this protocol, well formed (anything else on the channel is ignored). */
export function isFigureMsg(v: unknown): v is FigureMsg {
  if (!v || typeof v !== 'object') return false;
  const m = v as Record<string, unknown>;
  switch (m.nf) {
    case 'hello': case 'ready': case 'stop': return true;
    case 'start': return str(m.deck);
    case 'take': return int(m.i) && str(m.slide) && str(m.title);
    case 'shot': return int(m.i) && str(m.svg) && m.svg.startsWith('<svg');
    case 'miss': return int(m.i) && str(m.why);
    case 'failed': return str(m.why);
    default: return false;
  }
}
