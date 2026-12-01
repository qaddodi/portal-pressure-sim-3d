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
// Black ink on white in any look and on any paper size; one column a person can read at arm's length; no block breaks across a page.
import type { Deck, Slide, EqPart } from '../../decks/schema.ts';
import { parseLine, type Piece } from '../text/line.ts';
import { reading, lineText } from './line-text.ts';
import { outlineOf, OBJECTIVES_HEAD, OUTLINE_HEAD } from '../../decks/outline.ts';
import { CHECK_TITLE } from '../../decks/check.ts';
import { SPLIT_PAGES, partId } from '../../decks/overlay.ts';
import { caseOf } from '../../decks/schema.ts';
import { slideFps, type Fp } from '../talk/slide-states.ts';
import { plainText } from '../text/tokens.ts';
import { TILE } from '../charts/tiles.generated.ts';
import { download } from './download.ts';
import { sayOf } from '../../decks/say/index.ts';
import { samePicture } from '../charts/svg.ts';

const esc = (t: unknown) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);
export { lineText };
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

/** A note's own sentences and the ones that only name its sources ("Source: Baveno VIII 4.6; AASLD 2024."), which print apart, small, at the foot of the block. */
export function splitSources(notes: string): { say: string; sources: string[] } {
  const parts = notes.split(/(?<=[.?!])\s+(?=[A-Z(])/);
  const sources: string[] = [], say: string[] = [];
  for (const p of parts) {
    const m = /^Sources?:\s*(.+?)\.?$/.exec(p.trim());
    if (m) sources.push(m[1]!); else say.push(p);
  }
  return { say: say.join(' ').trim(), sources };
}

/** The slides of a deck as the page prints them: one block per slide the author wrote, a slide that was cut into several cards (its parts `<id>-2`, `<id>-3`) gathered back into one. */
export function blocksOf(d: Pick<Deck, 'id' | 'slides'>): { at: number; parts: Slide[] }[] {
  const out: { at: number; parts: Slide[] }[] = [];
  d.slides.forEach((s, i) => {
    const last = out.at(-1), base = last?.parts[0];
    const n = base ? SPLIT_PAGES[`${d.id}/${base.id}`] ?? 0 : 0;
    if (base && n > 1 && last!.parts.length < n && s.id === partId(base.id, last!.parts.length)) last!.parts.push(s);
    else out.push({ at: i, parts: [s] });
  });
  return out;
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
.meta { margin: 10px 0 0; color: var(--ink-3); font-size: 13px; }
.sum { margin: 16px 0 0; color: var(--ink-2); max-width: 62ch; }
.plan { display: grid; grid-template-columns: 1fr 1fr; gap: 20px 40px; margin-top: 24px; }
.plan :is(ol, ul) { margin: 0; padding-left: 1.2em; } .plan li { margin-top: 4px; } .plan li::marker { color: var(--ink-3); }
button { font: 600 13px/1 Inter, system-ui, sans-serif; padding: 11px 18px; border-radius: 8px; border: 1px solid var(--ink);
  background: var(--ink); color: var(--paper); cursor: pointer; white-space: nowrap; }
/* one slide */
.slide { display: grid; grid-template-columns: 56px 1fr; column-gap: 20px; padding: 26px 0 24px; border-bottom: 1px solid var(--rule); break-inside: avoid; page-break-inside: avoid; }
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
.line-say + .say { margin-top: 12px; color: var(--ink-2); font-size: 14px; } .say .lbl { margin-bottom: 3px; } .say .lbl + p { margin-top: 0; }
.ask { margin: 16px 0 0; } .ask .q { margin: 0; font-weight: 600; } .ask .a { margin: 3px 0 0; color: var(--ink-2); }
.src { margin: 14px 0 0; font-size: 11.5px; line-height: 1.45; color: var(--ink-3); }
/* the quick check at the end */
.check { padding: 28px 0 0; break-inside: avoid; }
.check ol { margin: 10px 0 0; padding-left: 1.3em; } .check li { margin-top: 12px; } .check li::marker { color: var(--ink-3); font-variant-numeric: tabular-nums; }
.check .q { margin: 0; font-weight: 600; } .check .a { margin: 3px 0 0; color: var(--ink-2); }
.foot { margin-top: 36px; font-size: 11px; color: var(--ink-3); }
@media screen and (pointer: coarse) { button { min-height: 44px; } }
@media (max-width: 560px) {
  body { padding-top: 24px; }
  h1 { font-size: 28px; }
  .plan { grid-template-columns: 1fr; }
  .slide { grid-template-columns: 1fr; }
  .side { display: flex; align-items: baseline; gap: 10px; margin-bottom: 6px; }
  .when { margin: 0; }
}
@media print {
  @page { margin: 16mm 17mm 16mm; }
  body { padding: 0; font-size: 10pt; line-height: 1.5; }
  main { max-width: none; }
  button { display: none; }
  h1 { font-size: 24pt; } .sum { font-size: 10pt; } .plan { font-size: 9.5pt; }
  .slide { grid-template-columns: 13mm 1fr; column-gap: 5mm; padding: 5mm 0 4.5mm; }
  .num { font-size: 17pt; } .num.two { font-size: 12pt; } .when { font-size: 7.5pt; }
  h2 { font-size: 13pt; } .kick { font-size: 8pt; }
  .screen { margin-top: 3mm; padding: 2.6mm 3.6mm; font-size: 9pt; border-radius: 2mm; } .screen .rd { font-size: 8.5pt; } .screen .eq { font-size: 10pt; }
  .pic { margin-top: 3.4mm; width: 82mm; max-width: none; } .pic svg + svg { margin-top: 2.5mm; }
  .line-say { margin-top: 3.4mm; } .line-say p:last-child { font-size: 11.5pt; }
  .say { margin-top: 3.4mm; } .line-say + .say { margin-top: 2.6mm; font-size: 9pt; } .ask { margin-top: 3.2mm; } .src { margin-top: 2.8mm; font-size: 7.5pt; }
  .check { break-before: page; padding-top: 0; }
  .foot { margin-top: 8mm; font-size: 7.5pt; }
}`;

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

/** Where a slide falls in the talk's time: the minute it starts at, the talk's minutes shared evenly over its slides. */
export function minuteAt(d: Pick<Deck, 'minutes' | 'slides'>, at: number): number | null {
  return d.minutes && d.slides.length ? Math.floor((d.minutes * at) / d.slides.length) : null;
}

/** The slide's own chart pictures (notes-charts.ts), under the On screen panel: a cut slide's parts carry the first part's card, so each picture prints once. */
function picturesHTML(parts: Slide[], charts: ReadonlyMap<string, readonly string[]> | undefined): string {
  if (!charts) return '';
  const seen = new Set<string>(), svgs: string[] = [];
  for (const svg of parts.flatMap((s) => charts.get(s.id) ?? [])) { const k = samePicture(svg); if (!seen.has(k)) { seen.add(k); svgs.push(svg); } }
  return svgs.length ? `<figure class="pic">${svgs.join('')}</figure>` : '';
}

function blockHTML(d: Deck, b: { at: number; parts: Slide[] }, fps: Fp[], fpAt: At, charts?: ReadonlyMap<string, readonly string[]>): string {
  const first = b.parts[0]!, n = b.at + 1, m = n + b.parts.length - 1;
  const fpsOf = b.parts.map((_, i) => fps[b.at + i] ?? null);
  // (a slide cut into cards carries one note and one question: the first card's, printed once; a later card's own, if it ever has one, follows it)
  const notes = [...new Set(b.parts.map((s) => s.notes).filter(Boolean))];
  const asks = b.parts.map((s) => s.ask).filter((a): a is [string, string] => !!a && !!a[0]).filter((a, i, all) => all.findIndex((x) => x[0] === a[0]) === i);
  const say: string[] = [], sources: string[] = [];
  for (const t of notes) {
    const r = splitSources(plainText(t, fpsOf[0] ?? null, fpAt));
    if (r.say) say.push(r.say);
    sources.push(...r.sources);
  }
  if (first.cite) sources.push(first.cite);
  const min = minuteAt(d, b.at), line = sayOf(d.id, first.id);
  return `<section class="slide">
<div class="side"><span class="num n${n === m ? '' : ' two'}">${n === m ? n : `${n}–${m}`}</span>${min != null ? `<span class="when">${`At ${min} min`}</span>` : ''}</div>
<div class="body">
${first.kicker ? `<p class="kick">${esc(first.kicker)}</p>` : ''}<h2>${esc(first.title || 'Slide')}</h2>
${screenHTML(b.parts, fpsOf, fpAt)}
${picturesHTML(b.parts, charts)}
${line ? `<div class="line-say"><p class="lbl">Say</p><p>${esc(line)}</p></div>` : ''}
${say.length ? `<div class="say">${line ? '<p class="lbl">Background</p>' : ''}${say.map((t) => `<p>${esc(t)}</p>`).join('')}</div>` : ''}
${asks.map(([q, a]) => `<div class="ask"><p class="lbl">Ask the room</p><p class="q">${esc(q)}</p>${a ? `<p class="a">${esc(a)}</p>` : ''}</div>`).join('')}
${sources.length ? `<p class="src">Sources: ${esc([...new Set(sources)].join('; '))}</p>` : ''}
</div>
</section>`;
}

/** The notes for a deck as one standalone HTML page; fps: the numbers at each slide (what the model reads there); app: the app's own address, for its fonts (none without it);
 *  charts: each slide's own chart pictures, by slide id (notes-charts.ts deckCharts). */
export function handoutHTML(d: Deck, fps: Fp[] = [], app = '', charts?: ReadonlyMap<string, readonly string[]>): string {
  const kind = d.mine ? 'Your script' : d.level ? `${d.level[0]!.toUpperCase()}${d.level.slice(1)} talk` : '';
  const meta = [kind, `${d.slides.length} slides`, d.minutes ? `about ${d.minutes} min` : ''].filter(Boolean).join(' · ');
  const outline = outlineOf(d);
  // (the notes read the model through the same braces as the slide's words: {hvpg}, {asc}, {pv@clot}; P-20)
  const byId = new Map(d.slides.map((s, i) => [s.id, i]));
  const fpAt = (id: string): Fp | null => { const j = byId.get(id); return j == null ? null : fps[j] ?? null; };
  const fonts = app ? `${app.replace(/[^/]*$/, '')}fonts/` : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(d.title)} · speaker notes</title><style>${fontFaces(fonts)}${CSS}</style></head><body><main>
<header class="cover"><div class="cover-top"><div><p class="eyebrow">Speaker notes</p><h1>${esc(d.title)}</h1><p class="meta">${esc(meta)}</p></div>
<button type="button" id="print" hidden>Print or save as PDF</button></div>
${d.summary ? `<p class="sum">${esc(d.summary)}</p>` : ''}
<div class="plan">${d.objectives.length ? `<section><p class="lbl">${esc(OBJECTIVES_HEAD)}</p><ul>${d.objectives.map((o) => `<li>${esc(o)}</li>`).join('')}</ul></section>` : ''}${
  outline.length ? `<section><p class="lbl">${esc(OUTLINE_HEAD)}</p><ol>${outline.map((k) => `<li>${esc(k)}</li>`).join('')}</ol></section>` : ''}</div>
</header>
${blocksOf(d).map((b) => blockHTML(d, b, fps, fpAt, charts)).join('\n')}
${d.checks.length ? `<section class="check"><p class="lbl">To close</p><h2>${esc(CHECK_TITLE)}</h2><ol>${
  d.checks.map(([q, a]) => `<li><p class="q">${esc(q)}</p><p class="a">${esc(a)}</p></li>`).join('')}</ol></section>` : ''}
<p class="foot">The numbers are the model's at each slide, as the app showed them when these notes were made. Educational simulation; not for clinical decisions.</p>
</main></body></html>`;
}

/** The page's CSP blocks inline handlers in the new tab, so the Print button is wired from here and shown only once it works (a saved file has no button). */
function wirePrint(w: Window): void {
  const b = w.document.getElementById('print');
  if (!b) return;
  b.addEventListener('click', () => w.print());
  b.removeAttribute('hidden');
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
  if (w && !w.closed) { w.document.open(); w.document.write(html); w.document.close(); wirePrint(w); }
  else download(`${slug(d.title)}-speaker-notes.html`, html, 'text/html');
}
