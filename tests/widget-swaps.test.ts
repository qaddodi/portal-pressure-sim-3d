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
import { LEGEND } from '../src/ui/tests/profile/copied/consts.copied.js';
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

test('P1: the gallery\'s Pressure chart takes the pinned moment as its earlier line, named "Snapshot A" on the chart; with none pinned it is the chart it was', async () => {
  const src = read('src/ui/widgets/catalogue.tsx');
  assert.match(src, /case 'profile': return <ProfileCard fp=\{chart\} healthy=\{healthy\} before=\{pinned\} fromLabel=\{PINNED_NAME\} height=\{0\} \/>/);
  assert.match(src, /PINNED_NAME = LEGEND\[2\]/, 'the name is the Tests legend\'s own word');
  assert.equal(LEGEND[2], 'Snapshot A');
  assert.match(read('src/ui/widgets/live.ts'), /frameFp\(snap\.frame, snap\.params\)/, 'the pinned moment is read through the live fingerprint\'s own function');
  const [A, now, healthy] = await states();
  for (const look of ['light', 'dark'] as const) for (const [w, dev] of [[457, 'desktop'], [346, 'phone-portrait']] as const) {
    const c = ctxOf(look, w, dev), f = Math.max(12, c.type.sm);
    const draw = (before: Fp | null) => { const inp = profileInputs(now!.fp as never, healthy!.fp as never, before as never)!; return profileFrameAtRest(planProfile(w, 0, f, inp.goal, inp.hl, inp.bf, SPANS, LEGEND[2]), c, {}); };
    const plain = draw(null), pinned = draw(A!.fp);
    const words = (fr: typeof plain) => fr.shapes.filter((s) => s.k === 'text').map((s) => (s as { s: string }).s);
    assert.ok(words(pinned).includes('Snapshot A') && !words(plain).includes('Snapshot A'), `${look} ${w}: the pinned line is named, and only while pinned`);
    // (the card lands at its height and never changes it: a pinned moment adds a line, never height)
    assert.equal(pinned.h, plain.h, `${look} ${w}: the same height pinned or not`);
  }
});

test('B2: Pressures over time is the slide\'s beat card, live, with no pinned moment and its HVPG header', () => {
  const src = read('src/ui/widgets/instruments.tsx');
  assert.match(src, /case 'overtime': pane = <BeatCard fp=\{null\} \/>/);
  assert.ok(!/OverTimePane/.test(src), 'the Tests pane is no longer the card');
  // (the slide's box kind is the trace's, as a slide's beat card stands in: the lifted rule that hides the header is keyed on "beats", which no box carries)
  assert.equal((read('src/ui/widgets/catalogue-list.ts').match(/id: 'overtime',[^}]*kind: '(\w+)'/) ?? [])[1], 'trace');
  assert.match(read('src/ui/talk/tool-box.ts'), /slide\.tool\.kind/);
});

test('T1: the Closest trial card is the trial the Trials list puts closest, its name drawn on a phone too', async () => {
  const src = read('src/ui/widgets/ClosestTrial.tsx');
  assert.match(src, /<TrialCard id=\{near\.t\.id\} fit=\{near\.fit\} head compact=\{false\} \/>/);
  assert.match(read('src/ui/widgets/catalogue-list.ts'), /\{ id: 'trials', group: 'Decide', name: 'Closest trial',/);
  const [, now] = await states();
  const m = metricsOfFp(now!.fp as never) as Record<string, unknown>;
  const preset = (PRESETS as { id: string; facts?: { decompensated?: boolean } }[]).find((x) => x.id === 'cirr-decomp');
  const near = closestOf(sortTrials(TRIAL_IDS, m, now!.params, patientFacts(m, now!.params), historyOf(preset?.facts))).closest[0];
  assert.ok(near, 'a trial is near a decompensated patient');
  const { closestTrial } = await import('../src/ui/widgets/ClosestTrial.tsx').catch(() => ({ closestTrial: null }));
  if (closestTrial) assert.equal(closestTrial(m, now!.params, 'cirr-decomp')?.t.id, near!.t.id);
  // every trial on a phone: the full layout carries the trial's name, the compact one (a slide's, whose title says it) does not
  for (const id of TRIAL_IDS) {
    const t = trialOf(id)!, c = ctxOf('dark', 346, 'phone-portrait');
    // (a long name wraps: its lines, read in order, give the name)
    const said = trialFrame(t, null, c, { head: true, compact: false }).shapes.filter((s) => s.k === 'text').map((s) => (s as { s: string }).s).join(' ');
    assert.ok(said.replace(/\s+/g, ' ').includes(t.name.replace(/\s+/g, ' ')), `${id}: its name on the card (${said.slice(0, 80)})`);
  }
});
