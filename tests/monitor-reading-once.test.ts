// A reading stands once in a card (Mohammad's pick on Opus first-principles rec 76, 1 Dec 2026): the HVPG tracing printed 11.1 as the header's big number, again in the gradient's tag on the
// trace, and again in the readings under it. The one kept is the one nearest the picture (the tag on the trace). This reads the words of every finished monitor frame (the HVPG catheter, the
// EUS-PPG, the PPG by IR and through a TIPS, and the HVPG catheter's own script) and fails where the same decimal reading is printed twice.
import test from 'node:test';
import assert from 'node:assert/strict';
import { monitorFrame } from '../src/ui/tests/ir/monitor.ts';
import { hvpgFrame } from '../src/ui/tests/ir/hvpg.ts';
import { newWave } from '../src/ui/tests/copied/hvpg-clock.copied.js';
import { STEP_T } from '../src/ui/talk/hvpg-plan.ts';
import { scriptById, SCRIPT_IDS } from '../src/ui/tests/ir/copied/reading-scripts.copied.js';
import type { TextShape } from '../src/ui/charts/scene.ts';

const words = (f: { shapes: readonly { k: string }[] }): string[] => (f.shapes as readonly TextShape[]).filter((s) => s.k === 'text').map((s) => s.s);
const decimals = (w: string[]): string[] => w.flatMap((s) => s.match(/\d+\.\d/g) ?? []);
const dup = (d: string[]): string[] => d.filter((x, i) => d.indexOf(x) !== i);
const SIZES: [number, number][] = [[356, 190], [520, 220], [230, 170]];

test('the HVPG catheter card: a finished tracing prints each reading once, at every size', () => {
  for (const [w, h] of SIZES) for (const v of [{ fhvp: 4.1, whvp: 15.2, hvpg: 11.1 }, { fhvp: 3.2, whvp: 8.4, hvpg: 5.2 }, { fhvp: 6.3, whvp: 21.9, hvpg: 15.6 }]) {
    const st = { ph: 'run', t: STEP_T.result + 4000, v, blocked: false, running: false, wave: newWave() } as never;
    const d = decimals(words(hvpgFrame({}, st, w, h, 'x')));
    assert.deepEqual(dup(d), [], `${w}x${h} HVPG ${v.hvpg}: printed twice: ${d.join(' ')}`);
    assert.ok(d.includes(v.hvpg.toFixed(1)), 'the gradient is still printed once');
  }
});

test('every procedure script (HVPG, EUS-PPG, PPG by IR, PPG through a TIPS) prints its gradient once when it has finished', () => {
  for (const id of SCRIPT_IDS as string[]) {
    const S = scriptById(id) as { win: number[]; result: { at: number } } | null;
    assert.ok(S, id);
    for (const [w, h] of SIZES) {
      const v = { a: 4.2, b: 15.3, g: 11.1, fhvp: 4.2, whvp: 15.3, hvpg: 11.1 };
      const st = { ph: 'run', t: S.result.at + 3000, v, running: false, wave: newWave(), probing: false } as never;
      const d = decimals(words(monitorFrame({}, S, st, w, h, id)));
      assert.deepEqual(dup(d), [], `${id} ${w}x${h}: printed twice: ${d.join(' ')}`);
    }
  }
});

// Rec 79: a Watch-a-procedure row is the tap size plus 6 px (36 + 6 on a Mac, 44 + 6 on touch), not 50 px on every screen.
import { readFileSync } from 'node:fs';
test('a procedure row is the tap size plus 6 px, and its play button is the tap size', () => {
  const css = readFileSync(new URL('../src/ui/widgets/controls.css', import.meta.url), 'utf8');
  assert.match(css, /\.wg-wr \{[^}]*min-height: calc\(var\(--hit, 36px\) \+ 6px\);/);
  assert.match(css, /\.wg-wp \{[^}]*width: var\(--hit, 44px\); height: var\(--hit, 44px\);/);
});
