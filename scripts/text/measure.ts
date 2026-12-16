// The one text measure for the cards (and later the printed notes), in node (review 16 Dec, lane 23 CARD-01 and lane 11 FontMeasurer):
// how wide a run of words is, and where a browser's greedy wrap breaks a paragraph, from the app's own faces with no page.
// The widths are HarfBuzz's, cut from the very WOFF2 files the page loads (scripts/gen-text-metrics.py -> metrics.generated.json): every character's advance and every kerning pair, with the
// page's features (cv11, ss01, proportional lining digits; tabular digits on request), at each weight a card uses and at a ladder of optical sizes, which this file interpolates
// between (both faces are drawn with `font-optical-sizing: auto`, so the browser's opsz is the px size).
// Nothing here reads a page. tests/words-model.test.ts holds it to the browser's own line breaks recorded by scripts/card-drift-probe.mjs.
import { readFileSync } from 'node:fs';

/** The two faces the cards set words in, by role: `ui` (the body face, `--ui`) and `display` (the titles' face, `--display`, src/ui/type-faces.ts). */
export type Family = 'ui' | 'display';
/** A run's type: the family, its weight, its px size, its letter-spacing in px (CSS `letter-spacing`), tabular digits. */
export interface Face { family: Family; weight: number; size: number; ls?: number; tnum?: boolean }

interface Cut { adv: Record<string, number>; tnum: Record<string, number>; kern: Record<string, number> }
interface FaceTable { weights: number[]; opsz: number[]; adjust: number; axis: [number, number]; cuts: Record<string, Cut> }
const TABLE: Record<Family, FaceTable> = JSON.parse(readFileSync(new URL('./metrics.generated.json', import.meta.url), 'utf8')).faces;
// (each face's optical size axis is the file's own, and its `size-adjust` the @font-face rule's (fonts.css; the display face's is type-faces.ts DISPLAY_SIZE_ADJUST): both written by the
//  generator. The browser's automatic optical size is the ADJUSTED size: the display face at 60 px is drawn at opsz 55.8 (measured against Chromium, 16 Dec: opsz = size gave a
//  60 px title 9 px too narrow, opsz = 0.93 x size matched to 0.1 px). The table's advances already carry the adjust.)
/** A character the table does not hold (none in the decks: the generator takes every character they use) is set at this width, em. */
const MISSING = 0.55;

/** The two neighbours of `x` in a sorted ladder and the share of the way from the first to the second. */
function between(ladder: readonly number[], x: number): [number, number, number] {
  if (x <= ladder[0]!) return [ladder[0]!, ladder[0]!, 0];
  for (let i = 1; i < ladder.length; i++) if (x <= ladder[i]!) { const a = ladder[i - 1]!, b = ladder[i]!; return [a, b, (x - a) / (b - a)]; }
  const z = ladder[ladder.length - 1]!;
  return [z, z, 0];
}

/** One face at one weight and optical size: its advances and kerns in em, interpolated from the four nearest cuts. Kept per face key. */
type Em = { adv: (c: string) => number; kern: (a: string, b: string) => number };
const cache = new Map<string, Em>();
function emOf(f: Face): Em {
  const t = TABLE[f.family], [lo, hi] = t.axis;
  const opsz = Math.min(hi, Math.max(lo, f.size * t.adjust));
  const key = `${f.family}/${f.weight}/${opsz.toFixed(2)}/${f.tnum ? 1 : 0}`;
  const had = cache.get(key);
  if (had) return had;
  const [w0, w1, wk] = between(t.weights, f.weight), [o0, o1, ok] = between(t.opsz, opsz);
  const cuts: [Cut, number][] = ([[w0, o0, (1 - wk) * (1 - ok)], [w0, o1, (1 - wk) * ok], [w1, o0, wk * (1 - ok)], [w1, o1, wk * ok]] as const)
    .filter(([, , k]) => k > 0).map(([w, o, k]) => [t.cuts[`${w}/${o}`]!, k]);
  const mix = (get: (c: Cut) => number | undefined, dflt: number): number => { let s = 0; for (const [c, k] of cuts) s += (get(c) ?? dflt) * k; return s; };
  const adv = (c: string): number => mix((x) => (f.tnum && x.tnum[c] !== undefined ? x.tnum[c] : x.adv[c]), MISSING);
  const em: Em = { adv, kern: (a, b) => mix((x) => x.kern[a + b], 0) };
  cache.set(key, em);
  return em;
}

const ZERO = new Set(['\u2060', '\u200b', '\u00ad', '\ufeff']);

/** The width in px of `s` set in one face: advances, the kerning between neighbours, and the letter-spacing after every character (as Chromium and WebKit add it). */
export function textWidth(s: string, f: Face): number {
  const em = emOf(f), ls = f.ls ?? 0;
  let w = 0, prev = '';
  for (const c of s) {
    // (a word joiner, a zero-width space and a soft hyphen draw nothing and take no letter-spacing)
    if (ZERO.has(c)) continue;
    w += em.adv(c) * f.size + ls;
    if (prev) w += em.kern(prev, c) * f.size;
    prev = c;
  }
  return w;
}

/** A piece of a paragraph: text in one face, or a box that never breaks inside (a reading's pill, a term's chip, a `white-space: nowrap` group) with the room it adds round its text. */
export interface Run {
  text: string; face: Face;
  /** the run never breaks inside (white-space: nowrap, an inline-block) */
  nowrap?: boolean;
  /** an inline box's own room, px: padding and border on its left and right, margin after it */
  padL?: number; padR?: number; marginR?: number;
  /** the box is at least this wide, px (a reading's reserved width, a step badge's min-width) */
  minW?: number;
  /** a box set in more than one face (a nowrap group of a term and its stop): its pieces, in place of `text` for the width */
  parts?: readonly Run[];
  /** the text a reading's box keeps room for (its widest value, roll-reserve.ts): the box is as wide as this or its own text, whichever is wider */
  reserve?: string | readonly string[];
  /** the run opens with an atomic inline (an inline-block: a reading's pill, a step badge): a line may break just before it even after a no-break space, as Chromium and WebKit do */
  atomic?: boolean;
}

/** The width of a run set whole: its text (or its parts, each a box of its own), as wide as its reserve, its own padding and margin round it. */
export function boxWidth(r: Run): number {
  const own = r.parts ? r.parts.reduce((a, p) => a + boxWidth(p), 0) : textWidth(r.text, r.face);
  const inner = Math.max(own, ...(r.reserve === undefined ? [] : typeof r.reserve === 'string' ? [r.reserve] : r.reserve).map((x) => textWidth(x, r.face)));
  return Math.max(r.minW ?? 0, inner + (r.padL ?? 0) + (r.padR ?? 0)) + (r.marginR ?? 0);
}

/** An unbreakable piece of a line: its width, and the width of the space that follows it (0 where the next piece is glued or the break is after a dash). */
interface Piece { w: number; space: number; breakAfter: boolean }

const SPACE = ' ';
/** Characters a line may break after with no space (UAX #14 BA/B2 as Chromium sets English: a hyphen between letters, an en or em dash). */
const BREAK_AFTER = new Set(['-', '\u2013', '\u2014']);

/** The pieces a list of runs breaks into: words between spaces, a dash's word split after it, a box whole. */
function piecesOf(runs: readonly Run[]): Piece[] {
  const out: Piece[] = [];
  let cur: Piece | null = null;
  const push = () => { if (cur) out.push(cur); cur = null; };
  for (const r of runs) {
    // (two runs with no space between them stay one piece: the open piece carries on into the next run)
    if (r.nowrap || r.padL || r.padR || r.minW || r.parts || r.reserve) {
      const w = boxWidth(r);
      // (a pill after "to\u00a0": the no-break space holds the word to nothing, the pill is a box the line may break before; measured on the page, Day 4 "and 7.8 mmHg")
      if (cur && r.atomic) { (cur as Piece).breakAfter = true; push(); }
      if (cur) { (cur as Piece).w += w; } else cur = { w, space: 0, breakAfter: false };
      continue;
    }
    // plain words: split at spaces (a space ends a piece and adds its width if a word follows on the line), and after a dash
    const parts = r.text.split(/( +)/);
    for (const part of parts) {
      if (!part) continue;
      if (part.startsWith(SPACE)) {
        if (cur) { (cur as Piece).space = textWidth(part, r.face); push(); }
        else if (out.length) out[out.length - 1]!.space += textWidth(part, r.face);
        continue;
      }
      // a word: cut after each dash that stands between two characters
      let from = 0;
      const chars = [...part];
      for (let i = 0; i < chars.length; i++) {
        // (a dash a word joiner follows holds: nb() glues "Budd–\u2060Chiari"; a hyphen before a digit holds, "-5"; a zero-width space is a break with no dash)
        const breaks = (BREAK_AFTER.has(chars[i]!) && i > 0 && i < chars.length - 1 && chars[i + 1] !== '\u2060' && !(chars[i] === '-' && /\d/.test(chars[i + 1]!)))
          || (chars[i] === '\u200b' && i < chars.length - 1);
        if (breaks) {
          const seg = chars.slice(from, i + 1).join('');
          const w = textWidth(seg, r.face);
          if (cur) (cur as Piece).w += w; else cur = { w, space: 0, breakAfter: false };
          (cur as Piece).breakAfter = true;
          push();
          from = i + 1;
        }
      }
      const seg = chars.slice(from).join('');
      if (seg) { const w = textWidth(seg, r.face); if (cur) (cur as Piece).w += w; else cur = { w, space: 0, breakAfter: false }; }
    }
  }
  push();
  return out;
}

/** The lines a browser's greedy wrap sets `runs` in at `width` px: the number of lines and each line's width (trailing space hangs, as CSS lets it). */
export function breakLines(runs: readonly Run[], width: number): { lines: number; widths: number[]; breaks: number[] } {
  const ps = piecesOf(runs);
  const widths: number[] = [], breaks: number[] = [];
  let line = 0, pending = 0, has = false;
  ps.forEach((p, i) => {
    const next = has ? line + pending + p.w : p.w;
    // (a hair's tolerance: sub-pixel sums the browser rounds in layout units of 1/64 px)
    if (has && next > width + 0.02) { widths.push(line); breaks.push(i); line = p.w; }
    else line = next;
    has = true;
    pending = p.space;
  });
  if (has) widths.push(line);
  return { lines: Math.max(1, widths.length), widths, breaks };
}

/** How many lines `text` takes in one face at `width` px. */
export const linesOf = (text: string, face: Face, width: number): number => breakLines([{ text, face }], width).lines;
