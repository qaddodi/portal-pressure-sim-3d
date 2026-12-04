import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AG_IDS, loadAgDeck } from '../src/decks/ag/index.ts';
import { HP_IDS, loadHpDeck } from '../src/decks/hp/index.ts';
import { RW_IDS, RW_LOADERS } from '../src/decks/rw/copied/index.ts';
import { HVPG_COPIED } from '../src/decks/hvpg.copied.ts';
import { loadSource } from '../src/decks/source.ts';
import { PTIPS } from '../src/clinical/source.ts';

// Project rule: Baveno VIII is the only guideline the talks name on screen. Where it is silent (doses, red wale marks, recanalization rates), the claim stays and its
// source is named in the speaker notes only (scripts/source-edits.mjs, run by every deck generator). Every string of a talk is on screen (title, line, cite, ask, sides,
// checks, objectives, tool words) except the one field `notes`.
const OTHER = /\b(AASLD|EASL|WSACS|ESGE|ESPEN|ACG|AGA|ASGE|ISTH|ACCP|KDIGO|APASL|ACOG|CIRSE|International Ascites Club|Baveno (?:IV|V|VI|VII))\b/;

const DECKS: { id: string; deck: unknown }[] = [{ id: 'hvpg', deck: HVPG_COPIED }];
for (const id of AG_IDS) DECKS.push({ id, deck: await loadAgDeck(id) });
for (const id of HP_IDS) DECKS.push({ id, deck: await loadHpDeck(id) });
for (const id of RW_IDS) DECKS.push({ id, deck: await loadSource(id) });

function walk(v: unknown, at: string, out: { at: string; text: string }[], notes: { at: string; text: string }[]): void {
  if (typeof v === 'string') { out.push({ at, text: v }); return; }
  if (Array.isArray(v)) { v.forEach((x, i) => walk(x, `${at}[${i}]`, out, notes)); return; }
  if (v && typeof v === 'object') {
    for (const [k, x] of Object.entries(v)) {
      if (k === 'notes' && typeof x === 'string') notes.push({ at: `${at}.notes`, text: x });
      else walk(x, `${at}.${k}`, out, notes);
    }
  }
}

test('no talk names a guideline other than Baveno VIII on screen (speaker notes may)', () => {
  assert.ok(DECKS.length >= 41, `talks (${DECKS.length})`);   // (the 40 talks and the HVPG slice's own copy, since 2 Dec)
  const bad: string[] = [];
  for (const { id, deck } of DECKS) {
    const on: { at: string; text: string }[] = []; walk(deck, id, on, []);
    for (const { at, text } of on) if (OTHER.test(text)) bad.push(`${at}: ${text.slice(0, 120)}`);
  }
  assert.deepEqual(bad, []);
});

test('the sources moved to the notes: the speaker notes still name AASLD, EASL and WSACS where the slides lean on them', () => {
  const notes: { at: string; text: string }[] = [];
  for (const { id, deck } of DECKS) walk(deck, id, [], notes);
  const all = notes.map((n) => n.text).join('\n');
  for (const name of ['AASLD 2024', 'AASLD 2021', 'EASL 2025', 'WSACS']) assert.ok(all.includes(name), `${name} is named in a note`);
  const of = (deck: string, slide: string) => notes.find((n) => n.at.startsWith(`${deck}.slides[`) && n.at.endsWith('.notes') && DECKS.find((d) => d.id === deck) && (DECKS.find((d) => d.id === deck)!.deck as { slides: { id: string; notes: string }[] }).slides.find((s) => s.id === slide)?.notes === n.text)?.text ?? '';
  assert.match(of('stiffness', 'aasld'), /rule of five/);
  assert.match(of('prehepatic', 'anticoag-lumen'), /EASL 2025/);
  assert.match(of('albumin', 'terli'), /AASLD 2021/);
});

test('the two stiffness slides that set AASLD against Baveno VIII are Baveno VIII alone', () => {
  const st = (DECKS.find((d) => d.id === 'stiffness')!.deck as { slides: { id: string; line: string; tool?: { of?: string }; sides?: { who: string }[] }[] }).slides;
  const a = st.find((s) => s.id === 'aasld')!, c = st.find((s) => s.id === 'a3')!;
  assert.equal(a.tool?.of, 'first-visit');
  assert.ok(a.line.includes('Baveno VIII'));
  // (4 Dec 2026, his "abbreviated a lot more": one short Baveno VIII line a column, no column named for another guideline; tests/teach-card-room.test.ts)
  assert.deepEqual(c.sides!.map((s) => s.who), ['Rules CSPH in', 'Otherwise']);
  assert.ok(!c.sides!.some((s) => /AASLD|EASL/.test(s.who)));
});

// Owner ruling C6 (27 Nov 2026) made the pre-emptive TIPS criterion ">20 mmHg" on the advice of an earlier external review. It was reversed on 2 Dec 2026 (review finding F-14): Baveno VIII
// statement 5.31 reads "HVPG ≥20 mmHg at the time of AVB" (">20" was Baveno VI/VII's wording). The wording, its source and the check now live in src/clinical/source.ts and
// tests/clinical-source.test.ts; this file keeps only the rule that the criterion is written the way the source writes it in the teaching decks.
test('preemptive TIPS HVPG threshold is written ≥20 mmHg in the teaching decks (Baveno VIII 5.31, src/clinical/source.ts)', () => {
  for (const { id, deck } of DECKS) {
    const on: { at: string; text: string }[] = []; walk(deck, id, on, []);
    for (const { at, text } of on) assert.doesNotMatch(text, /HVPG (?:of )?(?:>|more than|above|over)\s?20 mmHg/, `${at}`);
  }
  const t = JSON.stringify(DECKS.find((d) => d.id === 'choose-treatment')!.deck);
  assert.match(t, new RegExp(`${PTIPS.phrase}`));
});

// The same rule for the app's own words: About, the menu's thresholds line, the tile help, the chart gallery and the flowcharts. About's reference list keeps its
// citations (a journal citation is not guidance), so a string there may name another society only when it is written as a citation.
import { ABOUT, PRIVACY } from '../src/ui/shell/about.copied.ts';
import { UI } from '../src/ui/strings.generated.ts';
import { CATALOG } from '../src/ui/charts/gallery/catalog.generated.ts';
import { ALGOS } from '../src/ui/charts/path/path-data.generated.js';
import { TILE } from '../src/ui/deck/from2d/table-marks.js';
import { LESION } from '../src/engine/hales/portal/inverse-families.js';

const CITATION = /\b(Hepatology|J Hepatol)\b[^.]*\b20\d\d\s*[;,]/;

test('About, the menu strings, the tile help and the engine words name no guideline but Baveno VIII (reference-list citations excepted)', () => {
  const bad: string[] = [];
  for (const [name, root] of [['about', ABOUT], ['privacy', PRIVACY], ['ui', UI], ['tile', TILE], ['lesions', LESION]] as const) {
    const on: { at: string; text: string }[] = []; walk(root, name, on, []);
    for (const { at, text } of on) if (OTHER.test(text) && !(name === 'about' && CITATION.test(text))) bad.push(`${at}: ${text.slice(0, 120)}`);
  }
  assert.deepEqual(bad, []);
});

test('the chart gallery and the flowcharts carry no AASLD chart: Baveno VIII is the only guideline drawn', () => {
  assert.deepEqual(CATALOG.filter((e) => /aasld/i.test(JSON.stringify(e))).map((e) => e.id), []);
  assert.ok(!('aasld' in (ALGOS as Record<string, unknown>)), 'no aasld flowchart');
});

test('speaker notes never cite an older Baveno report, never speak of a "guideline file", and never repeat a sentence (production review 28 Nov, P-22, P-24, P-28)', () => {
  const notes: { at: string; text: string }[] = [];
  for (const { id, deck } of DECKS) walk(deck, id, [], notes);
  const bad: string[] = [];
  for (const { at, text } of notes) {
    if (/Baveno (?:IV|V|VI|VII)\b/.test(text)) bad.push(`${at}: older Baveno`);
    if (/guideline files?\b/i.test(text)) bad.push(`${at}: guideline file`);
    const seen = new Set<string>();
    for (const s of text.split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter((x) => x.length > 40)) { if (seen.has(s)) bad.push(`${at}: repeats "${s.slice(0, 60)}"`); seen.add(s); }
  }
  assert.deepEqual(bad, []);
});

test('no note carries an author instruction or an unconfirmed dose (production review 28 Nov, P-23)', () => {
  const notes: { at: string; text: string }[] = [];
  for (const { id, deck } of DECKS) walk(deck, id, [], notes);
  const bad = notes.filter((n) => /check it against the source|not confirmed here|40 to 50 g a day/.test(n.text)).map((n) => n.at);
  assert.deepEqual(bad, []);
});
