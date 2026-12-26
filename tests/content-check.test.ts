// new-feature: scripts/content-check.mjs
// The content check finds each fault it names in a talk that has it, and says nothing of a talk that does not.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { judge, REPORT_ONLY } from '../scripts/content-check.mjs';

const helpers = {
  sameAsk: (a: string[], b: string[]) => a[0] === b[0], sameQuestion: (a: string, b: string) => a === b,
  sectionOf: (d: { sections?: [string, string[]][] }, s: { id: string }) => d.sections?.find(([, ids]) => ids.includes(s.id))?.[0] ?? null,
  textbookDeck: (d: unknown) => d, hasPrint: () => false, readings: () => null as null | Record<string, number>,
};
const slide = (id: string, more: object = {}) => ({ id, kicker: 'K', title: 't', line: '', ...more });
const deck = (id: string, slides: object[], more: object = {}) => ({ id, minutes: 10, slides, checks: [], ...more });
const found = (decks: unknown[], h: object = helpers) => judge(decks, h as typeof helpers).map((f: { cls: string; key: string }) => f.key);

test('a section that is no slide\'s label and a slide in no section are listed and never fail', () => {
  const d = deck('a', [slide('s1'), slide('s2')], { sections: [['Elsewhere', ['s1']]] });
  assert.deepEqual(found([d]), ['section|a|Elsewhere', 'section|a|slide s2']);
  assert.ok(REPORT_ONLY.has('section'));
});

test('a closing question a slide already asked, and a patient two talks share', () => {
  const v = 'A 58-year-old man with alcohol-associated cirrhosis has ascites.';
  const a = deck('a', [slide('s1', { vignette: v, ask: ['Why?', 'Because.'] })], { checks: [['Why?', 'Because.']] });
  const b = deck('b', [slide('s1', { vignette: v })]);
  assert.deepEqual(found([a, b]), ['repeat|a|Why?', 'patient|a|58 man alcohol|b']);
});

test('a printed block that drops what the card names, and more slides than the minutes hold', () => {
  const s = slide('s1', { line: 'Give albumin.' });
  const printed = { ...helpers, hasPrint: () => true, textbookDeck: (d: { slides: object[] }) => ({ ...d, slides: d.slides.map((x) => ({ ...x, line: 'Give it.' })) }) };
  assert.deepEqual(found([deck('a', [s])], printed), ['drops|a|s1 albumin']);
  assert.deepEqual(found([deck('a', [slide('s1', { line: 'Up 15% on {pv} and 4%.' })])], printed), ['drops|a|s1 15%', 'drops|a|s1 4%']);
  assert.deepEqual(found([deck('a', Array.from({ length: 16 }, (_, i) => slide(`s${i}`)))]), ['minutes|a|minutes']);
});

test('a patient called tachycardic or in shock must read so', () => {
  const s = slide('s1', { question: 'He is tachycardic. He is transfused for shock.' });
  const at = (r: Record<string, number>) => ({ ...helpers, readings: () => r });
  assert.deepEqual(found([deck('a', [s])], at({ hr: 94, sbp: 99, map: 77 })), ['vitals|a|s1 tachycardic', 'vitals|a|s1 in shock']);
  assert.deepEqual(found([deck('a', [s])], at({ hr: 120, sbp: 80, map: 60 })), []);
});
