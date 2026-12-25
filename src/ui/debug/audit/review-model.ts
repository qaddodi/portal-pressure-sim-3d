// "AI Review" and "AI Changes" (12 Dec, his pick): the audit's capture made readable to a reviewer that has no GPU and cannot open a 400 MB zip. This file is the pure part: one record
// per picture (from the state file the capture wrote beside it), the hashes, the duplicate groups across the sibling choices of a slide, the comparison with the last run's baseline and the
// sample of what did not change. No page, no storage, no image decoding here (review-pack.ts puts them together, review-image.ts decodes, review-baseline.ts keeps the baseline).
// Design: the reviewer's prototype (fd652199 run, review.zip + review-tools.zip), rebuilt to read the capture's own state files, so a preview is made from the picture itself, not cropped
// from a contact sheet, and the card text, the answers, the chart tables and the collision hits come from the page, not from a guess.
import type { Hit } from './collide.ts';
import type { Fault } from './figure-faults.ts';
import type { CardBox } from './card-boxes.ts';

/** What the page adds to a picture's state file (review-page.ts): the question and its answers, the chart tables, and the cards' words where the capture has no ticket text (the walk). */
export interface AnswerRec {
  kind: 'choose' | 'predict';
  prompt: string;
  /** a question's options in the order drawn, each as authored (`right`) */
  options?: { text: string; right: boolean }[];
  /** the indexes (from 0) of the options authored right */
  expected?: number[];
  /** the option the room committed to (from 0), null when the slide is as it was asked */
  selected: number | null;
  selectedText?: string;
  selectedRight?: boolean;
  /** the first line of the card's feedback, as drawn */
  feedback?: string;
  /** a guess's unit and its number */
  unit?: string;
  guess?: number | null;
}
export interface TableRec { card: string; caption: string; head: string[]; rows: string[][]; truncated?: boolean }
/** What the page adds to a picture's state file: `words` the cards' words as a person sees them (a screen-reader-only span left out: the card's innerText counts one, so "10" with its
 *  "10 mmHg" reads "1010 mmHg"), `reader` the screen-reader-only words alone, `readings` the app's own numbers for the slide (the model's, not read off the words). */
export interface AiExtras { words?: string; reader?: string; readings?: Record<string, number | null>; answer?: AnswerRec; tables?: TableRec[] }

/** The state file a capture writes beside each picture (capture-fast.ts, capture-all.ts); every field is optional because older runs lack some. */
export interface StateFile {
  deck?: string; deckTitle?: string; stop?: number; beat?: number; beats?: number; title?: string; card?: string; edge?: string; choice?: string;
  procedureStep?: number; procedureSteps?: number;
  screen?: string; link?: string; build?: string;
  cards?: CardBox[]; hits?: Hit[]; faults?: Fault[];
  state?: { preset?: string | null; x?: { look?: string; vw?: number; vh?: number; dpr?: number; params?: unknown } } | null;
  snapshot?: { ticket?: { slide?: { deck?: string; slide?: string; stop?: number; beat?: number; cards?: string; step?: number } } };
  ai?: AiExtras;
}

export interface Value { value: number; unit: string; text: string }
/** One picture, as the reviewer reads it. */
export interface Rec {
  /** the picture's name in the run without its extension: `<size>/<talk folder>/<nn>-<beat>-<title>[-view][-choiceNN-<button>]` (a path in the zip too) */
  id: string;
  /** the identity that survives a rename: size, talk, slide id, beat, step, view and choice number; no words of the title in it */
  key: string;
  /** the baseline set: size, screen and look. A baseline is only compared with its own set (a new size or look has none). */
  set: string;
  size: string; screen: string; look: string; build: string;
  deck: string; deckTitle: string; slideId: string; stop: number; beat: number; beats: number; step?: number; view?: string; choice?: string; choiceIndex?: number;
  title: string; text: string;
  /** the words as the snapshot's ticket read them (innerText, with the screen-reader-only spans): kept beside `text` only when they differ, to compare */
  rendered?: string;
  /** the screen-reader-only words alone, when the cards have any */
  reader?: string;
  /** the app's readings for this slide (hvpg, ppg, ...): the numbers from the model, not from the words */
  readings?: Record<string, number | null>;
  link: string;
  preset: string | null;
  values: Value[];
  answer?: AnswerRec; tables?: TableRec[];
  boxes: { card: string; box: number; content: number; past: number }[];
  hits: Hit[];
  /** the figure's faults (names on names, names or devices cut, a stent drawn that the slide does not have, one number said two ways); absent in a run before 13 Dec */
  faults?: Fault[];
  textHash: string; dataHash: string; layoutHash: string;
}

// ---- hashes ----

/** A 64-bit FNV style hash of a string, 16 hex characters. Not secret; it only tells two texts apart. */
export function strHash(s: string): string {
  let h1 = 0x811c9dc5, h2 = 0x9e3779b9;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 0x01000193); h2 = Math.imul(h2 ^ c ^ (i & 255), 0x85ebca6b); }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}
/** The same for bytes (the picture file as the page encoded it); the length leads so two pictures of different sizes never meet. */
export function bytesSig(b: Uint8Array): string {
  let h1 = 0x811c9dc5, h2 = 0x9e3779b9;
  for (let i = 0; i < b.length; i++) { const c = b[i]!; h1 = Math.imul(h1 ^ c, 0x01000193); h2 = Math.imul(h2 ^ c ^ (i & 255), 0x85ebca6b); }
  return `${b.length}-${(h1 >>> 0).toString(16)}-${(h2 >>> 0).toString(16)}`;
}

/** The words as a reader sees them: runs of space and the page's own line breaks are one space. */
export const normalizeText = (s: string): string => s.replace(/\s+/g, ' ').trim();

// ---- the words of a tree, without what is for a screen reader alone ----

/** The parts of a DOM node the word walk reads (a real Node has them all; a test builds them by hand). */
export interface TNode { nodeType: number; nodeName?: string; nodeValue: string | null; childNodes: ArrayLike<TNode>; classList?: { contains(c: string): boolean }; hasAttribute?(n: string): boolean }
const isEl = (n: TNode): boolean => n.nodeType === 1;
const readerOnly = (n: TNode): boolean => isEl(n) && !!n.classList?.contains('sr-only');
/** Words that only hold a width (the chart header's stand-in "HVPG 00.0 mmHg", the zeros or other answers behind a rolling number) are never read as words:
 *  the audits of 13 and 22 Dec read them as a second value for the same pressure. */
const HOLDS_WIDTH = ['pz-probe', 'dk-roll-sizer'];
const probe = (n: TNode): boolean => isEl(n) && HOLDS_WIDTH.some((c) => n.classList?.contains(c));
const notSeen = (n: TNode): boolean => readerOnly(n) || probe(n) || (isEl(n) && !!n.hasAttribute?.('hidden'));

/** The words of `root` as a person sees them: every text node, a space at each element's edge ("10" in one cell and "mmHg" in the next are two words), and nothing from a screen-reader-only
 *  element (`.sr-only`) or a `hidden` one. Not a layout read: a style that hides by other means is not seen here. */
export function visibleWords(root: TNode): string {
  const out: string[] = [];
  const go = (n: TNode): void => {
    if (n.nodeType === 3) { out.push(n.nodeValue ?? ''); return; }
    if (!isEl(n)) return;
    out.push(' ');
    if (notSeen(n)) return;
    // (a chart label drawn twice in a row, an outline copy under the fill copy, is one word: "FHVP 6.9 6.9" is one reading)
    let lastSvgText = '';
    for (let i = 0; i < n.childNodes.length; i++) {
      const kid = n.childNodes[i]!;
      if (isEl(kid) && kid.nodeName === 'text') {
        const w = visibleWords(kid);
        if (w && w === lastSvgText) continue;
        lastSvgText = w;
      }
      go(kid);
    }
    out.push(' ');
  };
  go(root);
  return normalizeText(out.join(''));
}
/** The words of the screen-reader-only elements inside `root` (and of `root` itself when it is one), in order: what a person using a screen reader hears beside the visible words. */
export function readerWords(root: TNode): string {
  const out: string[] = [];
  const go = (n: TNode, inside: boolean): void => {
    if (n.nodeType === 3) { if (inside) out.push(n.nodeValue ?? ''); return; }
    if (!isEl(n)) return;
    const sr = inside || readerOnly(n);
    if (sr) out.push(' ');
    for (let i = 0; i < n.childNodes.length; i++) go(n.childNodes[i]!, sr);
    if (sr) out.push(' ');
  };
  go(root, false);
  return normalizeText(out.join(''));
}

// ---- values with units ----

const UNITS = [
  'mmHg', 'mm Hg', 'mL/min', 'ml/min', 'L/min', 'mL/kg', 'mL/h', 'mL', 'ml', 'g/dL', 'g/L', 'mg/dL', 'mg/L', 'µmol/L', 'umol/L', 'mmol/L', 'mEq/L', 'IU/L', 'U/L', 'ng/mL',
  'kPa', 'cm/s', 'm/s', 'mm', 'cm', '%', 'bpm', 'kg', 'mg', 'g', 'K', 's', 'min', 'h', 'hours?', 'days?', 'weeks?', 'months?', 'years?',
].join('|');
const VALUE_RE = new RegExp(`(?<![\\w.])(-?\\d+(?:[.,]\\d+)?)\\s?(${UNITS})(?![A-Za-z])`, 'g');

/** The numbers with a unit in the card words (`16.8 mmHg`, `88K`, `5 and 10 mmHg` gives the 10), with a few words around each, so a reviewer can search them. Extracted by pattern from the words:
 *  a reading the page draws as a chart or a gauge without words is in `tables` or not here at all. At most 40 a picture. */
export function valuesOf(text: string, max = 40): Value[] {
  const out: Value[] = [], seen = new Set<string>();
  for (const m of text.matchAll(VALUE_RE)) {
    const num = Number(m[1]!.replace(',', '.'));
    if (!Number.isFinite(num)) continue;
    const at = m.index ?? 0, around = text.slice(Math.max(0, at - 24), Math.min(text.length, at + m[0].length + 12)).replace(/\s+/g, ' ').trim();
    const unit = m[2]!.replace(/^(?:ml)\b/, 'mL').replace(/^umol/, 'µmol');
    const k = `${num}|${unit}|${around}`;
    if (seen.has(k)) continue;
    seen.add(k); out.push({ value: num, unit, text: around });
    if (out.length >= max) break;
  }
  return out;
}

// ---- the record of a picture ----

/** A picture's state file: `<size>/<talk folder>/<file>.json` from a run in several sizes (the outer page),
 *  or `<talk folder>/<file>.json` from a run on the device itself (`?audit=here`: no size folder). */
export const STATE_FILE = /^(?:([^/]+)\/)?([^/]+)\/([^/]+)\.json$/;
/** The size a run on the device itself is called: its pictures have no size folder. */
export const DEVICE = 'device';
const jsonName = (name: string): { size: string; folder: string; file: string } | null => {
  const m = STATE_FILE.exec(name);
  return m ? { size: m[1] ?? DEVICE, folder: m[2]!, file: m[3]! } : null;
};

/** The identity of a picture without the words of its title. */
export function keyOf(size: string, deck: string, slideId: string, beat: number, o: { step?: number; view?: string; choiceIndex?: number }): string {
  return [size, deck, slideId, `b${beat}`, ...(o.step ? [`p${o.step}`] : []), ...(o.view ? [`v-${o.view}`] : []), ...(o.choiceIndex ? [`c${o.choiceIndex}`] : [])].join('|');
}

/** One state file as a record, or null when it is no picture's state (the cases manifest, the sections, the findings). `name` is its path in the run. */
export function recOf(name: string, f: StateFile): Rec | null {
  const n = jsonName(name);
  if (!n || typeof f !== 'object' || f === null || typeof f.deck !== 'string' || typeof f.beat !== 'number') return null;
  const slide = f.snapshot?.ticket?.slide, slideId = slide?.slide ?? f.edge ?? `s${f.stop ?? 0}`;
  // (the page's own reading of the words, a screen-reader span left out, where the run has it; the ticket's innerText counts them twice)
  const rendered = normalizeText(slide?.cards ?? ''), text = f.ai?.words !== undefined ? normalizeText(f.ai.words) : rendered;
  const choiceIndex = /-choice(\d\d)-/.exec(n.file)?.[1], step = f.procedureStep, look = f.state?.x?.look ?? '', screen = f.screen ?? '';
  const ci = choiceIndex ? Number(choiceIndex) : undefined, view = f.card;
  const boxes = (f.cards ?? []).map((c) => ({ card: c.card, box: c.box, content: c.content, past: c.past }));
  const hits = f.hits ?? [];
  const values = valuesOf(text);
  // (the file's own path without its extension: a run on the device itself has no size folder in it)
  const id = name.replace(/\.json$/, '');
  const key = keyOf(n.size, f.deck, slideId, f.beat, { ...(step ? { step } : {}), ...(view ? { view } : {}), ...(ci ? { choiceIndex: ci } : {}) });
  return {
    id, key, set: `${n.size}|${screen}|${look}`, size: n.size, screen, look, build: f.build ?? '',
    deck: f.deck, deckTitle: f.deckTitle ?? f.deck, slideId, stop: f.stop ?? 0, beat: f.beat, beats: f.beats ?? 1,
    ...(step ? { step } : {}), ...(view ? { view } : {}), ...(f.choice ? { choice: f.choice } : {}), ...(ci ? { choiceIndex: ci } : {}),
    title: f.title ?? '', text, ...(rendered && rendered.toLowerCase() !== text.toLowerCase() ? { rendered } : {}), ...(f.ai?.reader ? { reader: normalizeText(f.ai.reader) } : {}),
    ...(f.ai?.readings && Object.keys(f.ai.readings).length ? { readings: f.ai.readings } : {}), link: f.link ?? '', preset: f.state?.preset ?? null, values,
    ...(f.ai?.answer ? { answer: f.ai.answer } : {}), ...(f.ai?.tables?.length ? { tables: f.ai.tables } : {}),
    boxes, hits, ...(f.faults?.length ? { faults: f.faults } : {}),
    textHash: strHash(text),
    // (the readings, the answers and the chart tables: what a number on the slide says, apart from its words)
    dataHash: strHash(JSON.stringify([values, f.ai?.readings ?? null, f.ai?.answer ?? null, f.ai?.tables ?? null, f.state?.preset ?? null, f.state?.x?.params ?? null])),
    layoutHash: strHash(JSON.stringify([
      boxes.map((b) => [b.card, Math.round(b.box), Math.round(b.content), Math.round(b.past)]), hits.map((h) => [h.kind, h.role, h.what, h.by]), (f.faults ?? []).map((x) => [x.check, x.what, x.by]),
    ])),
  };
}

// ---- the picture's signature ----

export const GRID = 16;
/** The luminance of an RGBA picture in a GRID x GRID grid, each cell the mean of its pixels (0 to 255): a signature that survives the encoder's noise and moves when something on the slide does. */
export function lumaGrid(rgba: ArrayLike<number>, w: number, h: number, n = GRID): Uint8Array {
  const sum = new Float64Array(n * n), cnt = new Uint32Array(n * n);
  for (let y = 0; y < h; y++) {
    const gy = Math.min(n - 1, Math.floor((y * n) / h));
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, gx = Math.min(n - 1, Math.floor((x * n) / w)), c = gy * n + gx;
      sum[c]! += 0.2126 * rgba[i]! + 0.7152 * rgba[i + 1]! + 0.0722 * rgba[i + 2]!; cnt[c]!++;
    }
  }
  return Uint8Array.from(sum, (s, c) => Math.round(s / Math.max(1, cnt[c]!)));
}
/** How far two signatures stand apart: the mean and the biggest cell difference, in levels of 255. */
export function sigDistance(a: ArrayLike<number>, b: ArrayLike<number>): { mean: number; max: number } {
  const n = Math.min(a.length, b.length);
  if (!n || a.length !== b.length) return { mean: 255, max: 255 };
  let s = 0, m = 0;
  for (let i = 0; i < n; i++) { const d = Math.abs(a[i]! - b[i]!); s += d; if (d > m) m = d; }
  return { mean: s / n, max: m };
}
/** How far apart two pictures must stand to count as different, in levels of 255 (first guesses, unproven on a real run; the numbers are in changes.json so they can be tuned from one):
 *  the mean of the cells, or the biggest cell. Below both, a picture whose bytes differ is encoder or render noise. */
export const CHANGED_MEAN = 0.8, CHANGED_MAX = 24;
/** Pictures this close, with the same words, are the same picture drawn twice. */
export const SAME_MEAN = 0.25, SAME_MAX = 6;

// ---- duplicates across sibling choices ----

/** A picture with what the duplicate and baseline checks need of it. */
export interface Pic { rec: Rec; imgHash: string; sig: ArrayLike<number> }

/** The slide a picture belongs to, whatever button was pressed: its key without the choice. */
const slideKeyOf = (r: Rec): string => r.key.replace(/\|c\d+$/, '');

/** Groups of pictures of one slide (its own and its buttons') with the same words and the same picture. Only groups with a button picture in them: two beats of a slide that look alike are not
 *  a defect. The page already fails a button picture that is byte-identical to another of its slide; this finds the ones that are the same picture drawn twice (the bytes differ by the encoder). */
export function duplicateGroups(pics: readonly Pic[]): string[][] {
  const bySlide = new Map<string, Pic[]>();
  for (const p of pics) { const k = `${slideKeyOf(p.rec)}|${p.rec.textHash}`; (bySlide.get(k) ?? bySlide.set(k, []).get(k)!).push(p); }
  const out: string[][] = [];
  for (const g of bySlide.values()) {
    if (g.length < 2) continue;
    const used = new Set<number>();
    for (let i = 0; i < g.length; i++) {
      if (used.has(i)) continue;
      const same = [i];
      for (let j = i + 1; j < g.length; j++) {
        if (used.has(j)) continue;
        const d = sigDistance(g[i]!.sig, g[j]!.sig);
        if (g[i]!.imgHash === g[j]!.imgHash || (d.mean <= SAME_MEAN && d.max <= SAME_MAX)) same.push(j);
      }
      if (same.length > 1 && same.some((k) => g[k]!.rec.choice)) { for (const k of same) used.add(k); out.push(same.map((k) => g[k]!.rec.id)); }
    }
  }
  return out.sort((a, b) => (a[0]! < b[0]! ? -1 : 1));
}

// ---- the baseline ----

/** What a baseline keeps of a picture (the preview bytes are kept apart: review-baseline.ts). */
export interface BaseRow {
  key: string; id: string; deck: string; slideId: string; title: string; text: string;
  textHash: string; dataHash: string; layoutHash: string; imgHash: string; sig: number[]; build: string; previewType: string;
}
export const baseRowOf = (p: Pic, previewType: string): BaseRow => ({
  key: p.rec.key, id: p.rec.id, deck: p.rec.deck, slideId: p.rec.slideId, title: p.rec.title, text: p.rec.text,
  textHash: p.rec.textHash, dataHash: p.rec.dataHash, layoutHash: p.rec.layoutHash, imgHash: p.imgHash, sig: Array.from(p.sig as ArrayLike<number>), build: p.rec.build, previewType,
});

export type Why = 'text' | 'data' | 'layout' | 'picture';
export interface Diff {
  added: string[]; removed: string[]; changed: { key: string; id: string; why: Why[] }[]; same: string[];
  /** pictures whose bytes differ but stand under the tolerance: counted, not exported */
  noise: number;
  tolerance: { changedMean: number; changedMax: number };
}
/** The pictures of this run against the baseline's rows of the same set. `scope` holds the talks this run covers whole: a baseline picture in one of them that this run did not make is `removed`
 *  (a partial run reports none). Keys are the join: a renamed title is the same picture with a changed `text`. */
export function compareRuns(prev: ReadonlyMap<string, BaseRow>, now: readonly Pic[], scope: ReadonlySet<string> | null): Diff {
  const out: Diff = { added: [], removed: [], changed: [], same: [], noise: 0, tolerance: { changedMean: CHANGED_MEAN, changedMax: CHANGED_MAX } };
  const seen = new Set<string>();
  for (const p of now) {
    seen.add(p.rec.key);
    const b = prev.get(p.rec.key);
    if (!b) { out.added.push(p.rec.key); continue; }
    const why: Why[] = [];
    if (b.textHash !== p.rec.textHash || b.title !== p.rec.title) why.push('text');
    if (b.dataHash !== p.rec.dataHash) why.push('data');
    if (b.layoutHash !== p.rec.layoutHash) why.push('layout');
    if (b.imgHash !== p.imgHash) {
      const d = sigDistance(b.sig, p.sig);
      if (d.mean > CHANGED_MEAN || d.max > CHANGED_MAX) why.push('picture'); else out.noise++;
    }
    if (why.length) out.changed.push({ key: p.rec.key, id: p.rec.id, why }); else out.same.push(p.rec.key);
  }
  if (scope) for (const [k, b] of prev) if (!seen.has(k) && scope.has(b.deck)) out.removed.push(k);
  out.added.sort(); out.removed.sort(); out.same.sort(); out.changed.sort((a, b) => (a.key < b.key ? -1 : 1));
  return out;
}

/** How many unchanged pictures go along: 2 % of them, at least 5, at most 40, never more than there are. */
export const sampleSize = (unchanged: number): number => Math.min(unchanged, Math.max(5, Math.min(40, Math.ceil(unchanged * 0.02))));
/** A random sample of `n` of `keys`, fresh every run (a fixed seed would show the same few every time). `rand` is injected so a test can fix it. */
export function pickSample(keys: readonly string[], n: number, rand: () => number = Math.random): string[] {
  const a = [...keys];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; }
  return a.slice(0, Math.max(0, n)).sort();
}

// ---- what is wrong with a picture ----

/** Cards past their foot by more than this (px) count as a layout flag (the audit's own check allows 2). */
export const PAST_PX = 2;
/** Why a picture is flagged, as short words: a finding names it, a card runs past its foot, a collision, a duplicate. */
export function flagsOf(r: Rec, named: boolean, duplicate: boolean): string[] {
  return [
    ...(named ? ['finding'] : []), ...(r.boxes.some((b) => b.past > PAST_PX) ? ['past-foot'] : []), ...(r.hits.length ? ['collision'] : []),
    ...(r.faults?.length ? ['figure-fault'] : []), ...(duplicate ? ['duplicate'] : []),
  ];
}

// ---- the run's log of problems ----

/** The lines of a CSV with quoted cells, as cells (the capture's own timing.csv: `"` doubled inside a quoted cell, newlines inside a quote). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
export interface Problem { size: string; file: string; deck: string; stop: string; beat: string; choice: string; status: string; code: string; note: string }
/** The pictures that were not taken (skipped or failed), from a size's timing.csv. A failed capture has no picture to preview, so this list is how a reviewer finds it. */
export function problemsOf(size: string, csv: string): Problem[] {
  const rows = parseCsv(csv), head = rows.shift() ?? [], at = (n: string): number => head.indexOf(n);
  const col = (r: string[], n: string): string => (at(n) >= 0 ? r[at(n)] ?? '' : '');
  return rows.filter((r) => r.length > 3 && col(r, 'status') !== 'taken' && col(r, 'status') !== '').map((r) => ({
    size, file: col(r, 'file'), deck: col(r, 'deck'), stop: col(r, 'stop'), beat: col(r, 'beat'), choice: col(r, 'choice'), status: col(r, 'status'), code: col(r, 'code'), note: col(r, 'note'),
  }));
}

// ---- JPEG size ----

/** The width and height a JPEG says it has (its first start-of-frame marker), or null: read from the header so the preview is sized before the picture is decoded. */
export function jpegSize(b: Uint8Array): { w: number; h: number } | null {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) { i++; continue; }
    const m = b[i + 1]!;
    if (m === 0xff) { i++; continue; }
    if (m === 0xd8 || (m >= 0xd0 && m <= 0xd7) || m === 0x01) { i += 2; continue; }
    const len = (b[i + 2]! << 8) | b[i + 3]!;
    if ((m >= 0xc0 && m <= 0xc3) || (m >= 0xc5 && m <= 0xc7) || (m >= 0xc9 && m <= 0xcb) || (m >= 0xcd && m <= 0xcf)) return { h: (b[i + 5]! << 8) | b[i + 6]!, w: (b[i + 7]! << 8) | b[i + 8]! };
    i += 2 + len;
  }
  return null;
}
