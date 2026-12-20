// Warms the label solver's code in the background slot (clock/idle.ts), so the first real solve of a view (the Anatomy's names, the Circuit's captions, the Lobule's) does not run cold.
// The audit of 22 Nov (build 4cd8c60c) had its three worst first-time frames there: a solver run for the first time is interpreted, then compiled while it runs, which cost 2 to 4 times a warm solve.
// Small deterministic problems in the shape of a real one (names with forms, leaders, lines with a width, a card), a few per slice: the hot loops are compiled long before they are needed. Nothing is drawn or kept.
import { solveSteps, type Item, type Line } from './solver.ts';
import { STATIONS, figureCoursesSteps } from './stations.ts';
import { placedNameSpotsSteps } from './organ-kit/placed-spots.ts';

/** One small problem: `n` names across a 600 by 400 view, a card and a dozen lines with a width; the same input each time. */
function problem(n: number): Parameters<typeof solveSteps>[0] {
  const items: Item[] = [];
  for (let i = 0; i < n; i++) {
    const w = 60 + (i % 4) * 14;
    items.push({ id: `w${i}`, ax: 70 + (i * 97) % 460, ay: 50 + (i * 61) % 300, au: 0.5, forms: [{ text: 'x', w: w + 40, h: 18 }, { text: 'x', w, h: 18 }, { text: 'x', w: 30, h: 18 }], pri: i, must: i % 5 === 0, ...(i % 2 ? { clearLines: true } : {}), ...(i % 3 === 0 ? { vw: 4 } : {}) });
  }
  const lines: Line[] = [];
  for (let i = 0; i < 160; i++) { const x = (i * 37) % 600, y = (i * 53) % 400; lines.push(i % 3 ? [x, y, x + 30, y + 20, 3] : [x, y, x + 30, y + 20]); }
  return { items, view: { x0: 0, y0: 0, x1: 600, y1: 400 }, blockers: [{ x0: 400, y0: 0, x1: 600, y1: 120 }], lines, leaderLineCost: 30 };
}

/** One warm-up step: a step of a small solve (solver.ts solveSteps: a name's try, or a slice of it), then, once `rounds` solves are done, a vessel's course or a column of an organ
 *  name's spot search, made once for good (stations.ts figureCoursesSteps, organ-kit/placed-spots.ts placedNameSpotsSteps), so the first placement on show finds them made.
 *  Returns true when all of it is done. */
// (a whole small solve a step was 4 to 14 ms in node, 11 to 24 by the meter thread's background cap, 10 Dec: over the slot's 4 ms cap; one solve of 10 to 18 names was a 33 ms step on an iPhone)
export function solverWarmer(rounds = 30): () => boolean {
  let n = 0, job: Generator<void, unknown, void> | null = null;
  const made = madeAhead();
  return () => {
    if (n < rounds) {
      job ??= solveSteps(problem(4 + (n % 3) * 2));
      if (job.next().done) { job = null; n++; }
      return false;
    }
    return made.next().done === true;
  };
}

/** What the names' placement makes once and keeps, made a step at a time. */
function* madeAhead(): Generator<void, void, void> {
  yield* figureCoursesSteps();
  for (const s of STATIONS) if (s.kind === 'organ' && s.atPlane) yield* placedNameSpotsSteps(s.name);
}
