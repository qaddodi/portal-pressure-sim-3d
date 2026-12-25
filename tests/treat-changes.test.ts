// The Changes list and the "n running" count are the recorded ones, word for word: tests/fixtures/changes-baseline.json is what inspector.js and chart.js answered
// (scripts/gen-treat.mjs) for every preset and for an edit of each branch; the 3D port must say the same. One departure, on purpose (2 Dec glue audit): a closed short gastric feeder (occ:C2) is
// worded as what closed it, "Glue (cyanoacrylate)" (procedure-names.js), where the record said "Short / posterior gastric veins occluded"; the fixture's one label was changed by hand to match.
// The engine's presets move on from the recorded ones (MOVED and ON_THERAPY below): each such preset's expected list is the recorded answer with the move read from the engine's own preset,
// worded as the record words it, never typed here, and each entry fails the day its preset no longer departs. The fixture itself stays the record.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PRESETS, defaultParams, deepMerge } from '../src/engine/hales/portal/scenario.js';
import { activeInterventions, treatCount, factTarget } from '../src/ui/action/changes.ts';
import { changeWords } from '../src/ui/action/change-note.ts';

interface Case { name: string; preset: string; edit: Record<string, unknown> | null; changes: { key: string; label: string }[]; count: number }
const fx = JSON.parse(readFileSync('tests/fixtures/changes-baseline.json', 'utf8')) as { cases: Case[] };
const paramsOf = (c: Case) => { const base = (PRESETS as { id: string; apply(p: unknown): unknown }[]).find((x) => x.id === c.preset)!.apply(defaultParams()); return c.edit ? deepMerge(base, c.edit) : base; };

type Engine = { psvd?: number; fibrosis: { R: { post: number } }; diuretics?: boolean; cirrhosis?: number; albumin?: number };
type Expect = Pick<Case, 'changes' | 'count'>;
/** the recorded word for diuretics and where its list puts them (after the procedures and the patient's numbers, before anticoagulation and the collateral notes). */
const DIURETICS = fx.cases.find((c) => c.name === 'edit:diuretics_anticoag')!.changes.find((x) => x.key === 'diuretics')!;
const AFTER_DIURETICS = new Set(['anticoag', 'C5', 'C6']);
const withDiuretics = (c: Case): Expect => {
  const at = c.changes.findIndex((x) => AFTER_DIURETICS.has(x.key));
  const changes = [...c.changes];
  changes.splice(at < 0 ? changes.length : at, 0, DIURETICS);
  return { changes, count: c.count + 1 };
};
const fibPost = (c: Case) => Number(/×([\d.]+)$/.exec(c.changes.find((x) => x.key === 'fib:post')!.label)![1]);
/** A move the engine made from the recorded presets: departs reads the engine's preset against the recorded answer, expect is the recorded answer with the move laid on. */
interface Move { why: string; departs: (c: Case, p: Engine) => boolean; expect: (c: Case, p: Engine) => Expect }
/** the recorded words for the scar, from the engine's own preset. */
const scarLabel = (p: Engine) => `Cirrhosis ${Math.round((p.cirrhosis ?? 0) * 100)}%`;
/** Presets the engine moved on from by hand-set values (each entry fails the day its preset no longer departs). */
const MOVED: Record<string, Move> = {
  // the engine's own PSVD setting (18 Dec, engine PR 111): one row for the porto-sinusoidal setting, no scar-ratio fibrosis rows
  psvd: {
    why: 'the engine gives PSVD its own setting instead of fibrosis ratios',
    departs: (c) => c.changes.some((x) => x.key === 'fib:pre'),
    expect: (c, p) => ({ count: c.count, changes: c.changes.filter((x) => x.key !== 'fib:sin').map((x) => x.key === 'fib:pre'
      ? { key: 'psvd', label: `Porto-sinusoidal vascular disorder ${Math.round(((p as { psvd?: number }).psvd ?? 0) * 100)}%` } : x) }),
  },
  // engine review M8 (3 Dec) and the re-anchors since (1f9d207, 1b14727, 524bb5c): the central-vein resistance is the engine's, not the record's
  sos: {
    why: 'central-vein resistance re-anchored by the engine',
    departs: (c, p) => fibPost(c) !== p.fibrosis.R.post,
    expect: (c, p) => ({ count: c.count, changes: c.changes.map((x) => x.key === 'fib:post' ? { ...x, label: x.label.replace(/×[\d.]+$/, `×${p.fibrosis.R.post}`) } : x) }),
  },
};
// The engine re-anchors a preset's scar (pregnancy 0.65 to 0.6, kept compensated at 24 weeks; cirr-hepatofugal 0.84 to 0.9 off the HVPG line on
// 7 Dec 2026, once the kidney read the sinusoid-to-cava gradient). Which ones is read from the engine's own presets, never listed here: the
// expected list is the recorded one, with its Cirrhosis entry worded at the engine's scar.
const SCAR: Move = {
  why: 'scar re-anchored by the engine',
  departs: (c, p) => c.changes.some((x) => x.key === 'cirrhosis' && x.label !== scarLabel(p)),
  expect: (c, p) => ({ count: c.count, changes: c.changes.map((x) => x.key === 'cirrhosis' ? { ...x, label: scarLabel(p) } : x) }),
};
// The engine re-anchors a preset's albumin too (cirr-decomp 2.3 to 2.5 g/dL on 7 Dec 2026, engine 981217e: the level the patient is given is the level they settle at,
// Mohammad's pick). Read from the engine's preset, worded as the record words it.
const albLabel = (p: Engine) => `Albumin ${(p.albumin ?? 0).toFixed(1)} g/dL`;
const ALBUMIN: Move = {
  why: 'albumin re-anchored by the engine',
  departs: (c, p) => c.changes.some((x) => x.key === 'albumin' && x.label !== albLabel(p)),
  expect: (c, p) => ({ count: c.count, changes: c.changes.map((x) => x.key === 'albumin' ? { ...x, label: albLabel(p) } : x) }),
};
// Every preset past diagnosis is treated (engine #25: Budd-Chiari and the IVC web, Baveno VIII 8.31 to 8.35; #26: the cardiac presets, owner's ruling 6 Dec), so the engine puts
// presets on diuretics that the record left untreated. Which ones is read from the engine's own presets, never listed here: a preset the engine runs on diuretics and
// the record answered without them gains its own Diuretics entry. The other way (recorded as treated, the engine not) is not a move and still fails.
const ON_THERAPY: Move = {
  why: 'on ascites therapy past diagnosis (engine #25, #26)',
  departs: (c, p) => !!p.diuretics && !c.changes.some((x) => x.key === 'diuretics'),
  expect: withDiuretics,
};
const expected = (c: Case): Expect => {
  if (c.edit) return c;
  const p = paramsOf(c) as Engine;
  const moved = MOVED[c.preset];
  if (moved) assert.ok(moved.departs(c, p), `${c.name}: the engine's preset no longer departs from the record (${moved.why}); take its MOVED entry out`);
  const byHand = moved ? moved.expect(c, p) : c;
  const scarMoved = SCAR.departs({ ...c, ...byHand }, p) ? SCAR.expect({ ...c, ...byHand }, p) : byHand;
  const handMoved = ALBUMIN.departs({ ...c, ...scarMoved }, p) ? ALBUMIN.expect({ ...c, ...scarMoved }, p) : scarMoved;
  return ON_THERAPY.departs(c, p) ? ON_THERAPY.expect({ ...c, ...handMoved }, p) : handMoved;
};

test('the engine still moves some presets onto therapy the record left untreated (the ON_THERAPY rule is not idle)', () => {
  const moved = fx.cases.filter((c) => !c.edit && ON_THERAPY.departs(c, paramsOf(c) as Engine)).map((c) => c.preset);
  assert.ok(moved.length > 0, 'no preset departs on diuretics any more: take ON_THERAPY out');
});

test('the Changes list reads the same as the record for every preset and every branch', () => {
  assert.ok(fx.cases.length >= 40);
  for (const c of fx.cases) {
    const got = activeInterventions(paramsOf(c)).map((a) => ({ key: a.key, label: a.label }));
    assert.deepEqual(got, expected(c).changes, c.name);
  }
});

test('the count of treatments running is the recorded one', () => {
  for (const c of fx.cases) assert.equal(treatCount(paramsOf(c)), expected(c).count, c.name);
});

test('every change takes itself back: removing it leaves it out of the list', () => {
  for (const c of fx.cases) {
    const p = structuredClone(paramsOf(c));
    for (const a of activeInterventions(p)) {
      const q = structuredClone(p); a.remove(q);
      assert.ok(!activeInterventions(q).some((x) => x.key === a.key && x.label === a.label), `${c.name}: ${a.label} did not go`);
    }
  }
});

test('a patient fact opens the vessel or organ where it is set (fact-target.js)', () => {
  assert.deepEqual(factTarget('cirrhosis'), { type: 'organ', id: 'liver' });
  assert.deepEqual(factTarget('tips'), { type: 'edge', id: 'TIPS' });
  assert.deepEqual(factTarget('thr:PV_TRUNK'), { type: 'edge', id: 'PV_TRUNK' });
  assert.deepEqual(factTarget('fib:pre'), { type: 'organ', id: 'liver' });
  assert.equal(factTarget('drug:propranolol'), null);
  assert.equal(factTarget('diuretics'), null);
});

test('the note after a change says what changed: a drug started or stopped, anything else as History words it', () => {
  const p = () => defaultParams() as Parameters<typeof changeWords>[0];
  const on = p(); on.drugs.carvedilol = true;
  assert.equal(changeWords(p(), on, 'x'), 'Carvedilol started');
  assert.equal(changeWords(on, p(), 'x'), 'Carvedilol stopped');
  const tips = p(); tips.tips = { on: true, d: 8 };
  assert.equal(changeWords(p(), tips, 'TIPS'), 'TIPS 8 mm');
  assert.equal(changeWords(tips, p(), 'x'), 'No TIPS');
  assert.equal(changeWords(p(), p(), 'Pulsatile flow'), 'Pulsatile flow', 'a setting the list does not name says its own control');
});
