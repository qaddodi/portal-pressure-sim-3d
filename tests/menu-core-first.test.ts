// The talks menu leads with the 12 core talks, in order, and lists every other talk once under "More talks" (Mohammad, 28 Nov 2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { presentTopics, CORE_TALKS, PLAYABLE } from '../src/ui/menu/library.ts';
import { UI } from '../src/ui/strings.generated.ts';

test('core talks lead the menu in the ruled order', () => {
  const t = presentTopics();
  assert.deepEqual(t.map((x) => x.label), ['Core talks', 'More talks']);
  assert.deepEqual(t[0]!.decks.map((d) => d.id), ['circulation', 'hvpg', 'stiffness', 'varices', 'carvedilol', 'variceal-bleed', 'next-bleed', 'tips-candidacy', 'tips-complete', 'ascites', 'encephalopathy', 'recompensation']);
  assert.equal(CORE_TALKS.length, 12);
});
test('the other talks keep the 2D order under More talks, none lost, none twice', () => {
  const t = presentTopics();
  const more = t[1]!.decks.map((d) => d.id);
  const all = t.flatMap((x) => x.decks.map((d) => d.id));
  assert.equal(new Set(all).size, all.length);
  const want = UI.topics.flatMap((x) => x.decks.map((d) => d.id)).filter((id) => id in PLAYABLE && !CORE_TALKS.includes(id));
  assert.deepEqual(more, want);
  assert.equal(more.length, 30);
});
