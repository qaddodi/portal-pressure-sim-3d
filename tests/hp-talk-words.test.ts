// The HP talks' words (12-prong review, 3 Dec 2026, builder 4: 04-slides F3/F4, 01-clinical F4/F8, 12-language F3/F5, and his card rulings Q7, Q9, Q10).
// Each rule is held on every slide of every HP talk and on their say lines, not on the one slide the review showed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { SAY } from '../src/decks/say/index.ts';
import { LEARNER } from '../src/decks/say/learner.ts';
import { factText } from '../src/clinical/facts.ts';

type Slide = Record<string, unknown> & { id: string; tiles?: string[]; key?: string[]; notes?: string; line?: string; title?: string; caveat?: string; ask?: string[]; caseQ?: string; tool?: { kind?: string } };
type Deck = { id: string; slides: Slide[]; objectives?: string[]; checks?: string[][]; summary?: string };

const dir = new URL('../src/decks/hp/data/', import.meta.url);
const decks: Deck[] = [];
for (const f of readdirSync(dir).filter((n) => n.endsWith('.ts')).sort()) decks.push(((await import(new URL(f, dir).href)) as { DECK: Deck }).DECK);

/** Every string a learner sees on screen: title, line, caveat, the question and its answer, the case, compare buttons' words, a criteria card's rows, table row titles; never the notes. */
function screen(v: unknown, key = ''): string[] {
  if (key === 'notes') return [];
  if (typeof v === 'string') return [v];
  if (Array.isArray(v)) return v.flatMap((x) => screen(x));
  if (v && typeof v === 'object') return Object.entries(v).flatMap(([k, x]) => screen(x, k));
  return [];
}
const sayOf = (d: string): string[] => Object.values(SAY[d] ?? {});

test('the twelve HP talks are all read', () => {
  assert.equal(decks.length, 12);
});

test('"preemptive TIPS" on every surface; the 2010 trial is named "early TIPS" once, in its notes (his Q11 of the language review, 3 Dec)', () => {
  const early = /\bearly (covered )?TIPS\b/i;
  for (const d of decks) {
    for (const t of [...screen({ ...d, slides: undefined }), ...d.slides.flatMap((s) => screen(s)), ...sayOf(d.id)]) assert.doesNotMatch(t, early, `${d.id}: "${t.slice(0, 80)}"`);
  }
  const named = decks.flatMap((d) => d.slides.filter((s) => early.test(s.notes ?? '')).map((s) => `${d.id}/${s.id}`));
  assert.deepEqual(named, ['landmark-trials/earlytips']);
});

test('no VALDIG on screen: Baveno VIII is the only guideline named there', () => {
  for (const d of decks) for (const s of d.slides) for (const t of screen(s)) assert.doesNotMatch(t, /VALDIG/, `${d.id}/${s.id}`);
});

test('a key names a number the slide shows: one of its tiles, or its instrument\'s own reading', () => {
  for (const d of decks) for (const s of d.slides) {
    // (an instrument card prints its own readings, which the card keeps out of the tiles: tests/data-card-no-repeats.test.ts)
    if (!s.key?.length || !Array.isArray(s.tiles) || s.tool) continue;
    for (const k of s.key) assert.ok(s.tiles.includes(k), `${d.id}/${s.id}: key ${k} is not one of its tiles ${s.tiles.join(', ')}`);
  }
});

test('an LSM under the rule-in cut-off never "has CSPH": 20 to 25 kPa with low platelets makes CSPH likely (Baveno VII 2.17)', () => {
  const said = [...decks.flatMap((d) => [...d.slides.flatMap((s) => screen(s)), ...sayOf(d.id)]), ...Object.values(SAY).flatMap((x) => Object.values(x))];
  for (const t of said) {
    assert.doesNotMatch(t, /CSPH by (LSM|liver stiffness)/i, t.slice(0, 100));
    assert.doesNotMatch(t, /liver stiffness (is )?still in the CSPH range/i, t.slice(0, 100));
  }
  assert.match(SAY.hvpg!.route!, /CSPH likely/);
});

test('a case question is answered on its own slide: prehepatic asks what the CT looks for, which its line says', () => {
  const s = decks.find((d) => d.id === 'prehepatic')!.slides.find((x) => x.id === 'clot')!;
  assert.doesNotMatch(s.caseQ!, /HVPG/, 'the HVPG is the answer of a later slide');
  assert.match(s.line!, /superior mesenteric vein/);
});

test('PSVD: the score slide teaches the Baveno VIII score its card draws, and the EGD answer applies the PSVD sparing rule (8.47)', () => {
  const n = decks.find((d) => d.id === 'ncph')!.slides;
  const score = n.find((s) => s.id === 'path-psvdscore')!, scope = n.find((s) => s.id === 'path-psvdscope')!;
  assert.doesNotMatch(score.title!, /not by a score/);
  assert.match(score.line!, /scores 3/);
  assert.match(scope.ask![1]!, /8\.47/);
  for (const s of n) for (const t of [...screen(s), s.notes ?? '']) assert.doesNotMatch(t, /incomplete septal cirrhosis/, `${s.id}: the lesion is incomplete septal fibrosis`);
});

test('the kidney talk stands on the blood pressure: a slide keys the MAP, the IAP or a kidney reading; when to hold carvedilol is Carvedilol\'s (his 21 talks, 23 Dec)', () => {
  const k = decks.find((d) => d.id === 'kidney')!;
  // (the kidney readings joined on 11 Dec: Mohammad took all seven kidney-tile slides, "Take all 7", and the talk's rebuild opens on two kidneys, so a slide may key the urine sodium or the renin)
  for (const s of k.slides) for (const key of s.key ?? []) assert.ok(['map', 'iap', 'asc', 'una', 'renin'].includes(key), `kidney/${s.id} keys ${key}`);
  const obj = k.objectives!.join(' ');
  assert.match(obj, /HRS-AKI/); assert.doesNotMatch(obj, /\bSBP\b/);
});

test('terlipressin for HRS-AKI: the US label\'s dose and its oxygen saturation warning come before Baveno VIII\'s infusion (his card of 25 Dec, "US label first")', () => {
  const kidney = decks.find((d) => d.id === 'kidney')!, terli = kidney.slides.find((s) => s.id === 'terli')!;
  const dose = factText('terlipressin.label.dose'), spo2 = factText('terlipressin.label.spo2');
  const texts: [string, string][] = [['card', terli.line!], ['notes', terli.notes!], ['closing answer', kidney.checks!.find(([q]) => /HRS-AKI/.test(q!))![1]!],
    ['printed line', LEARNER['kidney/terli']!.line!], ['say line', SAY.kidney!.terli!]];
  for (const [name, t] of texts) {
    const label = t.indexOf(dose), infusion = t.search(/infusion/);
    assert.ok(label >= 0 && (infusion < 0 || label < infusion), `${name}: the label dose (${dose}) leads`);
    if (name !== 'say line') assert.ok(t.includes(spo2), `${name}: not while the oxygen saturation is ${spo2}`);
  }
  for (const t of [terli.line!, terli.ask![1]!]) assert.ok(/boxed warning/.test(t) && t.includes(spo2), 'the card and its question name the boxed warning');
});

// (his "give both choices then", 23 Dec, replaces the 8 Dec "banding is usually preferred")
test('pregnancy: with red wale marks propranolol alone or banding in its place is reasonable, and the card says she responds well to propranolol', () => {
  const s = decks.find((d) => d.id === 'pregnancy')!.slides.find((x) => x.id === 'propranolol')!;
  assert.match(s.line!, /Propranolol alone or banding in its place is reasonable/); assert.match(s.caveat!, /responds well to propranolol, so the pressure falls/);
  assert.match(decks.find((d) => d.id === 'pregnancy')!.checks!.flat().join(' '), /either propranolol alone or band ligation in its place is reasonable in pregnancy/);
  for (const d of decks) for (const t of [...d.slides.flatMap((x) => screen(x)), ...screen(d.checks), ...sayOf(d.id)]) assert.doesNotMatch(t, /marks mark/, `${d.id}: "red wale marks mark"`);
});

test('a case that departs from practice says so on its card (his Q10)', () => {
  const at = (d: string, s: string) => decks.find((x) => x.id === d)!.slides.find((x) => x.id === s)!;
  for (const [d, s] of [['landmark-trials', 'transfusion-arms'], ['hvpg', 'route'], ['hyperdynamic', 'over']] as const) assert.ok(at(d, s).caveat, `${d}/${s} has its caveat`);
});

test('notes and say lines type no model number the card prints: next-bleed and hyperdynamic read their numbers from the slides', () => {
  const n = decks.find((d) => d.id === 'next-bleed')!.slides, h = decks.find((d) => d.id === 'hyperdynamic')!.slides;
  const nsbb = n.find((s) => s.id === 'nsbb')!.notes!, rel = n.find((s) => s.id === 'relation')!.notes!, resist = h.find((s) => s.id === 'resist')!.notes!;
  // (the two response rules' cut-offs, written ≥10% and ≥20% from their facts, are rules and not the fall the tile prints)
  assert.doesNotMatch(nsbb.replace(/≥\d+%/g, ''), /\d+%/, 'the response tile prints the fall');
  assert.doesNotMatch(rel, /17\.6|5\.0 mm/);
  assert.doesNotMatch(resist, /\d+ ÷ \d/);
  assert.match(n.find((s) => s.id === 'after')!.notes!, /2 to 5 days|vasoactive/i, 'octreotide runs its course, it is not stopped at control');
});
