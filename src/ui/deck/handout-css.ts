import { MARK_MM } from './figures/grow.ts';
import { MATH_EQ_FILE, MATH_EQ_RANGE, MATH_REST_RANGE } from './math-ranges.ts';
import { PAPER_VARS, PAPER_FONT } from './notes-wait.ts';
import { READOUT_CSS } from './notes-readouts.ts';
import { labsCSS } from './notes-labs.ts';
import { trialsCSS } from './notes-trials.ts';
import { summaryTableCSS } from './notes-table.ts';
import { TITLE_STEPS } from './notes-title.ts';
import { GAP, MARGINS } from './notes-pages.ts';
import { BODY_LINE_PT, CHART_SHARE, DC_BOX_PT, DC_PT, PLATE_GAP_MM } from './notes-wrap.ts';
import { CAPTION_GAP_MM, GAPS, HEADS, LEAD, TYPE } from './notes-type.ts';
import { DISPLAY_FAMILY, DISPLAY_GREEK_ADJUST, EQ_WEIGHT, DISPLAY_SIZE_ADJUST, DISPLAY_STACK } from '../type-faces.ts';
/** The notes page's fonts and style sheets, split from handout.ts (20 Dec 2026): the page's CSS text and the faces it sets in. */
export const SIDE = 20;
// (the app's own faces and ranges, as public/fonts/fonts.css declares them; tests/notes-print.test.ts holds the two lists the same)
const GREEK_EXT = 'U+1F00-1FFF';
const GREEK = 'U+0370-0377, U+037A-037F, U+0384-038A, U+038C, U+038E-03A1, U+03A3-03FF';
// (the display face's Greek is Inter's, in two rules: the lowercase at DISPLAY_GREEK_ADJUST so its x-height is the serif's, the capitals at the face's own size-adjust; fonts.css has the same two)
const GREEK_LOWER = 'U+0370-0377, U+037A-037F, U+0384-0385, U+0387, U+0390, U+03AC-03FF';
const GREEK_CAPS = 'U+0386, U+0388-038A, U+038C, U+038E-038F, U+0391-03A1, U+03A3-03AB';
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
const FONTS: [string, string, string, number?][] = [
  ['Inter', 'inter-greek-ext.woff2', GREEK_EXT],
  ['Inter', 'inter-greek.woff2', GREEK],
  ['Inter', 'inter-latin-ext.woff2', LATIN_EXT],
  ['Inter', 'inter-latin.woff2', LATIN],
    [DISPLAY_FAMILY, 'fraunces-latin-ext.woff2', LATIN_EXT],
  [DISPLAY_FAMILY, 'fraunces-latin.woff2', LATIN],
  ['Inter', 'inter-symbols.woff2', SYMBOLS],
  [DISPLAY_FAMILY, 'inter-symbols.woff2', SYMBOLS],
  // (the display face has no Greek: fonts.css gives it Inter's Greek files at its own size-adjust, so "α1 blockade", "β1", "σ" and "ΔP" in the reading text are drawn in the app's faces;
  // the notes' list had left these two out, and the browser drew every Greek letter of a talk's words from a system face (Liberation Serif, Times, Georgia), 15 Dec 2026)
  [DISPLAY_FAMILY, 'inter-greek-ext.woff2', GREEK_EXT, DISPLAY_GREEK_ADJUST],
  [DISPLAY_FAMILY, 'inter-greek.woff2', GREEK_LOWER, DISPLAY_GREEK_ADJUST],
  [DISPLAY_FAMILY, 'inter-greek.woff2', GREEK_CAPS],
  // (an equation's letters: the one maths exception, carried so an equation prints the same on every device; fetched only where one is drawn)
  ['STIX Two Math', MATH_EQ_FILE, MATH_EQ_RANGE],
  ['STIX Two Math', 'stix-two-math.woff2', MATH_REST_RANGE],
];
/** The app's own two typefaces, from its own fonts folder, so the page sets in Inter and the display face on any computer (no font is fetched from anywhere else). */
export const fontFaces = (fonts: string): string => (fonts && /^https?:\/\/[^"'()\s]+$/.test(fonts)
  ? FONTS.map(([f, file, range, size]) => {
    // (the display face is drawn at its size-adjust here as in the app: type-faces.ts; its Greek lowercase at its own)
    const adjust = f === DISPLAY_FAMILY ? `size-adjust: ${Math.round((size ?? DISPLAY_SIZE_ADJUST) * 100)}%; ` : '';
    return `@font-face { font-family: '${f}'; font-style: normal; font-weight: ${f === 'STIX Two Math' ? '400' : '400 700'}; font-display: block; ${adjust}`
    + `src: url(${fonts}${file}) format('woff2'); unicode-range: ${range}; }`;
  }).join('\n')
  : '');

/** The face the notes' reading text is set in on paper (owner 13 Dec 2026, font card): the display face at its text optical size; the rest stays Inter.
  The display face has a 93% size-adjust in the notes' @font-face, so its CSS sizes are the drawn size / 0.93 (10 pt draws 9.3 pt on a 13.2 pt line). */
const BODY = { stack: DISPLAY_STACK, size: '10pt', small: '9.7pt', axes: "'opsz' 10", line: `${BODY_LINE_PT}pt` } as const;
/** Where the initial beside a figure stands over its first line, mm (the plate draws it: notes-wrap.ts fill). */
const DC_TOP_MM = -1.6;

/** The full notes' type and spacing on paper (docs/approved/notes-pdf-layout.md), under a scope: '.full' when printed, '.full.paged' on screen too once the notes tab has laid
 *  them out as sheets (notes-pages.ts), so the tab measures and shows exactly what prints. */
const paper = (S: string): string => `
  ${S} { font-size: 8.8pt; line-height: 1.42; font-kerning: normal; font-variant-ligatures: common-ligatures; text-rendering: optimizeLegibility; }
  /* the opening, as the approved magazine samples open (14 Dec 2026): running head over a hairline, the title very large in Inter (a longer one a step smaller: handout.ts titleSize),
     the summary as a serif standfirst; the markup keeps its order and the grid sets it. */
  ${S} .cover { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; padding: 0; margin-bottom: 2mm; border: 0; }
  ${S} .cover-top, ${S} .cover-top > div { display: contents; }
  ${S} .cover :is(.eyebrow, .meta) { grid-row: 1; margin: 0; padding-bottom: ${GAPS.half}; border-bottom: .5pt solid var(--rule); font-size: ${TYPE.label}; line-height: 1.2; font-weight: 500;
    letter-spacing: .16em; text-transform: uppercase; color: var(--ink-3); white-space: nowrap; }
  ${S} .cover .eyebrow { grid-column: 1 / 3; }
  /* the byline under the title, as a journal sets it (his ask, 14 Dec: "Mohammad Almeqdadi, MD" under each title; his name no longer in the running head, so it prints once) */
  ${S} .cover .by { grid-area: 3 / 1 / 4 / -1; margin: ${GAPS.half} 0 0; font-size: ${TYPE.note}; line-height: ${LEAD.note}; font-weight: 500; color: var(--ink); }
  ${S} .cover .meta { grid-column: 3; padding-left: 4mm; text-align: right; }
  ${S} .cover h1 { grid-area: 2 / 1 / 3 / -1; margin: 7.4mm 0 0 -.02em; font-size: ${TITLE_STEPS[0].pt}pt; line-height: 1.04; letter-spacing: ${TITLE_STEPS[0].track}em; }
  ${S} .cover.long h1 { font-size: ${TITLE_STEPS[1].pt}pt; letter-spacing: ${TITLE_STEPS[1].track}em; }
  ${S} .cover.longer h1 { font-size: ${TITLE_STEPS[2].pt}pt; letter-spacing: ${TITLE_STEPS[2].track}em; }
  /* the standfirst and a title run the whole measure of their sheet (owner, 16 Dec): no width of its own, no balancing or look-ahead, so each line takes every word that fits
     (the selector is one class deeper than the heads' rule, whose :is() counts its most specific member) */
  ${S} .cover .cover-top h1 { text-wrap: wrap; }
  ${S} .sum { grid-area: 4 / 1 / 5 / -1; margin-top: ${GAPS.line}; max-width: none; font-family: ${BODY.stack}; font-variation-settings: 'opsz' 12; font-size: ${TYPE.lede}; line-height: 17.4pt;
    color: var(--ink-2); text-wrap: wrap; -webkit-hyphens: manual; hyphens: manual; }
  ${S} .cover .rail { grid-area: 5 / 1 / 6 / -1; margin-top: 5mm; }
  ${S} .plan { display: block; } ${S} .cover .plan { grid-area: 6 / 1 / 7 / -1; margin-top: 6mm; }
  ${S} .slide { padding: ${GAPS.line} 0 ${GAPS.half}; border-bottom: 0; }
  /* one marker over a title, the kicker, in the notes' one accent ink, as are the labels of the opening (rec 11) */
  ${S} :is(.kick, .lbl) { margin: 0 0 ${GAPS.half}; font-size: ${TYPE.label}; line-height: 1.2; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: var(--accent); }
    /* a section's head: its number in the accent, then the question, in Inter (the samples' 19 pt, in a column too) */
  ${S} h2 { font-size: 19pt; line-height: 1.12; letter-spacing: -.018em; }
  ${S} h2 .hn { margin-right: .32em; font-weight: 400; font-variant-numeric: lining-nums tabular-nums; color: var(--accent); }
  ${S} .do { margin-top: ${GAPS.tight}; font-size: ${TYPE.note}; }
  /* what is on the slide (its case, its other lines, the readings) in the notes' Inter, on the paper: no box, no rule of its own (the readings carry theirs) */
  ${S} .screen { margin-top: ${GAPS.line}; padding: 0; background: none; border: 0; border-radius: 0; color: var(--ink); font-size: ${TYPE.small}; line-height: ${LEAD.small}; }
  /* the case in full ink between two hairlines, a small capital kicker over it, no box (design lead ruling A2, 14 Dec: the grey case read as a caption) */
  /* a piece of what is on screen that goes on after a column's break (notes-pages.ts unitsOf): the air it had inside the screen, a lab table's own */
  ${S} .screen.cont { margin-top: ${GAPS.tight}; } ${S} .screen.cont:has(> .labs:first-child) { margin-top: 4mm; }
  ${S} .screen .case { padding: ${GAPS.half} 0; border-top: .5pt solid var(--rule); border-bottom: .5pt solid var(--rule); color: var(--ink); }
  ${S} .screen .case[data-kick]::before { content: attr(data-kick); display: block; margin-bottom: ${GAPS.tight}; font-size: ${TYPE.label}; line-height: 1.2; font-weight: 600;
    letter-spacing: .16em; text-transform: uppercase; color: var(--accent); }
  ${labsCSS(S)}
  ${trialsCSS(S)}
  ${summaryTableCSS(S)}
  ${S} .eqs { margin-top: ${GAPS.line}; text-align: center; } ${S} .eqs .eq { font-size: 10.4pt; } ${S} .eqs .eq + .eq { margin-top: ${GAPS.tight}; }
  ${S} .screen p + p { margin-top: ${GAPS.tight}; }
  ${S} .fig, ${S} .pic { width: 100%; max-width: none; margin-top: 2.2mm; } ${S} .pic svg + svg, ${S} .pic svg + .pic-last, ${S} .pic .pic-one + :is(.pic-one, .pic-last) { margin-top: 1.6mm; }
  ${S} .pic { margin-top: ${GAPS.line}; }
  /* (an algorithm across both columns: its natural size, 1 px = 0.2646 mm, so its words print as the app's do, centred in the band) */
  .full.paged .wide-band .pic { max-width: calc(var(--wide) * 0.2646mm); margin-left: auto; margin-right: auto; }
  .full.paged .wide-band .pic.row { display: grid; grid-template-columns: 1fr 1fr; column-gap: 5mm; align-items: center; }
  .full.paged .wide-band .pic.row > svg { margin-top: 0; } .full.paged .wide-band .pic.row > .pic-cap { grid-column: 1 / -1; }
  /* a chart has no square corner on paper: its box is rounded, as a figure's edge is faded. Drawing that reaches the box's edge is kept inside the rounding by notes-pages.ts trimCharts (CHART_PAD),
     so a corner radius never cuts a bar or a label short (the Baveno stages' fourth bar, Circulation, 14 Dec) */
  ${S} .pic svg { border-radius: 2.6mm; }
  /* a caption as a journal sets one: "Fig. N" in the accent, the plain caption, and the key at the right, its colour bar rounded with its two ends (a source key as short rounded strokes) */
  ${S} :is(.fig-key, .pic-cap) { display: flex; flex-wrap: wrap; align-items: baseline; column-gap: 2mm; row-gap: .6mm; margin: ${GAPS.half} 0 0;
    font-size: ${TYPE.note}; line-height: ${LEAD.note}; color: var(--ink-2); }
  ${S} :is(.fig-key, .pic-cap) :is(.fk-no, .tk-no) { margin: 0; font-weight: 600; color: var(--accent); letter-spacing: .01em; font-variant-numeric: tabular-nums; }
  ${S} .fig-key .fk-name { font-weight: 400; color: var(--ink-2); }
  /* the legend: the number, then its title and its one sentence in a column of their own, set at 8 pt; the colour key is a line of its own under it, from the left */
  ${S} .fig-key:not(.fig-scale) { flex-wrap: nowrap; font-size: 8pt; line-height: 10.4pt; }
  /* (a chart's caption hangs as a figure's does: the number at the left, the words in a column of their own, never under the number) */
  ${S} .pic-cap { flex-wrap: nowrap; }
  ${S} :is(.fig-key:not(.fig-scale), .pic-cap) .fk-name { flex: 1 1 0; min-width: 0; text-wrap: pretty; }
  ${S} .fig-key .fk-title { font-weight: 600; color: var(--ink); }
  ${S} .fig-key.fig-scale { margin-top: 1mm; }
  ${S} .fig-key .fk-legend { display: inline-flex; flex-wrap: wrap; align-items: center; justify-content: flex-start; column-gap: 3mm; row-gap: .6mm; color: var(--ink-2); }
  ${S} .fig-key .fk-legend > span, ${S} .fig-key .fk-scale { display: inline-flex; align-items: center; white-space: nowrap; }
  ${S} .fig-key .fk-scale { gap: 1.4mm; color: var(--ink-3); }
  ${S} .fig-key .fk-bar { width: 22mm; height: 1.4mm; border-radius: .7mm; }
  ${S} .fig-key .fk-dot { width: 4mm; height: 1.3mm; margin-right: 1.2mm; border-radius: .65mm; vertical-align: 0; }
  /* a figure group (figures/group.ts): its panels in a flex row, each as wide as the group's grid says and as tall as its shape (percent margins are the group's width, so it scales as one
     picture); a letter in each panel's corner, ringed in the paper's colour so no ink runs into it; one caption, the legend of the panels at its left */
  ${S} .fig.group .gp-grid { display: flex; flex-wrap: wrap; justify-content: center; margin-bottom: calc(var(--gap) * -1); }
  ${S} .fig.group .gp { position: relative; flex: none; width: var(--pw); aspect-ratio: var(--ar); margin: 0 calc(var(--gap) / 2) var(--gap); }
  ${S} .fig.group .gp svg { width: var(--full); height: var(--full); }
  /* a procedure's step: the figure, and under it the monitor as that step leaves it (the same width, so the figure and its tracing read as one panel;
     the air between is a share of the panel's width) */
  ${S} .fig.group .gp.mon svg { height: auto; display: block; }
  ${S} .fig.group .gp.mon svg + svg { margin-top: calc(var(--full) * .03); }
  /* (the monitors of the steps that have their own, in a row under the pictures, each with its panel's letter at its left) */
  ${S} .fig.group .gp-br { flex: 0 0 100%; height: 0; }
  ${S} .fig.group .gp.gp-m { display: grid; grid-template-columns: var(--lw) minmax(0, 1fr); align-items: start; }
  ${S} .fig.group .gp.gp-m svg { height: auto; display: block; }
  ${S} .fig.group .gp.gp-m .gp-no { position: static; padding-top: .8mm; }
  /* (five panels two to a row: the caption and keys stand in the sixth place, notes-side.ts; the place stays empty, and takes no room, at three to a row) */
  ${S} .fig.group .gp-side:empty { display: none; }
  ${S} .fig.group .gp-side { flex: none; width: var(--pw); margin: 0 calc(var(--gap) / 2) var(--gap); align-self: flex-end; box-sizing: border-box; }
  /* (set in a column, a group is two panels a row: a third of a column is too small for a name) */
  ${S} .col .fig.group .gp { width: var(--pwc); }
  ${S} .gp-no { position: absolute; left: 1.6mm; top: .8mm; font: 600 9pt/1 Inter, system-ui, sans-serif; color: var(--ink); -webkit-text-stroke: .7mm var(--paper); paint-order: stroke fill; }
  ${S} .gp-legend { display: inline-flex; flex-wrap: wrap; column-gap: 3mm; row-gap: .6mm; }
  ${S} .gp-legend b, ${S} .gp-for { font-weight: 600; color: var(--ink); } ${S} .gp-for { margin-right: 1.4mm; }
  ${S} .pic-name { margin: 0 0 ${GAPS.tight}; font-size: ${TYPE.note}; line-height: ${LEAD.note}; font-weight: 600; color: var(--ink); }
  /* the notes' words open with an initial three lines deep, in the reading face (the first paragraph of the first block's background: handout.ts lead) */
  ${S} .say:not(.cont) > p.lead:first-child { text-indent: 0; }
  ${S} .say:not(.cont) > p.lead:first-child::first-letter { float: left; margin: 1.3mm 1.6mm 0 0; font-family: ${DISPLAY_STACK}; font-size: ${DC_PT}pt; line-height: ${DC_BOX_PT}pt;
    font-weight: 600; font-variation-settings: 'opsz' 72; color: var(--ink); }
  /* the key line, the section's standfirst, in Inter under the title: it runs the whole measure it stands in, as the standfirst does (owner, 15 Dec),
     never a 150 mm measure of its own */
  ${S} .line-say { margin-top: ${GAPS.half}; max-width: none; }
  ${S} .line-say p + p { margin-top: ${GAPS.tight}; }
  ${S} .line-say p { font-size: ${TYPE.key}; line-height: ${LEAD.key}; font-weight: 500; letter-spacing: -.002em; }
  /* the reading text in the reading face (BODY), on its line (BODY.line: one band of a figure's outline, notes-wrap.ts BAND_MM) */
  ${S} .slide .say { margin-top: ${GAPS.line}; font-family: ${BODY.stack}; font-size: ${BODY.size}; line-height: ${BODY.line}; font-variation-settings: ${BODY.axes};
    letter-spacing: .003em; color: var(--ink); }
  /* (the type tells the line to say from the background, so neither carries a label on paper) */
  ${S} .line-say .lbl, ${S} .say .lbl { display: none; }
  /* a question to the room: the accent Q at the left, the question in semibold, its answer in the second ink, over a hairline */
  ${S} .ask { margin-top: ${GAPS.line}; padding-top: ${GAPS.half}; border-top: .5pt solid var(--rule); }
  ${S} .ask :is(.q, .a) { font-size: ${TYPE.small}; line-height: ${LEAD.small}; } ${S} .ask .q { font-weight: 600; }
  /* the answer in the reading face, the question in Inter (the approved review, 13 Dec, rec 7) */
  ${S} .ask .a { margin-top: ${GAPS.tight}; font-family: ${BODY.stack}; font-size: ${BODY.small}; line-height: ${LEAD.small}; font-variation-settings: ${BODY.axes}; color: var(--ink-2); }
  ${S} .src { margin-top: ${GAPS.half}; font-size: ${TYPE.fine}; line-height: ${LEAD.fine}; color: var(--ink-3); }
  ${S} .later .from { font-size: ${TYPE.label}; }
  ${S} .check { padding-top: ${GAPS.line}; } ${S} .check ol { margin-top: ${GAPS.half}; } ${S} .check li { margin-top: ${GAPS.half}; }
  /* a numbered marker of the figure, where the words name it ("sinusoids 2"), set as the figure sets it: a small dark disc with its numeral (rec 13) */
  ${S} .mk { display: inline-block; width: ${MARK_MM}mm; height: ${MARK_MM}mm; margin: 0 .3mm; border-radius: ${MARK_MM / 2}mm; background: var(--ink); color: var(--paper);
    font-family: Inter, system-ui, sans-serif;
    font-size: ${TYPE.micro}; font-weight: 600; line-height: ${MARK_MM}mm; text-align: center; text-indent: 0; vertical-align: .3mm; font-variant-numeric: tabular-nums;
    -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  ${S} .nb { white-space: nowrap; }
  ${S} .foot { margin-top: ${GAPS.line}; font-size: ${TYPE.fine}; }`;

/** A printed sheet (notes-pages.ts): a whole page, its margins as padding (--sheet-w, --sheet-h, --sheet-pad), a running head from page 2, two columns, and a foot.
  A block cut between columns drops its top space where it goes on and its rule where it stops. On screen a shadow outlines the page, never a border. */
const SHEETS = `
.paged .sheet { box-sizing: border-box; display: flex; flex-direction: column; width: var(--sheet-w); height: var(--sheet-h); padding: var(--sheet-pad); background: var(--paper); }
.paged .band, .paged .sheet-head, .paged .sheet-foot { flex: none; }
.paged .cols { flex: 1 1 auto; min-height: 0; display: grid; grid-template-rows: minmax(0, 1fr); }
.full.paged .cols { grid-template-columns: 1fr 1fr; column-gap: ${GAP}mm; }
.full.paged .cols.lone { grid-template-columns: 1fr; } .full.paged .cols.lone > .col:empty { display: none; } .full.paged .cols.lone figure.pic { margin-inline: auto; }
.paged .col { min-width: 0; min-height: 0; overflow: hidden; }
/* a figure or chart set narrower than its column keeps its caption as wide as the column, never its own 30 to 45 mm (17 Dec, kind L), from the picture's edge */
.full.paged .cols:not(.lone) .col figure:is(.fig:not(.group), .pic) > :is(.fig-key, .pic-cap) { width: var(--colw, auto); max-width: none; box-sizing: border-box; }
.paged .sheet-head, .paged .sheet-foot { display: flex; justify-content: space-between; gap: 4mm; font-size: ${TYPE.label}; line-height: 1.3; color: var(--ink-3); }
/* the running head as the approved samples set it (14 Dec): the notes' name and the talk's title in small spaced capitals at the left, the part of the talk at the right
   in the accent, over a hairline */
.paged .sheet-head { margin: 0 0 ${GAPS.half}; padding-bottom: ${GAPS.half}; border-bottom: .5pt solid var(--rule);
  font-size: ${TYPE.label}; font-weight: 500; letter-spacing: .16em; text-transform: uppercase; }
/* the foot stays at the foot of the page when the sheet ends on balanced columns, which are shorter than the room (run8 proof, 13 Dec: the folio rode up under them); no rule over it */
.paged .sheet-foot { align-items: baseline; margin: auto 0 0; padding-top: 1.2mm; } .paged .sheet > :nth-last-child(2) { margin-bottom: 1.8mm; }
.paged .sheet-head span, .paged .sheet-foot span { white-space: nowrap; }
.paged .sheet-head span:first-child { overflow: hidden; text-overflow: ellipsis; }
/* the notes' colophon (what the numbers and figures are) over the copyright line of the last sheet, on a line of its own (notes-pages.ts) */
.paged .sheet-foot { flex-wrap: wrap; row-gap: .8mm; }
/* (the colophon: what the numbers and figures are, in a line of its own over a hairline, as a book's last page closes, in a size that reads: 7 pt) */
.paged .sheet-foot .colophon { flex-basis: 100%; margin-bottom: 1.2mm; padding-top: 2mm; border-top: .5pt solid var(--rule); white-space: normal; font-size: ${TYPE.fine}; line-height: ${LEAD.fine}; }
/* (and set at the end of the last column when a sheet that held only the end of the review is taken back onto the one before it: notes-end.ts pullBack) */
.full.paged .col > .colophon { margin: 4mm 0 0; padding-top: 2mm; border-top: .5pt solid var(--rule); font-size: ${TYPE.fine}; line-height: ${LEAD.fine}; color: var(--ink-3); }
/* the folio as a magazine's: the page's number in ink, then the talk's title, at the outer corner (the left on an odd page, as the samples' spread opens, the right on an even one), the copyright
   line quiet at the other */
.paged .sheet-foot .n { font-size: ${TYPE.fine}; font-weight: 500; letter-spacing: .04em; font-variant-numeric: lining-nums tabular-nums; color: var(--ink-3); }
.paged .sheet-foot .n b { margin-right: 2.2mm; font-weight: 600; color: var(--ink); }
.paged .sheet:nth-child(odd) .sheet-foot { flex-direction: row-reverse; } .paged .sheet-foot > span:not(.n) { font-size: ${TYPE.micro}; }
.full.paged .slide.cont, .full.paged .check.cont { padding-top: 0; } .full.paged .slide.open { padding-bottom: 0; border-bottom: 0; }
/* every column starts at the same line: what heads a column (a block's piece, its heading, a paragraph that opens there) keeps no space above it, so the two columns' first lines are level
   (core 12 review, 17 Dec, kind J: a paragraph opening at a column's head kept its 4.7 mm gap between blocks, and the columns started 1 to 4.7 mm apart, tips-complete p3, circulation p6) */
.full.paged .col > :first-child, .full.paged .col > :first-child > :first-child, .full.paged .col > :first-child > :first-child > :first-child { margin-top: 0; padding-top: 0; }
.full.paged .col > .slide:first-child > .screen.cont:first-child { margin-top: 0; }
/* (a head-of-column block that lost its space above loses its rule too, or the rule sits on its label; and the words that follow a contents list keep a space from it) */
.full.paged .col > :is(.rail, .aims, .ask):first-child, .full.paged .col > :first-child > :is(.ask, .case):first-child,
.full.paged .col > :first-child > :first-child > :is(.ask, .case):first-child { border-top: 0; }
.full.paged .col > .rail + .slide.cont { margin-top: 4mm; }
.full.paged .pic + .pic { margin-top: 1.6mm; } .full.paged .check ol + ol { margin-top: 0; } .full.paged .say.cont, .full.paged .slide .say.cont { margin-top: 0; }
.full.paged .line-say.cont { margin-top: 0; }
/* one fixed gap after every caption (design lead, 15 Dec): whatever follows a figure or a chart in its column starts CAPTION_GAP_MM under the caption,
   and so does a block that goes on under it (its first child's margin collapses into the gap); never a plate's own figure, whose words stand beside it */
.full.paged .slide :is(figure.fig, figure.pic):not(.plate-body > *) + *,
.full.paged .slide :is(.top, .screen):has(> :is(figure.fig, figure.pic):last-child) + *,
.full.paged .col > .slide:has(> :is(figure.fig, figure.pic):last-child) + .cont,
.full.paged .col > .slide:has(> :is(.top, .screen):last-child > :is(figure.fig, figure.pic):last-child) + .cont { margin-top: ${CAPTION_GAP_MM}mm; }
${paper('.full.paged')}
/* a block with a figure opens like a journal's feature page (notes-wrap.ts, docs/approved/notes-wrap.md): kicker and title across, the figure at the left (figures/wrap.ts),
   the key line and background down its right, one float a band of its height, so each line stops where the figure does */
.paged .plate-band, .paged .wide-band { flex: none; } .paged .cols + .plate-band { margin-top: 1.6mm; }
/* page 1's objectives and running order under the first figure (notes-pages.ts under; his pick, 13 Dec, "Figure first"), or at the head of a column when the sheet has no room for them there */
/* (the running order beside them in the band, at its right, when it found no room beside the opening figure: notes-pages.ts plateStep) */
.paged .plate-band { display: grid; grid-template-columns: minmax(0, 1fr) auto; } .paged .plate-band > :not(.plan, .rail) { grid-column: 1 / -1; }
.paged .plate-band > .plan { margin-top: 3mm; } .paged .col .plan { margin-top: 0; }
.full.paged .plate-band > .rail { margin-top: 3mm; padding: 4mm 0 0 7mm; border-top-color: var(--ink); }
/* (a block set as a plate opens one line under what is above it, as every block does, and so one fixed gap under a caption above it, L2) */
.full.paged .plate { padding-top: ${GAPS.line}; }
.full.paged .plate-body { position: relative; z-index: 0; display: flow-root; min-height: var(--fh); margin: ${PLATE_GAP_MM / 2}mm 0 ${PLATE_GAP_MM / 2}mm; }
.full.paged .plate .fig { position: absolute; z-index: -1; left: 0; top: 0; width: var(--fw); max-width: none; margin: 0; }
/* a caption set across the plate's foot (notes-pages.ts Try.capAcross): a row of its own, the plate's width */
.full.paged .plate .fig.cap-row { position: static; z-index: auto; width: auto; }
.full.paged .plate-text > .fig.cap-row { margin-top: ${GAPS.half}; }
.full.paged .plate-body + .fig.cap-row { margin-bottom: ${PLATE_GAP_MM / 2}mm; }
/* a caption set wider than its small figure (notes-wrap.ts CAP_MIN_MM): --cw wide, under the picture and past its edge (the words keep a step round it) */
.full.paged .plate-body[data-cw] .fig > :not(.fig-pic) { width: var(--cw); }
.full.paged .plate.at-r .plate-body[data-cw] .fig > :not(.fig-pic) { margin-left: calc(var(--fw) - var(--cw)); }
/* (each float carries its own box as its shape: Chromium then sets a line beside the floats it meets; with plain floats, a narrow float under a wide one and over two wider ones lent its
   lines the middle one's width, 14 Dec. A print that ignores shapes, Safari's, wraps the same boxes) */
.full.paged .plate-sp { float: left; clear: left; shape-outside: inset(0); }
/* a plate set at the right of the page (every other plate, notes-pages.ts: the figures alternate sides as a magazine's do): the figure at the right, its floats at the right,
   the words down its left */
.full.paged .plate.at-r .fig { left: auto; right: 0; } .full.paged .plate.at-r .plate-text > .pic { margin-left: 0; }
/* a figure that bleeds (notes-wrap.ts bleedOf): its box runs --bl past the type area at its outer side, into the margin and, where it draws nothing there, off the paper */
.full.paged .plate-body[data-bleed] .fig { left: calc(0mm - var(--bl)); }
.full.paged .plate.at-r .plate-body[data-bleed] .fig { left: auto; right: calc(0mm - var(--bl)); }
/* ...but only its picture: its caption, key and legend are text, and text keeps the type area (the safe margin), so they are set in from the bled side by what the picture runs past it */
.full.paged .plate-body[data-bleed] .fig > :not(.fig-pic) { margin-left: var(--bl); }
.full.paged .plate.at-r .plate-body[data-bleed] .fig > :not(.fig-pic) { margin-left: 0; margin-right: var(--bl); }
/* a column figure that bleeds into its outer margin (notes-wrap.ts COLUMN_BLEED_MM): only its picture runs past the column, caption stays inside */
.full.paged .col figure.fig[data-bleed-side="l"] > .fig-pic { width: auto; margin-left: calc(0mm - var(--bl)); }
.full.paged .col figure.fig[data-bleed-side="r"] > .fig-pic { width: auto; margin-right: calc(0mm - var(--bl)); }
/* a standalone centered plate grown symmetrically into both margins: drawing reaches the paper edge, caption and labels stay inside the safe margin */
.full.paged .plate-body[data-bleed-both] .fig { left: calc(0mm - var(--bl-s)); right: auto; }
.full.paged .plate-body[data-bleed-both] .fig > :not(.fig-pic) { margin-left: var(--bl-s); margin-right: var(--bl-s); }
/* a group of panels with no words beside it, in the middle of the measure */
.full.paged .plate.at-c .fig { left: var(--fx); right: auto; }
.full.paged .plate-sp.r { float: right; clear: right; }
/* the key line across under the title, never round the figure (notes critique 13 Dec, rec 2) */
.full.paged .plate-head .line-say { margin: 3mm 0 0; }
.full.paged .plate-text .say { margin-top: 0; }
.full.paged .plate-text .ask { margin-top: 3mm; }
/* beside the figure the opening letter is a raised initial, not a drop: a float there cannot rise above the floats that trace the figure, so a drop cap sent the whole paragraph under the figure
   (13 Dec Chromium run: the words beside the first figure were gone) */
.full.paged .plate-text .say:not(.cont) > p.lead:first-child::first-letter { float: none; margin: 0 .4mm 0 0; font-size: 21pt; line-height: 1; }
/* a real initial three lines deep beside the figure (notes critique 13 Dec, rec 7): the first three lines' floats are widened by its letter's room (notes-wrap.ts fill, dcRoom) and the letter is set
   at the first line's start over them, drawn by the plate, its own letter in the words taken out of the line */
.full.paged .plate-body[data-dc] .plate-text .say:not(.cont) > p.lead:first-child::first-letter { font-size: 0; margin: 0; }
.full.paged .plate-body[data-dc]::before { content: attr(data-dc); position: absolute; left: var(--dc-x); top: ${DC_TOP_MM}mm; font-family: ${DISPLAY_STACK};
  font-size: ${DC_PT}pt; line-height: ${DC_BOX_PT}pt;
  font-weight: 600; font-variation-settings: 'opsz' 72; color: var(--ink); }
/* what is on screen, a question and the chart, when they fit beside the figure: boxes of their own beside the floats; --col, a column's width, is set by notes-pages.ts
   (its words run round the figure's outline as the background's do; set as one box it found no room beside the outline's steps and the plate printed empty) */
.full.paged .plate-text > :is(.pic, .ask) { display: flow-root; }
/* (the first box beside the figure opens at the figure's top: a margin on it collapsed through the words' box and set the box and every float tracing the figure that much lower, so a
   case or a question that opened the words ran the plate past its figure and waited for the columns, the paper beside the figure blank (hvpg 8, 15 Dec: 17 px)) */
.full.paged .plate-text > .plate-sp + :not(.plate-sp) { margin-top: 0; }
/* (a case's rules stand beside the figure, never across it: the case is a box of its own beside the floats) */
.full.paged .plate-text .screen .case { display: flow-root; }
/* (a chart beside a figure takes the measure the figure leaves it, up to a column's width and down to four fifths of one, as the samples set the gut-to-heart chart beside its figure, 14 Dec) */
.full.paged .plate-text > .pic { width: auto; min-width: calc(var(--col) * ${CHART_SHARE}); max-width: var(--col); margin-left: auto; }
/* the words set as a journal sets them: hyphenated, a paragraph told by its indent, not a gap; breaks only where the page put a soft hyphen (notes-type.ts softHyphens),
   because the browser's dictionary split "rec-ommendation" */
.full.paged :is(.say, .ask) { -webkit-hyphens: manual; hyphens: manual; text-wrap: pretty; }
/* (a break leaves three letters before it and four after, in words of seven or more, so no line starts on a stub like "sis";
   no more than two lines in a row end in one: rec 12; ragged right, never justified) */
.full.paged :is(.say, .ask) { hyphenate-limit-chars: 7 3 4; -webkit-hyphenate-limit-before: 3; -webkit-hyphenate-limit-after: 4; -webkit-hyphenate-limit-lines: 2; }
/* (a head of any kind, a key line, a question and the section line over a later question are never hyphenated, and their lines are balanced, so none ends on a word alone: rec 12; one list, HEADS,
   for every kind of head, since the review's questions and its "Section N" lines stood outside it and left a last line of one word on 216 questions and 462 section lines, 15 Dec) */
.full.paged :is(${HEADS}, .aims li) { -webkit-hyphens: manual; hyphens: manual; text-wrap: balance; }
/* (every other block of words: no lone short word on a paragraph's last line, wherever the block stands: the aims, a list's items, a review question's answer, a caption) */
.full.paged :is(p, li, dd, td, th, .fig-key .fk-name) { text-wrap: pretty; }
.full.paged :is(h1, h2, .ask .q, .check .q) { text-wrap: balance; }
/* (a key line is set as the standfirst is: never hyphenated, each line taking every word that fits, the last the short one; balancing pulled all its lines in from the right and left a strip
   of paper blank beside a key line in a column, HVPG 2, Circulation 3, owner, 15 Dec: "wtf this empty space") */
.full.paged :is(.line-say, .line-say p) { -webkit-hyphens: manual; hyphens: manual; text-wrap: wrap; }
.full.paged .say p + p, .full.paged .say + .say:not(.cont) p:first-child { margin-top: 0; text-indent: 1.2em; } .full.paged .slide .say + .say { margin-top: 0; }
/* the magazine pass (13 Dec review, /mnt/project-files/notes-magazine-13dec/recs.md; the samples he approved, 14 Dec): one accent ink, used on purpose (the part of the talk in the running head,
   the kicker, the section number, a figure's number, the Q, the numbers of the outline and the aims), the readings are stat rows, the article ends on a small mark */
.paged .sheet-head .part { font-weight: 600; color: var(--accent); }
/* the running order, "In this chapter", after the opening block's words (notes-pages.ts: beside its figure where it fits): its numbers in the accent */
.full.paged .rail { display: flow-root; margin-top: 5mm; padding-top: 3mm; border-top: .5pt solid var(--rule); }
.full.paged :is(.rail, .aims, .check) ol { list-style: none; margin: 0; padding: 0; }
.full.paged .rail li { display: grid; grid-template-columns: 5.5mm minmax(0, 1fr) auto; column-gap: 2mm; font-size: ${TYPE.small}; line-height: ${LEAD.small}; font-weight: 500; color: var(--ink); }
/* (the page each line starts on, at the right in figures that keep their width: filled by notes-end.ts once the sheets are laid) */
.full.paged .rail .pg { min-width: 4mm; text-align: right; font-weight: 600; font-variant-numeric: tabular-nums; color: var(--ink-3); }
.full.paged .rail li::before, .full.paged .aims li::before, .full.paged .check li::before { font-weight: 600; color: var(--accent); font-variant-numeric: tabular-nums; }
.full.paged :is(.rail, .aims, .check) li::before { content: attr(data-n); }
/* what the room will be able to do: a band across the page under the opening figure, after an ink rule, in three columns with large hanging numbers (one column beside a figure or in a column) */
.full.paged .aims { display: block; padding: 4mm 0 0; border-top: .5pt solid var(--ink); border-bottom: 0; }
.full.paged .aims ol { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 2mm 7mm; font-family: ${BODY.stack}; font-variation-settings: ${BODY.axes}; font-size: ${BODY.size};
  line-height: 12.6pt; }
/* (the objectives stand in columns by their count: one, two, three, then two for four, so no row is left with one stranded: B7, 14 Dec 2026) */
.full.paged .aims ol[data-count="1"] { grid-template-columns: minmax(0, 1fr); }
.full.paged .aims ol:is([data-count="2"], [data-count="4"]) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.full.paged :is(.col, .plate-text) .aims ol { grid-template-columns: minmax(0, 1fr); }
.full.paged .plate-text > .aims { display: flow-root; margin-top: 4mm; }
.full.paged .plate-text > .aims.aims-side { margin: 0 0 3mm; padding-top: 2mm; }
.full.paged .aims.aims-side li { padding-left: 5mm; }
.full.paged .aims.aims-side li::before { font-size: 10pt; top: 0; }
.full.paged .aims li { position: relative; margin: 0; padding-left: 7mm; }
.full.paged .aims li::before { position: absolute; left: 0; top: -.4mm; font-family: Inter, system-ui, sans-serif; font-size: 15pt; line-height: 1; }
/* the readings as aligned rows: the name in small spaced capitals at the left, the number large with its unit small after it, where it started at the right (notes-readouts.ts READOUT_CSS) */
${READOUT_CSS}
/* a question to the room: its Q at the left in the accent, in place of the label */
.full.paged .ask { position: relative; padding-left: 5mm; }
.full.paged .ask .lbl { display: none; }
.full.paged .ask::before { content: 'Q'; position: absolute; left: 0; top: 2.6mm; font-size: 10pt; line-height: 12pt; font-weight: 600; color: var(--accent); }
.full.paged .ask.cont { padding-top: 0; margin-top: 0; }
.full.paged .ask.cont::before { content: none; }
.full.paged .ask.cont .a { margin-top: 0; }
/* the end of the chapter, set as a textbook sets its review (owner, 14 Dec): the question in semibold sans, its answer under it in the reading face, the number large in the accent,
   one type size in every talk (owner, 18 Dec); --g is the air between questions, the only thing fitEnd and pullBack move. */
.full.paged { --g: 1; }
/* (never less than one fixed gap over the review, which may follow a caption, L2) */
.full.paged .check { padding-top: max(${CAPTION_GAP_MM}mm, 4.4mm); }
.full.paged .check h2 { font-size: 20pt; }
.full.paged .check li { position: relative; margin-top: 0; padding: calc(var(--g) * 3.2mm) 0 calc(var(--g) * 3mm) 8.6mm; border-top: .5pt solid var(--rule); }
.full.paged .check .qhead li, .full.paged .col > .check > ol:first-child > li { border-top: 0; padding-top: 1.6mm; }
.full.paged .check .qhead { margin-bottom: 0; }
/* a question's answer that goes on after a column's break (notes-pages.ts split): no number, no rule, no air over it */
.full.paged .col > .check > ol > li.cont, .full.paged .check li.cont { border-top: 0; padding-top: 0; } .full.paged .check li.cont::before { content: none; }
.full.paged .check li.cont .a { margin-top: 0; }
.full.paged .check li::before { position: absolute; left: 0; top: calc(var(--g) * 3.1mm); font-size: 12.5pt; line-height: 1; }
.full.paged .check .qhead li::before, .full.paged .col > .check > ol:first-child > li::before { top: 1.5mm; }
.full.paged .check .q { margin: 0; font-size: 9.8pt; line-height: 13pt;
  font-weight: 600; letter-spacing: -.003em; color: var(--ink); }
.full.paged .check .a { margin: 1.3mm 0 0; font-family: ${BODY.stack}; font-variation-settings: ${BODY.axes};
  font-size: ${BODY.size}; line-height: ${BODY.line};
  letter-spacing: .003em; color: var(--ink-2); }
/* (the section a later question is from, a small line of capitals over it: the number stands level with the question) */
/* (micro, the scale's smallest step; headings audit, his pick 15 Dec) */
.full.paged .later .from { display: block; margin: 0 0 .7mm; font-size: ${TYPE.micro}; line-height: 8pt; font-weight: 600;
  letter-spacing: .14em; text-transform: uppercase; color: var(--ink-3); }
.full.paged .later li::before { top: calc(var(--g) * 3.1mm + 2.3mm); }
.full.paged .later .qhead li::before, .full.paged .col > .later > ol:first-child > li::before { top: 3.8mm; }
/* the end mark: a small mark in the accent after the article's last word, its corners rounded */
.full.paged .say p.fin::after { content: ''; display: inline-block; width: 1.7mm; height: 1.7mm; margin-left: 1.4mm; border-radius: .5mm; background: var(--accent);
  -webkit-print-color-adjust: exact; print-color-adjust: exact; }
@media screen {
  body.sheets main { max-width: none; }
  /* (on the element that holds --sheet-fit, sheetFit: set on #full, a rule on body read it unset and never scaled, so a phone showed the page cut off at its right edge, 1 Dec) */
  .sheets .full.paged { zoom: var(--sheet-fit, 1); }
  /* (the sheets lie on a quiet ground, so the room between two reads as the gap between two pages, never as a blank band in a page: 14 Dec, his iPhone, Sites 3) */
  body.sheets { background: color-mix(in oklab, var(--rule), var(--paper)); }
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
.eqs { margin: 14px 0 0; text-align: center; }
.eq { font: ${EQ_WEIGHT} 15px/1.4 'STIX Two Math', 'Cambria Math', ${DISPLAY_STACK}; color: var(--ink); } .eq sub { font-size: .72em; line-height: 0; }
.screen .rd { color: var(--ink-3); font-size: 12.5px; } .screen .rd b { color: var(--ink-2); }
/* the slide's figure as the room saw it, drawn by the app on this device with its own names as text (deck/figures, owner 13 Dec 2026), under the key line; its lens key under it */
.fig .fig-pic { overflow: hidden; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.fig-key { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 6px 0 0; font-size: 11.5px; line-height: 1.3; color: var(--ink-3); font-variant-numeric: tabular-nums; }
.fig-key .fk-name { color: var(--ink-2); font-weight: 400; } .fig-key .fk-title { color: var(--ink); font-weight: 600; }
.fig-key .fk-bar { display: inline-block; width: 84px; height: 6px; border-radius: 3px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.fig-key .fk-dot { display: inline-block; width: 8px; height: 8px; border-radius: 4px; margin-right: 3px; vertical-align: -1px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
/* the slide's own chart, as its card draws it (owner, 1 Dec: "I love the charts and figures in notes"), under the On screen panel */
.fig, .pic { margin: 14px 0 0; max-width: 340px; } .fig svg, .pic svg { display: block; width: 100%; height: auto; }
.pic svg + svg, .pic .pic-one + :is(.pic-one, .pic-last) { margin-top: 10px; } .pic-name { margin: 0 0 4px; font-weight: 600; }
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

