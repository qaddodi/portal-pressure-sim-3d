// A reading taken at another slide ({ppg@narrow}) is put in the readings only for the slides a text of the deck names (decks/hp/link.ts `at`). The words a compare button brings were not looked at:
// "Dilated" on TIPS Doppler 10 printed "lowers the PSG from … to 5.9 mmHg" for good, and the capture's still check waited its whole 15 s on the "…" (13 Dec headless run, round 5).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { at } from '../src/decks/hp/link.ts';
import { loadBuiltin, builtinDecks, deckOrder } from '../src/decks/registry.ts';
import { tokensOf } from '../src/ui/text/tokens.ts';

test('every reading at another slide that a compare button\'s words print is a reading the deck puts in the readings', async () => {
  const lost: string[] = [];
  let judged = 0;
  for (const id of deckOrder()) await loadBuiltin(id);
  for (const d of builtinDecks()) {
    const named = new Set(at(d).map((n) => `${n.key}@${n.at}`));
    for (const s of d.slides) for (const o of s.controls?.compare?.opts ?? []) {
      for (const t of [o.line, o.title, o.kicker]) for (const { token } of tokensOf(t ?? '')) {
        if (token.kind === 'value' && token.at) judged++;
        if (token.kind === 'value' && token.at && !named.has(`${token.key}@${token.at}`)) lost.push(`${d.id}/${s.id}: ${o.label} {${token.key}@${token.at}}`);
      }
    }
  }
  assert.ok(judged > 0, `${judged} readings at another slide looked at`);
  assert.deepEqual(lost, []);
});
