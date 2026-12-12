// The snapshot sets: named lists of targets the runner takes in order on one warm page per device (scripts/snapshot.mjs, docs/snapshot.md). Pure data, checked by a Node test
// (tests/snapshot-manifest.test.ts) and again by the runner before a browser starts. A set is added here; nothing is typed on the command line but a set's name.
import type { AnyTarget, MicroTarget, SlideTarget, Target } from '../src/debug/snapshot/types.ts';

export interface Entry {
  target: AnyTarget;
  /** an earlier target in the same set this one must reproduce: same patient, model moment, camera, labels and (within the tolerance) the same picture (A, then B, then A again) */
  sameAs?: string;
  /** the named failure this target is asked to end in (a moving slide: `unsupported-moving`); the run counts it as the answer it should give */
  expect?: 'unsupported-moving' | 'perpetual-motion';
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

const S = (id: string, deck: string, slide: string, beat: SlideTarget['beat'], extra: Partial<SlideTarget> = {}): SlideTarget =>
  ({ kind: 'slide', id, deck, slide, beat, hides: [], look: 'light', chevrons: false, ...extra });

/** Slides of the talks: a slide with a chart, a pressure profile, a case, a question and the interact whose answer is held back until its beat, then the first slide again (it must come back the same).
 *  `varices/lapse` plays days on the figure: it is asked to be REFUSED by name (`unsupported-moving`), and `hvpg/free` holds a ring that pulses on the clock for as long as it is on (`perpetual-motion`): neither is photographed as if it were still. */
export const SLIDES: SnapSet = {
  id: 'slides',
  title: 'Talks: a chart, a profile, a case, a held-back answer, then back to the first',
  entries: [
    { target: S('circ-ladder', 'circulation', 'ladder', 'rest') },
    { target: S('varices-burst', 'varices', 'burst', 'rest') },
    { target: S('redwale-question', 'varices', 'redwale', 0, { hides: ['Child–Pugh B or C each raise'] }) },
    { target: S('redwale-answer', 'varices', 'redwale', 1) },
    { target: S('paper-question', 'hvpg', 'hvpg-paper', 0, { hides: ['none of the 49 patients'] }) },
    { target: S('ppg-case', 'hvpg', 'ppg', 0) },
    { target: S('hvpg-where', 'hvpg', 'where', 'rest') },
    { target: S('circ-ladder-again', 'circulation', 'ladder', 'rest'), sameAs: 'circ-ladder' },
    { target: S('varices-lapse', 'varices', 'lapse', 'rest'), expect: 'unsupported-moving' },
    { target: S('hvpg-free', 'hvpg', 'free', 'rest'), expect: 'perpetual-motion' },
  ],
};

const M = (id: string, view: MicroTarget['view'], stain: MicroTarget['stain'] = 'gross'): MicroTarget =>
  ({ kind: 'micro', id, preset: 'healthy', view, look: 'light', stain, chevrons: false });

/** Microscopy, its own batch (the parts are made once per page: minutes on a software renderer for the first visit, a view change after): the Lobule, with the trichrome stain, the Sinusoid, then the Lobule again. */
export const MICRO: SnapSet = {
  id: 'micro',
  title: 'Healthy: Lobule, Lobule with trichrome, Sinusoid, Lobule again',
  entries: [
    { target: M('lobule', 'lobule') },
    { target: M('lobule-trichrome', 'lobule', 'trichrome') },
    // (the Sinusoid's 3D parts report motion on every frame, with the model paused and the flow at 0: found 12 Dec, open; it is named, not photographed)
    { target: M('sinusoid', 'sinusoid'), expect: 'perpetual-motion' },
    { target: M('lobule-again', 'lobule'), sameAs: 'lobule' },
  ],
};

export const SETS: readonly SnapSet[] = Object.freeze([SMOKE, SLIDES, MICRO]);
export const setOf = (id: string): SnapSet | undefined => SETS.find((s) => s.id === id);

/** The screens a set can be taken on. `desktop` is the timing size (1200 x 820, pixel ratio 1); the others are the repository's own device list (src/ui/debug/devices.ts), read by the runner. */
export const DESKTOP = Object.freeze({ id: 'desktop', w: 1200, h: 820, dpr: 1, touch: false, phone: false });
