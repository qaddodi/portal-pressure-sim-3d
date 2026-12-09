// Plan 45: a reading's width is the same for every value it can take, so its arrival, its ticks and a slider never re-wrap the words around it. Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { reserveOf, SIGNED } from '../src/ui/cards/roll-reserve.ts';
import { valueText, VALUE_PENDING } from '../src/ui/text/tokens.ts';
import { TILE } from '../src/ui/charts/tiles.generated.ts';

test('every value of a reading from 0 to 99.9 reserves the same text, and so does "…" (the unit on)', () => {
  for (const key of ['pv', 'hvpg', 'ppg', 'ivc', 'lsm', 'hb', 'ra', 'pvVel', 'liver', 'clot', 'hr', 'co']) {
    const seen = new Set<string>();
    for (let v = 0; v <= 99.9; v += 0.7) {
      const t = (TILE as Record<string, { x?: number }>)[key]?.x ? valueText(key, { [key]: v / ((TILE as Record<string, { x?: number }>)[key]!.x!) }) : valueText(key, { [key]: v });
      seen.add(reserveOf(t, key));
    }
    seen.add(reserveOf(VALUE_PENDING, key));
    assert.equal(seen.size, 1, `${key}: ${[...seen].join(' | ')}`);
  }
});

test('a value under ten holds a second digit; a decimal part keeps what its tile prints; digits are all zeros', () => {
  assert.equal(reserveOf('9.8 mmHg', 'pv'), '00.0 mmHg');
  assert.equal(reserveOf('10.2 mmHg', 'pv'), '00.0 mmHg');
  assert.equal(reserveOf('7 cm/s', 'pvVel'), '00 cm/s');
  assert.equal(reserveOf('55%', 'liver'), '00%');
  assert.equal(reserveOf(VALUE_PENDING, 'liver'), '00%');
});

test('the readings that can go below zero hold a minus slot, shown or not', () => {
  assert.ok(SIGNED.has('hvpg'));
  assert.equal(reserveOf('4.2 mmHg', 'hvpg'), '−00.0 mmHg');
  assert.equal(reserveOf('−2.1 mmHg', 'hvpg'), '−00.0 mmHg');
  assert.equal(reserveOf(VALUE_PENDING, 'hvpg'), '−00.0 mmHg');
});

test('the blood pressure and the platelets keep three digits', () => {
  assert.equal(reserveOf('98/60 (73) mmHg', 'map'), reserveOf('120/80 (93) mmHg', 'map'));
  assert.equal(reserveOf(VALUE_PENDING, 'map'), reserveOf('120/80 (93) mmHg', 'map'));
  assert.equal(reserveOf('98K', 'plt'), reserveOf('150K', 'plt'));
  assert.equal(reserveOf(VALUE_PENDING, 'plt'), reserveOf('150K', 'plt'));
});

test('Roll sizes its box to the reserve and the line gives it', () => {
  assert.match(readFileSync('src/ui/cards/Roll.tsx', 'utf8'), /\{reserve \?\? latest\.cur\}/);
  // (seenHere: the slider's reserve, none for a reading taken at another slide (p.at), each value's mean part for a mean token: Line.tsx)
  assert.match(readFileSync('src/ui/cards/Line.tsx', 'utf8'), /seenAll = p\.at \? undefined : seen\?\.\(p\.key, p\.decimals === 0\), seenHere = [\s\S]*<Roll text=\{text\}(?: at=\{p\.key\})?\s*reserve=\{eased \? undefined : reserveOf\(text, p\.key, p\.decimals === 0, stillHere, \{ seen: seenHere, minus, raises \}\)\}\s*alts=\{eased \? undefined : altsOf\(text, stillHere, \{ seen: seenHere \}\)\} fit after=\{stop\} \/>/);
  assert.match(readFileSync('src/ui/deck-ui.css', 'utf8'), /\.dk-num \{[^}]*font-variant-numeric: tabular-nums/);
});

import { reserveOf as reserveOf2 } from '../src/ui/cards/roll-reserve.ts';
import { test as test2 } from 'node:test';
import assert2 from 'node:assert/strict';
test2('an index out of 1 holds no second whole digit (no gap after "0.80 /1.")', () => {
  assert2.equal(reserveOf2('0.80 /1', 'he', false, false, { minus: false }), '0.00 /0');
  assert2.equal(reserveOf2('0.80 /1', 'he', false, false, { minus: true }), '0.00 /0');
});

import { printedEnds, raisesOnly as raisesOnly3, reserveOf as reserveOf3 } from '../src/ui/cards/roll-reserve.ts';
test('a fibrosis slider holds two digits but no minus slot (Stiffness 3: "6.1 mmHg.      An LSM")', () => {
  assert.equal(reserveOf3('6.1 mmHg', 'hvpg', false, false, { minus: true, raises: true }), '00.0 mmHg');
  assert.equal(reserveOf3('6.1 mmHg', 'hvpg', false, false, { minus: true }), '−00.0 mmHg');
  assert.ok(raisesOnly3({ whatIf: { paths: ['cirrhosis'] } }));
  assert.ok(!raisesOnly3({ whatIf: { paths: ['tips.d'] } }));
  assert.ok(!raisesOnly3({ whatIf: { paths: ['cirrhosis'] }, strain: { label: 'x' } }));
});

import { nb as nb3 } from '../src/ui/text/glue.ts';
test('a platelet count is one word, "180K", that nothing can part (Stiffness check slide once broke "180,000/" from "µL")', () => {
  assert.equal(nb3('are 180K. Is'), 'are 180K. Is');
});

import { altsOf } from '../src/ui/cards/roll-reserve.ts';
import { readFileSync as readSrc } from 'node:fs';
test('a reading whose values are all known holds the widest of them as they stand, with proportional digits (a tabular "1" read "1 6.8 mmHg", capture 6ec6d323)', () => {
  assert.deepEqual(altsOf('16.8 mmHg', false, { seen: ['11.1 mmHg', '16.8 mmHg'] }), ['16.8 mmHg', '11.1 mmHg']);
  assert.equal(altsOf('16.8 mmHg', false, {}), undefined, 'not all values known (a slider): the zero-filled reserve');
  assert.equal(altsOf('16.8 mmHg', true, { seen: ['11.1 mmHg'] }), undefined, 'still: the text itself');
  assert.equal(altsOf(VALUE_PENDING, false, { seen: ['11.1 mmHg'] }), undefined, 'a pending reading holds its typical value, not the known ones');
  const css = readSrc(new URL('../src/ui/numbers.css', import.meta.url), 'utf8'), over = css;   // (the figures' rules, the `numbers` layer)
  assert.match(css, /\.dk-roll\[data-fit\][^{]*\{[^}]*proportional-nums/, 'the fitted reading is proportional');
  assert.match(over, /\.pz-lapse\.done[^{]*\{[^}]*proportional-nums/, 'a stopped counter reads proportional');
  assert.match(over, /\.pzt-vu[^{]*small[^{]*\{[^}]*proportional-nums/, 'a tile\'s unit is proportional');
});

test('capture a47f69ea: a prose reading is proportional (fit) with or without known values; the criteria card words are proportional; the upright heads\' override outranks the lifted rule', () => {
  assert.match(readFileSync('src/ui/cards/Roll.tsx', 'utf8'), /data-fit=\{alts \|\| fit \?/);
  assert.match(readFileSync('src/ui/cards/LadderCard.tsx', 'utf8'), /<Roll text=\{gap\.hvpg\} fit \/>/);
  const css = readFileSync('src/ui/numbers.css', 'utf8');
  assert.match(css, /\.pzc-verdict \*[^)]*\) \{ font-variant-numeric: lining-nums proportional-nums;/);
});

test('the beta-blocker response slider holds no minus slot, so "12.9 mmHg," closes up (Treatment 4, capture 49141fb9)', () => {
  assert.ok(raisesOnly3({ whatIf: { paths: ['nsbbGain'] } }));
  assert.equal(reserveOf3('12.9 mmHg', 'hvpg', false, false, { minus: true, raises: true }), '00.0 mmHg');
});

test('platelets and blood pressure in a time-lapse hold their own two ends, not a zero-filled reserve (cause treated 11)', () => {
  assert.deepEqual(printedEnds('plt', [{ plt: 175 }, { plt: 150 }]), ['150K', '175K']);
  assert.equal(printedEnds('plt', [{}]), undefined);
  assert.deepEqual(printedEnds('map', [{ map: 90, sbp: 120, dbp: 75 }, { map: 82, sbp: 117, dbp: 69 }])?.length, 2);
});

test('readings hold only their own width where every button has its own paragraph (Meso-Rex 10, capture 94f3447 S14), and the widest where one paragraph or a slider can take them far', async () => {
  const { readingsApart } = await import('../src/ui/cards/roll-reserve.ts');
  assert.equal(readingsApart({ variants: 3, lapse: false, strain: false, slider: false }), true);
  assert.equal(readingsApart({ variants: 1, lapse: false, strain: false, slider: false }), false, 'one paragraph is not apart (its readings ease their boxes instead, readingsEase)');
  assert.equal(readingsApart({ variants: 3, lapse: true, strain: false, slider: false }), false);
  assert.equal(readingsApart({ variants: 3, lapse: false, strain: true, slider: false }), false);
  assert.equal(readingsApart({ variants: 3, lapse: false, strain: false, slider: true }), false);
});

test('a shared line whose only controls are compare buttons eases its readings to their own width: no gap after "92%" that has held room for "125%" (Meso-Rex 8, capture 9369d93e)', async () => {
  const { readingsEase } = await import('../src/ui/cards/roll-reserve.ts');
  const own = { variants: 1, moves: true, lapse: false, strain: false, slider: false };
  assert.equal(readingsEase(own), true);
  assert.equal(readingsEase({ ...own, moves: false }), false, 'no button moves the readings: they are still, as before');
  assert.equal(readingsEase({ ...own, variants: 3 }), false, 'every button has its own paragraph: apart, as before');
  assert.equal(readingsEase({ ...own, slider: true }), false);
  assert.equal(readingsEase({ ...own, strain: true }), false);
  assert.equal(readingsEase({ ...own, lapse: true }), false);
});
