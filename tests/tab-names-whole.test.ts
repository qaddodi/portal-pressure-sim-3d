// The Tests tab row never cuts a name (owner, 3 Dec 2026: every tab read "Press…", "I..", "Dopp…" on a Mac). Cause: tab-fit.ts stepped the names by fixed widths alone
// (compact under 780, narrow under 520), so a 560 px card kept icon-beside-name for eight tabs whose names need about 590 px, and the CSS ellipsis cut every one.
// Now the step is also chosen from the names themselves. This sweeps every head width from a small phone to a wide desktop and checks that the step the row takes shows
// every name whole (or is the tight step, where only the open tab keeps its name and an icon stands in for it when it would not fit). Node only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { tabRow, fitTabs, stepNeed, textNeed, iconLeast, type TabNames } from '../src/ui/surface/tab-fit.ts';
import { TABS, shortName, tinyName, PANES } from '../src/ui/tests/panes.ts';

const names: TabNames[] = TABS.map((id) => ({ full: shortName(id), short: tinyName(id) }));
const LETTER = 7.2;

test('Tests tabs: at every card width the step shows every name whole', () => {
  assert.equal(names.length, 9); // the kidney pane made nine
  for (let head = 300; head <= 1600; head += 1) {
    for (const open of TABS) {
      const r = tabRow({ head, close: 40, lead: 0, variant: 'icon', n: names.length, open: shortName(open), names });
      const room = r.inHead ? head - 40 : head;
      const f = r.fit;
      if (f.tight) {
        // only the open tab shows a name; it is whole, or the tab is an icon (bare)
        const need: number = (names.length - 1) * 26 + 37 + shortName(open).length * LETTER + 5 + 2 * (names.length - 1) + 6;
        assert.ok(f.bare || need <= room, `tight, open ${open}, head ${head}: name must be whole or bare`);
        continue;
      }
      const step = f.narrow ? 2 : f.compact ? 1 : 0;
      assert.ok(stepNeed(step as 0 | 1 | 2, names) <= room, `head ${head}, open ${open}: step ${step} needs ${stepNeed(step as 0 | 1 | 2, names)} > room ${room}`);
    }
  }
});

test('Tests tabs: iPhone 18 Pro and Pro Max sheets (402 and 440 pt) and the 560 px Mac card of the report', () => {
  for (const w of [402, 440, 560, 574, 600]) {
    const f = fitTabs(w - 16 - 40, 8, 'Pressure', names);
    assert.ok(f.tight || stepNeed(f.narrow ? 2 : f.compact ? 1 : 0, names) <= w - 56, `card ${w}`);
  }
  // the reported case: a Mac card about 560 px, room ~ 520: it used to stay at icon-beside-name (compact) and cut every name
  assert.equal(fitTabs(520, 8, 'Pressure', names).narrow, true, 'names go under their icons where side by side would cut them');
  assert.equal(fitTabs(520, 8, 'Pressure').narrow, false, 'without names the old thresholds are unchanged');
});

test('Treat text tabs: the strip is whole in a row of its own at a phone width', () => {
  const w = ['Drugs', 'Fluids', 'Procedures'].map((s) => Math.ceil(s.length * LETTER));
  assert.ok(textNeed(w) <= 402 - 32);
  assert.ok(iconLeast(8) < 300);
  assert.ok(PANES.profile.name.length > 0);
});
