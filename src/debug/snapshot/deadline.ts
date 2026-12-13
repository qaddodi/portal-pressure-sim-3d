// One deadline for each picture (13 Dec, his iPhone capture of f485b9bd): Landmark trials 14 spent 54.8 s on one picture. The page waited 6.5 s for the card's numbers, then the model
// step's still check
// waited its own 15 s, the settle step's still check its own 15 s, the retake's another 15 s, and 2.7 s more for the chart: each wait began its clock again, so four patience limits
// stacked into one picture, and the report counted a picture that was taken after all as a clean one. All of it was one unfinished dependency: the deck's states, worked out one slide after the
// other on the second engine because that build did not hold the deck's baked numbers.
// A picture now has ONE deadline, shared by every wait of its request (the model step, the settle step) and by its retakes: each wait CHARGES the real time it spent to its kind (data,
// camera, other) and to the dependency
// it named, and the allowance of a kind is what is left of its cap after every earlier charge of the picture. A wait that finds nothing left gives up at once, with the unfinished dependency named,
// and a picture whose deadline ran out is not taken again (the retake would wait on the same thing with nothing to wait with). Pure of the page: a Node test drives it.
import type { WaitKind } from './readiness.ts';

/** What the page can say about the deck a picture is of, to name what a wait is on: the numbers the talk's own cards print are the deck's states (one chain on the second engine). */
export interface DepFacts {
  deck: string;
  /** the slides of the deck, and how many of their states are in (the chain's results so far) */
  slides: number; statesIn: number;
  /** the deck's chart numbers came with the build (a baked file) or are worked out on this device */
  baked: boolean;
  /** the charts that are still working out the patient on screen, as the card and chart name them */
  charts: readonly string[];
}

/** How far the deck's own numbers are, for the report (kept apart from a dependency's name so the same dependency is one line however far it gets). */
export const progressOf = (f: DepFacts | null): string => (!f ? '' : f.slides && f.statesIn < f.slides
  ? `${f.statesIn} of ${f.slides} states of ${f.deck} worked out${f.baked ? '' : '; this build holds no baked numbers for the deck, so they are worked out on this device'}`
  : `${f.deck}: its states are in`);

/** The unfinished dependency a wait is on, in words a person can act on. `why` is the reason the still check gave (settle-why.ts). The name does not change as the work goes on. */
export function dependencyOf(why: string, f: DepFacts | null): string {
  const first = why.split('; ')[0] ?? why;
  const behind = f && f.slides && f.statesIn < f.slides ? `, behind the deck's states (the second engine's chain)` : '';
  if (/^a chart on a card/.test(first)) {
    const which = f?.charts.length ? ` (${[...f.charts].sort().slice(0, 3).join(', ')})` : '';
    return `a chart's numbers${which}${behind}`;
  }
  if (/still "…"|number has not arrived/.test(first)) return `a card's number${behind}`;
  if (/pressure strip/.test(first)) return `the pressure strip's history${behind}`;
  if (/treatment menu/.test(first)) return `the treatment menu's dots${behind}`;
  if (/figure has not reached/.test(first)) return `the figure's patient${behind}`;
  if (/press has not reached/.test(first)) return "a control's press reaching the slide";
  if (/Preparing/.test(first)) return 'a "Preparing…" cue (the lobule, a pane or a dive is being made)';
  if (/no card is up yet/.test(first)) return `the slide's first card${behind}`;
  if (/camera is moving/.test(first)) return "the camera's move";
  return first;
}

export interface Charge { kind: WaitKind; dep: string; ms: number }
export interface DeadlineCaps { data: number; camera: number; other: number }

const r1 = (v: number): number => Math.round(v * 10) / 10;
const sec = (ms: number): string => `${(ms / 1000).toFixed(1)} s`;

export interface PictureDeadline {
  readonly id: string;
  /** a wait spent `ms` of real time on `dep` (a kind it belongs to) */
  charge(kind: WaitKind, dep: string, ms: number, detail?: string): void;
  /** time that was waited for, outside the caps: said in the report, never counted against the deadline (the page's own give-up, a chunk's fetch) */
  note(dep: string, ms: number): void;
  /** the wait that ended because what it waited on came */
  came(): void;
  /** what is left of this kind's allowance, ms; the total of all kinds is capped by the data cap too */
  left(kind: WaitKind): number;
  expired(kind: WaitKind): boolean;
  /** the dependency a wait last charged that has not come (empty when it did) */
  unfinished(): string;
  /** real ms charged by kind */
  spent(kind?: WaitKind): number;
  /** the waits, by dependency, in the order first charged */
  waits(): { dep: string; kind: WaitKind; ms: number; detail: string }[];
  /** `gave up after 15.0 s waiting on <dep> (14.0 s) ...`: the failure's own words */
  report(): string;
}

export function createDeadline(id: string, caps: DeadlineCaps): PictureDeadline {
  const byDep = new Map<string, { kind: WaitKind; ms: number; detail: string }>();
  const by: Record<WaitKind, number> = { data: 0, camera: 0, other: 0 };
  let last = '', gaveUp: WaitKind | null = null;
  const total = (): number => by.data + by.camera + by.other;
  const self: PictureDeadline = {
    id,
    charge(kind, dep, ms, detail = '') {
      if (!(ms > 0)) return;
      by[kind] += ms; last = dep;
      const e = byDep.get(dep);
      if (e) { e.ms += ms; if (detail) e.detail = detail; } else byDep.set(dep, { kind, ms, detail });
    },
    note(dep, ms) { if (ms > 0) { const e = byDep.get(`${dep} (not counted)`); if (e) e.ms += ms; else byDep.set(`${dep} (not counted)`, { kind: 'other', ms, detail: '' }); } },
    came() { last = ''; },
    left(kind) { return Math.max(0, Math.min(caps[kind] - by[kind], caps.data - total())); },
    expired(kind) { const x = self.left(kind) <= 0; if (x && !gaveUp) gaveUp = kind; return x; },
    unfinished: () => last,
    spent: (kind) => r1(kind ? by[kind] : total()),
    waits: () => [...byDep].map(([dep, v]) => ({ dep, kind: v.kind, ms: r1(v.ms), detail: v.detail })),
    report() {
      const w = self.waits().filter((x) => !x.dep.endsWith('(not counted)')), main = last || w[w.length - 1]?.dep || 'nothing named';
      const rest = w.filter((x) => x.dep !== main).map((x) => `${x.dep} ${sec(x.ms)}`);
      const mine = byDep.get(main);
      return `the deadline of this picture ran out after ${sec(total())} of waiting (the one allowance of ${sec(caps.data)} is shared by the model step, the settle step and every retake): `
        + `still waiting on ${main}${mine ? ` (${sec(mine.ms)} on it${mine.detail ? `; ${mine.detail}` : ''})` : ''}${rest.length ? `; also waited on ${rest.join('; ')}` : ''}`;
    },
  };
  return self;
}

/** The longest a picture may wait for each kind of thing, ms of real time, all of its requests together (readiness.ts WAIT_CAPS: the data cap is also the whole allowance). */
export const deadlineCaps = (caps: Record<WaitKind | 'none', number>): DeadlineCaps => ({ data: caps.data, camera: caps.camera, other: caps.other });
