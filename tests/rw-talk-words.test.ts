// The R to W talks say what their cards show (12-prong review, 3 Dec 2026, builder 6: verified/04-slides.md F7 and F8, 01-clinical F4/F8, 12-language F3; his rulings in
// reviews/2026-12-03-twelve-prong/RULINGS.md). Each rule is held on every slide of every R to W talk, as the app loads it (overlay and instruments laid on), not on the slides
// the review named. A family that adopts a rule adds its ids to FAMILIES below.
//   1. One name after a stent: on a slide with a stent in, a sentence that names the PPG also names the PSG, BRTO or the state without the stent (the gradient before
//      the stent, or a button with no stent in); a plane's axis (one axis for every treatment) is the chart's name, not a sentence, so "the PPG" never stands for the gradient across a stent (hv-flag.ts PSG, F-17; "PSG on slides too").
//   2. "Preemptive TIPS", never "early TIPS" (Baveno VIII's word).
//   3. A keyed reading is on screen: a tile, the percent-fall tile, or a reading the slide's instrument prints itself (the ladder's stations and brackets, the monitor's lines).
//   4. Change arrows compare one patient: a `delta` slide has the same patient, or the healthy reference, or is on SAME_PATIENT_EXCEPT with the words that name the comparison.
//   5. Every slide has a line (a ladder or a table without one asked the viewer to read it unaided), except the slides on NO_LINE, where he took it out (Sites 11, 17 Dec).
//   6. An LSM under 25 kPa is not CSPH on its own: a sentence that prints the LSM and says CSPH also says likely, indeterminate, not certain, or rules (Baveno VIII 1.16,
//      7.19; his 3 Dec ruling: 20 to 25 kPa is "CSPH likely").
//   7. Typed model numbers the review found stay out (44% buffer-off flow, 13%/19% HVPG falls): the words read them from the model.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copiedDecks } from './helpers-deck-chain.ts';
import { ensureChartsBaked } from './baked-decks.ts';
import { bakedById } from '../src/ui/charts/baked/store.ts';
import { RW_IDS } from '../src/decks/rw/copied/index.ts';
import { printedBy } from '../src/decks/overlay/instruments.ts';
import { hvpgBesideStent } from '../src/engine/hv-flag.ts';
import { SAY } from '../src/decks/say/index.ts';
import type { Fp } from '../src/ui/text/tokens.ts';

ensureChartsBaked();

const FAMILIES: readonly string[] = [...RW_IDS];
type Slide = { id: string; preset?: string; delta?: string | boolean; key?: string[]; tiles?: string[]; tool?: { kind?: string; show?: string[] }; [k: string]: unknown };
const decks = (await copiedDecks()).filter((d) => FAMILIES.includes(d.id));
const fpOf = (deckId: string, i: number): Fp | null => (bakedById(deckId)?.states[i]?.fp as Fp | undefined) ?? null;

/** Every string a slide puts on screen or in its notes, with where it is. */
function words(s: Slide): { at: string; text: string }[] {
  const out: { at: string; text: string }[] = [];
  const walk = (v: unknown, at: string) => {
    if (typeof v === 'string') out.push({ at, text: v });
    else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${at}[${i}]`));
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!['id', 'preset', 'delta', 'key', 'tiles', 'cam', 'lens', 'site', 'labels', 'plane'].includes(k)) walk(x, `${at}.${k}`);
  };
  walk(s, s.id);
  return out;
}
const sentences = (t: string): string[] => t.split(/(?<=[.?!:;])\s+/);

test('rw families are all checked', () => { assert.ok(decks.length === FAMILIES.length, `${decks.length} of ${FAMILIES.length} talks loaded`); });

test('after a stent the gradient is the PSG in every sentence, on every slide with a stent in', () => {
  const bad: string[] = [];
  for (const d of decks) (d.slides as Slide[]).forEach((s, i) => {
    if (!hvpgBesideStent(fpOf(d.id, i))) return;
    for (const w of words(s)) for (const x of sentences(w.text)) {
      if (/\bPPG\b|portal pressure gradient/.test(x) && !/\bPSG\b|BRTO|[Ww]ithout the stent|[Oo]ccluding the shunt/.test(x)) bad.push(`${d.id}/${w.at}: ${x.slice(0, 120)}`);
    }
  });
  assert.deepEqual(bad, []);
});

test('"preemptive TIPS", never "early TIPS"', () => {
  const bad: string[] = [];
  for (const d of decks) for (const s of d.slides as Slide[]) for (const w of words(s)) if (/\bearly TIPS\b/i.test(w.text)) bad.push(`${d.id}/${w.at}`);
  assert.deepEqual(bad, []);
});

test('a keyed reading is on screen: a tile, the percent-fall tile, or printed by the slide\'s instrument', () => {
  const bad: string[] = [];
  for (const d of decks) for (const s of d.slides as Slide[]) for (const k of s.key ?? []) {
    const shown = k === 'hvpgFall' || (s.tiles ?? []).includes(k) || printedBy(s.tool).has(k) || (s.tool?.kind === 'vitals' && (s.tool.show ?? []).includes(k));
    if (!shown) bad.push(`${d.id}/${s.id}: key ${k}, tiles ${JSON.stringify(s.tiles ?? [])}, tool ${s.tool?.kind ?? 'none'}`);
  }
  assert.deepEqual(bad, []);
});

/** Change arrows against another patient that the slide's own words name as the comparison. */
const SAME_PATIENT_EXCEPT: Readonly<Record<string, string>> = {
  'same-gradient/up': 'the line names the first man ("against … in the first"): the talk compares four patients with one HVPG',
  'same-gradient/shunt': 'the talk compares four patients with one HVPG against the first man',
  'same-gradient/cost': 'the talk compares four patients with one HVPG against the first man',
};
test('change arrows compare one patient, the healthy reference, or a comparison the words name', () => {
  const bad: string[] = [];
  for (const d of decks) {
    const sl = d.slides as Slide[];
    const patient = (i: number): string | null => { for (let j = i; j >= 0; j--) if (sl[j]!.preset) return sl[j]!.preset!; return null; };
    sl.forEach((s, i) => {
      if (typeof s.delta !== 'string') return;
      const j = sl.findIndex((x) => x.id === s.delta);
      assert.ok(j >= 0, `${d.id}/${s.id}: delta ${s.delta} names no slide`);
      const a = patient(i), b = patient(j);
      if (a === b || b === 'healthy' || SAME_PATIENT_EXCEPT[`${d.id}/${s.id}`]) return;
      bad.push(`${d.id}/${s.id}: arrows against ${s.delta} (${b}) on ${a}`);
    });
  }
  assert.deepEqual(bad, []);
});

/** Slides that say no line, on his word: the line is gone and the picture is the slide. */
const NO_LINE: Readonly<Record<string, string>> = {
  'sites/ladders': 'his 17 Dec 2026 ruling (ed1cc8580): the two-line "Read each ladder..." sentence over the six graphs went ("a poor choice of words", "give all the graphs more room"); its point opens the notes and the question\'s answer carries the rest',
};
test('every slide has a line, but the ones he took it from', () => {
  const bad: string[] = [];
  for (const d of decks) for (const s of d.slides as Slide[]) if ((typeof s.line !== 'string' || !s.line.trim()) && !NO_LINE[`${d.id}/${s.id}`]) bad.push(`${d.id}/${s.id}`);
  assert.deepEqual(bad, []);
});

test('an LSM under 25 kPa is never CSPH on its own', () => {
  const bad: string[] = [];
  for (const d of decks) (d.slides as Slide[]).forEach((s, i) => {
    const lsm = fpOf(d.id, i)?.lsm;
    if (typeof lsm !== 'number' || lsm >= 24.95) return;
    for (const f of ['title', 'line']) for (const x of sentences(String(s[f] ?? ''))) {
      if (/\{lsm[}:@]/.test(x) && /CSPH/.test(x) && !/likely|indeterminate|not certain|rule|\bnot\b/i.test(x)) bad.push(`${d.id}/${s.id}.${f}: ${x}`);
    }
  });
  assert.deepEqual(bad, []);
});

test('the typed model numbers the review found stay out of the words', () => {
  const bad: string[] = [];
  const typed = [/about 44%/, /by about 13%/, /by about 19%/];
  for (const d of decks) for (const s of d.slides as Slide[]) for (const w of words(s)) for (const r of typed) if (r.test(w.text)) bad.push(`${d.id}/${w.at}: ${r}`);
  // (the say lines too: the speaker's "only about 44%" outlived the slide's own on the buffer-off slide, and the engine moved it to 45% on cc0898f)
  for (const d of decks) for (const [id, line] of Object.entries(SAY[d.id] ?? {})) for (const r of typed) if (r.test(line)) bad.push(`${d.id}/${id}.say: ${r}`);
  assert.deepEqual(bad, []);
});
