// The pinned column's one glide (card rec 6, 1 Dec: "Pinned cards jump to their new place"). Whatever moves a card in the column (a card above it removed, pinned, swapped, a slot opened
// for a drag, an upper card taking a new height), the card is drawn where it stood and eases to where it stands now: the layout moves at once, the picture follows by `transform`
// alone (the one per-frame write the app allows), so nothing ever jumps. A card that is new to the column has no place to come from and fades in on its own.
import { readMetric } from '../layout-snap.ts';
import { D_SMALL, D_SURFACE, EASE_MOVE } from '../motion.ts';
import { LOCK_WAIT_MS } from './card-lock.ts';
import { CM_WORDS, type CmGroup, type CmRow } from '../shell/context-menu/model.ts';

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
export const reducedNow = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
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

// ── Pin flies to its place (Opus card review, rec 82, 1 Dec 2026). A drop glides into the slot the column opens (card rec 7); Pin takes the same path, so the card is never found
// across the screen from where it was pressed: a still of the gallery card (WidgetsUi.tsx stillOf) lifts off it, glides to the slot and lands. A reading pinned from the gallery flies
// to its tile's place in the column the same way (ReadingsUi.tsx). The still is moved by `transform` alone; nothing reads layout while it moves.

/** A box on screen, px (a DOMRect's left, top, width, height). */
export interface FlyBox { left: number; top: number; width: number; height: number }
/** The still's path from the box it was lifted off to the box it lands in: a translate there, scaled by the two widths (a pinned card is its gallery card's width, so 1; a reading tile
 *  may differ by a pixel or two). The still's transform-origin is its top left. Pure. */
export function flyFrames(from: FlyBox, to: FlyBox): Keyframe[] {
  const s = from.width > 0 && to.width > 0 ? Math.round((to.width / from.width) * 1000) / 1000 : 1;
  return [
    { transform: `translate(${Math.round(from.left)}px, ${Math.round(from.top)}px) scale(1)` },
    { transform: `translate(${Math.round(to.left)}px, ${Math.round(to.top)}px) scale(${s})` },
  ];
}
/** Where Pin lands a card in the column: under the last card that stands in it (the cards waiting off the column, rec 43, stay under it, so the card pinned is the one you see), or,
 *  with no room, onto the lowest standing card (a swap, as the gallery's note says: "Pin swaps the lowest card"). `stand`: how many pinned cards stand in the column. Pure. */
export function pinAim(pinnedCount: number, stand: number, fits: boolean): number {
  const standing = Math.max(0, Math.min(stand, pinnedCount));
  return fits ? standing : Math.max(0, standing - 1);
}
/** Glides `still` (position fixed at 0,0, transform-origin top left) from box `from` to box `to` over `ms`, then calls `done` once. Returns a cancel, which also calls nothing. */
export function flyStill(still: HTMLElement, from: FlyBox, to: FlyBox, ms: number, easing: string, done: () => void): () => void {
  const [a, b] = flyFrames(from, to) as [Keyframe, Keyframe];
  still.style.transformOrigin = '0 0';
  still.style.transform = String(a.transform);
  if (typeof still.animate !== 'function') { still.style.transform = String(b.transform); done(); return () => undefined; }
  let live = true;
  const run = still.animate([a, b], { duration: ms, easing, fill: 'forwards' });
  const end = () => { if (live) { live = false; done(); } };
  run.finished.then(end).catch(() => undefined);
  return () => { live = false; run.cancel(); };
}
/** The longest a still waits over its landing place, ms: past the card lock's own wait (LOCK_WAIT_MS, by when a card always shows) by a surface's time. */
export const LAND_MAX_MS = LOCK_WAIT_MS + D_SURFACE;
/** Calls `done` once the element `find()` returns is in the page and drawn (no `data-wait`: its pictures have drawn, card-lock.ts), or after `maxMs`, whichever is first: the still that
 *  flew to it stands over its place until then, so the card is never seen missing between the still going and the card showing. `watch(look)` calls `look` on every change under the
 *  column (a MutationObserver in the page; node's tests pass their own) and returns its stop. `maxMs` is longer than the card lock's own wait, so the card always shows first. Returns a cancel. */
export function whenDrawn(find: () => HTMLElement | null, watch: (look: () => void) => () => void, maxMs: number, done: () => void,
  after: (fn: () => void, ms: number) => () => void): () => void {
  let live = true, unwatch: () => void = () => undefined, stopT: () => void = () => undefined;
  const finish = () => { if (!live) return; live = false; unwatch(); stopT(); done(); };
  const look = () => { const el = find(); if (el && !el.hasAttribute('data-wait')) finish(); };
  look();
  if (!live) return () => undefined;
  unwatch = watch(look);
  stopT = after(finish, maxMs);
  return () => { live = false; unwatch(); stopT(); };
}
/** The page's watch for whenDrawn: every child, class and data-wait change under `root`. */
export const watchTree = (root: HTMLElement) => (look: () => void): (() => void) => {
  if (typeof MutationObserver !== 'function') return () => undefined;
  const mo = new MutationObserver(look);
  mo.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-wait', 'class'] });
  return () => mo.disconnect();
};

// ── A card's own menu and keys (Opus card review, rec 85, 1 Dec 2026). A right-click on a card (Mac) opens the app's menu (shell/context-menu, the approved look) with the card's own
// rows; a focused pinned card moves up and down the column with Alt and the arrow keys. Pure: which rows, and where a move lands.

/** Where a pinned card at `index` lands moved by `dir` (-1 up, 1 down) among the `standing` cards that stand in the column, as pinInto's place counted without it; null: it cannot go that way. */
export function moveAim(index: number, dir: -1 | 1, standing: number): number | null {
  const to = index + dir;
  return index < 0 || index >= standing || to < 0 || to >= standing ? null : to;
}
/** A widget card's rows, in the menu's one group: Card settings (where the card has a back; Back to the card while it shows it), Pin or Remove, then Move up and Move down where a pinned card can
 *  go that way (their keys at the right). `index`: the card's place among the pinned cards (-1: not pinned); `standing`: how many stand in the column. */
export function cardMenu(o: { back: boolean; face: 'front' | 'back'; index: number; standing: number }): CmGroup[] {
  const rows: CmRow[] = [];
  if (o.back) rows.push({ id: 'card-back', label: o.face === 'back' ? CM_WORDS.cardFront : CM_WORDS.cardBack });
  rows.push(o.index >= 0 ? { id: 'card-remove', label: CM_WORDS.cardRemove } : { id: 'card-pin', label: CM_WORDS.cardPin });
  if (moveAim(o.index, -1, o.standing) != null) rows.push({ id: 'card-up', label: CM_WORDS.cardUp, hint: CM_WORDS.upKeys });
  if (moveAim(o.index, 1, o.standing) != null) rows.push({ id: 'card-down', label: CM_WORDS.cardDown, hint: CM_WORDS.downKeys });
  return [{ title: null, rows }];
}
