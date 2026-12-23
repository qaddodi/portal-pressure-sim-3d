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
    { target: S('pvt-case', 'sites', 'pvt', 0) },
    { target: S('hvpg-where', 'hvpg', 'where', 'rest') },
    { target: S('circ-ladder-again', 'circulation', 'ladder', 'rest'), sameAs: 'circ-ladder' },
    { target: S('varices-lapse', 'varices', 'lapse', 'rest'), expect: 'unsupported-moving' },
    { target: S('hvpg-free', 'hvpg', 'free', 'rest'), expect: 'perpetual-motion' },
  ],
};

/** A slide that plays a procedure, at the end of each of its steps (the figure frozen where a person's Next leaves it): the TIPS slide of the gastric varices talk, its slide as it opens, then its four steps. The talk's own
 *  Next is pressed to each (host-proc.ts), so this set is the proof the procedure walk runs on a page. */
export const STEPS: SnapSet = {
  id: 'steps',
  title: 'Gastric varices, TIPS: the slide as it opens, then the end of each of its four steps',
  entries: [
    { target: S('tips-open', 'gastric-varices', 'tips', 0) },
    { target: S('tips-step-1', 'gastric-varices', 'tips', 0, { step: 0 }) },
    { target: S('tips-step-2', 'gastric-varices', 'tips', 0, { step: 1 }) },
    { target: S('tips-step-3', 'gastric-varices', 'tips', 0, { step: 2 }) },
    { target: S('tips-step-4', 'gastric-varices', 'tips', 0, { step: 3 }) },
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
    // (a paused Sinusoid rests since 16 Dec: it used to report motion on every frame with the model paused and the flow at 0, was refused as perpetual-motion, and is now photographed)
    { target: M('sinusoid', 'sinusoid') },
    { target: M('lobule-again', 'lobule'), sameAs: 'lobule' },
  ],
};

/** The lobule's names on the Sites talk's two lobule slides (Cirrhosis, Sinusoidal obstruction syndrome): the venule's name at its tract, the vein's at the middle (17 Dec 2026). */
export const LOBULE_NAMES: SnapSet = {
  id: 'lobule-names',
  title: 'Sites: the lobule slides, and the whole Lobule, vein and venule names',
  entries: [
    { target: S('sites-sin', 'sites', 'sin', 'rest') },
    { target: S('sites-postsin', 'sites', 'postsin', 'rest') },
    { target: M('lobule', 'lobule') },
  ],
};

export const SETS: readonly SnapSet[] = Object.freeze([SMOKE, SLIDES, MICRO, STEPS, LOBULE_NAMES]);
export const setOf = (id: string): SnapSet | undefined => SETS.find((s) => s.id === id);

/** The screens a set can be taken on. `desktop` is the timing size (1200 x 820, pixel ratio 1); the others are the repository's own device list (src/ui/debug/devices.ts), read by the runner. */
export const DESKTOP = Object.freeze({ id: 'desktop', w: 1200, h: 820, dpr: 1, touch: false, phone: false });
