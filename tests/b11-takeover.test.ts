// The monitor takeover (Tests > Endoscopy EUS-PPG, Tests > IR PPG by IR): the clock (monitor-takeover.js, copied) and the EUS-PPG's monitor on the script.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createTakeover, HOLD_MS } from '../src/ui/tests/kit/monitor-takeover.js';
import { eusMonitor, eusAt, eusSource, eusWords, resetMonitor, M } from '../src/ui/tests/endo/eus-source.ts';
import { READS } from '../src/scene/procedures/kit/proc-anim.js';
import { scriptOf } from '../src/ui/tests/ir/kit/reading-scripts.js';
import { monitorFrame } from '../src/ui/tests/ir/monitor.ts';
import { onPaper } from '../src/ui/tests/ir/ir-shims.js';
import { readingAt, readingPlan } from '../src/ui/talk/reading-plan.ts';
import { latest } from '../src/engine/store.ts';
import { NODES } from '../src/engine/hales/portal/topology.js';
import { EUS_AR, monitorHeight, captionOf } from '../src/ui/tests/endo/eus-words.ts';
import type { TextShape } from '../src/ui/charts/scene.ts';

const words = (f: { shapes: readonly { k: string }[] }) => (f.shapes.filter((s) => s.k === 'text') as TextShape[]).map((s) => s.s);
function timer() {
  const q: { f: () => void; ms: number; id: number }[] = []; let n = 0;
  return { set: (f: () => void, ms: number) => { q.push({ f, ms, id: ++n }); return n; }, clear: (id: number) => { const i = q.findIndex((x) => x.id === id); if (i >= 0) q.splice(i, 1); }, q };
}

test('the takeover holds a finished result for six seconds, a tap takes it away sooner, a stopped run gives the place back', () => {
  assert.equal(HOLD_MS, 6000);
  const t = timer(), seen: string[] = [];
  const tk = createTakeover({ onChange: (p: string) => seen.push(p), timer: t });
  tk.start(); assert.equal(tk.phase(), 'run'); assert.ok(tk.shown());
  tk.close(); assert.equal(tk.phase(), 'run', 'a run in play is left to finish its own way');
  tk.finish(true); assert.equal(tk.phase(), 'hold'); assert.equal(t.q[0]!.ms, 6000);
  const fire = t.q.shift()!; fire.f(); assert.equal(tk.phase(), 'idle');
  tk.start(); tk.finish(true); tk.close(); assert.equal(tk.phase(), 'idle'); assert.equal(t.q.length, 0, 'the hold timer is cleared');
  tk.start(); tk.finish(false); assert.equal(tk.phase(), 'idle', 'a stopped measurement is not held');
  assert.deepEqual(seen, ['run', 'hold', 'idle', 'run', 'hold', 'idle', 'run', 'idle']);
});

test('the EUS-PPG and the PPG by IR use the one takeover, not a clock of their own', () => {
  const eus = readFileSync(new URL('../src/ui/tests/endo/eus-run.ts', import.meta.url), 'utf8'), ir = readFileSync(new URL('../src/ui/tests/ir/run.ts', import.meta.url), 'utf8');
  for (const src of [eus, ir]) { assert.match(src, /createTakeover/); assert.doesNotMatch(src, /\bHOLD_MS\s*=|setTimeout/); }
  const pane = readFileSync(new URL('../src/ui/tests/endo/EndoPane.tsx', import.meta.url), 'utf8');
  // the panel is inside .eus-ppg, whose data-state (the takeover's phase) lays the panel over the scope's screen (endo.css)
  assert.match(pane, /<EusPpg /);
  const eusView = readFileSync(new URL('../src/ui/tests/endo/EusPpg.tsx', import.meta.url), 'utf8');
  assert.match(eusView, /className="eus-ppg" data-eus="" data-state=\{phase\}[\s\S]*className="eus-panel"/);
  assert.match(readFileSync(new URL('../src/ui/tests/ir/IrPane.tsx', import.meta.url), 'utf8'), /<HandOver/);
});


test('the EUS monitor waits for the needle, then follows its clock: PV, the hepatic vein, the EUS-PPG', () => {
  const S = scriptOf('eus') as { clock: { total: number; now(tk: Record<string, number>): number }; marks: number[]; keys: string[] };
  assert.deepEqual(S.keys, ['PV', 'HV', 'EUS-PPG']);
  Object.assign((READS as unknown as { eus: Record<string, number> }).eus, { pv: 14.2, hv: 4.1, ppg: 10.1 });
  resetMonitor();
  assert.equal(eusMonitor().ph, 'idle');
  const key = M.key;
  assert.ok(words(eusSource.frame(460, 177, false)).length > 0);
  M.run = true;
  let f = eusSource.frame(460, 177, true);
  for (let t = 0; t <= 25000; t += 100) { eusAt(t); f = eusSource.frame(460, 177, true); if (!Number.isFinite(S.clock.now(M.tk)) || S.clock.now(M.tk) >= S.clock.total) break; }
  const w = words(f);
  assert.equal(eusMonitor().ph, 'run');
  assert.ok(S.clock.now(M.tk) >= S.marks[2]!, `the script reached the gradient (${S.clock.now(M.tk)} of ${S.clock.total})`);
  assert.ok(w.some((s) => /EUS-PPG/.test(s)), w.join('|'));
  assert.equal(M.key, key);
  assert.equal(eusWords(), 'PV 14.2 mmHg, HV 4.1 mmHg, EUS-PPG 10.1 mmHg.');
});

test('a closed EUS site overrides finite pressures and previous captures on screen, on paper and in speech', () => {
  const S = readingPlan('eus').script!;
  const rd = (READS as unknown as { eus: Record<string, number> }).eus;
  const saved = { ...rd }, key = {}, v: Record<string, number> = {};
  const sites = { lpv: 9.3, lhv: 7.4, hvpgValid: true };
  const notice = 'EUS-PPG not measurable.';
  try {
    Object.assign(rd, { pv: 14.2, hv: 4.1, ppg: 10.1 });
    S.vals({ ...sites, eusValid: true }, v);
    assert.equal(v.g, 1.9);
    for (const fp of [{ ...sites, eusValid: false }, { ...sites, eusValid: 0 }, { ...sites, eus: null }]) {
      S.vals(fp, v);
      assert.ok([v.a, v.b, v.g].every(Number.isNaN));
      for (const paper of [false, true]) {
        const draw = () => {
          const r = readingAt(S, { eus: 1e9 }, v);
          assert.equal(r.words, notice);
          const st = { ph: 'run' as const, t: r.t, v, running: false, wave: null, probing: false, paper };
          const f = monitorFrame(key, S, st, 180, 120, r.words);
          assert.equal(f.label, notice);
          assert.equal(words(f).join(' '), notice);
        };
        if (paper) onPaper(draw); else draw();
      }
    }
    Object.assign(rd, { pv: NaN, hv: NaN, ppg: NaN });
    S.vals({ hvpgValid: false, eusValid: true, lpv: 7.4, lhv: 7.4 }, v);
    assert.match(readingAt(S, { eus: 1e9 }, v).words, /EUS-PPG 0\.0 mmHg/);
  } finally {
    Object.assign(rd, saved);
  }
});

test('the EUS slide reads its own patient even with a different live model and a previous needle capture', () => {
  const S = readingPlan('eus').script!, rd = (READS as unknown as { eus: Record<string, number> }).eus;
  const saved = { ...rd }, frame = latest.frame;
  const pressures = (lpv: number) => NODES.map(({ id }: { id: string }) => id === 'LPV' ? lpv : id === 'LHV' ? 5.6 : 0);
  try {
    latest.frame = { P: pressures(23.4), Q: [], metrics: { gradients: { eus: 17.8 } } } as never;
    const pins = [{ lpv: 8.8, lhv: 5.6 }, { at: { P: pressures(8.8) } }];
    for (const pin of pins) for (const captured of [true, false]) {
      Object.assign(rd, captured ? { pv: 13.5, hv: 3.2, ppg: 10.3 } : { pv: NaN, hv: NaN, ppg: NaN });
      const read = () => {
        const { a, b, g } = S.vals({ ...pin, eusValid: true, hvpgValid: false }, {});
        assert.deepEqual([a, b, g], [8.8, 5.6, 3.2]);
      };
      read(); onPaper(read);
    }
  } finally {
    latest.frame = frame;
    Object.assign(rd, saved);
  }
});

test('the live endoscopy monitor carries the engine refusal into its drawing and spoken label', () => {
  const frame = latest.frame, run = M.run, fp = { ...M.fp };
  try {
    latest.frame = { P: [], Q: [], metrics: { gradients: { eus: null }, hvpgValid: true } } as never;
    M.run = false;
    const f = eusSource.frame(356, 170, false);
    assert.equal(words(f).join(' '), 'EUS-PPG not measurable.');
    assert.equal(eusSource.label(), f.label);
    assert.equal(eusWords(), f.label);
  } finally {
    latest.frame = frame; M.run = run; Object.assign(M.fp, fp);
  }
});

test('the panel keeps its ratio and the words follow the phase', () => {
  assert.equal(EUS_AR, 2.6);
  assert.equal(monitorHeight(300), Math.round(276 / 2.6));
  assert.ok(monitorHeight(10) >= 96);
  const rd = { pv: 14.2, hv: 4.1, ppg: 10.1 };
  assert.match(captionOf('hold', -1, rd), /EUS-PPG = LPV − LHV = 14\.2 − 4\.1 = 10\.1 mmHg\./);
  assert.match(captionOf('idle', -1, rd), /EUS-guided portal pressure gradient/);
  assert.ok(captionOf('run', 1, rd).length > 0);
});

test('EUS-PPG is a text button beside the primary in the Tests pane (instrument layout, 3 Dec), never its own row; a slide\'s card has none', () => {
  const eusView = readFileSync(new URL('../src/ui/tests/endo/EusPpg.tsx', import.meta.url), 'utf8');
  // the surface's text Button, so no row of its own and no other button
  assert.match(eusView, /<Button kind="text"[^>]*onClick=\{playEus\}/);
  const pane = readFileSync(new URL('../src/ui/tests/endo/EndoPane.tsx', import.meta.url), 'utf8');
  assert.match(pane, /<ActionRow className="endo-act">\s*<EusButton \/>\s*<Button kind="primary"/, 'beside Band, before it');
  const fill = pane.slice(pane.indexOf('if (fill) {'), pane.indexOf('if (bare) {'));
  assert.doesNotMatch(fill, /EusButton|EusPpg/, 'the slide\'s card has no EUS-PPG (docs/approved/scope-card.md)');
});
