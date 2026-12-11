// From readings, the entry side of the redesign (11 Dec 2026, Mohammad's picks on the mocks in from-readings-mocks-11dec: "Ok just do it").
//   1. A new first step, "What do you already know for sure?": every row of the engine's FACTS, a choice of three parts with Unknown first and chosen, the stent diameter and
//      the serum albumin; under them what the facts hold and count against. Unknown leaves the key out of what the search reads.
//   2. The pressures step: with a TIPS, a switch for one set or before and after; before and after is a grid of two columns whose after column feeds the *After keys, with
//      the gray HVPG and PPG made in each column.
//   3. Your readings: what was entered, grouped by step, Known for sure first; a tap opens its step.
//   4. Open as patient carries the fit's steps (patientFor) to the saved record (yoursRecord's fifth argument).
// The flow is mounted for real (its own markup, its handlers) on a small stand-in DOM (tests/fr-fake-dom.ts); no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom, type FakeEl } from './fr-fake-dom.ts';

const root = installFakeDom();
const { setPopoverHost } = await import('../src/ui/readings/dom2d.ts');
const fr = await import('../src/ui/readings/copied/from-readings.copied.js');
const { FACTS, FACT_NOTE, PAIR_KEYS, AFTER, summaryOf, patientFor, ENGINE_HAS_FACTS } = await import('../src/ui/readings/engine-facts.ts');
const { saveYours, readYours, removeYours } = await import('../src/ui/readings/copied/yours-store.copied.js');

const host = root as FakeEl;
const opened: { f: string; p: unknown; readings: unknown; steps: unknown }[] = [];
(setPopoverHost as (el: unknown, close: () => void) => void)(host, () => {});
const flow = fr.createFromReadings({ makeWorker: null, openYours: async (f: string, p: unknown, readings: unknown, steps: unknown) => { opened.push({ f, p, readings, steps }); } });
const st = flow.state as { step: number; raw: Record<string, unknown>; view: string; edit: boolean; back: string | null };
flow.open(null);
const body = () => host.querySelector('.fr-body')!;
const q = (s: string) => body().querySelector(s);
const qa = (s: string) => body().querySelectorAll(s);
const fresh = () => { Object.assign(st, { step: 0, raw: {}, view: 'steps', edit: false, back: null }); flow.open(null); };
const next = () => q('.fr-next')!.click();
const seg = (k: string) => q(`.fr-fseg[data-k="${k}"]`)!;
const pick = (k: string, word: string) => { const b = seg(k).children.find((x) => x.text === word); assert.ok(b, `${k} has a part "${word}"`); b!.click(); };
const pressed = (k: string) => seg(k).children.find((x) => x.getAttribute('aria-pressed') === 'true')!.text;
const field = (k: string) => q(`input[data-k="${k}"]`)!;
const search = () => fr.readingsOf(fr.liveRaw(st.raw)) as Record<string, unknown>;
const choice = (r: { options?: readonly (readonly [string, string])[] }) => !!r.options;

test('the facts step is first, and every FACTS row is on it, in order, under its group', () => {
  fresh();
  assert.equal(fr.STEPS[0].id, 'facts');
  assert.equal(q('.fr-step')!.dataset.step, 'facts');
  assert.equal(q('.fr-q')!.text, 'What do you already know for sure?');
  assert.equal(qa('.fr-prog i').length, fr.STEPS.length + 1, 'one bar a step and one for the review');
  const keys = qa('[data-k]').map((el) => el.dataset.k);
  assert.deepEqual(keys, FACTS.map((r) => r.id), 'each fact once, in the engine\'s order');
  for (const r of FACTS) {
    if (choice(r)) {
      const parts = seg(r.id).children.map((b) => b.text);
      assert.deepEqual(parts, ['Unknown', ...r.options!.map(([, t]) => t)], `${r.id}: Unknown first, then the engine's words`);
      assert.equal(pressed(r.id), 'Unknown', `${r.id} starts Unknown`);
      assert.ok(seg(r.id).classList.contains('ui-seg'), 'the button system\'s raised control');
    } else assert.equal(field(r.id).getAttribute('aria-label'), `${r.label}${r.unit ? ' in ' + r.unit : ''}`);
    const row = (choice(r) ? seg(r.id) : field(r.id)).closest('.fr-row')!;
    assert.match(row.querySelector('.fr-l b')!.text, new RegExp(`^${r.label}$`));
  }
  const groups = qa('.fr-grp').map((g) => g.text);
  assert.deepEqual(groups, [...new Set(FACTS.map((r) => r.group))], 'each group named once, in order');
  assert.equal(q('.fr-sum .fr-fine')!.text, FACT_NOTE);
  assert.equal(q('.fr-next')!.text, 'Next: pressures', 'Unknown is an answer: the facts step is never "skip"');
});

test('Unknown leaves the key out of what the search reads; a chosen word puts the engine\'s value in; the box says what they hold and count against', () => {
  fresh();
  const none = search();
  for (const r of FACTS) assert.ok(!(r.id in none), `${r.id} absent while Unknown`);
  pick('pvState', 'Open');
  assert.equal(pressed('pvState'), 'Open');
  assert.equal(search().pvState, 'open');
  pick('pvState', 'Unknown');
  assert.ok(!('pvState' in st.raw) && !('pvState' in search()), 'back to Unknown: no key at all');
  // every choice row, every option
  for (const r of FACTS.filter(choice)) for (const [v, t] of r.options!) {
    pick(r.id, t);
    const got = search()[r.id];
    // (until the engine sync the adapter hands a TIPS to today's search the old way)
    assert.ok(got === v || (r.id === 'tips' && !ENGINE_HAS_FACTS && got === (v === 'yes' ? 1 : 0)), `${r.id} ${t} -> ${String(got)}`);
    pick(r.id, 'Unknown');
    assert.ok(!(r.id in search()), `${r.id} Unknown again`);
  }
  pick('rhv', 'Open'); pick('tips', 'No'); field('alb').type('3.0');
  const want = summaryOf(fr.liveRaw(st.raw)), list = (xs: string[]) => (xs.length ? `${xs.join(', ')}.` : 'nothing yet.');
  assert.equal(q('[data-sum="held"]')!.text, list(want.held));
  assert.equal(q('[data-sum="against"]')!.text, list(want.against));
  assert.ok(want.held.length >= 2 && want.against.length >= 1, 'no TIPS and the albumin are held; an open right hepatic vein counts against a block');
  assert.equal(search().alb, 3, 'the serum albumin is held as given');
});

test('the stent diameter is open only with a TIPS', () => {
  fresh();
  assert.equal(field('tipsd').disabled, true);
  pick('tips', 'Yes');
  assert.equal(field('tipsd').disabled, false);
  field('tipsd').type('10');
  assert.equal(search().tipsd, 10);
  pick('tips', 'No');
  assert.equal(field('tipsd').disabled, true);
  assert.ok(!('tipsd' in search()), 'a diameter with no TIPS is not read');
});

test('the paired grid appears only with TIPS Yes; its after column feeds the *After keys; the gray HVPG and PPG are made in each column', () => {
  for (const tips of ['Unknown', 'No']) {
    fresh(); pick('tips', tips); next();
    assert.equal(q('.fr-step')!.dataset.step, 'pressures');
    assert.equal(q('.fr-mode'), null, `no switch with TIPS ${tips}`);
    assert.equal(q('.fr-pair'), null);
    assert.deepEqual(qa('input[data-k]').map((i) => i.dataset.k), fr.STEPS[1].keys, 'the step is as it was');
  }
  fresh(); pick('tips', 'Yes'); next();
  const mode = q('.fr-mode')!;
  assert.deepEqual(mode.children.map((b) => b.text), ['One set of pressures', 'Before and after the TIPS']);
  assert.equal(q('.fr-pair'), null, 'one set until asked');
  mode.children[1]!.click();
  assert.equal(st.raw.pair, 1);
  const grid = q('.fr-pair')!;
  assert.ok(grid, 'before and after: the grid');
  assert.equal(q('.fr-small')!.text, 'From a hepatic vein catheter, an EUS or a right heart study. Before readings find the disease. After readings check the stent.');
  assert.deepEqual(grid.querySelector('.fr-phead')!.children.map((c) => c.text), ['mmHg', 'Before TIPS', 'After TIPS']);
  const rows = grid.querySelectorAll('.fr-prow').filter((r) => !r.classList.contains('fr-phead'));
  assert.deepEqual(rows.map((r) => r.querySelector('.fr-l b')!.text), ['WHVP', 'FHVP', 'HVPG', 'Portal vein', 'PPG', 'IVC', 'RA']);
  assert.deepEqual(rows.map((r) => r.querySelectorAll('input').map((i) => i.dataset.k)), PAIR_KEYS.map((k) => [k, AFTER[k]]), 'before key, then its after key');
  assert.equal(q('input[data-k="pvVel"]'), null, 'no time field, no biopsy: only the pressures');
  // typing
  const typed: Record<string, string> = { whvp: '24', fhvp: '8', pv: '30', ivc: '8', ra: '6', [AFTER.pv!]: '18', [AFTER.ivc!]: '8', [AFTER.ra!]: '7' };
  for (const [k, v] of Object.entries(typed)) field(k).type(v);
  const s = search();
  for (const k of ['pv', 'ivc', 'ra']) assert.equal(s[AFTER[k]!], Number(typed[AFTER[k]!]), `${AFTER[k]} reaches the search`);
  assert.equal(s.pair, 1);
  const made = (k: string) => ({ value: field(k).value, ro: field(k).readOnly, gray: field(k).closest('.fr-cell')!.dataset.derived });
  assert.deepEqual(made('hvpg'), { value: '16.0', ro: true, gray: '1' }, 'HVPG = WHVP − FHVP');
  assert.deepEqual(made('ppg'), { value: '22.0', ro: true, gray: '1' }, 'PPG = portal vein − IVC');
  assert.deepEqual(made(AFTER.ppg!), { value: '10.0', ro: true, gray: '1' }, 'after: 18 − 8');
  assert.deepEqual(made(AFTER.hvpg!), { value: '', ro: false, gray: '0' }, 'no after WHVP and FHVP: nothing made');
  field(AFTER.whvp!).type('12'); field(AFTER.fhvp!).type('7');
  assert.deepEqual(made(AFTER.hvpg!), { value: '5.0', ro: true, gray: '1' });
  field(AFTER.fhvp!).type('');
  assert.deepEqual(made(AFTER.hvpg!), { value: '', ro: false, gray: '0' }, 'one of the two cleared: the cell is a field again');
  // a wrong number: red cell and the grid's one line says so
  field(AFTER.ra!).type('400');
  assert.equal(field(AFTER.ra!).closest('.fr-cell')!.dataset.bad, '1');
  assert.match(q('.fr-pnote')!.text, /after TIPS: outside/);
  field(AFTER.ra!).type('7');
  assert.match(q('.fr-pnote')!.text, /^Gray numbers are made from two others/);
  // back to one set: the after column stops counting (kept as typed, for a switch back)
  q('.fr-mode')!.children[0]!.click();
  assert.equal(q('.fr-pair'), null);
  assert.ok(!(AFTER.pv! in search()) && !('pair' in search()));
  q('.fr-mode')!.children[1]!.click();
  assert.equal(search()[AFTER.pv!], 18, 'switched back, the after column is there again');
  // TIPS set back to No on the first step: no switch, no after keys
  st.step = 0; flow.open(null); pick('tips', 'No');
  assert.ok(!('pair' in st.raw), 'not a TIPS: the pressures step is one set again');
  assert.ok(Object.keys(search()).every((k) => !k.endsWith('After')));
});

test('your readings: grouped by step, Known for sure first; a tap opens that step', () => {
  fresh();
  pick('pvState', 'Open'); pick('pvFlow', 'Hepatopetal'); pick('tips', 'Yes'); field('alb').type('3.0');
  next(); q('.fr-mode')!.children[1]!.click();
  field('whvp').type('24'); field('fhvp').type('8'); field(AFTER.pv!).type('18');
  for (let i = 1; i < fr.STEPS.length; i++) next();
  assert.ok(q('.fr-review'), 'the review');
  assert.equal(q('.fr-q')!.text, 'Your readings');
  const groups = qa('.fr-rg');
  assert.deepEqual(groups.map((g) => g.dataset.step), ['facts', 'pressures']);
  assert.equal(groups[0]!.querySelector('.fr-rgh')!.text, 'Known for sure');
  const valueOf = (b: FakeEl) => { const v = b.children[1]!; return v.tagName === 'b' ? v.text : v.querySelector('b')!.text; };
  const rowsOf = (g: FakeEl) => g.querySelectorAll('.fr-rv').map((b) => [b.dataset.k, b.querySelector('.fr-rl b')!.text, valueOf(b)]);
  const facts = rowsOf(groups[0]!);
  assert.deepEqual(facts.map((r) => r[0]), ['pvState', 'pvFlow', 'tips', 'alb'], 'only what was chosen, in the facts\' order');
  assert.deepEqual(facts.map((r) => r[2]), ['Open', 'Hepatopetal', 'Yes', '3.0']);
  const press = rowsOf(groups[1]!).map((r) => r[0]);
  assert.deepEqual(press, ['whvp', 'fhvp', 'hvpg', AFTER.pv], 'the pressures, the made HVPG, and the after column');
  assert.equal(qa('.fr-rc').filter((b) => FACTS.some((r) => choice(r) && r.id === b.dataset.k)).length, 0, 'a fact left Unknown is an answer, not a reading to add');
  // a tap on a fact goes back to the facts step, a tap on an after reading to the pressures step with the grid
  q('.fr-rv[data-k="pvFlow"]')!.click();
  assert.equal(q('.fr-step')!.dataset.step, 'facts');
  assert.equal(q('.fr-next')!.text, 'Back to your readings');
  next();
  q(`.fr-rv[data-k="${AFTER.pv}"]`)!.click();
  assert.equal(q('.fr-step')!.dataset.step, 'pressures');
  assert.ok(q('.fr-pair') && field(AFTER.pv!).value === '18');
});

test('Open as patient: the fit\'s steps (patientFor) reach the saved record, yoursRecord\'s fifth argument', async () => {
  // the flow hands the steps on
  fresh();
  Object.assign(st, { raw: { whvp: '18', fhvp: '6', ra: '5', lsm: '25', spleen: '15', plt: '90' }, view: 'results' });
  flow.open(null);
  const open = body().querySelectorAll('button').find((b) => b.text === 'Open as patient');
  assert.ok(open, 'a scenario to open');
  open!.click();
  await new Promise((r) => setImmediate(r));
  assert.equal(opened.length, 1);
  const res = flow.remote.peek(fr.readingsOf(fr.liveRaw(st.raw)));
  const fam = res.families.find((f: { id: string }) => f.id === opened[0]!.f) ?? res.families[0];
  assert.deepEqual(opened[0]!.steps, patientFor(fam.id, fam.best.p, res.facts).steps, 'the steps are patientFor\'s');
  // a paired fit's patient: before the TIPS, then the stent put in; the record keeps the steps and reads them back
  const pt = patientFor(fam.id, fam.best.p, { ...res.facts, tips: true, d: 10, pair: true });
  if (!ENGINE_HAS_FACTS) assert.deepEqual(pt.steps, [{ k: 'set', d: { 'tips.on': true, 'tips.d': 10 } }]);
  const steps = pt.steps.length ? pt.steps : [{ k: 'set', d: { 'tips.on': true, 'tips.d': 10 } }];
  const { rec } = saveYours(pt.f, pt.p, res.readings, steps) as { rec: { id: string; steps?: unknown } };
  assert.deepEqual(rec.steps, steps);
  assert.deepEqual((readYours() as { id: string; steps?: unknown }[]).find((r) => r.id === rec.id)!.steps, steps, 'saved and read back with its steps');
  const { rec: plain } = saveYours(pt.f, pt.p, res.readings) as { rec: { steps?: unknown } };
  assert.ok(!('steps' in plain), 'no steps: the record is as before');
  removeYours(rec.id);
});
