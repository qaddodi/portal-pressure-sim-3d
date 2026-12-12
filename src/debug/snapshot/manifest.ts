// The snapshot sets: named lists of targets the runner takes in order on one warm page per device (scripts/snapshot.mjs, docs/snapshot.md). Pure data, checked by a Node test
// (tests/snapshot-manifest.test.ts) and again by the runner before a browser starts. A set is added here; nothing is typed on the command line but a set's name.
import type { Target } from './types.ts';

export interface Entry {
  target: Target;
  /** an earlier target in the same set this one must reproduce: same patient, model moment, camera, labels and (within the tolerance) the same picture (A, then B, then A again) */
  sameAs?: string;
}
export interface SnapSet { id: string; title: string; entries: readonly Entry[] }

const T = (id: string, view: Target['view'], panel: Target['panel'], extra: Partial<Target> = {}): Target =>
  ({ id, preset: 'healthy', view, look: 'light', orbitDeg: 0, panel, chevrons: false, ...extra });

/** The first deliverable: Healthy, Anatomy, then the Tests card's Pressure pane, then the Circuit, then Anatomy again (it must come back as the first one was). */
export const SMOKE: SnapSet = {
  id: 'smoke',
  title: 'Healthy: Anatomy, Pressure, Circuit, Anatomy again',
  entries: [
    { target: T('anatomy', 'anatomic', 'none') },
    { target: T('pressure', 'anatomic', 'pressure') },
    { target: T('circuit', 'circuit', 'none') },
    { target: T('anatomy-again', 'anatomic', 'none'), sameAs: 'anatomy' },
  ],
};

export const SETS: readonly SnapSet[] = Object.freeze([SMOKE]);
export const setOf = (id: string): SnapSet | undefined => SETS.find((s) => s.id === id);

/** The screens a set can be taken on. `desktop` is the timing size (1200 x 820, pixel ratio 1); the others are the repository's own device list (src/ui/debug/devices.ts), read by the runner. */
export const DESKTOP = Object.freeze({ id: 'desktop', w: 1200, h: 820, dpr: 1, touch: false, phone: false });
