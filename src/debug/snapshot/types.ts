// The snapshot tool's shared shapes (docs/snapshot.md). Pure types: the coordinator, the page's host and the node runner all read them.
import type { LookView } from '../look-states.ts';
import type { Req } from './coordinator.ts';

/** One picture asked for: everything that makes the page look the way it should. Every field is checked against the registered lists (targets.ts) before anything moves. */
export interface Target {
  id: string;
  preset: string;
  view: LookView;
  look: string;
  /** degrees the figure is turned about its vertical axis (the anatomic view only) */
  orbitDeg: number;
  /** the Tests card's Pressure pane at Half, or nothing open */
  panel: 'none' | 'pressure';
  chevrons: boolean;
}

/** A slide of a talk, as a viewer sees it after pressing to it: the talk, the slide's id and the beat on it ('rest': where opening the slide lands, as the app does for a viewer). */
export interface SlideTarget {
  kind: 'slide';
  id: string;
  deck: string;
  slide: string;
  beat: number | 'rest';
  /** the slide's procedure at the end of this step (0 the first; the figure frozen at the step's stop, as a person's Next leaves it): absent for the slide as it opens. Needs a numbered `beat`. */
  step?: number;
  /** words the picture must NOT carry (an answer that is held back on a question's beat): a page that prints one is refused, `answer-visible` */
  hides: string[];
  look: string;
  chevrons: boolean;
  /** the card column slid / the instrument tucked (the phone's second view: `useUi.setDocked(true)`, the audit's `-tucked` and `-instrument` pictures); absent or false is the slide as it opens */
  dock?: boolean;
  /** a time-lapse slide at one of its two rests: `'start'` is day 0 (the figure at the state the days begin from, the counter at its first word), `'end'` the days done; the days are never played
   *  (decks/hp/lapse-view.ts). Absent on a slide that plays no days; a slide that plays them is refused without it (`unsupported-moving`). */
  lapse?: 'start' | 'end';
  /** a stop that is no slide: `'title'` is the talk's first stop, `'check'` its last. Then `slide` is the same word and `beat` is 0 */
  edge?: 'title' | 'check';
}
/** The Lobule or the Sinusoid (microscopy): made once per page, which on a software renderer takes minutes, so it is its own batch with its own deadline. */
export interface MicroTarget {
  kind: 'micro';
  id: string;
  preset: string;
  view: 'lobule' | 'sinusoid';
  look: string;
  stain: 'gross' | 'trichrome';
  chevrons: boolean;
}
/** Every kind of target the page takes. The body target (Anatomy or Circuit, the Tests card) has no `kind`; the others do. */
export type AnyTarget = Target | SlideTarget | MicroTarget;
export const isSlide = (t: AnyTarget): t is SlideTarget => (t as { kind?: string }).kind === 'slide';
export const isMicro = (t: AnyTarget): t is MicroTarget => (t as { kind?: string }).kind === 'micro';
export const isBody = (t: AnyTarget): t is Target => !isSlide(t) && !isMicro(t);

/** What the page promises about the state it has just reached. The runner compares it with a second reading after the browser's screenshot (verify). */
export interface Ticket {
  id: string;
  revision: number;
  /** the figure's draws since the page started, when the state was reached: a screenshot of this state costs no new draw */
  draw: number;
  /** what the picture is made of: canvas size and pixel ratio, camera, projection, look, view, the figure's switches */
  renderKey: string;
  /** which patient and which moment of the model is shown */
  modelKey: string;
  /** where the cards are: the Tests card's size and place, the window, the figure's room */
  layoutKey: string;
  actualView: LookView;
  actualPreset: string;
  /** true when the page's time was stopped at one moment for this picture (a part that never comes to rest, a moving trace): it is one frame of a thing that moves (clock.freeze, docs/snapshot.md) */
  frozen?: boolean;
  /** a slide target: the talk, the slide id the page resolved, the stop and beat it stands on, and what its cards print (the runner keeps it in the shot's record) */
  slide?: { deck: string; slide: string; stop: number; beat: number; cards: string; step?: number };
}

export interface Verdict { valid: boolean; reasons: string[] }

export interface SnapshotApi {
  /** the page is up and the first figure is drawn */
  ready: Promise<void>;
  prepare(target: AnyTarget): Promise<Ticket>;
  /** The held request goes on from the state its ticket stands for: `step` changes the page (a press on a control of the slide), the same passes follow, and a NEW ticket of the state is handed back
   *  (the slide is not opened again). The old ticket is no longer true. Optional for older pages. */
  again?(ticket: Ticket, step: (r: Req) => Promise<void>): Promise<Ticket>;
  /** A step on the held page with no new picture (a control put back as it stood). The ticket in hand is no longer true after it. Optional for older pages. */
  act?(ticket: Ticket, step: (r: Req) => Promise<void>): Promise<void>;
  verify(ticket: Ticket): Verdict;
  release(ticket: Ticket): void;
  /** what the page can say about itself for the run's log (renderer, canvas size, quality switches); never anything a person typed */
  facts(): Facts;
  /** counters the runner reads: scene draws and what each phase of the last prepare cost (ms) */
  stats(): Stats;
  /** what the last request did and saw, one line each with the page's time: the runner keeps it with a failure */
  trace(): string[];
  /** A picture of a batch begins: its requests (the first try, a retake, the presses of its choices) share ONE deadline for what they wait on (deadline.ts), until `endPicture`.
   * Optional for older pages. */
  beginPicture?(id: string): void;
  endPicture?(): void;
  /** What the picture in hand has waited on so far, real ms by unfinished dependency (the capture's report of a picture that was taken only after a long wait). Optional. */
  waits?(): { dep: string; kind: string; ms: number; detail: string }[];
  /** part of page start: the talks a run will open are read in (their code and words fetched once) and `open`, the first, is opened, so no slide's own time holds a talk's first
   *  load; the figure's drawing is then held for the requests' commits. Optional for older pages. */
  /** Page start: the talks read in, the first opened, the dive's parts made when a talk has one; says what it made. */
  /** Every face the page declares, loaded (the runner calls it at page start, whatever the set). */
  faces?(): Promise<unknown>;
  warm?(decks: string[], open?: string, slides?: ReadonlySet<string>): Promise<string | void>;
}

export interface Facts { build: string; canvasW: number; canvasH: number; cssW: number; cssH: number; dpr: number; lite: boolean; blur: boolean; look: string; view: string; preset: string }
export interface ClockSnap { framesDrawn: number; figureDraws: number; domFrames: number; holds: string[]; timers: number }
export interface Stats {
  draws: number; phases: Record<string, number>;
  /** the parts of the phases (laps.ts), real ms by name; absent from a host that keeps none */
  laps?: Record<string, number>;
  revision: number; busyRejects: number; clock?: ClockSnap }

/** The page-side steps one prepare walks through, in order (coordinator.ts). Each takes a fresh `Hold` so a step that finishes late finds the request gone. */
export const PHASES = ['reset', 'model', 'ui', 'settle', 'commit'] as const;
/** (`quiet` is the wait that follows each commit; it is timed on its own, and its deadline is the commit's) */
export type SnapPhase = (typeof PHASES)[number];

/** A named failure: the runner prints `code`, saves no picture for the target, and keeps the reason in its report. */
export class SnapshotError extends Error {
  readonly code: string;
  readonly phase: SnapPhase | 'target' | 'busy' | 'verify';
  constructor(code: string, phase: SnapshotError['phase'], message: string) { super(message); this.name = 'SnapshotError'; this.code = code; this.phase = phase; }
}
