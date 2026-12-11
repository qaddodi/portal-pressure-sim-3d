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
const engine = await import('../src/engine/hales/portal/inverse.js');
const { FACTS, FACT_NOTE, AFTER_OF: PAIR_KEYS, afterKey, factsSummary, normalise, rank, pointsOf, startPoints } = engine;
const READINGS = engine.READINGS as Record<string, { needs?: string }>;
type Step = { k: string; d: Record<string, unknown> };
// (the engine's JSDoc-less default types facts as null; it takes normalise's facts)
const patientFor = engine.patientFor as (f: string, p: Record<string, number>, facts: unknown) => { f: string; p: Record<string, number>; steps: Step[] };
const { LIBRARY } = await import('../src/engine/hales/portal/inverse-library.js');
const { stepsOf } = await import('../src/engine/hales/portal/inverse-families.js');
const AFTER: Record<string, string> = Object.fromEntries(PAIR_KEYS.map((k: string) => [k, afterKey(k)]));
const summaryOf = (raw: Record<string, unknown>) => factsSummary(normalise(raw).facts);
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
const choice = (r: { options?: readonly (readonly string[])[] }) => !!r.options;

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
    assert.equal(got, v, `${r.id} ${t}`);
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

const PRESSURE_ORDER = ['fhvp', 'whvp', 'hvpg', 'pv', 'ppg', 'ivc', 'ra'];

test('FHVP, then WHVP, then HVPG, portal vein, PPG, IVC, RA, on the one-column step (his pick, 11 Dec)', () => {
  assert.deepEqual(fr.STEPS[1].keys, PRESSURE_ORDER);
  fresh(); next();
  assert.deepEqual(qa('input[data-k]').map((i) => i.dataset.k), PRESSURE_ORDER);
  assert.ok(qa('.fr-row').every((r) => r.querySelector('.fr-in em')!.text === 'mmHg'), 'each row says mmHg');
});

test('with TIPS Yes the pressures step is the before and after grid, no switch; each row keeps mmHg; the gray HVPG and PPG are made in each column', () => {
  for (const tips of ['Unknown', 'No']) {
    fresh(); pick('tips', tips); next();
    assert.equal(q('.fr-step')!.dataset.step, 'pressures');
    assert.equal(q('.fr-pair'), null, `one column with TIPS ${tips}`);
    assert.equal(q('.fr-q')!.text, 'Do you have pressures?');
    assert.deepEqual(qa('input[data-k]').map((i) => i.dataset.k), PRESSURE_ORDER, 'the step is as it was');
  }
  fresh(); pick('tips', 'Yes'); next();
  assert.equal(qa('.ui-seg').length, 0, 'no switch');
  const grid = q('.fr-pair')!;
  assert.ok(grid, 'TIPS Yes: the grid, at once');
  assert.equal(q('.fr-q')!.text, 'Pressures before and after the TIPS?');
  assert.equal(q('.fr-small')!.text, 'From the same procedure. Before readings find the disease. After readings check the stent. Leave a column empty if you have none.');
  assert.deepEqual(grid.querySelector('.fr-phead')!.children.map((c) => c.text), ['', 'Before TIPS', 'After TIPS', '']);
  const rows = grid.querySelectorAll('.fr-prow').filter((r) => !r.classList.contains('fr-phead'));
  assert.deepEqual(rows.map((r) => r.querySelector('.fr-l b')!.text), ['FHVP', 'WHVP', 'HVPG', 'Portal vein', 'PPG', 'IVC', 'RA']);
  assert.deepEqual(rows.map((r) => r.querySelectorAll('input').map((i) => i.dataset.k)), PRESSURE_ORDER.map((k) => [k, AFTER[k]]), 'before key, then its after key');
  assert.ok(rows.every((r) => r.querySelector('.fr-pu')!.text === 'mmHg'), 'each row keeps its unit');
  assert.equal(q('input[data-k="pvVel"]'), null, 'no time field, no biopsy: only the pressures');
  // typing
  const typed: Record<string, string> = { whvp: '24', fhvp: '8', pv: '30', ivc: '8', ra: '6', [AFTER.pv!]: '18', [AFTER.ivc!]: '8', [AFTER.ra!]: '7' };
  for (const [k, v] of Object.entries(typed)) field(k).type(v);
  const s = search();
  for (const k of ['pv', 'ivc', 'ra']) assert.equal(s[AFTER[k]!], Number(typed[AFTER[k]!]), `${AFTER[k]} reaches the search`);
  assert.equal(s.pair, 1);
  assert.ok(!('pair' in st.raw), 'the columns say it: nothing stored for a switch');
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
  assert.ok(q('.fr-pnote')!.text.includes('after TIPS: outside'), q('.fr-pnote')!.text);
  field(AFTER.ra!).type('7');
  assert.equal(q('.fr-pnote')!.text, 'Gray numbers are made from two others: WHVP − FHVP, portal vein − IVC.');
  // TIPS set back to No on the first step: one column, no after keys
  st.step = 0; flow.open(null); pick('tips', 'No');
  assert.ok(!('pair' in search()));
  assert.ok(Object.keys(search()).every((k) => !k.endsWith('After')));
  next();
  assert.equal(q('.fr-pair'), null);
});

test('with TIPS Yes what the search reads follows the columns: any before pressure is paired, only after pressures are a stent in place, nothing is no pressures', () => {
  // (1) a before pressure: a paired study, the after column as the *After readings; a before column alone is paired too (the patient opens after the TIPS)
  assert.deepEqual(fr.readingsOf({ tips: 'yes', tipsd: '10', fhvp: '8', whvp: '24', [AFTER.pv!]: '18' }), { tips: 'yes', tipsd: 10, fhvp: 8, whvp: 24, [AFTER.pv!]: 18, pair: 1 });
  assert.deepEqual(fr.readingsOf({ tips: 'yes', pv: '30' }), { tips: 'yes', pv: 30, pair: 1 });
  assert.equal(fr.pairOn({ tips: 'yes', pv: '30' }), true);
  // (2) only after pressures: the stent was already in; they are read as the usual readings, no pair
  assert.deepEqual(fr.readingsOf({ tips: 'yes', tipsd: '10', [AFTER.pv!]: '18', [AFTER.ra!]: '7' }), { tips: 'yes', tipsd: 10, pv: 18, ra: 7 });
  assert.equal(fr.pairOn({ tips: 'yes', [AFTER.pv!]: '18' }), false);
  // (3) nothing typed: a TIPS and no pressures
  assert.deepEqual(fr.readingsOf({ tips: 'yes' }), { tips: 'yes' });
  // a before value that is not a number is no pressure: still the after column alone
  assert.deepEqual(fr.readingsOf({ tips: 'yes', pv: 'x', [AFTER.pv!]: '18' }), { tips: 'yes', pv: 18 });
  // no TIPS: the after column is never read, and an older raw's switch is dropped
  assert.deepEqual(fr.readingsOf(fr.liveRaw({ tips: 'no', pair: 1, pv: '30', [AFTER.pv!]: '18' })), { tips: 'no', pv: 30 });
  assert.deepEqual(fr.readingsOf({ tips: 'yes', pair: 1, [AFTER.pv!]: '18' }), { tips: 'yes', pv: 18 });
  // the engine reads each the same way
  assert.equal(normalise(fr.readingsOf({ tips: 'yes', pv: '30' })).facts.pair, true);
  const inPlace = normalise(fr.readingsOf({ tips: 'yes', tipsd: '10', [AFTER.pv!]: '18' })).facts;
  assert.ok(inPlace.tips && !inPlace.pair && inPlace.d === 10, 'a stent in place');
  // on screen: only the after column typed, the before cells stay empty and nothing gray is made from the after numbers
  fresh(); pick('tips', 'Yes'); next();
  field(AFTER.pv!).type('18'); field(AFTER.ivc!).type('8');
  assert.deepEqual(search(), { tips: 'yes', pv: 18, ivc: 8 });
  assert.equal(field('ppg').value, '', 'the before PPG is not made from the after column');
  assert.equal(field(AFTER.ppg!).value, '10.0');
});

test('your readings: grouped by step, Known for sure first; a tap opens that step', () => {
  fresh();
  pick('pvState', 'Open'); pick('pvFlow', 'Hepatopetal'); pick('tips', 'Yes'); field('alb').type('3.0');
  next();
  field('fhvp').type('8'); field('whvp').type('24'); field(AFTER.pv!).type('18');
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
  assert.deepEqual(press, ['fhvp', 'whvp', 'hvpg', AFTER.pv], 'FHVP first, then WHVP, the made HVPG, and the after column');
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
  // the record keeps steps and reads them back (a paired fit's own steps: the next test)
  const pt = opened[0]!;
  const steps = [{ k: 'set', d: { 'tips.on': true, 'tips.d': 10 } }];
  const { rec } = saveYours(pt.f, pt.p, res.readings, steps) as { rec: { id: string; steps?: unknown } };
  assert.deepEqual(rec.steps, steps);
  assert.deepEqual((readYours() as { id: string; steps?: unknown }[]).find((r) => r.id === rec.id)!.steps, steps, 'saved and read back with its steps');
  const { rec: plain } = saveYours(pt.f, pt.p, res.readings) as { rec: { steps?: unknown } };
  assert.ok(!('steps' in plain), 'no steps: the record is as before');
  removeYours(rec.id);
});

test('a paired study ranks the library\'s after-TIPS patients at once, reads the after column, and opens after the TIPS with its steps on the record', () => {
  const raw = { tips: 'yes', tipsd: '10', whvp: '24', fhvp: '8', pv: '30', ivc: '8', ra: '6', [AFTER.pv!]: '18', [AFTER.ivc!]: '8', [AFTER.ra!]: '7' };
  const req = fr.readingsOf(fr.liveRaw(raw)) as Record<string, unknown>;
  const pts = pointsOf(LIBRARY);
  assert.ok(pts.some((pt: { p: Record<string, number> }) => pt.p.stentd === 10), 'the library holds paired patients at 10 mm');
  const res = rank(req, pts);
  assert.ok(res.facts.pair && res.facts.d === 10, 'the search reads a paired study');
  assert.ok(res.ready && !res.waiting, 'ranked at once from the library');
  for (const k of ['pv', 'ivc', 'ra']) assert.equal(res.readings[AFTER[k]!], Number(raw[AFTER[k]!]), `${AFTER[k]} is a reading`);
  assert.ok(Object.keys(res.readings).filter((k) => READINGS[k].needs === 'pair').length === 3);
  assert.ok(res.families.length && res.families.every((f: { best: { p: Record<string, number> } }) => f.best.p.stentd === 10), 'only patients with the stent put in are scored');
  assert.deepEqual(startPoints(res.facts, pts), [], 'nothing to run first at 10 mm');
  assert.ok(startPoints(normalise({ ...req, tipsd: 9 }).facts, pts).length > 0, 'a diameter the library lacks starts from seed patients');
  // the after rows on the results
  Object.assign(st, { step: 0, raw, view: 'results', edit: false, back: null });
  flow.open(null);
  assert.match(body().text, /after TIPS/, 'the results name the after readings');
  // Open as patient: the patient before the TIPS, then the stent (and any volume) as steps, saved with the record
  const f = res.families[0], pt = patientFor(f.id, f.best.p, res.facts);
  assert.deepEqual(pt.steps, stepsOf(f.best.p));
  assert.equal(pt.steps[0]!.k, 'set');
  assert.equal(pt.steps[0]!.d['tips.d'], 10);
  assert.ok(!('stentd' in pt.p), 'the stent leaves the settings for the steps');
  opened.length = 0;
  const open = body().querySelectorAll('button').find((b) => b.text === 'Open as patient');
  open!.click();
  const got = opened[0]!;
  assert.deepEqual(got.steps, patientFor(got.f, res.families.find((x: { id: string }) => x.id === got.f)!.best.p, res.facts).steps);
  assert.ok((got.steps as unknown[]).length >= 1, 'the opened patient carries the stent step');
  const { rec } = saveYours(got.f, got.p, res.readings, got.steps) as { rec: { id: string; steps?: unknown } };
  assert.deepEqual(rec.steps, got.steps);
  assert.deepEqual((readYours() as { id: string; steps?: unknown }[]).find((r) => r.id === rec.id)!.steps, got.steps, 'read back with its steps');
  removeYours(rec.id);
});
