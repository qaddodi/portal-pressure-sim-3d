// The pinned column's one glide (card rec 6, 1 Dec: "Pinned cards jump to their new place"). Whatever moves a card in the column (a card above it removed, pinned, swapped, a slot opened
// for a drag, an upper card taking a new height), the card is drawn where it stood and eases to where it stands now: the layout moves at once, the picture follows by `transform`
// alone (the one per-frame write the app allows), so nothing ever jumps. A card that is new to the column has no place to come from and fades in on its own.
import { readMetric } from '../layout-snap.ts';
import { D_SMALL, EASE_MOVE } from '../motion.ts';

/** How far each card moved since the last look, px (down is positive), for the cards in both looks that moved a pixel or more. Pure. */
export function glideDeltas(was: ReadonlyMap<string, number>, now: ReadonlyMap<string, number>): [string, number][] {
  const out: [string, number][] = [];
  for (const [k, y] of now) { const y0 = was.get(k); if (y0 != null && Math.abs(y - y0) >= 1) out.push([k, y - y0]); }
  return out;
}

/** The key a column child glides by: its card, or its own glide name (the readings row). */
const keyOf = (c: HTMLElement): string | null => c.dataset.card ?? c.dataset.glide ?? null;

/** Watches column `el`: `look()` reads its children's tops (offsetTop, which a transform never changes) and eases every one that moved from where it stood. Call it from a layout effect and from
 *  a resize observer's delivery (both run before the paint, so the jump is never drawn). An animation already running is added to, never cut: the card carries on from where it is drawn. */
const reducedNow = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export function columnGlide(el: HTMLElement, reduced: () => boolean = reducedNow): { look(): void } {
  let tops = new Map<string, number>();
  return {
    look() {
      const now = new Map<string, number>(), els = new Map<string, HTMLElement>();
      for (const c of el.children) {
        const h = c as HTMLElement, k = keyOf(h);
        if (k && !h.classList.contains('leaving') && !h.classList.contains('lifted') && !h.classList.contains('off')) { now.set(k, readMetric(h, 'offsetTop')); els.set(k, h); }
      }
      if (!reduced()) {
        for (const [k, dy] of glideDeltas(tops, now)) {
          const c = els.get(k);
          if (c && typeof c.animate === 'function') {
            c.animate([{ transform: `translateY(${-dy}px)` }, { transform: 'translateY(0)' }], { duration: D_SMALL, easing: EASE_MOVE, composite: 'add' });
          }
        }
      }
      tops = now;
    },
  };
}
