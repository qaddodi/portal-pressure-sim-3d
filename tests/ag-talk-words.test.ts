// The AG talks' words hold the rules the 3 Dec twelve-prong review found broken in them, on EVERY slide of every AG talk (albumin, ascites, Budd–Chiari, carvedilol,
// cause-treated, choose-treatment, circuit, circulation, day, doppler, encephalopathy, endoscopy, gastric varices), read as the page loads them (overlay laid on, facts filled in),
// with each slide's own baked state:
//   1. beside a stent (a TIPS or a DIPS in the slide's state) the gradient across it is the PSG in words too (owner F-17, carried to slide words by the review's ruling):
//      every {ppg} of that state is named PSG / portosystemic gradient, and no title says PPG;
//   2. word rules: "preemptive TIPS" (never "early TIPS"), Child–Pugh (never CTP or the hyphen), no VALDIG on screen, no "Baveno VIII Table 3" (Baveno VIII has none),
//      and the model has no renal function rather than "no kidneys" (the kidney talk shows its MAP and APP);
//   3. the HE index is a key tile only where the slide's words speak of HE: elsewhere the key is the number the line is about (owner Q3, option B: stiffness and HE);
//   4. an LSM of 20 to 25 kPa is never called CSPH by stiffness: "likely", or indeterminate (Baveno VIII 1.16 rules in at ≥25 kPa).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copiedDecks } from './helpers-deck-chain.ts';
import { ensureChartsBaked } from './baked-decks.ts';
import { bakedById } from '../src/ui/charts/baked/store.ts';
import { hvpgBesideStent } from '../src/engine/hv-flag.ts';
import { plainText, type Fp } from '../src/ui/text/tokens.ts';
import { AG_IDS } from '../src/decks/ag/index.ts';

ensureChartsBaked();

type S = Record<string, any>;   // eslint-disable-line @typescript-eslint/no-explicit-any
const WORDS = ['kicker', 'title', 'line', 'lineAhead', 'notes', 'ask', 'caseQ', 'caveat', 'vignette', 'question'] as const;
const textsOf = (s: S): [string, string][] => WORDS.flatMap((f) => {
  const v = s[f];
  return Array.isArray(v) ? v.filter((x) => typeof x === 'string').map((x, i): [string, string] => [`${f}[${i}]`, x]) : typeof v === 'string' ? [[f, v]] : [];
});

const decks = (await copiedDecks()).filter((d) => (AG_IDS as readonly string[]).includes(d.id));
const fpOf = (deckId: string, i: number): Fp | null => (bakedById(deckId)?.states[i]?.fp as Fp | undefined) ?? null;

test('every AG talk is read, with its baked states', () => {
  assert.equal(decks.length, AG_IDS.length);
  for (const d of decks) assert.ok(bakedById(d.id)?.states?.length, `${d.id} has no baked states`);
});

test('beside a stent the gradient is the PSG in words: every {ppg} of the stented state is named PSG, and no title says PPG', () => {
  const bad: string[] = [];
  let stented = 0;
  for (const d of decks) (d.slides as S[]).forEach((s, i) => {
    if (!hvpgBesideStent(fpOf(d.id, i))) return;
    stented++;
    if (/\bPPG\b|portal pressure gradient/i.test(String(s.title ?? ''))) bad.push(`${d.id}/${s.id} title: ${s.title}`);
    for (const [f, t] of textsOf(s)) {
      for (const m of t.matchAll(/\{ppg\}/g)) {
        const before = t.slice(0, m.index);
        const names = [...before.matchAll(/\bPSG\b|portosystemic gradient|\bPPG\b|portal pressure gradient/gi)];
        const last = names[names.length - 1]?.[0] ?? '';
        if (!/PSG|portosystemic/i.test(last)) bad.push(`${d.id}/${s.id} ${f}: "${before.slice(-70)}{ppg}" names it ${last || 'nothing'}`);
      }
    }
  });
  assert.ok(stented >= 8, `${stented} stented slides read`);
  assert.deepEqual(bad, []);
});

const BANNED: [RegExp, string][] = [
  [/\bearly TIPS\b/i, 'say "preemptive TIPS"'],
  [/\bpre-emptive\b/i, 'say "preemptive"'],
  [/\bCTP\b/, 'say Child–Pugh'],
  [/Child-Pugh/, 'Child–Pugh takes the en dash'],
  [/VALDIG/, 'Baveno VIII only on screen'],
  [/Table 3/, 'Baveno VIII has no Table 3: cite the statement'],
  [/no kidneys|model the kidneys/i, 'the model has no renal function; it has a MAP and an APP'],
];
test('the AG word rules: preemptive TIPS, Child–Pugh, no VALDIG, no Table 3, renal function', () => {
  const bad: string[] = [];
  for (const d of decks) for (const s of d.slides as S[]) for (const [f, t] of textsOf(s)) for (const [re, why] of BANNED) if (re.test(t)) bad.push(`${d.id}/${s.id} ${f}: ${why}`);
  assert.deepEqual(bad, []);
});

test('the HE index is a key tile only on a slide whose words speak of HE', () => {
  const bad: string[] = [];
  for (const d of decks) for (const s of d.slides as S[]) {
    if (!(s.key ?? []).includes('he')) continue;
    if (!/\bHE\b|encephalopathy/i.test(`${s.title} ${s.line}`)) bad.push(`${d.id}/${s.id}: keys the HE index, but its words are about something else`);
  }
  assert.deepEqual(bad, []);
});

test('an LSM of 20 to 25 kPa is never called CSPH by stiffness alone', () => {
  const bad: string[] = [];
  for (const d of decks) (d.slides as S[]).forEach((s, i) => {
    const fp = fpOf(d.id, i);
    for (const f of ['title', 'line'] as const) {
      const t = typeof s[f] === 'string' ? plainText(s[f], fp) : '';
      for (const sentence of t.split(/(?<=\.)\s+/)) {
        const lsm = [...sentence.matchAll(/LSM[^.]*?(\d+(?:\.\d)?) kPa/g)].map((m) => Number(m[1]));
        if (!lsm.some((v) => v >= 20 && v < 25)) continue;
        if (/\b(?:has|is in) CSPH\b|CSPH is (?:present|ruled in)|rules (?:in )?CSPH(?! in by)/.test(sentence) && !/likely|indeterminate|below/i.test(sentence)) {
          bad.push(`${d.id}/${s.id} ${f}: ${sentence}`);
        }
      }
    }
  });
  assert.deepEqual(bad, []);
});
