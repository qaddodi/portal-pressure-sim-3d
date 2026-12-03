// Review 3 Dec, CH-15: the HVPG tile's measured value came from a hook that readouts-model.ts patched into the copied tile table when it was imported, so a surface that read the
// table without that import first (live.ts, a test) got null for a measured HVPG. The table reads the app's own record (tests/hidden.ts useMeasured) itself now.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TILES } from '../src/ui/tests/copied/dock-tiles.copied.js';
import { useMeasured } from '../src/ui/tests/hidden.ts';

test('the HVPG tile reads the measured HVPG with nothing else imported first', () => {
  const tile = (TILES as Array<{ id: string; measured?: () => unknown }>).find((t) => t.id === 'hvpg')!;
  const rec = { hvpg: 14.2 } as never;
  useMeasured.setState({ lastHVPG: rec });
  assert.equal(tile.measured!(), rec);
  useMeasured.setState({ lastHVPG: null } as never);
  assert.equal(tile.measured!(), null);
});
