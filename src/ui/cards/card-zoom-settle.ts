// A landed card zoom is laid out at its real size (Mohammad, 2 Dec 2026, Safari: a card scaled by a CSS transform is the resting card's picture stretched, soft; Chrome redraws it, Safari does not).
// The glide is a scale (card-zoom.ts: cheap, on the clock). When it lands, each card's carrier (.dk-pos, the box the planner placed) gets `zoom: s` and a place that puts it where the scale had it,
// and the cards lose their `scale`: nothing is scaled at rest, so every browser draws the card natively, at its zoomed size times the device ratio. A zoomed carrier lays out exactly as it did
// at rest (same widths, same wraps, same chart boxes), only s times larger on the glass; charts already divide a zoom out of what they measure (charts/fit.ts fitOf).
// The place is not trusted to arithmetic: how a browser scales a `translate` under `zoom` differs, so the cards' rects are read and the place is walked until they are where the scale had them
// (a secant, three reads at most). If they do not get there, or the width is not s times the rest width, everything is put back and the card stays a scale (`settleByZoom` returns null).
// Pure over a few DOM-like members, so a test can stand a fake page in for the browser.
import { snapPx } from '../snap-px.ts';
import { readRect } from '../layout-snap.ts';

export interface Box { left: number; top: number; width: number; height: number }
export interface Cur { dx: number; dy: number; s: number }
export interface Styl { setProperty(n: string, v: string): void; removeProperty(n: string): unknown; getPropertyValue?(n: string): string }
export interface El { style: Styl; getBoundingClientRect(): Box; closest?(sel: string): El | null }
/** One card group the zoom carries: its elements, where the first stood at rest, and the zoom it lives under (a ladder's cell is not settled). */
export interface Group { els: El[]; rest: Box; unit: number; sig?: Sig | null }

/** A card's layout as shares of its own box: for each box inside it, left, top, width, height over the card's, and how many lines it takes.
 *  The same card at a larger zoom has the same signature, or its words wrapped differently. */
export type Sig = number[];
const SIG_CAP = 900;
type Walk = { getBoundingClientRect(): Box; querySelectorAll?(sel: string): ArrayLike<{ getBoundingClientRect(): Box; getClientRects?(): { length: number } }> };
export function layoutSig(root: Walk): Sig | null {
  if (typeof root.querySelectorAll !== 'function') return null;
  const r = readRect(root);
  if (!(r.width > 0) || !(r.height > 0)) return null;
  const out: Sig = [], all = root.querySelectorAll('*');
  for (let i = 0; i < Math.min(all.length, SIG_CAP); i++) {
    const e = all[i]!, b = readRect(e);
    if (!(b.width > 0) || !(b.height > 0)) { out.push(0, 0, 0, 0, 0); continue; }
    out.push((b.left - r.left) / r.width, (b.top - r.top) / r.height, b.width / r.width, b.height / r.height, e.getClientRects?.().length ?? 1);
  }
  return out;
}
/** The first box (index) where two signatures part, and how: 'lines' (a different number of lines) or 'box'. For the audit's note on a card that stayed a scale. */
export function firstDiff(a: Sig, b: Sig, tol = 0.004): string {
  if (a.length !== b.length) return `count ${a.length / 5}/${b.length / 5}`;
  for (let i = 0; i < a.length; i += 5) {
    if (a[i + 4] !== b[i + 4]) return `lines@${i / 5} ${a[i + 4]}/${b[i + 4]}`;
    for (let j = 0; j < 4; j++) if (Math.abs(a[i + j]! - b[i + j]!) > tol) return `box@${i / 5}.${j} ${a[i + j]!.toFixed(4)}/${b[i + j]!.toFixed(4)}`;
  }
  return 'same';
}
/** Whether two signatures are one layout: the same boxes within `tol` of the card's size (0.4 percent, about a pixel), the same number of lines in each. */
export function sameLayout(a: Sig, b: Sig, tol = 0.004): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 5) {
    if (a[i + 4] !== b[i + 4]) return false;
    for (let j = 0; j < 4; j++) if (Math.abs(a[i + j]! - b[i + j]!) > tol) return false;
  }
  return true;
}

export interface Settled { carriers: { pos: El; was: string; wasTransition: string; written: string }[]; scaled: El[] }

const TRANSLATE3D = /^translate(?:3d)?\(\s*(-?[\d.]+)px,\s*(-?[\d.]+)px(?:,\s*0(?:px)?)?\s*\)$/;   // (the planner's translate3d, or the flat translate ?zoomflat=1 wrote)
/** How near the cards must stand to where the scale had them, px on the glass. */
export const SETTLE_TOL = 0.5, SETTLE_FAIL = 1.5, SETTLE_READS = 4;

/** Where `rest` stands after growing `c.s` times about (cx, cy) and moving by (c.dx, c.dy): the box the scale drew. */
export const grown = (rest: Box, c: Cur, cx: number, cy: number): Box => ({
  left: cx + c.dx + c.s * (rest.left - cx), top: cy + c.dy + c.s * (rest.top - cy), width: c.s * rest.width, height: c.s * rest.height,
});

/** Lays the cards out at their zoomed size and takes their scale off, or returns null having changed nothing (what it could not place is put back). `dpr` snaps the final place to a device pixel. */
/** Why the last settle did or did not lay the cards out ('ok', or what stopped it): a diagnostic the zoom writes on the page (body[data-zoom-laid]) for the audit. */
export let settleWhy = '';
export function settleByZoom(groups: readonly Group[], c: Cur, cx: number, cy: number, dpr?: number): Settled | null {
  settleWhy = 'none';
  if (!(c.s > 1) || groups.length === 0) return null;
  const carriers: { pos: El; group: Group; x: number; y: number; was: string; wasTransition: string; written: string; prevX: number; prevLeft: number; prevY: number; prevTop: number }[] = [];
  for (const g of groups) {
    const pos = g.els[0]?.closest?.('.dk-pos') ?? null;
    if (g.unit !== 1 || !pos || !pos.style.getPropertyValue || carriers.some((k) => k.pos === pos)) { settleWhy = g.unit !== 1 ? 'cell' : 'carrier'; return null; }
    const was = pos.style.getPropertyValue('transform'), m = TRANSLATE3D.exec(was);
    if (!m) { settleWhy = 'carrier-spelling'; return null; }
    carriers.push({ pos, group: g, x: +m[1]!, y: +m[2]!, was, wasTransition: pos.style.getPropertyValue('transition'), written: '', prevX: NaN, prevLeft: NaN, prevY: NaN, prevTop: NaN });
  }
  const place = (k: (typeof carriers)[number]) => {
    k.written = `translate(${k.x.toFixed(3)}px, ${k.y.toFixed(3)}px)`;
    k.pos.style.setProperty('transform', k.written);
    // (what the browser keeps is its own spelling of it ("47.750px" is "47.75px"): that is what is looked for when it is taken back)
    k.written = k.pos.style.getPropertyValue?.('transform') || k.written;
  };
  const scaled = groups.flatMap((g) => g.els);
  for (const k of carriers) {
    // (no transition on the carrier while its place changes: .dk-pos[data-live] eases `transform`, and this is a swap of how it is drawn, not a move)
    k.pos.style.setProperty('transition', 'none'); k.pos.style.setProperty('zoom', c.s.toFixed(4)); place(k);
  }
  for (const el of scaled) { el.style.removeProperty('translate'); el.style.removeProperty('scale'); }
  const undo = () => { restore({ carriers, scaled }); };
  let worst = Infinity;
  for (let n = 0; n < SETTLE_READS; n++) {
    worst = 0;
    for (const k of carriers) {
      const want = grown(k.group.rest, c, cx, cy), at = readRect(k.group.els[0]!);
      const ex = want.left - at.left, ey = want.top - at.top;
      worst = Math.max(worst, Math.abs(ex), Math.abs(ey), Math.abs(at.width - want.width) - 0.005 * want.width);
      if (Math.abs(ex) <= SETTLE_TOL && Math.abs(ey) <= SETTLE_TOL) continue;
      // (the glass pixels one unit of the carrier's translate moves the card: s if the browser scales it with the zoom, 1 if it does not; learned from the last two reads)
      const sx = Number.isFinite(k.prevX) && Math.abs(k.x - k.prevX) > 0.01 ? (at.left - k.prevLeft) / (k.x - k.prevX) : c.s;
      const sy = Number.isFinite(k.prevY) && Math.abs(k.y - k.prevY) > 0.01 ? (at.top - k.prevTop) / (k.y - k.prevY) : c.s;
      k.prevX = k.x; k.prevLeft = at.left; k.prevY = k.y; k.prevTop = at.top;
      if (!(Math.abs(sx) > 0.05) || !(Math.abs(sy) > 0.05)) { undo(); return null; }
      k.x += ex / sx; k.y += ey / sy; place(k);
    }
    if (worst <= SETTLE_TOL) break;
  }
  if (worst > SETTLE_TOL) {
    // (one last read of the cards where they were put)
    worst = 0;
    for (const k of carriers) {
      const want = grown(k.group.rest, c, cx, cy), at = readRect(k.group.els[0]!);
      worst = Math.max(worst, Math.abs(want.left - at.left), Math.abs(want.top - at.top), Math.abs(at.width - want.width) - 0.005 * want.width);
    }
    if (!(worst <= SETTLE_FAIL)) { settleWhy = 'place'; undo(); return null; }
  }
  // (the place on a whole device pixel of the glass: a card at a half pixel is resampled, snap-px.ts. The glass place is s times the carrier's.)
  for (const k of carriers) { k.x = snapPx(k.x * c.s, dpr) / c.s; k.y = snapPx(k.y * c.s, dpr) / c.s; place(k); }
  // (the zoomed card is the resting card made larger, line for line: a card whose words wrapped differently at the larger size is put back and stays a scale, never a reflowed card)
  for (const [gi, k] of carriers.entries()) {
    if (!k.group.sig) continue;
    const now = layoutSig(k.group.els[0]!);
    if (!now || !sameLayout(k.group.sig, now)) { settleWhy = now ? `layout:g${gi}:${firstDiff(k.group.sig, now)}` : 'layout:none'; undo(); return null; }
  }
  settleWhy = 'ok';
  return { carriers: carriers.map(({ pos, was, wasTransition, written }) => ({ pos, was, wasTransition, written })), scaled };
}

function restore(s: { carriers: { pos: El; was: string; wasTransition: string; written: string }[]; scaled: El[] }): void {
  for (const k of s.carriers) {
    // (still no transition while the place goes back: .dk-pos[data-live] eases `transform`, and the zoomed place eased back to the resting one is the card leaving the screen and sliding home, 3 Dec)
    k.pos.style.setProperty('transition', 'none');
    k.pos.style.removeProperty('zoom');
    // (only a place this wrote is taken back: one React wrote since (a resize) is its own)
    const now = k.pos.style.getPropertyValue?.('transform');
    if (now === k.written || now === '' || now === undefined) k.pos.style.setProperty('transform', k.was);
  }
  // (the browser takes the resting place in now, with no transition; only then does the carrier's own transition come back, so it has no change left to ease)
  for (const k of s.carriers) readRect(k.pos);
  for (const k of s.carriers) {
    if (k.wasTransition) k.pos.style.setProperty('transition', k.wasTransition); else k.pos.style.removeProperty('transition');
  }
}

/** Puts the carriers as they were. The caller writes the cards' `translate` and `scale` again (card-zoom.ts paint) before the next frame. */
export function unsettle(s: Settled): void { restore(s); }
