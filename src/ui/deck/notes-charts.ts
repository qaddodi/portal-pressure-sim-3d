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

/** The cards whose picture is a run the room watches play: every Tests device (INSTRUMENT_TOOLS, one list: the HVPG and procedure monitors, the Doppler's spectrum, the FibroScan's
 *  shear wave, the scope), a procedure's graph and the beat-by-beat record. At rest, before it plays, it is an empty monitor ("Acquiring…", "– kPa") or a graph that stops at the
 *  start, so the page leaves it off rather than print a picture the room never sees still. */
const LIVE: readonly string[] = [...INSTRUMENT_TOOLS, 'evgraph'];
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
