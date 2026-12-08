// What a tap on a view pill, the A key, Fit and the zoom buttons do, apart from the screen. Views the scene cannot draw yet say so (a line), and the pill stays where it was.
import { UI } from '../strings.generated.ts';
import { useShell } from './store.ts';
import { useUi } from '../ui-store.ts';
import type { ViewId } from './views.ts';
import { toggleKey } from './views.ts';
import { notYet, SILENT } from './words.ts';
import { freeRoom, viewRoom } from './room.ts';
import { cutRoom } from '../tests/room.ts';
import { sceneApi, sceneBuilt } from '../../scene/api.ts';
import { useCircuitTurn, screenPortrait } from '../../scene/circuit/pref.ts';
import { registerFeature } from './features.ts';
import { dropSelectionForView } from '../action/selection.ts';
import { clock, type TimerId } from '../../clock/frame.ts';

const label = (v: ViewId) => UI.views.find((x) => x.id === v)!.label;

/** The figure's room in free play for a view: the screen less the bars and the open cards (the room every free-play camera move frames in; the deck's `boxes.free` is a talk's). */
export function freePlayRoom(v: ViewId): { x: number; y: number; w: number; h: number } {
  const { vp, device } = useUi.getState();
  return cutRoom(viewRoom(v, vp, device));
}
/** Put the figure's view on the scene and fly the camera to it (the Circuit: the body's vessels fly onto the map, the camera on the same clock). */
export function showView(v: ViewId): void {
  const room = freePlayRoom(v);
  sceneApi.showView(v === 'lobule' ? 'lobule' : v === 'sinusoid' ? 'sinusoid' : v === 'circuit' ? 'circuit' : 'body', room);
}

export function goToView(v: ViewId): boolean {
  const s = useShell.getState();
  if (!s.ready[v]) { s.say(notYet(`The ${label(v)} view`)); return false; }
  useShell.setState({ view: v });
  dropSelectionForView(v);
  showView(v);
  return true;
}
/** Turn upright (the zoom group's and the Layers sheet's button, the circuit only): stand the map up (flow bottom to top) or lay it wide again, the camera on the same 480 ms. */
export function turnCircuit(): void {
  if (useShell.getState().view !== 'circuit') return;
  const { vp, device } = useUi.getState();
  sceneApi.setCircuitUpright(!useCircuitTurn.getState().upright, freeRoom(vp, device));
}
registerFeature('rotate', turnCircuit);
/** The screen turned (portrait <-> landscape): the Circuit follows, eased on the turn's own clock; off the map the turn is just laid for the next entry. */
export function followScreen(w: number, h: number, prev: { w: number; h: number } | null): void {
  const on = screenPortrait(w, h);
  if (prev && screenPortrait(prev.w, prev.h) === on) return;
  if (useShell.getState().view !== 'circuit') { useCircuitTurn.getState().set(on); return; }
  const { vp, device } = useUi.getState();
  sceneApi.setCircuitUpright(on, freeRoom(vp, device));
}
let lastVp: { w: number; h: number } | null = null;
useUi.subscribe((s) => { const v = s.vp; if (!v || (lastVp && lastVp.w === v.w && lastVp.h === v.h)) return; followScreen(v.w, v.h, lastVp); lastVp = { w: v.w, h: v.h }; });
/** A second tap on the active view, Fit, and the 0 key: ask the camera to fit the figure into its room again. In the sinusoid, Fit and zoom out back out to the lobule (2D). */
export function refitFigure(): void {
  if (useShell.getState().view === 'sinusoid') { goToView('lobule'); return; }
  useShell.setState({ refit: useShell.getState().refit + 1 });
}
export const ZOOM_IN = 1.4;
export function zoomFigure(dir: 'in' | 'out'): void {
  if (dir === 'out' && useShell.getState().view === 'sinusoid') { goToView('lobule'); return; }
  if (dir === 'in' && useShell.getState().view === 'sinusoid') { useShell.getState().say(SILENT.sinusoidIn); return; }
  // (a key or a button that does nothing says why in one short line, as a view that is not ready does: I-23)
  if (!sceneApi.zoomStep(dir === 'in' ? ZOOM_IN : 1 / ZOOM_IN)) useShell.getState().say(SILENT.held);
}
/** The A key. */
export function flipView(): boolean {
  const to = toggleKey(useShell.getState().view);
  if (!to) { useShell.getState().say(SILENT.flip); return false; }
  return goToView(to);
}

/** The camera's arrival (owner, 2 Dec 2026: the stain pill "should only appear once we're at the level of the lobule", "once the transition ... is done zooming").
 *  `landed` is null from the moment a view is asked for, so what waits for it leaves with the very first beat of the ask, before the zoom starts.
 *  It is the view again the frame the camera LANDS. The camera's own start and end say so (rig.ts onMoving, through sceneApi.onCameraMoving), not a poll and not a guessed delay:
 *  a flight that starts late still lands before the pill comes. A second tap on the same view (a refit) asks for no new view and takes nothing away. */
export type LandingEvent = 'start' | 'end' | 'grace';
/** One rule for the arrival (tests/stain-pill.test.ts). `start`: a flight began. `end`: a flight landed, which is an arrival only if one began after the ask. `grace`: the wait for a flight to
 *  begin is over; a camera already moving is mid-flight (wait for its end), one that is still had nothing to fly (the view was already framed): arrived. */
export const landingStep = (armed: boolean, ev: LandingEvent, movingNow = false): { armed: boolean; arrived: boolean } =>
  ev === 'start' ? { armed: true, arrived: false } : ev === 'end' ? { armed, arrived: armed } : movingNow ? { armed: true, arrived: false } : { armed, arrived: true };
/** How long a view is given to start a flight before it is taken as already there (a view that needs none). */
export const FLIGHT_GRACE_MS = 700;
export function watchLanding(): () => void {
  let stop = (): void => {};
  const begin = (v: ViewId): void => {
    stop();
    let armed = false, off: (() => void) | null = null, wait: TimerId | null = null, done = false;
    const finish = (): void => { stop(); if (useShell.getState().view === v) useShell.setState({ landed: v }); };
    const step = (ev: LandingEvent): void => {
      if (done) return;
      const r = landingStep(armed, ev, sceneApi.cameraMoving); armed = r.armed;
      if (r.arrived) { done = true; finish(); }
    };
    stop = (): void => { done = true; off?.(); off = null; if (wait != null) { clock.cancel(wait); wait = null; } };
    done = false;
    if (sceneBuilt()) off = sceneApi.onCameraMoving((on) => step(on ? 'start' : 'end'));
    wait = clock.after(() => { wait = null; step('grace'); }, FLIGHT_GRACE_MS, 'view-landing');
  };
  const off = useShell.subscribe((s, p) => {
    if (s.view === p.view) return;
    if (s.landed != null) useShell.setState({ landed: null });
    begin(s.view);
  });
  return () => { off(); stop(); };
}
