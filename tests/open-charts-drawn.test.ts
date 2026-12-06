// Sites 11, the six ladders, took about 8 s to come in on every screen (Mohammad, iPhone, 6 Dec: "slide 11 takes forever to load"). The slide mounts both forms of each case
// (a phone's one-line strip and a wide screen's profile chart) and the stylesheet hides one with `display: none`. A hidden chart measures 0 px wide and never draws, so
// openCharts counted it as open for good and the card waited for the 8 s give-up (arrival.ts NET_MS). The rule: a card waits only for the parts the page draws.
import test from 'node:test';
import assert from 'node:assert/strict';
import { openCharts, isDrawn, OPEN_CHARTS } from '../src/ui/cards/card-want.ts';

type Part = { drawn?: boolean };
const part = ({ drawn }: Part): Element => (drawn === undefined ? {} : { checkVisibility: () => drawn }) as Element;
const root = (parts: Part[]) => ({ querySelectorAll: (sel: string) => { assert.equal(sel, OPEN_CHARTS); return parts.map(part); } });

test('a chart the page does not draw (display: none) never holds its card', () => {
  // the phone's ladders: six profile charts hidden, six strips and one names line drawn but not yet built
  const phone = [...Array.from({ length: 6 }, () => ({ drawn: false })), ...Array.from({ length: 7 }, () => ({ drawn: true }))];
  assert.equal(openCharts(root(phone)), 7);
  // once the drawn ones have built, nothing is open: the card comes in at once, not after the give-up
  assert.equal(openCharts(root(phone.filter((p) => !p.drawn))), 0);
});

test('a browser without checkVisibility counts every open part, as before', () => {
  assert.equal(isDrawn({} as Element), true);
  assert.equal(openCharts(root([{}, {}, { drawn: false }])), 2);
});
