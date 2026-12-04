// The on-screen word rules (src/ui/debug/selfcheck/rules-wording.ts) over every card's words in every talk, in node. The self-check read a card's words on a screen, but no node test did
// for the talks' own fields, so three case vignettes said "could not" (Hyperdynamic 7, Sites, Two inflows) and only a headless walk found one (layout check, 4 Dec). Speaker notes and
// citations are left out: they quote the guidelines and their sources (British "centres", "red wale signs" as the source writes them).
import test from 'node:test';
import assert from 'node:assert/strict';
import { UI } from '../src/ui/strings.generated.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { WORDING } from '../src/ui/debug/selfcheck/rules-wording.ts';

const RULES = WORDING.filter((w) => !['wording-em-dash', 'wording-no-number', 'wording-open-token'].includes(w.id));
const SKIP = new Set(['notes', 'cite', 'id']);

test('every word a card of a talk shows keeps the word rules (could not, belly, centre, Pre-emptive, Child-Pugh with a hyphen, ...)', async () => {
  const decks = await Promise.all(UI.decks.map(async ({ id }) => (await loadBuiltin(id))!));
  const hits: string[] = [];
  const walk = (v: unknown, where: string): void => {
    if (typeof v === 'string') { for (const w of RULES) if (w.re.test(v)) hits.push(`${where} ${w.id}: "${v.slice(0, 70)}"`); return; }
    if (Array.isArray(v)) { v.forEach((x, i) => walk(x, `${where}.${i}`)); return; }
    if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!SKIP.has(k)) walk(x, `${where}.${k}`);
  };
  for (const d of decks) for (const s of d.slides) walk(s, `${d.id}/${s.id}`);
  assert.ok(decks.length >= 30, `${decks.length} talks read`);
  assert.deepEqual(hits, []);
});
