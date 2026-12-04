// The scope view's one way to shut by hand: a tap or click anywhere outside it (Mohammad, 4 Dec 2026: "That [X] is hideous. Just remove it. It's obvious if we click or tap outside the
// scope view closes"). Read from pointer events, never `click`: the figure's canvas cancels its touchstart (scene/gesture/controller.ts, against iOS's loupe), and a touch whose touchstart
// was cancelled sends no click, so on an iPhone and an iPad a tap on the figure never reached the old click listener. A tap is one finger or the main mouse button, down and up within
// TAP_SLOP px with no second pointer down in between (a pan, a pinch or a turn of the figure never shuts it). Taps on the scope view itself and on its ring keep their own buttons.
// Escape shuts it too (a talk's Esc order, deck/useDeckInput.ts): `scopeLens` is how the keys reach it.

/** How far a press may travel and still be a tap, px (the old click rule's). */
export const TAP_SLOP = 8;
/** What is the scope view's own: a tap there is its own button's (the disc shuts it, the ring opens or shuts it). */
export const LENS_OWN = '.pz-lens-disc, .pz-lens-hit';

export interface TapPtr { pointerId: number; pointerType: string; button: number; clientX: number; clientY: number; target: unknown }

/** A tap tracker: `down` and `up` from the window's capture phase; `up` answers whether that press was a tap outside the scope view. `cancel` drops a pointer the browser took. */
export function tapOutside(inside: (t: unknown) => boolean) {
  const downs = new Map<number, { x: number; y: number; multi: boolean }>();
  return {
    down(e: TapPtr): void {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const multi = downs.size > 0;
      for (const d of downs.values()) d.multi = true;
      downs.set(e.pointerId, { x: e.clientX, y: e.clientY, multi });
    },
    up(e: TapPtr): boolean {
      const d = downs.get(e.pointerId);
      downs.delete(e.pointerId);
      if (!d || d.multi) return false;
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > TAP_SLOP) return false;
      return !inside(e.target);
    },
    cancel(e: { pointerId: number }): void { downs.delete(e.pointerId); },
  };
}

/** How long a tap outside waits before it shuts the lens, real ms: long enough for the tap's own click to land, so a tap that zooms a card is known to be one. */
export const TAP_SETTLE_MS = 60;
/** Whether a card zoom is up or on its way (body[data-card-zoom], cards/card-zoom.ts). While it is, the lens is parked, hidden by its stylesheet and kept open, and comes back when the zoom ends
 *  (Mohammad, 4 Dec: "when i zoom a card in the scope view ... goes away which is good, but when i zoom back out the scope view should come back"). */
type Marked = { dataset: Record<string, string | undefined> } | null;
export const cardZoomUp = (body: Marked = typeof document !== 'undefined' ? document.body : null): boolean => body?.dataset.cardZoom !== undefined;
/** Whether a tap outside shuts the lens: never a tap that began while a card zoom stood (it puts the zoom back), nor one that a card zoom followed (it zoomed a card). */
export const tapShuts = (zoomAtDown: boolean, zoomAfter: boolean): boolean => !zoomAtDown && !zoomAfter;

/** The lens on show, for the keys: whether one is open and how to shut it (set by ScopeLens while it is mounted). */
export const scopeLens = { isOpen: (): boolean => false, close: (): void => undefined };
