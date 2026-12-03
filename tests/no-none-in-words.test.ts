// A slide's words never print "None", "null", "undefined" or "NaN" where a number belongs (Gastric varices 12 read "obliterated, now None").
// Every {reading} of every deck is filled in from every recorded fingerprint, a varix under the engine's floor included.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { SOURCE_IDS, loadSource } from '../src/decks/source.ts';
import { tokensOf, valueText, plainText, type Fp } from '../src/ui/text/tokens.ts';

const BAD = /\b(None|null|undefined|NaN)\b|\[object/;
const strings = (o: unknown, out: string[] = []): string[] => {
  if (typeof o === 'string') out.push(o);
  else if (Array.isArray(o)) for (const x of o) strings(x, out);
  else if (o && typeof o === 'object') for (const x of Object.values(o)) strings(x, out);
  return out;
};

const fps: Fp[] = [];
for (const f of readdirSync(new URL('./fixtures', import.meta.url)).filter((n) => /numbers.*\.json$/.test(n))) {
  const j = JSON.parse(readFileSync(new URL(`./fixtures/${f}`, import.meta.url), 'utf8'));
  for (const d of Object.values(j.decks ?? {}) as { slides?: { fp?: Fp }[] }[]) for (const s of d.slides ?? []) if (s.fp) fps.push(s.fp);
}
// (a varix at the floor, a missing reading, a not-a-number: the states that made a word where a number belongs)
for (const v of [0, 2, 2.4, 2.5, null, undefined, NaN]) fps.push({ varix: v as number, gv: v as number });

test('no reading in any deck\'s words, filled from any recorded state, prints None, null, undefined or NaN', async () => {
  const bodies = new Set<string>();
  const where = new Map<string, string>();
  for (const id of SOURCE_IDS) {
    const deck = await loadSource(id, false);
    for (const t of strings(deck)) for (const { raw } of tokensOf(t)) { bodies.add(raw); if (!where.has(raw)) where.set(raw, `${id}: ${t.slice(0, 90)}`); }
  }
  let n = 0;
  for (const raw of bodies) for (const fp of fps) {
    const out = plainText(raw, fp);
    assert.ok(!BAD.test(out), `${raw} -> "${out}" (${where.get(raw)})`);
    n++;
  }
  assert.ok(bodies.size > 20 && n > 1000, `${bodies.size} readings, ${n} fillings checked`);
});

test('a varix under the floor reads "under 2.5 mm" in words, never "None"', () => {
  assert.equal(valueText('gv', { gv: 2 }), 'under 2.5 mm');
  assert.equal(plainText('now {gv}.', { gv: 2 }), 'now under 2.5 mm.');
  assert.ok(tokensOf('{gv}').length === 1);
});
