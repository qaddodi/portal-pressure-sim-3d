import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stainWaiting, setStainWaiting, useStainWait, STAIN_CUE_WHAT } from '../src/scene/lobule/stain-wait.ts';
import { cueWords } from '../src/ui/shell/wait-cue.ts';
import { STAIN_KINDS, stepStainState, type StainKind } from '../src/scene/lobule/trichrome.ts';

// The stain wait (Mohammad, 4 Dec 2026: "a little loading thing ... cuz it switches but nothing changes for a bit"; 5 Dec: "the loading for every stain while it loads instead of being in the pill,
// make it similar to the loading lobule pill"). The figure waits for the tissue plate in that stain's colours; the app's one wait cue shows that wait, the same for every stain.

const src = (f: string) => readFileSync(f, 'utf8');
const has = (text: string, part: string, msg?: string): void => assert.ok(text.includes(part), msg ?? `missing: ${part}`);

test('it waits exactly while a stain is asked that nothing on screen shows yet, for every pair of stains', () => {
  const from: (StainKind | null)[] = [null, ...STAIN_KINDS];
  for (const strands of STAIN_KINDS) for (const goal of from) {
    // the worker is painting: the strands on screen still wear another stain and no plate crosses in
    assert.equal(stainWaiting(goal, strands, null, false), goal === null || goal === strands ? null : goal, `${strands} -> ${goal}`);
    // the plate bringing the goal is crossing in: the figure is changing, the wait is over
    assert.equal(stainWaiting(goal, strands, goal, false), null, `${strands} -> ${goal} crossing`);
    // the Lobule not drawn: nothing waits
    assert.equal(stainWaiting(goal, strands, null, true), null);
  }
  // Gross never waits: the stain eases out at once
  for (const s of STAIN_KINDS) assert.equal(stainWaiting(null, s, null, false), null);
});

test('the wait is the same wait the figure holds for: the stain amount does not move while the pill shows the ring', () => {
  // (stepStainState holds k until the strands wear the goal: the same `ready` the ring reads)
  for (const strands of STAIN_KINDS) for (const goal of STAIN_KINDS) {
    const ready = (k: StainKind): boolean => k === strands;
    const st = stepStainState(goal, 0, goal, 0.1, ready);
    const moving = st.k > 0;
    assert.equal(moving, stainWaiting(goal, strands, null, false) === null, `${strands} -> ${goal}`);
  }
});

test('the store is written only when the wait changes (never per frame)', () => {
  setStainWaiting(null);
  let writes = 0;
  const off = useStainWait.subscribe(() => { writes++; });
  setStainWaiting('reticulin'); setStainWaiting('reticulin'); setStainWaiting('reticulin');
  assert.equal(useStainWait.getState().waiting, 'reticulin');
  setStainWaiting(null); setStainWaiting(null);
  off();
  assert.equal(writes, 2);
});

test('the Lobule is the one writer, from stepStain, and clears it when it goes', () => {
  const lob = src('src/scene/micro3d/lobule3d.ts');
  has(lob, 'setStainWaiting(stainWaiting(goal, this.strandStain, crossing ? to : null, unseen));');
  has(lob, 'this.disposed = true;\n    setStainWaiting(null);');
  for (const f of ['src/ui/shell/TopBar.tsx', 'src/ui/shell/figure-switch.ts', 'src/ui/shell/ShowMenu.tsx']) assert.ok(!src(f).includes('setStainWaiting('), `${f} does not write it`);
});

test('the wait is shown by the one wait cue ("Preparing the lobule..."), for every stain, never inside the pill', () => {
  const wait = src('src/scene/lobule/stain-wait.ts');
  has(wait, "import { waitCue, type Cue } from '../../ui/shell/wait-cue.ts';");
  has(wait, 'waitCue(STAIN_CUE_WHAT[w])');
  // every stain that can wait has its words, and they read as the lobule's do: "Preparing the H&E stain…"
  assert.deepEqual(Object.keys(STAIN_CUE_WHAT).sort(), [...STAIN_KINDS].sort());
  for (const k of STAIN_KINDS) assert.match(cueWords(STAIN_CUE_WHAT[k]), /^Preparing the [\w&]+ stain…$/, k);
  // the pill carries no wait of its own: no ring, no busy mark, no reading of the store
  const pill = src('src/ui/shell/TopBar.tsx');
  for (const gone of ['useStainWait', 'ns-wait', 'data-wait', 'aria-busy']) assert.ok(!pill.includes(gone), `the pill does not show the wait: ${gone}`);
  const css = src('src/ui/shell/shell.css');
  for (const gone of ['.ns-wait', '[data-wait]']) assert.ok(!css.includes(gone), `no pill ring rule: ${gone}`);
});
