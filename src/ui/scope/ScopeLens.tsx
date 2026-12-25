// The scope view on the figure (scope-lens.js, mock C1: "C1 is perfect"), for every slide that scope-want.ts picks, in every deck. The ring on the varices is the scene's (disease/scope-ring.ts,
// the GPU, in world units: it eases in and out and moves with every zoom, pan and turn); this is its tap and its lens. A tap on the ring opens a round lens in the nearest free space beside it (never over
// the cards, the bar or the bleed), joined to it by a faint cone, with the existing endoscopic view in it (the Tests card's own scope: its GPU field, its bleed and bands, the slide's own numbers) and a
// caption of the grade. The lens is kept to its ring: on every frame the layer is moved by one `transform` to the same offset from the ring, so ring and lens move as one, never eased behind the figure. The cone
// is taken down while the camera moves and laid again once it has held still, when the lens is also looked at once more and glides clear of a card it has gone under.
// A tap or click anywhere outside it shuts it, and so does Escape (scope-tap.ts); it has no close button (Mohammad, 4 Dec).
import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { clock, type TimerId } from '../../clock/frame.ts';
import { Standing } from '../live/standing.ts';
import { dueRooms } from '../../scene/labels/due-rooms.ts';
import { latest, onFrame } from '../../engine/index.ts';
import { gastricUp } from '../../engine/hales/portal/scenario.js';
import { sceneApi } from '../../scene/api.ts';
import type { ScopeRingScreen } from '../../scene/disease/scope-ring.ts';
import { placeLens, coneLines, lensFits, lensCentre, LENS_GAP } from '../../scene/disease/kit/scope-lens-rule.js';
import { useUi } from '../ui-store.ts';
import { lazyRetry } from '../../boot/lazy-retry.ts';
import { useScopeWant } from './scope-want.ts';
import { scopeClaims, circleBox, unionBox } from '../../scene/labels/scope-claims.ts';
import { newGate, stepGate, type Gate } from './scope-gate.ts';
import { scopeOptions } from '../tests/endo/readings.ts';
import { captionOf, placeCaption } from './scope-caption.ts';
import { LS, fontPx, haloPx, lookVars, typeVars } from '../../scene/labels/type.ts';
import { useLookId } from '../../looks/use-look.ts';
import '../../scene/labels/labels.css';
import { fieldOf } from './scope-field.ts';
import { D_SMALL } from '../motion.ts';
import { tapOutside, scopeLens, LENS_OWN, TAP_SETTLE_MS, cardZoomUp, tapShuts } from './scope-tap.ts';
import { Control } from '../surface/Button.tsx';

const ScopeView = lazyRetry(() => import('../tests/endo/EndoPane.tsx').then((m) => ({ default: m.ScopeView })));
/** How long the camera must hold still before the cone is laid again and the lens is looked at once more, ms (a settle wait, not a move). */
const STILL_MS = 160;
/** The ring's tap: at least 44 px across (ringHit's reach: the ring's radius and 8 px, never under 22). */
const HIT = 44;
/** How many times the lens that opens by itself looks for the ring before it gives up (the ring eases in: a slow device brings it later), and how far apart, ms. */
const AUTO_TRIES = 96, AUTO_AGAIN_MS = 48;
/** How far the ring drifts in a frame and still counts as standing, px: the names' own rule (labels/controller.ts), so the lens opens as the names land and not after the last of the camera's ease. */
const RING_STILL_PX = 0.35;
const OPT = scopeOptions({});
type Any = any;

interface Anchor { cx: number; cy: number; ux: number; uy: number; R: number; gap: number }
interface Placed { x: number; y: number; r: number; ox: number; oy: number }
const newRing = (): ScopeRingScreen => ({ x: 0, y: 0, r: 0, bx: 0, by: 0, br: 0, bleed: { l: 0, t: 0, r: 0, b: 0 } });

export function ScopeLens() {
  const want = useScopeWant((s) => s.want), grows = useScopeWant((s) => s.grows), key = useScopeWant((s) => s.key), auto = useScopeWant((s) => s.auto);
  const [placed, setPlaced] = useState<Placed | null>(null);
  const [on, setOn] = useState(false);
  const [cap, setCap] = useState('');
  // (the caption is set as a figure name: the label layer's own sizes, weights, halo and the look's ink, read from the one source, type.ts)
  const vp = useUi((s) => s.vp), lookId = useLookId();
  const capType = { ...typeVars(vp), ...lookVars(lookId, vp) };
  // (the lens on its way out, or its slide gone: it keeps the picture it had, live/standing.ts)
  const [leaving, setLeaving] = useState(false), openKey = useRef(key);
  const [nth, setNth] = useState(0);   // (a scope of its own for each opening: it is drawn first from the frame now, never from one kept from an earlier opening)
  const hit = useRef<HTMLButtonElement>(null), layer = useRef<HTMLDivElement>(null), cone = useRef<SVGSVGElement>(null);
  const live = useRef({
    want, grows, auto, key, autoDone: false, autoTries: 0, autoT: null as TimerId | null, ringMoved: 0, open: false, gate: newGate() as Gate, ring: newRing(), A: null as Anchor | null,
    lastMove: 0, wake: null as TimerId | null, still: null as TimerId | null, shut: null as TimerId | null, pushed: '', claimDirty: true, dx: NaN, dy: NaN, rx: NaN, ry: NaN, rr: NaN,
  });
  const L = live.current;
  L.want = want; L.grows = grows; L.auto = auto; L.key = key;
  scopeClaims.setWants(want);   // (a caliper across the varices keeps clear of the ring for the whole slide, whether or not the ring stands yet)

  // ── the ring: stands while the slide wants it and the patient has varices (scope-gate.ts), eased by the scene ──
  const look = useRef<() => void>(() => undefined);
  look.current = () => {
    const f = latest.frame as Any, r = stepGate(L.gate, { want: L.want, grows: L.grows, present: !!f?.metrics?.varix?.present, gastric: gastricUp(f?.params ?? {}), open: L.open }, clock.now());
    L.gate = r.gate;
    if (r.close) closeRef.current();
    dueRooms.set('scope', autoDue(), clock.now());
    const ringOn = L.want && L.gate.has, k = `${ringOn ? 1 : 0}${L.open ? 1 : 0}`;
    if (k !== L.pushed) { L.pushed = k; sceneApi.setScopeRing(ringOn, L.open && ringOn); if (ringOn) armAuto.current(); }
    clock.cancel(L.wake); L.wake = null;
    if (r.wake != null) L.wake = clock.after(() => { L.wake = null; look.current(); }, r.wake + 8, 'scope-gate');
  };
  const closeRef = useRef<() => void>(() => undefined);

  // ── the lens that opens by itself (the EVL slides): once the ring stands and the camera has held still, once for each visit to the slide; a lens the viewer shuts stays shut ──
  // (while it is still to come the names wait for it: they land once, round it)
  const autoDue = () => L.want && L.auto && L.gate.has && !L.open && !L.autoDone && L.autoTries < AUTO_TRIES;
  const armAuto = useRef<(ms?: number) => void>(() => undefined);
  armAuto.current = (ms = STILL_MS + 40) => {
    if (!L.auto || L.autoDone || L.open) return;
    clock.cancel(L.autoT);
    L.autoT = clock.after(() => {
      L.autoT = null;
      if (!L.auto || L.autoDone || L.open || !L.want || !L.gate.has) return;
      if (sceneApi.cameraMoving || clock.now() - L.ringMoved < STILL_MS) { armAuto.current(AUTO_AGAIN_MS); return; }   // (the camera is still on its way)
      if (!sceneApi.scopeRingScreen(L.ring)) { if (++L.autoTries < AUTO_TRIES) armAuto.current(AUTO_AGAIN_MS); return; }   // (the ring has not come up yet)
      L.autoDone = true;
      openRef.current();   // (placeLens keeps it off the cards; where nothing fits it stays shut and the ring stays tappable)
    }, ms, 'scope-lens');
  };
  const openRef = useRef<() => void>(() => undefined);

  // a new slide: a lens left open shuts as a tap shuts it, the gate starts again for it
  useEffect(() => {
    closeRef.current();
    clock.cancel(L.autoT); L.autoT = null; L.autoDone = false; L.autoTries = 0; L.ringMoved = clock.now();
    L.gate = newGate(); L.pushed = '';
    look.current();
  }, [key, want, grows, auto]);
  useEffect(() => onFrame(() => look.current()), []);
  // lint-ok long-line: as it stood; the line only lost its dead eslint-disable comment
  useEffect(() => () => { clock.cancel(L.wake); clock.cancel(L.still); clock.cancel(L.shut); clock.cancel(L.autoT); dueRooms.set('scope', false, 0); sceneApi.setScopeRing(false, false); scopeClaims.setWants(false); scopeClaims.set([]); }, []);

  // ── open and shut ──
  const place = () => {
    const ring = L.ring, ui = useUi.getState(), vp = ui.vp;
    if (!sceneApi.scopeRingScreen(ring)) return null;
    const { bounds, rects } = fieldOf(ring, ui);
    const size = Math.round(Math.min(150, Math.max(70, Math.min(vp.w, vp.h) * 0.18)));
    const P = placeLens({ x: ring.x, y: ring.y, r: ring.r }, bounds, rects, size) as { x: number; y: number; r: number } | null;
    if (!P) return null;
    const d = Math.hypot(P.x - ring.x, P.y - ring.y) || 1;
    L.A = { cx: P.x, cy: P.y, ux: (P.x - ring.x) / d, uy: (P.y - ring.y) / d, R: P.r, gap: d - ring.r - P.r };
    L.dx = NaN; L.dy = NaN;
    return { ...P, ox: Math.round(ring.x - (P.x - P.r)), oy: Math.round(ring.y - (P.y - P.r)) };
  };
  const open = () => {
    if (L.open || !L.want || !L.gate.has) return;
    const P = place();
    if (!P) return;
    clock.cancel(L.shut); L.shut = null;
    L.claimDirty = true; L.open = true; openKey.current = L.key; setLeaving(false); setNth((n) => n + 1); setPlaced(P); setOn(false); setCap(captionOf(latest.frame));
    clock.after(() => { if (L.open) setOn(true); }, 30, 'scope-lens');
    layCone(true);
    look.current();
  };
  openRef.current = open;
  const close = () => {
    if (!L.open) return;
    L.claimDirty = true; L.open = false; L.A = null;
    clock.cancel(L.still); L.still = null;
    setOn(false); setLeaving(true); layCone(false);
    clock.cancel(L.shut);
    // (it glides shut as it opened, back into the ring, by its own opacity and transform; taken down once that is over)
    L.shut = clock.after(() => { L.shut = null; if (!L.open) setPlaced(null); }, D_SMALL + 20, 'scope-lens');
    look.current();
  };
  closeRef.current = close;

  // ── the camera moving: ring, hit and lens on one transform each frame; the cone down while it moves ──
  const layCone = (show: boolean) => {
    const el = cone.current;
    if (!el) return;
    const A = L.A, ring = L.ring;
    if (!show || !A || !sceneApi.scopeRingScreen(ring)) { el.style.opacity = '0'; return; }
    const c = { x: 0, y: 0 };
    lensCentre(c, ring, A);
    const lines = coneLines({ x: ring.x, y: ring.y, r: ring.r }, { x: c.x, y: c.y, r: A.R + 5 }) as number[][] | null;
    if (!lines) { el.style.opacity = '0'; return; }
    el.querySelectorAll('line').forEach((ln, i) => {
      // (each line starts a little off the ring's edge and stops short of the lens's rim: it joins them, it never runs over either)
      const q = lines[i % 2]!, dx = q[2]! - q[0]!, dy = q[3]! - q[1]!, n = Math.hypot(dx, dy) || 1, a = 4 / n, b = 9 / n;
      if (n < 24) { ln.setAttribute('x1', '0'); ln.setAttribute('y1', '0'); ln.setAttribute('x2', '0'); ln.setAttribute('y2', '0'); return; }
      ln.setAttribute('x1', (q[0]! + dx * a).toFixed(1)); ln.setAttribute('y1', (q[1]! + dy * a).toFixed(1)); ln.setAttribute('x2', (q[2]! - dx * b).toFixed(1)); ln.setAttribute('y2', (q[3]! - dy * b).toFixed(1));
    });
    el.style.opacity = '1';
  };
  const settle = () => {
    L.still = null;
    const A = L.A, ring = L.ring;
    if (!L.open || !A) return;
    if (!sceneApi.scopeRingScreen(ring)) { close(); return; }
    const ui = useUi.getState(), { bounds, rects } = fieldOf(ring, ui), c = { x: 0, y: 0 };
    lensCentre(c, ring, A);
    L.claimDirty = true;
    if (!lensFits(c.x, c.y, A.R, bounds, rects)) {
      const P = placeLens({ x: ring.x, y: ring.y, r: ring.r }, bounds, rects, A.R, true) as { x: number; y: number; r: number } | null;
      if (P) {
        // (it glides to the nearest spot that is free, its size kept: the layer's transform is eased for this one move)
        const d = Math.hypot(P.x - ring.x, P.y - ring.y) || 1;
        layer.current?.classList.add('glide');
        A.ux = (P.x - ring.x) / d; A.uy = (P.y - ring.y) / d; A.gap = d - ring.r - A.R;
        L.dx = NaN; follow();
        clock.after(() => layer.current?.classList.remove('glide'), D_SMALL + 80, 'scope-lens');
      }
    }
    layCone(true);
  };
  const follow = () => {
    const A = L.A, ring = L.ring, el = layer.current;
    if (!A || !el) return;
    const c = { x: 0, y: 0 };
    lensCentre(c, ring, A);
    const tx = c.x - A.cx, ty = c.y - A.cy;
    if (tx === L.dx && ty === L.dy) return;
    L.dx = tx; L.dy = ty;
    el.style.transform = `translate3d(${tx.toFixed(2)}px,${ty.toFixed(2)}px,0)`;
  };
  useEffect(() => clock.on('tags', () => {
    const ring = L.ring, b = hit.current;
    dueRooms.set('scope', autoDue(), clock.now());
    const shown = (L.want && L.gate.has) || L.open;
    if (!shown || !sceneApi.scopeRingScreen(ring)) { scopeClaims.set([]); L.claimDirty = true; if (b && !b.hidden) b.hidden = true; if (L.open) close(); return; }
    if (b) {
      if (b.hidden) b.hidden = false;
      if (ring.x !== L.rx || ring.y !== L.ry || ring.r !== L.rr) {
        const k = Math.max(ring.r + 8, HIT / 2) / (HIT / 2);
        b.style.transform = `translate3d(${(ring.x - HIT / 2).toFixed(2)}px,${(ring.y - HIT / 2).toFixed(2)}px,0) scale(${k.toFixed(3)})`;
      }
    }
    const moved = ring.x !== L.rx || ring.y !== L.ry || ring.r !== L.rr;
    if (Math.abs(ring.x - L.rx) > RING_STILL_PX || Math.abs(ring.y - L.ry) > RING_STILL_PX) { L.ringMoved = clock.now(); if (!L.open) armAuto.current(); }
    L.rx = ring.x; L.ry = ring.y; L.rr = ring.r;
    // (the room the ring, its badge and an open lens take: the names and the callouts keep off it; written when something moved, never built per frame at rest)
    if (moved || L.claimDirty) {
      L.claimDirty = false;
      const claim = unionBox(circleBox(ring.x, ring.y, ring.r, 5), circleBox(ring.bx, ring.by, ring.br, 5)), A = L.A;
      if (L.open && A) {
        const c = { x: 0, y: 0 };
        lensCentre(c, ring, A);
        scopeClaims.set([claim, circleBox(c.x, c.y, A.R, 9), { x0: c.x - 80, y0: c.y + A.R + 6, x1: c.x + 80, y1: c.y + A.R + 30 }]);
      } else scopeClaims.set([claim]);
    }
    if (L.open && moved) {
      follow();
      if (cone.current && cone.current.style.opacity !== '0') cone.current.style.opacity = '0';
      L.lastMove = clock.now();
      if (!L.still) L.still = clock.after(() => { const w = L.lastMove + STILL_MS - clock.now(); if (w > 8) { L.still = clock.after(() => { L.still = null; settle(); }, w, 'scope-lens'); } else settle(); }, STILL_MS, 'scope-lens');
    }
  }, 5, { name: 'ScopeLens' }), []);

  // ── the caption follows the model while the lens is up ──
  useEffect(() => (placed ? onFrame((f) => L.open && setCap((o) => { const c = captionOf(f); return c === o ? o : c; })) : undefined), [placed]);

  // ── a tap or click anywhere outside it shuts it (a drag, pinch or turn of the figure does not): pointer events, as the figure's canvas sends no click on touch (scope-tap.ts) ──
  useEffect(() => {
    if (!placed) return;
    const t = tapOutside((el) => !!(el as Element | null)?.closest?.(LENS_OWN));
    // (a card zoom parks the lens and is no tap away: the tap that zooms a card, or puts the zoom back, leaves it open, and it comes back when the zoom ends)
    let zoomAtDown = false, wait: TimerId | null = null;
    const pd = (e: PointerEvent) => { t.down(e); zoomAtDown = cardZoomUp(); };
    const pu = (e: PointerEvent) => {
      if (!t.up(e) || !L.open || !tapShuts(zoomAtDown, cardZoomUp())) return;
      const atDown = zoomAtDown;
      clock.cancel(wait);
      wait = clock.afterReal(() => { wait = null; if (L.open && tapShuts(atDown, cardZoomUp())) close(); }, TAP_SETTLE_MS, 'scope-lens');
    };
    const pc = (e: PointerEvent) => t.cancel(e);
    const on: [string, (e: PointerEvent) => void][] = [['pointerdown', pd], ['pointerup', pu], ['pointercancel', pc]];
    for (const [k, f] of on) window.addEventListener(k, f as EventListener, true);
    return () => { clock.cancel(wait); for (const [k, f] of on) window.removeEventListener(k, f as EventListener, true); };
  }, [placed]);

  // ── Escape shuts it (a talk's Esc order, deck/useDeckInput.ts) ──
  useEffect(() => {
    scopeLens.isOpen = () => L.open; scopeLens.close = () => closeRef.current();
    return () => { scopeLens.isOpen = () => false; scopeLens.close = () => undefined; };
  }, []);

  useLayoutEffect(() => { if (placed && layer.current) { layer.current.style.transform = ''; } }, [placed]);

  return (
    <>
      <svg ref={cone} className="pz-lens-cone" aria-hidden="true" style={{ opacity: 0 }}>
        <g className="halo"><line /><line /></g>
        <g className="ink"><line /><line /></g>
      </svg>
      {placed && (
        <div ref={layer} className={`pz-lens${on ? ' on' : ''}`} data-scope-lens="">
          <div className="pz-lens-disc" role="img" aria-label="Endoscopic view of the esophagus, live"
            style={{ left: placed.x - placed.r, top: placed.y - placed.r, width: placed.r * 2, height: placed.r * 2, ['--lens-ox' as string]: `${placed.ox}px`, ['--lens-oy' as string]: `${placed.oy}px` }}
            onClick={() => close()}>
            <div className="pz-lens-inst" key={nth}>
              <Standing.Provider value={!leaving && openKey.current === key}><Suspense fallback={null}><ScopeView square={placed.r * 2} opt={OPT} slide /></Suspense></Standing.Provider>
            </div>
          </div>
          {(() => { const cp = placeCaption(cap, placed.r, fontPx(LS.NAME.size, vp), haloPx(vp)); return (
            <span className="pz-lens-cap lb-word" data-under={cp.inside ? undefined : ''} style={{ ...capType, left: placed.x, top: Math.round(placed.y + cp.top) }}>{cp.lines.join('\n')}</span>
          ); })()}   {/* (inside the inset's own foot, never under it: the caption sat past the lens where the teaching card covered it, Resuscitating an acute variceal bleed 8) */}
        </div>
      )}
      <Control ref={hit} type="button" className="pz-lens-hit" hidden aria-label="Open the endoscopic view of the esophagus" onClick={() => (L.open ? close() : open())} />
    </>
  );
}

void LENS_GAP;
