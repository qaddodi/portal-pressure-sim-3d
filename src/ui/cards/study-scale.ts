// The pure rules of the paper's scale on the question card (StudyScale.tsx draws them): where an answer stands, which answers are numbers on it,
// how an answer splits into its tile's number and unit, and how each tile's wire turns. No React here, so a test can call them.
import type { StudyDraw } from '../../decks/study.ts';

export const at = (v: number, min: number, max: number): number => Math.round(((v - min) / (max - min)) * 1000) / 10;
/** The number an answer says ("About 12 mmHg", "8 mmHg"), or null when it is words. */
export const optionNumber = (t: string): number | null => { const m = /^(?:about\s+)?(\d+(?:\.\d+)?)\b/i.exec(t.trim()); return m ? Number(m[1]) : null; };
export const LETTERS = 'ABCD';
/** An answer that is a number on the scale, split for its tile: the number large, the unit small ("About 12 mmHg" → "About 12", "mmHg"). */
export function splitAnswer(t: string): { num: string; unit: string } {
  const m = /^((?:about\s+)?\d+(?:\.\d+)?)\s*(.*)$/i.exec(t.trim());
  return m ? { num: m[1]!, unit: m[2]! } : { num: t.trim(), unit: '' };
}
/** Where answer k stands among n tiles and how its wire turns: the tile's place in the row (a fraction), the turn's height (a fraction), and which way the wire runs.
 *  Wires that run left turn lower the further right their tile is, wires that run right lower the further left, so no two runs share a line. */
export function wires(values: readonly number[], min: number, max: number): { f: number; m: number; dir: 'l' | 'r' | 'o' }[] {
  const n = values.length, f = values.map((v) => (v - min) / (max - min)), c = values.map((_, i) => (i + 0.5) / n);
  const dir = f.map((x, i) => (Math.abs(x - c[i]!) < 0.004 ? 'o' : x > c[i]! ? 'r' : 'l') as 'l' | 'r' | 'o');
  const lefts = dir.map((d, i) => (d === 'l' ? i : -1)).filter((i) => i >= 0), rights = dir.map((d, i) => (d === 'r' ? i : -1)).filter((i) => i >= 0);
  const m = values.map(() => 0.5);
  lefts.forEach((i, k) => { m[i] = 0.3 + (0.4 * (k + 1)) / (lefts.length + 1); });
  [...rights].reverse().forEach((i, k) => { m[i] = 0.3 + (0.4 * (k + 1)) / (rights.length + 1); });
  return f.map((x, i) => ({ f: x, m: m[i]!, dir: dir[i]! }));
}
/** The answers' numbers when each is a number on the scale and no two stand under 5% of it apart (a letter is ~16 px wide); otherwise none are lettered. */
export function lettered(draw: StudyDraw, options: readonly string[]): number[] | null {
  const s = draw.scale;
  if (s.kind !== 'mean' || options.length > LETTERS.length) return null;
  const v = options.map(optionNumber);
  if (!v.every((x): x is number => x != null && x >= s.min && x <= s.max)) return null;
  const sorted = [...v].sort((p, q) => p - q);
  return sorted.every((x, i) => i === 0 || at(x, s.min, s.max) - at(sorted[i - 1]!, s.min, s.max) >= 5) ? v : null;
}

