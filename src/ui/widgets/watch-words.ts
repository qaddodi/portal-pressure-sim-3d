// The words of Watch a procedure (docs/approved/card-controls.md, owner's pick B1): its rows, each row's line, the idle words, and the longest line its top can ever say. Pure, so node reads it.
import { MEASURES, PROCS } from '../../scene/procedures/copied/proc-anim.js';
import { ppgWord } from '../../engine/hales/portal/pressure-cuts.js';

type Steps = Record<string, { name: string; steps: string[][] }>;
export const P: Steps = PROCS as Steps;
const M: Steps = MEASURES as Steps;
/** The rows, in order: every treatment the IR card plays, then PPG by IR. Always all of them: one the patient is not offered stays, quieter, so the card never changes size. */
export const WATCH_ROWS: readonly string[] = [...Object.keys(P), 'ppg'];
/** One plain line under each name (the approved mock's words). */
export const WATCH_LINE: Record<string, string> = {
  tips: 'Covered stent from the RHV to the RPV',
  brto: 'Balloon in the gastrorenal shunt, sclerosant behind it',
  bato: 'The same from the portal side',
  ppg: 'IVC through the neck, portal vein through the liver',
};
export const WATCH_IDLE = 'Press a procedure to play it on the figure. Your patient keeps what it does.';
/** The longest line the top can ever say: every step of every procedure and of the PPG's two approaches, and the PPG's result. It is laid in the room unseen, so the room fits it from the
 *  first frame and never grows when a longer step comes. */
export const WATCH_LONGEST = [
  WATCH_IDLE,
  ...Object.values(P).flatMap((p) => p.steps.map((s) => String(s[2]))),
  ...['irivc', 'irpv'].flatMap((k) => M[k]!.steps.map((s) => String(s[2]))),
  ...[0, 4, 8, 12, 16, 24, 40].map((v) => `${ppgWord(v, true)}. PPG = PV − IVC = 00.0 − 00.0 = 00.0 mmHg.`),
].reduce((a, b) => (b.length > a.length ? b : a), '');
