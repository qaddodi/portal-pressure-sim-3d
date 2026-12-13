// The one rule for when a slide's cards are let in (CardLayer `go`), and the words for what is holding them.
// Before 13 Dec the rule was one long boolean in the card layer, so a card that waited 8 s (iPhone captures 05980cbe: "talk: the start cover is gone" at 241 ms, "talk: a card is in" at 8176 ms,
// nothing logged between) could not say which gate held it, nor whether it came in because everything was ready or because a give-up (arrival.ts) let it through.
// Pure, so a test can hold every gate; the layer calls `arrivalGate` and publishes the answer (arrival-timing.ts `noteGate`), the capture's log prints it.

/** What the layer knows about one slide's arrival, gate by gate. */
export interface GateIn {
  /** the page's fonts are in */
  fonts: boolean;
  /** the layer is still negotiating the cards' sizes: which step (ladder, fit, words' fit, pages, rows, the walk of pages), or '' */
  growing: string;
  /** the numbers of the slide's state are in, and the give-up for them has run */
  numbers: boolean; numbersGaveUp: boolean;
  /** every card measured at the step now showing, and why not (measureWhy) */
  measured: boolean; measuredWhy: readonly string[];
  /** the slide's give-up (arrival.ts NET_MS) has run */
  late: boolean;
  /** the instrument's Tests pane is a chunk that has not arrived, and the pane's own give-up (PANE_MS) */
  paneWaits: boolean; panesIn: boolean; paneLate: boolean;
  /** every wanted card has its place */
  placed: boolean;
}

export interface GateOut {
  /** the cards come in */
  open: boolean;
  /** the gates that are shut right now, each with its reason ('' list when open) */
  held: string[];
  /** the gates a give-up let through: the cards came in as they are */
  net: string[];
}

export function arrivalGate(g: GateIn): GateOut {
  const held: string[] = [], net: string[] = [];
  if (!g.fonts) held.push('fonts');
  if (g.growing) held.push(`sizes (${g.growing})`);
  if (!g.numbers) (g.numbersGaveUp ? net : held).push('numbers (the slide\'s state is not in)');
  if (!g.measured) {
    const why = `measure (${g.measuredWhy.join('; ') || 'not measured'})`;
    (g.late && !g.paneWaits ? net : held).push(why);
  }
  if (!g.panesIn) (g.paneLate ? net : held).push('instrument pane code');
  if (!g.placed) (g.late ? net : held).push('places');
  return { open: held.length === 0, held, net: held.length === 0 ? net : [] };
}

/** One card's measure as the layer reads it, for the words of `arrivalGate`. `docked` is a data card put away (not measured). */
export interface MeasureIn { slot: string; h: number; sigOk: boolean; open: number; fontsOk: boolean | undefined; settleLeft: number; docked: boolean }

/** Why this card is not measured yet, in the order the layer judges it; '' when it is. */
export function measureWhy(n: MeasureIn): string {
  if (n.docked && n.slot === 'data') return '';
  if (!(n.h > 0)) return `${n.slot} card not measured`;
  if (!n.sigOk) return `${n.slot} card measured at an older step`;
  if (n.open > 0) return `${n.slot} card has ${n.open} chart or pane not drawn`;
  if (n.fontsOk === false) return `${n.slot} card measured while a font was loading`;
  if (n.settleLeft > 0) return `${n.slot} card height still moving`;
  return '';
}

/** The words the capture's log and ?perf print for a held set. */
export const heldText = (held: readonly string[]): string => (held.length ? held.join(' + ') : 'nothing');
