// Mohammad, 5 Dec 2026 (iPhone, Anatomy): "HVPG in pill timeline is not centered, vertically at least". Root cause: the slim bar's reading is a baseline-aligned row stretched to the bar's height, and a baseline
// row sits at the top of its box, so the number rode ~4 px above the clock, reset and Chart button (measured at 390 px: value middle 754 against the row's 758). The reading hugs its content and is centred (align-self: center).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/ui/styles/app-10-thumb-dock.css', import.meta.url), 'utf8');
test('every slim-bar reading (upright phone, iPad, Mac) is a baseline row that is centred in the bar, not stretched to it', () => {
  const rules = css.split('\n').filter((l) => l.includes('.vdock .readouts:not(.all) .metric {') && l.includes('align-items: baseline'));
  assert.ok(rules.length >= 2, 'the thumb bar and the Mac bar both set the reading as a baseline row');
  for (const r of rules) assert.ok(r.includes('align-self: center'), r.slice(0, 80));
});
