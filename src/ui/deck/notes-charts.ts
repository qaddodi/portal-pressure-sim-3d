// Each slide's own chart on the printed speaker notes (owner, 1 Dec 2026: "I love the charts and figures in notes. Do it."). The slide's data card is rendered to markup with its
// charts set to print (Chart.tsx ChartEnv `print`): every chart writes the frame its card draws, from the card's own build and inputs, as one SVG picture. Nothing is drawn by a
// second hand, so the picture on paper is the card's picture. Rendered to markup, no effect runs: no device is claimed, no figure is touched, nothing on screen changes.
// Read with the notes page, as its own chunk (react-dom/server is no part of the first load).
import { MONITOR_WAITS, stepW } from './figures/step-monitor.ts';
import { createElement } from 'react';
import { loadNotesDeckWhole, notesOf, trustNotes } from '../charts/baked/notes.ts';
import { registerPaper } from '../talk/paper-cards.ts';
import { HVPG_STEPS, stepsOf } from '../talk/hvpg-plan.ts';
import { makeElastograms } from '../tests/fibro/print-gl.ts';
import { whoseMap } from '../tests/fibro/print.tsx';
import { PRINT_CHART_W, TALL_WIDTHS, SPECTRUM_WIDTHS } from './chart-widths.ts';
import { DopplerPaper, prepareSpectrum, dopplerFlow, dopplerNoFlowLine, dopplerAxisOf, type Tool as DopTool } from '../tests/doppler/print.tsx';
import { paperPalette } from '../charts/paper-ink.ts';
import { paletteOf } from '../charts/palette.ts';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Deck, Slide } from '../../decks/schema.ts';
import { ChartEnv } from '../charts/Chart.tsx';
import { ToolCard } from '../talk/ToolCardBody.tsx';
import { loadBakedDeckWhole, trustBaked } from '../charts/baked/store.ts';
import { copiedOf } from '../../decks/hp/copied-of.ts';
import { idPrefix } from '../charts/svg.ts';
import { passOfNotes } from '../charts/scores/paper-note.ts';
import { INSTRUMENT_TOOLS } from '../../decks/charts.ts';
import { WAIT_WORDS } from '../charts/fit.ts';
import { STRIP_W } from './notes-wrap.ts';
import { isExaggerated } from '../../decks/exaggerated.ts';
import { planOfSlide, stepClocks, stepPlanOf, stepsKey } from './figures/proc-steps.ts';
import type { PrintStep } from '../charts/print-step.ts';
import { emptyMap } from './figures/pair-alike.ts';
import { inkWords } from './notes-ink.ts';

// (the layout widths a printed chart is drawn at: chart-widths.ts, a .ts file node tests read)
export { PRINT_CHART_W, TALL_WIDTHS, SPECTRUM_WIDTHS };

const PRINT = { look: 'light', device: 'desktop', print: { w: PRINT_CHART_W } } as const;
/** How much taller than drawn a picture may be asked to be, its words kept, and the tallest shape (height over width) it may take (decisions.md, figures take the blank). */
export const STRETCH: readonly number[] = [1.15, 1.3, 1.45, 1.6, 1.8, 2, 2.3, 2.6], STRETCH_MAX_RATIO = 1.2;


/** The cards whose x axis is time: a record that reads longer, never distorted, when it is wider (the pressure trace over the talk or its beats, the catheter's reading as it is taken). */
export const TIME_AXIS_KINDS: readonly string[] = ['trace', 'reading'];
/** The cards drawn again as a strip across both columns: only a chart of time (his pick on the ladder mocks, 14 Dec 8:57 AM ET, "A Column width"). A chart of fixed categories keeps its own
 *  shape at a column's width, as the app draws it: stretched to the strip's 880 px with its height capped (249 px), the profile printed 3.5 to 1, its pressure drop flattened, its stations 23 mm
 *  apart (owner, 14 Dec: "the full width ladder looks like shit"), and the flows bar, a fixed set of vessels, stretched the same way. A new kind is a column chart unless it is listed here. */
export const STRIP_KINDS: readonly string[] = TIME_AXIS_KINDS;
const STRIP = { ...PRINT, print: { w: STRIP_W } } as const;
const widthOf = (svg: string): number => Number(/^<svg [^>]*viewBox="[-\d.]+ [-\d.]+ ([\d.]+) [\d.]+"/.exec(svg)?.[1]);
const heightOf = (svg: string): number => Number(/^<svg [^>]*viewBox="[-\d.]+ [-\d.]+ [\d.]+ ([\d.]+)"/.exec(svg)?.[1]);
const attr = (v: string): string => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const PICTURE = /<div data-print-chart="">(<svg[\s\S]*?<\/svg>)<\/div>/g;

/** The Tests devices that print as the slide leaves them (owner, 1 Dec 2026: "whatever cards we can add to the notes would be perfect to follow along"): the HVPG and procedure monitors with
 *  their tracing finished and every reading taken (HvpgTool, ReadingTool), and the FibroScan's stiffness bar from the slide's own reading (its elastogram is drawn on the GPU). */
export const PRINTS_AT_END: readonly string[] = ['hvpg', 'reading', 'fibroscan'];
/** The cards whose picture paper cannot show: the abdominal ultrasound, the scope and its wall view (the other Tests devices, INSTRUMENT_TOOLS, one list).
 *  Their picture is drawn on the GPU, or at rest an empty monitor. Their numbers print in the On screen panel. */
const LIVE: readonly string[] = INSTRUMENT_TOOLS.filter((k) => !PRINTS_AT_END.includes(k) && k !== 'doppler');
/** The cards whose picture is the model's own recorded seconds (owner, 1 Dec 2026: "every card we can add"): the Doppler's spectrum, a procedure's graph and the beat-by-beat record.
 *  They print from the recording the build made of the slide's own state (charts/baked/notes-make.ts), read from a file the notes alone fetch;
 *  with none for a slide they stay off the paper as before. */
export const RECORDED: readonly string[] = ['doppler', 'evgraph'];
export const isRecorded = (tool: { kind?: unknown; range?: unknown } | null | undefined): boolean => RECORDED.includes(tool?.kind as string) || (tool?.kind === 'trace' && tool?.range === 'beats');
export function playsLive(tool: { kind?: unknown; range?: unknown } | null | undefined): boolean {
  const k = tool?.kind;
  return typeof k === 'string' && LIVE.includes(k);
}
/** Whether the build left a recording for the slide (the card then prints from it). */
export function hasRecording(deckId: string, slideId: string, tool: { kind?: unknown } | null | undefined): boolean {
  const n = notesOf(deckId);
  return !!n && (tool?.kind === 'doppler' ? !!n.doppler[slideId] : tool?.kind === 'evgraph' ? !!n.ev[slideId] : !!n.beats[slideId]);
}
// (the Doppler's picture is drawn by the model with the recording laid in a feed of its own: ui/tests/doppler/print.tsx)
// (every strip of one kind of vessel in the talk reads on one velocity axis: print-axis.ts)
registerPaper('doppler', (c) => {
  const note = notesOf(c.deckId)?.doppler[c.slideId];
  return note ? createElement(DopplerPaper, { note, tool: c.tool, axis: dopplerAxisOf(c.deckId, c.slideId) }) : null;
});

/** A chart as a figure of the page, not a card: the rounded ground the card draws behind its plot on screen (a plate, one rect across the whole picture, its corners rounded, filled in the card's
 *  surface colour) is left off, so the plot stands on the paper (owner, 14 Dec 2026: no card boxes, nothing with a sharp or boxed ground). One rule for every picture of every card (the monitors, the
 *  vitals, the beat strips, the curves, the paths, the Doppler: design lead, section C1, and again 15 Dec on Hyperdynamic 5, 7 and 9: "the tinted rounded grounds are still there"): a filled rounded
 *  rect as wide as the picture and as tall as a plot (24 px or more) goes, whether it is the card's plate or one plot's panel (the stacked plots of a shift chart have a panel each). The words that
 *  stood on that ground carried a halo in its colour; the halo takes the paper's own colour (white), so a word still breaks the gridline behind it.
 *  The Doppler keeps its black image: a spectral Doppler is an ultrasound picture, rounded to the card's own corners,
 *  and the image is not a rect. Anything else that is rounded or filled (a bar, a tag, a zone) stays. */
export function onThePage(svg: string): string {
  const box = /^<svg [^>]*?viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg);
  if (!box) return svg;
  const W = Number(box[1]);
  const grounds = new Set<string>();
  const out = svg.replace(/<rect ([^>]*?)\/>/g, (all, a: string) => {
    const g = (k: string): number => Number(new RegExp(`(?:^|\\s)${k}="([-\\d.]+)"`).exec(a)?.[1]);
    const fill = /(?:^|\s)fill="([^"]*)"/.exec(a)?.[1];
    if (!(g('rx') > 0 && g('x') <= 0.5 && g('width') >= W - 1 && g('height') >= 24 && fill && fill !== 'none' && !/(?:^|\s)stroke="(?!none")/.test(a))) return all;
    grounds.add(fill);
    return '';
  });
  if (!grounds.size) return out;
  // (a halo in the ground's colour is drawn as a stroke on the word's twin: it becomes the paper's colour)
  return out.replace(/<text ([^>]*)>/g, (all, a: string) => {
    const stroke = /(?:^|\s)stroke="([^"]*)"/.exec(a)?.[1];
    if (!stroke || !grounds.has(stroke)) return all;
    return `<text ${a.replace(/(?:^|\s)stroke="[^"]*"/, ' stroke="#fff"').trim()}>`;
  });
}
/** A monitor's head line, as the card draws it above the plot: its words ("CATHETER TIP PRESSURE · mmHg", "NEEDLE · mmHg": always upper case and ending in the unit). */
const HEAD_LINE = /<text ([^>]*)>[A-Z][A-Z ,\-]*· mmHg<\/text>/;
const attrOf = (a: string, k: string): string | undefined => new RegExp(`(?:^| )${k}="([^"]*)"`).exec(a)?.[1];

/** A monitor's picture as a figure of the page, its head line left off (owner's art direction, 14 Dec 2026, item 17: "the caption names the figure"; the card's own title printed over the plot
 *  as well as under it, two titles and a gap). The card's head is two things on one row: the words that say
 *  what the tip measures and its unit, and the one word of what it reads (HVPG, PPG, a vessel).
 *  Both go, the word stays only where a reading stands beside it (a step's "PV 22.6" is a reading, not a title). The unit moves to the axis, where a textbook figure keeps it: "mmHg" above the
 *  top of the y axis, in the axis numbers' own type. The band the head held is then cropped, the picture drawn up the page, so no gap is left over the plot; its box and aspect ratio say the new shape
 *  (the app is untouched: this runs on the notes' markup only). A picture with no head line, as a Doppler's or an elastogram, comes back as it was. */
export function dropHead(svg: string): string {
  const head = HEAD_LINE.exec(svg);
  const open = /^<svg [^>]*>/.exec(svg)?.[0];
  const box = /^<svg [^>]*?viewBox="0 0 ([\d.]+) ([\d.]+)" width="[\d.]+" height="[\d.]+" style="aspect-ratio: [\d.]+ \/ [\d.]+"/.exec(svg);
  if (!head || !open || !box) return svg;
  const hy = attrOf(head[1]!, 'y');
  let out = svg.replace(head[0], '');
  const texts = () => [...out.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)].map((m) => ({
    el: m[0], a: m[1]!, s: m[2]!, x: Number(attrOf(m[1]!, 'x')), y: Number(attrOf(m[1]!, 'y')), fs: Number(attrOf(m[1]!, 'font-size')),
  }));
  // (the word of what the tip reads stands on the head's row, in bold; with no number set big beside it, it is the title's other half and goes)
  const label = texts().find((t) => attrOf(t.a, 'y') === hy && attrOf(t.a, 'font-weight') === '700' && attrOf(t.a, 'text-anchor') !== 'end');
  if (label && !texts().some((t) => attrOf(t.a, 'text-anchor') === 'end' && t.fs > label.fs)) out = out.replace(label.el, '');
  const lines = [...out.matchAll(/<rect [^>]*?y="([\d.]+)" width="([\d.]+)" height="1" [^>]*?\/>/g)].filter((m) => Number(m[2]) > 100).map((m) => Number(m[1]));
  const ticks = texts().filter((t) => attrOf(t.a, 'dominant-baseline') === 'central' && t.x < 30 && /^\d+$/.test(t.s));
  if (!lines.length || !ticks.length) return out;
  // (the unit stands a line above the top of the axis, left with the axis numbers)
  const first = ticks[0]!, uy = Math.round((Math.min(...lines, ...ticks.map((t) => t.y)) - 16) * 100) / 100;
  const unit = first.el.replace(/ y="[\d.]+"/, ` y="${uy}"`).replace(/>[^<]*<\/text>$/, '>mmHg</text>');
  out = out.replace(first.el, unit + first.el);
  // (what is left of the picture, topmost: the unit, the axis numbers, a word or a reading kept on the head's row; the frame's own 10 px of air above it stays)
  const top = Math.min(...texts().map((t) => t.y - t.fs * (attrOf(t.a, 'dominant-baseline') === 'central' ? 0.5 : 0.8)));
  const cut = Math.max(0, Math.floor(top - 10));
  const w = box[1]!, h = Number(box[2]) - cut;
  if (cut <= 0) return out;
  const was = /viewBox="0 0 [\d.]+ [\d.]+" width="([\d.]+)" height="[\d.]+" style="aspect-ratio: [\d.]+ \/ [\d.]+"/;
  const shaped = out.replace(was, `viewBox="0 0 ${w} ${h}" width="$1" height="${h}" style="aspect-ratio: ${w} / ${h}"`);
  const o = /^<svg [^>]*>/.exec(shaped)![0];
  return `${o}<g transform="translate(0 -${cut})">${shaped.slice(o.length, shaped.lastIndexOf('</svg>'))}</g></svg>`;
}
/** The caption an instrument's picture carries in the notes, as a textbook words a figure: what is plotted against what, never a reading (the figure and the slide's key line say the numbers once).
 *  From the picture's own sentence (its aria-label, which the card builds from the slide's state). Empty: the notes fall back to the head of that sentence. */
export function instrumentCaption(kind: string, label: string, head = '', who: { named?: string; zone?: string } = {}): string {
  // (the monitor's own head word says which reading it draws: FHVP, WHVP or HVPG; EUS-PPG or PPG)
  if (kind === 'hvpg') {
    if (/^HVPG$/.test(head)) {
      return 'Catheter tracing in the hepatic vein: pressure (mmHg) against time, free and then wedged; the hepatic venous pressure gradient is the wedged minus the free pressure.';
    }
    if (head === 'WHVP') return 'Catheter tracing in the hepatic vein: pressure (mmHg) against time, free and then wedged after the balloon is inflated.';
    return 'Catheter tracing in the hepatic vein: free pressure (mmHg) against time.';
  }
  if (kind === 'reading') {
    if (head === 'EUS-PPG' || /EUS-PPG/.test(label)) return 'Pressure (mmHg) against time from the endoscopic ultrasound needle: portal vein, then hepatic vein; the gradient is the difference.';
    if (/\bIVC\b/.test(label) && /\bPPG\b/.test(label)) return 'Pressure (mmHg) against time from the catheter: portal vein and inferior vena cava; the gradient is the difference.';
    return 'Catheter pressure tracing: pressure (mmHg) against time.';
  }
  if (kind === 'fibroscan') {
    // (the bar's sentence opens with the organ, "Spleen stiffness 50.4 kPa"; the map's names the device first, "Simulated FibroScan, spleen: 50.4 kilopascals")
    const what = /^(?:Simulated FibroScan,\s*)?spleen/i.test(label) ? 'Spleen' : 'Liver';
    if (head === 'map') {
      return `${what} elastogram by transient elastography${who.named ?? ''}: the shear wave's path (depth in mm against time in ms) and the stiffness it gives (kPa), `
        + `below it read against the Baveno VIII rule of five${who.zone ?? ''}.`;
    }
    return `${what} stiffness by transient elastography (kPa), read against the Baveno VIII rule of five.`;
  }
  // (a forest plot: what each row is, never the first trial's name, which the picture's own sentence opens with)
  if (kind === 'forest') {
    return 'Treatment effect in each trial on its own adverse outcome, as a ratio with its 95% confidence interval. '
      + 'The vertical line marks a ratio of 1, no difference between the arms.';
  }
  return '';
}
const withCaption = (svg: string, c: string): string => (c ? svg.replace(/^<svg /, `<svg data-caption="${c.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" `) : svg);
const headOf = (svg: string): string => />([A-Z][A-Za-z-]{2,8})<\/text>/.exec(svg)?.[1] ?? '';
const labelOf = (svg: string): string => /^<svg [^>]*aria-label="([^"]*)"/.exec(svg)?.[1]?.replace(/&amp;/g, '&') ?? '';

const noFlows = new Map<string, Map<string, string>>();
const noFlow = (deckId: string): Map<string, string> => { let m = noFlows.get(deckId); if (!m) noFlows.set(deckId, m = new Map()); return m; };
/** The sentences the notes carry for the deck's Dopplers that record no flow, by slide id (made by deckCharts). */
export const noFlowLines = (deckId: string): ReadonlyMap<string, string> => noFlow(deckId);

/** The SVG pictures a slide's data card draws, in its order; none for a slide with no chart card (a title, a device card, a slide with no data card) or one that plays live. */
export function slideCharts(deck: Deck, slide: Slide, waiting?: { n: number }, step?: PrintStep, width: number = PRINT_CHART_W): string[] {
  // (a slide the deck calls a deliberate exaggeration prints no chart: its readings are past the real ones)
  if (isExaggerated(slide)) return [];
  const i = deck.slides.findIndex((s) => s.id === slide.id), cs = copiedOf(deck.id)?.slides[i] as
    { tool?: { kind?: unknown; range?: unknown; of?: unknown; own?: unknown }; interact?: unknown } | undefined;
  if (emptyMap(cs?.tool, !!cs?.interact)) return [];
  if (playsLive(cs?.tool) || (isRecorded(cs?.tool) && !hasRecording(deck.id, slide.id, cs?.tool))) return [];
  // (a Doppler that records no flow prints no box: the slide's words carry one sentence that says so; one with no samples at all prints nothing and claims nothing)
  const rec = cs?.tool?.kind === 'doppler' ? notesOf(deck.id)?.doppler[slide.id] : undefined;
  if (rec && dopplerFlow(rec) !== 'flow') {
    if (dopplerFlow(rec) === 'still') noFlow(deck.id).set(slide.id, dopplerNoFlowLine(rec));
    return [];
  }
  const kind = String(cs?.tool?.kind ?? '');
  /** The slide's card rendered to markup at `env`'s width, its pictures that did get their numbers. */
  const render = (env: object, prefix: string): { html: string; got: string[] } | null => {
    try {
      const html = renderToStaticMarkup(createElement(ChartEnv.Provider, { value: env }, createElement(ToolCard, { deck, slide })), { identifierPrefix: prefix });
      return { html, got: [...html.matchAll(PICTURE)].map((m) => m[1]!) };
    } catch { return null; }
  };
  // (a step's picture has ids of its own: the pictures of one slide's steps stand on one page)
  const prefix = step ? `${idPrefix(i)}k${Object.values(step.clocks).join('_')}` : idPrefix(i);
  const main = render(step ? { ...PRINT, print: { w: stepW(), step } } : width === PRINT_CHART_W ? PRINT : { ...PRINT, print: { w: width } }, prefix);
  if (!main) return [];
  const html = main.html;
  const zone = [...html.matchAll(PICTURE)].map((m) => /rule of five: ([^.]+)\.?$/.exec(labelOf(m[1]!))?.[1]).find(Boolean) ?? '';
  // (a chart whose numbers did not come stays off the paper: the words "working this out for the patient on screen" are never printed)
  const still = (svg: string): boolean => svg.includes(WAIT_WORDS);
  if (waiting) waiting.n += main.got.filter((g) => still(g)).length;
  let pics = main.got.filter((g) => !still(g)).map((g) => finish(g));
  // (each picture also carries itself drawn taller, `data-tall`: the page sets one where a column would end with a blank under it (tallOf))
  if (!step && width === PRINT_CHART_W && pics.length) pics = withTall(pics);
  // (one picture of a card that keeps its height when wider carries itself drawn as a strip, `data-strip`, for the page to set across both columns where that leaves less blank)
  if (step || pics.length !== 1 || !STRIP_KINDS.includes(kind)) return pics;
  let wide: string[] = [];
  const strip = render(STRIP, `${idPrefix(i)}s`);
  if (!strip) return pics;
  wide = strip.got.filter((g) => !still(g)).map((g) => finish(g));
  const one = pics[0]!, w = wide[0];
  return w && wide.length === 1 && Math.abs(heightOf(w) - heightOf(one)) < 1 ? [one.replace(/^<svg /, `<svg data-strip="${attr(w)}" `)] : pics;
  /** Each picture with the drawings of it at the layout widths of TALL_WIDTHS (a narrower layout is a taller picture, its words larger), those that are taller than it is. */
  function withTall(base: string[]): string[] {
    const drawn = TALL_WIDTHS.map((w, k) => ({ w, r: render({ ...PRINT, print: { w, tall: true } }, `${idPrefix(i)}t${k}`) }));
    return base.map((one, j) => {
      // (each a taller shape than the one before it, the picture itself first: a card whose height is fixed has no use for the narrower ones)
      let was = heightOf(one) / widthOf(one);
      let at: { svg: string; w: number; tall: boolean } = { svg: one, w: PRINT_CHART_W, tall: false };
      const alts = drawn.flatMap(({ w, r }) => {
        const g = r?.got.filter((x) => !still(x)).map((x) => finish(x));
        if (!g || g.length !== base.length || !(heightOf(g[j]!) / widthOf(g[j]!) > was + 0.02)) return [];
        was = heightOf(g[j]!) / widthOf(g[j]!);
        at = { svg: g[j]!, w, tall: true };
        return [g[j]!];
      });
      // (then the picture drawn taller at its own width, its words kept, where its family can: decisions.md, figures take the blank)
      // (stretched from the tallest drawing so far, at its layout width, so its words stay as large as they got)
      const hs = base.length === 1 ? stretches(at.svg, was) : [], ratio = (x: string): number => heightOf(x) / widthOf(x);
      const draw = (h: number, k: number): string | null => {
        const g = render({ ...PRINT, print: { w: at.w, tall: at.tall, h } }, `${idPrefix(i)}h${k}`)?.got.filter((x) => !still(x)).map((x) => finish(x));
        return g && g.length === 1 ? g[0]! : null;
      };
      // (the tallest asked first: a family that cannot stretch costs one render)
      const top = hs.length ? draw(hs.at(-1)!, hs.length - 1) : null;
      if (top && ratio(top) > was + 0.02) {
        for (const [k, h] of hs.slice(0, -1).entries()) {
          const g = draw(h, k);
          if (g && ratio(g) > was + 0.02 && ratio(g) < ratio(top) - 0.02) { was = ratio(g); alts.push(g); }
        }
        alts.push(top);
      }
      return alts.length ? one.replace(/^<svg /, `<svg data-tall="${attr(JSON.stringify(alts))}" `) : one;
    });
  }
  /** The heights, px at the layout width, a picture is asked to be drawn at past `was` (its tallest shape so far), shortest first. */
  function stretches(one: string, was: number): number[] {
    const w = widthOf(one), h0 = heightOf(one);
    return STRETCH.map((k) => Math.round(h0 * k)).filter((h) => h / w > was + 0.02 && h / w <= STRETCH_MAX_RATIO);
  }
  function finish(drawn: string): string {
    // (every picture stands on the page with no card ground behind it: onThePage)
    const svg = inkWords(onThePage(drawn));
    if (kind === 'hvpg' || kind === 'reading') return withCaption(dropHead(svg), instrumentCaption(kind, labelOf(svg), headOf(svg)));
    if (kind === 'fibroscan') return withCaption(svg, instrumentCaption(kind, labelOf(svg), svg.includes('<image') ? 'map' : '', whoseMap(slide, zone)));
    if (kind === 'forest') return withCaption(svg, instrumentCaption(kind, labelOf(svg)));
    return svg;
  }
}

/** The kinds of monitor that read a procedure as it goes: the measurement card (a pressure tracing that fills as each reading is taken)
 *  and the procedure's graph (the pressures before the change, then the fall). */
const FOLLOWS: readonly string[] = ['reading', 'evgraph'];

/** The monitor of a procedure slide drawn at the end of each of its steps, in the steps' order, or null
 *  (the slide plays no procedure the notes print by step, its card is not a monitor that follows it,
 *  or a step's picture could not be drawn: the slide then prints its one monitor as it did).
 *  The tracing is the card's own at the clock the step's stop leaves it; the procedure's graph at a step before
 *  the change shows the pressures as they were. */
export function stepCharts(deck: Deck, slide: Slide): string[] | null {
  const plan = stepPlanOf(deck, slide.id), proc = planOfSlide(deck.id, deck, slide.id), clocks = proc ? stepClocks(proc) : null;
  const i = deck.slides.findIndex((s) => s.id === slide.id), kind = String((copiedOf(deck.id)?.slides[i] as { tool?: { kind?: unknown } } | undefined)?.tool?.kind ?? '');
  if (!plan || !clocks || clocks.length !== plan.steps || !FOLLOWS.includes(kind)) return null;
  const out: string[] = [];
  for (const c of clocks) {
    const one = slideCharts(deck, slide, undefined, c)[0];
    if (!one) return null;
    // (a monitor that has not started, or waits, says so on screen; on paper its panel has no monitor under it (review item 15: "The tracing starts once the needle is in the portal vein."))
    out.push(MONITOR_WAITS.some((w) => one.includes(w)) ? '' : one);
  }
  return out.some(Boolean) ? out : null;
}

/** The Doppler spectra the deck's slides print, drawn with the app's own shader ahead of the notes (print.tsx prepareSpectrum); a talk with none, or a device that cannot, prints the stand-in. */
async function spectraOf(deck: Deck): Promise<void> {
  const cs = copiedOf(deck.id), n = notesOf(deck.id);
  if (!cs || !n) return;
  const pal = paperPalette(paletteOf('light'));
  for (const [i, s] of deck.slides.entries()) {
    const tool = (cs.slides[i] as { tool?: { kind?: unknown } } | undefined)?.tool, note = n.doppler[s.id];
    if (tool?.kind !== 'doppler' || !note || dopplerFlow(note) !== 'flow') continue;
    // (one picture for every layout width the notes draw the chart at: PRINT_CHART_W and the taller, narrower TALL_WIDTHS; a picture set at another width is squeezed off its scale)
    for (const w of SPECTRUM_WIDTHS) {
      try { await prepareSpectrum(note, tool as DopTool, w, pal, dopplerAxisOf(deck.id, s.id)); } catch { /* the stand-in prints */ }
    }
  }
}

/** The slides of a catheter run's earlier steps (free, then wedge, then the result: the same measurement on three slides). The tracing prints whole, once, on the run's last slide;
 *  the earlier ones would print the same record again. */
export function earlierSteps(deck: Deck, copied: ReturnType<typeof copiedOf>): Set<string> {
  const out = new Set<string>();
  const steps = deck.slides.map((s, i) => {
    const cs = copied?.slides[i] as { tool?: { kind?: unknown; catheter?: unknown }; cath?: unknown } | undefined;
    const at = cs?.tool?.kind === 'hvpg' ? stepsOf({ catheter: !!cs.tool.catheter }, cs.cath) : null;
    return at ? HVPG_STEPS.indexOf(at) : -1;
  });
  let next = -1;
  for (let i = deck.slides.length - 1; i >= 0; i--) {
    if (steps[i]! < 0) continue;
    if (next > steps[i]!) out.add(deck.slides[i]!.id);
    next = steps[i]!;
  }
  return out;
}

/** The FibroScan maps the deck's slides print: the first pass lets each panel ask for its picture (fibro/print-gl.ts), the shared context draws them, the notes then render with them in. */
async function mapsOf(deck: Deck): Promise<void> {
  const cs = copiedOf(deck.id);
  if (!cs) return;
  let asked = false;
  for (const [i, s] of deck.slides.entries()) {
    if ((cs.slides[i] as { tool?: { kind?: unknown } } | undefined)?.tool?.kind !== 'fibroscan') continue;
    slideCharts(deck, s); asked = true;
  }
  if (asked) await makeElastograms().catch(() => undefined);
}

/** Every slide's pictures, by slide id, once the talk's baked numbers are in (the card's first numbers; a talk with none prints its words alone). */
const lacking = new Map<string, number>();
/** How many of the talk's charts were left off the notes for want of numbers, when the talk's baked chart file is not there (the engine moved on and its bake has not landed).
 *  The notes are then not made (openHandout, as for readings that did not come), never made with a chart gone and the words that point at it left standing ("The graph follows…").
 *  0 for a talk whose file is in. */
export const chartsLacking = (id: string): number => lacking.get(id) ?? 0;
export async function deckCharts(deck: Deck): Promise<Map<string, string[]>> {
  await Promise.all([loadBakedDeckWhole(deck.id), loadNotesDeckWhole(deck.id)]).catch(() => undefined);
  const copied = copiedOf(deck.id);
  const held = copied ? trustBaked(copied) : true;
  if (copied) trustNotes(copied);
  noFlow(deck.id).clear();
  await spectraOf(deck);
  await mapsOf(deck);
  const out = new Map<string, string[]>();
  passOfNotes(true);
  const early = earlierSteps(deck, copied);
  const waiting = { n: 0 };
  for (const s of deck.slides) {
    const p = early.has(s.id) ? [] : slideCharts(deck, s, waiting);
    if (p.length) out.set(s.id, p);
    // (a procedure slide's monitor at each of its steps, for the figure group that prints beside it: handout.ts)
    const steps = p.length ? stepCharts(deck, s) : null;
    if (steps) out.set(stepsKey(s.id), steps);
  }
  passOfNotes(false);
  lacking.set(deck.id, held ? 0 : waiting.n);
  return out;
}
