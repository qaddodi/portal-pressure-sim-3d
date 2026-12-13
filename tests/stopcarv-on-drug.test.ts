// Recompensation 8, "Can carvedilol stop?" (review of 13 Dec, capture e97a66f2): the stopping chart lit "HVPG >=10 off carvedilol" and "Keep carvedilol" on the ON-drug state
// (HVPG 9.0), before Off carvedilol was pressed, and said the same after it. The chart's HVPG is the one measured OFF carvedilol (Baveno VIII 7.16); a reading taken on the drug is not that,
// so while the shown state has carvedilol on the chart says "not measured" (path/data.ts pathPatient), and only the off-drug state carries the slide's own HVPG fact.
// Run on the engine host in node: the real shown state of each side of the compare button, no browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { RECOMPENSATION } from '../src/decks/rw/copied/recompensation.ts';
import { shownSlides, stepsOf, type Step } from '../src/decks/rw/numbers.ts';
import { pathPatient } from '../src/ui/charts/path/data.ts';
import { chipsOf, litOf, outcomeOf, readingFor } from '../src/ui/charts/path/model.ts';
import type { Fingerprint } from '../src/ui/charts/fmt.ts';

type Shown = { fp: Fingerprint; params: { drugs?: Record<string, boolean> } };
async function run(steps: Step[]): Promise<Shown[]> {
  const out: Shown[] = [];
  const core = createCore((m: { type: string; i?: number; fp?: Fingerprint; params?: unknown }) => { if (m.type === 'seqStep') out[m.i!] = { fp: m.fp!, params: m.params as Shown['params'] }; });
  core.handle({ type: 'run', running: false });
  await core.handle({ type: 'sequence', steps, reqId: 1 });
  core.dispose();
  return out;
}

test('Recompensation 8: on carvedilol the chart has no HVPG measured off it; off carvedilol it carries the slide\'s own fact', async () => {
  const deck = RECOMPENSATION;
  const shown = shownSlides(deck), at = shown.findIndex((s) => s.id === 'path-stopcarv');
  assert.ok(at > 0, 'the slide is in the deck');
  const tool = (shown[at]!.tool ?? {}) as { of?: string; patient?: Record<string, unknown> }, compare = (shown[at]!.compare ?? []) as { params?: unknown; days?: number }[];
  assert.equal(tool.of, 'stopcarv');
  const steps = stepsOf(deck).slice(0, at + 1);
  const off = compare[1]!;
  const [states] = [await run([...steps, { params: off.params, days: off.days }])];
  const on = states[at]!, away = states[at + 1]!;
  assert.equal(on.params.drugs?.carvedilol, true, 'the slide stands on carvedilol');
  assert.equal(away.params.drugs?.carvedilol, false, 'the Off button takes it away');
  assert.ok((on.fp.hvpg ?? 99) < 10 && (away.fp.hvpg ?? 0) >= 10, `on-drug ${on.fp.hvpg}, a month off ${away.fp.hvpg}`);

  const read = (s: Shown) => {
    const p = pathPatient('stopcarv', tool.patient!, s.fp, s.params.drugs?.carvedilol === true);
    const L = litOf('stopcarv', p), out = outcomeOf('stopcarv', L);
    return { chips: chipsOf('stopcarv', p), why: out ? readingFor('stopcarv', out, p).why : '' };
  };
  const a = read(on), b = read(away);
  assert.ok(a.chips.includes('HVPG not measured'), `on the drug: ${a.chips.join(' | ')}`);
  assert.ok(!a.chips.some((c) => c.includes('≥10')) && !/≥10 mmHg off/.test(a.why), 'on the drug nothing says the off-drug HVPG is >=10');
  assert.ok(b.chips.includes('HVPG ≥10 off carvedilol'), `off the drug: ${b.chips.join(' | ')}`);
  assert.match(b.why, /≥10 mmHg off carvedilol/);
});

test('a patient off carvedilol keeps the slide\'s own HVPG fact; the rule touches only the stopping chart', () => {
  const lo = pathPatient('stopcarv', { hv: 'low' }, null, false), hi = pathPatient('stopcarv', { hv: 'high' }, null, false);
  assert.equal(lo.hv, 'low'); assert.equal(hi.hv, 'high');
  assert.equal(pathPatient('stopcarv', { hv: 'low' }, null, true).hv, 'none');
  assert.equal(pathPatient('first-visit', { lsm: 12 }, null, true).lsm, 12);
});
