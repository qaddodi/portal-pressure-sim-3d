// A figure for a block with few words (a "half" plate, notes-wrap.ts HALF_W_SHARE) is half the page wide at the sheet's own size or smaller, but a sheet that has the room is laid with it larger:
// the larger versions (scale over 1) take the full figure width, so the blank under a half figure is filled and the words take over beside it (owner, 16 Dec, Doppler p9: "make this figure
// huge so the blank space below fills and text takes over on the right"). The rule is judged as the share every version of TRIES gives each kind of plate; the printed result (Doppler p9, iPhone
// sheet: 17% blank to 11%) was measured with a browser, the model's layout does not reproduce that page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plateShare, TRIES } from '../src/ui/deck/notes-pages.ts';
import { FIG_W_SHARE, HALF_W_SHARE, HERO_W_SHARE } from '../src/ui/deck/notes-wrap.ts';

test('a half plate is half the page in the versions at its size or smaller and the figure share in the larger ones; a hero or a group is the hero share in every version', () => {
  assert.ok(HALF_W_SHARE < FIG_W_SHARE);
  for (const t of TRIES) {
    assert.equal(plateShare(true, true, t.scale), HERO_W_SHARE, `a hero, scale ${t.scale}`);
    assert.equal(plateShare(false, false, t.scale), FIG_W_SHARE, `a full plate, scale ${t.scale}`);
    assert.equal(plateShare(false, true, t.scale), t.scale > 1 ? FIG_W_SHARE : HALF_W_SHARE, `a half plate, scale ${t.scale}`);
  }
  assert.ok(TRIES.some((t) => t.scale > 1), 'a larger version exists, so a half plate can grow');
});
