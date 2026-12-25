// new-feature: src/ui/deck/notes-pages.ts
// The hard blank gate on real pages: holes recorded from browser renders (scripts/notes-real-blank.mjs), good only for the golden plan they were measured at (docs/notes-layout-handoff.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { TALKS } from './notes-model-dom.ts';
import { goldenFile, planHash } from './notes-golden-plan.ts';

interface Hole { page: number; x: number; y: number; w: number; h: number; kind: 'hole' | 'balance' | 'cover' }
interface Measured { plan: string; pages: number; holes: number; largestMm2: number; list: Hole[] }
const read = <T>(p: string): T => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8')) as T;
const real = read<{ talks: Record<string, Measured> }>('./fixtures/notes-real-blank.json').talks;
const ceiling = read<{ talks: Record<string, { holes: number; largestMm2: number }> }>('./notes-hole-ceiling.json').talks;
const MEASURE = 'node scripts/notes-proof.mjs <talk> --devices letter --out <dir>/ then node scripts/notes-real-blank.mjs <dir>/report.json';

test('every talk has a real-render record measured at its current golden layout plan', () => {
  const f = TALKS.flatMap((id) => {
    const r = real[id];
    if (!r) return [`${id}: never measured on a real page (${MEASURE})`];
    if (!existsSync(goldenFile(id))) return [`${id}: no golden plan`];
    return r.plan === planHash(readFileSync(goldenFile(id), 'utf8')) ? [] : [`${id}: its layout plan changed since the real pages were measured (${MEASURE})`];
  });
  assert.deepEqual([...f, ...Object.keys(real).filter((id) => !TALKS.includes(id)).map((id) => `${id}: a record for a talk that is gone`)], []);
});

test('the hard blank gate: no talk has more holes on its real Letter pages, or a larger one, than its ceiling (tests/notes-hole-ceiling.json, a frozen file that only goes down)', () => {
  const f = Object.entries(real).flatMap(([id, r]) => {
    const c = ceiling[id] ?? { holes: 0, largestMm2: 0 }, mine = r.list.filter((h) => h.kind === 'hole');
    const words = mine.slice(0, 6).map((h) => `p${h.page} ${h.w} x ${h.h} mm at (${h.x}, ${h.y})`).join('; ');
    return r.holes > c.holes || r.largestMm2 > c.largestMm2 ? [`${id}: ${r.holes} holes, the largest ${r.largestMm2} mm2 (ceiling ${c.holes}, ${c.largestMm2}): ${words}`] : [];
  });
  assert.deepEqual(f, [], `${f.length} talks over their ceiling`);
});

test('the record counts what its list holds', () => {
  const f = Object.entries(real).filter(([, r]) => r.holes !== r.list.filter((h) => h.kind === 'hole').length).map(([id]) => `${id}: holes does not match its list`);
  assert.deepEqual(f, []);
});
