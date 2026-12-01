// Each slide's own chart on the printed speaker notes (owner, 1 Dec 2026: "I love the charts and figures in notes. Do it."). The slide's data card is rendered to markup with its
// charts set to print (Chart.tsx ChartEnv `print`): every chart writes the frame its card draws, from the card's own build and inputs, as one SVG picture. Nothing is drawn by a
// second hand, so the picture on paper is the card's picture. Rendered to markup, no effect runs: no device is claimed, no figure is touched, nothing on screen changes.
// Read with the notes page, as its own chunk (react-dom/server is no part of the first load).
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Deck, Slide } from '../../decks/schema.ts';
import { ChartEnv } from '../charts/Chart.tsx';
import { ToolCard } from '../talk/ToolCardBody.tsx';
import { loadBakedDeck, trustBaked } from '../charts/baked/store.ts';
import { copiedOf } from '../../decks/hp/deck.ts';
import { idPrefix } from '../charts/svg.ts';
import { INSTRUMENT_TOOLS } from '../../decks/charts.ts';

/** The width a printed chart is laid out at, px: the approved mock's (1 Dec), near a side card's chart on a Mac (the card is 340 px),
 *  so the words keep the sizes the card gives them. */
export const PRINT_CHART_W = 330;

const PRINT = { look: 'light', device: 'desktop', print: { w: PRINT_CHART_W } } as const;

const PICTURE = /<div data-print-chart="">(<svg[\s\S]*?<\/svg>)<\/div>/g;

/** The Tests devices that print as the slide leaves them (owner, 1 Dec 2026: "whatever cards we can add to the notes would be perfect to follow along"): the HVPG and procedure monitors with
 *  their tracing finished and every reading taken (HvpgTool, ReadingTool), and the FibroScan's stiffness bar from the slide's own reading (its elastogram is drawn on the GPU). */
export const PRINTS_AT_END: readonly string[] = ['hvpg', 'reading', 'fibroscan'];
/** The cards whose picture is a run the room watches play and that paper cannot show yet: the Doppler's spectrum, the abdominal ultrasound, the scope and its wall view (the other Tests devices,
 *  INSTRUMENT_TOOLS, one list), a procedure's graph and the beat-by-beat record. Their trace is the model's own seconds recorded live, or a picture drawn on the GPU; at rest they are an empty
 *  monitor ("Acquiring…") or a graph that stops at the start, so the page leaves them off rather than print a picture the room never sees still. Their numbers print in the On screen panel. */
const LIVE: readonly string[] = [...INSTRUMENT_TOOLS.filter((k) => !PRINTS_AT_END.includes(k)), 'evgraph'];
export function playsLive(tool: { kind?: unknown; range?: unknown } | null | undefined): boolean {
  const k = tool?.kind;
  return (typeof k === 'string' && LIVE.includes(k)) || (k === 'trace' && tool?.range === 'beats');
}

/** The SVG pictures a slide's data card draws, in its order; none for a slide with no chart card (a title, a device card, a slide with no data card) or one that plays live. */
export function slideCharts(deck: Deck, slide: Slide): string[] {
  const i = deck.slides.findIndex((s) => s.id === slide.id), cs = copiedOf(deck.id)?.slides[i] as { tool?: { kind?: unknown; range?: unknown } } | undefined;
  if (playsLive(cs?.tool)) return [];
  let html = '';
  try {
    const card = createElement(ToolCard, { deck, slide });
    html = renderToStaticMarkup(createElement(ChartEnv.Provider, { value: PRINT }, card), { identifierPrefix: idPrefix(i) });
  } catch { return []; }
  return [...html.matchAll(PICTURE)].map((m) => m[1]!);
}

/** Every slide's pictures, by slide id, once the talk's baked numbers are in (the card's first numbers; a talk with none prints its words alone). */
export async function deckCharts(deck: Deck): Promise<Map<string, string[]>> {
  await loadBakedDeck(deck.id).catch(() => undefined);
  const copied = copiedOf(deck.id);
  if (copied) trustBaked(copied);
  const out = new Map<string, string[]>();
  for (const s of deck.slides) { const p = slideCharts(deck, s); if (p.length) out.set(s.id, p); }
  return out;
}
