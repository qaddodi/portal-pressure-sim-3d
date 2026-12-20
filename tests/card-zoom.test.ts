import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { flatCarrier, createCardZoom } from '../src/ui/cards/card-zoom.ts';
import { FLAGS } from '../src/ui/debug/flags.ts';
import { FLAG_MEANINGS } from '../src/ui/debug/flag-meanings.ts';

// ?zoomflat=1 (off by default; Mohammad, 2 Dec 2026, Safari draws a zoomed card soft): while a card is zoomed it is drawn as a plain flat layer, so the two can be compared in Safari with one tap.
test('flatCarrier writes a carrier translate3d as the same flat translate and leaves other spellings', () => {
  assert.equal(flatCarrier('translate3d(12.5px, 40px, 0)'), 'translate(12.5px, 40px)');
  assert.equal(flatCarrier('translate3d(12.5px,40px,0px)'), 'translate(12.5px, 40px)');
  assert.equal(flatCarrier('translate(1px, 2px)'), null);
  assert.equal(flatCarrier('translate3d(1px, 2px, 5px)'), null);
  assert.equal(flatCarrier(''), null);
});

test('zoomflat is a registered preview flag with a meaning, and the CSS under body[data-zoomflat] drops the blur and the containment for a solid fill', () => {
  assert.ok(FLAGS.some((f) => f.id === 'zoomflat' && f.gate === 'local'));
  assert.ok((FLAG_MEANINGS.zoomflat ?? '').length > 40);
  const css = readFileSync(new URL('../src/ui/glass.css', import.meta.url), 'utf8');
  const at = css.indexOf('body[data-zoomflat] .dk-card {');
  assert.ok(at > 0);
  const rule = css.slice(at, css.indexOf('}', at));
  assert.ok(!rule.includes('!important'), 'the humanized layer decides, no !important');
  for (const part of ['backdrop-filter: none', 'contain: none', 'background-color: var(--surface)']) assert.ok(rule.includes(part), part);
});

const box = { left: 400, top: 300, width: 400, height: 300 };
const area = { left: 0, top: 0, width: 1600, height: 1000 };
const bare = () => ({ style: { setProperty() {}, removeProperty() {} }, getBoundingClientRect: () => box });

test('with flat carriers the zoom writes them flat while it is up, marks the body, and puts both back', async () => {
  const props = new Map<string, string>([['transform', 'translate3d(400px, 300px, 0)']]);
  const carrier = { style: { setProperty: (n: string, v: string) => { props.set(n, v); }, removeProperty: (n: string) => { props.delete(n); }, getPropertyValue: (n: string) => props.get(n) ?? '' }, getBoundingClientRect: () => box };
  const mark = { dataset: {} as Record<string, string | undefined> };
  const z = createCardZoom();
  assert.ok(z.open({ focus: [bare()], others: [], area, reduce: true, mark, flat: [carrier] }));
  assert.equal(props.get('transform'), 'translate(400px, 300px)');
  assert.equal(mark.dataset.zoomflat, '');
  await z.close({ instant: true });
  assert.equal(props.get('transform'), 'translate3d(400px, 300px, 0)');
  assert.equal('zoomflat' in mark.dataset, false);
});

test('a carrier the layout wrote again while the zoom was up is left as the layout wrote it', async () => {
  const props = new Map<string, string>([['transform', 'translate3d(400px, 300px, 0)']]);
  const carrier = { style: { setProperty: (n: string, v: string) => { props.set(n, v); }, removeProperty: (n: string) => { props.delete(n); }, getPropertyValue: (n: string) => props.get(n) ?? '' }, getBoundingClientRect: () => box };
  const z = createCardZoom();
  z.open({ focus: [bare()], others: [], area, reduce: true, mark: { dataset: {} }, flat: [carrier] });
  props.set('transform', 'translate3d(10px, 20px, 0)');
  await z.close({ instant: true });
  assert.equal(props.get('transform'), 'translate3d(10px, 20px, 0)');
});

test('without flat carriers the zoom writes no zoomflat mark', () => {
  const mark = { dataset: {} as Record<string, string | undefined> };
  const z = createCardZoom();
  z.open({ focus: [bare()], others: [], area, reduce: true, mark });
  assert.equal('zoomflat' in mark.dataset, false);
  z.reset();
});
