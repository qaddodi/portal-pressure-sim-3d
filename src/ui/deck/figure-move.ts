// Figure mode's hand (docs/approved/figure-mode.md): each key press adds to what is owed, and the figure glides through it on the one clock.
import { clock, type Hold } from '../../clock/frame.ts';
import { reducedMs } from '../../shared/a11y/motion.ts';
import type { ClickAct } from './clicker.ts';
import type { sceneApi } from '../../scene/api.ts';

/** What one press moves, and what each repeat of a held key adds: turn and tilt in canvas px of a drag (0.34° each), slide in CSS px, zoom as a factor. */
export const PRESS = { turn: 17, tilt: 12, slide: 40, zoom: 1.15 }, HELD = { turn: 7, tilt: 5, slide: 16, zoom: 1.035 };
/** The glide's time constant, ms: a press lands in about a quarter of a second. */
export const GLIDE_TAU_MS = 80;   // lint-ok motion-literal: an exponential follow's constant, not a move's duration

type Nudge = Extract<ClickAct, { type: 'nudge' }>;
export interface Owed { turn: number; tilt: number; x: number; y: number; zoom: number }
export const nothingOwed = (): Owed => ({ turn: 0, tilt: 0, x: 0, y: 0, zoom: 0 });

/** A press added to what is owed (the figure follows the arrow, as it follows a dragging hand; zoom is kept as its log). */
export function owe(o: Owed, n: Nudge): Owed {
  const by = n.held ? HELD : PRESS;
  const x = n.dir === 'left' ? -1 : n.dir === 'right' ? 1 : 0, y = n.dir === 'up' ? -1 : n.dir === 'down' ? 1 : 0;
  if (n.dir === 'in' || n.dir === 'out') return { ...o, zoom: o.zoom + (n.dir === 'in' ? 1 : -1) * Math.log(by.zoom) };
  return n.slide ? { ...o, x: o.x + x * by.slide, y: o.y + y * by.slide } : { ...o, turn: o.turn + x * by.turn, tilt: o.tilt + y * by.tilt };
}

export type FigureHands = Pick<typeof sceneApi, 'farHand' | 'farPinch'>;

/** One frame's share of what is owed, moved; what is still owed, or null where the camera is held. */
export function glideStep(o: Owed, dt: number, hands: FigureHands, tau = GLIDE_TAU_MS): Owed | null {
  const last = Math.abs(o.turn) + Math.abs(o.tilt) + Math.abs(o.x) + Math.abs(o.y) < 0.6 && Math.abs(o.zoom) < 0.002;
  const a = last ? 1 : 1 - Math.exp(-dt / tau);
  let ok = true;
  if (o.turn || o.tilt || o.zoom) ok = hands.farHand(o.turn * a, o.tilt * a, Math.exp(o.zoom * a));
  if (ok && (o.x || o.y)) ok = hands.farPinch(0, 0, o.x * a, o.y * a, 1);
  if (!ok) return null;
  return last ? nothingOwed() : { turn: o.turn * (1 - a), tilt: o.tilt * (1 - a), x: o.x * (1 - a), y: o.y * (1 - a), zoom: o.zoom * (1 - a) };
}

const still = (o: Owed): boolean => !o.turn && !o.tilt && !o.x && !o.y && !o.zoom;

/** The mover: `push` a press, `clear` what is owed (a new slide, the 0 key). `held` is told when the camera refuses. */
export function createFigureMover(hands: FigureHands, held: () => void) {
  let owed = nothingOwed(), hold: Hold | null = null;
  const rest = (): void => { owed = nothingOwed(); hold?.release(); hold = null; };
  const off = clock.on('tween', (f) => {
    if (still(owed)) return;
    // (Reduce Motion: the camera's short form, never a jump)
    const next = glideStep(owed, f.motionDt, hands, reducedMs(GLIDE_TAU_MS));
    if (!next) { rest(); held(); return; }
    owed = next;
    if (still(owed)) rest();
  }, -12, { name: 'figure-keys' });
  return {
    push(n: Nudge): void { owed = owe(owed, n); hold ??= clock.hold('figure-keys'); },
    clear: rest,
    dispose(): void { rest(); off(); },
  };
}
