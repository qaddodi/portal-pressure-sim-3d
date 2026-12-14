// A block that is two slides (Carvedilol "5 to 6": the course, then "when to reduce or stop") prints a chart of the same name once. The second slide's card draws the same course from the state
// its slide begins in, so its copy joined its first dot to the course with a vertical stroke and the notes printed the chart twice (Carvedilol, 14 Dec).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadBuiltin } from '../src/decks/registry.ts';
import { blocksOf, handoutHTML, sameNumbers, supersededCharts } from '../src/ui/deck/handout.ts';

const svg = (label: string, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 200" width="420" height="200" style="aspect-ratio: 420 / 200" role="img" aria-label="${label}"${extra}><rect x="0" y="0" width="420" height="200" fill="rgba(0,0,0,0.1)"/></svg>`;
const count = (s: string, sub: string) => s.split(sub).length - 1;

test('a chart of the same name that the next slide of a block draws again prints once; a chart of another name, or another case, still prints', async () => {
  const d = (await loadBuiltin('carvedilol'))!;
  const block = blocksOf(d).find((b) => b.parts.length > 1 && b.parts.some((p) => p.id === 'ascites-2'))!;
  const [a, b] = block.parts.map((p) => p.id) as [string, string];
  const charts = new Map<string, string[]>([
    [a, [svg('Ascites and varix over 1460 days: ascites 0.0 L to 3.1 L'), svg('Other chart: 1 to 2')]],
    [b, [svg('Ascites and varix over 1460 days: ascites 3.1 L to 3.1 L'), svg('Other chart: 3 to 4', ' data-name="Second case"')]],
  ]);
  const html = handoutHTML(d, [], '', charts);
  assert.equal(count(html, 'aria-label="Ascites and varix over 1460 days'), 1, 'the course prints once');
  assert.ok(html.includes('0.0 L to 3.1 L'), 'the first part\'s copy is the one that prints');
  assert.equal(count(html, 'aria-label="Other chart: 1 to 2"'), 1, 'a chart of another name prints');
  assert.equal(count(html, 'aria-label="Other chart: 3 to 4"'), 1, 'and the same chart for another case, with its own numbers, prints too');
  assert.equal(count(html, 'data-name="Second case"'), 1, 'the case is named');
});

const ladder = (extra: string) => svg(`Pressure from gut to heart: Intestine 26, Portal vein 23, Hepatic vein 8, RA 5 mmHg. HVPG 3.2, ${extra}PPG 15.7.`);

test('a chart that a later one of the talk says in full and adds to prints once, as the later: the ladder with its EUS bracket, not twice', async () => {
  const d = (await loadBuiltin('hvpg'))!;
  const [a, b] = ['presin', 'eus-ladder'];
  const charts = new Map<string, string[]>([[a!, [ladder('')]], [b!, [ladder('EUS-PPG 15.0, ')]]]);
  const html = handoutHTML(d, [], '', charts);
  assert.equal(count(html, 'aria-label="Pressure from gut to heart'), 1, 'the ladder prints once');
  assert.ok(html.includes('EUS-PPG 15.0'), 'the one that prints is the fuller');
});

test('charts of different numbers under one head both print (two patients are two charts)', async () => {
  const d = (await loadBuiltin('hvpg'))!;
  const charts = new Map<string, string[]>([['presin', [ladder('')]], ['eus-ladder', [svg('Pressure from gut to heart: Intestine 24, Portal vein 21, Hepatic vein 7, RA 5 mmHg. HVPG 2.0, PPG 14.3.')]]]);
  assert.equal(count(handoutHTML(d, [], '', charts), 'aria-label="Pressure from gut to heart'), 2);
});

test('a trial\'s own table prints once when a comparison with another trial prints in the talk: the comparison holds its row', async () => {
  const d = (await loadBuiltin('landmark-trials'))!;
  const [a, b] = d.slides.slice(0, 2).map((s) => s.id) as [string, string];
  const single = svg('PREDESCI trial: patients 201 patients: x. result: y.'), other = svg('SAAG trial: patients 9. result: z.');
  const pair = svg('Timolol 2005 and PREDESCI, side by side. Patients: x');
  const html = handoutHTML(d, [], '', new Map([[a, [single, other]], [b, [pair]]]));
  assert.equal(count(html, 'aria-label="PREDESCI trial:'), 0, 'the single table is left out');
  assert.equal(count(html, 'aria-label="SAAG trial:'), 1, 'a trial that is in no comparison still prints');
  assert.equal(count(html, 'aria-label="Timolol 2005 and PREDESCI, side by side'), 1, 'the comparison prints');
});

test('a comparison prints whole, its panels shown before included (ruling A8, 14 Dec: "a repeat is allowed inside a comparison"); a single chart that says the numbers of one printed before prints once', async () => {
  const d = (await loadBuiltin('sites'))!;
  const ids = d.slides.map((s) => s.id);
  const pvt = 'Pressure from gut to heart: Intestine 24, Portal vein 21, Hepatic vein 7, RA 5 mmHg. HVPG 2.0, PPG 14.3.';
  const cirr = 'Pressure from gut to heart: Intestine 29, Portal vein 25, Hepatic vein 8, RA 6 mmHg. HVPG 16.6, PPG 17.5.';
  const other = 'Pressure from gut to heart: Intestine 30, Portal vein 28, Hepatic vein 9, RA 6 mmHg. HVPG 18.0, PPG 19.0.';
  const charts = new Map<string, string[]>([
    [ids[2]!, [svg(pvt)]], [ids[4]!, [svg(cirr)]],
    [ids.at(-3)!, [svg(pvt, ' data-name="Portal vein thrombosis"'), svg(cirr, ' data-name="Cirrhosis"'), svg(other, ' data-name="Another patient"')]],
  ]);
  const html = handoutHTML(d, [], '', charts);
  assert.equal(count(html, 'Intestine 24, Portal vein 21'), 2, 'the profile of portal vein thrombosis in its own section and in the comparison, whole');
  assert.equal(count(html, 'Intestine 29, Portal vein 25'), 2, 'and the cirrhosis profile');
  assert.equal(count(html, 'Intestine 30, Portal vein 28'), 1, 'a patient not printed before prints in the comparison');
  // (a single chart after them that says one's numbers again, under any name, is still left out)
  const again = new Map(charts).set(ids.at(-2)!, [svg(cirr, ' data-name="Cirrhosis again"')]);
  assert.equal(count(handoutHTML(d, [], '', again), 'Intestine 29, Portal vein 25'), 2, 'a lone repeat after the comparison is left out');
});

test('where the case stands on a chart is no difference in what it says: the same curve with its ring moved prints once (design lead ruling A9, pregnancy p3 and p6)', () => {
  const first = svg('Cardiac output across pregnancy: 4.5 L/min at 0 weeks, 6.5 L/min at 32 weeks; this case at 12 weeks: cardiac output 5.1 L/min, heart rate 80 per min', ' data-ring="12"');
  const later = svg('Cardiac output across pregnancy: 4.5 L/min at 0 weeks, 6.5 L/min at 32 weeks; this case at 28 weeks: cardiac output 6.2 L/min, heart rate 88 per min', ' data-ring="28"');
  assert.equal(sameNumbers(first), sameNumbers(later), 'the two say the same numbers');
  assert.deepEqual([...supersededCharts([first, later])], [first], 'the first goes, the later one prints');
  // (a chart that says another number still prints)
  const other = svg('Cardiac output across pregnancy: 4.5 L/min at 0 weeks, 7.0 L/min at 32 weeks; this case at 28 weeks: cardiac output 6.2 L/min, heart rate 88 per min', ' data-ring="28"');
  assert.notEqual(sameNumbers(first), sameNumbers(other));
  assert.deepEqual([...supersededCharts([first, other])], []);
});
