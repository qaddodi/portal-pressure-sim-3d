// The talks menu (Mohammad, 2 Dec 2026, option A): the 12 core talks first in teaching order with Sites second, then every other talk once under six headings; 40 talks since merges 9 and 10.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { presentTopics, CORE_TALKS, PLAYABLE } from '../src/ui/menu/library.ts';
import { UI } from '../src/ui/strings.generated.ts';
import { NW_IDS } from '../src/decks/nw/raw.ts';

test('the core path leads the menu in the ruled order', () => {
  const t = presentTopics();
  assert.deepEqual(t.map((x) => x.label), ['Core talks', 'How it works', 'Measuring', 'Vascular liver disease', 'Treatment', 'Special patients', 'Cases and trials']);
  assert.deepEqual(t[0]!.decks.map((d) => d.id), ['circulation', 'sites', 'hvpg', 'stiffness', 'varices', 'carvedilol', 'variceal-bleed', 'next-bleed', 'ascites', 'encephalopathy', 'tips-complete', 'recompensation']);
  assert.equal(CORE_TALKS.length, 12);
});
test('every talk that plays here is listed exactly once, none lost', () => {
  const all = presentTopics().flatMap((x) => x.decks.map((d) => d.id));
  assert.equal(new Set(all).size, all.length);
  const want = UI.topics.flatMap((x) => x.decks.map((d) => d.id)).filter((id) => id in PLAYABLE);
  assert.deepEqual([...all].sort(), [...want].sort());
  assert.equal(all.length, 40 + NW_IDS.length);   // (TIPS and shunts, and HVPG/PPG/EUS-PPG compared, folded into their talks, 2 Dec 2026; then the talks written in 3D, src/decks/nw/raw.ts, 11 Dec)
});
test('Who should get a TIPS sits under Cases and trials', () => {
  const cases = presentTopics().find((x) => x.label === 'Cases and trials')!;
  assert.ok(cases.decks.some((d) => d.id === 'tips-candidacy'));
});
test('the level words match the menu: core path Core, How it works Foundation, the rest Advanced (Mohammad, 2 Dec 2026)', async () => {
  const { loadBuiltin } = await import('../src/decks/registry.ts');
  for (const g of presentTopics()) for (const d of g.decks) {
    const want = g.topic === 'core' ? 'core' : g.topic === 'works' ? 'foundation' : 'advanced';
    assert.equal(d.level, want, `${d.id} in the menu`);
    assert.equal((await loadBuiltin(d.id))!.level, want, `${d.id} in its own deck (the notes print it)`);
  }
});
test('the four renamed talks (2 Dec 2026) carry their new titles in the menu and in the deck', async () => {
  const { loadBuiltin } = await import('../src/decks/registry.ts');
  // (Endoscopy renamed again on 11 Dec 2026: the deck review's rewrite, "What the scope sees", which Mohammad approved as "rebuild ... endoscopy ... I agree")
  const want: Record<string, string> = { endoscopy: 'What the scope sees', 'two-lesions': 'When the HVPG misleads', tipping: 'What tips compensated cirrhosis over', outflow: 'Congestion: SOS, the heart and the IVC' };
  const all = presentTopics().flatMap((g) => g.decks);
  for (const [id, t] of Object.entries(want)) { assert.equal(all.find((d) => d.id === id)!.title, t); assert.equal((await loadBuiltin(id))!.title, t); }
});
test('the two folded talks still open by their old ids, on their successors (merges 9 and 10, 2 Dec 2026)', async () => {
  const { talkId } = await import('../src/ui/deck/deck-of.ts');
  assert.equal(talkId('shunts'), 'tips-complete');
  assert.equal(talkId('gradients'), 'hvpg');
  assert.equal(talkId('tips-journey'), 'tips-complete');
});
