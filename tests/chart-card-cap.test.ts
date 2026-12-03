// The Chart's card is capped at 1340 x 800 only on a big screen (approved 24 Nov, docs/approved/timeline-chart.md "Size"); where the room is smaller it fills it
// (3 Dec 2026 chart audit #4: an upright iPad's card stopped at 800 px of its 1180). Read from the stylesheet's parsed rules, not its text.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import postcss from 'postcss';

const root = postcss.parse(readFileSync(new URL('../src/ui/bigtime/bigtime.css', import.meta.url), 'utf8'));

test('every height cap on the Chart\'s card holds only in the wide layout; elsewhere it may take the whole room', () => {
  let capped = 0, open = 0;
  root.walkDecls('max-height', (d) => {
    const r = d.parent as postcss.Rule;
    if (!r.selector || !r.selector.includes('.sh-sheet[data-kind="timeline"]') || /\.sh-sheet\[data-kind="timeline"\]\s*>/.test(r.selector)) return;
    if (/\d+px/.test(d.value)) {
      capped++;
      for (const sel of r.selectors) assert.ok(sel.includes(':root[data-layout="wide"]'), `"${sel}" caps the card at ${d.value} outside the wide layout`);
    } else { open++; assert.equal(d.value, '100%', r.selector); }
  });
  assert.ok(capped >= 1 && open >= 1, `${capped} capped, ${open} open`);
});
