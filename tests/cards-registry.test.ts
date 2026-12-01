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

test('the gallery reads the registry and is unchanged: the same 34 cards (30, then Then and now, SAAG and ascitic protein, Pressure and flow plane) (21, Watch a procedure, TIPS stent test, and of 1 Dec the plane, Child–Pugh and MELD, the Ascites and Portal vein clot paths Trend since you started, and the two Decide cards of recs 31 and 36; Decide by use, his pick 52), names, groups, order and slide kinds', () => {
  const was = 'profile ladder flows inflow lobule hvpg flowplane | stiffness spleen abdomen plane saag lumen stent doppler fibroscan endoscopy | treat whatif path zones scores ascites pvtocc stopcarv holdcarv trials watch around | overtime trend thennow vitals fluid';
  assert.equal(GROUPS.map((g) => cardsOf(g).join(' ')).join(' | '), was);
  assert.equal(CARDS.length, 34);
  assert.deepEqual(SLIDE_KIND, {
    profile: 'profile', ladder: 'ladder', flows: 'flows', inflow: 'flows', lobule: 'lobule', overtime: 'trace', hvpg: 'hvpg',
    stiffness: 'stiffness', spleen: 'stiffness', abdomen: 'abdomen', plane: 'plane', lumen: 'lumen', stent: 'stent', doppler: 'doppler', fibroscan: 'fibroscan', endoscopy: 'scope',
    path: 'path', stopcarv: 'path', holdcarv: 'path', ascites: 'path', pvtocc: 'path', zones: 'criteria', scores: 'scores', trials: 'trial', watch: 'watch', around: 'evgraph', treat: 'menu', whatif: 'curve',
    trend: 'trace', flowplane: 'plane', saag: 'saag', thennow: 'thennow', vitals: 'vitals', fluid: 'fluid',
  });
});

test('the Tests card does not read the registry (it stays as it is until the owner says so)', () => {
  const dir = `${ROOT}src/ui/tests/`;
  const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}${e.name}/`) : [`${d}${e.name}`]));
  for (const f of walk(dir)) if (/\.(ts|tsx)$/.test(f)) assert.ok(!readFileSync(f, 'utf8').includes('widgets/catalogue-list'), f);
  // and the registry takes only the pane's type from Tests: nothing of Tests is loaded with it
  assert.match(readFileSync(`${ROOT}src/ui/widgets/catalogue-list.ts`, 'utf8'), /^import type \{ PaneId \} from '\.\.\/tests\/panes\.ts';$/m);
});
