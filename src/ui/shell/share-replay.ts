// A link's course done again on the patient just loaded (share.ts Course): their past day, the days, each change and action, in History as the sender's were.
// `replayCourse` is pure (tests/share-roundtrip.test.ts walks it); `replayLink` is the page's own hands.
import type { Params } from '../../shared/params-type.ts';
import { applyDiff, type Course } from './share.ts';
import type { Action } from '../action/action-label.ts';

export interface ReplayIo {
  /** The model's day once everything sent has run. */
  day(): Promise<number>;
  /** Go back to a line of the patient's past: the nth of that day's. */
  backTo(day: number, n: number): void;
  params(): Params;
  /** The settings the steps start from. */
  start(params: Params): void;
  change(params: Params): void;
  advance(days: number): void;
  act(a: Action): void;
}

export async function replayCourse(c: Course, io: ReplayIo, isCurrent: () => boolean = () => true): Promise<boolean> {
  if (c.b) io.backTo(c.b[0], c.b[1]);
  let day = await io.day();
  if (!isCurrent()) return false;
  if (c.o) io.start(applyDiff(io.params(), c.o));
  // (a bleed cuts a jump short, so it is asked for again, a few times at most)
  const reach = async (to: number): Promise<boolean> => {
    for (let i = 0; i < 4 && day < to; i++) {
      io.advance(to - day);
      const got = await io.day();
      if (!isCurrent() || got <= day) break;
      day = got;
    }
    return isCurrent();
  };
  for (const st of c.j ?? []) {
    if (!(await reach(st.d))) return false;
    if (st.s) io.change(applyDiff(io.params(), st.s)); else if (st.a) io.act(st.a);
  }
  return reach(c.at);
}

export async function replayLink(course: Course, isCurrent: () => boolean): Promise<boolean> {
  const [{ timeline, JUMP_LONG, modelSnapshot }, { currentParams, updateParams }, { replayAction }, { count }] = await Promise.all([
    import('../timeline/index.ts'), import('../action/params.ts'), import('../action/send.ts'), import('../text/count.ts'),
  ]);
  const label = 'From the link';
  return replayCourse(course, {
    day: async () => (await modelSnapshot())?.day ?? 0,
    backTo: (day, n) => {
      const at = timeline.entries().map((e, i) => (e.past && e.day === day && e.snap ? i : -1)).filter((i) => i >= 0);
      const i = at[Math.min(n, at.length - 1)];
      if (i !== undefined) timeline.goTo(i, { quiet: true });
    },
    params: currentParams,
    start: (p) => { updateParams(() => p, { settle: true, history: false, base: true, label }); timeline.startedAs(p); },
    // (noted here too: a link on the address opens before the page's own listener for changes is on)
    change: (p) => { updateParams(() => p, { settle: true, label }); timeline.noteChange(label); timeline.flush(); },
    advance: (days) => { timeline.jump(days, JUMP_LONG[days] ?? count(days, 'day'), true); },
    act: replayAction,
  }, isCurrent);
}
