// What a card prints now, as one small plain object: the readings, the status word, the span bar, and each verb's state. A card re-renders only when this changes (a number
// that moves by a tenth, a switch, a word), never for a frame that changes nothing it prints. Pure of React.
import { cardFor, shuntable, type Card, type Verb } from './cards.ts';
import type { Env, Reading, Status } from './read.ts';

export interface VerbSnap { show: boolean; text?: string; lines?: readonly string[]; share?: number; num?: number; on?: boolean; pick?: string | number; note?: string | null }
export interface Snap { title: string; value: Reading | null; status: Status; span: { a: number; b: number; d: number; ok: boolean; gone?: string } | null; verbs: VerbSnap[] }

/** A button that goes to the view the figure is already in has nothing to do there, so it is not drawn (Mohammad, 2 Dec: "why is there a button for sinusoid" on the sinusoid's own card). */
export const opensHere = (v: Verb, env: Env): boolean => !!v.opens && v.opens === env.view;
const r1 = (x: number) => Math.round(x * 10) / 10;
function verbSnap(card: Card, v: Verb, env: Env): VerbSnap {
  const show = (v.showIf ? v.showIf(env) : true) && !(v.type === 'button' && v.id === 'shunt' && !(card.edge && shuntable(card.edge))) && !opensHere(v, env);
  switch (v.type) {
    case 'read': case 'stat': return { show, text: v.value(env) };
    case 'about': return { show, lines: v.text(env) };
    case 'meter': return { show, share: Math.round(v.share(env) * 100) / 100 };
    case 'slider': { const x = v.own ? v.own.get() : v.get(env.p); return { show, num: x, text: v.format(x) }; }
    case 'toggle': return { show, on: v.get(env.p) };
    case 'seg': return { show, pick: v.get(env.p) };
    // (the cross-section prints the vessel's stenosis and thrombus: the card draws again when either changes, to the hundredth the sliders print)
    case 'figure': { const id = card.edge ?? '', st = env.p?.stenosis?.[id] || 0, th = env.p?.thrombus?.[id] || 0; return { show, text: `${Math.round(st * 100)}|${Math.round(th * 100)}` }; }
    case 'button': return { show, note: v.note ? v.note(env) : null };
    default: return { show };
  }
}

/** The card's printed state for an env, with numbers rounded to what they print (so an equal print is an equal snap). */
export function snapOf(card: Card, env: Env): Snap {
  const v = card.value(env);
  const span = card.span ? card.span.at(env) : null;
  return {
    title: card.titleAt?.(env.p) ?? card.title,
    value: v && { v: v.v, u: v.u, d: v.d ?? null, up: !!v.up },
    status: card.status ? card.status(env) : null,
    span: span && { a: r1(span.a), b: r1(span.b), d: r1(span.d), ok: span.ok && env.lens !== 'neutral', ...(span.gone ? { gone: span.gone } : null) },
    verbs: card.verbs.map((x) => verbSnap(card, x, env)),
  };
}
export const sameSnap = (a: Snap, b: Snap): boolean => JSON.stringify(a) === JSON.stringify(b);
export { cardFor };
