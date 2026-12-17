// The six ladders on a wide screen stand inside their card: every chart is drawn as much shorter as the lowest one runs past its cell or the card (cell-fit.ts fitLadderRoom, `--lad-cut`).
// layout-check 9 Dec: Lowering portal pressure 13 on a Mac at 1440 x 900, the charts and their readouts cut 38 px at the bottom. Root: the chart's height was its own formula alone and its type is held at 12 px,
// so scaling to the cell's width never shortened it, and the card's zoom stops at the same floor. Node only: the page is stood in for by plain objects.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ladderCut, fitLadderRoom, ladderGrow, LADDER_CUT_MAX, LADDER_GROW_MAX, LADDER_GROW_MARGIN } from '../src/ui/charts/ladder/cell-fit.ts';

type R = { top: number; bottom: number; height: number };
const rect = (top: number, bottom: number): R => ({ top, bottom, height: bottom - top });
function page(opts: { room?: number; panelBottom: number; panelPad: number; rows: { cellBottom: number; ccBottom: number; ccH: number; pad: number }[]; gridH?: number }) {
  const props = new Map<string, string>();
  const grid = {
    style: { getPropertyValue: (k: string) => props.get(k) ?? '', setProperty: (k: string, v: string) => { props.set(k, v); }, removeProperty: (k: string) => { props.delete(k); } },
    offsetHeight: opts.gridH ?? 700, getBoundingClientRect: () => rect(100, 100 + (opts.gridH ?? 700)),
    closest: () => panel, querySelectorAll: () => ccs,
  };
  const panel = { getBoundingClientRect: () => rect(40, opts.panelBottom), offsetHeight: opts.panelBottom - 40, pad: opts.panelPad };
  const cells = opts.rows.map((r) => ({ getBoundingClientRect: () => rect(0, r.cellBottom), pad: r.pad }));
  const ccs = opts.rows.map((r, i) => ({ offsetHeight: r.ccH, getBoundingClientRect: () => rect(r.ccBottom - r.ccH, r.ccBottom), parentElement: cells[i], style: { getPropertyValue: (k: string) => (k === '--lad-s' ? '1' : k === '--lad-k' ? '0.8' : '') } }));
  (globalThis as unknown as { getComputedStyle: (e: { pad: number }) => { paddingBottom: string } }).getComputedStyle = (e) => ({ paddingBottom: `${e.pad}px` });
  return { grid: grid as unknown as HTMLElement, props, room: opts.room ?? opts.panelBottom - 40 };
}

test('a chart past the card by 38 px is drawn shorter by 38 px over the height factor; none past it is left alone', () => {
  const sk = 0.8;
  assert.ok(Math.abs(ladderCut(38, sk, 300) - 38 / sk) < 1e-9);
  assert.equal(ladderCut(0, sk, 300), 0);
  assert.equal(ladderCut(0.9, sk, 300), 0, 'rounding is not an overflow');
  assert.equal(ladderCut(500, sk, 300), (LADDER_CUT_MAX * 300) / sk, 'the plot never collapses');
});

test('the Mac case: the lowest cell stands 38 px past the card\'s foot padding, so the charts are cut by that', () => {
  const { grid, props, room } = page({ panelBottom: 800, panelPad: 20, rows: [{ cellBottom: 440, ccBottom: 430, ccH: 280, pad: 8 }, { cellBottom: 818, ccBottom: 808, ccH: 280, pad: 8 }] });
  const cut = fitLadderRoom(grid, room)!;
  assert.ok(Math.abs(cut - 38 / 0.8) < 1e-6, `cut ${cut}`);
  assert.equal(props.get('--lad-cut'), `${cut.toFixed(2)}px`);
});

test('a card with room is not touched, and a chart past only its own cell is cut by that', () => {
  const fits = page({ panelBottom: 900, panelPad: 20, rows: [{ cellBottom: 440, ccBottom: 432, ccH: 280, pad: 8 }, { cellBottom: 800, ccBottom: 792, ccH: 280, pad: 8 }] });
  assert.equal(fitLadderRoom(fits.grid, fits.room), 0);
  assert.equal(fits.props.has('--lad-cut'), false);
  const own = page({ panelBottom: 900, panelPad: 20, rows: [{ cellBottom: 800, ccBottom: 815, ccH: 280, pad: 8 }] });
  assert.ok(Math.abs(fitLadderRoom(own.grid, own.room)! - 23 / 0.8) < 1e-6);
});

test('a stale cut is dropped before reading (a bigger window gets its height back)', () => {
  const { grid, props, room } = page({ panelBottom: 900, panelPad: 20, rows: [{ cellBottom: 800, ccBottom: 792, ccH: 280, pad: 8 }] });
  props.set('--lad-cut', '40px');
  assert.equal(fitLadderRoom(grid, room), 0);
  assert.equal(props.has('--lad-cut'), false);
});

// Mohammad, 11 Dec (Sites 11, a 1851 x 1153 window): the six charts were squashed, drawn 2.6 wide to 1 high where the instrument's own shape is 1.7 to 1. Root: the cut was judged against the card's height as it
// stood, and the card stood at a height from before its charts were drawn (the card it replaced, a first measure); the cut that height forced was measured into the card, the card hugged it (668 px of the 1008 it may take),
// and every later pass judged the cut against that hugged card, so it never let go. The room is what the card MAY take (the plan's maxH), never what it stands at.
test('a card standing short of its room (a height from before) does not cut the charts: the room it may take is judged', () => {
  // the card stands 339 px tall (the stand-in height), its lowest cell stands 517 px past that, and the screen lets it be 1008 px tall
  const rows = [{ cellBottom: 700, ccBottom: 692, ccH: 250, pad: 8 }, { cellBottom: 1000, ccBottom: 992, ccH: 250, pad: 8 }];
  const old = page({ panelBottom: 379, panelPad: 20, rows });
  assert.ok(fitLadderRoom(old.grid, old.room)! > 0, 'judged against the card as it stands, the charts are cut: the bug');
  const now = page({ panelBottom: 379, panelPad: 20, rows });
  assert.equal(fitLadderRoom(now.grid, 1008), 0, 'judged against the room it may take, nothing is cut');
  assert.equal(now.props.has('--lad-cut'), false);
});

test('the room is where a chart is cut: content past the card\'s tallest is cut by that, whatever height the card stands at now', () => {
  // top at 40, room 700, foot padding 20: the card's room ends at 720; the lowest cell stands 38 px past 720 - 8 (its own padding is inside the cell)
  const { grid } = page({ panelBottom: 900, panelPad: 20, rows: [{ cellBottom: 440, ccBottom: 432, ccH: 280, pad: 8 }, { cellBottom: 758, ccBottom: 750, ccH: 280, pad: 8 }] });
  const cut = fitLadderRoom(grid, 700)!;
  assert.ok(Math.abs(cut - 38 / 0.8) < 1e-6, `cut ${cut}`);
});

test('a card with room to spare gives it to the charts, split over its rows and never past the cap; no room, no grow', () => {
  assert.equal(ladderGrow(LADDER_GROW_MARGIN, 2, 0.8, 200), 0, 'the margin alone is not spare room');
  assert.ok(Math.abs(ladderGrow(86, 2, 0.8, 200) - (86 - LADDER_GROW_MARGIN) / 2 / 0.8) < 1e-9);
  assert.equal(ladderGrow(900, 2, 0.8, 200), (LADDER_GROW_MAX * 200) / 0.8, 'the plot keeps the instrument\'s look');
  const spare = page({ panelBottom: 900, panelPad: 20, rows: [{ cellBottom: 440, ccBottom: 432, ccH: 280, pad: 8 }, { cellBottom: 720, ccBottom: 712, ccH: 280, pad: 8 }] });
  assert.equal(fitLadderRoom(spare.grid, spare.room, false), 0);
  assert.equal(spare.props.has('--lad-grow'), false, 'a card with words above is left as it was');
});

test('a card with no words above its charts writes the grow and returns it negative', () => {
  const p = page({ room: 800, panelBottom: 900, panelPad: 20, rows: [{ cellBottom: 440, ccBottom: 432, ccH: 280, pad: 8 }, { cellBottom: 720, ccBottom: 712, ccH: 280, pad: 8 }] });
  const got = fitLadderRoom(p.grid, p.room, true)!;
  assert.ok(got < 0 && p.props.get('--lad-grow') === `${(-got).toFixed(2)}px`, `${got}`);
  assert.equal(p.props.has('--lad-cut'), false);
});
