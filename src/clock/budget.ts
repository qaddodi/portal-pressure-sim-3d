// THE frame budget (spike plan, 10 Dec, Part 2 section B), in iPhone 18 Pro Max milliseconds. One table, read by three things: the budget ledger in ?perf (clock/ledger.ts), the background
// slot's step count (clock/idle.ts) and the walk that holds every part of every frame to it in node (tests/frame-cost-walk.test.ts, at half these numbers: node runs about twice a phone).
// Safari on the iPhone draws 60 frames a second by default, so a frame has 16.7 ms. The app's own work gets 8 ms on a typical frame and never more than 12; the rest is Safari's and the chip's.
// A row names a part of a frame by the clock's own keys (`phase: system`, and a system's parts as `phase: owner part`, frame.ts noteParts): no new names, so a ledger line reads like a slow frame's.

/** One frame at 60 Hz, ms. */
export const FRAME_MS = 16.7;
/**
 * Node runs the same code about twice as fast as the phone (tamponade 395 ms on the phone against 256 in node, the Doppler's 42 against 20 to 30): a node ceiling is a phone budget divided
 * by this. ?perf's calibration line (clock/calibrate.ts) measures the real factor on each device.
 */
export const NODE_SPEEDUP = 2;
/** One step of a background job, ms on the phone: a step is one task between two frames, so a longer one is a held page (tamponade, 395 ms as one step, iPhone ?perf at 6425ffe6). */
export const STEP_CAP_MS = 8;

export interface BudgetRow {
  /** the ledger's name for the row, as the clock keys it (`camera`, `render: r3f`) or a short phrase where it is a sum */
  key: string;
  /** what it is, in a few words, for the report */
  what: string;
  /** ms a typical frame may spend */
  typical: number;
  /** ms no frame after the lift may spend */
  cap: number;
}

/** The whole frame's own work (every phase), ms. */
export const OWN_WORK: BudgetRow = { key: 'own work', what: 'all of the app\'s own work in a frame', typical: 8, cap: 12 };

/** Each phase, as a sum of its systems (frame.ts PHASES). */
export const PHASE_BUDGETS: readonly BudgetRow[] = [
  { key: 'engine', what: 'adopting a model frame', typical: 0.5, cap: 2 },
  { key: 'tween', what: 'eases, gestures and card moves', typical: 0.5, cap: 2 },
  { key: 'camera', what: 'the figure\'s systems, all together', typical: 2, cap: 4 },
  { key: 'render', what: 'charts, hand-over and the draw', typical: 5, cap: 8 },
  { key: 'tags', what: 'labels and captions', typical: 1, cap: 2 },
];

/** Named systems inside a phase. */
export const SYSTEM_BUDGETS: readonly BudgetRow[] = [
  { key: 'render: r3f', what: 'the figure\'s draw (veil map, organ pass, vessel pass)', typical: 4, cap: 6 },
];

/**
 * Any ONE of the figure's own systems (`camera: scene shapes`, `camera: scene disease`, ...): a key under this prefix with no further space. A nested part
 * (`camera: scene micro lobule 3d update`) is inside its owner and is not held on its own.
 */
export const SCENE_SYSTEM_PREFIX = 'camera: scene ';
export const SCENE_SYSTEM: Omit<BudgetRow, 'key'> = { what: 'any one of the figure\'s systems', typical: 1.5, cap: 3 };

/** The row a clock key is held to (a phase name, a named system, or one of the figure's systems), or null when the key has no budget of its own. */
export function rowOf(key: string): BudgetRow | null {
  for (const r of PHASE_BUDGETS) if (r.key === key) return r;
  for (const r of SYSTEM_BUDGETS) if (r.key === key) return r;
  if (key.startsWith(SCENE_SYSTEM_PREFIX) && !key.slice(SCENE_SYSTEM_PREFIX.length).includes(' ')) return { key, ...SCENE_SYSTEM };
  return null;
}

/** A phone budget as a node ceiling. */
export const nodeMs = (phoneMs: number): number => phoneMs / NODE_SPEEDUP;
