// Around the last procedure (Opus review rec 89): a procedure that changes the live patient arms a run of the two readings around it, kept until the patient changes; the card is the registry's.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { presetState } from './b4-presets.ts';
import { aroundNow, clearAround, noteAround, onAround, procedureOf, type FrameSource } from '../src/ui/charts/evgraph/live.ts';
import { EVENT_S } from '../src/ui/charts/evgraph/model.ts';
import { REGISTRY } from '../src/ui/widgets/catalogue-list.ts';
import { aroundWords } from '../src/ui/widgets/around-words.ts';

const ROOT = new URL('../', import.meta.url).pathname;
type Fr = Parameters<NonNullable<FrameSource['on']>>[0] extends (f: infer F) => void ? F : never;

function source(f0: Fr): { src: FrameSource; push(t: number): void; ran: () => number } {
  const fns = new Set<(f: Fr) => void>();
  let ran = 0;
  return {
    src: { now: () => f0, on: (fn) => { fns.add(fn); return () => { fns.delete(fn); }; }, run: () => { ran++; } },
    push: (t) => { for (const f of [...fns]) f({ ...f0, t } as Fr); },
    ran: () => ran,
  };
}

test('a stent put in is a TIPS, a closed gastrorenal shunt is BRTO (BATO by its label), anything else is not a procedure', () => {
  assert.equal(procedureOf({ tips: { on: false } }, { tips: { on: true } }), 'tips');
  assert.equal(procedureOf({ tips: { on: true } }, { tips: { on: true, d: 10 } }), null, 'a wider stent is a change of the patient, not a procedure');
  assert.equal(procedureOf({ occluded: { C5: false } }, { occluded: { C5: true } }), 'brto');
  assert.equal(procedureOf({ occluded: {} }, { occluded: { C5: true } }, 'BATO'), 'bato');
  assert.equal(procedureOf({ cirrhosis: 0.5 }, { cirrhosis: 0.6 }), null);
  assert.equal(procedureOf(null, null), null);
});

test('a procedure arms the run from the patient as they stood, the live frames fill it for the graph\'s seconds, and the next change of the patient lets it go', async () => {
  const f0 = (await presetState('gastric-varix')).frame as unknown as Fr;
  const s = source({ ...f0, t: 100 } as Fr);
  let heard = 0;
  const off = onAround(() => { heard++; });
  clearAround();
  assert.equal(aroundNow(), null, 'nothing played yet');
  // not a procedure and no run: nothing starts
  noteAround({ cirrhosis: 0.5 }, { cirrhosis: 0.6 }, 'Cirrhosis', s.src);
  assert.equal(aroundNow(), null);
  noteAround({ occluded: { C5: false } }, { occluded: { C5: true } }, 'BRTO', s.src);
  const a = aroundNow()!;
  assert.ok(a && a.kind === 'brto' && a.run.on, 'BRTO arms the run');
  assert.deepEqual([...a.spec.lines], ['ppg', 'gv'], 'the slide decks\' two readings for a shunt closed');
  assert.ok(a.before.every(Number.isFinite), `the first readings are the patient's: ${a.before}`);
  assert.equal(s.ran(), 1, 'a model standing still is set going');
  for (let t = 100.1; t < 100 + EVENT_S + 1; t += 0.1) s.push(t);
  assert.ok(a.run.n > 100 && a.run.goal >= EVENT_S - 0.2, `the run took the graph's seconds (${a.run.n} points to ${a.run.goal} s)`);
  assert.ok(heard >= 1);
  // the card keeps it as long as the patient stands
  assert.equal(aroundNow(), a);
  noteAround({ cirrhosis: 0.5 }, { cirrhosis: 0.6 }, 'Cirrhosis', s.src);
  assert.equal(aroundNow(), null, 'the patient changed: the last run is let go');
  assert.equal(a.run.on, false);
  // a new procedure replaces the last one
  noteAround({ tips: { on: false } }, { tips: { on: true } }, 'TIPS', s.src);
  const b = aroundNow()!;
  assert.equal(b.kind, 'tips');
  noteAround({ occluded: { C5: false } }, { occluded: { C5: true } }, 'BRTO', s.src);
  assert.notEqual(aroundNow(), b);
  assert.equal(b.run.on, false, 'the older run stops with the newer');
  clearAround();
  off();
});

test('no frame, no run: a procedure with no reading of the patient arms nothing', () => {
  const none: FrameSource = { now: () => null, on: () => () => undefined, run: () => undefined };
  clearAround();
  noteAround({ tips: { on: false } }, { tips: { on: true } }, 'TIPS', none, null);
  assert.equal(aroundNow(), null);
});

test('the card is the registry\'s Decide card, the slide\'s procedure graph; its words never change the foot line (the longest stands unseen)', () => {
  const row = REGISTRY.find((r) => r.id === 'around')!;
  assert.ok(row && row.group === 'Decide' && row.kind === 'evgraph' && row.twin.shares.includes('charts/evgraph/EvGraphCard.tsx'));
  assert.equal(aroundWords('tips').length, aroundWords('brto').length);
  assert.equal(aroundWords('bato').length, aroundWords('brto').length);
  const src = readFileSync(`${ROOT}src/ui/widgets/around.tsx`, 'utf8');
  assert.match(src, /aria-hidden="true">\{aroundWords\('brto'\)\}/, 'the longest line is laid unseen');
  assert.match(src, /show\('watch'\)/, 'the button takes you to Watch a procedure');
  // the part is armed from the params change in the boot, and not with the boot's first picture (boot-entry test)
  const boot = readFileSync(`${ROOT}src/ui/action/boot.ts`, 'utf8');
  assert.match(boot, /import\('\.\.\/charts\/evgraph\/live\.ts'\)/);
  assert.match(boot, /noteAround\(prev, next, label, aroundFrames, was\)/);
  assert.match(boot, /prev === undefined\) m\.clearAround\(\)/);
});
