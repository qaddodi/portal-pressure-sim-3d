import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { settleLimitMs, GRAPH_WAIT_MS, PREPARE_WAIT_MS } from '../src/ui/capture/capture-model.ts';
import { pipeline } from './capture-source.ts';
import { WHY } from '../src/ui/debug/audit/settle-why.ts';

// Capture 2b947e48, Gastric varices 7: a live procedure was shot with its run still going ("Left renal vein 1.0" untucked, "LRV 0.9" tucked a moment later).
test('the capture waits long for a procedure graph and normally for everything else', () => {
  assert.equal(settleLimitMs('the procedure graph is still drawing to its end', 12000), GRAPH_WAIT_MS);
  assert.equal(settleLimitMs('the procedure graph is still drawing to its end', 14000), GRAPH_WAIT_MS);
  assert.equal(settleLimitMs('the camera is moving', 12000), 12000);
  assert.equal(settleLimitMs('', 14000), 14000);
});
// (the tucked shot waits through `stillAndState`, which is `stillPage` again while the slide's own state has not arrived: the same wait as every other shot)
test('every shot, the tucked one too, waits through the same still wait', () => {
  const src = pipeline();
  assert.match(src, /const limitNow = \(\) => real\(settleLimitMs\(why, base\)\)/);
  assert.match(src, /setDocked\(true\);[^\n]*\n\s*await stillAndState\(false\);\n\s*(?:const ok2 = )?await shoot\(views\[1\]!\)/);
});

// Capture af1c51a0: Circulation 5 on an iPhone and an iPad was shot under "Preparing the lobule..." (the wait gave up at 12 s), so the figure was the body and the card named parts of a lobule not yet there.
test('the capture waits long while a "Preparing" cue is up, and the cue text is the one the wait names', () => {
  assert.match(pipeline(), /return WHY\.cue;/, 'the cue wait gives its own words');
  const why: string = WHY.cue;
  assert.ok(why.startsWith('a "Preparing'), 'the cue wait still reads as the limit expects');
  assert.equal(settleLimitMs(why, 12000), PREPARE_WAIT_MS);
  assert.equal(settleLimitMs(why, 14000), PREPARE_WAIT_MS);
  assert.ok(PREPARE_WAIT_MS > 12000);
});
