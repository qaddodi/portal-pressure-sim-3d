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
export interface El { style: Styl; getBoundingClientRect(): Box; closest?(sel: string): El | null; querySelectorAll?(sel: string): ArrayLike<El & { tagName?: string; className?: unknown }> }
/** One card group the zoom carries: its elements, where the first stood at rest, and the zoom it lives under (a ladder's cell is not settled). */
export interface Group { els: El[]; rest: Box; unit: number }

export interface Settled { carriers: { pos: El; was: string; wasTransition: string; written: string }[]; scaled: El[] }

const TRANSLATE3D = /^translate3d\(\s*(-?[\d.]+)px,\s*(-?[\d.]+)px,\s*0(?:px)?\s*\)$/;
/** How near the cards must stand to where the scale had them, px on the glass. */
export const SETTLE_TOL = 0.5, SETTLE_FAIL = 1.5, SETTLE_READS = 4;

/** How far a part of a card may stand from where the scale had it, px on the glass, before the zoom is not an enlargement of the card (the same size, the same words on the same lines). */
export const EXACT_TOL = 2, EXACT_REL = 0.005, EXACT_MAX = 400;

/** The parts of a card whose place and size say how it is laid out: every element in it (the first EXACT_MAX), by its box. */
export function partsOf(el: El): { el: El & { tagName?: string; className?: unknown }; box: Box }[] {
  const all = el.querySelectorAll?.('*');
  if (!all) return [];
  const out: { el: El & { tagName?: string; className?: unknown }; box: Box }[] = [];
  for (let i = 0; i < all.length && out.length < EXACT_MAX; i++) {
    const e = all[i]!, box = readRect(e);
    if (box.width > 0 && box.height > 0) out.push({ el: e, box });
  }
  return out;
}

/**
 * Where the zoom's parts stand against where the scale had them: the first that is off, or null when every one is within EXACT_TOL. A browser that scales a length in a viewport unit (vh, vw)
 * differently under `zoom` than a px one lays a card out a little differently: a font a tenth smaller, a line that fits more words (Mohammad, 2 Dec, Safari: "all layouts are changing for every
 * slide when I zoom in").
 */
export function firstOff(was: readonly { el: El; box: Box }[], now: readonly { el: El; box: Box }[]): { el: El; was: Box; now: Box } | null {
  if (was.length !== now.length) return { el: was[0]?.el ?? now[0]!.el, was: was[0]?.box ?? { left: 0, top: 0, width: 0, height: 0 }, now: now[0]?.box ?? { left: 0, top: 0, width: 0, height: 0 } };
  for (let i = 0; i < was.length; i++) {
    const a = was[i]!.box, b = now[i]!.box;
    // (a browser rounds a box to its own grid: a couple of px on a big box is that, a line gone from a block or a smaller word is ten times as much)
    const moved = (k: 'left' | 'top' | 'width' | 'height') => Math.abs(a[k] - b[k]) > Math.max(EXACT_TOL, EXACT_REL * Math.max(Math.abs(a[k]), Math.abs(b[k])));
    if (was[i]!.el !== now[i]!.el || moved('left') || moved('top') || moved('width') || moved('height')) return { el: was[i]!.el, was: a, now: b };
  }
  return null;
}

/** Where `rest` stands after growing `c.s` times about (cx, cy) and moving by (c.dx, c.dy): the box the scale drew. */
export const grown = (rest: Box, c: Cur, cx: number, cy: number): Box => ({
  left: cx + c.dx + c.s * (rest.left - cx), top: cy + c.dy + c.s * (rest.top - cy), width: c.s * rest.width, height: c.s * rest.height,
});

/** Lays the cards out at their zoomed size and takes their scale off, or returns null having changed nothing (what it could not place is put back). `dpr` snaps the final place to a device pixel. */
export function settleByZoom(groups: readonly Group[], c: Cur, cx: number, cy: number, dpr?: number): Settled | null {
  if (!(c.s > 1) || groups.length === 0) return null;
  const carriers: { pos: El; group: Group; x: number; y: number; was: string; wasTransition: string; written: string; prevX: number; prevLeft: number; prevY: number; prevTop: number }[] = [];
  for (const g of groups) {
    const pos = g.els[0]?.closest?.('.dk-pos') ?? null;
    if (g.unit !== 1 || !pos || !pos.style.getPropertyValue || carriers.some((k) => k.pos === pos)) return null;
    const was = pos.style.getPropertyValue('transform'), m = TRANSLATE3D.exec(was);
    if (!m) return null;
    carriers.push({ pos, group: g, x: +m[1]!, y: +m[2]!, was, wasTransition: pos.style.getPropertyValue('transition'), written: '', prevX: NaN, prevLeft: NaN, prevY: NaN, prevTop: NaN });
  }
  // (the parts of the cards as the scale draws them, read before anything is changed: the zoom must lay them out where these stand)
  const before = groups.flatMap((g) => g.els.flatMap((e) => partsOf(e)));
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
    if (!(worst <= SETTLE_FAIL)) { undo(); return null; }
  }
  // (the place on a whole device pixel of the glass: a card at a half pixel is resampled, snap-px.ts. The glass place is s times the carrier's.)
  for (const k of carriers) { k.x = snapPx(k.x * c.s, dpr) / c.s; k.y = snapPx(k.y * c.s, dpr) / c.s; place(k); }
  // (and it must BE an enlargement: every part of the cards where the scale had it, so no word moved to another line. If not, the card stays a scale: exact, if softer in Safari.)
  const off = firstOff(before, groups.flatMap((g) => g.els.flatMap((e) => partsOf(e))));
  if (off) {
    // (the first part that is off, for the owner's console: its tag and class, the box the scale gave it and the box the zoom gave it)
    const r = (b: Box) => `${b.left.toFixed(1)},${b.top.toFixed(1)} ${b.width.toFixed(1)}x${b.height.toFixed(1)}`;
    const e = off.el as El & { tagName?: string; className?: unknown };
    const name = `<${String(e.tagName ?? '?').toLowerCase()} class="${String(e.className ?? '')}">`;
    console.warn(`[zoom] laid out differently than scaled, kept as a scale: ${name} scaled ${r(off.was)} zoomed ${r(off.now)}`);
    undo();
    return null;
  }
  return { carriers: carriers.map(({ pos, was, wasTransition, written }) => ({ pos, was, wasTransition, written })), scaled };
}

function restore(s: { carriers: { pos: El; was: string; wasTransition: string; written: string }[]; scaled: El[] }): void {
  for (const k of s.carriers) {
    k.pos.style.removeProperty('zoom');
    // (only a place this wrote is taken back: one React wrote since (a resize) is its own)
    const now = k.pos.style.getPropertyValue?.('transform');
    if (now === k.written || now === '' || now === undefined) k.pos.style.setProperty('transform', k.was);
    if (k.wasTransition) k.pos.style.setProperty('transition', k.wasTransition); else k.pos.style.removeProperty('transition');
  }
}

/** Puts the carriers as they were. The caller writes the cards' `translate` and `scale` again (card-zoom.ts paint) before the next frame. */
export function unsettle(s: Settled): void { restore(s); }
