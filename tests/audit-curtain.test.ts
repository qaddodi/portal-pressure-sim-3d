// The audit's cover: one per page, over the app, with the panel raised above it; a second ask shares it and only the maker takes it down.
import { test } from 'node:test';
import assert from 'node:assert/strict';

interface El { id: string; style: { cssText: string; zIndex: string }; children: El[]; textContent: string; attrs: Record<string, string>; setAttribute(k: string, v: string): void; append(...c: El[]): void; remove(): void; querySelector(q: string): El | null }
const made: El[] = [];
const mk = (): El => {
  const e: El = {
    id: '', style: { cssText: '', zIndex: '' }, children: [], textContent: '', attrs: {},
    setAttribute(k, v) { e.attrs[k] = v; }, append(...c) { e.children.push(...c); },
    remove() { const i = made.indexOf(e); if (i >= 0) made.splice(i, 1); },
    querySelector(q) { return e.children.find((c) => q.includes('data-curtain-text') && 'data-curtain-text' in c.attrs) ?? null; },
  };
  return e;
};
const panel = mk(); panel.id = 'au-root';
Object.assign(globalThis, {
  document: {
    getElementById: (id: string) => (id === 'au-root' ? panel : made.find((e) => e.id === id) ?? null),
    createElement: mk,
    body: { append: (e: El) => { made.push(e); } },
  },
});
const { raiseCurtain } = await import('../src/ui/debug/audit/curtain.ts');

test('the cover is opaque, takes every touch, and the panel stands above it', () => {
  const c = raiseCurtain();
  const el = made.find((e) => e.id === 'capture-curtain')!;
  assert.ok(el, 'a cover is on the page');
  assert.match(el.style.cssText, /position:fixed;inset:0/);
  assert.match(el.style.cssText, /background:#0f0f12/);
  assert.match(el.style.cssText, /touch-action:none/);
  assert.ok(Number(panel.style.zIndex) > 2147483000, 'the panel is above the cover');
  c.down();
});

test('a second ask shares the cover; only the one that made it takes it down', () => {
  const first = raiseCurtain(), second = raiseCurtain();
  assert.equal(made.filter((e) => e.id === 'capture-curtain').length, 1);
  second.down();
  assert.equal(made.filter((e) => e.id === 'capture-curtain').length, 1, 'the sharer leaves it up');
  first.down();
  assert.equal(made.filter((e) => e.id === 'capture-curtain').length, 0);
  assert.equal(panel.style.zIndex, '', 'the panel is put back');
});
