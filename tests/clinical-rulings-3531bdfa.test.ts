// The owner's clinical rulings C1 to C15 on the external review of capture 3531bdfa (27 Nov 2026) that are wording in a talk: every patch of CAPTURE_3531BDFA_CLINICAL is in the talk the app
// loads (a re-copy, or a later patch over the same field, may not undo a ruling), and the general rules those rulings state hold over every talk. Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSource } from '../src/decks/source.ts';
import { AG_IDS } from '../src/decks/ag/index.ts';
import { HP_IDS } from '../src/decks/hp/index.ts';
import { RW_IDS } from '../src/decks/rw/kit/index.ts';

const decks = new Map<string, Record<string, unknown>>();
const deckOf = async (id: string) => decks.get(id) ?? (decks.set(id, (await loadSource(id)) as unknown as Record<string, unknown>), decks.get(id)!);

test('C8 and C14: no talk\'s on-screen words carry the dropped phrases', async () => {
  let slides = 0;
  const all = JSON.stringify(await Promise.all([...AG_IDS, ...HP_IDS, ...RW_IDS].map(async (id) => {
    const d = { ...(await deckOf(id)) } as Record<string, unknown>;
    // (speaker notes are where the sources live; only what is on screen is read)
    d.slides = (d.slides as Record<string, unknown>[]).map(({ notes: _n, ...s }) => s);
    slides += (d.slides as unknown[]).length;
    return d;
  })));
  assert.ok(slides > 450, `${slides} slides read`);
  assert.doesNotMatch(all, /Bureau, Ann Intern Med 2021/, 'C14: a non-Baveno citation is for the notes');
  // (C8 said every 1 to 4 weeks; the owner reversed it on 11 Dec 2026, "Go with Baveno": every 2 to 4 weeks, as the Baveno VIII bleeding algorithm gives it)
  assert.doesNotMatch(all, /every 1 to 4 weeks|every 1–4 weeks/, 'banding is every 2 to 4 weeks until eradication (Baveno VIII Fig. 3)');
});
