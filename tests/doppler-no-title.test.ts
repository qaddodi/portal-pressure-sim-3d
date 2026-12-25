// The Doppler card on a slide has no title (28 Nov 2026, Mohammad: "doesn't need a title tbh, just maximize the monitor area"). The heading leaves the flow (`dt-off`, a card with no readings is `.off` whole),
// the monitor takes the height the header row gave up (`--dh-freed`, written by TilesHead before the first paint), and no other instrument's card is touched.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { headClass } from '../src/ui/cards/head-class.ts';

const css = readFileSync(new URL('../src/ui/base-overrides.css', import.meta.url), 'utf8');
const tsx = readFileSync(new URL('../src/ui/cards/TilesCard.tsx', import.meta.url), 'utf8');

test('only a Doppler card drops its title; the readings row stays; its title is kept for a screen reader', () => {
  assert.match(tsx, /kind === 'doppler'/);
  assert.equal(headClass('doppler', 1), 'pz-dh dt-off', 'readings keep the row');
  assert.equal(headClass('doppler', 0), 'pz-dh off dt-off', 'no readings drop it whole');
  assert.match(tsx, /<span>\{titleUnits\(title\)/, 'the heading stays in the page');
  assert.match(css, /\.pz-dh\.dt-off\.dt-off > span:first-child \{ position: absolute; visibility: hidden/);
});

test('the monitor takes the freed height in every layout: laptop, tablet and phone upright, and a phone on its side', () => {
  // (one rule, in the Doppler's own sheet (review R4): a slide's card is one face on every screen; the old `.pz.low` 120 px box was for a class 3D never sets)
  const own = readFileSync(new URL('../src/ui/tests/doppler/doppler-card.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = own.split('\n').filter((l) => /\.dop-box/.test(l) && /--dh-freed/.test(l));
  assert.equal(rules.length, 1);
  assert.match(rules[0]!, /^\.dop-slide \.dop-box\.chart-box \{[^}]*height: calc\(var\(--pz-chart-px\) \* var\(--pz-fit, 1\) \+ var\(--dh-freed, 0px\)\)/, 'the table height, still fitted, plus the row');
  // the shared rule of the other instruments' boxes does not list the Doppler (they keep their own height), and no shared sheet sizes its box
  const shared = css.split('\n').filter((l) => /data-box="fibroscan"/.test(l) && /deck-ui/.test(l));
  assert.ok(shared.length && shared.every((l) => !/doppler|dop-box/.test(l)));
});

test('the card keeps its size: the row is measured with and without its title and the monitor is given the difference, once before paint', () => {
  assert.match(tsx, /useLayoutEffect\(\(\) => \{\s*const el = row\.current/);
  assert.match(tsx, /Math\.max\(0, Math\.round\(withT - without\)\)/);
  assert.match(tsx, /removeProperty\('--dh-freed'\)/);
});
