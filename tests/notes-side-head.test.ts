// A plate's title and key line may stand beside its figure (Try.sideHead, notes-wrap.ts plateEls): the figure then starts at the plate's top and is as tall as the whole block, not the block under
// its head (owner, 16 Dec, Variceal bleed p9: "Fig 14 should grow much bigger, up under Fig 13 ... the text on the left"). The general rule over the talks laid on Letter: a plate keeps its title
// either across its top (a plate-head first in the plate) or in its words' column (a plate-head inside the plate-text, the body first), never both and never neither; some plates use the second.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { layTalk } from './notes-model-dom.ts';
import { TRIES } from '../src/ui/deck/notes-pages.ts';
import { KNOB_NAMES } from '../src/ui/deck/notes-knobs.ts';
import type { El } from './notes-wrap-dom.ts';

const has = (e: El, c: string): boolean => e.className.split(' ').includes(c);
const walk = (e: El, f: (x: El) => void): void => { f(e); e.children.forEach((k) => walk(k, f)); };

test('the sideHead knob is a knob, and some version of a sheet sets a title beside its figure', () => {
  assert.ok(KNOB_NAMES.includes('sideHead'));
  assert.ok(TRIES.some((t) => t.sideHead === true));
});

test('a plate keeps its title across its top or in its words\' column, never both, never neither', { timeout: 600_000 }, async () => {
  const bad: string[] = [];
  let across = 0, beside = 0;
  for (const id of ['variceal-bleed', 'hvpg', 'circulation', 'sites', 'gastric-varices']) {
    const laid = await layTalk(id, 'letter', false, { once: true });
    laid.sheets.forEach((sheet, i) => walk(sheet, (e) => {
      if (e.tagName !== 'section' || !has(e, 'plate')) return;
      const top = e.children.some((k) => has(k, 'plate-head'));
      const body = e.children.find((k) => has(k, 'plate-body'));
      const inText = !!body?.children.some((k) => has(k, 'plate-text') && k.children.some((x) => has(x, 'plate-head')));
      if (top && inText) bad.push(`${id} p${i + 1}: a title across and beside`);
      if (!top && !inText) bad.push(`${id} p${i + 1}: no title`);
      if (top) across++;
      if (inText) beside++;
    }));
  }
  assert.deepEqual(bad, []);
  assert.ok(across >= 3, `plates with a title across their top: ${across}`);
  console.log('plates with the title beside the figure in the model:', beside);
});

test('the headUp knob is a knob, and some version of a sheet stands a plate title in a short column', () => {
  assert.ok(KNOB_NAMES.includes('headUp'));
  assert.ok(TRIES.some((t) => t.headUp === true));
});

test('the tableWaits knob is a knob, and some version of a sheet lets a lab table wait for the next column while the words fill the foot', () => {
  assert.ok(KNOB_NAMES.includes('tableWaits'));
  assert.ok(TRIES.some((t) => t.tableWaits === true));
});

test('the tableOverleaf knob is a knob, and some version of a sheet lets a lab table in a last column wait for the next sheet', () => {
  assert.ok(KNOB_NAMES.includes('tableOverleaf'));
  assert.ok(TRIES.some((t) => t.tableOverleaf === true && t.tableWaits === true));
});

test('the srcUp knob is a knob, and some version of a sheet stands a question block\'s Sources line under its words', () => {
  assert.ok(KNOB_NAMES.includes('srcUp'));
  assert.ok(TRIES.some((t) => t.srcUp === true));
});
