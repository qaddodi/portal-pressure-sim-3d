// Budd–Chiari 1's thrombus slider is read after the days its ascites needs (decks/slider-days.ts; notes critic round 5, 14 Dec 2026). Own file: loading the 60-day preset takes about 15 s.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadBuiltin } from '../src/decks/registry.ts';
import { sliderOf } from '../src/ui/deck/figures/slider-stops.ts';

test('Budd–Chiari 1: the thrombus slider lives days at each value, so the ascites at "None" is none and not the 5.0 L of the occluded patient', async () => {
  const d = (await loadBuiltin('budd-chiari'))!, s = d.slides.find((x) => x.id === 'bcs')!, w = sliderOf(s)!;
  assert.equal(w.days, 30, 'the slider carries the days its readings need');
  const { createCore } = await import('../src/engine/hales/host/worker-core.js');
  const out: { type: string; reqId?: number; fp?: Record<string, number> }[] = [];
  const core = createCore((m: (typeof out)[number]) => out.push(m));
  await core.handle({ type: 'init' });
  await core.handle({ type: 'run', running: false });
  const run = async (reqId: number, steps: unknown[], base?: unknown): Promise<{ fp: Record<string, number>; base: unknown }> => {
    await core.handle({ type: 'sequence', steps, base, reqId });
    return out.find((m) => m.type === 'seqStep' && m.reqId === reqId) as never;
  };
  const own = await run(1, [{ preset: 'budd-chiari' }]);
  const none = (days: number): unknown[] => [{ params: { thrombus: { RHV_IVC: 0, MHV_IVC: 1, LHV_IVC: 1 } }, ...(days ? { days } : {}) }];
  assert.ok(own.fp.asc! > 4000, 'the occluded patient has litres');
  assert.ok((await run(2, none(0), own.base)).fp.asc! > 4000, 'read at once, the old litres stay: the stale reading the notes printed');
  assert.ok((await run(3, none(w.days!), own.base)).fp.asc! < 100, 'after the days, none');
  core.dispose();
});
