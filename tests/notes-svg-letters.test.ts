// A figure's names keep every style they are written with when the PDF draws them as text (src/ui/deck/notes-svg-pdf.ts; owner, 15 Dec 2026: "labels lost their outline").
// The names are written by figures/svg.ts and then set one <text> a line with a <tspan> a run (figures/names-dom.ts oneTextPerLine), which carries each run's own attributes: the halo
// (stroke, its width, join and paint order) was on the tspans, the painter read it from the <text>, and every name lost its halo. Held here: every attribute a name is written with is one the
// painter paints with (LETTER_PAINT) or one the browser places the letter by (LETTER_PLACE), and each letter's paint is read from its own style, the halo under the letters.
// Run: node --test tests/notes-svg-letters.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LETTER_PAINT, LETTER_PLACE, letterPaint } from '../src/ui/deck/notes-svg-pdf.ts';
import { figureSvg } from '../src/ui/deck/figures/svg.ts';
import type { Item } from '../src/ui/shell/figure-image.ts';

const style = (o: Partial<Record<'fill' | 'fillOpacity' | 'stroke' | 'strokeWidth' | 'strokeOpacity' | 'strokeLinejoin' | 'paintOrder', string>>) => ({
  fill: 'rgb(51, 51, 51)', fillOpacity: '1', stroke: 'none', strokeWidth: '1px', strokeOpacity: '1', strokeLinejoin: 'miter', paintOrder: 'normal', ...o,
});

test('every attribute a figure\'s name is written with is painted or placed by the PDF painter', () => {
  const name = (over: Partial<Extract<Item, { k: 'text' }>>): Item => ({
    k: 'text', text: 'Middle hepatic vein', x: 110, y: 60, w: 90, font: 'italic 600 12px Inter, sans-serif', fill: '#333', halo: 'rgb(255, 255, 255)', haloW: 3, spacing: 0.4, rot: 0, alpha: 0.9, ...over,
  });
  const svg = figureSvg({ stage: { x: 100, y: 20, w: 340, h: 280 }, picture: 'data:image/jpeg;base64,AAAA', items: [name({}), name({ text: 'LHV', rot: Math.PI / 2, x: 200 })], label: 'x' });
  const attrs = new Set<string>();
  for (const m of svg.matchAll(/<(?:text|tspan)\s([^>]*)>/g)) for (const a of m[1]!.matchAll(/([\w:-]+)="/g)) attrs.add(a[1]!);
  assert.ok(attrs.has('stroke') && attrs.has('paint-order'), 'the names carry a halo');
  const known = new Set<string>([...LETTER_PAINT, ...LETTER_PLACE]);
  const lost = [...attrs].filter((a) => !known.has(a) && !a.startsWith('data-') && a !== 'style');
  assert.deepEqual(lost, [], 'an attribute of a name that the PDF painter neither paints nor places would be dropped from the printed name');
});

test('a letter\'s halo is read from its own style and laid under it; an outline in the normal order goes over it; no stroke, no outline', () => {
  const halo = letterPaint(style({ stroke: 'rgb(255, 255, 255)', strokeWidth: '3px', strokeLinejoin: 'round', paintOrder: 'stroke' }), 1);
  assert.deepEqual(halo.stroke, { colour: 'rgb(255, 255, 255)', alpha: 1, width: 3, join: 'round', under: true });
  assert.deepEqual(halo.fill, { colour: 'rgb(51, 51, 51)', alpha: 1 });
  assert.equal(letterPaint(style({ stroke: 'rgb(255, 255, 255)', strokeWidth: '3px', paintOrder: 'stroke fill markers' }), 1).stroke?.under, true, 'Safari spells the order out');
  assert.equal(letterPaint(style({ stroke: 'rgb(0, 0, 0)', strokeWidth: '1px', paintOrder: 'normal' }), 1).stroke?.under, false, 'the normal order strokes over the fill');
  assert.equal(letterPaint(style({ stroke: 'rgb(0, 0, 0)', strokeWidth: '1px', paintOrder: 'fill stroke' }), 1).stroke?.under, false);
  assert.equal(letterPaint(style({}), 1).stroke, null, 'no stroke, no outline');
  assert.equal(letterPaint(style({ fill: 'none' }), 1).fill, null);
  assert.equal(letterPaint(style({ stroke: 'rgb(255, 255, 255)', strokeWidth: '3px', strokeOpacity: '0.5' }), 0.8).stroke?.alpha, 0.4, 'the outline\'s own transparency and its parents\'');
});
