// The slide's own controls for the hand (docs/approved/lecture-remote.md): read off the cards standing on the computer and worked there by the same press a finger or a mouse makes,
// so a control does on the phone exactly what it does on the big screen.
import { FAR_HOLD } from './far-hold.ts';
import type { Knob } from './remote-wire.ts';

export interface Read { knob: Knob; press(i: number): void; set(v: number): void; hold(on: boolean): void }
const CARD = '.dk-card[data-card]:not([data-phase="out"])';
/** An element's words as they are read: a number's kept room (a hidden copy of it) is not among them. */
const read = (n: Node): string => (n instanceof Element && n.getAttribute('aria-hidden') === 'true' ? '' : n.childNodes.length ? Array.from(n.childNodes, read).join('') : n.textContent ?? '');
const words = (e: Element | null | undefined): string => (e ? Array.from(e.childNodes, read).join('') : '').replace(/\s+/g, ' ').trim();
const none = { press: () => {}, set: () => {}, hold: () => {} };
const idle = (e: Element): boolean => !!e.closest('[inert], [aria-hidden="true"]');
/** Longer answers than this stand one under the other. */
const SHORT = 14;

function buttons(head: string, els: HTMLElement[], on: string, long: 'rows' | 'asks' | null = null): Read {
  const full = (e: Element) => e.getAttribute('data-full') ?? words(e);
  // (a row whose names are too long for the hand takes the short ones the card has for a narrow row)
  const brief = !long && els.some((e) => full(e).length > SHORT);
  const opts = els.map((e) => ({ t: (brief ? e.getAttribute('data-short') : null) ?? full(e), on: e.getAttribute(on) === 'true' }));
  const k = long ?? (opts.some((o) => o.t.length > SHORT) || opts.length > 4 ? 'rows' : 'pick');
  return { ...none, knob: { k, head, opts }, press: (i) => { els[i]?.click(); } };
}
function slider(e: HTMLInputElement, head: string): Read {
  const knob: Knob = { k: 'slide', head, min: +e.min, max: +e.max, step: +e.step || 1, v: +e.value, say: e.getAttribute('aria-valuetext') ?? e.value };
  return { ...none, knob, set: (v) => {
    // (a field React owns hears a value only through the browser's own setter)
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(e, String(Math.min(+e.max, Math.max(+e.min, v))));
    e.dispatchEvent(new Event('input', { bubbles: true }));
  } };
}

/** The controls of the cards standing now, in the order they stand. */
export function readKnobs(root: ParentNode = document): Read[] {
  const out: Read[] = [];
  for (const card of root.querySelectorAll(CARD)) {
    for (const e of card.querySelectorAll<HTMLElement>('.pz-ab, .pz-wi input[type="range"], .pz-int-guess input[type="range"], .pz-int-go')) {
      if (idle(e)) continue;
      if (e.matches('.pz-strain')) { const hold = (on: boolean) => { e.dispatchEvent(new CustomEvent(FAR_HOLD, { detail: on })); };
        out.push({ ...none, knob: { k: 'hold', head: words(e) }, hold });
      }
      else if (e.matches('.pz-ab')) {
        const asks = e.matches('.pz-int-opts'), head = asks ? '' : words(e.parentElement?.querySelector(':scope > .pz-ab-k')) || e.getAttribute('aria-label') || '';
        out.push(buttons(head, [...e.querySelectorAll<HTMLElement>('button')], 'aria-pressed', asks ? 'rows' : null));
      } else if (e instanceof HTMLInputElement) out.push(slider(e, e.getAttribute('aria-label') ?? ''));
      else out.push(buttons('', [e], 'aria-pressed'));
    }
    const asked = [...card.querySelectorAll<HTMLElement>('button.pzc-q')];
    if (asked.length) out.push(buttons('', asked, 'aria-expanded', 'asks'));
  }
  return out;
}

/** What makes it the same set of controls: a slider moved or another button chosen does not. */
export const shapeOf = (knobs: readonly Knob[]): string =>
  JSON.stringify(knobs.map((x) => ('opts' in x ? [x.k, x.head, x.opts.map((o) => o.t)] : x.k === 'slide' ? [x.k, x.head, x.min, x.max] : [x.k, x.head])));
