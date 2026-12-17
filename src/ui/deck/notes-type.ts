// The printed Lecture notes' type scale and vertical rhythm, in one place (owner 14 Dec 2026, "refine the typography": pages that read like a finished medical textbook).
// Before this the paper CSS (handout.ts) set about 25 sizes between 5.8 pt and 21 pt, seven of them within a point of each other (6.4, 6.6, 6.8, 7, 7.4, 7.6, 7.8);
// a reader sees that as a page that is almost, never quite, consistent. The scale is now eight steps, each used for one kind of thing:
//   micro  colophon, a reading's name, a figure's marker disc
//   label  every small-capital line: running head, folio, cover line, kicker, labels
//   fine   sources, the foot line, a page number
//   note   a figure's caption and the name over a chart
//   small  what is on the slide, the outline, a question and its answer
//   body   the reading text (Fraunces: BODY in handout.ts, whose line is BODY_LINE_PT, the band of a figure's outline)
//   key    the key line under a title (Inter 500)
//   lede   the cover's standfirst (Fraunces)
// Sizes are CSS pt. The reading face is drawn at 93% (its size-adjust, type-faces.ts), so a Fraunces size here draws at 0.93 of itself.
// Gaps between blocks are whole or half body lines, so a heading's space, a caption's space and the space round a question keep one measure down the page.
import { BAND_MM } from './notes-wrap.ts';

export const TYPE = {
  micro: '6.4pt',
  label: '6.8pt',
  fine: '7.6pt',
  note: '8pt',
  small: '9pt',
  key: '10.6pt',
  lede: '13.3pt',
} as const;

/** Leading of each small step, pt: a note and a caption share one line; small text sits on 12.6 (a body line less 0.6 pt, so two of them keep a body line's beat). */
export const LEAD = { micro: '8.6pt', fine: '10.2pt', note: '10.6pt', small: '12.6pt', key: '15.4pt' } as const;

/** One body line, mm; a half line is the least gap between two blocks, and a whole line the gap before a new kind of thing (a figure, a question, a head). */
export const LINE_MM = Math.round(BAND_MM * 100) / 100;
export const HALF_MM = Math.round((BAND_MM / 2) * 100) / 100;
/** The one gap after every caption, mm (design lead's ruling, 15 Dec, L2): a body line, whatever follows the figure in its column (words, a question, the sources, another figure). */
export const CAPTION_GAP_MM = LINE_MM;

/** The space-between kinds of one measure, as `margin`/`padding` values: `tight` between a head and the line under it, `half` inside a block, `line` between blocks. */
export const GAPS = { tight: `${Math.round((BAND_MM / 4) * 100) / 100}mm`, half: `${HALF_MM}mm`, line: `${LINE_MM}mm` } as const;

/** Keeps a number with its unit, and "Fig." and "Section" with their number, on one line: a printed page never ends a line on "9.5" and starts the next with "mmHg" (a no-break space joins them).
 *  The units a talk's words use; a word of another kind keeps its ordinary space. */
const UNITS = 'mmHg|mm|cm|nm|µm|mL|dL|L|mg|g|kg|µg|ng|mEq|mmol|IU|U|min|h|hr|hours?|days?|weeks?|months?|years?|seconds?|s|Hz|kPa|bpm|%';
// (a rate or a concentration is a unit over a unit, "cm/s", "mg/dL", "mL/min/kg": the whole of it must follow the number,
// so a slash is no reason to leave the unit behind: SSM <25 / kPa, <15 / cm/s, 14 Dec)
const UNIT = `(?:${UNITS})(?:/(?:${UNITS}))*`;
// (a comparison sign keeps its word: "SSM <25 kPa" never ends a line on "SSM" with "<25 kPa" on the next, Carvedilol p11, 17 Dec)
const GLUE = new RegExp(`(\\d) (?=${UNIT}(?![\\w/]))|\\b(Figs?\\.|Sections?|pp?\\.) (?=\\d)|(?<=[\\p{L}\\p{N})]) (?=[<>≤≥]\\d)`, 'gu');
/** A unit joined to the unit before it by a times sign ("cm × s", "mmHg × min") and a "·" between two facts never end a line alone:
 *  the signs stay with the word before, a no-break hyphen holds a run of capitals ("HRS‑AKI"). */
const TIMES = / ([×·]) (?=\S)/g;
// (a lower-case prefix before a capitalised name is one word too: "meso-Rex" never ends a line on "meso-", 17 Dec)
const CAPS_HYPHEN = /\b([A-Z]{2,}|[a-z]{2,})-(?=[A-Z]{2,}\b|[A-Z][a-z])/g;
export const glue = (t: string): string => t.replace(GLUE, (_m, d: string | undefined, w: string | undefined) => `${d ?? w ?? ''}\u00a0`)
  .replace(TIMES, '\u00a0$1 ').replace(CAPS_HYPHEN, '$1\u2011');

/** Where a long word may break, as a textbook breaks it ("trans-jugular", "porto-systemic", "infec-tion"): the browser's own dictionary broke "tran-sjugular", "rec-ommendation" and "cre-atinine"
 *  (14-15 Dec), and Safari
 *  and Chromium do not agree on its limits. So the page names every break itself with a soft hyphen and sets its words with `hyphens: manual` (handout.ts), which breaks only there.
 *  A break is after a medical prefix (a consonant and five letters or more follow it) or before a medical ending,
 *  in a word of nine letters or more written all in lower case (a capital or a digit
 *  inside is an abbreviation or a name, never broken), always with three letters or more on each side. */
const PREFIX = /^(trans|porto|intra|extra|hepato|spleno|meso|gastro|esophago|supra|hyper|non|cortico|vaso|endo|nephro|cardio|veno)(?=[bcdfghjklmnpqrstvwxz][a-z]{5,}$)/i;
const ENDING = /^(?:tion|sion|ment|ness|ology|ologic|ologist|itis|osis|pathy|graphy|scopy|emia|uria|genic|plasty|ectomy|otomy|ostomy|ative|ility|ically)s?$/;
/** A medical suffix that begins with a vowel takes the consonant before it, as a dictionary syllabifies it ("cir-rhosis", "throm-bosis", "diag-nosis", "hepa-titis", "hypona-tremia", "his-tology"):
 *  the page used to break before the vowel and strand the consonant ("cirrh-osis", "thromb-osis", "hepat-itis", "hist-ology"; 15 Dec, every talk). "-ative" and "-ility" break after their own vowel
 *  ("alterna-tive", "probabil-ity"), and "-ectomy" before "tomy" ("splenec-tomy"). The consonant that goes over is one letter, or two where English opens a syllable with them (th, rh, tr, gl...). */
const ONSET2 = /^(?:th|ch|sh|ph|rh|tr|cl|cr|dr|fl|gl|gr|pl|pr|br|bl)$/;
const SUFFIX_V = /^(?:osis|itis|emia|ology|ologic|ologist)s?$/;
const vowel = (c: string | undefined): boolean => !!c && /[aeiouy]/i.test(c);
function shifted(w: string, i: number, floor: number): number {
  const tail = w.slice(i);
  if (/^ative/.test(tail) && ENDING.test(tail)) return i + 1;
  if (/^ility/.test(tail) && ENDING.test(tail)) return i + 2;
  if (/^ectomy/.test(tail) && ENDING.test(tail)) return i + 2;
  // (a suffix that stands right after a prefix keeps its place: "hyper-emia")
  if (!SUFFIX_V.test(tail) || vowel(w[i - 1]) || i === floor || w.slice(0, i) === 'hyper') return i;
  const two = w.slice(i - 2, i).toLowerCase();
  const take = !vowel(w[i - 2]) && ONSET2.test(two) ? 2 : 1;
  return i - take;
}
/** The break points of one word, as letter counts from its start. */
export function breakPoints(w: string): number[] {
  if (w.length < 8 || /[^A-Za-z]/.test(w)) return [];
  const at = new Set<number>();
  const pre = PREFIX.exec(w);
  if (pre) at.add(pre[1]!.length);
  const floor = pre ? pre[1]!.length : -1;
  if (w.length >= 9 && w === w.toLowerCase()) for (let i = 3; i <= w.length - 3; i++) if (ENDING.test(w.slice(i))) at.add(shifted(w, i, floor));
  // (and no piece between two breaks under three letters: "trans-fu-sion" keeps only its prefix break)
  const out: number[] = [];
  for (const i of [...at].filter((x) => x >= 3 && w.length - x >= 3).sort((x, y) => x - y)) if (i - (out.at(-1) ?? 0) >= 3) out.push(i);
  return out;
}
export const softHyphens = (t: string): string => t.replace(/(?<![\p{L}\p{N}\u00ad])[A-Za-z]{8,}(?![\p{L}\p{N}\u00ad])/gu, (w, off: number, all: string) => {
  // (a word that touches a hyphen or a slash, "hepato-renal", "mg/dL", is left to its own break)
  if (/[-‑–/]/.test(all[off - 1] ?? '') || /[-‑–/]/.test(all[off + w.length] ?? '')) return w;
  const pts = breakPoints(w);
  return pts.reduce((o, i, k) => `${o}${w.slice(k ? pts[k - 1]! : 0, i)}\u00ad`, '') + w.slice(pts.at(-1) ?? 0);
});

/** A heading, a kicker, a label and a question's head are never hyphenated (design lead, 15 Dec). */
export const HEADS = 'h1, h2, h3, h4, .lbl, .kick, .from, .q, .line-say, .eyebrow, .by, .meta';
/** A table's cells and its heads: never hyphenated (a column wraps between words). */
export const CELLS = 'table :is(th, td)';
const UNIT_AFTER = new RegExp(`^ (?=${UNIT}(?![\\w/]))`);
/** The least the last line of a paragraph may hold, characters (about a third of a column's line): a last line of one or two short words ("it out.") is a runt. */
export const TAIL_CHARS = 18;
/** The words a paragraph ends on, joined by no-break spaces until they are TAIL_CHARS long (and never fewer than two words), so the last line is never a word or two alone: the browser's
 *  own `text-wrap: pretty` only saves the last word (HVPG p4, 16 Dec: a paragraph ended on "it out."). A text of fewer than two spaces, and a tail already that long in one word, keep their spaces. */
export function tailGlue(t: string): string {
  const m = /^(.*?)(\s*)$/s.exec(t), body = m?.[1] ?? t, end = m?.[2] ?? '';
  const parts = body.split(' ');
  if (parts.length < 3) return t;
  let k = 1;
  while (k < parts.length - 1 && (k < 2 || parts.slice(-k).join(' ').length < TAIL_CHARS)) k++;
  if (k < 2) return t;
  return `${parts.slice(0, -k).join(' ')} ${parts.slice(-k).join('\u00a0')}${end}`;
}

/** `glue` and `softHyphens` over every text of a laid-out page, in place (done on the page, not in the markup the notes are made from: the words in the markup stay as written).
 *  A number and its unit that stand in two elements ("<25" in bold, " kPa" after it) are joined across the two texts; an equation never breaks inside (every space in it holds). */
export function glueDom(root: Element): void {
  const doc = root.ownerDocument, walk = doc.createTreeWalker(root, 4);
  let before = '';
  // (the last text of each paragraph holds its tail words together: tailGlue)
  let last: { n: Node; block: Element } | null = null;
  const ends = (): void => {
    const v = last?.n.nodeValue;
    if (last && v) { const g = tailGlue(v); if (g !== v) last.n.nodeValue = g; }
    last = null;
  };
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const t = n.nodeValue ?? '', el = n.parentElement, inSvg = !!el?.closest('svg');
    const block = !inSvg && !el?.closest(`${HEADS}, ${CELLS}, .eq`) ? el?.closest('p, li, dd') ?? null : null;
    if (last && last.block !== block) ends();
    if (block && t.trim()) last = { n, block };
    // (a table's words never break inside a word either: a flag "Portal hyper-tension" in its narrow column, 15 Dec; a table's cell wraps between words)
    const head = !!el?.closest(`${HEADS}, ${CELLS}`);
    let g = inSvg ? glue(t) : head ? glue(t) : softHyphens(glue(t));
    if (/\d$/.test(before) && UNIT_AFTER.test(g)) g = `\u00a0${g.slice(1)}`;
    if (el?.closest('.eq')) g = g.replace(/ /g, '\u00a0');
    if (g !== t) n.nodeValue = g;
    if (t.trim()) before = g;
  }
  ends();
}
