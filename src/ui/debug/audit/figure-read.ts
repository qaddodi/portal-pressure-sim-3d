// The page's side of the figure faults (figure-faults.ts): what the figure's label layers show, where the FibroScan probe's body stands, the words of the cards and of the names, read ONCE per picture
// (never in a frame) beside the collision read it shares its obstacles with (collide.ts readCollide). The judging is pure and lives in figure-faults.ts; nothing here decides.
import { readBox, readStyle } from '../../layout-snap.ts';
import { probeLabel } from '../../../scene/labels/probe-labels.ts';
import { visibleWords } from './review-model.ts';
import { lineBoxes } from './scan-judge.ts';
import { judgeCollisions, readCollide, type Hit } from './collide.ts';
import { judgeFigure, type Fault, type FigDevice, type FigLabel, type Place, type SceneClaim } from './figure-faults.ts';
import type { Box } from './judge.ts';

/** The names the figure's label layers show: a station's, a caption's (the Circuit's, the Lobule's, the Sinusoid's), a callout, a step or a catheter card. Each sits directly in a `.lb-layer`;
 *  `data-on` is written by the layer while it is drawn, a ghost (a name crossing to a new place) is a still copy and never counts. */
const LABELS = ['.lb', '.cl', '.sv-region'].map((c) => `.lb-layer ${c}[data-on]:not(.lb-ghost)`).join(', ');
/** A layer the audit itself put over the page (the curtain, the debug panel). */
const OWN = '[data-debug], [data-capture-skip]';
const r1 = (v: number): number => Math.round(v * 10) / 10;
const opacityOf = (el: Element): number => { const v = parseFloat((el as HTMLElement).style?.opacity ?? ''); return Number.isFinite(v) ? v : 1; };

/** The FibroScan probe's body, in screen px: the body proper runs 76 px back from the tip along its turn and 13.8 either side
 *  (fibro-place.ts: only the body must stay on screen, the cable is a stub). */
export const PROBE_BACK = 76, PROBE_HALF = 13.8;
export function probeBody(tx: number, ty: number, turnDeg: number): Box {
  const a = (turnDeg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < 4; i++) {
    const u = i & 1 ? -2 : -PROBE_BACK, v = i & 2 ? PROBE_HALF : -PROBE_HALF, x = tx + u * c - v * s, y = ty + u * s + v * c;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return [r1(x0), r1(y0), r1(x1), r1(y1)];
}
/** The devices with a body on the screen now. */
export function readDevices(scan = probeLabel.scan): FigDevice[] {
  return scan.on && scan.shown >= 0.5 ? [{ name: 'the FibroScan probe', box: probeBody(scan.tx, scan.ty, scan.turn) }] : [];
}

/** The names on the figure now: their words, where each line of letters stands, and how opaque they are (a name and its first child carry it, written by the layer). */
export function readLabels(doc: Document = document, styleOf: (el: Element) => CSSStyleDeclaration = readStyle): FigLabel[] {
  const layers = new Map<Element, boolean>();
  const layerShown = (el: Element): boolean => {
    const layer = el.closest('.lb-layer');
    if (!layer) return false;
    let ok = layers.get(layer);
    if (ok === undefined) { const cs = styleOf(layer); ok = cs.display !== 'none' && cs.visibility !== 'hidden' && (parseFloat(cs.opacity) || 0) >= 0.5; layers.set(layer, ok); }
    return ok;
  };
  const range = doc.createRange(), out: FigLabel[] = [];
  for (const el of Array.from(doc.querySelectorAll<HTMLElement>(LABELS))) {
    if (el.closest(OWN) || !layerShown(el)) continue;
    const first = Array.from(el.children).find((k) => (k as HTMLElement).style?.opacity), alpha = opacityOf(el) * (first ? opacityOf(first) : 1);
    const text = visibleWords(el);
    if (!text || alpha <= 0) continue;
    const boxes: Box[] = [], walker = doc.createTreeWalker(el, 4 /* SHOW_TEXT */);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!(n.nodeValue ?? '').trim()) continue;
      range.selectNodeContents(n);
      boxes.push(...lineBoxes(Array.from(range.getClientRects(), (q) => ({ left: q.left, top: q.top, right: q.right, bottom: q.bottom }))));
    }
    if (boxes.length) out.push({ text, boxes, alpha: r1(alpha * 1000) / 1000 });
  }
  return out;
}

/** The words of every card on show, led by its place (a card is one place, the names on the figure are another): what the numbers are read from. */
export function readPlaces(doc: Document, labels: readonly FigLabel[]): Place[] {
  const cards = Array.from(doc.querySelectorAll('.dk-card[data-card]:not([data-phase="out"])')).map((c) => ({ place: `card ${c.getAttribute('data-card')}`, text: visibleWords(c) }));
  return [...cards, ...labels.filter((l) => l.alpha >= 0.5).map((l) => ({ place: 'a name on the figure', text: l.text }))].filter((p) => p.text);
}

/** The collisions of the page as it stands (collide.ts) and the figure's faults (figure-faults.ts), from one read. `claims` is the scene's side (figure-scene.ts; none in a test). */
export function readPicture(
  doc: Document = document, win: Window = window, claims: () => SceneClaim[] = () => [], styleOf: (el: Element) => CSSStyleDeclaration = readStyle,
): { hits: Hit[]; faults: Fault[] } {
  const c = readCollide(doc, win, styleOf), labels = readLabels(doc, styleOf);
  const faults = judgeFigure({ vw: c.vw, vh: c.vh, safe: c.safe, obstacles: c.obstacles, labels, devices: readDevices(), claims: claims(), places: readPlaces(doc, labels) });
  return { hits: judgeCollisions(c), faults };
}
