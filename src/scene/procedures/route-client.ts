// The page's side of the route worker (route-worker.ts). Root cause of a slide step that froze the page (iPhone ?perf at 7ea7faee, 3 Dec: an 84 ms frame and a 220 ms gap on the
// Carvedilol talk's first HVPG close-up): a catheter's route was laid on the page's thread the first time a slide, the chase camera or a procedure asked for it, and its rounded
// corners alone are 16 to 660 ms in node (BATO and the PPG needle the longest). After the first picture every route is laid once in a worker; `route3d` takes the result when it
// is for the route's own inputs (route3d.ts bendDigest) and lays it itself otherwise, as it always did. No worker (node, an old browser): nothing changes.
import { ROUTE_KINDS } from './route.ts';
import { awaitBent, takeBent, type RouteBent } from './route3d.ts';
import { smoothJoinsOn } from '../vessels/join-mode.ts';
import type { RouteAsk } from './route-worker.ts';

let started = false;
/** Starts the worker once (Stage, after the first picture): each route it lays is handed to route3d as it comes. Returns whether a worker was started. */
export function layRoutesAside(make: () => Worker = () => new Worker(new URL('./route-worker.ts', import.meta.url), { type: 'module' })): boolean {
  if (started) return false;
  if (typeof Worker === 'undefined') { awaitBent(null); return false; }
  started = true;
  let w: Worker;
  try { w = make(); } catch { awaitBent(null); return false; }
  awaitBent(ROUTE_KINDS);
  w.onmessage = (e: MessageEvent<RouteBent | { done: true }>) => {
    if ('done' in e.data) { w.terminate(); awaitBent(null); return; }
    takeBent(e.data);
  };
  w.onerror = () => { w.terminate(); awaitBent(null); };
  const ask: RouteAsk = { kinds: ROUTE_KINDS, mode: smoothJoinsOn() };
  w.postMessage(ask);
  return true;
}
