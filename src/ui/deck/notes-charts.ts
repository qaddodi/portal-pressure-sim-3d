// Each slide's own chart on the printed speaker notes (owner, 1 Dec 2026: "I love the charts and figures in notes. Do it."). The slide's data card is rendered to markup with its
// charts set to print (Chart.tsx ChartEnv `print`): every chart writes the frame its card draws, from the card's own build and inputs, as one SVG picture. Nothing is drawn by a
// second hand, so the picture on paper is the card's picture. Rendered to markup, no effect runs: no device is claimed, no figure is touched, nothing on screen changes.
// Read with the notes page, as its own chunk (react-dom/server is no part of the first load).
import { createElement } from 'react';
import { loadNotesDeck, notesOf, trustNotes } from '../charts/baked/notes.ts';
import { registerPaper } from '../talk/paper-cards.ts';
import { makeElastograms } from '../tests/fibro/print-gl.ts';
import { DopplerPaper, prepareSpectrum, type Tool as DopTool } from '../tests/doppler/print.tsx';
import { paperPalette } from '../charts/paper-ink.ts';
import { paletteOf } from '../charts/palette.ts';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Deck, Slide } from '../../decks/schema.ts';
import { ChartEnv } from '../charts/Chart.tsx';
import { ToolCard } from '../talk/ToolCardBody.tsx';
import { loadBakedDeck, trustBaked } from '../charts/baked/store.ts';
import { copiedOf } from '../../decks/hp/copied-of.ts';
import { idPrefix } from '../charts/svg.ts';
import { INSTRUMENT_TOOLS } from '../../decks/charts.ts';

/** The width a printed chart is laid out at, px. The card's words keep the sizes the card gives them (12 to 13.6 px, its type floor), and the picture is set to its column: laid out at 420 px a
 *  chart's smallest word prints at 7 pt in the narrowest column (87 mm), a journal figure's labels, where laid out at the 330 px of a side card on a Mac they printed at 9 pt, as large as the body. */
export const PRINT_CHART_W = 420;

const PRINT = { look: 'light', device: 'desktop', print: { w: PRINT_CHART_W } } as const;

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
registerPaper('doppler', (c) => { const note = notesOf(c.deckId)?.doppler[c.slideId]; return note ? createElement(DopplerPaper, { note, tool: c.tool }) : null; });

/** An instrument's picture as a figure of the page, not a card: the monitor's own rounded plate (its ground, a box on the paper) is left off, so the tracing stands on the page as a plot does
 *  (owner, 14 Dec 2026: no card boxes, nothing with a sharp or boxed ground). The Doppler keeps its black image: a spectral Doppler is an ultrasound picture, rounded to the card's own corners. */
export function onThePage(svg: string): string {
  return svg.replace(/^(<svg [^>]*>)<rect x="0" y="0" width="[\d.]+" height="[\d.]+" rx="12"[^>]*\/>/, '$1');
}
/** The caption an instrument's picture carries in the notes, as a textbook words a figure: what is plotted against what, never a reading (the figure and the slide's key line say the numbers once).
 *  From the picture's own sentence (its aria-label, which the card builds from the slide's state). Empty: the notes fall back to the head of that sentence. */
export function instrumentCaption(kind: string, label: string, head = ''): string {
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
    const what = /^Spleen/i.test(label) ? 'Spleen' : 'Liver';
    if (head === 'map') {
      return `${what} elastogram by transient elastography: the shear wave's path (depth in mm against time in ms) and the stiffness it gives (kPa), `
        + 'below it read against the Baveno VIII rule of five.';
    }
    return `${what} stiffness by transient elastography (kPa), read against the Baveno VIII rule of five.`;
  }
  return '';
}
const withCaption = (svg: string, c: string): string => (c ? svg.replace(/^<svg /, `<svg data-caption="${c.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" `) : svg);
const headOf = (svg: string): string => />([A-Z][A-Za-z-]{2,8})<\/text>/.exec(svg)?.[1] ?? '';
const labelOf = (svg: string): string => /^<svg [^>]*aria-label="([^"]*)"/.exec(svg)?.[1]?.replace(/&amp;/g, '&') ?? '';

/** The SVG pictures a slide's data card draws, in its order; none for a slide with no chart card (a title, a device card, a slide with no data card) or one that plays live. */
export function slideCharts(deck: Deck, slide: Slide): string[] {
  const i = deck.slides.findIndex((s) => s.id === slide.id), cs = copiedOf(deck.id)?.slides[i] as { tool?: { kind?: unknown; range?: unknown } } | undefined;
  if (playsLive(cs?.tool) || (isRecorded(cs?.tool) && !hasRecording(deck.id, slide.id, cs?.tool))) return [];
  let html = '';
  try {
    const card = createElement(ToolCard, { deck, slide });
    html = renderToStaticMarkup(createElement(ChartEnv.Provider, { value: PRINT }, card), { identifierPrefix: idPrefix(i) });
  } catch { return []; }
  const kind = String(cs?.tool?.kind ?? '');
  return [...html.matchAll(PICTURE)].map((m) => {
    const svg = m[1]!;
    if (kind === 'hvpg' || kind === 'reading') return withCaption(onThePage(svg), instrumentCaption(kind, labelOf(svg), headOf(svg)));
    if (kind === 'fibroscan') return withCaption(svg, instrumentCaption(kind, labelOf(svg), svg.includes('<image') ? 'map' : ''));
    return svg;
  });
}

/** The Doppler spectra the deck's slides print, drawn with the app's own shader ahead of the notes (print.tsx prepareSpectrum); a talk with none, or a device that cannot, prints the stand-in. */
async function spectraOf(deck: Deck): Promise<void> {
  const cs = copiedOf(deck.id), n = notesOf(deck.id);
  if (!cs || !n) return;
  const pal = paperPalette(paletteOf('light'));
  for (const [i, s] of deck.slides.entries()) {
    const tool = (cs.slides[i] as { tool?: { kind?: unknown } } | undefined)?.tool, note = n.doppler[s.id];
    if (tool?.kind !== 'doppler' || !note) continue;
    try { await prepareSpectrum(note, tool as DopTool, PRINT_CHART_W, pal); } catch { /* the stand-in prints */ }
  }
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
export async function deckCharts(deck: Deck): Promise<Map<string, string[]>> {
  await Promise.all([loadBakedDeck(deck.id), loadNotesDeck(deck.id)]).catch(() => undefined);
  const copied = copiedOf(deck.id);
  if (copied) { trustBaked(copied); trustNotes(copied); }
  await spectraOf(deck);
  await mapsOf(deck);
  const out = new Map<string, string[]>();
  for (const s of deck.slides) { const p = slideCharts(deck, s); if (p.length) out.set(s.id, p); }
  return out;
}
