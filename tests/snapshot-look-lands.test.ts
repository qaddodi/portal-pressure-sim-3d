import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLookGlide } from '../src/looks/glide.ts';
import { applyLook } from '../src/looks/looks.ts';
import { lookInForce } from '../src/debug/snapshot/look-lands.ts';

// The first picture of a run whose look differs from the page's own: the change is eased inside a View Transition and lands frames later, so a ticket made before it is not true
// when its check reads `html.dataset.look` again ("the camera, size or look changed", capture e97a66f2, 01-hvpg 13). The wait the host's `ui` step makes ends on this reading.
(globalThis as { document?: unknown }).document ??= { querySelector: () => null, querySelectorAll: () => [] };
const rootOf = () => { const style = new Map<string, string>(); return { dataset: {} as Record<string, string | undefined>, style: { setProperty: (k: string, v: string) => { style.set(k, v); }, removeProperty: (k: string) => { style.delete(k); }, colorScheme: '' } }; };

test('a look eased in a View Transition is not in force until the transition paints it', () => {
  const root = rootOf();
  let paint: (() => Promise<void>) | null = null;
  const glide = createLookGlide({ still: () => false, drawn: () => Promise.resolve(), transition: (apply) => { paint = apply; } });
  glide.onLook((id) => applyLook(id, root as never));
  glide.change('dark');
  assert.equal(root.dataset.look, 'dark', 'the first look is applied at once');
  glide.change('light');
  assert.equal(lookInForce('light', root), false, 'asked, queued behind the browser\'s old-picture step: not in force');
  void paint!();
  assert.equal(lookInForce('light', root), true, 'painted: in force');
  assert.equal(lookInForce('dark', root), false);
});

test('a choice of "system" is nothing to wait for', () => {
  assert.equal(lookInForce('system', rootOf()), true);
});
