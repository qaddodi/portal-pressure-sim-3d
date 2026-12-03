// A slide's data card never says a number twice (Mohammad, 3 Dec 2026, Sites and causes 7/14: the Gut to Heart card's header row read "PPG 12.4  HVPG 10.2" over a chart whose brackets
// already print HVPG 10.2 and PPG 12.4: "redundant and makes the card crammed for no good reason"). One rule for every talk: a reading the instrument prints as a number of its own is not also
// a header reading of the same card, a card lists a reading once, and the Gut to Heart chart's brackets are exactly the readings `shownBy` says it prints.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SOURCE_IDS, loadSource } from '../src/decks/source.ts';
import { headKeys, shownBy, tileKeys } from '../src/ui/deck/from2d/card-tiles.js';
import { spansOf, AT_FP } from '../src/ui/charts/profile/layout.generated.js';

type Slide = { id: string; tool?: { kind?: string; spans?: string[] }; tiles?: string[]; data?: unknown };
const every = async (): Promise<{ key: string; s: Slide }[]> => {
  const out: { key: string; s: Slide }[] = [];
  for (const id of SOURCE_IDS) for (const s of (await loadSource(id)).slides as unknown as Slide[]) out.push({ key: `${id}/${s.id}`, s });
  return out;
};

test('the readings a Gut to Heart card says it prints are the brackets and stations its chart draws, for every spans a slide can ask for', () => {
  for (const spans of [undefined, [], ['hvpg'], ['ppg'], ['hvpg', 'ppg'], ['hvpg', 'eus', 'ppg'], ['eus'], ['nonsense']] as (string[] | undefined)[]) {
    const drawn = (spansOf(spans) as readonly (readonly string[])[]).map(([k]) => k!).sort();
    const stations = Object.values(AT_FP as Record<string, string>);
    assert.deepEqual([...shownBy({ tool: { kind: 'profile', spans } }) as string[]].sort(), [...drawn, ...stations].sort(), `spans ${JSON.stringify(spans)}`);
  }
});

test('no talk\'s data card repeats a reading: the header never says what its chart prints, and says nothing twice', async () => {
  const bad: string[] = [];
  for (const { key, s } of await every()) {
    for (const phone of [false, true]) {
      const head = headKeys(s, phone) as string[], tiles = tileKeys(s, phone) as string[], printed = shownBy(s) as string[];
      for (const k of head) if (printed.includes(k)) bad.push(`${key}: ${k} is in the header and printed by its ${s.tool?.kind}`);
      if (new Set(head).size !== head.length) bad.push(`${key}: the header says a reading twice (${head})`);
      if (new Set(tiles).size !== tiles.length) bad.push(`${key}: a tile twice (${tiles})`);
    }
  }
  assert.deepEqual(bad, []);
});

test('the Sites and causes cards (HVPG and PPG brackets on the chart) have no HVPG or PPG in their header row, on a phone too', async () => {
  const sites = (await every()).filter((x) => x.key.startsWith('sites/') && x.s.tool?.kind === 'profile');
  assert.ok(sites.length >= 8);
  for (const { key, s } of sites) for (const phone of [false, true]) {
    const head = headKeys(s, phone) as string[];
    assert.ok(!head.includes('hvpg') && !head.includes('ppg'), `${key}: ${head}`);
  }
});

test('the talk-long Trace and the HVPG tracing leave the HVPG out of their header row; the beat-by-beat record keeps its readings', async () => {
  for (const { key, s } of await every()) {
    const k = s.tool?.kind, head = headKeys(s, false) as string[];
    if (k === 'hvpg' || (k === 'trace' && (s.tool as { range?: string }).range !== 'beats')) assert.ok(!head.includes('hvpg'), `${key}: ${head}`);
  }
  assert.deepEqual(shownBy({ tool: { kind: 'trace', range: 'beats' } }), []);
});
