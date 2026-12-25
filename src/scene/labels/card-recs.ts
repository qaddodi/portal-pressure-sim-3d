// What the figure's cards keep for each tag between frames (figure-cards.ts): its elements, its place, and where each part last stood, so what leaves fades there.
import type { FigCaliper, FigCard, FigSpan, CardOut } from './figure-cards.ts';
import type { Tag, TagLead } from './tag-dom.ts';

export type Four = [number, number, number, number];
type Point = { x: number; y: number };

export interface Lead {
  root: HTMLElement; lines: HTMLElement[]; dots: HTMLElement[]; tx: string[];
  /** each leader's presence 0..1, eased: a leader that goes shrinks to nothing, it is never switched off */
  k: number[]; kd: number[];
  /** the translate and turn, and the length, each line last stood at, and where each dot stood (they shrink in place) */
  at: string[]; len: number[]; dotAt: string[];
}
export interface Ring {
  root: HTMLElement; ring: HTMLElement; line: HTMLElement; tx: string; key: string; ltx: string;
  /** the leader's presence 0..1, eased */
  k: number;
  /** where the leader last stood (translate and turn), so it shrinks in place */
  at: string; len: number;
}
/** What every tag keeps for its ride: where its point stood when it was solved (`from`), the place it is drawn at this frame (`draw`: the solved place carried by the point's drift),
 *  and the place it must move to once it has faded out (`next`: a placement at rest that could not keep its carried place). */
export interface Riding {
  from?: Point | null; draw?: CardOut | null; next?: CardOut | null; nextFrom?: Point | null; nextWh?: string | undefined;
  /** its words' size when solved */
  wh?: string | undefined;
}
export interface Rec extends Riding {
  card: Tag; spec: FigCard; a: number; box: CardOut | null; sig: string;
  /** the colour the card was last written in */
  look?: string;
  root: HTMLElement; lead?: Lead; co?: Ring; plain?: boolean;
}
export interface SpanRec extends Riding {
  root: HTMLElement; segs: HTMLElement[]; tx: string[]; card: Tag; lead: TagLead; spec: FigSpan; a: number; box: CardOut | null;
  /** its line's strokes as they stood last (it fades out there) */
  strokes?: Four[] | undefined;
}
export interface CalRec extends Riding {
  root: HTMLElement; line: HTMLElement; ticks: [HTMLElement, HTMLElement]; tickTx: string; card: Tag; lead: TagLead; spec: FigCaliper; a: number; tx: string; box: CardOut | null;
  /** where its two ends stood last (it fades out there) */
  ends?: Four | undefined;
}

/** A ring's opacity, written on its own pieces (the ring and its leader). */
export function fadeRing(co: Ring, a: number): void {
  const o = String(Math.round(a * 1000) / 1000);
  if (co.ring.style.opacity !== o) { co.ring.style.opacity = o; co.line.style.opacity = o; }
}
/** A caliper's or span's three nodes, taken out together (only once it is at opacity 0, or the layer is going): the one place they leave. */
export function takeOut(r: { root: Element; card: Tag; lead: TagLead }): void { for (const n of [r.root, r.card.root, r.lead.root]) n.remove(); }
