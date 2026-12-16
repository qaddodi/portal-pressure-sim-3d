// The HVPG tracing runs about 2.4 s for a wedge that is held 45 to 60 s at the bedside (Groszmann 2004), so its seconds axis says the time is shortened
// (review 16 Dec, INST-06; Mohammad: label it, keep the trace). Held where the axis is drawn, on screen and on paper (the one monitor).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hvpgFrame } from '../src/ui/tests/ir/hvpg.ts';
import { T, newWave } from '../src/ui/tests/copied/hvpg-clock.copied.js';
import { STEPS } from '../src/ui/tests/ir/hvpg.ts';
import type { TextShape } from '../src/ui/charts/scene.ts';

const v = { fhvp: 5.2, whvp: 16.3, hvpg: 11.1 };
test('the seconds axis carries "shortened" and no axis number runs through it', () => {
  let said = 0;
  for (const [w, h] of [[320, 200], [420, 230], [640, 300], [900, 300]] as const) {
    const f = hvpgFrame({}, { ph: 'run', t: T.sum + 3000, v, blocked: false, running: false, wave: newWave() }, w, h, 'x');
    const words = f.shapes.filter((s): s is TextShape => s.k === 'text' && /shortened/.test(s.s) && s.y > h * 0.6);
    if (w >= 420) assert.equal(words.length, 1, `${w}x${h}: the axis says it is shortened`);
    for (const word of words) {
      said++;
      const nums = f.shapes.filter((s): s is TextShape => s.k === 'text' && /^\d+ s$/.test(s.s) && Math.abs(s.y - word.y) < 2);
      for (const n of nums) assert.ok(n.x < word.x - 20, `${w}x${h}: "${n.s}" at ${n.x} clear of "${word.s}" at ${word.x}`);
    }
  }
  assert.ok(said >= 3, `${said} axes judged`);
});
test('the wedge caption says a real wedge is held 45 to 60 s and the tracing is shortened', () => {
  assert.match(String(STEPS[2]![2]), /45 to 60 s[^.]*; this tracing is shortened/);
});
