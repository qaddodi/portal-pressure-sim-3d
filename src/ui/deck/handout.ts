// Speaker notes, printed or saved as a PDF (Present > a talk > Print notes). Redesigned from first principles, 29 Nov 2026 (owner: "make them perfect and beautiful to print or
// save as pdf regardless of what slide deck. New way first principles complete redesign"). docs/handouts.md says what is on the page and why.
//
// Perfect every time means nothing on the page is kept anywhere but in the talk itself: the page is written from the deck the app plays at the moment Print is pressed, and the
// numbers are the model's at each slide (slideFps), formatted as the slide's own tiles format them (tokens.ts valueText). So a slide whose words or numbers change prints the new
// ones; there is no stored picture or copy to go stale. The slides' figures (deck/figures, owner 13 Dec 2026) are drawn by the app on the reader's device when Print notes is pressed, so they
// cannot go stale either. The hand-written part (the notes, the question for the room) is held to its slide by tests/notes-match-slides.test.ts.
//
// The page, per slide: its number and where it falls in the talk's time, the title as the room reads it, a quiet "On screen" panel (the case card, the line with its readings in bold,
// the equation and the tiles' readings), then what to say (the notes), the question for the room with its answer, and the sources the note names, set apart in small type.
// A slide that was cut into several cards (overlay.ts SPLIT_PAGES) is one block: its cards' words in order, its note and question once.
// Black ink on white in any look and on any paper size. On paper the full notes are a journal page (owner, 1 Dec 2026, "Two columns, recs 2 to 6"; docs/approved/notes-pdf-layout.md):
// two columns, the slide number in the title line and the minute in the small line over it, the line to say under the title, and only the top of a block (title, Do, say line,
// On screen, chart) kept whole; the background, the question and the sources flow on into the next column.
import type { Deck, Slide, EqPart } from '../../decks/schema.ts';
import { parseLine, type Piece } from '../text/line.ts';
import { reading, lineText } from './line-text.ts';
import { outlineOf, OBJECTIVES_HEAD, OUTLINE_HEAD } from '../../decks/outline.ts';
import { CHECK_TITLE } from '../../decks/check.ts';
import { caseOf } from '../../decks/schema.ts';
import { slideFps, type Fp } from '../talk/slide-states.ts';
import { plainText } from '../text/tokens.ts';
import { TILE } from '../charts/tiles.generated.ts';
import { download } from './download.ts';
import { PAPER_VARS, PAPER_FONT } from './notes-wait.ts';
import { sayOf } from '../../decks/say/index.ts';
import { ASKED } from '../../decks/say/asked.ts';
import { samePicture } from '../charts/svg.ts';
import { notesOf, blocksOf, minuteAt, splitSources, NOTE_WORDS as NW, type NoteBlock } from './notes-model.ts';
import { GAP, MARGINS, pageCSS, paperOf, printsInDialog, sheetBox, paginate, type Box } from './notes-pages.ts';
import { PLATE_GAP_MM } from './notes-wrap.ts';
import { AUTHOR } from '../shell/words.ts';
import { readMetric } from '../layout-snap.ts';
import { DISPLAY_FAMILY, DISPLAY_SIZE_ADJUST, DISPLAY_STACK, displayLoad } from '../type-faces.ts';
import { fileSlug } from '../text/slug.ts';
import { keyModel, lensColours, KEY_LENSES } from '../../scene/labels/key.ts';
import type { LensId } from '../../scene/lenses/model.ts';

/** The page's side padding on screen, in px, and the room a scaled sheet keeps from the screen's edge besides it (sheetFit). */
const SIDE = 20, FIT_ROOM = 8;

const esc = (t: unknown) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);
export { lineText, blocksOf, minuteAt, splitSources };
export const slug = (t: string): string => fileSlug(t, 60, 'notes');

/** The same line as HTML, with the readings and the bold words in bold, as the card sets them. */
function lineHTML(line: string, fp: Fp | null, fpAt: (id: string) => Fp | null): string {
  // (a figure's marker keeps the stop after it on its line: "capillaries 1," never ends a line with the disc and starts the next with the comma, 13 Dec run6)
  return markersHTML(line, fp, fpAt).replace(/(<span class="mk">\d+<\/span>)([,.;:)])/g, '<span class="nb">$1$2</span>');
}
function markersHTML(line: string, fp: Fp | null, fpAt: (id: string) => Fp | null): string {
  return parseLine(line).map((p: Piece) => {
    switch (p.t) {
      case 'value': return `<b class="n">${esc(reading(p.key, p.at, p.decimals === 0, fp, fpAt))}</b>`;
      case 'bold': return `<b>${esc(p.text)}</b>`;
      case 'term': return esc(p.label);
      case 'step': return `<span class="mk">${esc(String(p.n))}</span>`;
      default: return esc(p.text);
    }
  }).join('');
}

/** A slide's equation as HTML, as the card sets it (TeachingCard's MathML): a term's subscript under it ("P" with "portal vein" below, never a bare "P"), a fraction's halves
 *  over a slash. Its plain `text` alone dropped every subscript, so eight slides printed "PPG = P − P" and "SAAG = Albumin − Albumin". */
export function eqHTML(parts: readonly EqPart[]): string {
  const subIn = (ps: readonly EqPart[] | undefined): boolean => !!ps?.some((q) => !!q.sub || subIn(q.num) || subIn(q.den));
  return parts.map((p) => {
    // (a fraction prints its own plain reading, "P ⋅ r / w", unless a half carries a subscript: then its halves, "1 / R" with "total" below)
    if (p.tag === 'mfrac' && p.num?.length && p.den?.length && (subIn(p.num) || subIn(p.den))) {
      const half = (h: readonly EqPart[]) => (h.length > 1 ? `(${eqHTML(h)})` : eqHTML(h));
      return `${half(p.num)} / ${half(p.den)}`;
    }
    return p.sub ? `${esc(p.text)}<sub>${esc(p.sub)}</sub>` : esc(p.text);
  }).join(' ');
}

// (the app's own faces and ranges, as public/fonts/fonts.css declares them; tests/notes-print.test.ts holds the two lists the same)
const GREEK_EXT = 'U+1F00-1FFF';
const GREEK = 'U+0370-0377, U+037A-037F, U+0384-038A, U+038C, U+038E-03A1, U+03A3-03FF';
const LATIN_EXT = [
  'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329',
  'U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F',
  'U+A720-A7FF',
].join(', ');
const LATIN = [
  'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304',
  'U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212',
  'U+2215, U+FEFF, U+FFFD',
].join(', ');
const SYMBOLS = [
  'U+2074, U+207B, U+2082, U+2190, U+2192, U+2194, U+21C5, U+21E7',
  'U+2248, U+2260, U+2264, U+2265, U+221A, U+221D, U+221E, U+2318',
  'U+2325, U+25B2, U+25BC, U+25CB, U+2713, U+2714, U+2715, U+27F2',
].join(', ');
const FONTS: [string, string, string][] = [
  ['Inter', 'inter-greek-ext.woff2', GREEK_EXT],
  ['Inter', 'inter-greek.woff2', GREEK],
  ['Inter', 'inter-latin-ext.woff2', LATIN_EXT],
  ['Inter', 'inter-latin.woff2', LATIN],
    [DISPLAY_FAMILY, 'fraunces-latin-ext.woff2', LATIN_EXT],
  [DISPLAY_FAMILY, 'fraunces-latin.woff2', LATIN],
  ['Inter', 'inter-symbols.woff2', SYMBOLS],
  [DISPLAY_FAMILY, 'inter-symbols.woff2', SYMBOLS],
];
/** The app's own two typefaces, from its own fonts folder, so the page sets in Inter and the display face on any computer (no font is fetched from anywhere else). */
const fontFaces = (fonts: string): string => (fonts && /^https?:\/\/[^"'()\s]+$/.test(fonts)
  ? FONTS.map(([f, file, range]) => {
    // (the display face is drawn at its size-adjust here as in the app: type-faces.ts)
    const adjust = f === DISPLAY_FAMILY ? `size-adjust: ${Math.round(DISPLAY_SIZE_ADJUST * 100)}%; ` : '';
    return `@font-face { font-family: '${f}'; font-style: normal; font-weight: 400 700; font-display: block; ${adjust}`
    + `src: url(${fonts}${file}) format('woff2'); unicode-range: ${range}; }`;
  }).join('\n')
  : '');

/** The face the notes' reading text is set in on paper: the background, and the aims and running order on the opening (owner 13 Dec 2026, on the font card: serif, the app's own
 *  display face at its text optical size; everything else stays Inter). One place to switch: Inter would be `{ stack: 'Inter, system-ui, sans-serif', size: '8.8pt', small: '8.4pt', axes: 'normal' }`.
 *  The display face carries a 93% size-adjust in the notes' @font-face, so its CSS sizes are the drawn size / 0.93: 9.9 pt draws 9.2 pt, 9.7 pt draws 9 pt (notes critique 13 Dec, recs 3 and 4). */
const BODY = { stack: DISPLAY_STACK, size: '9.9pt', small: '9.7pt', axes: "'opsz' 10" } as const;

/** The full notes' type and spacing on paper (docs/approved/notes-pdf-layout.md), under a scope: '.full' when printed, '.full.paged' on screen too once the notes tab has laid
 *  them out as sheets (notes-pages.ts), so the tab measures and shows exactly what prints. */
const paper = (S: string): string => `
  ${S} { font-size: 8.8pt; line-height: 1.42; }
  /* the opening, as a journal opens a feature (owner 13 Dec 2026, "Make notes better magazine like"; notes critique rec 10): a heavy rule, the notes' name at the left of one line and what
     the talk is at its right, the title large in the display face, the summary as a serif standfirst, the author in spaced capitals after it, then what the room will be able to do and the
     running order between an ink rule and a hairline, in the reading face. The markup keeps its order (title, author, what the talk is); the grid sets them in the journal's. */
  ${S} .cover { display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: 4mm; padding: 2.6mm 0 0; margin-bottom: 2mm; border-top: 2.2pt solid var(--ink); border-bottom: 0; }
  ${S} .cover-top, ${S} .cover-top > div { display: contents; }
  ${S} .cover .eyebrow { grid-area: 1 / 1; margin: 0; font-size: 6.6pt; letter-spacing: .14em; color: var(--ink-3); }
  ${S} .meta { grid-area: 1 / 2; justify-self: end; margin: 0; font-size: 7.4pt; line-height: 1.3; color: var(--ink-3); }
  ${S} .cover h1 { grid-area: 2 / 1 / 3 / -1; margin-top: 6mm; font-size: 34pt; line-height: 1.02; letter-spacing: -.024em; max-width: 170mm; }
  ${S} .sum { grid-area: 3 / 1 / 4 / -1; margin-top: 4mm; max-width: 132mm; font-size: 12.4pt; line-height: 16pt; letter-spacing: -.006em; color: var(--ink-2); }
  ${S} .by { grid-area: 4 / 1 / 5 / -1; margin-top: 4mm; font-size: 7.2pt; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--ink); }
  ${S} .plan { grid-area: 5 / 1 / 6 / -1; grid-template-columns: 1.6fr 1fr; gap: 2mm 6mm; margin-top: 6mm; padding: 3mm 0 3.4mm;
    border-top: .5pt solid var(--ink); border-bottom: .5pt solid var(--rule); }
  /* (the markers inside the text edge: hung in the margin they stood left of every other line, in the iPhone sheet's pad, rec 15) */
  ${S} .plan :is(ul, ol) { padding-left: 5.4mm; font-size: 8.4pt; line-height: 11.6pt; }
  ${S} .plan li { margin-top: .4mm; }
  ${S} .plan > section + section { margin-left: -3mm; padding-left: calc(3mm - .4pt); border-left: .4pt solid var(--rule); }
  ${S} .plan .lbl { margin-bottom: 1.2mm; }
  /* the iPhone print dialog's sheet: a smaller opening, so the first block starts on page 1 */
  ${S}.dialog .cover h1 { margin-top: 4mm; font-size: 26pt; } ${S}.dialog .sum { margin-top: 2.6mm; font-size: 10.6pt; line-height: 14pt; }
  ${S}.dialog .plan { margin-top: 4mm; padding: 2.2mm 0; }
  ${S} .slide { padding: 4.4mm 0 3mm; border-bottom-width: .5pt; }
  /* one marker over a title, the kicker, in the notes' one accent ink, as are the labels of the opening and the questions (rec 11) */
  ${S} :is(.kick, .lbl) { margin: 0 0 1.4mm; font-size: 6.4pt; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--accent); }
  ${S} h2 { font-size: 13pt; line-height: 1.18; letter-spacing: -.014em; }
  ${S} h2 .hn { margin-right: 2.4mm; color: var(--ink-4); } ${S} .do { margin-top: 1mm; font-size: 7.8pt; }
  /* what is on the slide (its case, its other lines, the readings) set as a journal sets a box: between a rule and a hairline, on the paper, no tint and no rounded card */
  ${S} .screen { margin-top: 2.6mm; padding: 1.6mm 0 1.8mm; background: none; border: 0; border-top: .5pt solid var(--ink); border-bottom: .4pt solid var(--rule); border-radius: 0;
    color: var(--ink); font-size: 8.4pt; line-height: 11.6pt; }
  ${S} .screen .rd { margin-top: 1.2mm; font-size: 7.4pt; line-height: 10pt; color: var(--ink-3); } ${S} .screen .rd b, ${S} .screen .rd .n { color: var(--ink); font-weight: 600; }
  ${S} .screen .eq { font-size: 10pt; } ${S} .screen p + p { margin-top: 1mm; }
  ${S} .fig, ${S} .pic { width: 100%; max-width: none; margin-top: 2.2mm; } ${S} .pic svg + svg, ${S} .pic svg + .pic-last, ${S} .pic .pic-one + :is(.pic-one, .pic-last) { margin-top: 1.6mm; }
  ${S} .pic { margin-top: 3.6mm; }
  ${S} .pic-cap { margin: 1.2mm 0 0; font-size: 7pt; line-height: 9.4pt; color: var(--ink-2); } ${S} .pic-cap .fk-no { margin-right: .3em; font-weight: 600; color: var(--ink); letter-spacing: .02em; }
  ${S} .fig-key { margin-top: 1.2mm; font-size: 7pt; line-height: 9.4pt; gap: 1.6mm; } ${S} .fig-key .fk-name { color: var(--ink); }
  ${S} .fig-key .fk-bar { width: 22mm; height: 1.6mm; }
  ${S} .fig-key .fk-no { margin-right: .8mm; font-weight: 600; color: var(--ink); letter-spacing: .02em; }
  ${S} .fig-key .fk-legend { display: flex; flex-wrap: wrap; align-items: center; gap: .6mm 2.2mm; flex-basis: 100%; }
  ${S} .fig-key .fk-legend > span, ${S} .fig-key .fk-scale { white-space: nowrap; } ${S} .fig-key .fk-scale { display: inline-flex; align-items: center; gap: 1.6mm; }
  /* the notes' words open with a drop cap, three lines deep, in the display face (the first paragraph of the first block's background: handout.ts lead) */
  ${S} .say:not(.cont) > p.lead:first-child { text-indent: 0; }
  ${S} .say:not(.cont) > p.lead:first-child::first-letter { float: left; margin: .7mm 1.4mm 0 0; font-family: ${DISPLAY_STACK}; font-size: 48.4pt; line-height: .76; font-weight: 600;
    font-variation-settings: 'opsz' 72; color: var(--ink); }
  ${S} .line-say { margin-top: 2.6mm; } ${S} .line-say p:last-child { font-size: 9.8pt; line-height: 13.2pt; letter-spacing: -.004em; }
  /* the reading text in the reading face (BODY), on a 12.5 pt line */
  ${S} .slide .say { margin-top: 2.4mm; font-family: ${BODY.stack}; font-size: ${BODY.size}; line-height: 12.5pt; font-variation-settings: ${BODY.axes}; letter-spacing: .003em; color: var(--ink); }
  /* (the type tells the line to say from the background, so neither carries a label on paper; "Ask the room" keeps its own, on two or three slides a talk) */
  ${S} .line-say .lbl, ${S} .say .lbl { display: none; }
  ${S} .ask { margin-top: 3mm; padding-top: 1.6mm; border-top: .4pt solid var(--rule); } ${S} .ask .lbl { margin-bottom: .6mm; }
  ${S} .ask :is(.q, .a) { font-size: 8.6pt; line-height: 11.6pt; } ${S} .ask .a { margin-top: .6mm; color: var(--ink-2); }
  ${S} .src { margin-top: 1.6mm; font-size: 7pt; }
  ${S} .later .from { font-size: 6.8pt; }
  ${S} .check { padding-top: 4mm; } ${S} .check ol { margin-top: 1.5mm; } ${S} .check li { margin-top: 2mm; } ${S} .check h2 { font-size: 14pt; }
  /* a numbered marker of the figure, where the words name it ("sinusoids 2"), set as the figure sets it: a small dark disc with its numeral (rec 13) */
  ${S} .mk { display: inline-block; width: 3.6mm; height: 3.6mm; margin: 0 .3mm; border-radius: 1.8mm; background: var(--ink); color: var(--paper); font-family: Inter, system-ui, sans-serif;
    font-size: 6.4pt; font-weight: 600; line-height: 3.6mm; text-align: center; text-indent: 0; vertical-align: .3mm; font-variant-numeric: tabular-nums;
    -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  ${S} .nb { white-space: nowrap; }
  ${S} .foot { margin-top: 4mm; font-size: 7pt; }`;

/** A printed sheet (notes-pages.ts): a whole page, its margins as padding (the box is set by the notes tab: --sheet-w, --sheet-h, --sheet-pad), a running head from page 2,
 *  the full notes' two columns, of fixed height, and a foot with the copyright line and the page number. A block cut between columns drops its top
 *  space where it goes on and its rule where it stops. On screen the page is outlined by a shadow, never a border, so its box is the same size there as on paper. */
const SHEETS = `
.paged .sheet { box-sizing: border-box; display: flex; flex-direction: column; width: var(--sheet-w); height: var(--sheet-h); padding: var(--sheet-pad); background: var(--paper); }
.paged .band, .paged .sheet-head, .paged .sheet-foot { flex: none; }
.paged .cols { flex: 1 1 auto; min-height: 0; display: grid; grid-template-rows: minmax(0, 1fr); }
.full.paged .cols { grid-template-columns: 1fr 1fr; column-gap: ${GAP}mm; }
.paged .col { min-width: 0; min-height: 0; overflow: hidden; }
.paged .sheet-head, .paged .sheet-foot { display: flex; justify-content: space-between; gap: 4mm; font-size: 6.8pt; line-height: 1.3; color: var(--ink-3); }
/* the running head as a journal's: the talk's title and the notes' name in spaced capitals over a hairline; the folio at the foot in the display face, over a hairline, beside the copyright line */
.paged .sheet-head { margin: 0 0 2.6mm; padding-bottom: 1.2mm; border-bottom: .5pt solid var(--rule); font-size: 6.3pt; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; }
/* the foot stays at the foot of the page when the sheet ends on balanced columns, which are shorter than the room (run8 proof, 13 Dec: the folio rode up under them) */
.paged .sheet-foot { align-items: baseline; margin: auto 0 0; padding-top: 1.2mm; border-top: .5pt solid var(--rule); } .paged .sheet > :nth-last-child(2) { margin-bottom: 1.8mm; }
.paged .sheet-head span, .paged .sheet-foot span { white-space: nowrap; }
.paged .sheet-head span:first-child { overflow: hidden; text-overflow: ellipsis; }
/* the notes' colophon (what the numbers and figures are) over the copyright line of the last sheet, on a line of its own (notes-pages.ts) */
.paged .sheet-foot { flex-wrap: wrap; row-gap: .8mm; } .paged .sheet-foot .colophon { flex-basis: 100%; white-space: normal; font-size: 6.4pt; line-height: 8.6pt; }
.paged .sheet-foot .n { font-size: 8pt; font-weight: 600; color: var(--ink); font-variant-numeric: tabular-nums; }
/* a hairline down the middle of the gap between two columns that both hold words (the second column reaches into the gap by half of it and pads it back, so its measure is the first's) */
.full.paged .col + .col:not(:empty) { margin-left: -${GAP / 2}mm; padding-left: calc(${GAP / 2}mm - .5pt); border-left: .5pt solid var(--rule); }
.full.paged .slide.cont, .full.paged .check.cont { padding-top: 0; } .full.paged .slide.open { padding-bottom: 0; border-bottom: 0; }
.full.paged .pic + .pic { margin-top: 1.6mm; } .full.paged .check ol + ol { margin-top: 0; } .full.paged .say.cont { margin-top: 0; }
${paper('.full.paged')}
/* a block with a figure opens like a feature page in a journal (notes-wrap.ts; owner 13 Dec 2026, "like a magazine ... Science mag is a good example"; docs/approved/notes-wrap.md):
   the kicker and title across, the figure melted into the paper at the left (no box, figures/wrap.ts) and the key line and background down its right, one float a band of its height as wide
   as the figure is there, so each line stops where the figure does; the plate is the figure's height, and the block goes on in the two columns under it */
.paged .plate-band { flex: none; } .paged .cols + .plate-band { margin-top: 1.6mm; }
/* page 1's objectives and running order under the first figure (notes-pages.ts under; his pick, 13 Dec, "Figure first"), or at the head of a column when the sheet has no room for them there */
.paged .plate-band > .plan { margin-top: 1mm; } .paged .col .plan { grid-template-columns: 1fr; margin-top: 0; } .paged .col .plan > section + section { margin: 2mm 0 0; padding: 0; border: 0; }
.full.paged .plate { padding-top: 4.4mm; }
/* (the kicker and the number are the only markers over a plate's title: the short bar over it is gone, rec 9) */
.full.paged .plate h2 { font-size: 18.3pt; line-height: 19.5pt; letter-spacing: -.012em; }
.full.paged .plate-body { position: relative; z-index: 0; display: flow-root; min-height: var(--fh); margin: ${PLATE_GAP_MM / 2}mm 0 ${PLATE_GAP_MM / 2}mm; }
.full.paged .plate .fig { position: absolute; z-index: -1; left: 0; top: 0; width: var(--fw); max-width: none; margin: 0; }
.full.paged .plate .fig-key { margin-top: 1.2mm; }
.full.paged .plate-sp { float: left; clear: left; }
/* a plate set at the right of the page (every other plate, notes-pages.ts: the figures alternate sides as a magazine's do): the figure at the right, its floats at the right, the words down its left */
.full.paged .plate.at-r .fig { left: auto; right: 0; } .full.paged .plate.at-r .plate-text > .pic { margin-left: 0; }
/* (its caption set flush right, under the figure's right edge, where the line the plate keeps clear for it is: notes-wrap.ts plateOf) */
.full.paged .plate.at-r .fig-key, .full.paged .plate.at-r .fig-key .fk-legend { justify-content: flex-end; text-align: right; } .full.paged .plate-sp.r { float: right; clear: right; }
/* the key line across under the title, never round the figure (notes critique 13 Dec, rec 2) */
.full.paged .plate-head .line-say { margin: 2.6mm 0 0; max-width: 150mm; }
.full.paged .plate-head .line-say p:last-child { font-weight: 500; }
.full.paged .plate-head .line-say p:last-child { font-size: 10.4pt; line-height: 14pt; }
.full.paged .plate-text .say { margin-top: 0; }
.full.paged .plate-text .ask { margin-top: 3mm; }
/* beside the figure the opening letter is a raised initial, not a drop: a float there cannot rise above the floats that trace the figure, so a drop cap sent the whole paragraph under the figure
   (13 Dec Chromium run: the words beside the first figure were gone) */
.full.paged .plate-text .say:not(.cont) > p.lead:first-child::first-letter { float: none; margin: 0 .4mm 0 0; font-size: 21pt; line-height: 1; }
/* a real initial three lines deep beside the figure (notes critique 13 Dec, rec 7): the first three lines' floats are widened by its room (notes-wrap.ts fill, DC_MM) and the letter is set
   at the first line's start over them, drawn by the plate, its own letter in the words taken out of the line */
.full.paged .plate-body[data-dc] .plate-text .say:not(.cont) > p.lead:first-child::first-letter { font-size: 0; margin: 0; }
.full.paged .plate-body[data-dc]::before { content: attr(data-dc); position: absolute; left: var(--dc-x); top: -1.6mm; font-family: ${DISPLAY_STACK}; font-size: 48.4pt; line-height: 36pt;
  font-weight: 600; font-variation-settings: 'opsz' 72; color: var(--ink); }
/* what is on screen, a question and the chart, when they fit beside the figure: boxes of their own beside the floats (a box over a float runs its rule under the figure: the question's
   rule crossed the figure, 13 Dec run6), 
   the chart at a column's width (--col, set by notes-pages.ts) */
.full.paged .plate-text > :is(.screen, .pic, .ask) { display: flow-root; } .full.paged .plate-text > .pic { width: var(--col); max-width: none; margin-left: auto; }
/* the words set as a journal sets them: hyphenated, with a paragraph told by its indent, not a gap (a paragraph that goes on from the column or plate before is not indented) */
.full.paged :is(.say, .ask) { -webkit-hyphens: auto; hyphens: auto; text-wrap: pretty; }
/* (a break leaves at least three letters each side of it, in words of six or more, and no more than two lines in a row end in one: rec 12; ragged right, never justified) */
.full.paged :is(.say, .ask) { hyphenate-limit-chars: 6 3 3; -webkit-hyphenate-limit-before: 3; -webkit-hyphenate-limit-after: 3; -webkit-hyphenate-limit-lines: 2; }
/* (a key line or a title, set large, is never hyphenated, and its lines are balanced: rec 12) */
.full.paged :is(.line-say, h1, h2) { -webkit-hyphens: manual; hyphens: manual; text-wrap: balance; }
.full.paged .say p + p, .full.paged .say + .say:not(.cont) p:first-child { margin-top: 0; text-indent: 1.2em; } .full.paged .slide .say + .say { margin-top: 0; }
/* the magazine pass (13 Dec review, /mnt/project-files/notes-magazine-13dec/recs.md, recs 5 to 8): one accent ink marks where the reader is (the part of the talk in the running head,
   the section number, the opener of a part), the readings are a stat row, a question hangs its Q in the margin, the questions to close are numbered in the accent, the article ends on a square */
.paged .sheet-head .part { color: var(--accent); }
.full.paged h2 .hn { color: var(--accent); }
/* (a part opens with its name over a short accent rule as long as the name; a block in the same part carries no kicker: handout.ts) */
.full.paged .kick { width: fit-content; padding-top: 1.4mm; border-top: 1.2pt solid var(--accent); }
/* the opening: the running order down a rail at the right of the standfirst, its numbers in the accent; what the room will be able to do under the first figure (notes-pages.ts) */
.full.paged .cover { grid-template-columns: minmax(0, 1fr) 50mm; }
.full.paged .cover .sum { grid-column: 1 / 2; max-width: none; padding-right: 7mm; }
.full.paged .cover .by { grid-column: 1 / 2; }
.full.paged .cover .rail { grid-area: 3 / 2 / 5 / 3; margin-top: 4.6mm; padding-left: 3.4mm; border-left: .5pt solid var(--rule); }
.full.paged :is(.rail, .aims, .check) ol { list-style: none; margin: 0; padding: 0; }
.full.paged .rail li { display: grid; grid-template-columns: 5mm minmax(0, 1fr); margin-top: 1.1mm; font-size: 7.6pt; line-height: 9.8pt; color: var(--ink-2); }
.full.paged .rail li::before, .full.paged .aims li::before, .full.paged .check li::before { font-weight: 600; color: var(--accent); font-variant-numeric: tabular-nums; }
.full.paged :is(.rail, .aims, .check) li::before { content: attr(data-n); }
.full.paged .aims { display: block; padding: 2.4mm 0 2.8mm; border-top: .5pt solid var(--ink); border-bottom: .4pt solid var(--rule); }
.full.paged .aims ol { display: grid; grid-template-columns: 1fr 1fr; gap: 1.4mm 6mm; font-family: ${BODY.stack}; font-variation-settings: ${BODY.axes}; font-size: ${BODY.size}; line-height: 12pt; }
.full.paged :is(.col, .plate-text) .aims ol { grid-template-columns: 1fr; }
.full.paged .plate-text > .aims { display: flow-root; margin-top: 3.4mm; }
.full.paged .aims li { position: relative; margin: 0; padding-left: 5mm; }
.full.paged .aims li::before { position: absolute; left: 0; font-family: Inter, system-ui, sans-serif; font-size: 9pt; }
/* the readings as a journal sets its figures: the name in small capitals over the value, large, in Inter's tabular figures; the reading the slide is about in the accent */
.full.paged .screen .rd { display: flex; flex-wrap: wrap; gap: 1.6mm 5.4mm; margin-top: 2mm; }
.full.paged .rd .sep { display: none; }
.full.paged .rd .st { display: inline-flex; flex-direction: column; }
.full.paged .rd .sl { font-size: 5.8pt; line-height: 7.6pt; font-weight: 600; letter-spacing: .1em; text-transform: uppercase; color: var(--ink-3); }
.full.paged .rd .n { font-size: 13pt; line-height: 15pt; font-weight: 600; letter-spacing: -.01em; color: var(--ink); }
.full.paged .rd b.n { color: var(--accent); }
.full.paged .rd small { font-size: 6.6pt; font-weight: 500; letter-spacing: 0; color: var(--ink-3); }
/* a question to the room: its Q hung at the left in the accent, in place of the label */
.full.paged .ask { position: relative; padding-left: 5.4mm; }
.full.paged .ask .lbl { display: none; }
.full.paged .ask::before { content: 'Q'; position: absolute; left: 0; top: 1.5mm; font-size: 11pt; line-height: 11.6pt; font-weight: 600; color: var(--accent); }
/* the questions to close, numbered in the accent */
.full.paged .check li { position: relative; padding-left: 6mm; }
.full.paged .check li::before { position: absolute; left: 0; top: 0; font-size: 11pt; line-height: 11.6pt; }
/* (the slide a later question is from, run in before it in small capitals rather than a line of its own) */
.full.paged .later .from { float: left; margin: 0 1.8mm 0 0; padding-top: .23mm; line-height: 11.6pt; color: var(--ink-3); }
/* captions a size up, their figure number in the accent; the lens key's colours as short strokes, as the figure draws them */
.full.paged .fig-key, .full.paged .pic-cap { font-size: 7.6pt; line-height: 10pt; }
.full.paged .pic-name { margin: 0 0 .9mm; font-family: Inter, system-ui, sans-serif; font-size: 7.6pt; line-height: 10pt; font-weight: 600; color: var(--ink); }
.full.paged :is(.fig-key, .pic-cap) .fk-no { color: var(--accent); }
.full.paged .fig-key .fk-dot { width: 3.4mm; height: 1.1mm; border-radius: 0; vertical-align: .5mm; }
/* the end mark: a small square in the accent after the article's last word */
.full.paged .say p.fin::after { content: ''; display: inline-block; width: 1.7mm; height: 1.7mm; margin-left: 1.4mm; background: var(--accent); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
@media screen {
  body.sheets main { max-width: none; }
  /* (on the element that holds --sheet-fit, sheetFit: set on #full, a rule on body read it unset and never scaled, so a phone showed the page cut off at its right edge, 1 Dec) */
  .sheets .full.paged { zoom: var(--sheet-fit, 1); }
  .full.paged .sheet { margin: 0 auto 24px; box-shadow: 0 0 0 1px var(--rule); }
}`;

export const CSS = `
:root { color-scheme: light; ${PAPER_VARS} }
* { box-sizing: border-box; }
html { -webkit-text-size-adjust: 100%; }
body { margin: 0; padding: 40px ${SIDE}px 64px; background: var(--paper);
  color: var(--ink); font: ${PAPER_FONT}; font-feature-settings: 'cv11', 'ss01'; }
main { max-width: 720px; margin: 0 auto; }
/* titles and heads in the notes' sans, the reading face kept for the reading text and the initial (owner 13 Dec, his pick on the outside reviews: "Inter titles and heads") */
h1, h2 { font-weight: 600; }
.n { font-variant-numeric: tabular-nums; } b.n, .rd .n { white-space: nowrap; }
.eyebrow { margin: 0 0 6px; font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--ink-3); }
.lbl { margin: 0 0 4px; font-size: 11px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--ink-3); }
/* the opening: title, what the talk is, what the room will be able to do, the running order */
.cover { padding-bottom: 28px; margin-bottom: 8px; border-bottom: 1.5px solid var(--ink); }
.cover-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; } .cover-top > div { flex: 1 1 auto; min-width: 0; }
h1 { margin: 0; font-size: 34px; line-height: 1.12; letter-spacing: -.005em; }
.by { margin: 8px 0 0; font-size: 15px; font-weight: 500; color: var(--ink-2); }
.meta { margin: 10px 0 0; color: var(--ink-3); font-size: 13px; }
.sum { margin: 16px 0 0; color: var(--ink-2); max-width: 62ch; }
.plan { display: grid; grid-template-columns: 1fr 1fr; gap: 20px 40px; margin-top: 24px; }
.plan :is(ol, ul) { margin: 0; padding-left: 1.2em; } .plan li { margin-top: 4px; } .plan li::marker { color: var(--ink-3); }
button { font: 600 13px/1 Inter, system-ui, sans-serif; padding: 11px 18px; border-radius: 8px; border: 1px solid var(--ink);
  background: var(--ink); color: var(--paper); cursor: pointer; white-space: nowrap; }
#back { background: none; color: var(--ink); }
/* one slide */
.slide { padding: 26px 0 24px; border-bottom: 1px solid var(--rule); }
/* the top of a block stays whole on paper: the title, the Do line, the line to say, On screen and the chart (a slide of several charts lets them flow one by one, each whole) */
.top { break-inside: avoid; page-break-inside: avoid; } .pic.many svg { break-inside: avoid; }
h2 .hn { margin-right: .3em; color: var(--ink-3); font-variant-numeric: tabular-nums; }
.kick { margin: 0 0 4px; font-size: 12px; font-weight: 600; color: var(--ink-3); }
h2 { margin: 0; font-size: 21px; line-height: 1.25; break-after: avoid; }
.screen { margin: 14px 0 0; padding: 12px 16px 13px; background: var(--panel); border: 1px solid var(--rule); border-radius: 8px;
  color: var(--ink-2); font-size: 13.5px; line-height: 1.5; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.screen p { margin: 0; } .screen p + p { margin-top: 6px; } .screen b { color: var(--ink); font-weight: 600; }
.screen .eq { font: 15px/1.4 'STIX Two Math', 'Cambria Math', ${DISPLAY_STACK}; color: var(--ink); } .screen .eq sub { font-size: .72em; line-height: 0; }
.screen .rd { color: var(--ink-3); font-size: 12.5px; } .screen .rd b { color: var(--ink-2); }
/* the slide's figure as the room saw it, drawn by the app on this device with its own names as text (deck/figures, owner 13 Dec 2026), under the key line; its lens key under it */
.fig .fig-pic { overflow: hidden; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.fig-key { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 6px 0 0; font-size: 11.5px; line-height: 1.3; color: var(--ink-3); font-variant-numeric: tabular-nums; }
.fig-key .fk-name { color: var(--ink-2); font-weight: 600; }
.fig-key .fk-bar { display: inline-block; width: 84px; height: 6px; border-radius: 3px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.fig-key .fk-dot { display: inline-block; width: 8px; height: 8px; border-radius: 4px; margin-right: 3px; vertical-align: -1px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
/* the slide's own chart, as its card draws it (owner, 1 Dec: "I love the charts and figures in notes"), under the On screen panel */
.fig, .pic { margin: 14px 0 0; max-width: 340px; } .fig svg, .pic svg { display: block; width: 100%; height: auto; } .pic svg + svg, .pic .pic-one + :is(.pic-one, .pic-last) { margin-top: 10px; } .pic-name { margin: 0 0 4px; font-weight: 600; }
.line-say { margin: 16px 0 0; } .line-say p:last-child { margin: 0; font-size: 17px; line-height: 1.45; font-weight: 500; color: var(--ink); }
.say { margin: 16px 0 0; } .say p { margin: 0; } .say p + p { margin-top: 8px; }
.slide:has(.line-say) .say { margin-top: 12px; color: var(--ink-2); font-size: 14px; } .say .lbl { margin-bottom: 3px; } .say .lbl + p { margin-top: 0; }
.ask { margin: 16px 0 0; } .ask .q { margin: 0; font-weight: 600; } .ask .a { margin: 3px 0 0; color: var(--ink-2); }
.src { margin: 14px 0 0; font-size: 11.5px; line-height: 1.45; color: var(--ink-3); }
/* the quick check at the end */
.check { padding: 28px 0 0; break-inside: avoid; }
.check ol { margin: 10px 0 0; padding-left: 1.3em; } .check li { margin-top: 12px; } .check li::marker { color: var(--ink-3); font-variant-numeric: tabular-nums; }
.check .q { margin: 0; font-weight: 600; } .check .a { margin: 3px 0 0; color: var(--ink-2); }
.foot { margin-top: 36px; font-size: 11px; color: var(--ink-3); }
/* what the speaker presses beyond one Next, under the title (notes-model.ts doOf) */
.do { margin: 6px 0 0; font-size: 13px; line-height: 1.45; color: var(--ink-2); } .do .lbl { display: inline; margin: 0 6px 0 0; }
.later ol { list-style: none; padding-left: 0; } .later .from { margin: 0 0 2px; font-size: 11px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--ink-3); }
/* the two layouts and the one raised control of two parts that shows one (HUMANIZED-DESIGN.md section 3: the instrument tab strips' look, on paper's colors) */
.bar { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin: 0 0 28px; }
.bar[hidden] { display: none; }
@keyframes notes-in { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: no-preference) { .layout { animation: notes-in .24s ease-out; } }
@media screen and (pointer: coarse) { button { min-height: 44px; } }
@media (max-width: 560px) {
  body { padding-top: 24px; }
  h1 { font-size: 28px; }
  .plan { grid-template-columns: 1fr; }
  .when { margin: 0; }
}
@media print {
  @page { margin: ${MARGINS[0]}mm ${MARGINS[1]}mm ${MARGINS[2]}mm; }
  body { padding: 0; font-size: 10pt; line-height: 1.5; }
  main { max-width: none; }
  button { display: none; }
  h1 { font-size: 24pt; }
  /* the full notes on paper (paper('.full')); a saved file, which lays out no sheets, asks the browser for the columns (Chrome keeps them; Safari prints one column) */
  ${paper('.full')}
  .full:not(.paged) { columns: 2; column-gap: ${GAP}mm; column-fill: auto; } .full:not(.paged) .cover, .full:not(.paged) .foot { column-span: all; }
  /* one sheet a page, from the top of the page box: nothing above the first sheet (the bar, the screen's spacing between the two layouts), no padding, no scaling */
  main, .layout { margin: 0; padding: 0; }
  .paged .sheet { break-inside: avoid; page-break-inside: avoid; break-after: page; page-break-after: always; overflow: hidden; }
  .paged .sheet:last-child { break-after: auto; page-break-after: auto; }
  .bar { display: none; } .layout { animation: none; }
}
${SHEETS}`;

type At = (id: string) => Fp | null;

/** The scale a screen shows a sheet at (`--sheet-fit` on #full, whose zoom reads it): the whole sheet, at 96 px an inch, within the screen's width less the page's side padding
 *  and a little room; never above 1. Paper ignores it (@media screen). */
export const sheetFit = (screenW: number, box: Box): number => Math.min(1, (screenW - 2 * SIDE - FIT_ROOM) / ((box.w * 96) / 25.4));

/** The readings a slide's tiles show, as they print them; the slide's key readings in bold. A reading the block's words already print (`{hvpg}` in its line, "5.6 kPa" in its
 *  case) is not printed again. */
function tilesHTML(s: Slide, fp: Fp | null, said: ReadonlySet<string> = new Set(), printed = ''): string {
  const keys = s.tiles?.keys ?? [];
  if (!keys.length || !fp) return '';
  const key = new Set(s.tiles?.key ?? []);
  const rows = keys.filter((k) => TILE[k] && !said.has(k)).flatMap((k) => {
    const v = reading(k, undefined, false, fp, () => null);
    if (/\d/.test(v) && printed.includes(esc(v).replace(/\s/g, ' '))) return [];
    // (on paper a stat row, as a journal sets its figures: the name small over the value large, its unit small after it; the words and the number are the card's, unchanged)
    const val = esc(v).replace(/^([^\s]*\d[^\s]*) (.+)$/, '$1 <small>$2</small>'), name = `<span class="sl">${esc(TILE[k]!.t)}</span> `;
    return [`<span class="st">${name}${key.has(k) ? `<b class="n">${val}</b>` : `<span class="n">${val}</span>`}</span>`];
  });
  return rows.length ? `<p class="rd">${rows.join('<span class="sep"> &nbsp;·&nbsp; </span>')}</p>` : '';
}

/** The readings a line prints at its own slide (`{hvpg}`, `{pv:0}`; not `{hvpg@other}`, another slide's). */
const readingsIn = (line: string | undefined): string[] =>
  line ? parseLine(line).flatMap((p: Piece) => (p.t === 'value' && !p.at ? [p.key] : [])) : [];

/** "On screen": the rest of what the room sees on the slide's cards, in their order (the case card, then each card's line but the first, which is the block's key line: keyHTML),
 *  with the readings of the moment that no line already prints. Each line prints once on the page (owner, 1 Dec 2026: "NO repetitions. At all.") */
function screenHTML(parts: Slide[], fps: (Fp | null)[], fpAt: At): string {
  const rows: string[] = [];
  const c = caseOf(parts[0]!);
  if (c) rows.push(`<p class="case">${esc(c.text)}${parts[0]!.caseQ ? ` ${esc(parts[0]!.caseQ)}` : ''}</p>`);
  // (a slide cut into cards can carry the same line on each: it prints once)
  parts.forEach((s, i) => {
    if (s.line && i > 0 && !parts.slice(0, i).some((p) => p.line === s.line)) rows.push(`<p>${lineHTML(s.line, fps[i] ?? null, fpAt)}</p>`);
    if (s.eq?.length) rows.push(`<p class="eq">${eqHTML(s.eq)}</p>`);
    if (s.caveat) rows.push(`<p>${lineHTML(s.caveat, fps[i] ?? null, fpAt)}</p>`);
  });
  // (a reading in an earlier card's words is that card's moment: only the last card's own words stand for the tiles, which are the last card's)
  const last = parts.at(-1)!, said = new Set([...readingsIn(last.line), ...readingsIn(last.caveat)]);
  const key = parts[0]!.line ? lineHTML(parts[0]!.line, fps[0] ?? null, fpAt) : '';
  const t = tilesHTML(last, fps[parts.length - 1] ?? null, said, (key + rows.join('')).replace(/<[^>]+>/g, '').replace(/\s/g, ' '));
  if (t) rows.push(t);
  return rows.length ? `<div class="screen">${rows.join('')}</div>` : '';
}

/** The block's key line, under its title: the slide's own line, as its card sets it, with its readings. One source for the slide's statement: the speaker's say line, which
 *  told the same in spoken words, is the Presenter view's and not the learner's (1 Dec 2026: the page printed the say line, the card and the background, three tellings of one fact). */
const keyHTML = (parts: Slide[], fps: (Fp | null)[], fpAt: At): string => (parts[0]!.line ? lineHTML(parts[0]!.line, fps[0] ?? null, fpAt) : '');

/** The slide's own chart pictures (notes-charts.ts), under the On screen panel: a cut slide's parts carry the first part's card, so each picture prints once. A slide of several
 *  pictures (more than two: the six patients of a ladder) is `many`: its pictures flow on into the next column one by one, each kept whole, rather than holding the block's top together. */
function picturesHTML(parts: Slide[], charts: ReadonlyMap<string, readonly string[]> | undefined, no = 0): { html: string; many: boolean; named: boolean } {
  if (!charts) return { html: '', many: false, named: false };
  const seen = new Set<string>(), svgs: string[] = [];
  for (const svg of parts.flatMap((s) => charts.get(s.id) ?? [])) { const k = samePicture(svg); if (!seen.has(k)) { seen.add(k); svgs.push(svg); } }
  const many = svgs.length > 2;
  if (!svgs.length) return { html: '', many, named: false };
  // (the chart is a figure of the article too, numbered in the one sequence with the slide's figures, its number under it; a slide of many pictures keeps the number with its last
  // picture, so it never stands alone at the head of a column)
  // (a chart with no name of its own takes no number: a caption is never "Fig. 8." alone, notes critique 13 Dec, rec 5)
  const name = chartName(svgs[0]!), cap = no && name ? `<p class="pic-cap"><b class="fk-no">Fig. ${no}.</b>${name}</p>` : '';
  // (a picture of one case among several, a ladder's six patients, carries the case's name over it, as the card names each cell: unnamed, the six read as one chart six times, the
  // owner's "Why is the 'where is the resistance' ladders not labeled?", 13 Dec evening)
  const one = (svg: string): string => {
    const nm = /^<svg [^>]*data-name="([^"]*)"/.exec(svg)?.[1];
    return nm ? `<div class="pic-one"><p class="pic-name">${nm}</p>${svg}</div>` : svg;
  };
  const shown = svgs.map(one);
  const body = many && cap ? `${shown.slice(0, -1).join('')}<div class="pic-last">${shown.at(-1)}${cap}</div>` : `${shown.join('')}${cap}`;
  return { html: `<figure class="pic${many ? ' many' : ''}">${body}</figure>`, many, named: !!name };
}

/** A chart's name for its caption, as a journal's caption opens: the head of the picture's own sentence (its aria-label, from the card's build: "Pressure from gut to heart"), when that head
 *  carries no number (a number printed in a caption would be a second telling of the chart's own; the notes say each thing once) and is short; otherwise nothing, and the chart takes no number. */
function chartName(svg: string): string {
  const label = /^<svg [^>]*aria-label="([^"]*)"/.exec(svg)?.[1] ?? '', head = label.split(':')[0]!.trim();
  if (!head || /\d/.test(head) || head.length > 80) return '';
  return ` ${head.replace(/[.,;\s]+$/, '')}.`;
}

/** Each chart picture once in the notes: a picture an earlier block already printed is left out of the later ones (run7 proof, 13 Dec: Circulation printed the same gut-to-heart
 *  ladder as Fig. 4 and Fig. 6, a page apart; his "NO repetitions. At all."). */
function onceEach(blocks: readonly NoteBlock[], charts: ReadonlyMap<string, readonly string[]>): Map<string, string[]> {
  const seen = new Set<string>(), out = new Map<string, string[]>();
  for (const s of blocks.flatMap((b) => b.parts)) {
    const fresh = (charts.get(s.id) ?? []).filter((svg) => { const k = samePicture(svg); if (seen.has(k)) return false; seen.add(k); return true; });
    if (fresh.length) out.set(s.id, fresh);
  }
  return out;
}

/** The block's sources with the sources its charts left off on paper (an algorithm's "Baveno VIII Fig. 2", data-cite): each said once, in the one source line. */
function withCites(sources: readonly string[], pics: string): string[] {
  const out = [...sources], said = (c: string): boolean => out.join('; ').toLowerCase().replace(/\s+/g, ' ').includes(c.toLowerCase());
  for (const m of pics.matchAll(/data-cite="([^"]*)"/g)) { const c = m[1]!.replace(/&amp;/g, '&'); if (c && !said(c)) out.push(c); }
  return out;
}

const askHTML = ([q, a]: [string, string]): string => `<p class="q">${esc(q)}</p>${a ? `<p class="a">${esc(a)}</p>` : ''}`;
const numText = (b: NoteBlock): string => (b.n === b.m ? String(b.n) : `${b.n}–${b.m}`);
/** The questions a talk keeps for the end of the notes: every question but the picked ones, which stand under their slide. A talk with no picks (your own script) keeps each under its
 *  slide. */
const laterOf = (d: Deck, b: NoteBlock): boolean => !b.asked && !!ASKED[d.id]?.length;



/** The notes are for the learner, not the speaker (owner, 1 Dec 2026: "those PDF notes are NOT presenter facing, but they're LEARNER facing ... change the wording as such",
 *  "forget about 0 min and before and DO case first etc etc"). Their words, here only: the Presenter view keeps the speaker's (notes-model.ts NOTE_WORDS). */
export const LEARNER = {
  name: 'Lecture notes', ask: 'Question', later: 'More questions', laterKick: 'Check yourself', check: 'To close',
} as const;
/** A note's sentence that tells the speaker what to press ("Step through it with Next.", "Press Next to step through it: ..."): left off the learner's page. */
const forSpeaker = (t: string): boolean => /\bNext\b/.test(t) || /^Press\b/.test(t);
const forLearner = (t: string): string => t.split(/(?<=[.?!])\s+/).filter((x) => !forSpeaker(x)).join(' ');

/** What the foot says when the notes carry figures. */
const FIGS_FOOT = 'The figures were drawn by the app on this device at the same time.';

/** A figure's lens key, under it, in words and the lens's own colours (scene/labels/key.ts keyModel, the Light look the figure is drawn in): colour always comes with words on paper. */
export function figKeyHTML(lens: string | null | undefined): string {
  if (!lens || !lensColours(lens as LensId) || !KEY_LENSES.includes(lens)) return '';
  const k = keyModel(lens, 'light');
  if (!k) return '';
  const name = `<span class="fk-name">${esc(k.name)}${k.unit ? `, ${esc(k.unit)}` : ''}</span>`;
  // (the caption's title, then its legend: on paper the legend goes on its own line, each item, and the colour bar with its two ends, kept whole: notes critique 13 Dec, rec 6)
  if (k.scale) {
    const ends = (t: string): string => `<span class="n">${esc(t)}</span>`;
    const bar = `<span class="fk-scale">${ends(k.scale.lo)}<span class="fk-bar" style="background: ${esc(k.scale.gradient)}"></span>${ends(k.scale.hi)}</span>`;
    return `<p class="fig-key">${name} <span class="fk-legend">${bar}</span></p>`;
  }
  const dots = (k.swatches ?? []).map((w) => `<span><span class="fk-dot" style="background: ${esc(w.colour)}"></span>${esc(w.label)}</span>`).join(' ');
  return dots ? `<p class="fig-key">${name} <span class="fk-legend">${dots}</span></p>` : '';
}

/** The block's picture for the notes (deck/figures: drawn on this device when Print notes was pressed), or null for a block that has none. */
const figureSvgOf = (b: NoteBlock, figures: ReadonlyMap<string, string> | undefined): string | null => {
  const svg = figures?.get(b.parts[0]!.id);
  return svg && svg.startsWith('<svg') ? svg : null;
};
/** The block's figure with its caption under it: the figure's number, as a journal numbers its figures ("Fig. 3", owner 13 Dec 2026: "Make notes better magazine like"), then its lens key;
 *  nothing for a block that has none. */
function figureHTML(b: NoteBlock, figures: ReadonlyMap<string, string> | undefined, no = 0, again = false): string {
  const svg = figureSvgOf(b, figures);
  if (!svg) return '';
  const num = no ? `<b class="fk-no">Fig. ${no}.</b>` : '', key = figKeyHTML(b.parts.at(-1)!.scene?.lens);
  const cap = key ? key.replace('<p class="fig-key">', `<p class="fig-key">${num}`) : num ? `<p class="fig-key">${num}</p>` : '';
  return `<figure class="fig"><div class="fig-pic">${again ? svg.replace(/^<svg /, '<svg data-again="" ') : svg}</div>${cap}</figure>`;
}

/** What a block carries for the page as a whole: its figure's number (from 1, in the order the figures print) and whether its background opens the notes' words (`lead`: the first paragraph
 *  of the first block that has background, set with a drop cap as a journal opens a feature). */
interface BlockMarks {
  fig?: number; chart?: number; lead?: boolean;
  /** the kicker printed over the title: only where the part of the talk changes (the magazine review, 13 Dec, rec 5: the part's name said over every block was a repeated word) */
  kick?: string;
  /** the block's figure shows a view the notes printed before (only its numbers differ): set as a column plate, never a second hero (review rec 4) */
  again?: boolean;
  /** the block's figure is one the notes printed before, the same view with the same names and numbers (a talk that stays on one patient for several slides): printed once */
  same?: boolean;
}

/** One slide of the notes (docs/approved/notes-pdf-layout.md): the small line (its part of the talk), the title with the slide's number in it, the slide's key line, what is on the
 *  slide and its chart, held together as the block's top; then the background, the question with its answer and the sources, which may flow on into the next column. Nothing that
 *  is the speaker's: no minute, no Do line, no label telling the speaker what to say. */
function blockHTML(d: Deck, b: NoteBlock, fps: Fp[], fpAt: At, charts?: ReadonlyMap<string, readonly string[]>, figures?: ReadonlyMap<string, string>, o: BlockMarks = {}): string {
  const fpsOf = b.parts.map((_, i) => fps[b.at + i] ?? null), kick = o.kick ?? '';
  const pics = picturesHTML(b.parts, charts, o.chart), key = keyHTML(b.parts, fpsOf, fpAt), bg = b.background.map(forLearner).filter(Boolean);
  const srcs = withCites(b.sources, pics.html);
  return `<section class="slide">
<div class="top">
${kick ? `<p class="kick">${esc(kick)}</p>` : ''}<h2><span class="hn n">${numText(b)}</span>${esc(b.title)}</h2>
${key ? `<div class="line-say"><p>${key}</p></div>` : ''}
${o.same ? '' : figureHTML(b, figures, o.fig, o.again)}
${screenHTML(b.parts, fpsOf, fpAt)}
${pics.many ? '' : pics.html}
</div>
${pics.many ? pics.html : ''}
${bg.length ? `<div class="say">${bg.map((t, i) => `<p${o.lead && !i ? ' class="lead"' : ''}>${esc(t)}</p>`).join('')}</div>` : ''}
${laterOf(d, b) ? '' : b.asks.map((x) => `<div class="ask"><p class="lbl">${LEARNER.ask}</p>${askHTML(x)}</div>`).join('')}
${srcs.length ? `<p class="src">${NW.sources}: ${esc(srcs.join('; '))}</p>` : ''}
</section>`;
}

/** The notes for a deck as one standalone HTML page: the full notes (the run sheet is gone; Print prints the page);
 *  fps: the numbers at each slide (what the model reads there); app: the app's own address, for its fonts (none without it); charts: each slide's own chart pictures, by slide id
 *  (notes-charts.ts deckCharts); figures: each figure block's picture as SVG, by its first slide id (deck/figures, drawn on this device when Print notes was pressed). */
export function handoutHTML(d: Deck, fps: Fp[] = [], app = '', drawn?: ReadonlyMap<string, readonly string[]>, figures?: ReadonlyMap<string, string>): string {
  const kind = d.mine ? 'Your script' : d.level ? `${d.level[0]!.toUpperCase()}${d.level.slice(1)} talk` : '';
  const meta = [kind, `${d.slides.length} slides`, d.minutes ? `about ${d.minutes} min` : ''].filter(Boolean).join(' · ');
  const outline = outlineOf(d);
  // (the notes read the model through the same braces as the slide's words: {hvpg}, {asc}, {pv@clot}; P-20)
  const byId = new Map(d.slides.map((s, i) => [s.id, i]));
  const fpAt = (id: string): Fp | null => { const j = byId.get(id); return j == null ? null : fps[j] ?? null; };
  const fonts = app ? `${app.replace(/[^/]*$/, '')}fonts/` : '';
  const blocks = notesOf(d, sayOf, (t, at) => plainText(t, fps[at] ?? null, fpAt));
  const later = blocks.filter((b) => laterOf(d, b) && b.asks.length);
  const charts = drawn && onceEach(blocks, drawn);
  // (the figures and the charts numbered in one sequence, in the order they print, as a journal numbers its figures; the drop cap on the first block whose background prints)
  let figN = 0;
  const leadAt = blocks.findIndex((b) => b.background.map(forLearner).some(Boolean));
  // (the kicker only where the part changes; a figure's view (the view, its camera, lobule framing and lens) said once as a hero)
  const views = new Set<string>();
  let prevKick = '';
  const marks: BlockMarks[] = blocks.map((b, i) => {
    const svg = figureSvgOf(b, figures), sc = b.parts.at(-1)!.scene;
    const view = sc ? JSON.stringify([sc.view, sc.shot ?? null, sc.lobuleCam ?? null, sc.lens]) : '';
    // (the names and numbers the figure carries: its label after the block's title)
    const label = svg ? /aria-label="([^"]*)"/.exec(svg)?.[1] ?? '' : '', drawn = label.includes(': ') ? label.slice(label.lastIndexOf(': ') + 1).trim() : '';
    const same = !!svg && !!view && !!drawn && views.has(`${view}|${drawn}`), again = !!svg && !!view && !same && views.has(view);
    if (svg && view) views.add(view).add(`${view}|${drawn}`);
    const fig = svg && !same ? ++figN : 0;
    const kick = b.kicker && b.kicker !== prevKick ? b.kicker : '';
    prevKick = b.kicker || prevKick;
    return { fig, chart: picturesHTML(b.parts, charts).named ? ++figN : 0, lead: i === leadAt, kick, again, same };
  });
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(d.title)} · ${LEARNER.name.toLowerCase()}</title><style>${fontFaces(fonts)}${CSS}</style></head><body><main>
<div class="bar" id="bar" hidden><button type="button" id="print" hidden>Print or save as PDF</button> <button type="button" id="back" hidden>Back to the app</button></div>
<section class="layout full" id="full">
<header class="cover"><div class="cover-top"><div><p class="eyebrow">${LEARNER.name}</p><h1>${esc(d.title)}</h1><p class="by">${esc(AUTHOR)}</p><p class="meta">${esc(meta)}</p></div></div>
${d.summary ? `<p class="sum">${esc(d.summary)}</p>` : ''}
${outline.length ? `<nav class="rail"><p class="lbl">${esc(OUTLINE_HEAD)}</p><ol>${outline.map((k, i) => `<li data-n="${String(i + 1).padStart(2, '0')}">${esc(k)}</li>`).join('')}</ol></nav>` : ''}
${d.objectives.length ? `<div class="plan aims"><section><p class="lbl">${esc(OBJECTIVES_HEAD)}</p><ol>${d.objectives.map((o, i) => `<li data-n="${i + 1}">${esc(o)}</li>`).join('')}</ol></section></div>` : ''}
</header>
${blocks.map((b, i) => blockHTML(d, b, fps, fpAt, charts, figures, marks[i])).join('\n')}
${later.length ? `<section class="check later"><p class="lbl">${LEARNER.laterKick}</p><h2>${LEARNER.later}</h2><ol>${
  later.flatMap((b) => b.asks.map((x) => [b, x] as const)).map(([b, x], i) => `<li data-n="${i + 1}"><p class="from">Slide ${b.n}</p>${askHTML(x)}</li>`).join('')}</ol></section>` : ''}
${d.checks.length ? `<section class="check"><p class="lbl">${LEARNER.check}</p><h2>${esc(CHECK_TITLE)}</h2><ol>${
  d.checks.map(([q, a], i) => `<li data-n="${i + 1}"><p class="q">${esc(q)}</p><p class="a">${esc(a)}</p></li>`).join('')}</ol></section>` : ''}
<p class="foot">The numbers are the model's at each slide, as the app showed them when these notes were made.${figures?.size ? ` ${FIGS_FOOT}` : ''}
Educational simulation; not for clinical decisions.</p>
</section>
</main></body></html>`;
}

/** The page's CSP blocks inline handlers in the new tab, so its Print (and Back to the app) button is wired from here and shown only once it works. A saved file has no button. */
function wirePage(w: Window, back?: string): void {
  const doc = w.document, bar = doc.getElementById('bar'), print = doc.getElementById('print'), home = doc.getElementById('back');
  if (!bar || !print) return;
  print.addEventListener('click', () => w.print());
  print.removeAttribute('hidden');
  // (the notes page, which Print notes left the app for: the way back to the app, which starts again where the reader was)
  if (back && home) { home.addEventListener('click', () => w.location.replace(back)); home.removeAttribute('hidden'); }
  bar.removeAttribute('hidden');
  layOutSheets(w);
}

/** The full notes as sheets of two columns (notes-pages.ts: Safari prints CSS columns as one column), laid out once the page's own fonts are in, so they are measured in the
 *  type they print in. A narrow screen shows the sheets scaled to its width; paper prints them at their size. */
function layOutSheets(w: Window): Promise<void> {
  const doc = w.document, full = doc.getElementById('full');
  if (!full) return Promise.resolve();
  const faces = ['400 10pt Inter', '600 10pt Inter', displayLoad(600, '12pt'), displayLoad(400, '10pt')];
  const loaded = doc.fonts ? Promise.all(faces.map((f) => doc.fonts.load(f).catch(() => []))).then(() => doc.fonts.ready) : Promise.resolve();
  return loaded.catch(() => undefined).then(() => {
    if (full.classList.contains('paged')) return;
    // (the reader's paper, and no page margin, so the browser prints no header or footer of its own; iOS sets the page in its print dialog, and gets a smaller sheet)
    const nav = w.navigator, dialog = printsInDialog(nav), paper = paperOf(nav?.language);
    if (!dialog) { const st = doc.createElement('style'); st.id = 'page-box'; st.textContent = pageCSS(paper); doc.head.append(st); }
    const head = full.querySelector('h1')?.textContent ?? '', box = sheetBox(paper, dialog);
    paginate(doc, full, { box, head, label: LEARNER.name });
    doc.body.classList.add('sheets');
    // (a page at 96 px an inch with room around it; a phone shows it scaled down to fit, never wider than its screen. The width is the page's own layout width, never innerWidth alone: the
    // notes page held the 1280 px frame the figures were drawn in, and an iPhone can still report that wide view, or a pinch, as innerWidth after the notes are written over it, so the sheet
    // was shown at full size and cut off at the right, 13 Dec. The layout width also leaves out a desktop window's scroll bar.)
    const fit = (): void => {
      const own = readMetric(doc.documentElement, 'clientWidth');
      full.style.setProperty('--sheet-fit', String(sheetFit(own || w.innerWidth, box)));
    };
    fit();
    w.addEventListener('resize', fit);
    w.addEventListener('orientationchange', fit);
  });
}

/** Writes the notes into `w`, the tab opened inside the tap (library.ts notes: it is opened there, before this module is loaded, so it is not blocked), when the talk and its numbers
 *  are ready; where no tab could be opened, saves them as a file. `deck` may be a talk still being read (deck-of.ts loadDeck). Throws when there is no such talk, with the tab closed. */
export async function openHandout(deck: Deck | Promise<Deck | null>, w: Window | null = window.open('', '_blank'), figures?: ReadonlyMap<string, string>, back?: string): Promise<void> {
  let d: Deck | null = null;
  try { d = await deck; } catch { d = null; }
  if (!d) { shut(w); throw new NotesError('no-talk'); }
  // (the numbers are the notes' own: a page whose readings could not be worked out printed "…" in their place under a foot that vouched for them, review 4 Dec E-10; it is not printed)
  const fps = await slideFps(d).catch((): null => null);
  if (!fps || d.slides.some((_, i) => !fps[i])) { shut(w); throw new NotesError('numbers'); }
  // (each slide's own chart, from its card's own build; a talk whose charts can't be drawn prints its words alone)
  const charts = await import('./notes-charts.ts').then((m) => m.deckCharts(d!)).catch(() => undefined);
  const html = handoutHTML(d, fps, new URL('./', location.href).href, charts, figures);
  if (w && !w.closed) { w.document.open(); w.document.write(html); w.document.close(); wirePage(w, back); }
  else download(`${slug(d.title)}-lecture-notes.html`, await laidOut(html), 'text/html');
}

/** A tab the notes were going to fill is closed when they cannot be made; the notes page (figures/notes-page.ts writes them into itself) is not: it says why, and stays. */
function shut(w: Window | null): void {
  if (!w || (typeof window !== 'undefined' && w === window)) return;
  try { w.close(); } catch { /* already closed */ }
}
/** Why the notes could not be made: the talk is gone, or its numbers did not come. The menu says which (library.ts), never "couldn't be found" for every failure (review 4 Dec E-09). */
export class NotesError extends Error {
  readonly why: 'no-talk' | 'numbers';
  constructor(why: 'no-talk' | 'numbers') { super(why === 'no-talk' ? 'no such talk' : 'the numbers did not come'); this.why = why; }
}

/** The notes laid out as sheets, for a file (no tab could be opened: pop-ups blocked, a home-screen app). The tab gets its sheets from wirePage; a file has no script, so it is laid out here, in a
 *  page of the app's own out of sight, and saved as laid out: the approved two-column sheets, not the raw page (review 4 Dec E-11). */
let layFrame: HTMLIFrameElement | null = null;
async function laidOut(html: string): Promise<string> {
  if (typeof document === 'undefined') return html;
  // (one frame, made once and kept: wide, so the sheets fit at their size and the file opens at 1:1; out of sight and out of the page's flow; never on screen, so nothing to ease)
  const frame = layFrame ??= document.body.appendChild(Object.assign(document.createElement('iframe'), { tabIndex: -1 }));
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position: fixed; left: -10000px; top: 0; width: 2000px; height: 1200px; border: 0; visibility: hidden;';
  const fw = frame.contentWindow;
  if (!fw) return html;
  try {
    fw.document.open(); fw.document.write(html); fw.document.close();
    await layOutSheets(fw);
    return `<!doctype html>\n${fw.document.documentElement.outerHTML}`;
  } catch { return html; } finally { fw.document.open(); fw.document.close(); }
}
