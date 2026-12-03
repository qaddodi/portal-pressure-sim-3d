// Mohammad, 3 Dec: "slide 11 in SITES takes sooo long to load" (the six Gut-to-Heart charts). A throttled run (4x CPU) of the slide's mount: 3.6 s of the 4.9 s spent in the charts' layout effects were each chart's
// measure (fit.ts fitOf: the zoom of every ancestor), and each came after the writes of the chart before it (its picture's box put in the page, a cell's --lad-k), so the page recalculated its styles again for each of
// fourteen charts, and again for every chart each time a cell wrote its holder (77 measures). Now the charts and the six cells read together before any of them writes (fit.ts readThenWrite), and a style written on
// something that does not hold a chart asks it for no measure.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readThenWrite, sizeStyleMoved } from '../src/ui/charts/fit.ts';
import { readLadderFit, writeLadderFit, fitLadderChart } from '../src/ui/charts/ladder/cell-fit.ts';

const rec = (holds: boolean, oldValue: string, newStyle: string): MutationRecord =>
  ({ type: 'attributes', attributeName: 'style', oldValue, target: { contains: () => holds, getAttribute: () => newStyle } } as unknown as MutationRecord);

test('a style written on something that does not hold the chart asks for no measure; one on its own ancestor does', () => {
  const host = {} as Element;
  assert.equal(sizeStyleMoved([rec(true, '--lad-k: 0.8;', '--lad-k: 0.9;')], host), true);
  assert.equal(sizeStyleMoved([rec(false, '--lad-k: 0.8;', '--lad-k: 0.9;')], host), false);
  assert.equal(sizeStyleMoved([rec(false, '--lad-k: 0.8;', '--lad-k: 0.9;')]), true, 'with no host asked about, as before');
});

test('jobs that read and write all read before the first writes', () => {
  const log: string[] = [];
  const job = (n: number) => () => { log.push(`read ${n}`); return () => { log.push(`write ${n}`); }; };
  readThenWrite([job(1), job(2), job(3)]);
  assert.deepEqual(log, ['read 1', 'read 2', 'read 3', 'write 1', 'write 2', 'write 3']);
});

test('a ladder cell\'s fit is the same read then written as read and written in one go', () => {
  (globalThis as { getComputedStyle?: unknown }).getComputedStyle = () => ({ fontSize: '13px' });
  const cell = () => {
    const props = new Map<string, string>();
    const chart = { offsetWidth: 584 };
    return { clientWidth: 475, firstElementChild: chart, style: { getPropertyValue: (k: string) => props.get(k) ?? '', setProperty: (k: string, v: string) => { props.set(k, v); } }, props } as unknown as HTMLElement & { props: Map<string, string> };
  };
  const a = cell(), b = cell();
  const s1 = fitLadderChart(a);
  const r = readLadderFit(b)!;
  assert.equal(b.props.size, 0, 'reading writes nothing');
  const s2 = writeLadderFit(b, r);
  assert.equal(s1, s2);
  assert.deepEqual([...a.props], [...b.props]);
  assert.ok(a.props.get('--lad-k') && Number(a.props.get('--lad-k')) < 1, 'scaled to the cell');
});
