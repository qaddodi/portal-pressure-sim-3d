// The Help sheet's own sentences name controls by hand, so each one is checked against the table that places the control (3 Dec 2026: "Chevrons (Blood menu)", a smoke
// the figure never draws, and a main-menu name that left out Histories all read true and were wrong).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UI } from '../src/ui/strings.generated.ts';

const help = [UI.guide.lede, ...UI.guide.entries.flatMap((e: { title: string; text: string }) => [e.title, e.text]), ...UI.guide.reading].join('\n');

test('Help names the Settings row that sets the flow arrows, and not the retired Blood menu or a smoke the figure does not draw', () => {
  assert.ok(UI.menus.flow.every((r: { menu: string; section: string }) => r.menu === 'Settings' && r.section === 'Flow arrows'), 'the flow arrows live in Settings');
  assert.match(help, /Flow arrows \(Settings\)/);
  for (const gone of [/Blood menu/, /\bSmoke\b/, /Chevrons \(/]) assert.doesNotMatch(help, gone);
});

test('Help says where the changes are listed, and the chart tab it names is the one the chart has', async () => {
  const { BT } = await import('../src/ui/bigtime/words.ts');
  assert.match(help, new RegExp(`Chart’s ${BT.story}`));
});

test('the main menu button is named for everything it opens, Histories included', () => {
  const t = UI.topbar.find((x: { id: string }) => x.id === 'btnMenu')!;
  for (const w of [t.label, t.title]) assert.match(w!, /histories/i);
});

test('Help starts in plain words and says "tap or click", so it is true on a phone too', () => {
  assert.doesNotMatch(help, /lumped-parameter|perceptually uniform/);
  assert.doesNotMatch(help, /\bClick any\b/);
});
