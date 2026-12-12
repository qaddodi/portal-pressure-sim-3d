// The static slide renderer's compiler (docs/snapshot.md, "Static method"): every slide a request takes is compiled ONCE, before the page is touched, into an immutable `SlideState`:
// the talk, the slide, the stop and beat, the target the snapshot host applies, and whether any still of it is true. A slide that is no still (a moving instrument, a time-lapse the
// figure plays) is refused here, from the talk's own data, so it costs the page nothing (the host refused them in its reset phase, one request each). The compiled list is also put in
// the order that costs least: a talk at a time, its stops forward and each stop's beats in turn, so the presenter never jumps back to reach a slide (host-slide.ts needsBackJump).
// Pure of the page: the page hands in the talks' own data (capture-fast.ts), a Node test drives all of it (tests/static-compile.test.ts).
import { MOVING_TOOLS } from '../targets.ts';
import type { SlideTarget } from '../types.ts';
import { picturesOf, pictureKey, type StopProc } from './pictures.ts';

/** What the compiler reads of a stop of a talk (presenter-machine stopsOf, plus the slide's tool and time-lapse). */
export interface StaticStop {
  kind: 'title' | 'slide' | 'check'; slideId?: string; title: string; beats: number; tool?: string; lapsePlays?: boolean;
  /** the slide's procedure: its steps and the beat they play on */
  proc?: StopProc | null;
}
export interface StaticDeck { id: string; title: string; stops: readonly StaticStop[] }

/** The one picture a compiled state stands for. Frozen: nothing downstream edits it. */
export interface SlideState {
  readonly key: string;
  readonly deck: string; readonly deckTitle: string; readonly slideId: string; readonly title: string;
  readonly stop: number; readonly beat: number; readonly beats: number;
  /** the procedure step the picture stands at the end of (0 the first), or null for the beat as it opens */
  readonly step: number | null;
  /** the snapshot host's own target for it: the same checks (targets.ts) apply to it as to the walk's */
  readonly target: SlideTarget;
  /** '' when a still of it is true; else the host's own refusal code and words, decided without the page */
  readonly refusal: { readonly code: string; readonly note: string } | null;
  /** the first state of its talk in the order (the talk's cold start is timed apart from the warm ones) */
  readonly first: boolean;
}

export interface CompileOptions {
  /** the ticked slides (`deck:stop`): each is taken once, on its last beat; null takes every beat of every slide */
  pick: ReadonlySet<string> | null;
  look: string;
  /** the target id of a picture (capture-fast-plan.ts targetId) */
  idOf(deck: string, stop: number, beat: number, step: number | null): string;
}

/** The refusal a slide's data makes, or null: the same two the host's `acceptSlide` makes after it has opened the talk. */
export function refusalOf(s: StaticStop): SlideState['refusal'] {
  if (s.tool && MOVING_TOOLS.includes(s.tool)) {
    return { code: 'unsupported-moving', note: `the slide carries a moving ${s.tool} trace; no still of it is a true picture (no fixed fixture is defined)` };
  }
  if (s.lapsePlays) return { code: 'unsupported-moving', note: 'the slide plays a time-lapse on the figure; its still would be of one moment of a running course' };
  return null;
}

/** Every state a request takes, immutable, in the order that costs least. */
export function compileSlideStates(decks: readonly StaticDeck[], o: CompileOptions): readonly SlideState[] {
  const out: SlideState[] = [];
  for (const d of decks) {
    let first = true;
    d.stops.forEach((s0, stop) => {
      // (a title or a check stop is a state too: asked for as the talk's `edge`, its slide id its kind, one beat)
      const edge = s0.kind === 'slide' ? undefined : s0.kind;
      const s: StaticStop = edge ? { ...s0, slideId: edge, beats: 1 } : s0;
      if (!s.slideId) return;
      if (o.pick && !o.pick.has(`${d.id}:${stop}`)) return;
      const refusal = refusalOf(s);
      for (const { beat, step } of picturesOf(s.beats, s.proc ?? null, !!o.pick)) {
        const id = o.idOf(d.id, stop, beat, step);
        out.push(Object.freeze({
          key: pictureKey(d.id, stop, beat, step), deck: d.id, deckTitle: d.title, slideId: s.slideId!, title: s.title, stop, beat, beats: s.beats, step,
          target: Object.freeze({
            kind: 'slide' as const, id, deck: d.id, slide: s.slideId!, beat, ...(step === null ? {} : { step }), hides: [] as string[], look: o.look, chevrons: false, ...(edge ? { edge } : {}),
          }),
          refusal: refusal ? Object.freeze({ ...refusal }) : null,
          first: first && !refusal,
        }));
        if (!refusal) first = false;
      }
    });
  }
  return Object.freeze(out);
}
