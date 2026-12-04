// One table says what each data card's picture prints and whether it names itself (src/ui/cards/picture-prints.ts; Mohammad, 4 Dec 2026: "no redundant headers and wasted space";
// "ALL CARDS get this"; docs/approved/card-headers.md). Every tool kind any slide of any talk names has an entry, so no card drifts; the header never repeats what the picture prints;
// a card whose picture names itself has no title row. Node only, every slide of every talk.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALL_TALKS } from './core-walk.ts';
import { loadSource } from '../src/decks/source.ts';
import { PICTURES, printsOf, namesItself } from '../src/ui/cards/picture-prints.ts';
import { headKeys } from '../src/ui/deck/from2d/card-tiles.js';
import { headClass, headKind } from '../src/ui/cards/head-class.ts';

type S = { id: string; tool?: { kind?: string; range?: string } & Record<string, unknown>; title?: string };
const every = async () => { const out: { key: string; s: S }[] = []; for (const id of ALL_TALKS) for (const s of (await loadSource(id)).slides as unknown as S[]) out.push({ key: `${id}/${s.id}`, s }); return out; };

test('every tool kind a slide names has an entry in the one table', async () => {
  const missing = new Set<string>();
  for (const { s } of await every()) if (s.tool?.kind && !PICTURES[s.tool.kind]) missing.add(s.tool.kind);
  assert.deepEqual([...missing], [], 'add the kind to PICTURES: what its picture prints and whether it names itself');
});

test('no header reading repeats what the picture prints, on any slide, phone or wide; a self-naming card has no title row', async () => {
  const bad: string[] = [];
  let off = 0;
  for (const { key, s } of await every()) {
    const pr = printsOf(s as never);
    for (const phone of [false, true]) for (const k of headKeys(s, phone) as string[]) if (pr.includes(k)) bad.push(`${key}: ${k}`);
    const kind = headKind(s.tool), cls = headClass(kind, 1);
    if (namesItself(kind)) { off++; assert.match(cls, /dt-off/, `${key}: ${kind} names itself, so its title leaves`); }
  }
  assert.deepEqual(bad, []);
  assert.ok(off > 150, `only ${off} self-naming cards`);
});

test('W1, W2: the criteria rows and the Doppler strip are the reading\'s one place', () => {
  assert.deepEqual(printsOf({ tool: { kind: 'doppler', vessel: 'PV_TRUNK' } }), ['pvVel']);
  assert.deepEqual(printsOf({ tool: { kind: 'doppler' } }), ['pvVel']);
  assert.deepEqual(printsOf({ tool: { kind: 'doppler', vessel: 'TIPS' } }), ['tipsVel']);
  assert.deepEqual(printsOf({ tool: { kind: 'doppler', probe: 'scope' } }), []);
  assert.deepEqual(printsOf({ tool: { kind: 'criteria', zones: 'lsm' } }), ['lsm', 'plt']);
  // (I-12, 4 Dec UI review: the FibroScan's liver bar says the platelets when the slide's tiles name them; the spleen bar and a slide with no bar do not)
  assert.deepEqual(printsOf({ tool: { kind: 'fibroscan' }, tiles: ['lsm', 'plt'] }), ['lsm', 'plt']);
  assert.deepEqual(printsOf({ tool: { kind: 'fibroscan', bar: false }, tiles: ['lsm', 'plt'] }), ['lsm']);
  assert.deepEqual(printsOf({ tool: { kind: 'fibroscan', organ: 'spleen' }, tiles: ['ssm', 'plt'] }), ['ssm']);
  for (const k of ['evgraph', 'curve', 'lumen', 'fibroscan', 'plane', 'flowtime', 'doppler', 'trace:beats']) assert.ok(namesItself(k), k);
});

test('W4: no data card opens with the slide\'s own title', async () => {
  const { cardTitle } = await import('../src/ui/talk/tool-title.ts');
  const norm = (x: string) => x.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const same: string[] = [];
  for (const { key, s } of await every()) {
    if (!s.tool || !s.title) continue;
    for (const small of [false, true]) if (norm(cardTitle(s as never, small)) === norm(s.title)) same.push(`${key}${small ? ' (short)' : ''}`);
  }
  assert.deepEqual([...new Set(same)], []);
});
