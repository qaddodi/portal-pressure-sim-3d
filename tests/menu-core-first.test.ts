// The talks menu (Mohammad, 2 Dec 2026, option A): the 12 core talks first in teaching order with Sites second, then every other talk once under six headings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { presentTopics, CORE_TALKS, PLAYABLE } from '../src/ui/menu/library.ts';
import { UI } from '../src/ui/strings.generated.ts';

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
  assert.equal(all.length, 42);
});
test('Who should get a TIPS sits under Cases and trials', () => {
  const cases = presentTopics().find((x) => x.label === 'Cases and trials')!;
  assert.ok(cases.decks.some((d) => d.id === 'tips-candidacy'));
});
