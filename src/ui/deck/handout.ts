// Speaker notes, printed or saved as a PDF (Present > a talk > Print notes). Redesigned from first principles, 29 Nov 2026 (owner: "make them perfect and beautiful to print or
// save as pdf regardless of what slide deck. New way first principles complete redesign"). docs/handouts.md says what is on the page and why.
//
// Perfect every time means nothing on the page is kept anywhere but in the talk itself: the page is written from the deck the app plays at the moment Print is pressed, and the
// numbers are the model's at each slide (slideFps), formatted as the slide's own tiles format them (tokens.ts valueText). So a slide whose words or numbers change prints the new
// ones; there is no stored picture or copy to go stale. The hand-written part (the notes, the question for the room) is held to its slide by tests/notes-match-slides.test.ts.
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
import { sayOf } from '../../decks/say/index.ts';
import { ASKED } from '../../decks/say/asked.ts';
import { samePicture } from '../charts/svg.ts';
import { notesOf, blocksOf, minuteAt, splitSources, NOTE_WORDS as NW, type NoteBlock } from './notes-model.ts';
import { GAP, pageCSS, paperOf, printsInDialog, sheetBox, paginate, paginateRun } from './notes-pages.ts';
import { AUTHOR } from '../shell/words.ts';

const esc = (t: unknown) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);
export { lineText, blocksOf, minuteAt, splitSources };
export const slug = (t: string) => t.replace(/[^\w-]+/g, '-').replace(/^-|-$/g, '').toLowerCase();

/** The same line as HTML, with the readings and the bold words in bold, as the card sets them. */
function lineHTML(line: string, fp: Fp | null, fpAt: (id: string) => Fp | null): string {
  return parseLine(line).map((p: Piece) => {
    switch (p.t) {
      case 'value': return `<b class="n">${esc(reading(p.key, p.at, p.decimals === 0, fp, fpAt))}</b>`;
      case 'bold': return `<b>${esc(p.text)}</b>`;
      case 'term': return esc(p.label);
      case 'step': return esc(String(p.n));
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
  ['Source Serif 4', 'source-serif-4-greek.woff2', GREEK],
  ['Source Serif 4', 'source-serif-4-latin-ext.woff2', LATIN_EXT],
  ['Source Serif 4', 'source-serif-4-latin.woff2', LATIN],
  ['Inter', 'inter-symbols.woff2', SYMBOLS],
  ['Source Serif 4', 'source-serif-4-symbols.woff2', SYMBOLS],
];
/** The app's own two typefaces, from its own fonts folder, so the page sets in Inter and Source Serif 4 on any computer (no font is fetched from anywhere else). */
const fontFaces = (fonts: string): string => (fonts && /^https?:\/\/[^"'()\s]+$/.test(fonts)
  ? FONTS.map(([f, file, range]) => `@font-face { font-family: '${f}'; font-style: normal; font-weight: 400 700; font-display: block; `
    + `src: url(${fonts}${file}) format('woff2'); unicode-range: ${range}; }`).join('\n')
  : '');

/** The full notes' type and spacing on paper (docs/approved/notes-pdf-layout.md), under a scope: '.full' when printed, '.full.paged' on screen too once the notes tab has laid
 *  them out as sheets (notes-pages.ts), so the tab measures and shows exactly what prints. */
const paper = (S: string): string => `
  ${S} { font-size: 8.8pt; line-height: 1.42; }
  ${S} .cover { padding-bottom: 4mm; margin-bottom: 1mm; }
  ${S} .cover h1 { font-size: 20pt; } ${S} .by { margin-top: 1.2mm; font-size: 9.5pt; }
  ${S} .sum { margin-top: 2mm; font-size: 9pt; max-width: none; } ${S} .plan { margin-top: 3mm; gap: 2mm 10mm; font-size: 8.5pt; }
  ${S} .plan { grid-template-columns: 1fr 1fr; } ${S} .plan li { margin-top: .6mm; }
  ${S} .slide { padding: 3.2mm 0 3mm; border-bottom-width: .5pt; }
  ${S} h2 { font-size: 11.5pt; line-height: 1.22; } ${S} .kick { margin: 0 0 .8mm; font-size: 7.5pt; letter-spacing: .02em; }
  ${S} h2 .hn { margin-right: 2.2mm; } ${S} .do { margin-top: 1mm; font-size: 7.8pt; }
  ${S} .screen { margin-top: 2mm; padding: 1.8mm 2.6mm; font-size: 8.2pt; line-height: 1.4; border-radius: 2mm; } ${S} .screen .rd { font-size: 7.6pt; }
  ${S} .screen .eq { font-size: 10pt; } ${S} .screen p + p { margin-top: 1mm; }
  ${S} .pic { width: 100%; max-width: none; margin-top: 2.2mm; } ${S} .pic svg + svg { margin-top: 1.6mm; }
  ${S} .line-say { margin-top: 1.6mm; } ${S} .line-say p:last-child { font-size: 10pt; line-height: 1.36; }
  ${S} .slide .say { margin-top: 2mm; font-size: 8.3pt; line-height: 1.42; color: var(--ink-2); }
  /* (the type tells the line to say from the background, so neither carries a label on paper; "Ask the room" keeps its own, on two or three slides a talk) */
  ${S} .line-say .lbl, ${S} .say .lbl { display: none; }
  ${S} .ask { margin-top: 2mm; } ${S} .ask .lbl { margin-bottom: .4mm; } ${S} .src { margin-top: 1.6mm; font-size: 7pt; }
  ${S} .lbl { font-size: 6.8pt; } ${S} .later .from { font-size: 6.8pt; }
  ${S} .check { padding-top: 4mm; } ${S} .check ol { margin-top: 1.5mm; } ${S} .check li { margin-top: 2mm; } ${S} .check h2 { font-size: 12pt; }
  ${S} .foot { margin-top: 4mm; font-size: 7pt; }`;

/** The run sheet's type and spacing on paper (docs/approved/print-notes.md), under a scope: '.run' when printed, '.run.paged' on screen too, for the copy the notes tab lays out
 *  as printed sheets (notes-pages.ts paginateRun), so it is measured in the type it prints in. The phone's narrow-screen rules are undone here: paper is never a phone. */
const runPaper = (S: string): string => `
  ${S} { font-size: 10pt; line-height: 1.5; }
  ${S} .r-head { padding-bottom: 2.5mm; } ${S} h1 { font-size: 19pt; } ${S} .by { margin-top: 1.2mm; font-size: 9.5pt; } ${S} .meta { font-size: 8.5pt; margin-top: 1.4mm; }
  ${S} .r-sec { margin: 4mm 0 1.6mm; font-size: 7.5pt; }
  ${S} .r-row { padding: 2.3mm 0 2.2mm; border-bottom-width: .5pt; } ${S} .r-grid { grid-template-columns: 13mm 1fr; column-gap: 4mm; }
  ${S} .side { display: block; margin-bottom: 0; }
  ${S} .num { font-size: 14pt; } ${S} .num.two { font-size: 10.5pt; } ${S} .when { display: block; margin: 1mm 0 0; font-size: 7pt; }
  ${S} .r-t { font-size: 10.5pt; } ${S} .r-say { margin-top: .9mm; font-size: 10pt; line-height: 1.42; } ${S} .r-do { margin-top: 1mm; font-size: 8.5pt; }
  ${S} .r-ask { margin-top: 1.4mm; font-size: 9pt; } ${S} .r-close { margin-top: 4mm; font-size: 9pt; }`;

/** A printed sheet (notes-pages.ts): a whole page, its margins as padding (the box is set by the notes tab: --sheet-w, --sheet-h, --sheet-pad), a running head from page 2,
 *  the full notes' two columns or the run sheet's one, of fixed height, and a foot with the copyright line and the page number. A block cut between columns drops its top
 *  space where it goes on and its rule where it stops. On screen the page is outlined by a shadow, never a border, so its box is the same size there as on paper. */
const SHEETS = `
.paged .sheet { box-sizing: border-box; display: flex; flex-direction: column; width: var(--sheet-w); height: var(--sheet-h); padding: var(--sheet-pad); background: var(--paper); }
.paged .band, .paged .sheet-head, .paged .sheet-foot { flex: none; }
.paged .cols { flex: 1 1 auto; min-height: 0; display: grid; grid-template-rows: minmax(0, 1fr); }
.full.paged .cols { grid-template-columns: 1fr 1fr; column-gap: ${GAP}mm; } .run.paged .cols { grid-template-columns: minmax(0, 1fr); }
.paged .col { min-width: 0; min-height: 0; overflow: hidden; }
.paged .sheet-head, .paged .sheet-foot { display: flex; justify-content: space-between; gap: 4mm; font-size: 6.8pt; line-height: 1.3; color: var(--ink-3); }
.paged .sheet-head { margin: 0 0 3.2mm; } .paged .sheet-foot { margin: 2.4mm 0 0; } .paged .sheet-head span, .paged .sheet-foot span { white-space: nowrap; }
.paged .sheet-head span:first-child { overflow: hidden; text-overflow: ellipsis; } .paged .sheet-foot .n { font-variant-numeric: tabular-nums; }
.full.paged .slide.cont, .full.paged .check.cont { padding-top: 0; } .full.paged .slide.open { padding-bottom: 0; border-bottom: 0; }
.full.paged .pic + .pic { margin-top: 1.6mm; } .full.paged .check ol + ol { margin-top: 0; } .full.paged .say.cont { margin-top: 0; }
${paper('.full.paged')}
${runPaper('.run.paged')}
@media screen {
  body.sheets[data-show="full"] main { max-width: none; }
  .sheets { zoom: var(--sheet-fit, 1); }
  .full.paged .sheet { margin: 0 auto 24px; box-shadow: 0 0 0 1px var(--rule); }
}`;

export const CSS = `
:root { color-scheme: light; --ink: #1b1a18; --ink-2: #45423d; --ink-3: #75716a; --rule: #d8d3c9; --panel: #f6f3ed; --paper: #fff; }
* { box-sizing: border-box; }
html { -webkit-text-size-adjust: 100%; }
body { margin: 0; padding: 40px 20px 64px; background: var(--paper);
  color: var(--ink); font: 15px/1.55 Inter, system-ui, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif; font-feature-settings: 'cv11', 'ss01'; }
main { max-width: 720px; margin: 0 auto; }
h1, h2, .num { font-family: 'Source Serif 4', 'Iowan Old Style', Georgia, serif; font-weight: 600; }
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
/* one slide */
.slide { padding: 26px 0 24px; border-bottom: 1px solid var(--rule); }
/* the top of a block stays whole on paper: the title, the Do line, the line to say, On screen and the chart (a slide of several charts lets them flow one by one, each whole) */
.top { break-inside: avoid; page-break-inside: avoid; } .pic.many svg { break-inside: avoid; }
h2 .hn { margin-right: .3em; color: var(--ink-3); font-variant-numeric: tabular-nums; }
.side { padding-top: 2px; }
.num { display: block; font-size: 26px; line-height: 1; color: var(--ink); white-space: nowrap; } .num.two { font-size: 19px; letter-spacing: -.02em; }
.when { display: block; margin-top: 8px; font-size: 11px; line-height: 1.3; color: var(--ink-3); }
.kick { margin: 0 0 4px; font-size: 12px; font-weight: 600; color: var(--ink-3); }
h2 { margin: 0; font-size: 21px; line-height: 1.25; break-after: avoid; }
.screen { margin: 14px 0 0; padding: 12px 16px 13px; background: var(--panel); border: 1px solid var(--rule); border-radius: 8px;
  color: var(--ink-2); font-size: 13.5px; line-height: 1.5; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.screen p { margin: 0; } .screen p + p { margin-top: 6px; } .screen b { color: var(--ink); font-weight: 600; }
.screen .case { font-style: italic; } .screen .eq { font: 15px/1.4 'STIX Two Math', 'Cambria Math', 'Source Serif 4', serif; color: var(--ink); } .screen .eq sub { font-size: .72em; line-height: 0; }
.screen .rd { color: var(--ink-3); font-size: 12.5px; } .screen .rd b { color: var(--ink-2); }
/* the slide's own chart, as its card draws it (owner, 1 Dec: "I love the charts and figures in notes"), under the On screen panel */
.pic { margin: 14px 0 0; max-width: 340px; } .pic svg { display: block; width: 100%; height: auto; } .pic svg + svg { margin-top: 10px; }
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
/* the two layouts and the one raised control of two parts that shows one (HUMANIZED-DESIGN.md section 3: the instrument tab strips' look, on paper's colours) */
.bar { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin: 0 0 28px; }
.bar[hidden] { display: none; }
.seg { display: flex; gap: 2px; padding: 3px; border-radius: 11px; background: #ebe6dc; }
.seg button { padding: 9px 16px; border: 0; border-radius: 8px; background: transparent; color: var(--ink-2); font-weight: 600;
  transition: background-color .2s ease, color .2s ease, box-shadow .2s ease; }
.seg button[aria-pressed="true"] { background: var(--paper); color: var(--ink); box-shadow: 0 1px 4px -1px rgb(0 0 0 / .22); }
body[data-show="run"] #full, body[data-show="full"] #run { display: none; }
/* the run sheet laid out as its printed sheets (notes-pages.ts paginateRun): shown only on paper */
#run-pages { display: none; }
@keyframes notes-in { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: no-preference) { body[data-show] .layout { animation: notes-in .24s ease-out; } }
/* the run sheet: one ruled row a slide, under the talk's parts */
.r-head { padding-bottom: 18px; border-bottom: 1.5px solid var(--ink); }
.r-sec { margin: 22px 0 10px; font-size: 11px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--ink-3); }
.r-row { padding: 14px 0 13px; border-bottom: 1px solid var(--rule); break-inside: avoid; page-break-inside: avoid; }
.r-grid { display: grid; grid-template-columns: 56px 1fr; column-gap: 20px; }
.r-t { margin: 0; font: 600 17px/1.3 'Source Serif 4', 'Iowan Old Style', Georgia, serif; }
.r-say { margin: 4px 0 0; font-size: 15px; line-height: 1.45; }
.r-do { margin: 5px 0 0; font-size: 13px; line-height: 1.45; color: var(--ink-2); }
.r-ask { margin: 6px 0 0; font-size: 14px; line-height: 1.45; font-style: italic; color: var(--ink-2); }
.r-do span, .r-ask span { font-style: normal; font-weight: 600; color: var(--ink); margin-right: 5px; }
.r-close { margin: 18px 0 0; font-size: 13px; color: var(--ink-2); }
.run + .full { margin-top: 56px; }
@media screen and (pointer: coarse) { button { min-height: 44px; } }
@media (max-width: 560px) {
  body { padding-top: 24px; }
  h1 { font-size: 28px; }
  .plan { grid-template-columns: 1fr; }
  .side { display: flex; align-items: baseline; gap: 10px; margin-bottom: 6px; }
  .when { margin: 0; }
  .r-grid { grid-template-columns: 1fr; }
}
@media print {
  @page { margin: 13mm 13mm 14mm; }
  body { padding: 0; font-size: 10pt; line-height: 1.5; }
  main { max-width: none; }
  button { display: none; }
  h1 { font-size: 24pt; } .num { font-size: 17pt; } .num.two { font-size: 12pt; } .when { font-size: 7.5pt; }
  /* the full notes on paper (paper('.full')); a saved file, which lays out no sheets, asks the browser for the columns (Chrome keeps them; Safari prints one column) */
  ${paper('.full')}
  .full:not(.paged) { columns: 2; column-gap: 7mm; column-fill: auto; } .full:not(.paged) .cover, .full:not(.paged) .foot { column-span: all; }
  /* one sheet a page, from the top of the page box: nothing above the first sheet (the bar, the screen's spacing between the two layouts), no padding, no scaling */
  body[data-show] main, body[data-show] .layout { margin: 0; padding: 0; }
  .paged .sheet { break-inside: avoid; page-break-inside: avoid; break-after: page; page-break-after: always; overflow: hidden; }
  .paged .sheet:last-child { break-after: auto; page-break-after: auto; }
  body.sheets[data-show="run"] #run { display: none; } body.sheets[data-show="run"] #run-pages { display: block; }
  .run { page: run; } @page run { margin: 15mm 16mm 14mm; @bottom-right { content: counter(page); font: 7.5pt Inter, sans-serif; color: #75716a; } }
  .bar { display: none; } body:not([data-show]) .full { break-before: page; margin-top: 0; } body[data-show] .layout { animation: none; }
  ${runPaper('.run')}
}
${SHEETS}`;

type At = (id: string) => Fp | null;

/** The readings a slide's tiles show, as they print them; the slide's key readings in bold. */
function tilesHTML(s: Slide, fp: Fp | null): string {
  const keys = s.tiles?.keys ?? [];
  if (!keys.length || !fp) return '';
  const key = new Set(s.tiles?.key ?? []);
  const rows = keys.filter((k) => TILE[k]).map((k) => {
    const v = reading(k, undefined, false, fp, () => null);
    return key.has(k) ? `${esc(TILE[k]!.t)} <b class="n">${esc(v)}</b>` : `${esc(TILE[k]!.t)} <span class="n">${esc(v)}</span>`;
  });
  return rows.length ? `<p class="rd">${rows.join(' &nbsp;·&nbsp; ')}</p>` : '';
}

/** "On screen": what the room sees on the slide's cards, in their order (the case card, then each card's line), with the readings of the moment. */
function screenHTML(parts: Slide[], fps: (Fp | null)[], fpAt: At): string {
  const rows: string[] = [];
  const c = caseOf(parts[0]!);
  if (c) rows.push(`<p class="case">${esc(c.text)}${parts[0]!.caseQ ? ` ${esc(parts[0]!.caseQ)}` : ''}</p>`);
  parts.forEach((s, i) => {
    if (s.line) rows.push(`<p>${lineHTML(s.line, fps[i] ?? null, fpAt)}</p>`);
    if (s.eq?.length) rows.push(`<p class="eq">${eqHTML(s.eq)}</p>`);
    if (s.caveat) rows.push(`<p>${lineHTML(s.caveat, fps[i] ?? null, fpAt)}</p>`);
  });
  const t = tilesHTML(parts.at(-1)!, fps[parts.length - 1] ?? null);
  if (t) rows.push(t);
  return rows.length ? `<div class="screen">${rows.join('')}</div>` : '';
}

/** The slide's own chart pictures (notes-charts.ts), under the On screen panel: a cut slide's parts carry the first part's card, so each picture prints once. A slide of several
 *  pictures (more than two: the six patients of a ladder) is `many`: its pictures flow on into the next column one by one, each kept whole, rather than holding the block's top together. */
function picturesHTML(parts: Slide[], charts: ReadonlyMap<string, readonly string[]> | undefined): { html: string; many: boolean } {
  if (!charts) return { html: '', many: false };
  const seen = new Set<string>(), svgs: string[] = [];
  for (const svg of parts.flatMap((s) => charts.get(s.id) ?? [])) { const k = samePicture(svg); if (!seen.has(k)) { seen.add(k); svgs.push(svg); } }
  const many = svgs.length > 2;
  return { html: svgs.length ? `<figure class="pic${many ? ' many' : ''}">${svgs.join('')}</figure>` : '', many };
}

const askHTML = ([q, a]: [string, string]): string => `<p class="q">${esc(q)}</p>${a ? `<p class="a">${esc(a)}</p>` : ''}`;
const numText = (b: NoteBlock): string => (b.n === b.m ? String(b.n) : `${b.n}–${b.m}`);
const numHTML = (b: NoteBlock): string => `<span class="num n${b.n === b.m ? '' : ' two'}">${numText(b)}</span>`;
/** "4 min" over a full-notes block; on the run sheet "4 min" too, and "Start" for the first slide (the approved mock's) */
const whenOf = (b: NoteBlock, run = false): string => (b.minute == null ? '' : run && b.minute === 0 ? 'Start' : `${b.minute} min`);
/** The questions a talk keeps for after it: every question but the picked ones, which are asked aloud. A talk with no picks (your own script) keeps each under its slide. */
const laterOf = (d: Deck, b: NoteBlock): boolean => !b.asked && !!ASKED[d.id]?.length;

/** One slide of the full notes (docs/approved/notes-pdf-layout.md): the small line (the kicker and the minute), the title with the slide's number in it, the Do line, the line to say,
 *  On screen and the chart, held together as the block's top; then the background, the question and the sources, which may flow on into the next column. */
function blockHTML(d: Deck, b: NoteBlock, fps: Fp[], fpAt: At, charts?: ReadonlyMap<string, readonly string[]>): string {
  const fpsOf = b.parts.map((_, i) => fps[b.at + i] ?? null), kick = [b.kicker, whenOf(b)].filter(Boolean).join(' · ');
  const pics = picturesHTML(b.parts, charts);
  return `<section class="slide">
<div class="top">
${kick ? `<p class="kick">${esc(kick)}</p>` : ''}<h2><span class="hn n">${numText(b)}</span>${esc(b.title)}</h2>
${b.do.length ? `<p class="do"><span class="lbl">${NW.do}</span> ${esc(b.do.join(' · '))}</p>` : ''}
${b.say ? `<div class="line-say"><p class="lbl">${NW.say}</p><p>${esc(b.say)}</p></div>` : ''}
${screenHTML(b.parts, fpsOf, fpAt)}
${pics.many ? '' : pics.html}
</div>
${pics.many ? pics.html : ''}
${b.background.length ? `<div class="say">${b.say ? `<p class="lbl">${NW.background}</p>` : ''}${b.background.map((t) => `<p>${esc(t)}</p>`).join('')}</div>` : ''}
${laterOf(d, b) ? '' : b.asks.map((x) => `<div class="ask"><p class="lbl">${NW.ask}</p>${askHTML(x)}</div>`).join('')}
${b.sources.length ? `<p class="src">${NW.sources}: ${esc(b.sources.join('; '))}</p>` : ''}
</section>`;
}

/** The run sheet (owner, 1 Dec 2026, print notes 1 A; docs/approved/print-notes.md): one ruled row a slide under the talk's outline parts, with the number, the minute, the title, the
 *  say line, the Do line and, on the two or three picked slides, the question to ask. The whole talk on two or three pages, for learning it and for the lectern. */
function runSheetHTML(d: Deck, blocks: NoteBlock[]): string {
  let sec: string | null = null;
  const rows = blocks.map((b) => {
    // (a part's heading sits in its first row, so it never stands alone at the foot of a page)
    const head = b.section && b.section !== sec ? `<p class="r-sec">${esc(b.section)}</p>` : '';
    sec = b.section ?? sec;
    const when = whenOf(b, true);
    const ask = b.asked && b.asks[0] ? `<p class="r-ask"><span>Ask</span> ${esc(b.asks[0][0])}</p>` : '';
    return `<div class="r-row">${head}<div class="r-grid"><div class="side">${numHTML(b)}${when ? `<span class="when">${when}</span>` : ''}</div>
<div><p class="r-t">${esc(b.title)}</p>${b.say ? `<p class="r-say">${esc(b.say)}</p>` : ''}${
  b.do.length ? `<p class="r-do"><span>${NW.do}</span> ${esc(b.do.join('. '))}</p>` : ''}${ask}</div></div></div>`;
  }).join('\n');
  const parts = outlineOf(d).length;
  const meta = [d.minutes ? `About ${d.minutes} min` : '', `${d.slides.length} slides`, blocks.some((b) => b.section) ? `${parts} parts` : ''].filter(Boolean).join(' · ');
  return `<section class="layout run" id="run">
<header class="r-head"><p class="eyebrow">${NW.runSheet}</p><h1>${esc(d.title)}</h1><p class="by">${esc(AUTHOR)}</p><p class="meta">${esc(meta)}</p></header>
${rows}
${d.checks.length ? `<p class="r-close"><b>To close:</b> ${esc(CHECK_TITLE)}, ${d.checks.length} questions. The answers, the background and the sources are in ${NW.fullNotes}.</p>` : ''}
</section>`;
}

/** The notes for a deck as one standalone HTML page, in its two layouts (the run sheet, then the full notes; the page's control shows one, and Print prints the one showing);
 *  fps: the numbers at each slide (what the model reads there); app: the app's own address, for its fonts (none without it); charts: each slide's own chart pictures, by slide id
 *  (notes-charts.ts deckCharts). */
export function handoutHTML(d: Deck, fps: Fp[] = [], app = '', charts?: ReadonlyMap<string, readonly string[]>): string {
  const kind = d.mine ? 'Your script' : d.level ? `${d.level[0]!.toUpperCase()}${d.level.slice(1)} talk` : '';
  const meta = [kind, `${d.slides.length} slides`, d.minutes ? `about ${d.minutes} min` : ''].filter(Boolean).join(' · ');
  const outline = outlineOf(d);
  // (the notes read the model through the same braces as the slide's words: {hvpg}, {asc}, {pv@clot}; P-20)
  const byId = new Map(d.slides.map((s, i) => [s.id, i]));
  const fpAt = (id: string): Fp | null => { const j = byId.get(id); return j == null ? null : fps[j] ?? null; };
  const fonts = app ? `${app.replace(/[^/]*$/, '')}fonts/` : '';
  const blocks = notesOf(d, sayOf, (t, at) => plainText(t, fps[at] ?? null, fpAt));
  const later = blocks.filter((b) => laterOf(d, b) && b.asks.length);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(d.title)} · speaker notes</title><style>${fontFaces(fonts)}${CSS}</style></head><body><main>
<div class="bar" id="bar" hidden><div class="seg" role="group" aria-label="Which notes">
<button type="button" data-show="run" aria-pressed="true">${NW.runSheet}</button>
<button type="button" data-show="full" aria-pressed="false">${NW.fullNotes}</button></div>
<button type="button" id="print" hidden>Print or save as PDF</button></div>
${runSheetHTML(d, blocks)}
<section class="layout full" id="full">
<header class="cover"><div class="cover-top"><div><p class="eyebrow">Speaker notes</p><h1>${esc(d.title)}</h1><p class="by">${esc(AUTHOR)}</p><p class="meta">${esc(meta)}</p></div></div>
${d.summary ? `<p class="sum">${esc(d.summary)}</p>` : ''}
<div class="plan">${d.objectives.length ? `<section><p class="lbl">${esc(OBJECTIVES_HEAD)}</p><ul>${d.objectives.map((o) => `<li>${esc(o)}</li>`).join('')}</ul></section>` : ''}${
  outline.length ? `<section><p class="lbl">${esc(OUTLINE_HEAD)}</p><ol>${outline.map((k) => `<li>${esc(k)}</li>`).join('')}</ol></section>` : ''}</div>
</header>
${blocks.map((b) => blockHTML(d, b, fps, fpAt, charts)).join('\n')}
${later.length ? `<section class="check later"><p class="lbl">After the talk</p><h2>${NW.later}</h2><ol>${
  later.flatMap((b) => b.asks.map((x) => `<li><p class="from">Slide ${b.n}</p>${askHTML(x)}</li>`)).join('')}</ol></section>` : ''}
${d.checks.length ? `<section class="check"><p class="lbl">To close</p><h2>${esc(CHECK_TITLE)}</h2><ol>${
  d.checks.map(([q, a]) => `<li><p class="q">${esc(q)}</p><p class="a">${esc(a)}</p></li>`).join('')}</ol></section>` : ''}
<p class="foot">The numbers are the model's at each slide, as the app showed them when these notes were made. Educational simulation; not for clinical decisions.</p>
</section>
</main></body></html>`;
}

/** The page's CSP blocks inline handlers in the new tab, so its buttons are wired from here and shown only once they work. A saved file has no buttons and prints both layouts,
 *  the run sheet first. The control shows one layout (the run sheet first) and Print prints the one showing. */
function wirePage(w: Window): void {
  const doc = w.document, bar = doc.getElementById('bar'), print = doc.getElementById('print');
  if (!bar || !print) return;
  const parts = [...doc.querySelectorAll<HTMLButtonElement>('.seg button')];
  const show = (which: string) => {
    doc.body.dataset.show = which;
    for (const b of parts) b.setAttribute('aria-pressed', String(b.dataset.show === which));
  };
  for (const b of parts) b.addEventListener('click', () => { if (doc.body.dataset.show !== b.dataset.show) { show(b.dataset.show!); w.scrollTo(0, 0); } });
  print.addEventListener('click', () => w.print());
  show('run');
  print.removeAttribute('hidden');
  bar.removeAttribute('hidden');
  layOutSheets(w);
}

/** The full notes as sheets of two columns (notes-pages.ts: Safari prints CSS columns as one column), laid out once the page's own fonts are in, so they are measured in the
 *  type they print in. A narrow screen shows the sheets scaled to its width; paper prints them at their size. */
function layOutSheets(w: Window): void {
  const doc = w.document, full = doc.getElementById('full'), run = doc.getElementById('run');
  if (!full) return;
  const faces = ['400 10pt Inter', '600 10pt Inter', '600 12pt "Source Serif 4"'];
  const loaded = doc.fonts ? Promise.all(faces.map((f) => doc.fonts.load(f).catch(() => []))).then(() => doc.fonts.ready) : Promise.resolve();
  void loaded.catch(() => undefined).then(() => {
    if (full.classList.contains('paged')) return;
    // (the reader's paper, and no page margin, so the browser prints no header or footer of its own; iOS sets the page in its print dialog, and gets a smaller sheet)
    const nav = w.navigator, dialog = printsInDialog(nav), paper = paperOf(nav?.language);
    if (!dialog) { const st = doc.createElement('style'); st.id = 'page-box'; st.textContent = pageCSS(paper); doc.head.append(st); }
    const head = full.querySelector('h1')?.textContent ?? '', box = sheetBox('full', paper, dialog);
    paginate(doc, full, { box, head, label: 'Speaker notes' });
    if (run) paginateRun(doc, run, { box: sheetBox('run', paper, dialog), head, label: NW.runSheet });
    doc.body.classList.add('sheets');
    // (a page at 96 px an inch with room around it; a phone shows it scaled down to fit, never wider than its screen)
    const px = (box.w * 96) / 25.4 + 24, fit = () => full.style.setProperty('--sheet-fit', String(Math.min(1, (w.innerWidth - 24) / px)));
    fit();
    w.addEventListener('resize', fit);
  });
}

/** Writes the notes into `w`, the tab opened inside the tap (library.ts notes: it is opened there, before this module is loaded, so it is not blocked), when the talk and its numbers
 *  are ready; where no tab could be opened, saves them as a file. `deck` may be a talk still being read (deck-of.ts loadDeck). Throws when there is no such talk, with the tab closed. */
export async function openHandout(deck: Deck | Promise<Deck | null>, w: Window | null = window.open('', '_blank')): Promise<void> {
  let d: Deck | null = null;
  try { d = await deck; } catch { d = null; }
  if (!d) { try { w?.close(); } catch { /* already closed */ } throw new Error('no such talk'); }
  const fps = await slideFps(d).catch((): Fp[] => []);
  // (each slide's own chart, from its card's own build; a talk whose charts can't be drawn prints its words alone)
  const charts = await import('./notes-charts.ts').then((m) => m.deckCharts(d!)).catch(() => undefined);
  const html = handoutHTML(d, fps, new URL('./', location.href).href, charts);
  if (w && !w.closed) { w.document.open(); w.document.write(html); w.document.close(); wirePage(w); }
  else download(`${slug(d.title)}-speaker-notes.html`, html, 'text/html');
}
