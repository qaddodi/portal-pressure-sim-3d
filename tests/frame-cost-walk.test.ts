// One walk holds every part of every frame to the frame budget (spike plan, 10 Dec, guard G1; owner 10 Dec: fix the spikes "everywhere once and for good"). Spikes were found one at a
// time because each was guarded alone, on the one path that had failed, and no test fed the figure real engine frames: a cost that grew with moving widths or a patient change passed
// every guard. Here the first-open walk (tests/first-open-walk.ts) runs the real model's frames through a phone-size figure and makes every change a person can make: each device and
// procedure opened and closed, every patient in each of the four views, every lens. EVERY frame is handed to the same budget ledger ?perf keeps on the phone (clock/ledger.ts, each cap
// halved for node, clock/budget.ts), so a new spike of any kind fails here by the part's name. It runs twice: with the background's work made first (`ahead`), and without it (`race`:
// a person who gets there before the background did). Where a part is still over its budget today, its worst is the ceiling in tests/budgets.json (AHEAD_MAX_MS, RACE_MAX_MS, by ledger
// key): those only go down, and the goal is none. Not walked yet: the slides of each talk (the talk driver needs the page), labels (LabelLayer runs on the page, its own node test guards it).
// Run: node --test tests/frame-cost-walk.test.ts   (FRAME_WALK_LOG=1 prints the ledger)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { budgetTable } from './budgets.ts';
import { presetIds, presetState } from './b4-presets.ts';
import { rowOf, OWN_WORK, nodeMs } from '../src/clock/budget.ts';
import { bakedFirst, busyWords, loadFactor, speedFactor } from './walk-load.ts';
import { overInEveryWalk, type Over, stopwatch } from './timing.ts';
import type { Walk, Mode } from './first-open-walk.ts';

const run = promisify(execFile);
const CEILING: Record<string, Record<string, number>> = {
  ahead: budgetTable(import.meta.url, 'AHEAD_MAX_MS'), race: budgetTable(import.meta.url, 'RACE_MAX_MS'),
  // (the Lobule and the Sinusoid, kept apart: their cell plate and vessel colours come from stand-in workers (first-open-walk.ts standInWorkers), their other workers' work is still painted on the page in node)
  'ahead micro': budgetTable(import.meta.url, 'AHEAD_MICRO_MAX_MS'), 'race micro': budgetTable(import.meta.url, 'RACE_MICRO_MAX_MS'),
};

/** Every preset's state, made once (about 1.5 s each from the engine) and handed to each walk's fresh process in a file. */
let statesFile: string | null = null;
async function states(): Promise<string> {
  if (statesFile) return statesFile;
  const all = [];
  for (const id of await presetIds()) {
    const s = await presetState(id);
    all.push({ ...s, frame: Object.fromEntries(Object.entries(s.frame).map(([k, v]) => [k, ArrayBuffer.isView(v) ? Array.from(v as unknown as ArrayLike<number>) : v])) });
  }
  statesFile = join(mkdtempSync(join(tmpdir(), 'frame-walk-')), 'states.json');
  writeFileSync(statesFile, JSON.stringify(all));
  return statesFile;
}
const cold = async (mode: Mode): Promise<Walk> => {
  const { stdout } = await run(process.execPath, [fileURLToPath(new URL('./first-open-walk.ts', import.meta.url)), '1000', '1000', String(mode), await states()], { maxBuffer: 1 << 26, timeout: 600_000 });
  return JSON.parse(stdout.trim().split('\n').pop()!) as Walk;
};

/**
 * Each ledger row over its ceiling: the budget (node's half), or the part's own measured ceiling where it is still over today; either held at the machine's load and speed while
 * the walk ran (tests/walk-load.ts: beside other tests, or in a slow hour of a shared CPU, every part takes longer, the code no more than before).
 */
type Row = Pick<Walk['ledger']['rows'][number], 'key' | 'worst' | 'over' | 'worstTags' | 'worstTop'>;
/** What the judgment reads of a walk. */
type Judged = { ledger: { rows: Row[] }; microLedger: { rows: Row[] }; load: Walk['load'] };
export function overCeiling(w: Judged, mode: 'ahead' | 'race'): Over[] {
  const out: Over[] = [], load = loadFactor(w.load), speed = speedFactor(w.load);
  for (const [table, rows] of [[mode, w.ledger.rows], [`${mode} micro`, w.microLedger.rows]] as const) for (const e of rows) {
    const row = e.key === OWN_WORK.key ? OWN_WORK : rowOf(e.key);
    const ceil = (CEILING[table]![e.key] ?? nodeMs(row?.cap ?? 0)) * load * speed;
    const key = `${table === mode ? '' : '(Lobule, Sinusoid) '}${e.key}`;
    if (e.worst <= ceil) continue;
    const held = `ceiling ${ceil.toFixed(1)} at load ${load.toFixed(2)}, speed ${speed.toFixed(2)}`, on = e.worstTop.map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ');
    out.push({ key, line: `${key}: worst ${e.worst.toFixed(1)} ms (${held}), ${e.over} frames over its cap, while "${e.worstTags.join(', ')}", spent on ${on}` });
  }
  return out;
}

for (const mode of ['ahead', 'race'] as const) {
  test(`every frame of the walk (${mode === 'ahead' ? 'background made first' : 'background not run'}) holds every part to its budget or its measured ceiling`, { timeout: 1_800_000 }, async () => {
    await bakedFirst();
    const { last: w, over } = await overInEveryWalk(() => cold(mode), (r) => overCeiling(r, mode));
    if (process.env.FRAME_WALK_LOG) {
      const at = `load ${loadFactor(w.load).toFixed(2)}, speed ${speedFactor(w.load).toFixed(2)}, others busy ${w.load.neighbours?.toFixed(2) ?? '?'}`;
      console.log(`${mode}: ${at}, ${w.frames} frames in ${(w.ms / 1000).toFixed(0)} s, ${w.ledger.counted} counted, ${w.ledger.overOwn} over the own-work cap`);
      for (const e of [...w.ledger.rows, ...w.microLedger.rows]) console.log(`  ${e.key}: ${e.over} over, worst ${e.worst.toFixed(1)} while "${e.worstTags.join(', ')}"`);
    }
    assert.ok(w.microLedger.counted > 1000, `the Lobule and Sinusoid counted ${w.microLedger.counted} frames`);
    assert.ok(w.ledger.counted > 5000, `the walk counted ${w.ledger.counted} frames`);
    stopwatch(over.length === 0, `a part of a frame over its ceiling in every walk (the budget is half the phone's in node, clock/budget.ts): find what that part does in the frame and move it out (scene/prepare.ts, a worker, or stale until shown)${busyWords(w.load)}` + `: ${over.join('; ')}`);
    // (a scene system's ceiling at the table's lowest scene ceiling is the noise floor every scene system shares, one garbage collection in a frame: never stale)
    const scene = Object.entries(CEILING[mode]!).filter(([k]) => k.startsWith('camera: scene ')).map(([, v]) => v), noise = Math.min(...scene);
    const stale = Object.keys(CEILING[mode]!).filter((k) => {
      if (k.startsWith('camera: scene ') && CEILING[mode]![k]! <= noise) return false;
      const e = w.ledger.rows.find((r) => r.key === k);
      return !e || e.worst <= nodeMs((k === OWN_WORK.key ? OWN_WORK : rowOf(k))?.cap ?? 0);
    });
    if (stale.length) console.log(`${mode}: inside the budget now, so their ceilings in tests/budgets.json can go: ${stale.join(', ')}`);
  });
}

// 22 Dec 2026 (owner: "Agree"): one container ran the app's calibration kernel in 0.88 ms on 10 Dec and in 1.95 ms on 22 Dec, and parts at their ceilings failed the walk with no change of code.
test('a ceiling is held at the machine\'s measured speed as it is at its load: a slow machine is not a slow figure, a fast one earns nothing', () => {
  const row: Row = { key: 'camera: scene probes', worst: 9, over: 3, worstTags: ['open the tips procedure, a device of the step before still leaving'], worstTop: [['camera: scene procedures', 10.8]] };
  const walkAt = (kernel?: number[]): Judged => ({ ledger: { rows: [row] }, microLedger: { rows: [] }, load: { probe: [1], kernel, neighbours: 0 } });
  const cap = CEILING.ahead!['camera: scene probes']!;
  assert.ok(cap < 9 && cap * 1.5 > 9, `the probes' ceiling (${cap}) is under the 9 ms this case reads, and within half again of it`);
  // (the walk's median kernel run over the 0.88 ms where the ceilings were measured; a reading or two off does not move it)
  assert.equal(speedFactor({ probe: [1], kernel: [1.76, 1.76, 0.9, 5, 1.76], neighbours: 0 }), 2);
  assert.equal(speedFactor({ probe: [1], kernel: [0.5, 0.4, 0.6], neighbours: 0 }), 1, 'a faster machine does not loosen or tighten a ceiling');
  assert.equal(speedFactor({ probe: [1], neighbours: 0 }), 1, 'a walk that recorded no speed is judged as before');
  assert.equal(overCeiling(walkAt([0.88, 0.9, 0.86]), 'ahead').length, 1, 'at the speed the ceilings were measured at, 9 ms is over');
  assert.match(overCeiling(walkAt(undefined), 'ahead')[0]!.line, /at load 1\.00, speed 1\.00\)/);
  // (the walk's tag reaches the line whole: 22 Dec's frames "while the TIPS procedure opens" were the endoscope of the step before, still leaving)
  assert.match(overCeiling(walkAt(undefined), 'ahead')[0]!.line, /while "open the tips procedure, a device of the step before still leaving"/);
  assert.deepEqual(overCeiling(walkAt([1.76, 1.8, 1.7]), 'ahead'), [], 'on a machine twice as slow the same frame is inside its ceiling');
  assert.equal(overCeiling(walkAt([1.0, 1.0, 1.0]), 'ahead').length, 1, 'and only as far as the measurement goes: 14 % slower does not excuse 9 ms');
});
