// The one card registry (unified cards plan step 1, owner 1 Dec 2026): every Tests pane and every gallery card is one row; the gallery reads it and is unchanged; the Tests card
// does not read it yet (owner, 1 Dec 2:38 PM: Tests stays as it is until he is happy with the cards).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { REGISTRY, entryOfPane, CARDS, CARD_IDS, SLIDE_KIND, cardsOf, GROUPS } from '../src/ui/widgets/catalogue-list.ts';
import { PANE_ORDER } from '../src/ui/tests/panes.ts';

const ROOT = new URL('..', import.meta.url).pathname;

test('every Tests pane and every gallery card maps to exactly one row', () => {
  const ids = REGISTRY.map((r) => r.id);
  assert.equal(new Set(ids).size, ids.length, 'one row a card');
  for (const p of PANE_ORDER) {
    const rows = REGISTRY.filter((r) => r.pane === p);
    assert.equal(rows.length, 1, `Tests pane ${p}: ${rows.map((r) => r.id).join(',') || 'no row'}`);
    assert.equal(entryOfPane(p)?.id, rows[0]!.id);
  }
  for (const r of REGISTRY) if (r.pane) assert.ok((PANE_ORDER as string[]).includes(r.pane), `${r.id}: ${r.pane} is a Tests pane`);
  for (const id of CARD_IDS) assert.equal(REGISTRY.filter((r) => r.id === id).length, 1, id);
  // a gallery card is a slide's instrument card: it has the kind a slide gives it; a row with no slide card is not in the gallery (Readouts)
  for (const r of REGISTRY) assert.equal(r.group === null, r.kind === null, `${r.id}: in the gallery exactly when a slide draws it`);
  assert.ok(!(CARD_IDS as readonly string[]).includes('readouts'));
});

test('the gallery reads the registry: 27 cards since rec 80 merged the cards that said the same (1 Dec 2026), rec 89 added Around the last procedure and rec 88 After a meal, names, groups, order and slide kinds', () => {
  // (was 34: 'profile ladder flows inflow lobule hvpg flowplane | stiffness spleen abdomen plane saag lumen stent doppler fibroscan endoscopy | treat whatif path zones scores ascites pvtocc
  // stopcarv holdcarv trials watch around | overtime trend thennow vitals fluid'. Rec 80: a, the stiffness bar and spleen stiffness are FibroScan; b, where the liver's blood comes from is the
  // blood card's back; c, the ladder stays on its slides; d, the five path cards are one Baveno VIII path card. The four merges take 8 cards.)
  const now = 'profile flows lobule hvpg flowplane | abdomen plane saag lumen stent doppler fibroscan endoscopy | treat whatif path zones scores trials watch around | overtime trend meal thennow vitals fluid';
  assert.equal(GROUPS.map((g) => cardsOf(g).join(' ')).join(' | '), now);
  assert.equal(CARDS.length, 27);
  assert.deepEqual(SLIDE_KIND, {
    profile: 'profile', flows: 'flows', lobule: 'lobule', overtime: 'trace', hvpg: 'hvpg',
    abdomen: 'abdomen', plane: 'plane', lumen: 'lumen', stent: 'stent', doppler: 'doppler', fibroscan: 'fibroscan', endoscopy: 'scope',
    path: 'path', zones: 'criteria', scores: 'scores', trials: 'trial', watch: 'watch', around: 'evgraph', treat: 'menu', whatif: 'curve',
    meal: 'flowtime', trend: 'trace', flowplane: 'plane', saag: 'saag', thennow: 'thennow', vitals: 'vitals', fluid: 'fluid',
  });
});

test('the Tests card does not read the registry (it stays as it is until the owner says so)', () => {
  const dir = `${ROOT}src/ui/tests/`;
  const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}${e.name}/`) : [`${d}${e.name}`]));
  for (const f of walk(dir)) if (/\.(ts|tsx)$/.test(f)) assert.ok(!readFileSync(f, 'utf8').includes('widgets/catalogue-list'), f);
  // and the registry takes only the pane's type from Tests: nothing of Tests is loaded with it
  assert.match(readFileSync(`${ROOT}src/ui/widgets/catalogue-list.ts`, 'utf8'), /^import type \{ PaneId \} from '\.\.\/tests\/panes\.ts';$/m);
});
