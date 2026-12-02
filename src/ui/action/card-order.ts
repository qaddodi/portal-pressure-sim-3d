// Where a tap-anything card puts its parts, so a slider never moves under the pointer (Mohammad, 2 Dec 2026: "when I move sliders new sentences pop up and the card changes in size and the sliders
// get out of my hand/mouse view"). The cause was one rule broken on every card with a slider and a state-dependent sentence (the Sinusoid's "Capillarization: ..." line, the portal triad's, the
// central vein's): the sentence printed ABOVE the slider on a card that grows downward, so each new line pushed the slider away.
//
// The rule, from first principles: a card grows on one side (a side card from its top edge, down; a phone's sheet from its foot, up), so a control holds still when nothing that can change height
// stands between it and the edge the card is fixed to. Parts whose height can change with the state (the state notes: every sentence after a card's first) therefore go on the growing side of
// the controls: under them on a side card, over them on a sheet. Everything between a control and the fixed edge is a part that never changes height. One table, read by the card to lay itself out
// and by tests/card-sliders-hold-still.test.ts to hold every card to it.
import type { Card, Verb } from './cards.ts';

/** The parts of a card, each one block of the face. */
export type Block = 'head' | 'value' | 'read' | 'lead' | 'notes' | 'panel' | 'ctl' | 'act';

/** The blocks top to bottom. A side card is fixed at its top edge and grows down: the notes come after the controls. A sheet is fixed at its foot and grows up: the notes come before them. */
export const blockOrder = (bottom: boolean): readonly Block[] =>
  bottom ? ['head', 'value', 'read', 'lead', 'notes', 'panel', 'ctl', 'act'] : ['head', 'value', 'read', 'lead', 'panel', 'ctl', 'notes', 'act'];

/** A card's about text in two: the first sentence says what the part is and never changes; every later one is a note that comes and goes with the state. */
export const aboutLead = (lines: readonly string[]): readonly string[] => lines.slice(0, 1);
export const aboutNotes = (lines: readonly string[]): readonly string[] => lines.slice(1);

/** The block a verb prints in (its notes are the 'notes' block, which only an about verb has). */
export const blockOf = (v: Verb): Block => v.type === 'read' || v.type === 'stat' ? 'read' : v.type === 'about' ? 'lead' : v.type === 'panel' ? 'panel'
  : v.type === 'button' || v.type === 'link' ? 'act' : 'ctl';

/** The blocks of a card whose height can change with the state: the notes of an about verb; a reading, a control or an action drawn only while a condition holds (`showIf`), unless one that is
 * always drawn keeps its row from collapsing (an actions row with a button that is always there keeps its height). */
export function variableBlocks(card: Card): Set<Block> {
  const out = new Set<Block>();
  const by = new Map<Block, Verb[]>();
  for (const v of card.verbs) { const b = blockOf(v); by.set(b, [...(by.get(b) ?? []), v]); }
  if (card.verbs.some((v) => v.type === 'about')) out.add('notes');
  for (const [b, vs] of by) {
    if (b === 'lead') continue;
    const always = vs.some((v) => !v.showIf);
    // (a row of readings that wraps changes height when one comes and goes; a row of actions or controls with one always there keeps its row)
    if (vs.some((v) => v.showIf) && (!always || b === 'read')) out.add(b);
  }
  return out;
}

/** The first control block that holds a slider, or null for a card with none. */
export const hasSlider = (card: Card): boolean => card.verbs.some((v) => v.type === 'slider');

/** The blocks that stand between the card's fixed edge and its controls, in the layout: a variable one among them moves a slider when it changes. Empty means the sliders hold still. */
export function blocksThatMoveSliders(card: Card, bottom: boolean): Block[] {
  if (!hasSlider(card)) return [];
  const order = blockOrder(bottom), at = order.indexOf('ctl'), variable = variableBlocks(card);
  const between = bottom ? order.slice(at + 1) : order.slice(0, at);   // (a sheet is fixed at its foot: what is under the controls; a side card at its top: what is over them)
  return between.filter((b) => variable.has(b));
}

/** One block of a card as drawn now: which of the card's verbs print in it (by index) and, for the notes, the sentences. */
export interface Placed { block: Block; verbs: number[]; notes: string[] }

/** What a card draws now, block by block in the order the layout gives: the one function the card's face lays itself out by, so the order the tests hold is the order on the screen. */
export function layoutOf(card: Card, shown: readonly { show: boolean; lines?: readonly string[] }[], bottom: boolean): Placed[] {
  const placed = new Map<Block, Placed>(blockOrder(bottom).map((b) => [b, { block: b, verbs: [], notes: [] }]));
  card.verbs.forEach((v, i) => {
    const s = shown[i];
    if (!s?.show) return;
    placed.get(blockOf(v))!.verbs.push(i);
    if (v.type === 'about') placed.get('notes')!.notes.push(...aboutNotes(s.lines ?? []));
  });
  return blockOrder(bottom).map((b) => placed.get(b)!);
}
