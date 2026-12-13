// The plain-DOM half of the one fade (src/ui/fade.tsx, which re-exports it with its React half and loads fade.css): the attributes of something that comes and goes, and the
// one way a node that must go leaves (it fades where it stands, then is taken away). In a .ts file so a plain-DOM caller (the notes' figure sheet, deck/figures/run.ts) and
// node's tests can read it. tests/no-pop.test.ts counts this file and fade.tsx as the one place a node may go.
export type FadeAxis = 'x' | 'y';
export interface FadeAttrs { 'data-fade': 'on' | 'off'; 'data-fade-axis'?: FadeAxis; inert?: true }

/** The attributes of an element that is shown (`on`) or on its way out; spread them onto it. `axis` makes it give its room back too (then its content goes in `<span className="fade-in">`). */
export function fadeAttrs(on: boolean, axis?: FadeAxis): FadeAttrs {
  const a: FadeAttrs = { 'data-fade': on ? 'on' : 'off' };
  if (axis) a['data-fade-axis'] = axis;
  if (!on) a.inert = true;
  return a;
}
/** A node that only stands for something already gone (a ghost: the last picture of a view that was swapped away, surface/ViewSwap.tsx) fades out where it stands and is then
 *  taken away, the one place such a node goes (tests/no-pop.test.ts). `ms` on `easing`; it goes at the latest a little after, if its animation never ends. Returns a cancel that takes it now. */
export function fadeAway(el: HTMLElement, ms: number, easing: string, after: (fn: () => void, ms: number) => unknown): () => void {
  let gone = false;
  const go = () => { if (gone) return; gone = true; el.remove(); };
  if (typeof el.animate !== 'function') { go(); return go; }
  const a = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing, fill: 'forwards' });
  a.onfinish = go; a.oncancel = go;
  after(go, ms + 240);
  return go;
}
