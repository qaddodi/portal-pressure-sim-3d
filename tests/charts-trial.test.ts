import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { TRIALS } from '../src/ui/charts/trial/trials.generated.ts';
import { trialLayout, pressureLayout, fitWords, trialWords, trialOf, type Fit } from '../src/ui/charts/trial/model.ts';
import { trialFrame } from '../src/ui/charts/trial/frame.ts';
import { measure } from '../src/ui/charts/measure.ts';
import { ctxOf, eachLook, judge } from './charts-helpers.ts';

const ids = Object.keys(TRIALS);
const FITS: Record<string, Fit> = {
  fits: { verdict: 'fits', met: 3, of: 3, rows: [] },
  no: { verdict: 'no', rows: [{ rule: 'Child-Pugh B or C', state: 'no', value: 'A' }] },
  unknown: { verdict: 'unknown', rows: [] },
};

test('every trial id finds its record; an unknown id finds none', () => {
  assert.ok(ids.length >= 21, String(ids.length));
  for (const id of ids) assert.equal(trialOf(id)?.id, id);
  assert.equal(trialOf('nope'), null);
  assert.equal(trialOf('__proto__'), null);
});

test('every trial fits the card at 300, 330, 376, 430 and 445 px on every look and device: words at least 12 px, nothing outside, readable', () => {
  eachLook((look) => {
    for (const w of [300, 330, 376, 430, 445]) for (const id of ids) {
      const c = ctxOf(look, w), t = TRIALS[id]!;
      for (const fit of [null, FITS.fits!, FITS.no!]) judge(trialFrame(t, fit, c), look);
      judge(trialFrame(t, null, c, { head: false }), look);
      for (const dev of ['phone-portrait', 'phone-landscape', 'tablet-portrait'] as const) judge(trialFrame(t, FITS.fits!, ctxOf(look, w, dev)), look);
    }
  });
});

test('D1 (Mohammad, 3 Dec 2026): every trial card says Patients, Treatment and Outcome, each arm\'s share giant, the result, and the journal and year; never "the model"', () => {
  for (const id of ids) {
    const t = TRIALS[id]!, c = t.card;
    for (const k of ['patients', 'treatment', 'outcome', 'result'] as const) assert.ok(typeof c?.[k] === 'string' && c[k].trim().length > 2, `${id}: no ${k}`);
    if (!t.arms.length) assert.ok(c.big, `${id}: no arm results, so the card needs its large words (big)`);
    for (const [w, dev] of [[445, 'desktop'], [376, 'phone-portrait'], [300, 'phone-portrait'], [520, 'tablet-portrait']] as const) {
      const words = trialFrame(t, FITS.no!, ctxOf('dark', w, dev)).shapes.filter((s) => s.k === 'text').map((s) => (s as { s: string }).s);
      for (const l of ['Patients', 'Treatment', 'Outcome', `${t.journal} ${t.year}`]) assert.ok(words.includes(l), `${id} at ${w}: "${l}" missing (${words.join(' | ')})`);
      for (const a of t.arms) assert.ok(words.includes(`${a.rate}%`), `${id} at ${w}: ${a.rate}% missing`);
      assert.ok(!words.some((x) => /\bmodel/i.test(x)), `${id} at ${w}: says "model" (${words.join(' | ')})`);
      assert.ok(!words.some((x) => /^CSPH \d|HVPG, mmHg/.test(x)), `${id} at ${w}: an HVPG scale on a trial card`);
      assert.ok(!words.includes(t.name) || t.name === t.short && !words.includes(t.short), `${id}: the drawing names the trial (the header does)`);
    }
  }
});

test('the layout is the same drawing at the same width (so a card never jumps) and grows when the fit line is added', () => {
  const t = TRIALS[ids[0]!]!, f = 13;
  const a = trialLayout(t, 330, f, measure), b = trialLayout(t, 330, f, measure);
  assert.deepEqual(a, b);
  assert.ok(trialLayout(t, 330, f, measure, FITS.fits!).H > a.H);
});

test('two arms sit side by side where their names fit, and stack where they do not', () => {
  const two = ids.map((i) => TRIALS[i]!).filter((t) => t.arms.length === 2);
  assert.ok(two.length > 0);
  const wide = two.filter((t) => { const L = trialLayout(t, 430, 13, measure), xs = L.texts.filter((x) => x.look === 'trial.big').map((x) => x.x); return xs.length === 2 && xs[0] !== xs[1]; });
  assert.ok(wide.length > 0, 'at 430 px some two-arm trial reads side by side');
  const narrow = trialLayout(two[0]!, 160, 13, measure).texts.filter((x) => x.look === 'trial.big').map((x) => x.x);
  assert.equal(new Set(narrow).size, 1, 'at 160 px the arms stack, each number at the left edge');
});

test('the patient line says whether this patient would have qualified, in clinical words, and draws a cross or a tick; when it cannot be told it says nothing', () => {
  const t = TRIALS[ids[0]!]!;
  assert.equal(fitWords(null), null);
  assert.equal(fitWords(FITS.no!), 'This patient would not qualify: Child-Pugh B or C (this patient: A)');
  assert.equal(fitWords({ verdict: 'no', rows: [{ rule: 'HVPG ≥20 mmHg', state: 'no', value: 'HVPG 16.0 mmHg' }] }), 'This patient would not qualify: HVPG 16.0');
  assert.equal(fitWords(FITS.fits!), 'This patient would qualify');
  assert.equal(fitWords(FITS.unknown!), null);
  const marks = (fit: Fit) => trialLayout(t, 330, 13, measure, fit).paths.length;
  assert.equal(marks(FITS.no!), 2);
  assert.equal(marks(FITS.fits!), 1);
  assert.equal(marks(FITS.unknown!), 0);
  assert.ok(trialWords(t, FITS.no!).includes(fitWords(FITS.no!)!));
});

test('arm bars are as wide as the share, and a zero layout draws them at no width', () => {
  const t = TRIALS[ids[0]!]!;
  const L = trialLayout(t, 330, 13, measure), Z = trialLayout(t, 330, 13, measure, null, { zero: true });
  for (const [i, a] of t.arms.entries()) {
    const bar = L.rects.filter((r) => r.look === 'trial.bar')[i]!, track = L.rects.filter((r) => r.look === 'trial.track')[i]!;
    assert.ok(Math.abs(bar.w - Math.max(bar.h, (track.w * a.rate) / 100)) < 1e-6, `${a.label}: ${bar.w} of ${track.w}`);
  }
  for (const r of Z.rects.filter((r) => r.look === 'trial.bar')) assert.equal(r.w, 0);
});

test('only trials checked against their paper go without the warning', () => {
  for (const id of ids) {
    const t = TRIALS[id]!, has = trialLayout(t, 330, 13, measure).texts.some((x) => x.look === 'trial.warn');
    assert.equal(has, t.status !== 'checked', id);
  }
});

test('the endpoint line never says the follow-up twice (ATTIRE: "days 3 to 15, days 3 to 15")', async () => {
  const { endpointOf, sameTime } = await import('../src/ui/charts/trial/model.ts');
  assert.ok(sameTime('New infection, renal dysfunction or death, days 3 to 15', 'Days 3 to 15'));
  for (const id of ids) {
    const t = trialOf(id)!, w = endpointOf(t).toLowerCase(), f = String(t.followUp ?? '').trim().toLowerCase();
    if (f) assert.equal(w.split(f).length - 1 <= 1, true, `${id}: ${w}`);
  }
});

test('flow-time: the two heads\' values are the third from last and last shapes (each head pushes its dot, then its value), so a close pair is separated', () => {
  const s = readFileSync(new URL('../src/ui/charts/flowtime/frame.ts', import.meta.url), 'utf8');
  assert.match(s, /shapes\.length - 3 \+ 2 \* j/);
  assert.doesNotMatch(s, /shapes\.length - 2 \+ j/);
});

test('the HVPG scale alone (the Treatment slides) fits at every width and look and says both pressures; with no reading it draws nothing', async () => {
  const { pressureFrame } = await import('../src/ui/charts/trial/frame.ts');
  eachLook((look) => {
    for (const w of [300, 330, 430]) {
      const c = ctxOf(look, w), f = pressureFrame({ from: 18, to: 17.5 }, c);
      judge(f, look);
      judge(pressureFrame({ from: null, to: 14.2 }, c), look);
      const words = f.shapes.filter((s) => s.k === 'text').map((s) => (s as { s: string }).s).join(' | ');
      assert.ok(words.includes('18.0') && words.includes('17.5') && words.includes('−3%'), words);
      assert.equal(pressureFrame({ from: null, to: null }, c).h, 0);
    }
  });
});

test('the HVPG a trial card draws prints whole on paper, as the words beside it say it ("17 to 15", never "16.6 to 14.5": Treatment Fig 4)', () => {
  const said = (paper: boolean) => pressureLayout({ from: 16.6, to: 14.5 }, 330, 13, measure, false, paper).texts.map((x) => x.t);
  assert.ok(said(true).includes('17') && said(true).includes('15') && !said(true).includes('16.6'));
  assert.ok(said(false).includes('16.6') && said(false).includes('14.5'), 'the screen keeps its tenth');
});
