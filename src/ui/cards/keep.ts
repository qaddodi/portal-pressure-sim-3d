// Which data card stays on screen when the slide changes: keepData, ported (b3058ef3). A slide whose data card is the very same instrument and tiles as the one before it
// keeps that card: it stays where it is, live, and only the words card swaps. Here a card is named by its KEY, so "the same card" is "the same key": every stop gets the key of the
// slide before it when that card is kept, else a key of its own. The chain is worked out from the start of the deck, so a Back lands on the same keys a Next left.
import type { Deck, Slide } from '../../decks/schema.ts';
import type { Stop } from '../deck/presenter-machine.ts';
import { copiedSlideOf } from '../../decks/hp/copied-of.ts';
import { hasToolChart, hasVisualChart } from '../../decks/charts.ts';
import { splitPages, FIRST } from '../../decks/overlay.ts';

type F = Record<string, unknown> & { tool?: { kind?: string; range?: string; catheter?: unknown } | null };

// Fields that stop a card being kept: a time-lapse, the catheter or a live procedure driving the screen, a case card, a question card, a held question (OWN).
const OWN = ['visual', 'lapse', 'cath', 'monitor', 'procedure', 'vignette', 'question', 'hold'];
const cathCard = (s: F) => ['free', 'wedge', 'result'].includes(String(s.cath)) && s.tool?.kind === 'hvpg' && !!s.tool.catheter;
const readCard = (s: F) => s.tool?.kind === 'reading' && !!s.procedure;
const ownData = (s: F | null) => !s || OWN.some((k) => k !== 'lapse' && s[k] && !(k === 'cath' && cathCard(s)) && !(k === 'procedure' && readCard(s)));
type Tool = F['tool'];
const records = (t: Tool) => !!t && (t.kind === 'doppler' || t.kind === 'vitals' || (t.kind === 'trace' && t.range === 'beats'));
const drawn = (t: Tool) => !!t && (t.kind === 'flowtime' || t.kind === 'evgraph' || (t.kind === 'trace' && t.range !== 'beats'));
/** Whether the data card's instrument can ride a change of patient (it reads the live model, which eases from the old patient to the new). */
export const eases = (t: Tool) => !records(t) && !drawn(t);

const fieldsOf = (deck: Deck, slide: Slide): F => ({ ...slide, ...(copiedSlideOf(deck.id, slide) ?? {}) }) as unknown as F;

/** A slide's data card as its build reads it: the instrument and its options, the tiles, the card's title and clock. Null when the slide has none (dataPlan). */
export function dataPlan(s: F | null): string | null {
  if (!s || s.visual || !(s.data === 'tiles' || s.tool || s.tiles || s.table || s.ladder)) return null;
  return JSON.stringify([s.tool ?? null, s.data ?? null, s.tiles ?? null, s.table ?? null, s.ladder ?? null, s.clock ?? null, s.dataTitle ?? '', !!s.hvpgResp]);
}
/** The patient changes with this slide (it names a preset or its own parameters): the `swap`. */
const swaps = (s: F) => !!(s.preset || s.params);

// Fields whose slide draws the screen itself: nothing is kept through them.
const LIVE = ['visual', 'lapse', 'cath', 'monitor', 'hold'];
const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const adds = (a: readonly unknown[], b: readonly unknown[]) => { const has = new Set(b.map((x) => JSON.stringify(x))); return a.every((x) => has.has(JSON.stringify(x))); };

/** Whether the next slide's card is this one with more in it, so it stays where it is and fills (his "if it just needs to add data to itself", 26 Dec), a question or case slide included. */
export function fills(prev: F, next: F): boolean {
  const a = prev.tool as Record<string, unknown> | null | undefined, b = next.tool as Record<string, unknown> | null | undefined;
  if (!a || !b || a.kind !== b.kind || prev.visual || next.visual || LIVE.some((k) => prev[k] || next[k])) return false;
  // the flowsheet adds a column a step of one course; the SAAG plane adds a point a diagnosis
  if (a.course || b.course) return same(a.course, b.course) && !a.pressures === !b.pressures && same(a.title, b.title);
  if (a.kind === 'saag') return adds([...list(a.of), ...list(a.extra)], [...list(b.of), ...list(b.extra)]);
  // the very same card of the same patient, with no reading taken away (a procedure still owns the screen)
  if (prev.procedure || next.procedure) return false;
  const rest = (s: F) => [s.tool, s.data, s.table, s.ladder, s.clock, s.dataTitle ?? '', !!s.hvpgResp];
  return !swaps(next) && same(rest(prev), rest(next)) && adds(list(prev.tiles), list(next.tiles));
}

// `next` is the next part of the slide that `prev` is a part of (a slide cut into several, decks/overlay.ts: `brto`, `brto-2`).
// A slide's later parts stand on the same figure and keep the same instrument card; what the first part owns (a procedure
// and its words) has played, and the later part continues it. Pure.
export const isNextPart = (deckId: string, prevId: string, nextId: string): boolean => {
  const base = nextId.replace(/-\d+$/, '');
  return base !== nextId && splitPages()[`${deckId}/${base}`] != null && (prevId === base || prevId.startsWith(`${base}-`));
};

// keepData for a slide pair. `part`: next is the next part of prev's slide. What the cut gives the first part only (FIRST:
// a procedure, a time-lapse, a question, the patient) does not stop the card being kept: the later part has none of it, and the
// card goes on with the instrument it drew.
export function keepData(prev: F, next: F, part = false): boolean {
  const from = dataPlan(prev), to = dataPlan(next);
  const rest = part ? (Object.fromEntries(Object.entries(prev).filter(([k]) => !(FIRST as readonly string[]).includes(k))) as F) : prev;
  if (from && to && fills(rest, next)) return true;
  if (!from || !to || from !== to || ownData(rest) || ownData(next)) return false;
  const swap = swaps(next);
  // (a time-lapse slide whose instrument rides a change of patient keeps the card too: the chart draws the days into it; Mohammad 28 Nov, Hyperdynamic 2 to 3)
  if (next.lapse && !eases(next.tool)) return false;
  if (rest.lapse && !eases(prev.tool)) return false;
  return !swap || eases(next.tool);
}

/** What a stop's data card is: its key, its kind, and the stop whose slide the card shows (an instrument the slide has itself, or the one a slide with none carries on). */
export interface DataAt { key: string; kind: 'ladder' | 'table'; from: number }

/** The data card at every stop of a talk (null where the stop has none). A slide with its own instrument keeps the one before it where keepData does. Mohammad, 20 Nov: a slide with
 *  no instrument of its own does not take the card away either, unless a case, a lapse, a catheter, a procedure, a question or a change of patient needs the screen: the card stays as it was
 *  and only the words change (the 3D app is allowed to be better than clearing it). */
export function dataKeys(deck: Deck, stops: Stop[]): (DataAt | null)[] {
  const out: (DataAt | null)[] = [];
  let prev: F | null = null, prevSlide: Slide | null = null, held: DataAt | null = null;
  stops.forEach((st, i) => {
    if (st.kind !== 'slide') { out.push(null); prev = null; prevSlide = null; held = null; return; }
    const f = fieldsOf(deck, st.slide), s = st.slide;
    const kind = s.cardLater ? null : s.ladder || s.tiles || hasToolChart(s) ? 'ladder' : s.table || hasVisualChart(s) ? 'table' : null;
    if (!kind) {
      // no instrument of its own: the one on screen stays unless this slide needs the screen
      // (an earlier part of a slide cut words first holds no card over either: its own card comes with the last part, decks/screen-cuts.ts)
      const needs = OWN.some((k) => f[k]) || swaps(f) || !!s.cardLater;
      if (held && !needs) { out.push(held); return; }
      out.push(null); prev = null; held = null; return;
    }
    const kept = prev && held && keepData(prev, f, !!prevSlide && isNextPart(deck.id, prevSlide.id, s.id)) ? held : null;
    const at: DataAt = kept ? { ...kept, from: i } : { key: kind === 'table' ? `table:${s.id}` : hasToolChart(s) ? `tool:${s.id}` : 'ladder', kind, from: i };
    out.push(at); prev = f; prevSlide = s; held = at;
  });
  return out;
}
