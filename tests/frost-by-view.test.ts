// The page's root says which view the figure is in (`data-fig-view`), so glass.css can lay a stronger frost over the lobule and the sinusoid (his yes, 9 Dec 2026).
import test from 'node:test';
import assert from 'node:assert/strict';

test('the root follows the shell view, from the start and on every change, and stops when let go', async () => {
  const root = { dataset: {} as Record<string, string> };
  (globalThis as { document?: unknown }).document = { documentElement: root };
  const { useShell } = await import('../src/ui/shell/store.ts');
  const { watchFrost } = await import('../src/ui/shell/frost-by-view.ts');
  useShell.setState({ view: 'anatomic' });
  const off = watchFrost();
  assert.equal(root.dataset.figView, 'anatomic');
  for (const v of ['lobule', 'sinusoid', 'circuit'] as const) { useShell.setState({ view: v }); assert.equal(root.dataset.figView, v); }
  off();
  useShell.setState({ view: 'lobule' });
  assert.equal(root.dataset.figView, 'circuit', 'let go: it no longer follows');
});

test('a menu or sheet over the open test screen is marked for the heavier frost; one beside it is not', async () => {
  const { markOverScreen } = await import('../src/ui/shell/frost-by-view.ts');
  const boxed = (left: number, right: number, away = false) => ({
    marked: false, toggleAttribute(_: string, on: boolean) { this.marked = on; },
    getBoundingClientRect: () => ({ left, right, top: 0, bottom: 100 }), closest: () => (away ? {} : null),
  });
  let card: ReturnType<typeof boxed> | null = boxed(900, 1400);
  (globalThis as { document?: unknown }).document = { querySelector: () => card };
  const mark = (el: ReturnType<typeof boxed>, sheet: boolean): boolean => { markOverScreen(el as unknown as HTMLElement, sheet); return el.marked; };
  assert.equal(mark(boxed(800, 1000), false), true, 'a floating menu that overlaps the card');
  assert.equal(mark(boxed(0, 300), false), false, 'a floating menu beside it');
  assert.equal(mark(boxed(0, 300), true), true, 'a sheet covers the card');
  card = boxed(900, 1400, true);
  assert.equal(mark(boxed(800, 1000), true), false, 'a talk has put the card away');
  card = null;
  assert.equal(mark(boxed(800, 1000), true), false, 'no test screen open');
});
