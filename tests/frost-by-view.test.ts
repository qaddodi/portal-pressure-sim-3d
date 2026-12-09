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
