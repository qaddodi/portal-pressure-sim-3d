// The criteria card's rule list as data (ported from the 2D app's tool-criteria.js): a row as written is read into one shape, a live row is judged
// against the model's reading as its tile prints it, a cut-off and a verdict are split into the parts the card sets in different type.
import { fmt, shown, tile, unitAfter, NOT_SHOWN, type Fingerprint } from '../fmt.ts';
import { scaleOf } from '../../cards/ratings.ts';

export const CRITERIA_MAX = 4;

export type Op = '>=' | '>' | '<=' | '<';

export interface Row {
  text: string;
  /** the text split at ** (odd parts are bold), or null */
  bold: string[] | null;
  note: string | null; lit: boolean; met: boolean | null; cut: string | null; and: string | null;
  key: string | null; op: Op | null; value: number | null; says: string | null;
}

const OPS: Record<Op, (a: number, b: number) => boolean> = { '>=': (a, b) => a >= b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '<': (a, b) => a < b };
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);

/** A row as written, read into one shape; null when it has no words. */
export function criteriaRow(r: unknown): Row | null {
  const o: Record<string, unknown> | null = typeof r === 'string' ? { text: r } : Array.isArray(r) ? { text: r[0], key: r[1], op: r[2], value: r[3] } : r && typeof r === 'object' ? { ...(r as object) } : null;
  if (!o || typeof o.text !== 'string' || !o.text.trim()) return null;
  const live = typeof o.key === 'string' && typeof o.op === 'string' && o.op in OPS && Number.isFinite(+(o.value as number));
  const raw = o.text.trim();
  return {
    text: raw.replace(/\*\*/g, ''), bold: raw.includes('**') ? raw.split('**') : null, note: str(o.note), lit: !!o.lit,
    met: typeof o.met === 'boolean' ? o.met : null, cut: str(o.cut), and: str(o.and),
    key: live ? (o.key as string) : null, op: live ? (o.op as Op) : null, value: live ? +(o.value as number) : null, says: str(o.says),
  };
}

/** The rows a tool shows: its first four rows that have words. */
export const criteriaRows = (t: { rows?: unknown } | null | undefined): Row[] => (Array.isArray(t?.rows) ? (t!.rows as unknown[]).map(criteriaRow).filter((x): x is Row => !!x).slice(0, CRITERIA_MAX) : []);

/** Whether a live row is met by the model (null: no reading). Judged as its tile prints the reading. */
export function criteriaMet(row: Row, fp: Fingerprint | null | undefined): boolean | null {
  const v = row.key ? fp?.[row.key] : null;
  if (v == null || !Number.isFinite(v)) return null;
  return OPS[row.op!](shown(row.key!, v), row.value!);
}

/** A live row's reading as its tile prints it, with the unit. */
export function criteriaReading(row: Row, fp: Fingerprint | null | undefined): string {
  const v = row.key ? fp?.[row.key] : null;
  if (v == null || !Number.isFinite(v)) return NOT_SHOWN;
  const T = tile(row.key!);
  return `${fmt(v * (T?.x ?? 1), T?.d ?? 1)}${unitAfter(T?.u)}`;
}

/** A live row's gauge (R2, owner 27 Nov: "a criterion with a number draws its line on that reading's gauge"): the reading's own scale (its tile's, `scaleOf`), the row's cut-off as a
 *  line on it, the side that does not meet the row shaded, and the patient's dot where the reading stands. Places are 0 to 100 along the track. */
export interface Gauge {
  /** where the cut-off's line stands */
  cut: number;
  /** the side of the line that does not meet the row */
  fail: { left: number; width: number };
  /** where the patient's dot stands; null with no reading (the dot fades out, the track and line stay) */
  now: number | null;
  met: boolean | null;
}

/** The gauge of a row that names a reading and a numeric cut-off; null for any other row, and for a reading with no scale. */
export function criteriaGauge(row: Row, fp: Fingerprint | null | undefined): Gauge | null {
  if (!row.key || row.op == null || row.value == null) return null;
  const s = scaleOf(row.key, fp);
  if (!s || !(s[1] > s[0])) return null;
  // (the scale and the row's cut-off are in the units the tile prints; the model's reading is turned into them, as the tile's own bar does)
  const at = (shownV: number) => Math.min(100, Math.max(0, ((shownV - s[0]) / (s[1] - s[0])) * 100));
  const cut = at(row.value), up = row.op === '>=' || row.op === '>';
  const v = fp?.[row.key];
  const now = v == null || !Number.isFinite(v) ? null : at(v * (tile(row.key)?.x ?? 1));
  return { cut, fail: up ? { left: 0, width: cut } : { left: cut, width: 100 - cut }, now, met: criteriaMet(row, fp) };
}

/** A cut-off in its parts: a comparison sign and a unit in the sans (the serif has no ≥ or ≤), the number in the serif. */
export function cutParts(c: string | null | undefined): { sign: string; num: string; unit: string } | null {
  const m = /^([≥≤<>]?)\s*(.*?)(?:\s+(mmHg|kPa|mL|L|g\/dL|mg\/dL|%|months|mo))?$/.exec(c || '');
  return m && m[2] ? { sign: m[1] || '', num: m[2], unit: m[3] || '' } : null;
}

/** The verdict's bold lead (up to and with its first colon) and the rest. */
export function verdictParts(v: unknown): { bold: string; rest: string } | null {
  const t = str(v);
  if (!t) return null;
  const i = t.indexOf(':');
  return i > 0 ? { bold: t.slice(0, i + 1), rest: t.slice(i + 1).trimStart() } : { bold: '', rest: t };
}

/** A key line as written ('**Indeterminate:** ...' or { text, swatch }), read into its words (odd parts bold) and swatch; null if it has no words. */
export function keyLine(k: unknown): { parts: string[]; swatch: 'hatch' | null; plain: string } | null {
  const o = typeof k === 'string' ? { text: k } : k && typeof k === 'object' ? (k as { text?: unknown; swatch?: unknown }) : null;
  const t = str(o?.text);
  return t ? { parts: t.split('**'), swatch: (o as { swatch?: unknown }).swatch === 'hatch' ? 'hatch' : null, plain: t.replace(/\*\*/g, '') } : null;
}

/** Whether a tool has the case column: a row with a note on the case or a live reading. */
export const criteriaHasCase = (t: { rows?: unknown } | null | undefined): boolean => criteriaRows(t).some((r) => r.note || r.key);

/** The head of the case column. When every live row reads the same measure it is named ("HVPG, this case": a bare "12.4 mmHg" never said which pressure it was, Tipping 6, capture 52ef8e63); a long or mixed
 *  set of names keeps "This case". */
export function criteriaCaseHead(rows: readonly Row[]): string {
  const keys = [...new Set(rows.filter((r) => r.key).map((r) => r.key!))];
  const T = keys.length === 1 ? tile(keys[0]!) : undefined, name = T ? (T.n ?? T.t) : '';
  return name && name.length <= 10 ? `${name}, this case` : 'This case';
}

/** The mark under a note row's words (a row with a note and a verdict of its own): "meets it ✓" in
 *  a list of what counts for, "counts against it" (no tick, the caution's colour) in a list of
 *  reasons against (review 94f3447 S17: a green tick on "MELD 22" read as good where MELD 22 is a
 *  reason against an elective TIPS); null where the row has no verdict. */
export function noteMark(r: Row, against: boolean): { cls: 'y' | 'n' | 'a'; text: string } | null {
  if (r.met === true) return against ? { cls: 'a', text: 'counts against it' } : { cls: 'y', text: 'meets it ✓' };
  if (r.met === false) return { cls: 'n', text: against ? 'not present' : 'not met' };
  return null;
}
