// The lazy bakes' one queue. Much of the figure is made the first time it is asked for: an organ's edge mask (the FibroScan probe), the oesophagus's middle (the scope and the bands),
// each procedure's catheter (its tube laid along the whole route). Asked for inside a frame, each was a one-off frame of 15 to 200 ms in node, 40 ms and more on an iPhone, the first time
// a person opened that instrument or played that procedure (iPhone ?perf at 217769e4: 42 ms in "camera: scene probes" as the Doppler came up; tests/first-open-spikes.test.ts walks them all).
// Every such cache says here how to fill it ahead; the quiet background fills them one a slice after the first picture (Stage.tsx), so the first ask finds it made. A cache that is asked for
// before its turn is filled by the ask, as before, and its job then finds nothing to do. Nothing drawn changes: the same work, done earlier.

/** `run`: true while there is more of it, 'later' when it waits on something else (it goes to the back of the queue). */
export interface Job { tag: string; run(): boolean | 'later' | void }
const queue: Job[] = [];
const named = new Set<string>();

/**
 * Fills a lazy cache ahead of its first ask (once per tag; a tag asked again is ignored). `run` must be safe to call when the cache is already filled, and change nothing that is drawn.
 * A step is held to about a millisecond or two (tests/first-open-spikes.test.ts fails a step over its budget): a cache that takes longer is made in steps, `run` returning true while
 * there is more (`stepsOf`), so the quiet slot can give the page its frames between them.
 */
export function prepareAhead(tag: string, run: Job['run']): void {
  if (named.has(tag)) return;
  named.add(tag); queue.push({ tag, run });
}
/** What the last step filled, for ?perf's slow background steps. */
export let preparedLast = '';
/** Fills one cache; true while more are queued. */
export function prepareStep(): boolean {
  const j = queue.shift();
  if (!j) return false;
  preparedLast = j.tag;
  let more: boolean | 'later' | void = false;
  try { more = j.run(); } catch { /* (left to its own first ask, which says why) */ }
  if (more === true) queue.unshift(j);
  else if (more === 'later') queue.push(j);
  return queue.length > 0;
}
/** A stepwise build as a job: each call takes one step of the generator (made at the first call); true while it has more. */
export function stepsOf(make: () => Generator<void, unknown, void>): () => boolean {
  let g: Generator<void, unknown, void> | null = null;
  return () => { g ??= make(); return !g.next().done; };
}
/** A build with nothing to do (a cache whose source is not there). */
export function* nothing(): Generator<void, void, void> { /* (nothing to make) */ }
/** The caches not filled yet. */
export const preparePending = (): number => queue.length;
