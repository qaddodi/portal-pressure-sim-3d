// A slide whose words say the varix has red wale marks shows them in the scope (capture 94f3447 S2, Pregnancy 6: "The varix now measures 6.1 mm, with red wale marks" under a lens of plain varices).
// The scope card draws the marks by the model's wall-stress rule unless the slide says `red`; a slide that claims them says `red: true`, and one that says there are none says `red: false`. Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UI } from '../src/ui/strings.generated.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { copiedOf } from '../src/decks/hp/deck.ts';

test('every scope slide that says its varix has red wale marks asks the scope to draw them', async () => {
  let scopes = 0;
  const bad: string[] = [];
  for (const { id } of UI.decks as readonly { id: string }[]) {
    await loadBuiltin(id);
    for (const s of (copiedOf(id)?.slides ?? []) as unknown as { id: string; line?: string; tool?: { kind?: string; red?: unknown } }[]) {
      if (s.tool?.kind !== 'scope') continue;
      scopes++;
      const says = String(s.line ?? '');
      if (/\bwith red wale marks\b/i.test(says) && s.tool.red !== true) bad.push(`${id}/${s.id}: says "with red wale marks", the scope is left to the model`);
      if (/\bno red wale marks\b|\bwithout red wale marks\b/i.test(says) && s.tool.red !== false) bad.push(`${id}/${s.id}: says there are none, the scope is left to the model`);
    }
  }
  // (7 since 11 Dec 2026: the Endoscopy rebuild keeps one insufflation slide, so two scope slides went)
  assert.ok(scopes >= 7, `scope slides read (${scopes})`);
  assert.deepEqual(bad, []);
});
