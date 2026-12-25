// A slide's figure cards (figure-cards.ts: the numbered steps, the marks) AND the station names on it, in node, with the real camera, the real card plan and the real placers, at any screen:
// what the figure writes on itself, the cards first and the names round them, as LabelLayer wires the two (the names keep off the cards' boxes and their leaders). A small DOM stands in for the page.
import { Vector3 } from 'three';
import { CameraRig } from '../src/scene/camera/rig.ts';
import { centredKind, planLayout, talkTop } from '../src/ui/layout/plan.ts';
import { viewAt, lastSlideShot, stopsOf } from '../src/ui/deck/presenter-machine.ts';
import { SHOTS } from '../src/scene/camera/shots.ts';
import { copiedSlideOf, labelsAt } from '../src/scene/labels/deck-link.ts';
import { figurePlan } from '../src/ui/deck/figure-plan.ts';
import { figureCalls } from '../src/ui/deck/figure-calls.ts';
import { FigureCards, type CardDeps, type FigCard } from '../src/scene/labels/figure-cards.ts';
import { LabelController, NO_STATE, type LabelDeps } from '../src/scene/labels/controller.ts';
import { NO_EXTRAS } from '../src/scene/labels/readings.ts';
import { labelUnit } from '../src/scene/labels/unit-rule.ts';
import { vesselLines } from '../src/scene/labels/vessel-lines.ts';
import { NETWORK_BY_ID } from '../src/scene/vessels/network.ts';
import { rectToBox, type Box } from '../src/scene/labels/geometry.ts';
import type { CopiedSlide } from '../src/decks/hp/types.ts';

class Style { [k: string]: unknown; setProperty(n: string, v: string) { this[n] = v; } removeProperty(n: string) { delete this[n]; return ''; } getPropertyValue(n: string) { return String(this[n] ?? ''); } }
class El {
  style = new Style(); dataset: Record<string, string> = {}; attrs = new Map<string, string>(); kids: El[] = []; className = ''; textContent = ''; innerHTML = '';
  appendChild(k: El) { this.kids.push(k); return k; } append(...ks: El[]) { this.kids.push(...ks); } remove() { /* no-op */ }
  querySelector() { return new El(); }
  setAttribute(n: string, v: string) { this.attrs.set(n, v); } removeAttribute(n: string) { this.attrs.delete(n); } hasAttribute(n: string) { return this.attrs.has(n); } getAttribute(n: string) { return this.attrs.get(n) ?? null; }
}
const g = globalThis as unknown as { document?: unknown };
g.document ??= { createElement: () => new El(), createElementNS: () => new El() };

export interface Screen { name: string; w: number; h: number; safe: { top: number; right: number; bottom: number; left: number } }
/** The owner's devices (iPhone 18 Pro and Pro Max upright, iPad landscape, Mac). */
export const DEVICES: readonly Screen[] = [
  { name: 'iPhone Pro', w: 402, h: 874, safe: { top: 62, right: 0, bottom: 34, left: 0 } },
  { name: 'iPhone Pro Max', w: 440, h: 956, safe: { top: 62, right: 0, bottom: 34, left: 0 } },
  { name: 'iPad', w: 1180, h: 820, safe: { top: 24, right: 0, bottom: 20, left: 0 } },
  { name: 'Mac', w: 1440, h: 900, safe: { top: 0, right: 0, bottom: 0, left: 0 } },
];
const measure = (t: string, size: number, _w?: number, track = 0) => t.length * size * 0.56 + track * t.length;
/** What the body figure draws (network.ts presenceOf, a settled healthy figure): never the sinusoid beds; collaterals and shunts as their slide opens them (taken as drawn here). */
export const drawnEdge = (edge: string): boolean => { const v = NETWORK_BY_ID.get(edge); return !!v && v.kind !== 'liver'; };

export interface CardsFigure { fc: FigureCards; ctl: LabelController; view: Box; blockers: Box[]; copied: CopiedSlide; ids: string[]; cards: FigCard[]; lines: readonly (readonly number[])[];
  /** Run n frames of 16 ms (the cards, then the names). */
  frames(n: number, each?: () => void): void }
/** A move of the picture under the slide (tests/figure-tags-ride.test.ts): every projected point is shifted by (dx, dy) px, and `moving` is what the camera says. Mutated by the test between frames. */
export interface Drift { dx: number; dy: number; moving: boolean }

/** The slide at `stop` with its figure cards placed and its names placed round them (null: no body figure, a panel, or nothing on the figure). */
export function cardsFigure(deckId: string, stops: ReturnType<typeof stopsOf>, stop: number, vp: Screen, drift?: Drift, opts: { calipers?: boolean; roomsDue?: () => boolean; organEnds?: CardDeps['organEnds'] } = {}): CardsFigure | null {
  const s = stops[stop]!;
  if (s.kind !== 'slide' || (s.slide.scene && s.slide.scene.view !== 'body')) return null;
  const copied = copiedSlideOf(deckId, s.slide);
  if (!copied) return null;
  const pos = { stop, beat: s.slide.vignette || s.slide.question || (s.slide as { interact?: unknown }).interact ? 1 : 0 };
  const v = viewAt(stops, pos, lastSlideShot(stops));
  const plan = planLayout(vp as never, [{ id: v.words, slot: 'words' as const, h: v.words === 'title' ? 420 : 300 }, ...(v.data ? [{ id: v.data, slot: 'data' as const, h: 230 }] : [])], 'words');
  if (plan.cards.length === 1 && !plan.strip && centredKind(plan.cards[0]!.id) === 'panel') return null;
  const shot = typeof v.shot === 'string' ? SHOTS[v.shot as keyof typeof SHOTS] : v.shot;
  const rig = new CameraRig(shot as never, plan.free); rig.resize(vp.w, vp.h); rig.update(0);
  const project = (p: Vector3, o: { x: number; y: number }) => { rig.project(p, o); if (drift) { o.x += drift.dx; o.y += drift.dy; } return o; };
  const view: Box = { x0: vp.safe.left, y0: talkTop(vp), x1: vp.w - vp.safe.right, y1: vp.h - vp.safe.bottom };
  const blockers = plan.cards.map((c) => rectToBox(c.rect)).concat(plan.strip ? [rectToBox(plan.strip.rect)] : []);
  const calls = figureCalls(figurePlan(copied), { fp: { shunt: 0.7 } });
  let t = 1000;
  const lines = vesselLines(project, (x) => drawnEdge((x as { id: string }).id));
  const deps: CardDeps = {
    project, cameraMoving: () => drift?.moving ?? false, view: () => view, blockers: () => blockers, vp: () => vp as never, measure: measure as never, now: () => t,
    roomsDue: opts.roomsDue ?? (() => false), organEnds: opts.organEnds ?? (() => false), lobule: () => null, lobuleRing: () => null, circuit: () => null, vessels: () => lines, drawn: drawnEdge,
  };
  const fc = new FigureCards(new El() as unknown as HTMLElement, deps);
  fc.set(calls.cards, opts.calipers ? calls.calipers : [], 0, []);
  const lab = labelsAt(stops, pos, deckId);
  const ldeps = {
    now: () => t, roomsDue: opts.roomsDue ?? (() => false), project, cameraMoving: () => false, free: () => rectToBox(plan.free), view: () => view, vp: () => vp, reversed: () => false,
    words: () => plan.cards.find((c) => c.slot === 'words')?.rect ?? null, blockers: () => [...blockers, ...fc.boxes], leads: () => fc.leads, measure,
    pressure: (n: string) => 4 + ((n.length * 1.7) % 18), reading: () => null, cathere: () => 0, drawn: (x: { id: string }) => drawnEdge(x.id),
    extras: (_n: string, P: number | null) => ({ ...NO_EXTRAS, number: P == null ? null : P.toFixed(1), unit: labelUnit({ selected: false, presenting: true, key: lab.key, unit: 'mmHg' }) }),
  } as unknown as LabelDeps;
  const ctl = new LabelController(ldeps);
  ctl.setState({ ...NO_STATE, key: lab.key, named: lab.named, shown: lab.shown, cath: lab.cath, presenting: true, organNames: true });
  // the cards place once the picture is still and their steps have come; the names round them
  const last = Math.max(0, ...calls.cards.map((c) => c.at ?? 0));
  for (let i = 0; i < (last + 1500) / 16; i++) { t += 16; fc.tick(); ctl.tick(); }
  for (let i = 0; i < 1200 / 16; i++) { t += 16; fc.tick(); ctl.tick(); }
  const frames = (n: number, each?: () => void) => { for (let i = 0; i < n; i++) { each?.(); t += 16; fc.tick(); ctl.tick(); } };
  return { frames, fc, ctl, view, blockers, copied, ids: calls.cards.map((c) => c.id), cards: calls.cards, lines };
}
