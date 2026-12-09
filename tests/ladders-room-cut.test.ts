// The six ladders on a wide screen stand inside their card: every chart is drawn as much shorter as the lowest one runs past its cell or the card (cell-fit.ts fitLadderRoom, `--lad-cut`).
// layout-check 9 Dec: Lowering portal pressure 13 on a Mac at 1440 x 900, the charts and their readouts cut 38 px at the bottom. Root: the chart's height was its own formula alone and its type is held at 12 px,
// so scaling to the cell's width never shortened it, and the card's zoom stops at the same floor. Node only: the page is stood in for by plain objects.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ladderCut, fitLadderRoom, LADDER_CUT_MAX } from '../src/ui/charts/ladder/cell-fit.ts';

type R = { top: number; bottom: number; height: number };
const rect = (top: number, bottom: number): R => ({ top, bottom, height: bottom - top });
function page(opts: { panelBottom: number; panelPad: number; rows: { cellBottom: number; ccBottom: number; ccH: number; pad: number }[]; gridH?: number }) {
  const props = new Map<string, string>();
  const grid = {
    style: { getPropertyValue: (k: string) => props.get(k) ?? '', setProperty: (k: string, v: string) => { props.set(k, v); }, removeProperty: (k: string) => { props.delete(k); } },
    offsetHeight: opts.gridH ?? 700, getBoundingClientRect: () => rect(100, 100 + (opts.gridH ?? 700)),
    closest: () => panel, querySelectorAll: () => ccs,
  };
  const panel = { getBoundingClientRect: () => rect(40, opts.panelBottom), pad: opts.panelPad };
  const cells = opts.rows.map((r) => ({ getBoundingClientRect: () => rect(0, r.cellBottom), pad: r.pad }));
  const ccs = opts.rows.map((r, i) => ({ offsetHeight: r.ccH, getBoundingClientRect: () => rect(r.ccBottom - r.ccH, r.ccBottom), parentElement: cells[i], style: { getPropertyValue: (k: string) => (k === '--lad-s' ? '1' : k === '--lad-k' ? '0.8' : '') } }));
  (globalThis as unknown as { getComputedStyle: (e: { pad: number }) => { paddingBottom: string } }).getComputedStyle = (e) => ({ paddingBottom: `${e.pad}px` });
  return { grid: grid as unknown as HTMLElement, props };
}

test('a chart past the card by 38 px is drawn shorter by 38 px over the height factor; none past it is left alone', () => {
  const sk = 0.8;
  assert.ok(Math.abs(ladderCut(38, sk, 300) - 38 / sk) < 1e-9);
  assert.equal(ladderCut(0, sk, 300), 0);
  assert.equal(ladderCut(0.9, sk, 300), 0, 'rounding is not an overflow');
  assert.equal(ladderCut(500, sk, 300), (LADDER_CUT_MAX * 300) / sk, 'the plot never collapses');
});

test('the Mac case: the lowest cell stands 38 px past the card\'s foot padding, so the charts are cut by that', () => {
  const { grid, props } = page({ panelBottom: 800, panelPad: 20, rows: [{ cellBottom: 440, ccBottom: 430, ccH: 280, pad: 8 }, { cellBottom: 818, ccBottom: 808, ccH: 280, pad: 8 }] });
  const cut = fitLadderRoom(grid)!;
  assert.ok(Math.abs(cut - 38 / 0.8) < 1e-6, `cut ${cut}`);
  assert.equal(props.get('--lad-cut'), `${cut.toFixed(2)}px`);
});

test('a card with room is not touched, and a chart past only its own cell is cut by that', () => {
  const fits = page({ panelBottom: 900, panelPad: 20, rows: [{ cellBottom: 440, ccBottom: 432, ccH: 280, pad: 8 }, { cellBottom: 800, ccBottom: 792, ccH: 280, pad: 8 }] });
  assert.equal(fitLadderRoom(fits.grid), 0);
  assert.equal(fits.props.has('--lad-cut'), false);
  const own = page({ panelBottom: 900, panelPad: 20, rows: [{ cellBottom: 800, ccBottom: 815, ccH: 280, pad: 8 }] });
  assert.ok(Math.abs(fitLadderRoom(own.grid)! - 23 / 0.8) < 1e-6);
});

test('a stale cut is dropped before reading (a bigger window gets its height back)', () => {
  const { grid, props } = page({ panelBottom: 900, panelPad: 20, rows: [{ cellBottom: 800, ccBottom: 792, ccH: 280, pad: 8 }] });
  props.set('--lad-cut', '40px');
  assert.equal(fitLadderRoom(grid), 0);
  assert.equal(props.has('--lad-cut'), false);
});
