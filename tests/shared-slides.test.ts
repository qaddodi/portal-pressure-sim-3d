// Talk slides that teach the same thing are written once (card 17, Mohammad's pick A, 3 Dec: "repeated talk slides written once and shared, no wording change").
// A slide whose title, line and question equal another talk's slide must take them from src/decks/shared-slides.ts, so a fix to one reaches both (the two TIPS talks
// had already drifted apart, review 3 Dec H18). Each shared slide is read by two talks or more, and a talk still says its own kicker, notes and vignette.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as SHARED from '../src/decks/shared-slides.ts';
import { AG_IDS, loadAgDeck } from '../src/decks/ag/index.ts';
import { HP_IDS, loadHpDeck } from '../src/decks/hp/index.ts';
import { RW_IDS } from '../src/decks/rw/copied/index.ts';
import { loadSource } from '../src/decks/source.ts';
import { expandFactsIn } from '../src/clinical/expand.ts';

type S = { id: string; title?: string; line?: string; ask?: unknown };
const decks: { id: string; slides: S[] }[] = [];
for (const id of AG_IDS) decks.push({ id, slides: ((await loadAgDeck(id)) as { slides: S[] }).slides });
for (const id of HP_IDS) decks.push({ id, slides: ((await loadHpDeck(id)) as { slides: S[] }).slides });
for (const id of RW_IDS) decks.push({ id, slides: ((await loadSource(id)) as { slides: S[] }).slides });
const shared = Object.entries(SHARED).map(([name, s]) => ({ name, s: expandFactsIn(s as S) }));

const files: string[] = [];
const walk = (d: string): void => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (p.endsWith('.ts')) files.push(p); } };
walk('src/decks');

test('a slide two talks say alike, title, line and question, is one shared slide', () => {
  const groups = new Map<string, string[]>();
  for (const d of decks) for (const s of d.slides) {
    if (!s.title || !s.line) continue;
    const k = JSON.stringify([s.title, s.line, s.ask ?? null]);
    groups.set(k, [...(groups.get(k) ?? []), `${d.id}/${s.id}`]);
  }
  const copies = [...groups].filter(([, at]) => new Set(at.map((x) => x.split('/')[0])).size > 1);
  // (one folded pair since 286eba807, 11 Dec: the TIPS talks no longer share slides, tips-complete cut the three it held with tips-candidacy)
  assert.ok(copies.length >= 1, 'the folded pair is found');
  for (const [k, at] of copies) {
    const [title, line] = JSON.parse(k) as [string, string];
    assert.ok(shared.some(({ s }) => s.title === title && s.line === line), `${at.join(' and ')} say the same slide twice: write it once in src/decks/shared-slides.ts`);
  }
});

test('every shared slide is read by two talks or more, and leaves each talk its own id', () => {
  for (const { name, s } of shared) {
    const readers = files.filter((f) => !f.endsWith('shared-slides.ts') && new RegExp(`\\.\\.\\.${name}\\b`).test(readFileSync(f, 'utf8')));
    assert.ok(readers.length >= 2, `${name} is read by ${readers.length} file(s)`);
    assert.ok(!('id' in s), `${name} names no slide id`);
  }
});
