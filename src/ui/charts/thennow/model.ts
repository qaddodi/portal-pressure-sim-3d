// Then and now (the Course card, owner's rec 32, 1 Dec 2026): the approved arrow table (docs/approved/comparison-table.md) between the moment Compare pinned and the patient on screen now.
// Two rows, Then and Now; six columns. Then prints its numbers (the reference row); Now is arrows against Then and nothing else, in the table's own colours (green better, red worse), and
// a change of less than 10 % reads as unchanged (the level dash) in every column, as the table's pressures already do (table-model.ts UNCHANGED_UNDER). The cells come from the table's own
// model (talk/table-model.ts tableModel: one source for the arrows, the colours and the words); only the 10 % rule is added here, for the columns the table steps finer.
import { tableModel, type Cell, type Fp, type ResolvedRow, type TableModel } from '../../talk/table-model.ts';
import { atShown, effOf, fpv } from '../../deck/from2d/table-marks.js';
import { fmt } from '../fmt.ts';
import { RESPONSE_CUT, RESPONSE_HVPG_AT } from '../../cards/ratings.ts';
import { hvpgNotMeasurable } from '../../cuts.ts';
import { PPG_CUTS } from '../../../engine/hales/portal/pressure-cuts.js';

/** The columns: the readings the table prints, with the heads this card gives them (the table's own "Flow (Q)" and "Shunted" read less plainly beside a name). */
export const COLS: readonly { k: string; head: string }[] = [
  { k: 'hvpg', head: 'HVPG' }, { k: 'ppg', head: 'PPG' }, { k: 'pvFlow', head: 'Portal flow' }, { k: 'shunt', head: 'Shunted share' }, { k: 'map', head: 'MAP' }, { k: 'hr', head: 'HR' },
];
/** A change under this share of Then reads as unchanged. */
export const UNCHANGED_UNDER = 0.1;

export interface ThenNow { model: TableModel; heads: string[]; then: boolean }

/** What each column prints for a patient: the mean arterial pressure by itself (the table's blood pressure "111/59 (86)" does not fit a sixth of a card), the rest as the table prints them. */
function printed(k: string, f: Fp, text: string): string {
  return k === 'map' ? (Number.isFinite(f.map) ? String(Math.round(f.map as number)) : '—') : text;
}

/** The card's table. `then`: the pinned moment's fingerprint (null with none pinned: its numbers read "—" and Now has nothing to compare with, the card the same size). */
export function thenNow(then: Fp | null, now: Fp | null, thenName: string, nowName: string): ThenNow {
  const rows: ResolvedRow[] = [
    { spec: { key: 'then', ref: true }, i: -1, f: then ?? now, title: thenName, kicker: '' },
    { spec: { key: 'now' }, i: -1, f: now, title: nowName, kicker: '' },
  ];
  const model = tableModel({ cols: COLS.map((c) => c.k), of: [], vs: 'first', asc: false }, rows);
  for (const [n, row] of model.rows.entries()) {
    const f = n === 0 ? then ?? now : now;
    row.cells = row.cells.map((c: Cell): Cell => {
      if (n === 0) return then ? { ...c, text: printed(c.k, f!, c.text) } : { ...c, text: '—', sr: 'not pinned' };
      if (c.kind !== 'dir' || !then || !f) return then ? c : { ...c, kind: 'blank', sr: 'nothing pinned to compare with' };
      // (the 10 % rule for every column: the shown numbers, as the arrows are worked from them)
      const a = atShown(c.k, fpv(c.k, f)), b = atShown(c.k, fpv(c.k, then));
      const calm = a == null || b == null || Math.abs(a - b) < UNCHANGED_UNDER * Math.max(Math.abs(b), 1e-6);
      const text = printed(c.k, f, c.text);
      return calm ? { ...c, text, arrow: 0, eff: null, rate: null, sr: `unchanged, ${text}` } : { ...c, text, arrow: c.arrow, eff: effOf(c.k, c.arrow) };
    });
  }
  return { model, heads: COLS.map((c) => c.head), then: !!then };
}

/** The legend under the table, and what it says before a moment is pinned (both stand in the card at once, one hidden, so the card is the height of the longer). */
export const LEGEND = `↑ higher, ↓ lower than then; ↑↑ ↓↓ a relative change of ≥40%; • unchanged (within ${Math.round(UNCHANGED_UNDER * 100)}%). Green better, red worse.`;
export const NOT_PINNED = 'Nothing is pinned yet. Pin a moment, change something, and this card says what changed.';
/** The accent words that end the empty line: they pin the moment on screen, by Compare's own pin. */
export const PIN_WORDS = 'Pin this moment';
export const fmtN = fmt;

/** The TIPS target the decks teach for a variceal indication (a PPG under this, mmHg: table-marks.js tipsGoal, the slides' own "<12 mmHg"). */
export const TIPS_TARGET: number = PPG_CUTS.red;

/** Did it work? One line under the table for the two changes a hepatologist asks that of (rec 73; Baveno VIII and the decks' own targets, one source each):
 *  a TIPS put in since Then reads the PPG against the <12 mmHg target; a fall in the HVPG reads against the response the decks teach (a fall of >=10% in primary prophylaxis, >=20% or an HVPG
 *  <=12 mmHg after a bleed: ratings.ts RESPONSE_CUT and RESPONSE_HVPG_AT). Any other change, and nothing pinned, is null: the card keeps the room (ThenNowCard) and says nothing in it. */
/** The longest the line can run, characters: the card keeps room for two lines of it (charts.css .pz-tn-resp), tests/widget-new-cards.test.ts holds it. */
export const RESPONSE_MAX = 110;
export function responseLine(then: Fp | null, now: Fp | null): string | null {
  if (!then || !now) return null;
  const has = (f: Fp) => Number.isFinite(f.tipsFlow);
  if (has(now) && !has(then)) {
    const a = atShown('ppg', fpv('ppg', then)), b = atShown('ppg', fpv('ppg', now));
    if (a == null || b == null || !Number.isFinite(a) || !Number.isFinite(b)) return null;
    return `PPG ${fmt(a)} to ${fmt(b)} mmHg: ${b < TIPS_TARGET ? 'under' : 'not under'} the <${TIPS_TARGET} mmHg target for a variceal indication.`;
  }
  if (has(now) || has(then) || hvpgNotMeasurable(then as Record<string, unknown>) || hvpgNotMeasurable(now as Record<string, unknown>)) return null;
  const a = atShown('hvpg', fpv('hvpg', then)), b = atShown('hvpg', fpv('hvpg', now));
  if (a == null || b == null || !Number.isFinite(a) || !Number.isFinite(b) || a <= 0) return null;
  const fall = Math.round(((a - b) / a) * 100);
  if (fall < 1) return null;
  const pri = fall >= RESPONSE_CUT.primary, sec = fall >= RESPONSE_CUT.secondary || b <= RESPONSE_HVPG_AT;
  const head = `HVPG fell ${fall}% (${fmt(a)} to ${fmt(b)} mmHg)`;
  const P = RESPONSE_CUT.primary, S = RESPONSE_CUT.secondary, hv = RESPONSE_HVPG_AT;
  if (sec) return `${head}: a response.`;
  if (pri) return `${head}: a response before a bleed (≥${P}%), not after one (≥${S}% or ≤${hv} mmHg).`;
  return `${head}: not a response (≥${P}% before a bleed, ≥${S}% or ≤${hv} mmHg after).`;
}
