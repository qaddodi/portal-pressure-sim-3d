// A trial card judges whether the slide's patient would have been enrolled on the patient BEFORE the trial's own treatment (Mohammad, 3 Dec 2026, Varices 9: the PREDESCI card read
// "Does not fit: HVPG ≥10 mmHg (this patient: HVPG 8.5 mmHg)" because it judged the HVPG on carvedilol; the patient's HVPG before it was 11.1, and PREDESCI enrolled on the HVPG before
// treatment). The card reads the slide its tool names with `at` (talk/ToolCardBody.tsx fitFor), else its own. One rule for every talk: where a trial's entry rules read something its
// treatment moves (a beta-blocker or a stent moves the HVPG, the varices and the ascites; albumin moves the serum albumin), the state the card judges carries none of that treatment.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { chartsFile } from '../src/ui/charts/baked/store.ts';
import { SOURCE_IDS, loadSource } from '../src/decks/source.ts';
import { TRIALS } from '../src/ui/charts/trial/trials.generated.ts';
import { fitTrial, metricsOfFp, fitWords } from '../src/ui/charts/trial/model.ts';
import { ensureChartsBaked } from './baked-decks.ts';

ensureChartsBaked();

type P = { drugs?: Record<string, boolean>; tips?: { on?: boolean }; albumin?: number };
type Slide = { id: string; params?: P; tool?: { kind?: string; id?: unknown; at?: unknown; facts?: unknown } };
type State = { fp: Record<string, number>; params: P };

/** What each trial's treatment is, the entry tests it moves, and whether a state (with the deck's slides up to it) already carries it. */
const NSBB = { moves: ['hvpg_ge', 'varices_not_high_risk', 'varices_high_risk', 'varices_medium_large', 'varices_present', 'no_varices'], on: (st: State) => !!(st.params.drugs?.propranolol || st.params.drugs?.carvedilol) };
const TIPS = { moves: ['hvpg_ge', 'ascites', 'compensated', 'decompensated', 'varices_not_high_risk', 'varices_high_risk', 'varices_medium_large', 'varices_present', 'no_tips', 'tips'], on: (st: State) => !!st.params.tips?.on };
// (albumin: a slide that raises the serum albumin over the state before it, at or before the judged slide)
const ALBUMIN = { moves: ['albumin_lt'], on: (_st: State, slides: Slide[], states: State[], j: number) => slides.slice(1, j + 1).some((s, k) => typeof s.params?.albumin === 'number' && s.params.albumin > (states[k]?.params.albumin ?? Infinity)) };
const TREATMENT: Record<string, typeof NSBB | typeof TIPS | typeof ALBUMIN | null> = {
  predesci: NSBB, groszmann: NSBB, earlytips: TIPS, lvtips: TIPS, monescillo: TIPS, covered: TIPS, rifaximin: TIPS, attire: ALBUMIN, answer: ALBUMIN, macht: ALBUMIN,
  // (no entry rule the model checks is moved by these treatments: the transfusion trial checks the bleed, CONFIRM nothing the model has)
  transfusion: null, confirm: null,
};

const baked = (id: string): State[] => {
  // (the file the page itself reads, baked/store.ts chartsFile: charts-<key>-<deck>.json with the deck id whole. A pattern over the names read "charts-<key>-gastric-varices" as
  // the deck "varices" and found no file for a deck id without a hyphen, such as albumin)
  const f = new URL(`../public/${chartsFile(id)}`, import.meta.url);
  assert.ok(existsSync(f), `no baked numbers for ${id}`);
  return JSON.parse(readFileSync(f, 'utf8')).states as State[];
};

test('every trial card judges its patient before the trial\'s own treatment, in every talk', async () => {
  const bad: string[] = [];
  let cards = 0;
  for (const id of SOURCE_IDS) {
    const slides = (await loadSource(id)).slides as unknown as Slide[];
    if (!slides.some((s) => s.tool?.kind === 'trial' && typeof s.tool.id === 'string')) continue;
    const states = baked(id);
    slides.forEach((s, i) => {
      const t = s.tool;
      if (t?.kind !== 'trial' || typeof t.id !== 'string') return;
      cards++;
      const trial = TRIALS[t.id];
      assert.ok(trial, `${id}/${s.id}: no trial ${t.id}`);
      assert.ok(Object.hasOwn(TREATMENT, t.id), `${id}/${s.id}: say what ${t.id}'s treatment is in TREATMENT`);
      const rx = TREATMENT[t.id];
      if (!rx || !trial.entry.some((e) => e.test && rx.moves.includes(e.test))) return;
      const j = typeof t.at === 'string' ? slides.findIndex((x) => x.id === t.at) : i;
      assert.ok(j >= 0, `${id}/${s.id}: at "${String(t.at)}" names no slide`);
      const st = states[j]!;
      if (rx.on(st, slides, states, j)) bad.push(`${id}/${s.id}: ${t.id} is judged on ${slides[j]!.id}, already on the trial's treatment (${fitWords(fitTrial(trial as never, metricsOfFp(st.fp as never), st.params as never, (t.facts as never) ?? null) as never)})`);
    });
  }
  // (the walk finds every trial card of every talk; the floor says it is still walking them. 19 -> 13 on 11 Dec: the deck review merged the Albumin trials' three slides into one forest, turned the Treatment replays into notes and cut more trial slides)
  // (11 since the ask-first and the six-deck cuts, 11 Dec)
  assert.ok(cards >= 11, `only ${cards} trial cards found`);
  assert.deepEqual(bad, []);
});

test('the Varices PREDESCI card judges the HVPG before carvedilol, and the patient matches', async () => {
  const slides = (await loadSource('varices')).slides as unknown as Slide[], states = baked('varices');
  const i = slides.findIndex((s) => s.id === 'predesci'), t = slides[i]!.tool!;
  const j = slides.findIndex((s) => s.id === t.at), st = states[j]!;
  assert.ok(st.fp.hvpg >= 10 && states[i]!.fp.hvpg < st.fp.hvpg, `before ${st.fp.hvpg}, on carvedilol ${states[i]!.fp.hvpg}`);
  const fit = fitTrial(TRIALS.predesci as never, metricsOfFp(st.fp as never), st.params as never, (t.facts as never) ?? null) as { verdict: string };
  assert.equal(fit.verdict, 'fits', String(fitWords(fit as never)));
});
