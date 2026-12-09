// A chart's words: real text over the picture (crisp at any zoom, selectable by a screen reader's virtual cursor via the chart's own label, in the app's
// fonts), placed with transform and opacity only. Spans are made when the number of words changes, never per frame; a frame only moves them.
import { motionFor, stillFrames } from '../a11y/motion.ts';
import { toCss } from './colour.ts';
import { snapPx } from '../snap-px.ts';
import { ARRIVE_CSS, ROLL_GLIDE } from '../../clock/tween.ts';
import { clock } from '../../clock/frame.ts';
import { D_SMALL } from '../motion.ts';
import { measure } from './measure.ts';
import { MATH_STACK, measureMath } from './math-metrics.ts';
import type { Shape, TextShape } from './scene.ts';

/** The classes of a word that names a vessel (rec 84, link.ts; charts.css): every linked word, one on a coloured fill (never retinted), one marked now. Here, not in link.ts, so the boot
 *  entry's text layer stays free of the link's keys and store (tests/boot-entry.test.ts): link-wire.ts, loaded with the first chart, tells the layer which keys are marked. */
export const LINK_WORD = 'lk', LINK_QUIET = 'lk-q', LINK_ON = 'lk-on';
let linkMarked: (key: string) => boolean = () => false;
/** Which link keys are marked now (link-wire.ts sets it once its listeners start). */
export function setLinkMarked(fn: (key: string) => boolean): void { linkMarked = fn; }

/** Inter's baseline sits this far down a line box whose height is the font size (ascent .969, descent .241, line-height 1). */
export const BASELINE_EM = 0.864;

/** The halo's span: the word's own place and size, behind the letters, stroked round so a corner never draws a spike. */
const HALO_CSS = 'position:absolute;left:0;top:0;pointer-events:none;stroke-linejoin:round;';

/** A word that joins a chart already showing words eases in (nothing pops: Mohammad, 20 Nov); the chart's own first words come with the chart. */
export const WORD_IN_MS = 240;

/** How a chart's words change mid-glide (rec 74): the part that is a number rolls (the old one up and out, the new one up from below, MOTION.rollMs, the app's one roll time, as cards/Roll.tsx and
 *  the figure's labels do), the words round it stand still; words that are not a number cross over in place (opacity only, D_SMALL). `pre` and `suf` are the words the two share. */
export interface Change { pre: string; a: string; b: string; suf: string; roll: boolean }

/** A number as a chart writes it: an optional sign or comparison, digits with a point or comma, an optional percent ("12", "11.1", "−3", ">10", "45%"). */
const NUMBER = /^[−+\-<>≈~≤≥]?\d[\d.,]*%?$/;
const DIGITISH = /[\d.,]/;

/** Split a change of words into what stays and what changes. Only a whole number rolls: the shared ends are cut back so a number is never split ("12" to "14" rolls "12", not "2"). */
export function changeOf(was: string, now: string): Change {
  let p = 0;
  while (p < was.length && p < now.length && was[p] === now[p]) p++;
  let e = 0;
  while (e < was.length - p && e < now.length - p && was[was.length - 1 - e] === now[now.length - 1 - e]) e++;
  // (back to the number's edges: a shared digit on either side belongs to the number that changes)
  while (p > 0 && (DIGITISH.test(was[p - 1]!) || /[−+\-<>≈~≤≥]/.test(was[p - 1]!))) p--;
  while (e > 0 && (DIGITISH.test(was[was.length - e]!) || was[was.length - e] === '%')) e--;
  const a = was.slice(p, was.length - e), b = now.slice(p, now.length - e);
  if (NUMBER.test(a.trim()) && NUMBER.test(b.trim())) return { pre: was.slice(0, p), a, b, suf: was.slice(was.length - e), roll: true };
  return { pre: '', a: was, b: now, suf: '', roll: false };
}

/** A part of a word's width, px, as the chart's own layout measures it (measure.ts: Inter's advances, with the word's letter spacing and capitals). */
export const wordWidth = (s: string, w: Pick<TextShape, 'size' | 'weight' | 'upper' | 'ls' | 'font'>): number =>
  (w.font === 'math' ? measureMath(s, w.size) : measure(w.upper ? s.toUpperCase() : s, w.size, w.weight ?? 500)) + (w.ls ? w.ls * w.size * [...s].length : 0);

/** Where the shared words start, px from where they end, when the changing part grows by `d` px: they stood there with the old part and ease to their new place (nothing steps).
 *  A word set from its start keeps its start, so only the words after the number move; one set from its end keeps its end; a centred word's two sides move half each. */
export function ends(anchor: TextShape['anchor'], d: number): { pre: number; suf: number } {
  if (anchor === 'end') return { pre: d, suf: 0 };
  if (anchor === 'middle') return { pre: d / 2, suf: -d / 2 };
  return { pre: 0, suf: -d };
}

interface Slot {
  fresh: boolean; el: HTMLSpanElement; txt: HTMLSpanElement; halo: HTMLSpanElement | null; style: string; text: string; t: string; o: string; c: string; h: string; turn: number; link: string;
}

/** A word's link to a vessel (rec 84, link.ts): the key on the word's box (`data-link`, read by link-wire.ts's listeners), the class that lets it take the pointer, and the mark when its vessel is
 *  pointed at now. Written when the key changes; the mark itself is kept by link-wire.ts as the pointing changes. */
export function writeLink(el: HTMLElement, link: string, quiet = false): void {
  if (link) {
    el.setAttribute('data-link', link); el.classList?.add(LINK_WORD); el.classList?.toggle(LINK_QUIET, quiet);
    el.classList?.toggle(LINK_ON, linkMarked(link));
  } else if (el.getAttribute?.('data-link') != null) { el.removeAttribute('data-link'); el.classList?.remove(LINK_WORD, LINK_ON, LINK_QUIET); }
}

export class TextLayer {
  readonly root: HTMLDivElement;
  private slots: Slot[] = [];
  private shown = false;

  constructor(doc: Document = document) {
    this.root = doc.createElement('div');
    this.root.setAttribute('aria-hidden', 'true');
    this.root.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;overflow:hidden;pointer-events:none;';
  }

  /** The vertical shift (in em of the font size) from a line box's top to the anchor, per baseline. */
  static lift(b: TextShape['baseline']): number { return b === 'top' ? 0 : b === 'middle' ? 0.5 : BASELINE_EM; }

  sync(shapes: readonly Shape[]) {
    const words = shapes.filter((s): s is TextShape => s.k === 'text');
    while (this.slots.length < words.length) {
      const doc = this.root.ownerDocument, el = doc.createElement('span'), txt = doc.createElement('span');
      // (positioned, and after the halo in the box: an absolutely positioned halo paints over an unpositioned sibling, so the letters must be positioned too, or the halo covers them)
      txt.style.cssText = 'position:relative;';
      el.append(txt);
      this.root.append(el);
      this.slots.push({ fresh: this.shown, el, txt, halo: null, style: '', text: '', t: '', o: '', c: '', h: '', turn: 0, link: '' });
    }
    while (this.slots.length > words.length) this.slots.pop()!.el.remove();
    words.forEach((w, i) => {
      const sl = this.slots[i]!;
      const style = [
        'position:absolute;left:0;top:0;white-space:pre;line-height:1;will-change:transform;transform-origin:0 0;',
        `font:${w.italic ? 'italic ' : ''}${w.weight ?? 500} ${w.size}px/1 ${w.font === 'math' ? MATH_STACK : `var(${w.font === 'display' ? '--display' : '--ui'}, system-ui, sans-serif)`};`,
        w.upper ? 'text-transform:uppercase;' : '',
        w.ls ? `letter-spacing:${w.ls}em;` : '',
      ].join('');
      // (the figures' own variant is written on the box AND on both spans inside it, important: the page's universal tabular rule is important and would otherwise win on the spans)
      const nums = w.tab ? 'tabular-nums lining-nums' : 'proportional-nums lining-nums';
      if (style + nums !== sl.style) {
        sl.el.style.cssText = style; sl.style = style + nums; sl.t = ''; sl.o = ''; sl.c = '';
        for (const e of [sl.el, sl.txt, sl.halo]) e?.style.setProperty('font-variant-numeric', nums, 'important');
      }
      // (the colours are written alone, and only when they differ: a colour glide rewrites one property, never the whole font and box style)
      const c = toCss(w.color);
      if (c !== sl.c) { sl.el.style.color = c; sl.c = c; }
      // (the halo is its own span under the letters, the same words stroked in the halo's colour: never `paint-order` on the letters themselves, which WebKit does not honour for
      //  HTML text, so on an iPhone the stroke was laid OVER the fill and a word on a bar drew as a dark smear: the halo is under the letters whatever the browser)
      const h = w.halo ? `${w.halo.w}px ${toCss(w.halo.color)}` : '';
      if (h !== sl.h) {
        sl.h = h;
        if (w.halo && !sl.halo) { sl.halo = this.root.ownerDocument.createElement('span'); sl.halo.setAttribute('aria-hidden', 'true'); sl.halo.style.cssText = HALO_CSS; sl.halo.style.setProperty('font-variant-numeric', nums, 'important'); if (sl.el.insertBefore) sl.el.insertBefore(sl.halo, sl.txt); else sl.el.append(sl.halo); sl.halo.textContent = w.s; }
        if (sl.halo) { const hc = w.halo ? toCss(w.halo.color) : 'transparent'; sl.halo.style.color = hc; sl.halo.style.setProperty('-webkit-text-stroke', h || '0 transparent'); sl.halo.style.display = w.halo ? '' : 'none'; }
      }
      if (w.s !== sl.text) {
        // (a word the glide is leaving, still on screen and still what this slot shows: it rolls or crosses over; anything else, a count that runs in place included, is written where it stood)
        const moves = w.was !== undefined && w.was === sl.text && sl.text !== '' && !sl.fresh && !w.tab && (w.alpha ?? 1) > 0.05 && typeof sl.txt.animate === 'function';
        if (moves) this.change(sl, changeOf(sl.text, w.s), w);
        else { sl.turn++; sl.txt.textContent = w.s; if (sl.halo) sl.halo.textContent = w.s; }
        sl.text = w.s;
      }
      // (a word that names a vessel, shown: pointing at it lights the vessel; a hidden word, empty or faded out, links nothing)
      const link = w.link && w.s && (w.alpha ?? 1) > 0.5 ? `${w.link}${w.linkQuiet ? '|q' : ''}` : '';
      if (link !== sl.link) { writeLink(sl.el, link.replace(/\|q$/, ''), link.endsWith('|q')); sl.link = link; }
      const dx = w.anchor === 'end' ? -100 : w.anchor === 'middle' ? -50 : 0;
      // (a turned word turns about its anchor: the box's own corner moves to the anchor first, so the letters end where the point is, whichever way it is turned)
      const t = w.rot
        ? `translate3d(${snapPx(w.x)}px,${snapPx(w.y)}px,0) rotate(${Math.round(w.rot * 100) / 100}deg) translate(${dx}%,${-TextLayer.lift(w.baseline) * w.size}px)`
        : `translate3d(${snapPx(w.x)}px,${snapPx(w.y - TextLayer.lift(w.baseline) * w.size)}px,0) translateX(${dx}%)`;
      if (t !== sl.t) { sl.el.style.transform = t; sl.t = t; }
      const o = String(Math.round((w.alpha ?? 1) * 1000) / 1000);
      if (o !== sl.o) { sl.el.style.opacity = o; sl.o = o; }
      if (sl.fresh) { sl.fresh = false; sl.el.animate?.([{ opacity: 0 }, { opacity: +o }], { duration: WORD_IN_MS, easing: ARRIVE_CSS }); }
    });
    this.shown = words.length > 0;
  }

  /** Roll a number (or cross words over) inside a word: its letters and its halo's are written as the shared words and a cell holding the new part, with the old part laid over it
   *  where it stood (anchored as the word is). The cell takes the new part's width at once, and the shared words that it moves start where they stood and ease to their new place over
   *  the same time (`ends`), so nothing shifts in a step, at the start or when the roll lands. Transform and opacity only, on the compositor. When it lands the word is written back as plain
   *  text, already where it ends. A change that comes before the last one has landed starts from the words now showing, and the older roll's end is ignored. */
  private change(sl: Slot, c: Change, w: TextShape) {
    const turn = ++sl.turn, doc = this.root.ownerDocument;
    const ms = c.roll ? ROLL_GLIDE.duration : D_SMALL;
    // (Reduce Motion: the roll is the same two fades in place and the words beside it do not glide: stillFrames drops every transform, review A8-09)
    const out = stillFrames(c.roll ? [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-0.55em)' }] : [{ opacity: 1 }, { opacity: 0 }]);
    const inn = stillFrames(c.roll ? [{ opacity: 0, transform: 'translateY(0.55em)' }, { opacity: 1, transform: 'none' }] : [{ opacity: 0 }, { opacity: 1 }]);
    const opts = { duration: ms, easing: c.roll ? ROLL_GLIDE.easing : 'linear', fill: 'both' } as const;
    // (the words beside the number glide on the roll's own time and curve, the time a card's Roll box eases its width on: Roll.tsx easeWidth, one glide for a number in a card or a chart)
    const glide = { ...ROLL_GLIDE, duration: ms, fill: 'both' } as const;
    const { pre, suf } = ends(w.anchor, wordWidth(c.b, w) - wordWidth(c.a, w));
    // (the old part over the cell, at the edge that does not move: the start of a word set from its start, the end of one set from its end, the middle of a centred one)
    const at = w.anchor === 'end' ? 'right:0;' : w.anchor === 'middle' ? 'left:-50em;right:-50em;text-align:center;' : 'left:0;';
    const part = (s: string, css: string) => { const e = doc.createElement('span'); e.style.cssText = css; e.textContent = s; return e; };
    const lay = (host: HTMLSpanElement) => {
      host.textContent = '';
      const cell = part('', 'display:inline-block;position:relative;');
      const was = part(c.a, `position:absolute;top:0;${at}white-space:pre;`), now = part(c.b, 'display:inline-block;white-space:pre;');
      // (the new part is held unseen by its own style until its animation takes over: a busy first frame never shows the two stacked, scene/labels/roll.ts)
      now.style.opacity = '0';
      cell.append(now, was);
      const side = (s: string, dx: number) => {
        const e = part(s, 'display:inline-block;white-space:pre;');
        host.append(e);
        if (Math.abs(dx) > 0.05 && motionFor('travel', ms).travel) e.animate([{ transform: `translateX(${Math.round(dx * 100) / 100}px)` }, { transform: 'none' }], glide);
      };
      if (c.pre) side(c.pre, pre);
      host.append(cell);
      if (c.suf) side(c.suf, suf);
      was.animate(out, opts);
      return now.animate(inn, opts);
    };
    const runs = [lay(sl.txt), ...(sl.halo ? [lay(sl.halo)] : [])];
    const land = () => { if (sl.turn !== turn) return; sl.turn++; sl.txt.textContent = w.s; if (sl.halo) sl.halo.textContent = w.s; };
    runs[0]!.onfinish = land;
    clock.after(land, ms * 4);
  }

  /** The words now shown, for a test or a screen reader's description. */
  get words(): string[] { return this.slots.map((s) => s.text); }
  dispose() { this.root.remove(); this.slots = []; }
}
