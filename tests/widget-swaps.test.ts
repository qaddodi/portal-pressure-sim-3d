// The owner's picks of 1 Dec 2026 for the gallery cards (docs/approved/widget-cards.md): P1, the Pressure chart draws the moment Compare pinned as its own dotted earlier line, named as the
// Tests legend names it; B2, Pressures over time is the slide's beat card, live, with no pinned moment; T1, Trials is the slide's trial card for the trial closest to the patient on screen,
// by the Trials list's own sort, its name drawn on every screen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { flagStep } from '../src/engine/hv-flag.ts';
import { metricsOfFp, trialOf } from '../src/ui/charts/trial/model.ts';
import { trialFrame } from '../src/ui/charts/trial/frame.ts';
import { TRIAL_IDS, closestOf, historyOf, patientFacts, sortTrials } from '../src/ui/trials/trials-model.ts';
import { PRESETS } from '../src/engine/hales/portal/scenario.js';
import { profileFrameAtRest } from '../src/ui/charts/profile/frame.ts';
import { planProfile, SPANS } from '../src/ui/charts/profile/model.ts';
import { profileInputs } from '../src/ui/charts/profile/data.ts';
import { CMP } from '../src/ui/compare/words.ts';
import { tallestTrialH, fitsOf } from '../src/ui/charts/trial/model.ts';
import { trialFrameAtTallest } from '../src/ui/charts/trial/frame.ts';
import { measure } from '../src/ui/charts/measure.ts';
import { ctxOf } from './charts-helpers.ts';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
type Fp = Record<string, unknown>;

async function states(): Promise<{ fp: Fp; params: unknown }[]> {
  const out: { fp: Fp; params: unknown }[] = [];
  const core = createCore((m: { type: string; i?: number; fp?: Fp; params?: unknown }) => { if (m.type === 'seqStep') out[m.i!] = { fp: flagStep({ fp: m.fp as never, params: m.params }).fp as Fp, params: m.params }; });
  core.handle({ type: 'run', running: false });
  await core.handle({ type: 'sequence', steps: [{ preset: 'cirr-decomp' }, { params: { drugs: { carvedilol: true } } }, { preset: 'healthy' }], reqId: 1 });
  core.dispose();
  return out;
}

test('P1: the gallery\'s Pressure chart takes the pinned moment as its earlier line, named as Compare names it; with none pinned it is the chart it was', async () => {
  const src = read('src/ui/widgets/catalogue.tsx');
  // (since rec 83 the live card is ProfileLive: the pinned moment wins over the last change, named as Compare names it, and stands at full)
  assert.match(src, /case 'profile': return <ProfileLive fp=\{chart\} healthy=\{healthy\} pinned=\{pinned\} pinnedName=\{pinnedName\} \/>/);
  assert.match(src, /const before = pinned \?\? /);
  assert.match(src, /fromLabel=\{pinned \? pinnedName : LAST_NAME\} beforeFade=\{pinned \? null : last\?\.fade \?\? null\} height=\{0\}/);
  // (one name per thing: the chart's line carries Compare's own name for the moment, as its banner and first card do)
  assert.match(read('src/ui/widgets/live.ts'), /s\.snap\?\.names\?\.\[0\] \?\? CMP\.then/);
  assert.match(read('src/ui/compare/CompareUi.tsx'), /snap\?\.names \?\? \[CMP\.then, CMP\.now\]/);
  const NAME = CMP.then;
  assert.match(read('src/ui/widgets/live.ts'), /frameFp\(snap\.frame, snap\.params\)/, 'the pinned moment is read through the live fingerprint\'s own function');
  const [A, now, healthy] = await states();
  for (const look of ['light', 'dark'] as const) for (const [w, dev] of [[457, 'desktop'], [346, 'phone-portrait']] as const) {
    const c = ctxOf(look, w, dev), f = Math.max(12, c.type.sm);
    const draw = (before: Fp | null) => { const inp = profileInputs(now!.fp as never, healthy!.fp as never, before as never)!; return profileFrameAtRest(planProfile(w, 0, f, inp.goal, inp.hl, inp.bf, SPANS, NAME), c, {}); };
    const plain = draw(null), pinned = draw(A!.fp);
    const words = (fr: typeof plain) => fr.shapes.filter((s) => s.k === 'text').map((s) => (s as { s: string }).s);
    assert.ok(words(pinned).includes(NAME) && !words(plain).includes(NAME), `${look} ${w}: the pinned line is named, and only while pinned`);
    // (the card lands at its height and never changes it: a pinned moment adds a line, never height)
    assert.equal(pinned.h, plain.h, `${look} ${w}: the same height pinned or not`);
  }
});

test('B2: Pressures over time is the slide\'s beat card, live, with no pinned moment and its HVPG header', () => {
  const src = read('src/ui/widgets/instruments.tsx');
  // (rec 75: the beat card stands over the trace pane's twin so the card never changes height; the beat card is the visible one)
  assert.match(src, /case 'overtime':\s*pane = \(\s*<div className="wg-twin">\s*<div><BeatCard fp=\{null\} \/><\/div>/);
  // (rec 34: Tests' long Over time view has its own card, Trend since you started; rec 39: both in Course)
  assert.match(src, /case 'trend': pane = <OverTimePane plot=\{plot\} \/>/);
  assert.match(read('src/ui/widgets/catalogue-list.ts'), /id: 'overtime', group: 'Course',[^\n]*\n\s*\{ id: 'trend', group: 'Course', name: 'Trend since you started'/);
  assert.doesNotMatch(src, /case 'overtime': pane = <OverTimePane/, 'the Tests pane is not the beat card');
  // (the slide's box kind is the trace's, as a slide's beat card stands in: the lifted rule that hides the header is keyed on "beats", which no box carries)
  assert.equal((read('src/ui/widgets/catalogue-list.ts').match(/id: 'overtime',[^}]*kind: '(\w+)'/) ?? [])[1], 'trace');
  assert.match(read('src/ui/talk/tool-box.ts'), /slide\.tool\.kind/);
});

test('T1: the Closest trial card is the trial the Trials list puts closest, its name drawn on a phone too', async () => {
  const src = read('src/ui/widgets/ClosestTrial.tsx');
  assert.match(src, /<TrialCard id=\{near\.t\.id\} fit=\{near\.fit\} head compact=\{false\} tallestOf=\{TRIAL_IDS\} rest=\{rest\} \/>/);
  assert.match(read('src/ui/widgets/catalogue-list.ts'), /\{ id: 'trials', group: 'Decide', name: 'Closest trial',/);
  const [, now] = await states();
  const m = metricsOfFp(now!.fp as never) as Record<string, unknown>;
  const preset = (PRESETS as { id: string; facts?: { decompensated?: boolean } }[]).find((x) => x.id === 'cirr-decomp');
  const near = closestOf(sortTrials(TRIAL_IDS, m, now!.params, patientFacts(m, now!.params), historyOf(preset?.facts))).closest[0];
  assert.ok(near, 'a trial is near a decompensated patient');
  const { closestTrial } = await import('../src/ui/widgets/closest-trial.ts');
  if (closestTrial) assert.equal(closestTrial(m, now!.params, 'cirr-decomp').near?.t.id, near!.t.id);
  // every trial on a phone: the full layout carries the trial's name, the compact one (a slide's, whose title says it) does not
  for (const id of TRIAL_IDS) {
    const t = trialOf(id)!, c = ctxOf('dark', 346, 'phone-portrait');
    // (a long name wraps: its lines, read in order, give the name)
    const said = trialFrame(t, null, c, { head: true, compact: false }).shapes.filter((s) => s.k === 'text').map((s) => (s as { s: string }).s).join(' ');
    assert.ok(said.replace(/\s+/g, ' ').includes(t.name.replace(/\s+/g, ' ')), `${id}: its name on the card (${said.slice(0, 80)})`);
  }
});

test('T1: the Closest trial card stands at one height on a screen, the tallest any trial and any fit line can need, so it never grows when another trial is closest', () => {
  for (const look of ['light', 'dark'] as const) for (const [w, dev] of [[457, 'desktop'], [346, 'phone-portrait'], [300, 'phone-portrait']] as const) {
    const c = ctxOf(look, w, dev), H = tallestTrialH(TRIAL_IDS, Math.max(160, c.w), c.type.sm, measure, { head: true, compact: false });
    const hs = new Set<number>();
    for (const id of TRIAL_IDS) for (const fit of fitsOf(trialOf(id)!)) {
      const fr = trialFrameAtTallest(trialOf(id)!, fit, c, TRIAL_IDS, { head: true, compact: false });
      hs.add(fr.h);
      assert.ok(Math.max(...fr.shapes.map((s) => ('y' in s ? (s as { y: number }).y : 0))) <= fr.h, `${id} ${w}: nothing below the card`);
    }
    assert.deepEqual([...hs], [H], `${look} ${w}: one height for every trial and fit`);
  }
});

test('T1: the Closest trial card never leaves a big empty box: with no trial near it says what the trials need, with one near the next closest fill the room; same height', async () => {
  const { noTrialFrame } = await import('../src/ui/charts/trial/frame.ts');
  const { NO_TRIAL } = await import('../src/ui/charts/trial/model.ts');
  assert.match(read('src/ui/widgets/ClosestTrial.tsx'), /: <NoTrialCard ids=\{TRIAL_IDS\} rest=\{rest\} \/>;/, 'never an empty card');
  const [A, , healthy] = await states();
  const { closestTrial } = await import('../src/ui/widgets/closest-trial.ts');
  const hm = metricsOfFp(healthy!.fp as never) as Record<string, unknown>, h = closestTrial(hm, healthy!.params, 'healthy');
  assert.equal(h.near, null, 'no trial near a healthy patient');
  const am = metricsOfFp(A!.fp as never) as Record<string, unknown>, a = closestTrial(am, A!.params, 'cirr-decomp');
  assert.ok(a.near && a.rest && a.rest.rows.length > 0, 'a cirrhotic patient: a trial near and the next ones');
  for (const [w, dev] of [[457, 'desktop'], [346, 'phone-portrait']] as const) {
    const c = ctxOf('light', w, dev), o = { head: true, compact: false, shortFit: true }, H = tallestTrialH(TRIAL_IDS, Math.max(160, c.w), c.type.sm, measure, o);
    const fr = noTrialFrame(c, TRIAL_IDS, o, h.rest), said = fr.shapes.filter((s) => s.k === 'text').map((s) => (s as { s: string }).s).join(' ');
    assert.equal(fr.h, H, `${w}: the height a trial's card takes`);
    assert.ok(said.includes(NO_TRIAL.head) && said.includes('Needs cirrhosis'), said);
    const low = (f: typeof fr) => Math.max(...f.shapes.filter((s) => s.k === 'text').map((s) => (s as { y: number }).y));
    assert.ok(low(fr) < fr.h && low(fr) > fr.h * 0.6, `${w}: the words fill the card, inside it (${Math.round(low(fr))} of ${fr.h})`);
    const tf = trialFrameAtTallest(a.near!.t, a.near!.fit, c, TRIAL_IDS, { head: true, compact: false, shortFit: true, rest: a.rest });
    assert.equal(tf.h, H, `${w}: a trial near, the same height`);
    assert.ok(low(tf) < tf.h, `${w}: the next closest inside the card`);
  }
});

test('the gallery\'s new live cards (1 Dec): the stiffness and platelets plane, Child–Pugh and MELD with the labs from its back', async () => {
  const cat = read('src/ui/widgets/catalogue.tsx');
  assert.match(cat, /case 'plane': return <PlaneCard plane="csph" ring=\{f\} reserve \/>;/);
  assert.match(cat, /<ScoresCard facts=\{liveScoreFacts\(labs, num\(f\.asc\), diur\)\} albumin=\{num\(f\.salb\)\} \/>/);
  const { ascitesLevel, liveScoreFacts, LAB_CHOICES } = await import('../src/ui/widgets/scores-live.ts');
  const { scoresOf } = await import('../src/ui/charts/scores/model.ts');
  const { cpBilirubin, cpInr } = await import('../src/engine/hales/portal/risk-scores.js');
  // (one choice in each Child–Pugh band)
  assert.deepEqual(LAB_CHOICES.bili.map((v) => cpBilirubin(v)), [1, 2, 3]);
  assert.deepEqual(LAB_CHOICES.inr.map((v) => cpInr(v)), [1, 2, 3]);
  assert.deepEqual([0, 149, 150, 1499, 1500, 6000].map(ascitesLevel), ['none', 'none', 'mild', 'mild', 'moderate', 'moderate']);
  // nothing made up: no labs given, no total
  assert.equal(scoresOf(liveScoreFacts({}, 3000), 2.3).total, null);
  const s = scoresOf(liveScoreFacts({ bili: 2.5, inr: 2.0, he: 'none' }, 3000), 2.3);
  assert.equal(s.total, 2 + 3 + 2 + 3 + 1);
  assert.equal(s.cls, 'C');
  // (Fable rec 68: the back's bands are said in words and never make a MELD)
  assert.equal(s.meld, null);
  assert.deepEqual([s.rows[0]!.value, s.rows[2]!.value], ['2 to 3 mg/dL', '1.7 to 2.3']);
  // (rec 67: no fluid but diuretics on is ascites controlled on diuretics, 2 points; no diuretics, none, 1 point)
  const base = { bili: 1.0, inr: 1.2, he: 'none' as const };
  const on = scoresOf(liveScoreFacts(base, 0, true), 4.0), off = scoresOf(liveScoreFacts(base, 0, false), 4.0);
  assert.equal(on.rows[3]!.pts, 2); assert.equal(on.rows[3]!.value, 'controlled on diuretics');
  assert.equal(off.rows[3]!.pts, 1); assert.equal(off.rows[3]!.value, 'none');
  assert.equal(scoresOf(liveScoreFacts(base, 3000, true), 4.0).rows[3]!.pts, 3);
});

test('the gallery\'s carvedilol paths read who the patient is first (Fable rec 66); a slide\'s patient is unchanged', async () => {
  const { patientOf, litOf, outcomeOf, readingFor, chipsOf } = await import('../src/ui/charts/path/model.ts');
  for (const [of, word] of [['stopcarv', 'recompensates'], ['holdcarv', 'decompensates']] as const) {
    const off = patientOf(of, { model: true, carv: false }, { lsm: 5, ssm: 20, sbp: 120, map: 90 });
    const out = outcomeOf(of, litOf(of, off))!;
    assert.equal(out, 'off');
    const r = readingFor(of, out, off);
    assert.equal(r.head, 'Not on carvedilol');
    assert.match(r.next, new RegExp(`starts when a patient on it ${word}`));
    assert.deepEqual(chipsOf(of, off), ['Not on carvedilol']);
    const on = patientOf(of, { model: true, carv: true }, { lsm: 5, ssm: 20, sbp: 120, map: 90 });
    assert.notEqual(outcomeOf(of, litOf(of, on)), 'off');
    assert.notEqual(outcomeOf(of, litOf(of, patientOf(of, undefined, { lsm: 5, ssm: 20, sbp: 120, map: 90 }))), 'off');
  }
});

test('the gallery\'s lymph card is the Ascites talk\'s own card (window and forces, as ascites/start, lymph and balance draw it; owner, 1 Dec: "the one we have now sucks")', () => {
  assert.match(read('src/ui/widgets/catalogue.tsx'), /<FluidCard frame=\{latest\.frame\} params=\{[^}]+\} window forces \/>/);
  assert.match(read('src/decks/overlay/instruments.ts'), /const FLUID: Tool = \{ kind: 'fluid', window: true, forces: true \};/);
  assert.match(read('src/ui/widgets/catalogue-list.ts'), /\{ id: 'fluid', group: 'Course', name: 'Lymph and ascites', kind: 'fluid', pane: null[,}]/);
});
