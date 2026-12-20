// A slide's line as pieces the card can set: plain words, a live reading, a cut-off, a term that points at the figure, bold words.
// The same markup the deck uses ({hvpg}, {hvpg:0}, {>=10 mmHg}, [label](term), **bold**).

import { parseToken, valueText } from './tokens.ts';

export type Piece =
  | { t: 'text'; text: string }
  /** A reading of any tile (the original's), now or `at` another slide of the deck; `decimals` 0 prints it whole. */
  | { t: 'value'; key: string; decimals: number | null; at?: string; /** {map:mean}: the MAP alone */ mean?: true }
  /** A number typed in braces (a rule from the literature, not the patient): outlined like a cut-off. */
  | { t: 'literal'; text: string }
  | { t: 'cutoff'; text: string }
  /** A figure's numbered marker ({#2}): the glow step of that number, set in the line as the figure's own black circle. */
  | { t: 'step'; n: number }
  | { t: 'term'; label: string; term: string }
  | { t: 'bold'; text: string };

const RE = /\[([^\]]+)\]\(([\w:-]+)\)|\{([^}]+)\}|\*\*([^*]+)\*\*/g;
const CUT = /^(>=|<=|>|<)\s*(\d+(?:\.\d+)?)(\s+\S+)?$/;
const SYMBOL: Record<string, string> = { '>=': '≥', '<=': '≤', '>': '>', '<': '<' };

/** A cut-off as the words write it: a comparison is always a symbol (> < ≥ ≤), never "more than" ("{>=10 mmHg}" reads "≥10 mmHg"). */
export function cutoffText(body: string): string | null {
  const m = CUT.exec(body.trim());
  return m ? `${SYMBOL[m[1]]}${m[2]}${m[3] ?? ''}`.replace(/ /g, ' ') : null;
}

export function parseLine(line: string): Piece[] {
  const out: Piece[] = [];
  let at = 0;
  const text = (s: string) => { if (s) out.push({ t: 'text', text: s }); };
  for (const m of line.matchAll(RE)) {
    text(line.slice(at, m.index));
    at = (m.index ?? 0) + m[0].length;
    if (m[1] !== undefined) out.push({ t: 'term', label: m[1], term: m[2] });
    else if (m[4] !== undefined) out.push({ t: 'bold', text: m[4] });
    else {
      const body = m[3].trim();
      const tk = parseToken(body);
      if (tk.kind === 'cut') out.push({ t: 'cutoff', text: tk.text.replace(/ /g, '\u00a0') });
      else if (tk.kind === 'value') out.push({ t: 'value', key: tk.key, decimals: tk.whole ? 0 : null, ...(tk.at ? { at: tk.at } : {}), ...(tk.mean ? { mean: true as const } : {}) });
      else if (tk.kind === 'step') out.push({ t: 'step', n: tk.n });
      // a typed number or quantity ({6 to 8 g}, {2 to 3 mg/24 h}): a rule, outlined. A bare word is a mistyped reading and stays an error.
      else if (/[\d%]/.test(tk.text)) out.push({ t: 'literal', text: tk.text });
      else throw new Error(`the line has {${body}}, which is no reading or cut-off`);
    }
  }
  text(line.slice(at));
  return out;
}

/** A pressure as the card prints it: one decimal with a true minus sign (a whole mmHg when `decimals` is 0); a reading not yet known prints
 *  as an ellipsis in running text and as one em dash in a ladder or tile (a dash between words would read as an aside). */
export function fmtPressure(v: number | null | undefined, decimals: number | null = null, inText = true): string {
  if (v == null || !Number.isFinite(v)) return inText ? '…' : '—';
  const d = decimals ?? 1;
  const f = Math.abs(v).toFixed(d);
  return (v < 0 && Number(f) !== 0 ? '−' : '') + f;
}

/** The difference of two readings as displayed (one decimal each), so a card that reads WHVP 16.4 and FHVP 4.8 reads HVPG 11.6, never 11.7. */
export function tenthGap(hi: number, lo: number, raw: number | null = null): number | null {
  if (!Number.isFinite(hi) || !Number.isFinite(lo)) return raw;
  const r1 = (v: number) => Math.round(v * 10) / 10;
  return r1(r1(hi) - r1(lo));
}

/** The text of a line with its values filled in, as plain words (for the accessible name and tests). */
export function plainLine(pieces: Piece[], read: (k: string, at?: string) => number | null | undefined): string {
  return pieces.map((p) => {
    switch (p.t) {
      case 'text': return p.text;
      case 'bold': return p.text;
      case 'term': return p.label;
      case 'cutoff': return p.text;
      case 'literal': return p.text;
      case 'step': return String(p.n);
      case 'value': return `${fmtPressure(read(p.key), p.decimals)}${read(p.key) == null ? '' : ' mmHg'}`;
    }
  }).join('');
}

/** A piece with the stop that follows it. */
export interface Glued {
  p: Piece;
  stop: string;
  /** the pill stands just inside an opening bracket */
  open?: boolean;
  /** that bracket, taken out of the words before it and held with the pill, so the two never part across a line ("an SSM >55 kPa (" over "59.4 kPa)") */
  before?: string;
}
/** A pill keeps the word before it and the stop after it on its line (the original rich glue(), pill(), termPill()): the space before a value, cut-off, number or step marker becomes a no-break space,
 *  and a following , . ; : (for a figure term also a closing bracket) is taken out of the words and held with its pill, so the two never part across a line. */
export function gluePieces(pieces: readonly Piece[]): Glued[] {
  const items: Glued[] = pieces.map((p) => ({ p, stop: '' }));
  items.forEach((it, i) => {
    const t = it.p.t, isTerm = t === 'term', isPill = t === 'value' || t === 'cutoff' || t === 'literal' || t === 'step';
    if (!isTerm && !isPill) return;
    const next = items[i + 1];
    if (next && next.p.t === 'text') {
      const m = (isTerm ? /^[),.;:]+/ : /^[),.;:]/).exec(next.p.text);   // (a closing bracket stays with its pill too: "(59.4 kPa)" never breaks before its ")")
      if (m) { it.stop = m[0]; next.p = { ...next.p, text: next.p.text.slice(m[0].length) }; }
    }
    const prev = items[i - 1];
    // (the space before a pill is held so the pill never starts a line; where it is the only thing between two pills ("9.0 mmHg, <12 mmHg") it stays a plain space, or a wrap before the second pill left a blank the width of a space at the start of the next line: Encephalopathy 10.2, capture 572259fd)
    if (isPill && prev && prev.p.t === 'text' && prev.p.text !== ' ') prev.p = { ...prev.p, text: prev.p.text.replace(/ $/, '\u00a0') };
    if (isPill && prev && prev.p.t === 'text' && /[([]$/.test(prev.p.text)) {
      it.open = true; it.before = prev.p.text.slice(-1);
      prev.p = { ...prev.p, text: prev.p.text.slice(0, -1) };
    }
  });
  return items;
}
