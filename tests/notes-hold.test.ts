// The pictures' bytes stand aside while the sheets are laid and come back into every clone (notes-hold.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { holdPictures, STAND_IN, HOLD_MIN_CHARS } from '../src/ui/deck/notes-hold.ts';

class El {
  children: El[] = [];
  tagName: string;
  attrs: Record<string, string>;
  constructor(tagName: string, attrs: Record<string, string> = {}) { this.tagName = tagName; this.attrs = attrs; }
  getAttribute(k: string): string | null { return this.attrs[k] ?? null; }
  setAttribute(k: string, v: string): void { this.attrs[k] = v; }
  clone(): El { const e = new El(this.tagName, { ...this.attrs }); e.children = this.children.map((c) => c.clone()); return e; }
}
const big = (n: string): string => `data:image/jpeg;base64,${n.repeat(HOLD_MIN_CHARS)}`;
const svg = (...hrefs: string[]): El => { const s = new El('svg'); s.children = hrefs.map((h) => new El('image', { href: h, width: '10' })); return s; };
const as = (e: El): Element => e as unknown as Element;

test('a long data-URL picture carries a stand-in while the sheets are laid, and its bytes come back into the figure and its clones', () => {
  const a = big('A'), root = new El('div'), f = svg(a);
  root.children = [f];
  const back = holdPictures(as(root));
  assert.ok(f.children[0]!.getAttribute('href')!.startsWith(STAND_IN), 'a stand-in while laying');
  assert.ok(f.children[0]!.getAttribute('href')!.length < 100);
  const into = new El('div'); into.children = [f.clone(), f.clone()];
  assert.equal(back(as(into)), 2);
  for (const c of into.children) assert.equal(c.children[0]!.getAttribute('href'), a);
});

test('two pictures keep their own bytes, and a short or linked picture is left alone', () => {
  const a = big('A'), b = big('B'), root = new El('div');
  root.children = [svg(a, b), svg('data:image/gif;base64,AAAA'), svg('https://example.org/x.png')];
  const back = holdPictures(as(root));
  assert.equal(root.children[1]!.children[0]!.getAttribute('href'), 'data:image/gif;base64,AAAA');
  assert.equal(root.children[2]!.children[0]!.getAttribute('href'), 'https://example.org/x.png');
  back(as(root));
  assert.equal(root.children[0]!.children[0]!.getAttribute('href'), a);
  assert.equal(root.children[0]!.children[1]!.getAttribute('href'), b);
});
