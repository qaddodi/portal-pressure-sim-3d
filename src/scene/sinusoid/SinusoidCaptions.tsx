// The sinusoid's words over the canvas: the two ends' names with their pressures, the sinusoid, the Kupffer cell, the stellate cell, the fenestrae, the space of Disse, the lymph, the
// hepatocyte (and the
// bile canaliculus when a slide points at it), in 2D's own layout (sinusoid/names.ts: wide across the screen, tall top to bottom with every name level) and the figure's one label type. They ride the
// picture while the camera pans or zooms it, are laid out again once it is still, and each one that must move crosses over by itself (labels/ride.ts CaptionRide: the one way every view's
// captions stand
// and move; they used to hide the moment anything moved, which the Circuit's and the Lobule's stopped doing on 20 Nov). Only transform and opacity are written per frame. A tap on one, in a
// talk, explains it (explain-store.ts).
import { useEffect, useRef } from 'react';
import { Vector3 } from 'three';
import '../labels/labels.css';
import '../circuit/captions.css';
import './names.css';
import { clock, DOM, MOTION_HITCH_MS } from '../../clock/frame.ts';
import { readModel } from '../lobule/read-model.ts';
import { useLookId } from '../../looks/use-look.ts';
import { figureTopNow } from '../../ui/layout/figure-top.ts';
import type { Rect } from '../../shared/layout/device.ts';
import { useUi } from '../../ui/ui-store.ts';
import { levelFor } from '../labels/free-set.ts';
import { useShell } from '../../ui/shell/store.ts';
import { useLabels } from '../labels/store.ts';
import { unitSays } from '../labels/unit-rule.ts';
import { MICRO_UNIT, microLensOf } from '../lobule/lens-reading.ts';
import { cel } from '../api.ts';
import { DIM_ALPHA, labelOpacity } from '../labels/alpha.ts';
import { CaptionGhosts, CaptionRide, paintCaption, hideCaption, type Spot } from '../labels/ride.ts';
import { HandWatch } from '../labels/hand-watch.ts';
import { makeMeasure } from '../labels/LabelLayer.tsx';
import { LS, lookVars, typeVars } from '../labels/type.ts';
import { sinusoidWorld } from '../lobule/frames.ts';
import { SINUSOID_L } from '../lobule/shots.ts';
import { type NameKey, type NamePlacement } from './names.ts';
import { SV_NOTE } from './names.ts';
import { useFootNote } from '../../shared/foot-note.ts';
import { chromeClaims } from '../labels/chrome-claims.ts';
import { creditClaim } from '../labels/credit-claim.ts';
import { calloutClaims } from '../labels/callout-claims.ts';
import { capOf, buildSinusoidNames, namesFree, namesOn, placeOf, readingOf, readingsSig } from './captions.ts';
import { type RNode, QUIET_KEYS, dotCss, regionClass, regionTree, treeKey } from './region.ts';
import { U } from './view.ts';
import { framePoint } from './portrait.ts';
import { MARK_PX, calloutOf } from './legend.ts';

/** 2D's end arrow (sinusoid's shader, the 3D scene's arrowOutline): a short broad shaft and a wide head, pointing along +x, its size 1 (the head 0.92 tall). */
export const END_ARROW_D = 'M-0.58 -0.17 L0 -0.17 L0 -0.46 L0.52 0 L0 0.46 L0 0.17 L-0.58 0.17 Z';
import { setSinusoidPlaced, useSinusoidNames } from './explain-store.ts';
import { onFontsArrive } from '../../shared/fonts-arrive.ts';

interface El { root: HTMLElement; lead: HTMLElement | null; ring: HTMLElement | null; ringTx: string; tx: string; words: string }
/** The four corners of a patch of the plane (µm along, µm across) the names ride by: its perspective carries every dot on it exactly (labels/ride.ts). */
const REF_UM: readonly (readonly [number, number])[] = [[0, -10], [40, -10], [40, 10], [0, 10]];
/** A name's dot: the end of its leader on what it names, or its box's middle when it stands on it. */
const dotOf = (p: NamePlacement): [number, number] => (p.leader ? [p.leader.x2, p.leader.y2] : [p.cx, p.cy]);

export function SinusoidCaptions() {
  const layer = useRef<HTMLDivElement>(null);
  const lookId = useLookId();
  const lookRef = useRef(lookId); lookRef.current = lookId;
  const retype = useRef<() => void>(() => {});
  useEffect(() => { retype.current(); }, [lookId]);

  useEffect(() => {
    const root = layer.current!;
    const measure = makeMeasure();
    const els = new Map<string, El>();
    const v3 = new Vector3(), pt = { x: 0, y: 0 }, f3: [number, number, number] = [0, 0, 0];
    let placed: NamePlacement[] = [], alpha = 0, last = -1, hold: { release(): void } | null = null;
    const gate = new CaptionRide(), ghosts = new CaptionGhosts(root), hand = new HandWatch(), corners = REF_UM.map(() => ({ x: 0, y: 0 }));

    // (the caption sizes kept by what each caption says, P10-10 below: declared before putVars, which clears them on its first call. Declared after it, the first call read it
    //  before its line ran and threw, and the one crash net round the label layers took every figure name down with it, 4 Dec)
    const sizes = new Map<string, readonly [number, number]>();
    const putVars = () => {
      const { vp } = useUi.getState();
      for (const [k, v] of Object.entries({ ...typeVars(vp), ...lookVars(lookRef.current, vp) })) root.style.setProperty(k, v);
      { const d = dotCss(); root.style.setProperty('--sv-dot', `${d.size}px`); root.style.setProperty('--sv-dot-w', `${d.ring}px`); root.style.setProperty('--sv-dot-halo', `${d.halo}px`); }
      root.style.setProperty('--cc-ink', (LS.LOOKS as Record<string, Record<string, string>>)[lookRef.current]!['text-3']!);
      sizes.clear();   // (the type changed: every size is read again)
      gate.invalidate();
    };
    putVars();
    retype.current = putVars;
    const offUi = useUi.subscribe((s, p) => { if (s.vp !== p.vp) putVars(); });

    /** a place of the plane (µm along, µm across, y down as the shader has it) on the canvas, CSS px */
    const proj = (x: number, y: number): [number, number] => {
      framePoint(x, y, U, 0, f3);   // (the plane keeps its own frame; the camera's roll turns it on screen)
      const w = sinusoidWorld(f3);
      cel.rig.project(v3.set(w[0], w[1], w[2]), pt);
      return [pt.x, pt.y];
    };
    const key = (p: NamePlacement) => p.key;
    /** the screen's visible sides, and the boxes drawn over the figure: the cards and the presenter bar (the ends' names stand between them along the vessel's band) */
    const edgeOf = (v: { w: number; safe: { left: number; right: number } }) => ({ l: v.safe.left, r: v.w - v.safe.right });
    // (and the room the app's chrome, the credit line and the slide's callouts take: chrome-claims.ts is the ONE list every writer on the figure keeps off, as the Anatomy's, the Circuit's and the
    //  Lobule's names do; UI review 4 Dec, B-10)
    const claimRects = (): Rect[] => [...chromeClaims.boxes, ...creditClaim.boxes, ...calloutClaims.boxes].map((c) => ({ x: c.x0, y: c.y0, w: c.x1 - c.x0, h: c.y1 - c.y0 }));
    const wallsOf = (b: { words: Rect | null; data: Rect | null; strip: Rect | null; bars: Rect[] }): Rect[] =>
      [...[b.words, b.data, b.strip, ...b.bars].filter((r): r is Rect => !!r), ...claimRects()];
    /** an end's arrow, pointing toward its vessel off the view on the screen as it stands (the portal venule's back upstream, the central vein's on downstream) */
    const endArrow = (k: 'in' | 'out'): 'l' | 'r' | 'u' | 'd' => {
      const a = proj(0, 0), b = proj(1, 0), d = k === 'in' ? -1 : 1, dx = (b[0] - a[0]) * d, dy = (b[1] - a[1]) * d;
      return Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u');
    };
    /** 2D's end arrow (arrowOutline: shaft and head), pointing along `dir`, placed outside the name on that side (names.css .sv-end-arrow) */
    const arrowEl = (dir: string): Element => {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', `sv-end-arrow sv-end-arrow-${dir}`); svg.setAttribute('viewBox', '-0.66 -0.54 1.26 1.08'); svg.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', END_ARROW_D);
      svg.appendChild(path);
      return svg;
    };
    const make = (id: string): El => {
      const r = document.createElement('div');
      r.className = regionClass(id as NameKey);   // (2D's own caption: its stylesheet sets the type, the case and the colour)
      r.dataset.target = `sinusoid:${id}`;
      if (QUIET_KEYS.includes(id as NameKey)) r.dataset.rank = 'quiet';
      root.appendChild(r);
      const lead = document.createElement('i'); lead.className = 'lb-lead'; root.appendChild(lead);
      // (no ring at the leader's end: 2D's paper-and-ink dot read as a white circle on the cell it names, mistaken for a nucleus, Mohammad 20 Nov 2026 "there is a white circle in it ... not
      //  sure what that circle is"; the leader simply ends on the part)
      const e: El = { root: r, lead, ring: null, ringTx: '', tx: '', words: '' };
      els.set(id, e);
      return e;
    };

    const node = (n: RNode | string): Node => {
      if (typeof n === 'string') return document.createTextNode(n);
      const e = document.createElement(n.tag);
      if (n.cls) e.className = n.cls;
      for (const [k, v] of Object.entries(n.style ?? {})) e.style.setProperty(k, v);
      e.append(...n.kids.map(node));
      return e;
    };
    /** a caption's words written as 2D's pageRun writes them (only when they changed), and its element returned */
    const fill = (e: El, name: string, value: string, key: NameKey, explain: NameKey | null): El => {
      const co = calloutOf(key);
      const tree = regionTree(name, value, explain === key ? SV_NOTE[key] ?? null : null, co ? { fill: co.mark.fill, edge: co.mark.edge, px: MARK_PX } : null);
      // the ends' arrows are 2D's (sinusoid-view.js layoutEnds and its shader's end arrow: a short broad shaft and a wide head, 22 px, in the name's ink on its halo), part of the name and
      // moving with it, outside it toward its vessel: left of the portal venule and right of the central vein on a wide screen, above the one and below the other on a tall one
      // (Mohammad 20 Nov 2026: "the arrow should not be a 3D thing; just make it part of the label", "should still be like the 2D version")
      const arrow = key === 'in' || key === 'out' ? endArrow(key) : '';
      const words = treeKey(tree) + arrow;
      if (e.words !== words) {
        e.words = words;
        e.root.replaceChildren(...tree.map(node));
        if (arrow) e.root.appendChild(arrowEl(arrow));
        e.root.setAttribute('aria-label', [name.replace(/\n/g, ' '), ...value.split(' · ').map((l) => l.replace('|', ' ').replace('~', ' '))].join(' '));
      }
      return e;
    };
    // A caption's size as the page sets it (2D: the stylesheet's type, read once when its words change). 12-prong review P10-10, 3 Dec: the size was read from the live caption right after its
    // words were
    // written, one caption at a time inside the tags phase, so every caption forced a layout of its own. Now each size is kept by what the caption says (its words, its arrow, one line or two)
    // until the
    // type changes, and the ones a solve has not seen are written into measuring copies all at once and read all at once: one layout for the lot (`solveNow`), none when every size is known.
    const wanted = new Map<string, { key: NameKey; name: string; value: string; note: string | null; inline: boolean }>();
    const sizeKey = (key: NameKey, name: string, value: string, note: string | null, inline: boolean): string => {
      const co = calloutOf(key), arrow = key === 'in' || key === 'out' ? endArrow(key) : '';
      const tree = regionTree(name, value, note ? SV_NOTE[key] ?? null : null, co ? { fill: co.mark.fill, edge: co.mark.edge, px: MARK_PX } : null);
      return `${key}\u0001${treeKey(tree)}${arrow}\u0001${inline ? 1 : 0}`;
    };
    /** the size of a caption, known or asked for (an unknown one is measured with the rest after the solve, and the solve runs again) */
    const size = (key: NameKey, name: string, value: string, note: string | null, inline = false): readonly [number, number] => {
      const k = sizeKey(key, name, value, note, inline), got = sizes.get(k);
      if (got) return got;
      wanted.set(k, { key, name, value, note, inline });
      return [1, 1];
    };
    /** the copies the sizes are read from: the caption's own class in the caption layer, hidden, never a target */
    const rulers: El[] = [];
    const measureWanted = (): void => {
      const asks = [...wanted];
      wanted.clear();
      while (rulers.length < asks.length) {
        const r = document.createElement('div');
        // (hidden as every caption is until the layer turns it on, names.css: a ruler never is)
        root.appendChild(r);
        rulers.push({ root: r, lead: null, ring: null, ringTx: '', tx: '', words: '' });
      }
      // (all written, then all read: one layout)
      asks.forEach(([, a], i) => {
        const e = rulers[i]!;
        e.root.className = regionClass(a.key);
        fill(e, a.name, a.value, a.key, a.note ? a.key : null);
        e.root.toggleAttribute('data-inline', a.inline);   // (names.css: the name and its readings on one line; measured so)
      });
      asks.forEach(([k], i) => { const r = rulers[i]!.root; sizes.set(k, [r.offsetWidth, r.offsetHeight]); });
    };

    const solveNow = () => {
      const { vp } = useUi.getState();
      const level = levelFor(useShell.getState().figure.labelLevel, useLabels.getState().presenting);
      const m = readModel(cel.lobule.inkContext()?.model) ?? null;
      const st = useSinusoidNames.getState();
      const free = namesFree(cel.rig.targetRoom, { w: vp.w, h: vp.h }, useFootNote.getState().rect);
      const solve = () => buildSinusoidNames({
        view: cel.sinus, proj, vp, measure, size, stage: { w: vp.w, h: vp.h }, free, insTop: figureTopNow(), edge: edgeOf(vp), walls: wallsOf(useUi.getState().boxes),
        model: m ? capOf(m) : null, pUnit: pUnit(), lens: lensNow(), ref: refNow(), explain: st.explain, lit: st.lit,
      });
      // (a solve that met a size it did not know is solved again once they are all read: the layout is the one the true sizes give, as before)
      let built = solve();
      for (let n = 0; wanted.size && n < 4; n++) { measureWanted(); built = solve(); }
      const next = level === 'none' ? [] : built;
      // (2D's layout is the place; the ride carries each name by its dot, the box standing where the layout put it against that dot)
      const spots = new Map<string, Spot>();
      for (const p of next) {
        const [ax, ay] = dotOf(p), b = placeOf(p);
        spots.set(p.key, { p: { id: p.key, form: p.inline ? 1 : 0, dx: b.x - ax, dy: b.y - ay, w: b.w, h: b.h, leader: !!p.leader, au: 0.5 }, ax, ay });
      }
      const write = () => {
        placed = next;
        setSinusoidPlaced(placed);
        for (const p of placed) {
          const e = els.get(p.key) ?? make(p.key);
          fill(e, p.name, p.value, p.key, st.explain);
          e.root.toggleAttribute('data-inline', !!p.inline);
        }
      };
      return { spots, write };
    };

    /** the pressures say mmHg unless the key in force (a slide's, or in free play the lens itself) already says it */
    // (the sinusoid's own lens, after in-view.ts: its key names that one, and the readings print the quantity it names; the unit is said where that key does not say it)
    const lensNow = () => microLensOf(cel.sinus.lensShown);
    const refNow = () => cel.lobule.inkContext()?.ref ?? null;
    const pUnit = () => unitSays({ presenting: useLabels.getState().presenting, key: useLabels.getState().key, lens: cel.sinus.lensShown }, MICRO_UNIT[lensNow()]);

    /** The readings as the model has them now, written in place into the names that stand (no solve, no jump): the numbers move with the pulse and the treatments, the places do not. */
    const refreshReadings = () => {
      const m = readModel(cel.lobule.inkContext()?.model), cm = m ? capOf(m) : null;
      for (const p of placed) {
        const v = readingOf(p.key, cm, cel.sinus.porosity, cel.sinus.isPortrait, pUnit(), lensNow(), refNow(), cel.sinus.inletWords);
        if (v === null || v === p.value || !p.value) continue;
        p.value = v;
        const e = els.get(p.key);
        if (e) fill(e, p.name, v, p.key, useSinusoidNames.getState().explain);
      }
    };

    /** Everything that decides what the names say and where they may stand but the plane's place on the screen (a pan or a zoom only carries them until it is still). */
    const layoutSig = (): string => {
      const { vp } = useUi.getState(), st = useSinusoidNames.getState();
      const m = readModel(cel.lobule.inkContext()?.model);
      const fr = namesFree(cel.rig.targetRoom, { w: vp.w, h: vp.h }, useFootNote.getState().rect);
      return [vp.w, vp.h, wallsOf(useUi.getState().boxes).map((b) => `${b.x},${b.y},${b.w},${b.h}`).join(';'), cel.sinus.isPortrait,
        levelFor(useShell.getState().figure.labelLevel, useLabels.getState().presenting), [fr.l, fr.t, fr.r, fr.b].join(','), lookRef.current, st.explain, [...st.lit].join(' '),
        Math.round(cel.sinus.porosity * 100), readingsSig(m ? capOf(m) : null, pUnit(), lensNow(), refNow(), cel.sinus.inletWords)].join('|');
    };
    const view = () => { const { vp } = useUi.getState(); return { x0: 0, y0: figureTopNow(), x1: vp.w, y1: vp.h }; };
    const walls = () => wallsOf(useUi.getState().boxes).map((r) => ({ x0: r.x, y0: r.y, x1: r.x + r.w, y1: r.y + r.h }));

    const tick = () => {
      const now = clock.now(), dt = last < 0 ? 16 : Math.min(clock.hitchCap(MOTION_HITCH_MS), now - last);
      last = now;
      const on = namesOn(cel.view, cel.sinus.group.visible, cel.diveHeld);
      // (the corners keep their last real read while the names are off: a name still fading out is never carried by a collapsed quad, the Lobule's rule)
      if (on) REF_UM.forEach(([x, y], i) => { const q = proj(x, y); corners[i]!.x = q[0]; corners[i]!.y = q[1]; });
      const g = gate.step({
        now, dt, on, moving: cel.rig.isMoving || cel.sinus.diveShareNow != null, byHand: hand.step(cel.rig.handView, cel.rig.isMoving),
        a: corners[0]!, b: corners[1]!, c: corners[2]!, d: corners[3]!, layout: layoutSig,
        place: solveNow, snap: (id) => { const e = els.get(id); if (e) ghosts.snap(id, e); }, view, walls,
      });
      if (!g.solved && g.alpha > 0) refreshReadings();
      alpha = g.alpha;
      const ex = useSinusoidNames.getState().explain;
      const shown = new Set<string>(), ghostOn = new Set<string>();
      for (const d of g.draws) {
        const e = d.ghost ? ghosts.get(d.id) : els.get(d.id);
        if (!e) continue;
        // (the name's end arrows follow it: a name that is dimmed or gone takes its arrow with it)
        paintCaption(e, { ...d, alpha: labelOpacity(d.alpha, ex && ex !== d.id ? 1 : 0) });
        (d.ghost ? ghostOn : shown).add(d.id);
      }
      for (const [id, e] of els) if (!shown.has(id)) hideCaption(e);
      ghosts.sweep(ghostOn);
      // the end arrows follow their names (2D: a presenter slide that is not about an end dims both; outside a talk, 1)
      const endA = on ? Math.max(0, Math.min(1, alpha)) : 0;
      // (the end arrows are part of the 3D: their change asks the figure for a frame, since this layer's own frames are page-only and leave the canvas as it was)
      if (cel.sinus.setEndShown(alpha > 0 || !on ? 1 : endA, alpha > 0 || !on ? 1 : endA)) clock.invalidate('sinusoid-ends');
      const busy = g.busy;
      if (busy && !hold) hold = clock.hold('sinusoid-captions', DOM);
      else if (!busy && hold) { hold.release(); hold = null; }
    };
    const off = clock.on('tags', tick, 1, { name: 'SinusoidCaptions' });
    // (a store change only asks for a frame: the signature holds everything the names depend on; forcing a new solve on any shell change made them jump, 20 Nov. A font forces one.)
    const wake = () => { clock.invalidate('sinusoid-captions'); };
    const refont = () => { sizes.clear(); measure.reset(); gate.invalidate(); clock.invalidate('sinusoid-captions'); };
    const offShell = useShell.subscribe(wake);
    const offLab = useLabels.subscribe((s, p) => { if (s.presenting !== p.presenting) wake(); });
    const offFoot = useFootNote.subscribe(wake);
    const offChrome = chromeClaims.subscribe(wake), offCredit = creditClaim.subscribe(wake), offCallouts = calloutClaims.subscribe(wake);
    // (the room itself is read each frame in the signature: it moves with the camera's room, which the cards and the shell set)
    const offUi2 = useUi.subscribe((s, p) => { if (s.boxes !== p.boxes) wake(); });
    const offEx = useSinusoidNames.subscribe((s, p) => { if (s.explain !== p.explain || s.lit !== p.lit) wake(); });
    const offFonts = onFontsArrive(refont);   // (each batch of fonts, however late it began: 19 Dec review C-1)
    void DIM_ALPHA; void SINUSOID_L;
    return () => {
      offFonts(); off(); offShell(); offLab(); offFoot(); offChrome(); offCredit(); offCallouts(); offUi(); offUi2(); offEx(); hold?.release(); ghosts.clear();
      for (const e of els.values()) { e.root.remove(); e.lead?.remove(); e.ring?.remove(); }
      // (the rulers go with the layer itself)
    };
  }, []);

  return <div ref={layer} className="lb-layer cc-layer sv-layer" aria-hidden="true" />;
}
