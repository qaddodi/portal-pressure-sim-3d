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
import { cropGroup } from './figures/group-crop.ts';
import { curlyQuotes } from './notes-quotes.ts';
import type { Deck, Slide, EqPart } from '../../decks/schema.ts';
import { parseLine, type Piece } from '../text/line.ts';
import { reading, lineText } from './line-text.ts';
import { outlineOf, OBJECTIVES_HEAD } from '../../decks/outline.ts';
import { sameAsk, sameQuestion } from './same-question.ts';
import { freshReadout } from './notes-end.ts';
import { paperRemainders, paperAbdomen, paperDayZero } from './notes-remainder.ts';
import { CHECK_TITLE } from '../../decks/check.ts';
import { caseOf } from '../../decks/schema.ts';
import { slideFps, type Fp } from '../talk/slide-states.ts';
import { plainText, APPROXIMATE, TENTHS_PAIR } from '../text/tokens.ts';
import { download } from './download.ts';
import { sayOf } from '../../decks/say/index.ts';
import { textbookDeck, withoutFigureWords } from '../../decks/say/textbook.ts';
import { ASKED } from '../../decks/say/asked.ts';
import { samePicture } from '../charts/svg.ts';
import { readoutsOf, readoutsHTML, chartText, labelsOf } from './notes-readouts.ts';
import { labsHTML, TABLE_SLOT } from './notes-labs.ts';
import { trialsTableHTML } from './notes-trials.ts';
import { summaryTableHTML } from './notes-table.ts';
import { panelReadings } from './figures/panel-readings.ts';
import { takeStepMonitors } from './figures/proc-steps.ts';
import {
  FIG_MAX, colsOf, gridOf, legendOf as panelLegend, lensesOf, panelLetter, panelsOf, readArtery, readDrawnLens, readOther, readPanel, readView,
  svgAspect, withOther, type ArteryShown, type OtherCase
} from './figures/group.ts';
import { notesOf, blocksOf, minuteAt, splitSources, sectionOf, NOTE_WORDS as NW, type NoteBlock } from './notes-model.ts';
import { titleStep } from './notes-title.ts';
import { MARGINS, PAPER, pageCSS, onIOS, sheetBox, paginate, paginateIn, type Box, type LayWatch, type SheetsOf } from './notes-pages.ts';
import { layWatch } from './notes-lay-watch.ts';
import { clock } from '../../clock/frame.ts';
import { glueDom } from './notes-type.ts';
import { AUTHOR } from '../shell/words.ts';
import { readMetric } from '../layout-snap.ts';
import { displayLoad } from '../type-faces.ts';
import { fileSlug } from '../text/slug.ts';
import { ownFigure, STAIN_LENS } from './figures/states.ts';
import { TRI_HEX, WALL_TISSUE_HEX } from '../../scene/lobule/trichrome.ts';
import { foldInstruments, foldedOf, noteOfSvg, panelNote } from './figures/pair-alike.ts';
import { withInstruments } from './figures/instrument-merge.ts';
import { withoutBlankFigures, withoutFlatReadings } from './figures/fit.ts';
import { keyModel, lensColours, KEY_LENSES } from '../../scene/labels/key.ts';
import { captionFromLabel, tidyName } from './figures/chart-caption.ts';
import { settingOf } from './figures/setting.ts';
import { SWATCH_WORDS, arteryKey, chartSubject, isCloseShot, legendOf, midSentence, namesOf } from './figures/legend.ts';
import type { LensId } from '../../scene/lenses/model.ts';
import { sexAt } from '../../decks/case-sex.ts';
import { CSS, SIDE, fontFaces } from './handout-css.ts';

/** The page's side padding on screen, in px, and the room a scaled sheet keeps from the screen's edge besides it (sheetFit). */
const FIT_ROOM = 8;

const esc = (t: unknown) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);
export { lineText, blocksOf, minuteAt, splitSources, CSS };
export const slug = (t: string): string => fileSlug(t, 60, 'notes');

/** The same line as HTML, with the readings and the bold words in bold, as the card sets them. */
function lineHTML(line: string, fp: Fp | null, fpAt: (id: string) => Fp | null): string {
  // (a figure's marker keeps the stop after it on its line: "capillaries 1," never ends a line with the disc and starts the next with the comma, 13 Dec run6)
  return markersHTML(line, fp, fpAt).replace(/(<span class="mk">\d+<\/span>)([,.;:)])/g, '<span class="nb">$1$2</span>');
}
function markersHTML(line: string, fp: Fp | null, fpAt: (id: string) => Fp | null): string {
  let before = '';
  const pieces = parseLine(line), pair = TENTHS_PAIR.every((k) => pieces.some((p) => p.t === 'value' && p.key === k));
  return pieces.map((p: Piece) => {
    const said = before;
    before += p.t === 'value' || p.t === 'step' ? ' 0' : p.t === 'term' ? p.label : p.text;
    switch (p.t) {
      case 'value': return `<b class="n">${esc(reading(p.key, p.at, p.decimals === 0 || APPROXIMATE.test(said), fp, fpAt, !!p.mean, 'paper', pair && TENTHS_PAIR.includes(p.key)))}</b>`;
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
  }).join(' ').replace(/Δ (?=[A-Z])/g, 'Δ');
}

type At = (id: string) => Fp | null;

/** The scale a screen shows a sheet at (`--sheet-fit` on #full, whose zoom reads it): the whole sheet, at 96 px an inch, within the screen's width less the page's side padding
 *  and a little room; never above 1. Paper ignores it (@media screen). */
/** The width a sheet is fitted to: the narrowest the page reports of its layout width, its window and (a phone or tablet, `held` > 0) its screen as it is held; 0 is not reported. */
export const screenWidth = (own: number, inner: number, held: number): number => Math.min(...[own, inner, held].filter((x) => x > 0), Infinity);
export const sheetFit = (screenW: number, box: Box): number => Math.min(1, (screenW - 2 * SIDE - FIT_ROOM) / ((box.w * 96) / 25.4));

/** The readings a line prints at its own slide (`{hvpg}`, `{pv:0}`; not `{hvpg@other}`, another slide's). */
const readingsIn = (line: string | undefined): string[] =>
  line ? parseLine(line).flatMap((p: Piece) => (p.t === 'value' && !p.at ? [p.key] : [])) : [];

/** "On screen": the rest of what the room sees on the slide's cards, in their order (the case card, then each card's line but the first, which is the block's key line: keyHTML),
 *  with the readings of the moment that no line already prints. Each line prints once on the page (owner, 1 Dec 2026: "NO repetitions. At all.") */
function screenHTML(
  parts: Slide[], fps: (Fp | null)[], fpAt: At, before: Fp | null = null, others = '', labels: readonly string[] = [],
  asks: readonly [string, string][] = [], held: { last: string[]; labs?: Set<string>; eqs?: Set<string> } | null = null, deck: Deck | null = null, tables?: { n: number },
): string {
  const rows: string[] = [];
  const c = caseOf(parts[0]!);
  // (a question the notes answer, here under the slide or in the review at the end, is not printed as a lone line first: it was printed twice, and once without its answer)
  const asked = (t: string): boolean => asks.some(([q]) => sameQuestion(q, plainText(t, fps[0] ?? null, fpAt, 'paper')));
  // (a question slide's prompt, when the block asks its own question with the answer, is that question in other words: the notes ask it once)
  const shown = [c && !asked(c.text) && !(c.kicker !== 'Case' && asks.length) ? c.text : '', parts[0]!.caseQ && !asked(parts[0]!.caseQ) ? parts[0]!.caseQ : ''].filter(Boolean);
  // (its kicker, "Case", "Question" or "Your turn", is set by the print style from data-kick, so the words of the case stay its words alone)
  const kick = c && shown[0] === c.text ? c.kicker : 'Case';
  if (shown.length) rows.push(`<p class="case" data-kick="${esc(kick)}">${shown.map((t) => esc(plainText(t, fps[0] ?? null, fpAt, 'paper'))).join(' ')}</p>`);
  // (each card's own line is the block's key line, keyHTML; a card's caveat stays with the panel)
  // (a caveat is printed once in the notes, with its first card: Treatment's "Terlipressin and octreotide show their peak effect…" stood under two cards in a row; `held.labs` is the page's record)
  const cavSeen = held?.labs ?? new Set<string>();
  parts.forEach((s, i) => {
    if (!s.caveat || cavSeen.has(`caveat:${s.caveat}`)) return;
    cavSeen.add(`caveat:${s.caveat}`);
    rows.push(`<p>${lineHTML(s.caveat, fps[i] ?? null, fpAt)}</p>`);
  });
  // (a reading in an earlier card's words is that card's moment: only the last card's own words stand for the tiles, which are the last card's)
  const last = parts.at(-1)!, said = new Set([...readingsIn(last.line), ...readingsIn(last.caveat)]);
  const key = keyHTML(parts, fps, fpAt);
  // (the readings the page already prints, in its words or on its chart with the unit, are not said again)
  const printed = `${(key + rows.join('')).replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ')} ${others}`;
  const rd = readoutsOf(last, fps[parts.length - 1] ?? null, before, (id) => fpAt(id), said, printed, labels, parts.some((p) => !!p.vignette)), t = readoutsHTML(held ? freshReadout(held, rd) : rd);
  // (the same readings as the block before printed, the model not having moved between two slides: they print once, with the first)
  if (t) rows.push(t);
  // (the test cards' laboratory readings, ruled as a textbook's lab table: notes-labs.ts)
  // (the case's sex sets a reference that differs by sex, the hemoglobin's: decks/case-sex.ts)
  const sex = deck ? sexAt(deck.slides, last) : null;
  const labs = labsHTML(last, fps[parts.length - 1] ?? null, said, (key + rows.join('')).replace(/<[^>]+>/g, '').replace(/\s/g, ' '), sex);
  // (a lab table the notes printed before, the same readings word for word, is not printed again: carvedilol and ncph printed one twice in a row, ruling A9)
  // (a lab table is a table like the others: it takes the talk's next number as it prints)
  if (labs && !held?.labs?.has(labs)) { rows.push(labs.replace(TABLE_SLOT, String(tables ? ++tables.n : 1))); held?.labs?.add(labs); }
  return rows.length ? `<div class="screen">${rows.join('')}</div>` : '';
}

/** The block's equations, part of its top, centred across the measure right under the key line (docs/approved/equation-centred.md, his "when we have equations we should center them").
 *  Inside what is on screen, an equation went where its case went: beside a figure, or under it at a column's head, left-set (Sites 2, HVPG 4, 8 and 9, 14 Dec). Each once. */
function eqsHTML(parts: readonly Slide[], seen?: Set<string>): string {
  // (an equation the notes printed in an earlier block of the talk is not printed again: HVPG p7 printed PPG = P portal vein − P IVC under heads 11 and 12, 16 Dec; `seen` is the talk's record)
  const eqs = [...new Set(parts.filter((s) => s.eq?.length).map((s) => eqHTML(s.eq!)))].filter((e) => !seen?.has(e));
  for (const e of eqs) seen?.add(e);
  return eqs.length ? `<div class="eqs">${eqs.map((e) => `<p class="eq">${e}</p>`).join('')}</div>` : '';
}

/** The block's key line, under its title: the slide's own line, as its card sets it, with its readings. One source for the slide's statement: the speaker's say line, which
 *  told the same in spoken words, is the Presenter view's and not the learner's (1 Dec 2026: the page printed the say line, the card and the background, three tellings of one fact). */
const keyHTML = (parts: Slide[], fps: (Fp | null)[], fpAt: At): string => parts
  // (a slide cut into cards carries each card's line; a line two cards share prints once: the second card's line was set among the words of the On screen panel, in no key type, B6, 14 Dec 2026)
  .filter((s, i) => s.line && !parts.slice(0, i).some((p) => p.line === s.line))
  .map((s) => `<p>${lineHTML(s.line!, fps[parts.indexOf(s)] ?? null, fpAt)}</p>`).join('');

/** The pictures a block prints, each with the slide it stands on: a chart a part's card draws again is the one chart (told by its head and its case's name). */
function picturesOf(parts: readonly Slide[], charts: ReadonlyMap<string, readonly string[]>): { svgs: string[]; owners: Slide[] } {
  const seen = new Set<string>(), svgs: string[] = [], told = new Set<string>(), owners: Slide[] = [];
  for (const part of parts) {
    // (a chart a part's card draws again, the same course at the slide that follows it, is the one chart: told by its head and its case's name, so the later part's copy, which starts from the
    // state its slide begins in and so joins its first dot to the course with a vertical stroke, never prints: Carvedilol 5 to 6, 14 Dec)
    const now = new Set<string>();
    for (const svg of charts.get(part.id) ?? []) {
      const k = samePicture(svg), t = chartHead(svg);
      if (seen.has(k) || told.has(t)) continue;
      seen.add(k); now.add(t); svgs.push(svg); owners.push(part);
    }
    for (const t of now) told.add(t);
  }
  return { svgs, owners };
}

/** The slide's own chart pictures (notes-charts.ts), under the On screen panel: a cut slide's parts carry the first part's card, so each picture prints once. A slide of several
 *  pictures (more than two: the six patients of a ladder) is `many`: its pictures flow on into the next column one by one, each kept whole, rather than holding the block's top together. */
function picturesHTML(parts: Slide[], charts: ReadonlyMap<string, readonly string[]> | undefined, no = 0,
  captions?: ReadonlyMap<string, string>): { html: string; many: boolean; named: boolean; table: boolean; count: number } {
  if (!charts) return { html: '', many: false, named: false, table: false, count: 0 };
  const { svgs, owners } = picturesOf(parts, charts);
  const many = svgs.length > 2;
  if (!svgs.length) return { html: '', many, named: false, table: false, count: 0 };
  // (a chart with no name of its own takes no number: a caption is never "Fig. 8." alone, notes critique 13 Dec, rec 5)
  // (a picture of one case among several, a ladder's six patients, carries the case's name over it, as the card names each cell: unnamed, the six read as one chart six times, the
  // owner's "Why is the 'where is the resistance' ladders not labeled?", 13 Dec evening)
  const one = (svg: string): string => {
    const nm = /^<svg [^>]*data-name="([^"]*)"/.exec(svg)?.[1];
    return nm ? `<div class="pic-one"><p class="pic-name">${nm}</p>${svg}</div>` : svg;
  };
  // (a chart is set to what it draws: its empty text slots are left out here, and notes-pages.ts trims its box to the drawing once it is laid, so no empty band stands under it)
  const shown = svgs.map((svg) => one(svg.replace(/<text\b[^>]*><\/text>/g, '')));
  // (pictures of different kinds are figures of their own: each with its number and the caption of what it is, in the order they print)
  const who = svgs.map((svg) => chartSubject(svg));
  if (picturesApart(svgs, who)) {
    let n = no, count = 0;
    const figs = svgs.map((svg, i) => {
      const name = captionOf(svg) || chartName(svg, who[i], owners[i]?.title ?? '');
      if (name) count++;
      const cap = name && no ? `<p class="pic-cap"><b class="fk-no">Fig. ${n++}</b><span class="fk-name">${name}</span></p>` : '';
      return `<figure class="pic">${shown[i]}${cap}</figure>`;
    });
    return { html: figs.join(''), many: false, named: count > 0, table: false, count };
  }
  // (the chart is a figure of the article too, numbered in the one sequence with the slide's figures, its number under it; a slide of many pictures keeps the number with its last
  // picture, so it never stands alone at the head of a column)
  const name = captions?.get(parts[0]!.id) ?? pictureCaption(svgs, who);
  // (a study's card, Who / Counted / Found / Limit, is a table of the study: it is "Table N", in the sequence of the tables, its number put in where the block is assembled)
  const table = svgs.length === 1 && isStudyCard(svgs[0]!);
  const cap = (table || no) && name ? `<p class="pic-cap"><b class="${table ? 'tk-no' : 'fk-no'}">${table ? `Table ${TABLE_SLOT}` : `Fig. ${no}`}</b><span class="fk-name">${name}</span></p>` : '';
  const body = many && cap ? `${shown.slice(0, -1).join('')}<div class="pic-last">${shown.at(-1)}${cap}</div>` : `${shown.join('')}${cap}`;
  // (an algorithm too wide for a column is set across both columns at its natural size: the page lays it in a band of its own, notes-pages.ts wideStep)
  const one1 = svgs.length === 1 ? /^<svg [^>]*data-wide="([\d.]+)"/.exec(svgs[0]!)?.[1] : undefined;
  // (a card of pictures that read side by side (the stent's tube and its pressure profile, data-row) is one wide figure: its pictures in a row, at the widths they were drawn)
  const row = svgs.length === 2 && svgs.every((x) => /^<svg [^>]*data-row="1"/.test(x));
  const wide = one1 ?? (row ? String(svgs.reduce((a, x) => a + Number(/^<svg [^>]*width="([\d.]+)"/.exec(x)?.[1] ?? 0), 0)) : undefined);
  const html = `<figure class="pic${many ? ' many' : ''}${wide ? ' wide' : ''}${row ? ' row' : ''}"${wide ? ` style="--wide:${wide}"` : ''}>${body}</figure>`;
  return { html, many, named: !!name, table: table && !!name, count: name ? 1 : 0 };
}

/** A study's card: the trial's Who, Counted, Found and Limit (the history talk's eleven studies, the trials of the others), which the notes print as a table of the study. */
const isStudyCard = (svg: string): boolean => /aria-label="[^"]*\. Who: [^"]*\bCounted: [^"]*\bFound: /.test(svg);

/** An instrument's caption as the picture carries it (data-caption: what is plotted against what, in a textbook's words), set after the figure's number. */
function captionOf(svg: string): string {
  const c = /^<svg [^>]*data-caption="([^"]*)"/.exec(svg)?.[1];
  return c ? ` ${c.replace(/&quot;/g, '"').replace(/&amp;/g, '&')}` : '';
}

/** What a chart is, told apart from its numbers: the head of its sentence (the label before the colon) and the case it names, if any. */
const chartHead = (svg: string): string => `${(/aria-label="([^"]*)"/.exec(svg)?.[1] ?? '').split(':')[0]}|${/data-name="([^"]*)"/.exec(svg)?.[1] ?? ''}`;

/** A chart's name for its caption, as a journal's caption opens: the head of the picture's own sentence (its aria-label, from the card's build: "Pressure from gut to heart"), when that head
 *  carries no number (a number printed in a caption would be a second telling of the chart's own; the notes say each thing once) and is short; otherwise nothing, and the chart takes no number.
 *  A caption says for whom as well as what ("Pressure from gut to heart in portal vein thrombosis"; `who`: the case the picture names, or the patient of the slide it
 *  stands on, captionsOf): the label
 *  alone is the same words on every slide of the talk that draws the chart (Sites printed it seven times, 14 Dec 2026, audit item 2). */
export function chartName(svg: string, who = '', fallback = ''): string {
  const label = /^<svg [^>]*aria-label="([^"]*)"/.exec(svg)?.[1] ?? '';
  // (a span of time is not a reading: "over 180 days" names the chart; a year, a score ("B9") or a range of the axis names what is drawn, never what it reads)
  const clean = (h: string): boolean => !!h && h.length <= 90 && !/\d/.test(h.replace(/\b\d+\s*(?:days?|weeks?|months?|years?|hours?|s)\b/g, ''));
  // (a head that ends ", now" says the screen's moment, not the figure's: a caption never carries it)
  const colon = label.split(':')[0]!.trim().replace(/,\s*now$/i, '');
  const sentence = label.split(/;\s|\.\s|\.$/)[0]!.trim(), clause = label.split(/[,;]\s|\.\s|\.$/)[0]!.trim();
  const read = captionFromLabel(label);
  // (the head of a sentence with a colon is the colon's left; one without names itself by its first sentence or clause, "Acute variceal bleeding, the patient's path lit")
  const head = read || [colon, sentence, clause].map(tidyName).find(clean) || fallback;
  if (!head) return '';
  const of = who, h = head.replace(/[.,;\s]+$/, '');
  // (a head that already names the patient says it once)
  return ` ${of && !h.toLowerCase().includes(of.toLowerCase()) ? `${h[0]!.toUpperCase()}${h.slice(1)} in ${of}` : `${h[0]!.toUpperCase()}${h.slice(1)}`}.`;
}

/** The caption of a figure of charts, from the pictures it holds (audit items 2, 35, 14 Dec 2026): one picture, its own; two, each named by where it stands ("Top: Intestinal capillary. Bottom:
 *  Hepatic sinusoid.", "Left: ... Right: ..." for the pair that reads side by side), since a caption that names only the first leaves the second nameless; many of one
 *  kind (the ladder's six patients),
 *  the one chart for all of them. `who`: for each picture, whom it is of ('' for none). '' when the first picture has no name of its own (the figure takes no number). */
export function pictureCaption(svgs: readonly string[], who: readonly string[], fallback: readonly string[] = []): string {
  const row = svgs.length === 2 && svgs.every((x) => /^<svg [^>]*data-row="1"/.test(x));
  const each = svgs.map((svg, i) => captionOf(svg) || chartName(svg, who[i], fallback[i]));
  if (!each[0]) return '';
  const bare = (t: string): string => t.trim().replace(/\.$/, '');
  if (svgs.length === 1) return each[0];
  const texts = each.map(bare);
  if (new Set(texts).size === 1) return each[0];
  if (svgs.length === 2 && texts.every(Boolean)) {
    const [a, b] = row ? ['Left', 'Right'] : ['Top', 'Bottom'];
    // (both halves of a picture are of the same patient: the case is said once, "Both in cirrhosis", never twice in a caption)
    const both = /^(.+?) in ([^,.]+)$/.exec(texts[0]!), other = /^(.+?) in ([^,.]+)$/.exec(texts[1]!);
    if (both && other && both[2] === other[2]) return ` ${a}: ${both[1]}. ${b}: ${other[1]}. Both in ${both[2]}.`;
    return ` ${a}: ${texts[0]}. ${b}: ${texts[1]}.`;
  }
  // (a set of one chart drawn for several cases: one caption naming them all)
  const heads = svgs.map((svg) => chartHead(svg).split('|')[0]!);
  if (heads.every((x) => x === heads[0]) && who.every(Boolean) && new Set(who).size === who.length) {
    const h = bare(chartName(svgs[0]!, ''));
    const names = who.length <= 3 ? `${who.slice(0, -1).join(', ')}${who.length > 2 ? ',' : ''} and ${who.at(-1)}` : `${NUMBER_WORDS[who.length] ?? who.length} cases`;
    return h ? ` ${h} in ${names}.` : each[0];
  }
  // (pictures of different kinds: each has a figure and caption of its own, picturesHTML; the caption of the first alone stood under all three, so the endoscopy printed as "Liver
  // elastogram by transient elastography", notes review 17 Dec 2026, Stiffness Fig. 8. This sentence is only the block's one caption where a caller wants a single one)
  const said = each.filter((t, i) => !!t && each.findIndex((u) => bare(u) === bare(t)) === i);
  return said.length > 1 ? said.map((t) => ` ${bare(t)}.`).join('') : each[0];
}

/** A set of three or more pictures that are of different kinds (a spleen's elastogram, its stiffness bar and the scope), not one chart drawn for several cases: each is a figure of its own,
 *  with its own number and its own caption, so a caption is never under a picture it does not describe wherever the page's columns set the pictures (Stiffness Fig. 8, 17 Dec 2026). */
export function picturesApart(svgs: readonly string[], who: readonly string[]): boolean {
  if (svgs.length < 3) return false;
  const each = svgs.map((svg, i) => captionOf(svg) || chartName(svg, who[i]));
  const texts = each.map((t) => t.trim().replace(/\.$/, ''));
  if (!texts[0] || new Set(texts).size === 1) return false;
  const heads = svgs.map((svg) => chartHead(svg).split('|')[0]!);
  return !(heads.every((x) => x === heads[0]) && who.every(Boolean) && new Set(who).size === who.length);
}
const NUMBER_WORDS: Record<number, string> = { 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine' };

/** The slide's title as a sentence to close a caption with ("A short waist restricts flow at one point."): what the slide says of the picture, in its own words; nothing for a question. */
const titleSentence = (t: string): string => { const w = t.trim().replace(/\s*\([^)]*\)\s*$/, '').replace(/[.\s]+$/, ''); return !w || w.endsWith('?') || w.length > 100 ? '' : `${w}.`; };

/** The slide's own words that tell a caption from its twin: its title as a sentence, and a title that is a question as the question the picture is for (a kicker, the part of the talk's name, is a
 *  label and never a caption: "Spontaneous shunts.", "Treatment menu.", "Before pregnancy." stood after captions, 15 Dec 2026). */
const tellOf = (t: string): string => titleSentence(t);

/** The caption of each block's pictures, as the talk prints them (audit item 2, 14 Dec 2026: "No two captions in one talk may read the same").
 *  A caption says what is drawn, then for whom: the case the
 *  picture names itself (a ladder's cell) always; where the talk would print the same words twice, the patient of the slide it stands on (its level, or the cause its title names); and where
 *  they still read the same, the slide's own title as the sentence that tells them apart. Keyed by the block's first slide. */
export function captionsOf(blocks: readonly NoteBlock[], charts: ReadonlyMap<string, readonly string[]>): Map<string, string> {
  const rows = blocks.flatMap((b) => {
    const { svgs, owners } = picturesOf(b.parts, charts);
    return svgs.length ? [{ id: b.parts[0]!.id, svgs, owners, b }] : [];
  });
  // (a chart whose own sentence names nothing a caption can use takes the words of its slide: its title, else the part of the talk, so no chart prints without a number and a caption)
  const fb = (r: typeof rows[number]): string[] => r.owners.map((o) => titleSentence(o.title ?? '').replace(/\.$/, '') || (o.title ?? '').trim() || r.b.kicker || 'Chart');
  const stage0 = rows.map((r) => pictureCaption(r.svgs, r.svgs.map((svg) => chartSubject(svg)), fb(r)));
  const dup = (xs: readonly string[]): Set<string> => { const seen = new Set<string>(), twice = new Set<string>(); for (const x of xs) if (x) (seen.has(x) ? twice : seen).add(x); return twice; };
  const d0 = dup(stage0);
  const stage1 = rows.map((r, i) => (d0.has(stage0[i]!) ? pictureCaption(r.svgs, r.svgs.map((svg, k) => chartSubject(svg, r.owners[k])), fb(r)) : stage0[i]!));
  // (then the slide's own title, as a sentence; a question is no sentence, so the part of the talk it is in; and last the section it is in, which no other chart's caption can share)
  const told = (r: typeof rows[number], i: number, say: string): string => (say && !stage1[i]!.toLowerCase().includes(say.toLowerCase().replace(/[.]$/, '')) ? `${stage1[i]} ${say}` : '');
  const stage2 = rows.map((r, i) => told(r, i, tellOf(r.b.title)));
  const d1 = dup(stage1), d2 = dup(rows.map((_, i) => (d1.has(stage1[i]!) ? stage2[i] || stage1[i]! : '')));
  const named = rows.map((r, i) => {
    if (!d1.has(stage1[i]!)) return stage1[i]!;
    const c = stage2[i] || stage1[i]!;
    return d2.has(c) || !stage2[i] ? `${c} In section ${numText(r.b)}.` : c;
  });
  // (a caption that still reads as an earlier one's, its slide's title being a question, is told apart by its place, never by the slide's question: a talk's slide is not a reference on paper)
  const seen = new Map<string, number>();
  return new Map(rows.map((r, i) => {
    const k = (seen.get(named[i]!) ?? 0) + 1;
    seen.set(named[i]!, k);
    return [r.id, k === 1 ? named[i]! : `${named[i]!.replace(/\.$/, '')} (${ORDINALS[k] ?? `no. ${k}`} view).`];
  }));
}
const ORDINALS: Record<number, string> = { 2: 'second', 3: 'third', 4: 'fourth', 5: 'fifth', 6: 'sixth', 7: 'seventh', 8: 'eighth', 9: 'ninth' };

/** What a chart says, as the clauses of its own sentence ("Pressure from gut to heart", "Intestine 26", "HVPG 3.2"…), and the case it names, if any. */
const claimsOf = (svg: string): { head: string; name: string; says: Set<string> } => {
  const label = /aria-label="([^"]*)"/.exec(svg)?.[1] ?? '', name = /data-name="([^"]*)"/.exec(svg)?.[1] ?? '';
  const [head = '', ...rest] = label.split(/:\s+/);
  // (where the case stands on the chart is no difference in what the chart says: the same curve printed twice for its ring alone, pregnancy p3 and p6, ruling A9. The case's part ends the
  // sentence ("; this case at 12 weeks: cardiac output 5.1 L/min, …", curve/frame.ts; "; this case 14 and 9, …", plane/model.ts): all of it goes, its readings too)
  const said = rest.join(': ').replace(/(?:^|[;,.]\s*)\bthis case\b[\s\S]*$/i, '');
  const clauses = said.split(/\s*[,;]\s+|\.\s+/).map((c) => c.trim().replace(/\.$/, '')).filter(Boolean);
  return { head, name, says: new Set(clauses) };
};

/** A chart a later one of the talk says in full and adds to, or draws again with the same numbers (the HVPG ladder of one patient, then the same ladder with the EUS-PPG bracket; the catheter
 *  tracing as free, wedged, then with the HVPG; the SAAG plane on two slides): the fuller, later one prints, the earlier is the same chart told less (his round-2 critic, 14 Dec: the ladder twice). */
export function supersededCharts(ordered: readonly string[]): Set<string> {
  const claims = ordered.map(claimsOf), gone = new Set<string>();
  // (a trial's own table, when a comparison of it with another trial prints in the talk: the comparison has its row for each, so the table alone would tell it twice)
  const labelOf = (svg: string): string => /aria-label="([^"]*)"/.exec(svg)?.[1] ?? '';
  const paired = new Set(ordered.flatMap((svg) => { const m = /^(.+?) and (.+?), side by side\./.exec(labelOf(svg)); return m ? [m[1]!, m[2]!] : []; }));
  for (const svg of ordered) { const m = /^(.+?) trial: /.exec(labelOf(svg)); if (m && paired.has(m[1]!)) gone.add(svg); }
  ordered.forEach((svg, i) => {
    const a = claims[i]!;
    if (!a.says.size || !/\d/.test([...a.says].join(' '))) return;
    for (let j = i + 1; j < ordered.length; j++) {
      const b = claims[j]!;
      if (b.head !== a.head || b.name !== a.name || samePicture(ordered[j]!) === samePicture(svg)) continue;
      if ([...a.says].every((c) => b.says.has(c))) { gone.add(svg); return; }
    }
  });
  return gone;
}

/** What a chart says with its numbers, whatever case it is named for and whatever size it is drawn at: its head and every clause of its sentence ("Pressure from gut to heart",
 *  "Intestine 24", "HVPG 2.0"…); '' when it says no number. Two charts that say the same are one chart told twice: a comparison of six patients drew again, as six named panels, the profile each
 *  patient's own section had printed (Sites 10, 14 Dec: Figs. 5, 7, 9, 11, 13 and 15 printed again as Fig. 16). The first prints, beside its own section's words. */
export function sameNumbers(svg: string): string {
  const c = claimsOf(svg), says = [...c.says].sort();
  return says.length && /\d/.test(says.join(' ')) ? `${c.head}|${says.join('|')}` : '';
}

/** The algorithm a chart draws with a patient's path lit on it ("Hold or restart carvedilol"), or '' for any other chart:
 *  whichever branch is lit, it is the one flowchart (path/model.ts `pathWords`). */
const LIT_LABEL = /^<svg [^>]*aria-label="([^"]*?), the patient's path lit\b/;
export const algorithmOf = (svg: string): string => LIT_LABEL.exec(svg)?.[1]?.replace(/&amp;/g, '&') ?? '';

/** The raster a picture carries (the endoscopy circle's drawing), or '' for a vector chart: two pictures with the same image are the one picture, whatever slide or name they sit under. */
export const imageOf = (svg: string): string => /[\s:]href="(data:image\/[a-z]+;base64,[^"]{2000,})"/.exec(svg)?.[1] ?? '';

/** Each chart picture once in the notes: a picture an earlier block already printed is left out of the later ones (run7 proof, 13 Dec: Circulation printed the same gut-to-heart
 *  ladder as Fig. 4 and Fig. 6, a page apart; his "NO repetitions. At all."), a chart that says the numbers of one printed before is left out under any name (sameNumbers),
 *  and a chart a later one says in full is left out (supersededCharts). */
export function onceEach(blocks: readonly NoteBlock[], charts: ReadonlyMap<string, readonly string[]>): Map<string, string[]> {
  const parts = blocks.flatMap((b) => b.parts), gone = supersededCharts(parts.flatMap((s) => charts.get(s.id) ?? []));
  const seen = new Set<string>(), said = new Set<string>(), out = new Map<string, string[]>(), algos = new Set<string>(), images = new Set<string>();
  for (const s of parts) {
    // (a slide of several pictures is a comparison and prints whole, a panel shown before included: treatment Fig. 13 kept 2 of its 6 ladders and same-gradient Fig. 10 2 of 4, the words
    // pointing at the missing ones (design lead ruling A8, 14 Dec: "a repeat is allowed inside a comparison"). Its panels still count as printed for the slides after it; a picture a later
    // chart says in full (supersededCharts: a trial's table inside a comparison of two trials) still goes)
    const own = charts.get(s.id) ?? [], group = own.length > 1;
    const before = new Set(images);
    const fresh = own.filter((svg) => {
      const k = samePicture(svg), n = sameNumbers(svg), algo = algorithmOf(svg), img = imageOf(svg);
      // (the endoscopy circle drawn again: variceal-bleed Figs. 2, 4, 7, 11 and 13 and varices Fig. 5 to 7 hold the same image to the byte. The first prints, also out of a slide's several pictures)
      if (img && before.has(img)) return false;
      if (img) images.add(img);
      // (an algorithm is one chart however many slides light a path on it: carvedilol Figs. 12 and 13 were the one flowchart, only the lit branch differing, and the Ascites flowchart printed again
      // as Fig. 25, 17 Dec review kind I. The first prints; every branch is on it, and each slide's own words say its answer)
      if (gone.has(svg) || (!group && (seen.has(k) || (n && said.has(n)) || (algo && algos.has(algo))))) return false;
      seen.add(k);
      if (n) said.add(n);
      if (algo) algos.add(algo);
      return true;
    });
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

/** The opening title's size class as the page is first written (Letter's measure: a saved file runs no script, so it keeps this one). The notes tab sets it again for the sheet it lays out,
 *  from that sheet's own measure (notes-title.ts titleStep; notes-pages.ts setTitleStep), so every paper gets the same rule. */
export const titleSize = (t: string): string => titleStep(t, PAPER.w - 2 * MARGINS[1]);
/** An answer, its citation set apart under it as a note's is ("… has resolved. Sources: Baveno VIII 7.19." printed as words of the answer in eight talks, 17 Dec). */
const answerHTML = (a: string): string => {
  const m = /^([\s\S]*?)\s*\bSources?:\s*([^<]*?)\s*$/.exec(a);
  return m ? `<p class="a">${esc(m[1]!)}</p><p class="src">${NW.sources}: ${esc(m[2]!.replace(/\.$/, ''))}</p>` : `<p class="a">${esc(a)}</p>`;
};
const askHTML = ([q, a]: [string, string]): string => `<p class="q">${esc(q)}</p>${a ? answerHTML(a) : ''}`;
const numText = (b: NoteBlock): string => (b.n === b.m ? String(b.n) : `${b.n}–${b.m}`);
/** The questions a talk keeps for the end of the notes: every question but the picked ones, which stand under their slide. A talk with no picks (your own script) keeps each under its
 *  slide. */
const laterOf = (d: Deck, b: NoteBlock): boolean => !b.asked && !!ASKED[d.id]?.length;



/** The notes are for the learner, not the speaker (owner, 1 Dec 2026: "those PDF notes are NOT presenter facing, but they're LEARNER facing ... change the wording as such",
 *  "forget about 0 min and before and DO case first etc etc"). Their words, here only: the Presenter view keeps the speaker's (notes-model.ts NOTE_WORDS). */
export const LEARNER = {
  name: 'Lecture notes', ask: 'Question', later: 'More questions', laterKick: 'Review questions', check: 'Chapter review', toc: 'In this chapter',
} as const;
/** A note's sentence that tells the speaker what to press ("Step through it with Next.", "Press Next to step through it: ..."): left off the learner's page. */
const forSpeaker = (t: string): boolean => /\bNext\b/.test(t) || /^Press\b/.test(t);
const forLearner = (t: string): string => t.split(/(?<=[.?!])\s+/).filter((x) => !forSpeaker(x)).join(' ');

/** What the foot says of the patients' values and the figures: a textbook's plain statement, never a log of when the pages were made (reviewer, 14 Dec 2026: "reads like an export log"). */
const ILLUSTRATIVE = 'Patient values and figures are illustrative.';

/** A figure's lens key, under its legend: the lens's own colours (scene/labels/key.ts keyModel, the Light look the figure is drawn in) with their end numbers, small. What the colours count is
 *  said in the legend above it (figures/legend.ts), so colour always comes with words on paper. */
export function figKeyHTML(lens: string | null | undefined, artery: ArteryShown | null = null): string {
  if (lens === STAIN_LENS) return tissueKeyHTML();
  const k = keyOf(lens);
  if (!k) return '';
  if (k.scale) {
    // (the artery the picture shows keeps its own red beside the scale: named with a swatch of it, legend.ts arteryKey; owner, 14 Dec 2026, "Keep red, name it")
    const a = artery ? arteryKey(artery) : null;
    const own = a ? ` <span><span class="fk-dot" style="background: ${esc(a.colour)}"></span>${esc(a.label)}</span>` : '';
    // (the unit stands once, after the top end: "30 mmHg"; a lens that counts against normal says so in its legend)
    const unit = k.unit && k.lens !== 'velocity' ? ` ${esc(k.unit)}` : '';
    const ends = (t: string, u = ''): string => `<span class="n">${esc(t)}${u}</span>`;
    const bar = `<span class="fk-scale">${ends(k.scale.lo)}<span class="fk-bar" style="background: ${esc(k.scale.gradient)}"></span>${ends(k.scale.hi, unit)}</span>`;
    return `<p class="fig-key fig-scale" data-key="${esc(`${k.lens}${artery ?? ''}`)}"><span class="fk-legend">${bar}${own}</span></p>`;
  }
  const dots = (k.swatches ?? []).map((w) => `<span><span class="fk-dot" style="background: ${esc(w.colour)}"></span>${esc(SWATCH_WORDS[w.label] ?? w.label)}</span>`).join(' ');
  return dots ? `<p class="fig-key fig-scale" data-key="${esc(k.lens)}"><span class="fk-legend">${dots}</span></p>` : '';
}
/** The key of a stained panel: the trichrome's own two colours, each named (colour never stands alone on paper). */
const tissueKeyHTML = (): string => [['Collagen', TRI_HEX.collagen], ['Smooth muscle', WALL_TISSUE_HEX.trichrome.muscle], ['Hepatocytes', TRI_HEX.cyto1]]
  .reduce((t, [w, c]) => `${t}${t ? ' ' : ''}<span><span class="fk-dot" style="background: ${c}"></span>${w}</span>`, '')
  .replace(/^(.*)$/, (m) => `<p class="fig-key fig-scale" data-key="stain"><span class="fk-legend">${m}</span></p>`);
/** The lens's key model, or null for a lens that does not colour the figure. */
const keyOf = (lens: string | null | undefined): ReturnType<typeof keyModel> => (!lens || !lensColours(lens as LensId) || !KEY_LENSES.includes(lens) ? null : keyModel(lens, 'light'));

/** The block's picture for the notes (deck/figures: drawn on this device when Print notes was pressed), or null for a block that has none. */
const figureSvgOf = (b: NoteBlock, figures: ReadonlyMap<string, string> | undefined): string | null => {
  const svg = figures ? ownFigure(figures, b.parts[0]!.id) : null;
  return svg && svg.startsWith('<svg') ? svg : null;
};
/** The panels' ids made unique (a mask is found by its id in the whole page): every panel after the first takes its place in its ids. */
function uniquePanel(svg: string, i: number): string {
  if (!i) return svg;
  const ids = [...svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]!);
  return ids.reduce((s, id) => s.split(`"${id}"`).join(`"${id}-p${i}"`).split(`#${id})`).join(`#${id}-p${i})`).split(`"#${id}"`).join(`"#${id}-p${i}"`), svg);
}
/** The panels' captions with their readings: each panel's words, then the reading its button stands on (panel-readings.ts), where every panel has one. */
const withReadings = (labels: readonly string[], says?: ReadonlyMap<string, string> | null, others: readonly (OtherCase | null)[] = []): string[] =>
  (says && labels.every((l) => says.has(l)) ? labels.map((l) => `${l} · ${says.get(l)}`) : [...labels]).map((l, i) => withOther(l, others[i] ?? null));

/** The column a monitor's panel letter stands in, left of its tracing, as a share of the group's width (groupHTML, monitors apart). */
export const GP_LETTER = 0.035;

/** A figure group as a textbook figure panel (owner, 14 Dec 2026: timelines, sliders and buttons print every figure): panels a, b, c on one stage box and one scale, each under its letter
 *  in the corner, then one caption: "Fig. N", the legend the single figure has (what is drawn and how, figures/legend.ts), what each panel shows, and the lens key (each lens once, with
 *  the letters of the panels it colours). The group is one picture the shape of its grid (`data-aspect`, `data-cap-chars`, `data-cap-keys`: notes-wrap.ts figureOf), so the page
 *  lays it as it lays a hero. */
export function groupHTML(drawn: readonly string[], no = 0, last: Slide | null = null, monitors?: readonly string[], says?: ReadonlyMap<string, string> | null, tell = ''): string {
  // (the panels cut to the box that holds all their drawings and names, as one stage: figures/group-crop.ts)
  const panels = cropGroup(drawn);
  const tags = panels.map(readPanel), n = Math.min(panels.length, FIG_MAX), fa = svgAspect(panels[0]!) || 340 / 280, blockLens = last?.scene?.lens ?? null;
  // (the lens the pictures wear, as drawn: a slide whose beats change the lens leaves its end picture in the last beat's)
  const shownLens = readDrawnLens(panels[0]!) ?? blockLens;
  // (a procedure's steps: each panel is the figure with the step's monitor under it, so the panel is as much taller as the monitor is; the monitors of one group share one shape)
  const mons = monitors && monitors.length >= n ? monitors.slice(0, n).map((m) => m.replace(/<text\b[^>]*><\/text>/g, '')) : null;
  // (a step whose monitor is the one before's has none of its own: its slot stays, so the panels of a row stand level)
  const ma = mons ? Math.min(...mons.filter(Boolean).map((m) => svgAspect(m) || 0)) : 0;
  // (steps of which some show no monitor of their own: the pictures stand in their grid at their own shape and the monitors there are follow in a row under them, each with its
  // panel's letter, so no slot under a picture stands blank (gastric varices and encephalopathy, 15 Dec: four panels, two monitors, a quarter of the figure was empty slots))
  const apart = !!mons && ma > 0 && !mons.every(Boolean);
  const a = mons && ma > 0 && !apart ? 1 / (1 / fa + 0.03 + 1 / ma) : fa, g0 = gridOf(n, a);
  const shown = apart ? mons!.map((m, i) => [m, i] as const).filter(([m]) => !!m) : [];
  const mg = apart ? gridOf(shown.length, ma * (g0.pw / (g0.pw - GP_LETTER))) : null;
  const g = mg ? { ...g0, aspect: 1 / (1 / g0.aspect + g0.gap + (Math.ceil(shown.length / g0.cols) * (g0.pw - GP_LETTER)) / ma
    + (Math.ceil(shown.length / g0.cols) - 1) * g0.gap) } : g0;
  // (a stained slide stains every panel, its own button's too: the key says the stain)
  const stain = last?.scene?.stained === true && (readView(panels[0]!) ?? last.scene?.view) === 'lobule';
  const lenses = lensesOf(tags.slice(0, n).map((t, i) => (stain ? STAIN_LENS : t.lens ?? readDrawnLens(panels[i]!) ?? blockLens)));
  const legend = panelLegend(withReadings(tags.slice(0, n).map((t) => t.label), says, panels.slice(0, n).map(readOther)));
  // (the artery a panel of the lens shows: the lens's key names it once for all its panels)
  const arteryOf = (lens: string): ArteryShown | null => {
    const shown = panels.slice(0, n).map((p, i) => ((tags[i]!.lens ?? blockLens) === lens ? readArtery(p) : null)).filter((x): x is ArteryShown => !!x);
    return shown.includes('artery') ? 'artery' : shown[0] ?? null;
  };
  const keys = lenses.map((l) => {
    const k = figKeyHTML(l.lens, arteryOf(l.lens));
    // (panels of different lenses: each key says which panels it colours, and what it counts, since the one legend sentence cannot say both)
    const name = l.lens === STAIN_LENS ? 'Trichrome stain' : keyOf(l.lens)?.name ?? '';
    const head = `<p class="fig-key fig-scale"><b class="gp-for">${l.letters.join(', ')}</b><span class="fk-name">${esc(name)}</span>`;
    return k && lenses.length > 1 ? k.replace(/<p class="fig-key fig-scale"[^>]*>/, head) : k;
  }).filter(Boolean);
  const pct = (v: number): string => `${(v * 100).toFixed(3)}%`;
  const stacked = mons && ma > 0 && !apart ? mons : null;
  const cell = (svg: string, i: number): string => `<div class="fig-pic gp${stacked ? ' mon' : ''}">${uniquePanel(svg, i)}${stacked ? stacked[i] : ''}<b class="gp-no">${panelLetter(i)}</b></div>`;
  // (a monitor in the row under the pictures: its letter in a narrow column at its left, the tracing beside it; as wide as a picture)
  const lw = pct(GP_LETTER / g0.pw), mar = ((g0.pw * ma) / (g0.pw - GP_LETTER)).toFixed(4);
  const monCell = ([m, i]: readonly [string, number]): string =>
    `<div class="fig-pic gp gp-m" style="--ar:${mar};--lw:${lw}"><b class="gp-no">${panelLetter(i)}</b>${m}</div>`;
  const pics = panels.slice(0, n).map(cell).join('') + (mg ? `<i class="gp-br"></i>${shown.map(monCell).join('')}` : '');
  // (the caption says the artery keeps its own red where a scale key under it names the artery: one lens's, or any of the panels' lenses')
  const scaledArtery = lenses.map((l) => (keyOf(l.lens)?.scale ? arteryOf(l.lens) : null)).find(Boolean) ?? null;
  const same = lenses.length < 2, lg = last
    ? legendOf({
        view: readView(panels[0]!) ?? last.scene?.view ?? null, shot: last.shot ?? null, lens: same ? lenses[0]?.lens ?? shownLens : null, stain,
        key: same ? keyOf(lenses[0]?.lens ?? shownLens) : null, names: [...new Set(panels.slice(0, n).flatMap(namesOf))],
        tool: last.tool?.kind ?? null, artery: scaledArtery, close: isCloseShot(endScene(last)?.shot), organ: last.scene?.terms?.includes('spleen') ? 'spleen' : null }) : null;
  const num = no ? `<b class="fk-no">Fig. ${no}</b>` : '';
  // (a procedure's steps carry their monitor under each panel: the caption says so once)
  const all = ' Under each panel, the pressure recording at that step.';
  const some = ' Under the panels, the pressure recording of each step that changes it, by its letter.';
  const under = mons && ma > 0 ? (mons.every(Boolean) ? all : some) : '';
  // (a slider's panels say which quantity they step, from the first value to the last: "None ¼ ½ ¾ Occlusive" alone never named it, B3, 14 Dec 2026)
  const sets = panels.slice(0, n).map(settingOf), stepped = sets.every((x) => x && x.name === sets[0]?.name) && n > 1 ? sets : null;
  const steps = stepped ? ` The panels step the ${midSentence(stepped[0]!.name)} from ${midSentence(stepped[0]!.value)} to ${midSentence(stepped.at(-1)!.value)}.` : '';
  // (buttons whose pictures look alike printed once say so under the group: figures/pair-alike.ts foldButtons)
  // (a panel that stands for buttons with no panel of their own says so by its letter)
  const noted = [...new Set(panels.slice(0, n).map((p, i) => (foldedOf(p).length ? panelNote(panelLetter(i), foldedOf(p)) : noteOfSvg(p))).filter(Boolean))].map((t) => ` ${esc(t)}`).join('');
  const told = `${noted}${tell ? ` ${esc(tell)}` : ''}`;
  const words = lg ? `<b class="fk-title">${esc(lg.title)}.</b> ${esc(lg.sentence)}${esc(under)}${esc(steps)}${told}` : `${esc(steps)}${told}`.trim();
  const what = `<span class="fk-name">${words}<span class="fk-same"></span></span>`;
  // (the legend of the panels on a line of its own, like a key row: the caption's first line is nowrap, its words share the line with the number only)
  // (panels whose names are the names of their lens keys ("Oxygen", "Pressure") are said once, by the keys, which carry their letters)
  const lensName = (t: { label?: string }) => (t.label ?? '').toLowerCase();
  // (a panel named by its lens, whole or in part ("Origin" for the key "Blood origin"), is said by that lens's key, which carries its letter: the letter is keyed once, B6)
  const named = (t: { label?: string }) => !t.label || lenses.some((l) => {
    const k = (keyOf(l.lens)?.name ?? '').toLowerCase(), w = lensName(t);
    return k === w || (lenses.length > 1 && !!w && (k.includes(w) || w.includes(k)));
  });
  const saysLens = lenses.length > 1 && tags.slice(0, n).every(named);
  const entry = (l: string) => `<span><b>${esc(l.slice(0, 1))}</b>${esc(l.slice(1))}</span>`;
  // (panels none of which has words to say would print bare letters, "a b": the letters on the pictures stand alone)
  const row = saysLens || !tags.slice(0, n).some((t) => t.label) ? '' : `<p class="fig-key fig-scale gp-legend-row"><span class="gp-legend">${legend.map(entry).join(' ')}</span></p>`;
  const cap = `<p class="fig-key gp-cap">${num}${what}</p>${row}`;
  const chars = lg ? lg.title.length + lg.sentence.length + under.length + steps.length + tell.length + 2 : 0;
  const vars = `--pw:${pct(g.pw)};--pwc:${pct(0.5 - g.gap)};--gap:${pct(g.gap)};--full:${pct(1)};--ar:${a.toFixed(4)}`;
  const shape = `data-aspect="${g.aspect.toFixed(4)}" data-pw="${g.pw.toFixed(4)}"`;
  return `<figure class="fig group" data-n="${n}" ${shape} data-cap-chars="${chars}" data-cap-keys="${keys.length + (row ? 1 : 0)}" style="${vars}">`
    + `<div class="gp-grid" data-cols="${colsOf(n)}">${pics}</div>${cap}${keys.join('')}</figure>`;
}

/** The scene a slide leaves its picture in: the last of its beats' cameras, else its own (blocks.ts pictureOf at the end). */
const endScene = (s: Slide): Slide['scene'] => (s.beats?.length ? s.beats[s.beats.length - 1] : s.scene);

/** The block's figure with its legend under it: the figure's number, as a journal numbers its figures ("Fig. 3", owner 13 Dec 2026: "Make notes better magazine like"), a short title and one
 *  sentence that says what it shows (figures/legend.ts), then its colour key; nothing for a block that has none. */
function figureHTML(b: NoteBlock, figures: ReadonlyMap<string, string> | undefined, no = 0, again = false, monitors?: readonly string[], says?: ReadonlyMap<string, string> | null, tell = ''): string {
  const svg = figureSvgOf(b, figures);
  if (!svg) return '';
  const last = b.parts.at(-1)!;
  // (the stained lobule is coloured by tissue, whatever lens the slide asks for)
  const stain = last.scene?.stained === true && (readView(svg) ?? last.scene?.view) === 'lobule', lens = stain ? STAIN_LENS : readDrawnLens(svg) ?? last.scene?.lens ?? null;
  // (a block with several figures prints them as one group: timeline moments, a slider's steps, a control's states)
  const panels = panelsOf(figures, b.parts[0]!.id);
  if (panels.length >= 2) return groupHTML(panels, no, last, monitors, says, tell);
  // (the artery is named where a scale key stands under the figure, legend.ts arteryKey)
  const artery = keyOf(lens)?.scale ? readArtery(svg) : null;
  const lg = legendOf({ view: readView(svg) ?? last.scene?.view ?? null, shot: last.shot ?? null, lens, stain, key: keyOf(lens), names: namesOf(svg), tool: last.tool?.kind ?? null, artery,
    close: isCloseShot(endScene(last)?.shot), organ: last.scene?.terms?.includes('spleen') ? 'spleen' : null });
  const num = no ? `<b class="fk-no">Fig. ${no}</b>` : '';
  // (a timeline whose day 0 looked like its days done printed once: its legend says so, figures/pair-alike.ts)
  const note = noteOfSvg(svg), said = `${note ? ` ${esc(note)}` : ''}${tell ? ` ${esc(tell)}` : ''}`;
  const cap = `<p class="fig-key">${num}<span class="fk-name"><b class="fk-title">${esc(lg.title)}.</b> ${esc(lg.sentence)}${said}<span class="fk-same"></span></span></p>${figKeyHTML(lens, artery)}`;
  return `<figure class="fig"><div class="fig-pic">${again ? svg.replace(/^<svg /, '<svg data-again="" ') : svg}</div>${cap}</figure>`;
}

/** The words each figure's caption takes where the talk would print two the same (design lead, 15 Dec 2026, hyperdynamic Figs 2 and 3: "Portal circulation, flow volume..." twice).
 *  A caption says what is drawn, and two pictures drawn the same way are told apart by the slide each stands on, as the charts' captions are (captionsOf): the slide's title as a sentence,
 *  else its part, else its section. Keyed by the block's first slide. Every figure of a set that reads the same takes its own, the first as well, so no figure reads as the other's copy. */
export function figureTells(blocks: readonly NoteBlock[], figures: ReadonlyMap<string, string> | undefined, marks: readonly BlockMarks[],
  says: (b: NoteBlock) => ReadonlyMap<string, string> | null): Map<string, string> {
  const rows = blocks.flatMap((b, i) => {
    if (marks[i]!.same || !marks[i]!.fig) return [];
    const html = figureHTML(b, figures, marks[i]!.fig, marks[i]!.again, marks[i]!.mons, says(b));
    const cap = /<p class="fig-key[^"]*"><b class="fk-no">[^<]*<\/b>(?:<span class="fk-name">([\s\S]*?)<\/span>)?<\/p>/.exec(html)?.[1] ?? '';
    const text = cap.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    return cap ? [{ b, text }] : [];
  });
  const twice = (xs: readonly string[]): Set<string> => { const seen = new Set<string>(), dup = new Set<string>(); for (const x of xs) (seen.has(x) ? dup : seen).add(x); return dup; };
  const out = new Map<string, string>();
  const said = (r: typeof rows[number], say: string): boolean => !!say && r.text.toLowerCase().includes(say.toLowerCase().replace(/\.$/, ''));
  // (a caption says what the figure shows that the one before did not: its slide's statement, "After the clot: the varices and the platelets";
  // the generic "Portal circulation, pressure. The portal veins in the abdomen, seen from the front" stood under most portal views, C1, design lead 15 Dec 2026.
  // A slide whose title is a question has no statement: it tells nothing here unless the caption is a twin of another)
  const stage = rows.map((r) => { const t = titleSentence(r.b.title); return t && !said(r, t) ? t : ''; });
  const full = rows.map((r, i) => `${r.text} ${stage[i]}`.trim());
  const d1 = twice(full);
  rows.forEach((r, i) => {
    if (!d1.has(full[i]!)) { if (stage[i]) out.set(r.b.parts[0]!.id, stage[i]!); return; }
    // (still a twin of another figure: the question the slide asks, else the section it is in, which no other figure of the talk shares)
    const q = stage[i] || (said(r, tellOf(r.b.title)) ? '' : tellOf(r.b.title));
    const next = `${r.text} ${q}`.trim();
    const again = twice(full.map((f, k) => (d1.has(f) ? `${rows[k]!.text} ${stage[k] || tellOf(rows[k]!.b.title)}`.trim() : '')));
    out.set(r.b.parts[0]!.id, again.has(next) || !q ? `${q ? `${q} ` : ''}In section ${numText(r.b)}.` : q);
  });
  return out;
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
  /** the readings the block before printed, shared by every block: a block whose readings read the same does not print them again */
  held?: { last: string[]; labs?: Set<string>; eqs?: Set<string> };
  /** a procedure's monitor at each of its steps, set under the panels of the block's figure group (figures/proc-steps.ts takeStepMonitors) */
  mons?: readonly string[];
  /** the summary tables printed so far, shared by every block: each is numbered in its own sequence, Table 1, Table 2 */
  tables?: { n: number };
  /** the words that tell this block's figure from another of the talk whose caption would read the same (figureTells): its slide's title, else its part, else its section */
  tell?: string;
  /** each block's chart caption as the talk prints it, no two the same (captionsOf) */
  captions?: ReadonlyMap<string, string>;
}

/** One slide of the notes (docs/approved/notes-pdf-layout.md): the small line (its part of the talk), the title with the slide's number in it, the slide's key line, what is on the
 *  slide and its chart, held together as the block's top; then the background, the question with its answer and the sources, which may flow on into the next column. Nothing that
 *  is the speaker's: no minute, no Do line, no label telling the speaker what to say. */
function blockHTML(d: Deck, b: NoteBlock, fps: Fp[], fpAt: At, charts?: ReadonlyMap<string, readonly string[]>,
  figures?: ReadonlyMap<string, string>, o: BlockMarks = {}, lines?: ReadonlyMap<string, string>): string {
  const fpsOf = b.parts.map((_, i) => fps[b.at + i] ?? null), kick = o.kick ?? '';
  // (a Doppler that records no flow prints no box: its sentence stands with the slide's words, notes-charts.ts noFlowLines)
  const said = b.parts.map((p) => lines?.get(p.id) ?? '').filter(Boolean);
  // (the no-flow Doppler's sentence runs on in the last paragraph: alone it stood a lone indented line)
  const words = b.background.map(forLearner).filter(Boolean);
  if (words.length && said.length) words[words.length - 1] = `${words[words.length - 1]} ${said.join(' ')}`;
  const pics = picturesHTML(b.parts, charts, o.chart, o.captions), key = keyHTML(b.parts, fpsOf, fpAt), bg = words.length ? words : said;
  const shownLabels = [...labelsOf(pics.html), ...(o.same ? [] : labelsOf(figureSvgOf(b, figures) ?? ''))];
  const srcs = withCites(b.sources, pics.html);
  // (the slide's summary table, the comparison the talk ends on, across both columns: notes-table.ts. A table of trials keeps its own form (notes-trials.ts) and goes across both columns
  // too: set among what is on screen, it was crammed into one column, four columns of words in 90 mm (landmark-trials p9, design lead's A10, 14 Dec))
  // (the block's lab table prints in its words, before its summary or trial table: the numbers follow that order)
  const screen = screenHTML(b.parts, fpsOf, fpAt, fps[b.at - 1] ?? null, `${chartText(pics.html)} ${bg.join(' ')}`, shownLabels, b.asks, o.held ?? null, d, o.tables);
  const trials = trialsTableHTML(d, b.parts, fpAt);
  const tbl = trials ? `<figure class="pic wide tbl trials-tbl">${trials.replace(TABLE_SLOT, String((o.tables ? ++o.tables.n : 1)))}</figure>`
    : o.tables ? summaryTableHTML(d, b.parts, fpAt, o.tables.n + 1) : '';
  if (tbl && !trials && o.tables) o.tables.n++;
  // (a study's card prints after the tables of its block: it takes the number after theirs)
  const picsHtml = pics.html.includes(TABLE_SLOT) ? pics.html.replace(TABLE_SLOT, o.tables ? String(++o.tables.n) : '1') : pics.html;
  return `<section class="slide">
<div class="top">
${kick ? `<p class="kick">${esc(kick)}</p>` : ''}<h2><span class="hn n">${numText(b)}</span>${esc(b.title)}</h2>
${key ? `<div class="line-say">${key}</div>` : ''}${eqsHTML(b.parts, o.held?.eqs)}
${o.same ? '' : figureHTML(b, figures, o.fig, o.again, o.mons, panelReadings(b.parts.at(-1)!, fpAt), o.tell)}
${screen}
${tbl}
${pics.many ? '' : picsHtml}
</div>
${pics.many ? picsHtml : ''}
${bg.length ? `<div class="say">${bg.map((t, i) => `<p${o.lead && !i ? ' class="lead"' : ''}>${esc(t)}</p>`).join('')}</div>` : ''}
${laterOf(d, b) ? '' : b.asks.map((x) => `<div class="ask"><p class="lbl">${LEARNER.ask}</p>${askHTML(x)}</div>`).join('')}
${srcs.length ? `<p class="src">${NW.sources}: ${esc(srcs.join('; '))}</p>` : ''}
</section>`;
}

/** One line of the running order: its number, its name and a slot for its page, filled once the sheets are laid (notes-end.ts numberOutline finds the page of the block numbered `at`;
 *  the slot is there from the start, so filling it moves nothing). */
const outlineItem = (name: string, i: number, at: number | null): string => `<li data-n="${String(i + 1).padStart(2, '0')}"${at == null ? '' : ` data-at="${at}"`}>`
  + `<span class="rt">${esc(name)}</span><span class="pg"></span></li>`;

/** The notes for a deck as one standalone HTML page: the full notes (the run sheet is gone; Print prints the page);
 *  fps: the numbers at each slide (what the model reads there); app: the app's own address, for its fonts (none without it); charts: each slide's own chart pictures, by slide id
 *  (notes-charts.ts deckCharts); figures: each figure block's picture as SVG, by its first slide id (deck/figures, drawn on this device when Print notes was pressed). */
export function handoutHTML(talk: Deck, fpsIn: Fp[] = [], app = '',
  drawn?: ReadonlyMap<string, readonly string[]>, figures?: ReadonlyMap<string, string>, lines?: ReadonlyMap<string, string>): string {
  // (a remainder after a stated draw-off is the printed start less the printed amount: notes-remainder.ts)
  const fps = paperRemainders(talk, fpsIn);
  drawn = paperDayZero(paperAbdomen(drawn, talk, fpsIn, fps), talk, fpsIn, fps);
  // (a figure that says nothing to its text stays off the paper: figures/fit.ts)
  figures = withoutFlatReadings(withoutBlankFigures(talk, figures));
  // (the notes read as a textbook: the talk's words that point at the app print in their textbook form, decks/say/textbook.ts; the slides and the Presenter view keep their own)
  const d = textbookDeck(talk);
  // (the cover says what the lecture is, as a textbook's chapter opening would: its level, never the app's words for it, "Your script", "16 slides": owner 14 Dec 2026; never its length,
  // his ask, 14 Dec pm: "ABOUT 9 MIN" goes)
  const meta = d.mine ? '' : d.level ? `${d.level[0]!.toUpperCase()}${d.level.slice(1)} lecture` : '';
  const outline = outlineOf(d);
  // (the notes read the model through the same braces as the slide's words: {hvpg}, {asc}, {pv@clot}; P-20)
  const byId = new Map(d.slides.map((s, i) => [s.id, i]));
  const fpAt = (id: string): Fp | null => { const j = byId.get(id); return j == null ? null : fps[j] ?? null; };
  // (the summary and the aims carry the readings' braces like a slide's words)
  const plain = (t: string): string => plainText(t, null, fpAt, 'paper');
  const fonts = app ? `${app.replace(/[^/]*$/, '')}fonts/` : '';
  const blocks0 = notesOf(d, sayOf, (t, at) => plainText(t, fps[at] ?? null, fpAt, 'paper'));
  // (words that point at "the figure" stay only where the block prints one, a picture or a chart: say/textbook.ts withoutFigureWords)
  const blocks = blocks0.map((b) => (figureSvgOf(b, figures) || panelsOf(figures, b.parts[0]!.id).length >= 2 || (drawn && b.parts.some((p) => (drawn.get(p.id)?.length ?? 0) > 0)) ? b
    : { ...b, say: withoutFigureWords(b.say), background: b.background.map(withoutFigureWords).filter(Boolean) }));
  // (a closing question carries braces like a slide's words, {map@low}: they read the numbers of the slide it asks about, found by its words, else the talk's last slide; they printed as braces)
  const checkText = (t: string, q: string): string => {
    if (!t.includes('{')) return t;
    const head = q.replace(/\{[^}]*\}.*$/s, '').slice(0, 40);
    const at = head.length < 12 ? -1 : d.slides.findIndex((s) => [s.vignette, s.question, s.caseQ, s.line].some((x) => !!x && x.includes(head)));
    return plainText(t, fps[at >= 0 ? at : d.slides.length - 1] ?? null, fpAt, 'paper');
  };
  // (a question kept for the end is left out of "More questions" when the quick check asks the same, or an earlier one of them does: each question is asked once in the notes)
  // (and a check the slide already asked, with its answer under it, is not asked again at the end: Tipping asked its antibiotic question on the slide, in the check and in the kept ones)
  const inline = blocks.filter((b) => !laterOf(d, b)).flatMap((b) => b.asks);
  const checks = d.checks.filter((c) => !inline.some((a) => sameQuestion(a[0], c[0])));
  const asked: (readonly [string, string])[] = [...inline, ...checks], later: (readonly [NoteBlock, [string, string]])[] = [];
  for (const b of blocks) {
    if (!laterOf(d, b)) continue;
    for (const x of b.asks) {
      if (asked.some((a) => sameAsk(a, x))) continue;
      asked.push(x);
      later.push([b, x]);
    }
  }
  // (the number of the block each line of the running order starts at: its page is found once the sheets are laid)
  // (a block that joins slides, "5–6", is found by each of its slides' lines, so the second line of the running order has its page too)
  const startOf = (name: string): number | null => blocks.find((b) => b.parts.some((p) => (sectionOf(d, p) ?? (p.title || 'Slide')) === name))?.n ?? null;
  const charts = drawn && onceEach(blocks, drawn), captions = charts ? captionsOf(blocks, charts) : undefined;
  // (a procedure's steps print the figure and the monitor as that step leaves it; the slide's one monitor is the last step's, so it is not printed again: figures/proc-steps.ts)
  const stepMons = charts && drawn ? takeStepMonitors(blocks, drawn, charts, (id) => panelsOf(figures, id)) : new Map<string, string[]>();
  // (the figures and the charts numbered in one sequence, in the order they print, as a journal numbers its figures; the drop cap on the first block whose background prints)
  let figN = 0;
  const leadAt = blocks.findIndex((b) => b.background.map(forLearner).some(Boolean));
  // (the kicker only where the part changes; a figure's view (the view, its camera, lobule framing and lens) said once as a hero)
  const views = new Set<string>(), held = { last: [] as string[], labs: new Set<string>(), eqs: new Set<string>() }, tables = { n: 0 };
  let prevKick = '';
  const marks: BlockMarks[] = blocks.map((b, i) => {
    const svg = figureSvgOf(b, figures), sc = b.parts.at(-1)!.scene;
    const view = sc ? JSON.stringify([sc.view, sc.shot ?? null, sc.lobuleCam ?? null, sc.lens]) : '';
    // (the names and numbers the figure carries: its label after the block's title)
    const label = svg ? /aria-label="([^"]*)"/.exec(svg)?.[1] ?? '' : '', drawn = label.includes(': ') ? label.slice(label.lastIndexOf(': ') + 1).trim() : '';
    // (a group always prints, and says nothing of what the single figures after it may repeat)
    const group = panelsOf(figures, b.parts[0]!.id).length >= 2;
    const same = !group && !!svg && !!view && !!drawn && views.has(`${view}|${drawn}`), again = !group && !!svg && !!view && !same && views.has(view);
    if (svg && view && !group) views.add(view).add(`${view}|${drawn}`);
    const fig = svg && !same ? ++figN : 0;
    const kick = b.kicker && b.kicker !== prevKick ? b.kicker : '';
    prevKick = b.kicker || prevKick;
    const pic = picturesHTML(b.parts, charts, 0, captions);
    // (pictures of different kinds are figures of their own, picturesHTML: the block takes a number for each, and the first is the one it is given)
    const chart = pic.named && !pic.table ? ++figN : 0;
    if (chart && pic.count > 1) figN += pic.count - 1;
    return { fig, chart, lead: i === leadAt, kick, again, same, held, tables, captions, mons: stepMons.get(b.parts[0]!.id) };
  });
  // (two figures of the talk that would read the same are told apart by their slides' words, figureTells)
  for (const [id, tell] of figureTells(blocks, figures, marks, (b) => panelReadings(b.parts.at(-1)!, fpAt))) marks[blocks.findIndex((b) => b.parts[0]!.id === id)]!.tell = tell;
  // (every quote and apostrophe the paper prints is curly, whatever source typed it: notes-quotes.ts)
  return curlyQuotes(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(d.title)} · ${LEARNER.name.toLowerCase()}</title><style>${fontFaces(fonts)}${CSS}</style></head><body><main>
<div class="bar" id="bar" hidden><button type="button" id="print" hidden>Print or save as PDF</button> <button type="button" id="back" hidden>Back to the app</button></div>
<section class="layout full" id="full" data-talk="${esc(talk.id)}">
<header class="cover${titleSize(d.title)}"><div class="cover-top"><div><p class="eyebrow">${LEARNER.name}</p><h1>${esc(d.title)}</h1>\
<p class="by">${esc(AUTHOR)}</p><p class="meta">${esc(meta)}</p></div></div>
${d.summary ? `<p class="sum">${esc(plain(d.summary))}</p>` : ''}
${outline.length ? `<nav class="rail"><p class="lbl">${LEARNER.toc}</p><ol>${outline.map((k, i) => outlineItem(k, i, startOf(k))).join('')}</ol></nav>` : ''}
${d.objectives.length ? `<div class="plan aims"><section><p class="lbl">${esc(OBJECTIVES_HEAD)}</p><ol data-count="${d.objectives.length}">\
${d.objectives.map((o, i) => `<li data-n="${i + 1}">${esc(plain(o))}</li>`).join('')}</ol></section></div>` : ''}
</header>
${blocks.map((b, i) => blockHTML(d, b, fps, fpAt, charts, figures, marks[i], lines)).join('\n')}
${later.length ? `<section class="check later"><p class="lbl">${LEARNER.laterKick}</p><h2>${LEARNER.later}</h2><ol>${
  later.map(([b, x], i) => `<li data-n="${i + 1}"><p class="from">Section ${numText(b)} · ${esc(b.title)}</p>${askHTML(x)}</li>`).join('')}</ol></section>` : ''}
${checks.length ? `<section class="check"><p class="lbl">${LEARNER.check}</p><h2>${esc(CHECK_TITLE)}</h2><ol>${
  checks.map(([q, a], i) => `<li data-n="${i + 1}"><p class="q">${esc(checkText(q, q))}</p>${answerHTML(checkText(a, q))}</li>`).join('')}</ol></section>` : ''}
<p class="foot">${ILLUSTRATIVE}
For education only; not for clinical decisions.</p>
</section>
</main></body></html>`);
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
  // (in one go, so the unlaid notes are never seen, and only as long as a laying may take: notes-lay-watch.ts)
  void layOutSheets(w, { watch: layWatch(() => undefined, () => clock.nowReal()) });
}

/** The full notes as sheets of two columns (notes-pages.ts: Safari prints CSS columns as one column), laid out once the page's own fonts are in, so they are measured in the
 *  type they print in. A narrow screen shows the sheets scaled to its width; paper prints them at their size. */
export function layOutSheets(w: Window, as?: { rest?: () => Promise<void> | void; watch?: LayWatch; search?: SheetsOf['search'] }): Promise<void> {
  const doc = w.document, full = doc.getElementById('full');
  if (!full) return Promise.resolve();
  const faces = ['400 10pt Inter', '600 10pt Inter', displayLoad(600, '12pt'), displayLoad(400, '10pt')];
  const loaded = doc.fonts ? Promise.all(faces.map((f) => doc.fonts.load(f).catch(() => []))).then(() => doc.fonts.ready) : Promise.resolve();
  return loaded.catch(() => undefined).then(async () => {
    if (full.classList.contains('paged')) return;
    // (Letter, and no page margin, so the browser prints no header or footer of its own)
    const doc2 = doc.createElement('style'); doc2.id = 'page-box'; doc2.textContent = pageCSS(); doc.head.append(doc2);
    const head = full.querySelector('h1')?.textContent ?? '', box = sheetBox(), ios = onIOS(w.navigator);
    // (a number keeps its unit on one line before the words are measured into columns)
    glueDom(full);
    const sheetsOf = { box, head, label: LEARNER.name, watch: as?.watch, search: as?.search };
    // (in turns where the caller gives a `rest` (the background build, which shares the app's one thread), else in one go, as the notes page does)
    if (as?.rest) await paginateIn(doc, full, sheetsOf, as.rest); else paginate(doc, full, sheetsOf);
    doc.body.classList.add('sheets');
    // (a page at 96 px an inch with room around it; a phone shows it scaled down to fit, never wider than its screen. The width is the page's own layout width, never innerWidth alone: the
    // notes page held the 1280 px frame the figures were drawn in, and an iPhone can still report that wide view, or a pinch, as innerWidth after the notes are written over it, so the sheet
    // was shown at full size and cut off at the right, 13 Dec. The layout width also leaves out a desktop window's scroll bar.)
    // (and on a phone or tablet never wider than its screen in the way it is held: iOS went on reporting the wide frame's width after the notes were written, and the sheet was shown at full
    // size, cut at the right edge, 14 Dec, his iPhone, Sites 3)
    const fit = (): void => {
      const own = readMetric(doc.documentElement, 'clientWidth'), scr = w.screen, wide = w.matchMedia?.('(orientation: landscape)').matches ?? false;
      const held = ios && scr ? (wide ? Math.max(scr.width, scr.height) : Math.min(scr.width, scr.height)) : 0;
      full.style.setProperty('--sheet-fit', String(sheetFit(screenWidth(own, w.innerWidth, held), box)));
    };
    fit();
    w.addEventListener('resize', fit);
    w.addEventListener('orientationchange', fit);
  });
}

/** Writes the notes into `w`, the tab opened inside the tap (library.ts notes: it is opened there, before this module is loaded, so it is not blocked), when the talk and its numbers
 *  are ready; where no tab could be opened, saves them as a file. `deck` may be a talk still being read (deck-of.ts loadDeck). Throws when there is no such talk, with the tab closed. */
export async function openHandout(deck: Deck | Promise<Deck | null>, w: Window | null = window.open('', '_blank'), figures?: ReadonlyMap<string, string>, back?: string): Promise<void> {
  let html: string;
  try { html = await handoutPage(deck, figures); } catch (e) { shut(w); throw e; }
  const d = await Promise.resolve(deck).catch((): null => null);
  if (w && !w.closed) { w.document.open(); w.document.write(html); w.document.close(); wirePage(w, back); }
  else download(`${slug(d?.title ?? 'notes')}-lecture-notes.html`, await laidOut(html), 'text/html');
}

/** The notes page of a talk as one HTML text (not yet laid out in sheets): its numbers worked out, its charts drawn, `figures` laid in.
 *  Throws NotesError when the talk or its numbers are not there. */
export async function handoutPage(deck: Deck | Promise<Deck | null>, figures?: ReadonlyMap<string, string>): Promise<string> {
  let d: Deck | null = null;
  try { d = await deck; } catch { d = null; }
  if (!d) throw new NotesError('no-talk');
  // (the numbers are the notes' own: a page whose readings could not be worked out printed "…" in their place under a foot that vouched for them, review 4 Dec E-10; it is not printed)
  const fps = await slideFps(d).catch((): null => null);
  if (!fps || d.slides.some((_, i) => !fps[i])) throw new NotesError('numbers');
  // (each slide's own chart, from its card's own build; a talk whose charts can't be drawn prints its words alone)
  const nc = await import('./notes-charts.ts').catch(() => null);
  const charts = nc ? await nc.deckCharts(d).catch(() => undefined) : undefined;
  // (a talk whose chart numbers are not in yet: not made with a chart gone and its words standing, "The graph follows…"; the notes say the numbers did not come)
  if (charts && nc?.chartsLacking(d.id)) throw new NotesError('numbers');
  // (the instruments drawn with the figures, the scope, are laid with their slides' charts: figures/instrument-merge.ts)
  // (a scope picture that only repeats an earlier slide's is left out, in the talk's order: figures/pair-alike.ts foldInstruments; where the pictures cannot be read none is)
  const unrepeated = figures ? await foldInstruments(d.slides.map((x) => x.id), figures).catch(() => figures) : figures;
  const laid = withInstruments(charts, unrepeated);
  return handoutHTML(d, fps, new URL('./', location.href).href, laid.charts, laid.figures, charts ? nc?.noFlowLines(d.id) : undefined);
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
    await layOutSheets(fw, { watch: layWatch(() => undefined, () => clock.nowReal()) });
    return `<!doctype html>\n${fw.document.documentElement.outerHTML}`;
  } catch { return html; } finally { fw.document.open(); fw.document.close(); }
}
