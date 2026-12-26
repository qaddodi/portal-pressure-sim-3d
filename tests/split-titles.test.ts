// A slide cut into parts says each part under a title that fits its words (owner, 3 Dec 2026, C6; learner-language review item 5): no part is a lone short sentence under the title of the one before it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPLIT_PAGES, SPLIT_TITLES } from '../src/decks/overlay.ts';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';

const DECKS = (await Promise.all([...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])].map(async (id) => ({ ...(await loadBuiltin(id))!, id })))) as unknown as { id: string; slides: { id: string; title?: string; line?: unknown }[] }[];

const words = (s: string) => s.replace(/\{[^}]*\}/g, 'N').split(/\s+/).filter(Boolean).length;

test('every title override names a part that exists', () => {
  const have = new Set(DECKS.flatMap((d) => d.slides.map((s) => `${d.id}/${s.id}`)));
  for (const k of Object.keys(SPLIT_TITLES)) assert.ok(have.has(k), `${k} is not a slide`);
});

test('a part with the same title as the slide before it has a line of its own of 10 words or more, or its rows', () => {
  const bad: string[] = [];
  for (const d of DECKS) d.slides.forEach((s, i) => {
    const prev = d.slides[i - 1];
    if (!prev || prev.title !== s.title || SPLIT_TITLES[`${d.id}/${s.id}`]) return;
    const base = s.id.replace(/-\d+$/, '');
    if (SPLIT_PAGES[`${d.id}/${base}`] == null) return;
    if (typeof s.line === 'string' && words(s.line) < 10) bad.push(`${d.id}/${s.id}: "${s.line}"`);
  });
  assert.deepEqual(bad, []);
});

// (3 Dec review: 04-slides F2, 12-language F4) every part of a cut slide, in every talk, says its own thing under its own title, opens as a sentence of its own and asks once
const PARTS = DECKS.flatMap((d) => d.slides.flatMap((s, i) => {
  const base = s.id.replace(/-\d+$/, '');
  const n = SPLIT_PAGES[`${d.id}/${base}`];
  return n == null || (base === s.id && SPLIT_PAGES[`${d.id}/${s.id}`] == null) ? [] : [{ d, s, i, base, last: s.id === (n > 1 ? `${base}-${n}` : base) }];
}));
const ANAPHOR = /^(then|finding them|the other|this|these|that|those|it|its|they|them|there|such|so)\b/i;

test('the walk sees every cut slide', () => {
  assert.ok(PARTS.length > 30, `${PARTS.length} parts of cut slides`);
  assert.equal(PARTS.length, Object.values(SPLIT_PAGES).reduce((a, n) => a + n, 0));
});

test('every later part has a title of its own, not the title of the part before it', () => {
  const bad = PARTS.filter(({ d, s, i, base }) => s.id !== base && d.slides[i - 1]?.title === s.title).map(({ d, s }) => `${d.id}/${s.id}: "${s.title}"`);
  assert.deepEqual(bad, []);
});

test('no part opens on a word that points back at the part before it', () => {
  const bad = PARTS.filter(({ s }) => typeof s.line === 'string' && ANAPHOR.test(s.line.trim())).map(({ d, s }) => `${d.id}/${s.id}: "${s.line}"`);
  assert.deepEqual(bad, []);
});

test('no part is a fragment: every part line of a cut slide that is not a table has 8 words or more', () => {
  const bad = PARTS.filter(({ s }) => typeof s.line === 'string' && words(s.line) < 8).map(({ d, s }) => `${d.id}/${s.id}: "${s.line}"`);
  assert.deepEqual(bad, []);
});

test('the question for the room is asked once, on the last part', () => {
  const bad = PARTS.filter(({ s, last }) => !!(s as { ask?: unknown }).ask !== last).map(({ d, s }) => `${d.id}/${s.id}`);
  assert.deepEqual(bad, []);
});

test('Kidney keeps the norepinephrine caveat in the terlipressin slide notes, not on a slide of its own', () => {
  const k = DECKS.find((d) => d.id === 'kidney')!;
  const t = k.slides.find((s) => s.id === 'terli')!;
  assert.match(String((t as { notes?: unknown }).notes), /Norepinephrine is not modeled/);
  assert.equal(k.slides.some((s) => s.id === 'terli-2'), false);
});
