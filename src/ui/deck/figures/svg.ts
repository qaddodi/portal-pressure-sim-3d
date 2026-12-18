// A slide's figure for the Lecture notes as one SVG: the figure drawn by the app (the only raster, a JPEG) with the app's own names laid over it as real text, their halo, leaders and
// rings as SVG lines and shapes (recs.md section 4, choice 5). Real text stays sharp at any zoom and is found by a search in the PDF. Pure: the items are the capture's reading of the
// label layer (ui/capture/capture-dom.ts readLayers), in the page's CSS px; node tests every kind (tests/notes-figures.test.ts).
import { figureItems, type Box, type Item, type Paint } from '../../shell/figure-image.ts';
import type { NameBox } from './grow.ts';
import { wrapAttr } from './wrap.ts';
import { settingLine, type Setting } from './slider-stops.ts';
import { paperWhole, hasTenthsPair } from '../../text/tokens.ts';

const esc = (t: unknown): string => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
const n = (v: number): string => String(Math.round(v * 10) / 10);

/** A CSS font shorthand as the capture writes it (`style weight size family`): its parts, or null when it is not in that form. */
export function fontParts(font: string): { style: string; weight: string; size: number; family: string } | null {
  const m = /^\s*(\S+)\s+(\S+)\s+([\d.]+)px\s+(.+?)\s*$/.exec(font);
  return m ? { style: m[1]!, weight: m[2]!, size: Number(m[3]), family: m[4]! } : null;
}

const alphaAttr = (a: number): string => (a < 0.999 ? ` opacity="${n(a)}"` : '');

/** One item as SVG, moved so the stage's corner is the origin. Gradients are added to `defs`. */
function itemSvg(i: Item, at: { x: number; y: number }, defs: string[]): string {
  const op = alphaAttr(i.alpha);
  if (i.k === 'text') {
    const f = fontParts(i.font);
    const font = f ? `font-style="${esc(f.style)}" font-weight="${esc(f.weight)}" font-size="${n(f.size)}" font-family="${esc(f.family)}"` : `style="font: ${esc(i.font)}"`;
    const x = i.x - at.x, y = i.y - at.y;
    // (a halo is a stroke of the look's halo colour laid under the letters: the labels' own -webkit-text-stroke with paint-order: stroke fill)
    const halo = i.halo && i.haloW > 0 ? ` stroke="${esc(i.halo)}" stroke-width="${n(i.haloW)}" stroke-linejoin="round" paint-order="stroke"` : '';
    const sp = i.spacing ? ` letter-spacing="${n(i.spacing)}"` : '';
    const rot = i.rot ? ` transform="rotate(${n((i.rot * 180) / Math.PI)} ${n(x + i.w / 2)} ${n(y)})"` : '';
    return `<text x="${n(x)}" y="${n(y)}" dominant-baseline="central" ${font} fill="${esc(i.fill)}"${halo}${sp}${rot}${op}>${esc(i.text)}</text>`;
  }
  if (i.k === 'line') {
    return `<line x1="${n(i.x1 - at.x)}" y1="${n(i.y1 - at.y)}" x2="${n(i.x2 - at.x)}" y2="${n(i.y2 - at.y)}" stroke="${esc(i.color)}" stroke-width="${n(i.w)}" stroke-linecap="round"${op}/>`;
  }
  if (i.k === 'path') {
    const [a, b, c, d, e, f] = i.m;
    const stroke = i.stroke && i.sw > 0 ? ` stroke="${esc(i.stroke)}" stroke-width="${n(i.sw)}" stroke-linejoin="${esc(i.join)}" stroke-linecap="${esc(i.cap)}"` : '';
    const paint = `fill="${esc(i.fill ?? 'none')}"${stroke}`;
    return `<path d="${esc(i.d)}" transform="translate(${n(-at.x)} ${n(-at.y)}) matrix(${[a, b, c, d, e, f].map((v) => +v.toFixed(4)).join(' ')})" ${paint}${op}/>`;
  }
  const fill = paintAttr(i.fill, defs);
  const border = i.bw > 0 && i.bc ? ` stroke="${esc(i.bc)}" stroke-width="${n(i.bw)}"` : '';
  return `<rect x="${n(i.x - at.x)}" y="${n(i.y - at.y)}" width="${n(i.w)}" height="${n(i.h)}"${i.r > 0 ? ` rx="${n(i.r)}"` : ''} fill="${fill}"${border}${op}/>`;
}

/** A box's paint: a colour as it is, a gradient as a linearGradient in `defs` (CSS angle: 0 up, 90 right). */
function paintAttr(p: Paint | null, defs: string[]): string {
  if (!p) return 'none';
  if (typeof p === 'string') return esc(p);
  const id = `g${defs.length}`, rad = (p.angle * Math.PI) / 180, dx = Math.sin(rad) / 2, dy = -Math.cos(rad) / 2;
  defs.push(`<linearGradient id="${id}" x1="${n(0.5 - dx)}" y1="${n(0.5 - dy)}" x2="${n(0.5 + dx)}" y2="${n(0.5 + dy)}">${
    p.stops.map(([at, c]) => `<stop offset="${n(Math.max(0, Math.min(1, at)))}" stop-color="${esc(c)}"/>`).join('')}</linearGradient>`);
  return `url(#${id})`;
}

export interface FigureIn {
  /** the stage where the picture was read, page CSS px: its size is the paper box */
  stage: Box;
  /** the figure as drawn, a data URL (image/jpeg) */
  picture: string;
  /** the label layer's items (capture-dom.ts readLayers) */
  items: Item[];
  /** words for a screen reader: what the figure shows */
  label: string;
  /** the wrap design (wrap.ts): the figure's own alpha as a small PNG (data URL, white with the alpha in its alpha channel) that melts the picture's edge into the paper, with no box, and the
   *  outline the notes' lines follow; `id` is unique among the figures of one page (a mask is found by its id in the whole document).
   *  `mask` is '' when the cut is already baked into the picture's pixels (in-app.ts paperPicture): the picture then wears none. */
  wrap?: { id: string; mask: string; rows: readonly number[]; left?: readonly number[]; plate?: boolean; whole?: boolean };
  // (`whole`: cropped to its subject, wrap.ts inkCrop: kept as `data-whole`, a figure with no fade to keep names out of)
  /** what is wrong with the figure as it prints (wrap.ts groundFaults), kept on it as `data-faults` so a proof run can list every figure that bleeds or prints black */
  faults?: readonly string[];
  /** a figure taken along a slide's slider (slider-stops.ts): the slider's name, this figure's value and the key reading there, kept on the SVG as data attributes for the page that captions it */
  setting?: Setting;
  /** where a name may not stand: the picture's strong ink as a coarse grid (wrap.ts inkAttr), read by the notes when they grow the names */
  ink?: string;
}

/** A plate's corner (a picture that fills its frame: wrap.ts isPlate), as a share of its shorter side: about 2.5 mm on a plate's figure, the app's card corner at print size. */
export const PLATE_R = 0.05;

/** The names on a figure, each kept whole: texts that touch (a name, its value and its unit) and the chip grounds under them, as groups of item indices with the group's box and its smallest
 *  letters, moved so the stage's corner is the origin. A turned text (a probe's reading) is a name too, boxed by the space its turn takes and grouped only with texts turned the same way: it is
 *  grown on paper like any name (owner's audit, 14 Dec 2026: the probe's "5.6 kPa" printed at 2.5 pt). A line, path or ground that touches no text stays out of every group. On paper each group
 *  is grown toward a print size (grow.ts): the two outside reviews, 13 Dec, found the names printed at 2.5 to 3.9 pt. */
export function nameGroups(items: readonly Item[], at: { x: number; y: number }): { of: number[]; box: NameBox }[] {
  const boxes = items.map((i) => {
    if (i.k === 'text') {
      const f = fontParts(i.font)?.size ?? 12, h = f * 1.25, w = Math.max(1, i.w);
      if (!i.rot) return { x: i.x - at.x, y: i.y - at.y - h / 2, w, h, f, rot: 0 };
      // (a turned text turns about its middle: the box is what its turn takes)
      const c = Math.abs(Math.cos(i.rot)), s = Math.abs(Math.sin(i.rot)), bw = w * c + h * s, bh = w * s + h * c;
      return { x: i.x - at.x + w / 2 - bw / 2, y: i.y - at.y - bh / 2, w: bw, h: bh, f, rot: i.rot };
    }
    return i.k === 'box' ? { x: i.x - at.x, y: i.y - at.y, w: i.w, h: i.h, f: 0, rot: 0 } : null;
  });
  const up = items.map((_, i) => i), root = (i: number): number => (up[i] === i ? i : (up[i] = root(up[i]!)));
  const touch = (a: NonNullable<(typeof boxes)[number]>, b: typeof a): boolean => {
    // (words within half an em are one name: the app sets a name and its value as two texts a few pixels apart)
    const pad = a.f && b.f ? 0.5 * Math.min(a.f, b.f) : 0;
    return a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;
  };
  // (two texts that each carry a label's own point, and not the same one, are two names however near the screen set them: "Central vein" and "Portal venule" stood one under the other, joined,
  // and printed as one name with the first one's point, the portal venule's leader running across the figure from under the central vein; owner, 17 Dec 2026, Sites Fig. 10)
  const labKey = (i: number): string | null => {
    const it = items[i]!, l = it.k === 'text' ? it.lab : undefined;
    return l && Number.isFinite(l.x) && Number.isFinite(l.y) ? `${Math.round(l.x * 2)} ${Math.round(l.y * 2)}` : null;
  };
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i], b = boxes[j], la = labKey(i), lb = labKey(j);
      if (la && lb && la !== lb) continue;
      // (a turned text joins only a text turned the same way, and never a ground: a ground is the chip of an upright name)
      if (a && b && (a.f || b.f) && (a.rot || b.rot ? a.f > 0 && b.f > 0 && Math.abs(a.rot - b.rot) < 0.01 : true) && touch(a, b)) up[root(i)] = root(j);
    }
  }
  // (and the texts of one label are one name however far apart the screen set them: each carries its label's own point (capture-dom.ts `lab`). A station's change chip stands a gap past its
  // value, "Portal vein 19" then "+9 vs healthy" 23 px on: read as two names, the chip was left off as a reading with no name and the name printed 148 px from its vessel with no leader,
  // bleed-72h Fig. 5 at 6b1eeecc4, design lead's N1)
  const byLab = new Map<string, number>();
  items.forEach((it, i) => {
    if (it.k !== 'text' || !it.lab || !Number.isFinite(it.lab.x) || !Number.isFinite(it.lab.y)) return;
    const key = `${Math.round(it.lab.x * 2)} ${Math.round(it.lab.y * 2)}`, first = byLab.get(key);
    if (first == null) byLab.set(key, i); else up[root(i)] = root(first);
  });
  const by = new Map<number, number[]>();
  boxes.forEach((b, i) => { if (b) by.set(root(i), [...(by.get(root(i)) ?? []), i]); });
  return [...by.values()].filter((of) => of.some((i) => boxes[i]!.f > 0)).map((of) => {
    const bs = of.map((i) => boxes[i]!), x = Math.min(...bs.map((b) => b.x)), y = Math.min(...bs.map((b) => b.y));
    const w = Math.max(...bs.map((b) => b.x + b.w)) - x, h = Math.max(...bs.map((b) => b.y + b.h)) - y;
    return { of, box: { x, y, w, h, f: Math.min(...bs.filter((b) => b.f > 0).map((b) => b.f)) } };
  });
}

/** Two texts of one look stand this close (a share of their size past any tracking) when they are letters of one word: the browser reads each letter's box as its full advance, so the
 *  letters of a word abut, and the space between two words is about 0.28 of the size. */
export const GLUE_EM = 0.12;
/** Two texts of one look on one line within this of each other (a share of their size past any tracking) are words of one run, a space apart. */
const RUN_EM = 0.6;
type TextItem = Extract<Item, { k: 'text' }>;
const isText = (i: Item): i is TextItem => i.k === 'text';
const sizeOf = (i: TextItem): number => fontParts(i.font)?.size ?? 12;
/** The app's reversed-flow mark is a word of its own (reversedInWords says it in words). */
const MARK = '\u27f2';

/**
 * The words of one line of a name, in one look, set as one text (owner's capture, 14 Dec 2026, Safari: "ortal vei n", "gast ri c", "mesent eri c"). The capture reads each word where
 * the screen's browser put it, and where its canvas would set a word at another width than the browser did (Safari, a tracked caption, tabular figures) it reads the word one letter at a
 * time (ui/capture/capture-dom.ts). On paper every letter then stood at the screen's x in the page's own font, and every later step took each letter for a word. Here the letters of a word
 * join with no space and the words of a run with one, so a printed name never holds a letter or a word at an x of its own: the printing browser sets the run. Consecutive texts of one look
 * (font, ink, halo, alpha, tracking), upright, on one line: a letter that says whether it begins a word (`wb`) is one with the word before it or the next word as it says; of the rest, closer
 * than GLUE_EM of their size past the tracking they are one word, closer than RUN_EM the next word. A tracked caption
 * ("STOMACH") keeps its tracking as the run's letter-spacing. A value in another size or weight stays a text of its own (grow.ts stackOf reads where it begins).
 */
export function wordRuns(items: readonly Item[]): Item[] {
  const out: Item[] = [];
  for (const it of items) {
    const prev = out.at(-1);
    if (prev && isText(prev) && isText(it) && !prev.rot && !it.rot && prev.font === it.font && prev.fill === it.fill && prev.halo === it.halo && prev.haloW === it.haloW
      && prev.alpha === it.alpha && Math.abs(prev.spacing - it.spacing) < 0.01 && prev.text.trim() !== MARK && it.text.trim() !== MARK) {
      const size = sizeOf(it), gap = it.x - (prev.x + prev.w), ls = Math.max(0, it.spacing);
      if (Math.abs(prev.y - it.y) < 0.2 * size && gap > -0.35 * size && (it.wb === false || gap < RUN_EM * size + 2 * ls)) {
        // (a letter the capture read at a time says itself whether it begins a word: the text's own spaces, never x, which a tracked caption puts at any gap, "E s o p h a g u s", "RIGHTATRIUM";
        // geometry decides only for a text that does not say)
        const glue = it.wb !== undefined ? !it.wb : gap < GLUE_EM * size + ls && touches(prev.text, it.text, true);
        // (the run keeps the label's reading whole from whichever of its texts is the number: capture-dom.ts lab)
        const lab = prev.lab?.whole ? prev.lab : it.lab ?? prev.lab;
        out[out.length - 1] = { ...prev, text: `${prev.text.trimEnd()}${glue ? '' : ' '}${it.text.trimStart()}`, w: Math.max(prev.w, it.x + it.w - prev.x), ...(lab ? { lab } : {}) };
        continue;
      }
    }
    out.push(it);
  }
  return out;
}

/**
 * Whether two texts set close on one line are one word: a sign or mark joined to what it marks ("+763" and "%", "(" and "11"), or a letter the capture read apart joined to its word.
 * Two words of letters or figures are never one, however close the screen set them (the review, 14 Dec 2026: "Azygos11.6", "Sinusoids13.6", "Bile ductuleHepatic arteriole").
 */
function touches(before: string, after: string, oneLook = false): boolean {
  const a = before.trimEnd(), b = after.trimStart(), wordEnd = /[\p{L}\p{N}]$/u.test(a), wordStart = /^[\p{L}\p{N}]/u.test(b);
  if (!wordEnd || !wordStart) return true;
  // (a letter read apart, in one look: the capture reads a word one letter at a time where its canvas sets it at another width (capture-dom.ts), so one side is a single letter. Runs of
  // two looks (a name and its bold reading) are each whole words already: never one)
  return oneLook && (a.split(/\s+/).at(-1)!.length === 1 || b.split(/\s+/)[0]!.length === 1);
}

/** The texts of a name that follow the one before them on their line with no space between (a value and its "%", set as two texts that touch): printed with no space when the notes set
 *  the line as one text (names-dom.ts oneTextPerLine). Indices into `name`. */
export function gluedTexts(name: readonly Item[]): Set<number> {
  const out = new Set<number>();
  name.forEach((it, k) => {
    if (!isText(it) || it.rot) return;
    const size = sizeOf(it);
    const prev = name.slice(0, k).filter((p): p is TextItem => isText(p) && !p.rot && Math.abs(p.y - it.y) < 0.2 * size && p.x < it.x && p.halo === it.halo && p.haloW === it.haloW).at(-1);
    if (prev && it.x - (prev.x + prev.w) < GLUE_EM * size && touches(prev.text, it.text)) out.add(k);
  });
  return out;
}

/** A unit of a quantity other than pressure: a name that says one keeps its decimals (an ascites of 6.1 L, a flow of 0.7 L/min, a stiffness of 12.5 kPa). */
const OTHER_UNIT = /(?:\b(?:L\/min|mL\/min|mL\/day|mL|L|cm\/s|kPa|mm|g\/dL|mg\/dL|days?|weeks?|months?|years?)\b|%|O\u2082)/;
/** The names of a pressure or a gradient: a name that says one reads mmHg though it prints no unit (the catheter's brackets, "HVPG 10.8"). */
const PRESSURE_NAME = /\b(?:HVPG|PPG|PSG|WHVP|FHVP|EUS-PPG|gradient)\b/;
/** Whether a figure's names read pressures: one of its names says mmHg and none says the unit of another quantity (the Pressure lens prints the unit only on a slide's named or selected
 *  station, scene/labels/unit-rule.ts, so "Portal vein 18.2" beside "Splenic vein 11 mmHg" is a pressure too). */
export function readsPressure(items: readonly Item[]): boolean {
  const said = items.map((i) => (isText(i) ? i.text : '')).join(' ');
  return /\bmmHg\b/.test(said) && !OTHER_UNIT.test(said);
}

/**
 * A name's pressure printed whole, as the charts beside it print it (owner, 14 Dec 2026: "Whole numbers for stations"; and on his card the same day, "Round gradients whole too": an HVPG,
 * a PPG, a drop across a segment or a stent print whole in a figure as well). A name reads a pressure when it says mmHg, or when `pressure` (the figure's other names read pressures:
 * readsPressure) and it says no unit of another quantity. Upright or turned (a catheter's brace sets its reading up its side), every text of it. The texts after a shortened one on its line
 * keep their place in the name, and the notes set each line as one text, so no gap opens and none overprints (names-dom.ts oneTextPerLine).
 */
export function stationsWhole(name: readonly Item[], pressure = false): Item[] {
  const said = name.map((i) => (isText(i) ? i.text : '')).join(' ');
  // (a label whose reading the app rounded once from its raw value (scene/labels controller.ts Draw.whole) prints that, whatever the figure says beside it)
  const rule = !OTHER_UNIT.test(said) && (pressure || /\bmmHg\b/.test(said) || PRESSURE_NAME.test(said));
  if (!rule && !name.some((i) => isText(i) && i.lab?.whole)) return [...name];
  const out = name.map((i) => ({ ...i }));
  for (const i of out) {
    if (!isText(i)) continue;
    const whole = i.lab?.whole;
    if (!(whole ? /\d/.test(i.text) : rule && /\d\.\d/.test(i.text))) continue;
    const was = i.text, now = whole ? was.replace(/[+\u2212-]?\d+(?:\.\d+)?/, whole) : paperWhole(was), lost = i.w * (1 - [...now].length / [...was].length);
    i.text = now;
    // (a turned text keeps its middle, which it turns about: itemSvg)
    if (i.rot) { i.x += lost / 2; i.w -= lost; continue; }
    i.w -= lost;
    const size = sizeOf(i);
    // (only the texts of its own copy close up: the halo copy of a name and its ink are each shortened once, and moving every text for each of the two moved the unit twice, "+10mmHg")
    for (const j of out) if (j !== i && isText(j) && !j.rot && j.halo === i.halo && j.haloW === i.haloW && Math.abs(j.y - i.y) < 0.35 * size && j.x > i.x) j.x -= lost;
  }
  return out;
}

/** Set by the notes walk for the figure it is drawing: the slide stands beside a slide that sets the WHVP and the Sinusoids pressure together (in-app.ts nearPair). */
export const paperWedge = { tenths: false };
/** Whether a slide is the one before or after a slide whose line sets the WHVP beside the Sinusoids pressure: its figure shows the same reading, so it prints the same tenth. */
export const nearPair = (slides: readonly { id: string; line?: string }[], id: string): boolean => {
  const i = slides.findIndex((x) => x.id === id);
  return i >= 0 && [i - 1, i, i + 1].some((j) => hasTenthsPair(slides[j]?.line ?? ''));
};
/** The names of a figure that print the wedged and the sinusoidal pressure together keep their tenths on paper (tokens.ts TENTHS_PAIR, owner 18 Dec: "decimal 18.something to show that they're
 *  different"): the indexes of the "Sinusoids" and the "WHVP" names, both only when both carry a number to a tenth. */
export function tenthsNames(names: readonly (readonly Item[])[], wedgeAlso = paperWedge.tenths): Set<number> {
  const words = names.map((n) => n.map((i) => (isText(i) ? i.text : '')).join(' ')), tenth = /\d\.\d/;
  const sin = words.findIndex((w) => /^\s*Sinusoids?\b/.test(w) && tenth.test(w)), wedge = words.findIndex((w) => /\bWHVP\b/.test(w) && tenth.test(w));
  const pair = sin >= 0 && wedge >= 0 ? [sin, wedge] : [];
  // (on a slide beside a pair slide the same reading keeps its tenth without the Sinusoids name: 18.1 on one figure, 18 on the next, was one reading printed two ways)
  return new Set([...pair, ...(wedgeAlso ? words.flatMap((w, i) => (/\bWHVP\b/.test(w) && tenth.test(w) ? [i] : [])) : [])]);
}

/** The names of a figure that print a gradient beside both its stations (WHVP, FHVP, HVPG) print them so the page subtracts: the HVPG keeps its own rounding and the FHVP, the low station, takes
 *  the rounding difference (owner, 15 Dec, H3; the same rule as the words and the tables, tokens.ts paperNumber). Only whole numbers on paper, only when the three stand in one figure and are
 *  within the last digit of adding up; the digits are rewritten in place (a number that would change its length is left). */
export function lowStationsSubtract(names: readonly (readonly Item[])[]): void {
  const found: Record<string, { texts: TextItem[]; n: number }> = {};
  for (const name of names) {
    const words = name.map((i) => (isText(i) ? i.text : '')).join(' '), m = /\b(WHVP|FHVP|HVPG)\b[^\d\u2212-]*(\d+)\b(?!\.)/.exec(words);
    if (!m || found[m[1]!]) continue;
    // (every text that carries the number: the halo copy of a name and its ink are two texts)
    const has = new RegExp(`(?:^|[^\\d.])${m[2]}(?![\\d.])`), texts = name.filter((i): i is TextItem => isText(i) && has.test(i.text));
    if (texts.length) found[m[1]!] = { texts, n: Number(m[2]) };
  }
  const { WHVP: w, FHVP: lo, HVPG: g } = found;
  if (!w || !lo || !g) return;
  const want = w.n - g.n;
  if (want === lo.n || Math.abs(want - lo.n) > 1 || want < 0 || String(want).length !== String(lo.n).length) return;
  for (const t of lo.texts) t.text = t.text.replace(String(lo.n), String(want));
}

/** A name's change line that says nothing at the precision it prints: "Right hepatic vein 0.0 mmHg drop", "+0 vs healthy" (The portal circulation Fig. 5, 14 Dec, review item 22).
 *  A reading of a change (a drop, above or below healthy, since, vs) whose every number is zero is left off, its number through its change word; the name beside or above it stays.
 *  A pressure of 0 is a reading, and stays. */
/** A dash the app prints for a reading it has none of: a chamber's drop, a tied-off vessel, a value not yet worked out. A textbook names the part and prints no reading there, so the
 *  paper leaves the dash off and keeps the name (review, 14 Dec 2026: "the right atrium still shows a drop or dash", where-resistance Figs 5 and 11, circulation Fig 5). */
const NO_READING = /(?:^|\s)[\u2014\u2013]$/;
export function noDash(name: readonly Item[]): Item[] {
  return name.flatMap((i): Item[] => {
    if (i.k !== 'text' || !NO_READING.test(i.text.trimEnd())) return [i];
    const left = i.text.trimEnd().replace(NO_READING, '').trimEnd();
    return left ? [{ ...i, text: left }] : [];
  });
}

/**
 * A rise over healthy reads "+9 mmHg" on paper, not "9 mmHg above healthy" (owner, 16 Dec 2026, Sites Fig. 10: "should read better, smaller, like +9 mmHg"): the key says what the colour counts
 * from. The sign goes on the number, the unit loses its words, and the unit (and any text after it) moves by what the sign adds and the words take away, so nothing overprints.
 */
const RISE_UNIT = /^(\s*mmHg)\s+above\s+healthy\s*$/;
const BARE_NUMBER = /^\d+(?:\.\d+)?$/;
export function riseSigned(name: readonly Item[]): Item[] {
  const out = name.map((i) => ({ ...i }));
  for (const i of out) {
    if (!isText(i) || i.rot) continue;
    // (the number and its unit set as one text, the usual form on a figure: "9 mmHg above healthy")
    const one = /^(\d+(?:\.\d+)?) mmHg above healthy$/.exec(i.text);
    if (one) {
      const was = i.text, now = `+${one[1]} mmHg`;
      i.text = now;
      i.w *= [...now].length / [...was].length;
      continue;
    }
    const m = RISE_UNIT.exec(i.text);
    if (!m) continue;
    // (the number of the same copy, on the same line, nearest before the unit)
    const same = (j: Item): j is TextItem => isText(j) && !j.rot && j.halo === i.halo && j.haloW === i.haloW;
    const num = out.filter((j): j is TextItem => same(j) && j !== i && BARE_NUMBER.test(j.text.trim()) && j.x < i.x && Math.abs(j.y - i.y) < sizeOf(i) * 1.5).sort((a, b) => b.x - a.x)[0];
    if (!num) continue;
    const sign = num.w / Math.max(1, [...num.text].length), wasW = i.w, keep = m[1]!;
    num.text = `+${num.text.trim()}`;
    num.w += sign;
    i.text = keep;
    i.w = wasW * ([...keep].length / Math.max(1, [...m[0]].length));
    const move = sign;
    i.x += move;
    const shift = move - (wasW - i.w);
    for (const j of out) if (j !== i && same(j) && Math.abs(j.y - i.y) < 0.35 * sizeOf(i) && j.x > i.x - move + 0.01 && j !== num) j.x += shift;
  }
  return out;
}

const CHANGE_WORD = /\b(?:drop|above|below|vs|since|change|rise|fall|healthy)\b/i;
// (one row of a name: texts of the same copy whose heights overlap. The app sets a station's number larger than its unit, so the number's middle sits a few units above the unit's,
// "0" at y 636.6 and 20.8 px beside "mmHg drop" at 639.6 and 12 px; a row read as y within half a unit split them and the zero drop printed, prehepatic Fig. gradients 2, 15 Dec)
const sameRow = (a: TextItem, b: TextItem): boolean => a.halo === b.halo && a.haloW === b.haloW && Math.abs(a.y - b.y) < 0.4 * Math.min(sizeOf(a), sizeOf(b));
export function noZeroChange(name: readonly Item[]): Item[] {
  const rows: TextItem[][] = [];
  for (const i of name) if (isText(i) && !i.rot) {
    const row = rows.find((r) => r.some((j) => sameRow(i, j)));
    if (row) row.push(i); else rows.push([i]);
  }
  const off = new Set<Item>();
  for (const row of rows) {
    const line = [...row].sort((a, b) => a.x - b.x);
    line.forEach((it, j) => {
      if (!CHANGE_WORD.test(it.text)) return;
      // (the reading is the nearest number at or before the change word, through the word: the name on the same row stays)
      let k = j;
      while (k >= 0 && !/\d/.test(line[k]!.text)) k--;
      if (k < 0) return;
      const span = line.slice(k, j + 1), nums = span.map((t) => t.text).join(' ').match(/\d+(?:\.\d+)?/g) ?? [];
      if (nums.every((x) => Number(x) === 0)) for (const t of span) off.add(t);
    });
  }
  return name.filter((i) => !off.has(i));
}

/** The app's reversed-flow mark (scene/labels: "⟲" after a vessel's reading) said in words on paper. Printed alone the glyph read as an interface icon (Collaterals and varices Fig. 5,
 *  under the left gastric vein, review item 23), and paper has no hover to name it. The words take the look of the name's own reading (its change line, else its value), in the mark's place. */
export const REVERSED_WORDS = 'flow reversed';
export function reversedInWords(name: readonly Item[]): Item[] {
  const texts = name.filter((i): i is Extract<Item, { k: 'text' }> => i.k === 'text');
  const words = texts.filter((t) => /\d/.test(t.text)).at(-1) ?? texts.find((t) => t.text.trim() !== '\u27f2');
  return name.map((i) => {
    if (i.k !== 'text' || i.text.trim() !== '\u27f2') return i;
    const font = words?.font ?? i.font, size = fontParts(font)?.size ?? 12;
    return { ...i, text: REVERSED_WORDS, font, fill: words?.fill ?? i.fill, w: 0.52 * size * REVERSED_WORDS.length };
  });
}

/** A name's anchor dot (a small round ground) that no printed name points from: no leader ends at it and no name stands beside it. The name it marked was left out (faded, off the stage),
 *  and the dot printed alone on the drawing (Sites Fig. 1, a black dot right of marker 4, review item 6). Such dots are left out; every other item is kept, in order. */
export function lostDots(items: readonly Item[]): Item[] {
  const dot = (i: Item): i is Extract<Item, { k: 'box' }> => i.k === 'box' && i.w > 0 && i.w <= 12 && Math.abs(i.w - i.h) < 1 && i.r >= i.w / 2 - 0.5;
  const lines = items.filter((i): i is Extract<Item, { k: 'line' }> => i.k === 'line');
  const texts = items.filter((i): i is Extract<Item, { k: 'text' }> => i.k === 'text' && !!i.text.trim());
  const held = (d: Extract<Item, { k: 'box' }>): boolean => {
    const cx = d.x + d.w / 2, cy = d.y + d.h / 2, near = Math.max(d.w, 4);
    if (lines.some((l) => Math.hypot(l.x1 - cx, l.y1 - cy) <= near || Math.hypot(l.x2 - cx, l.y2 - cy) <= near)) return true;
    return texts.some((t) => {
      const em = fontParts(t.font)?.size ?? 12;
      return cx > t.x - 1.5 * em && cx < t.x + t.w + 1.5 * em && Math.abs(cy - t.y) < 1.5 * em;
    });
  };
  return items.filter((i) => !dot(i) || held(i));
}

/** The larger a step marker's numeral stands over the smallest letters of a figure (the app sets it 1.75 times a name's size, ui/scene/labels/labels.css `.cl[data-fig="step"]`). */
const STEP_OVER = 1.5;
/**
 * Whether a name is a numbered step of the figure ("1" to "5" along the route): its one numeral alone, in bold, a good deal larger than the figure's names. The notes print such a name as the
 * disc its words are marked with (names-dom.ts stepDisc): the figure's numbers then look like the numbers in the text beside it (Mohammad, 15 Dec: "the circles you know").
 */
export function isStepName(name: readonly Item[], smallest: number): boolean {
  const texts = name.filter((i): i is TextItem => isText(i) && !!i.text.trim());
  if (!texts.length || texts.some((t) => t.rot)) return false;
  const said = new Set(texts.map((t) => t.text.trim()));
  if (said.size !== 1 || !/^\d{1,2}$/.test([...said][0]!)) return false;
  return texts.every((t) => { const f = fontParts(t.font); return !!f && Number(f.weight) >= 600 && f.size >= STEP_OVER * smallest; });
}

/** A name's anchor, the point its label names (capture-dom.ts `lab`), as `data-anchor` in the figure's units: every leader the notes draw for it ends there (names-dom.ts). None where no
 *  text of it carries one (an organ's caption, a card's words). */
export function anchorAttr(name: readonly Item[], at: { x: number; y: number }): string {
  const p = name.find((i): i is TextItem => isText(i) && !!i.lab && Number.isFinite(i.lab.x) && Number.isFinite(i.lab.y))?.lab;
  return p ? ` data-anchor="${n(p.x - at.x)} ${n(p.y - at.y)}"` : '';
}

/** The figure as one SVG of the stage's size: the picture under, the settled names on the stage over it (figure-image.ts figureItems: faded and off-stage ones are left out). */
export function figureSvg(f: FigureIn): string {
  const defs: string[] = [];
  const items = lostDots(figureItems(f.items, f.stage)), groups = nameGroups(items, f.stage), named = new Set(groups.flatMap((g) => g.of)), pressure = readsPressure(items);
  // (each name's letters set as words and its words as runs first, so every later rule reads words, never letters: wordRuns)
  const runs = groups.map((g) => wordRuns(g.of.map((k) => items[k]!))), tenths = tenthsNames(runs);
  const shaped = runs.map((r, gi) => reversedInWords(riseSigned(noZeroChange(noDash(tenths.has(gi) ? r : stationsWhole(r, pressure))))));
  // (a figure that prints a gradient beside its two stations prints them so they subtract: the low station takes the rounding difference, tokens.ts PAPER_GRADIENT)
  lowStationsSubtract(shaped);
  const smallest = Math.min(...items.filter(isText).map((t) => fontParts(t.font)?.size ?? Infinity));
  const steps = new Set(shaped.flatMap((name, gi) => (isStepName(name, smallest) ? [gi] : [])));
  const nameSvg = (gi: number): string => {
    const texts = shaped[gi]!, glued = gluedTexts(texts);
    return texts.map((i, k) => itemSvg(i, f.stage, defs).replace(/^<text /, glued.has(k) ? '<text data-glue="" ' : '<text ')).join('');
  };
  // (lines, paths and lone grounds first, in order, so a leader runs under its name; then each name whole, as a group that the notes can grow on paper)
  // (a turned text, in no name, prints its pressure whole as a name does: a catheter's brace reading)
  const body = items.map((i, k) => (named.has(k) ? '' : itemSvg(isText(i) && i.rot ? stationsWhole([i], pressure)[0]! : i, f.stage, defs))).join('')
    + groups.map((g, gi) => {
      const box = [g.box.x, g.box.y, g.box.w, g.box.h, g.box.f].map(n).join(' '), marker = steps.has(gi) ? ' data-marker=""' : '';
      const rank = g.of.some((k) => { const i = items[k]!; return isText(i) && i.lab?.rank === 'quiet'; }) ? ' data-rank="quiet"' : '';
      return `<g data-name="${box}"${anchorAttr(g.of.map((k) => items[k]!), f.stage)}${marker}${rank}>${nameSvg(gi)}</g>`;
    }).join('');
  const w = n(f.stage.w), h = n(f.stage.h);
  // (the wrap design: only the picture is masked, so the names over it stay real text; a mask laid on the whole figure would make a PDF of its names a picture)
  const wid = f.wrap ? `fm-${f.wrap.id.replace(/[^\w-]/g, '')}` : '';
  // (a plate, a picture that fills its frame, is clipped to the app's rounded corner instead: whole, sharp, never faded)
  const plate = !!f.wrap?.plate;
  if (f.wrap && plate) {
    defs.push(`<clipPath id="${wid}"><rect x="0" y="0" width="${w}" height="${h}" rx="${n(PLATE_R * Math.min(f.stage.w, f.stage.h))}"/></clipPath>`);
  } else if (f.wrap?.mask) {
    defs.push(`<mask id="${wid}" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}" style="mask-type: alpha">`
      + `<image href="${esc(f.wrap.mask)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none"/></mask>`);
  }
  const wrapAt = (f.wrap
    ? ` data-wrap="${wrapAttr(f.wrap.rows)}"${f.wrap.left ? ` data-wrap-l="${wrapAttr(f.wrap.left)}"` : ''}${plate ? ' data-plate=""' : ''}${f.wrap.whole ? ' data-whole=""' : ''}`
    : '')
    + (f.faults?.length ? ` data-faults="${esc(f.faults.join('; '))}"` : '') + (f.ink ? ` data-ink="${esc(f.ink)}"` : '');
  const wears = !f.wrap || (!plate && !f.wrap.mask) ? '' : plate ? ` clip-path="url(#${wid})"` : ` mask="url(#${wid})"`;
  const picture = `<image href="${esc(f.picture)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none"${wears}/>`;
  const g = f.setting;
  const reads = g?.reading ? ` data-reading="${esc(g.reading.name)}" data-reading-value="${esc(g.reading.value)}"` : '';
  const settingAt = g ? ` data-setting="${esc(g.name)}" data-setting-value="${esc(g.value)}"${reads}` : '';
  const said = esc(g ? `${settingLine(g)}. ${f.label}` : f.label);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${said}"${wrapAt}${settingAt}>`
    + `${defs.length ? `<defs>${defs.join('')}</defs>` : ''}${picture}${body}</svg>`;
}

/** The names a figure carries, for its screen reader words: each settled text on the stage once, in order. */
export function figureWords(items: Item[], stage: Box): string {
  const seen = new Set<string>();
  for (const i of figureItems(items, stage)) if (i.k === 'text') seen.add(i.text.trim());
  return [...seen].join(', ');
}
