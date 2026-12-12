// ?audit and the captures: COLLISIONS, found from the real rectangles of what a card shows, beside the card-foot check (card-boxes.ts). The foot check asks one question of a card ("does its content
// reach past its own box?") and says nothing of what the content stands UNDER: Pregnancy 5 was 4 px past its foot and its treatment buttons were hidden under the footer; NCPH 11's teaching words
// stood under the navigation and the credit line; an overflow of 4 px is small and a hidden button is not (12 Dec review of ff00674d).
//
// Every part of a card a person reads or presses (a run of words by its lines, a button, a slider, a tab, a citation) is held against what could hide or cut it:
//   the bars that float over the stage (the navigation toolbar, the dock, the footer credit, the card's own credit line, the view buttons),
//   another card standing on the screen, the safe edges of the screen (the notch, the home bar), the edge of the screen itself,
//   an ancestor that clips (overflow hidden, paint containment: a part half inside it is cut), and, for a control, whatever the page says is on top of it at its middle (elementsFromPoint).
// A control that is hidden, cut or covered is a BLOCKER (it cannot be pressed or read as a control); words and citations are a failure of their own check.
// `judgeCollisions` is pure (plain boxes in, hits out: tests/collisions.test.ts); `readCollide` is the page's side, one read per picture, never in a frame.
import { readBox, readStyle } from '../../layout-snap.ts';
import { srOnlyMemo } from '../sr-only.ts';
import { lineBoxes } from './scan-judge.ts';
import { nameOf } from './scan.ts';
import type { Box } from './judge.ts';

/** The bars that float over the stage, by name and selector (the audit's layout read, app.ts, holds words against the same list). */
export const BARS: [string, string][] = [['presenter bar', '.dk-bar'], ['dock', '.vd-face'], ['footer credit', '.stage-credit'], ['thumb bar', '.thumb-bar'], ['view pills', '#viewSeg']];
/** The credit line a words card carries in its own foot (phone, upright iPad, phone on its side). The floating one is `.stage-credit`, above. */
export const CARD_CREDIT = '.dk-card .pz-cred';

export type Role = 'control' | 'text' | 'cite';
/** One thing on a card that a person reads or presses. `box` is where it stands (a line of words is trimmed to where its letters are), `clip` the box the clipping ancestors leave it,
 *  `view` the same with the scrolling ancestors too (the only part a pointer reaches; null when nothing clips or scrolls it),
 *  and `top` what the page puts on top of a control's middle (null: nothing foreign). */
export interface Part { what: string; at: string; role: Role; card: string; box: Box; clip: Box | null; view: Box | null; top: string | null }
export interface Obstacle { id: string; kind: 'bar' | 'footer' | 'card'; box: Box; /** the card it belongs to (a card is not an obstacle to itself) */ card?: string }
export interface CollideRead { vw: number; vh: number; /** the safe edges, px: top, right, bottom, left */ safe: readonly [number, number, number, number]; parts: Part[]; obstacles: Obstacle[] }

/** What kind of collision: `covered` (under a bar, a footer, another card or something on top of a control), `clipped` (cut by an ancestor that clips), `edge` (past the screen or its safe edges). */
export type HitKind = 'covered' | 'clipped' | 'edge';
export interface Hit {
  kind: HitKind; role: Role;
  /** the words or the control's name */
  what: string; at: string; card: string;
  /** what stands over it, or what cuts it: `the footer credit`, `card pz-panel`, `its container`, `the screen edge` */
  by: string;
  /** the depth of the collision, px (the smaller side of the overlap, or how far it runs past the clip) and the share of the part it hides, 0 to 1 */
  px: number; share: number;
}

/** Overlap deeper than this (px) is a collision; under it is rounding, a shadow, a rounded corner. */
export const DEPTH_PX = 2;
/** The share of a part that must be hidden before it counts: a control is a target and loses it sooner than a line of words. */
export const SHARE: Record<Role, number> = { control: 0.05, cite: 0.1, text: 0.2 };
/** Hits kept per picture. */
export const MAX_HITS = 30;

const r1 = (v: number): number => Math.round(v * 10) / 10;
const area = (b: Box): number => Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]);
const meet = (a: Box, b: Box): Box => [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
const depthOf = (b: Box): number => Math.min(b[2] - b[0], b[3] - b[1]);
/** How far `b` runs past `outer` at its worst side (0 when it stands inside). */
const pastBy = (b: Box, outer: Box): number => Math.max(0, outer[0] - b[0], outer[1] - b[1], b[2] - outer[2], b[3] - outer[3]);

/** The collisions of one picture. Pure. A part stands for what is left of it after its scrolling and clipping ancestors (`view`): what scrolled out of sight is not under anything. */
export function judgeCollisions(r: CollideRead): Hit[] {
  const out: Hit[] = [], seen = new Map<string, Hit>();
  const screen: Box = [0, 0, r.vw, r.vh], safe: Box = [r.safe[3], r.safe[0], r.vw - r.safe[1], r.vh - r.safe[2]];
  const add = (p: Part, kind: HitKind, by: string, px: number, share: number): void => {
    const key = `${p.role}|${p.what}|${kind}|${by}`, had = seen.get(key);
    if (had) { had.px = Math.max(had.px, r1(px)); had.share = Math.max(had.share, r1(share * 100) / 100); return; }
    const h: Hit = { kind, role: p.role, what: p.what, at: p.at, card: p.card, by, px: r1(px), share: r1(share * 100) / 100 };
    seen.set(key, h); out.push(h);
  };
  for (const p of r.parts) {
    const whole = area(p.box);
    if (whole < 4 || p.box[2] - p.box[0] < 1 || p.box[3] - p.box[1] < 1) continue;
    const shown = p.view ? meet(p.box, p.view) : p.box, shownArea = area(shown);
    if (shownArea <= 0) continue;   // (scrolled out of sight or shut away whole: not under anything, as scan-judge reads it)
    const before = out.length;
    // 1. a clipping ancestor leaves part of it inside and part outside
    if (p.clip) {
      const inside = meet(p.box, p.clip);
      if (area(inside) > 0 && pastBy(p.box, p.clip) > DEPTH_PX) add(p, 'clipped', 'its container', pastBy(p.box, p.clip), 1 - area(inside) / whole);
    }
    // 2. the screen's own edge, then its safe edges (the notch, the home bar): a part wholly outside the screen is parked, not cut
    if (area(meet(shown, screen)) > 0) {
      const offScreen = pastBy(shown, screen), offSafe = pastBy(shown, safe);
      if (offScreen > DEPTH_PX) add(p, 'edge', 'the screen edge', offScreen, 1 - area(meet(shown, screen)) / shownArea);
      else if (offSafe > DEPTH_PX) add(p, 'edge', 'the safe area', offSafe, 1 - area(meet(shown, safe)) / shownArea);
    }
    // 3. a bar, a footer or another card stands over it
    for (const o of r.obstacles) {
      if (o.kind === 'card' && o.card === p.card) continue;
      const hit = meet(shown, o.box), a = area(hit);
      if (a <= 0 || depthOf(hit) < DEPTH_PX || a / shownArea < SHARE[p.role]) continue;
      add(p, 'covered', o.kind === 'card' ? `card ${o.id}` : `the ${o.id}`, depthOf(hit), a / shownArea);
    }
    // 4. the page's own answer for a control: something foreign is on top of it (a layer the boxes above do not name)
    if (p.role === 'control' && p.top && out.length === before) add(p, 'covered', p.top, depthOf(shown), 1);
  }
  return out.slice(0, MAX_HITS);
}

/** A control that is hidden, cut or covered cannot be used: a blocker. */
export const isBlocker = (h: Hit): boolean => h.role === 'control';

/** One line a person can act on. */
export function hitText(h: Hit): string {
  const verb = h.kind === 'covered' ? `is under ${h.by}` : h.kind === 'clipped' ? `is cut off by ${h.by}` : `runs past ${h.by}`;
  const noun = h.role === 'control' ? 'control' : h.role === 'cite' ? 'citation' : 'words';
  const name = h.what ? `"${h.what}"` : '', where = `in the card ${h.card}${h.at ? ` [${h.at}]` : ''}`;
  return `${isBlocker(h) ? 'BLOCKER: ' : ''}${noun} ${name} ${verb} by ${Math.round(h.px)} px (${Math.round(h.share * 100)}% of it) ${where}`.replace(/\s+/g, ' ');
}

// ── the page's side ──
const CONTROLS = ['button', 'a[href]', 'input:not([type="hidden"])', 'select', 'textarea', 'summary',
  ...['button', 'tab', 'slider', 'switch', 'checkbox', 'radio', 'menuitem'].map((r) => `[role="${r}"]`)].join(', ');
const CITE = '.pz-cite, [class*="cite"], figcaption';
/** A layer the audit itself put over the page (the curtain, the debug panel): not what a person sees over a card. */
const OWN = '[data-debug], [data-capture-skip]';
const MODAL = '[role="dialog"], [aria-modal="true"], .pz-cover, #preview-badge';

/** The safe edges, px, as the app reads them (`--safe-t/r/b/l`, where env() resolves; a frame's own are set by `?safe=`). */
export function safeEdges(doc: Document, styleOf: (el: Element) => CSSStyleDeclaration = readStyle): [number, number, number, number] {
  const cs = styleOf(doc.documentElement), n = (k: string): number => { const v = parseFloat(cs.getPropertyValue(k)); return Number.isFinite(v) && v > 0 ? v : 0; };
  return [n('--safe-t'), n('--safe-r'), n('--safe-b'), n('--safe-l')];
}

interface Vis { ok: boolean; opacity: number; clip: Box | null; view: Box | null }

/** Read the parts of every card that stands whole and what could hide them. One read per picture. */
export function readCollide(doc: Document = document, win: Window = window, styleOf: (el: Element) => CSSStyleDeclaration = readStyle): CollideRead {
  const box = (b: DOMRect): Box => [r1(b.left), r1(b.top), r1(b.right), r1(b.bottom)];
  const styles = new Map<Element, CSSStyleDeclaration>(), st = (el: Element): CSSStyleDeclaration => { let c = styles.get(el); if (!c) { c = styleOf(el); styles.set(el, c); } return c; };
  const memo = new Map<Element, Vis>();
  /** Drawn at all, how opaque with its ancestors, the box its clipping ancestors leave it (`clip`) and the box its clipping and scrolling ancestors leave it (`view`). Remembered up the tree. */
  const vis = (el: Element | null): Vis => {
    if (!el || el === doc.documentElement) return { ok: true, opacity: 1, clip: null, view: null };
    const had = memo.get(el); if (had) return had;
    const up = vis(el.parentElement);
    let v: Vis = { ok: false, opacity: 0, clip: null, view: null };
    if (up.ok) {
      const cs = st(el);
      const off = cs.display === 'none' || cs.visibility === 'hidden' || cs.visibility === 'collapse'
        || el.getAttribute('aria-hidden') === 'true' || el.hasAttribute('hidden') || el.hasAttribute('inert');
      if (!off) {
        const clips = (x: string): boolean => x === 'hidden' || x === 'clip';
        const cuts = clips(cs.overflowX) || clips(cs.overflowY) || /paint|strict|content/.test(cs.contain) || el.tagName.toLowerCase() === 'svg';
        const scrolls = /auto|scroll|overlay/.test(cs.overflowX + cs.overflowY);
        const b = cuts || scrolls ? box(readBox(el)) : null;
        const into = (outer: Box | null): Box | null => (b ? (outer ? meet(outer, b) : b) : outer);
        v = { ok: true, opacity: up.opacity * (parseFloat(cs.opacity) || 0), clip: cuts ? into(up.clip) : up.clip, view: cuts || scrolls ? into(up.view) : up.view };
      }
    }
    memo.set(el, v);
    return v;
  };

  /** How much of a bar a person sees: its opacity with its ancestors', 0 when it or one of them is not drawn. (aria-hidden is no part of it: the footer credit is aria-hidden and painted.) */
  const paint = new Map<Element, number>();
  const painted = (el: Element | null): number => {
    if (!el || el === doc.documentElement) return 1;
    const had = paint.get(el); if (had !== undefined) return had;
    const cs = st(el), v = cs.display === 'none' || cs.visibility === 'hidden' || cs.visibility === 'collapse' ? 0 : painted(el.parentElement) * (parseFloat(cs.opacity) || 0);
    paint.set(el, v);
    return v;
  };
  const cards = Array.from(doc.querySelectorAll<HTMLElement>('.dk-card[data-phase="in"]')).filter((el) => parseFloat(st(el).opacity) >= 0.95 && vis(el).ok && vis(el).opacity >= 0.95);
  const obstacles: Obstacle[] = [];
  for (const [id, sel] of BARS) {
    doc.querySelectorAll<HTMLElement>(sel).forEach((el) => {
      const b = box(readBox(el));
      if (b[2] - b[0] > 1 && b[3] - b[1] > 1 && painted(el) > 0.5) obstacles.push({ id, kind: id === 'footer credit' ? 'footer' : 'bar', box: b });
    });
  }
  // (the © in a words card's foot row is aria-hidden and its box spans the card: the bar is the printed line itself)
  const range = doc.createRange();
  doc.querySelectorAll<HTMLElement>(CARD_CREDIT).forEach((el) => {
    range.selectNodeContents(el);
    const lines = lineBoxes(Array.from(range.getClientRects(), (q) => ({ left: q.left, top: q.top, right: q.right, bottom: q.bottom })));
    const line = lines.length ? lines.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])] as Box) : null;
    if (line && painted(el) > 0.5) obstacles.push({ id: 'card credit', kind: 'footer', box: line, card: el.closest<HTMLElement>('.dk-card')?.dataset.card ?? '' });
  });
  const cardId = (el: HTMLElement): string => el.dataset.card ?? 'card';
  for (const c of cards) obstacles.push({ id: cardId(c), kind: 'card', box: box(readBox(c)), card: cardId(c) });

  const parts: Part[] = [];
  const vw = win.innerWidth, vh = win.innerHeight;
  for (const c of cards) {
    const id = cardId(c), forReader = srOnlyMemo(st, c);
    // (a control at its middle, and at two more points when the middle is covered: what the page puts on top of it, past the audit's own layers)
    const topOf = (el: Element, b: Box, view: Box | null): string | null => {
      if (st(el).pointerEvents === 'none') return null;
      const reach = view ? meet(b, view) : b, l = Math.max(reach[0], 0), t = Math.max(reach[1], 0), rr = Math.min(reach[2], vw - 1), bb = Math.min(reach[3], vh - 1);
      if (rr - l < 3 || bb - t < 3) return null;
      const stack = (x: number, y: number): Element | null => doc.elementsFromPoint(x, y).find((e) => !e.closest(OWN)) ?? null;
      const foreign = (x: number, y: number): string | null => {
        const top = stack(x, y);
        if (!top || top === el || el.contains(top) || top.contains(el)) return null;
        const layer = top.closest(MODAL);
        if (layer && !layer.contains(el)) return null;   // (an open sheet or menu over the page is the point of it)
        return nameOf(top);
      };
      const mid = foreign((l + rr) / 2, (t + bb) / 2);
      if (!mid) return null;
      let n = 1;
      for (const [x, y] of [[l + (rr - l) * 0.2, (t + bb) / 2], [l + (rr - l) * 0.8, (t + bb) / 2]] as [number, number][]) if (foreign(x, y)) n++;
      return n >= 2 ? mid : null;
    };
    for (const el of Array.from(c.querySelectorAll<HTMLElement>(CONTROLS)).slice(0, 120)) {
      if (el.closest('.dk-roll-sizer, .dk-roll-out') || forReader(el)) continue;
      const v = vis(el);
      if (!v.ok || v.opacity < 0.05 || (el as HTMLInputElement).type === 'hidden') continue;
      const b = box(readBox(el));
      if (!b.every(Number.isFinite) || b[2] - b[0] < 1 || b[3] - b[1] < 1) continue;
      const label = el.getAttribute('aria-label') ?? el.textContent ?? '';
      parts.push({ what: label.replace(/\s+/g, ' ').trim().slice(0, 40) || nameOf(el), at: nameOf(el), role: 'control', card: id, box: b, clip: v.clip, view: v.view, top: topOf(el, b, v.view) });
    }
    const walker = doc.createTreeWalker(c, 4 /* SHOW_TEXT */);
    let nodes = 0;
    for (let n = walker.nextNode(); n && nodes < 700; n = walker.nextNode(), nodes++) {
      const s = (n.nodeValue ?? '').replace(/\s+/g, ' ').trim(), p = n.parentElement;
      if (!s || !p || /^(script|style|noscript|title)$/i.test(p.tagName)) continue;
      // (a control's own label is judged with the control; the credit is a bar)
      if (p.closest('.dk-roll-sizer, .dk-roll-out') || p.closest(CARD_CREDIT) || p.closest(CONTROLS) || forReader(p)) continue;
      const v = vis(p);
      if (!v.ok || v.opacity < 0.05) continue;
      range.selectNodeContents(n);
      const lines = lineBoxes(Array.from(range.getClientRects(), (q) => ({ left: q.left, top: q.top, right: q.right, bottom: q.bottom })));
      if (!lines.length) continue;
      const role: Role = p.closest(CITE) ? 'cite' : 'text';
      // (one part per line: a paragraph's one box is the union of its lines, and a line clear of the bar is not under it)
      for (const b of lines) parts.push({ what: s.slice(0, 48), at: nameOf(p), role, card: id, box: b, clip: v.clip, view: v.view, top: null });
    }
  }
  return { vw, vh, safe: safeEdges(doc, st), parts, obstacles };
}

/** The collisions of the page as it stands: what a capture writes into its slide's state file beside `cards`. */
export const readHits = (doc: Document = document, win: Window = window): Hit[] => judgeCollisions(readCollide(doc, win));
