// A printed algorithm carries no screen chips line (design lead, 14 Dec 2026, review of all 43 talks, C3): "Esophageal bleed · Ascites or HE too · Both possible" stood over the chart at x=0 on paper,
// flush left against a centred tree, naming no figure, and read as a title. The line is the card's state on screen; on paper the slide's words and the figure's caption carry it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PATHS, WORST, chipsOf, pathLayout, patientOf } from '../src/ui/charts/path/model.ts';
import { pathFrame } from '../src/ui/charts/path/frame.ts';
import type { TextShape } from '../src/ui/charts/scene.ts';
import { ctxOf } from './charts-helpers.ts';

const ids = Object.keys(PATHS);

test('every algorithm laid out for paper reserves no chips line, and the screen layout keeps its own', () => {
  let withChips = 0;
  for (const of of ids) {
    const p = patientOf(of, (WORST as Record<string, Record<string, unknown>>)[of] ?? {}, null);
    const screen = pathLayout(of, p, 360, {});
    if (screen.chipsH > 0) withChips++;
    const paper = pathLayout(of, p, 360, { whole: true, bare: true });
    assert.equal(paper.chipsH, 0, `${of}: no chips line on paper`);
  }
  assert.ok(withChips > 3, `${withChips} algorithms have chips on the screen (the rule is not vacuous)`);
});

test('a printed algorithm draws none of its chips words', () => {
  let n = 0;
  for (const of of ids) {
    const p = patientOf(of, (WORST as Record<string, Record<string, unknown>>)[of] ?? {}, null);
    const chips = chipsOf(of, p, new Set()).join(' · ');
    if (!chips) continue;
    const f = pathFrame({ of, patient: p, opts: { paper: true } }, ctxOf('light', 420));
    const said = f.shapes.filter((s): s is TextShape => s.k === 'text').map((t) => t.s);
    n++;
    assert.ok(!said.some((t) => t.includes(chips)), `${of}: the chips line "${chips}" is printed`);
  }
  assert.ok(n > 3, `${n} algorithms walked`);
});
