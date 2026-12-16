// A column figure set narrower than its column while the column was laid is grown back once its sheet is laid, and again once every sheet is finished (owner, 16 Dec, ten-years Letter
// p8, Fig. 17 at 55% of its column: "wtf empty. bigger figure"). notes-pages.ts growNarrowIn: the widest width up to the column's that keeps its column whole, the sheet no taller and its
// foot still. Pinned on Letter, the one paper the notes print on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { colOf, roomOf } from '../src/ui/deck/notes-wrap.ts';
import { GROW_MM, growNarrowIn, paginate, sheetBox } from '../src/ui/deck/notes-pages.ts';
import { Doc, El, all, block, el } from './notes-wrap-dom.ts';

const asEl = (e: El): HTMLElement => e as unknown as HTMLElement;
const box = sheetBox('letter', false), colW = colOf(roomOf(box).w);
const num = (e: El, k: string): number => Number((e as unknown as Record<string, unknown>)[k]) || 0;
const over = (c: El): boolean => num(c, 'scrollHeight') > num(c, 'clientHeight') + 0.5;

test('a squeezed column figure grows back to the widest width its column and sheet keep, never past the column or into an overflow', () => {
  const d = new Doc();
  // (a figure prints taller as it is set wider: 300 px tall at a column's width)
  Object.assign(d, { figPx: 300, figAtMm: colW });
  const blocks = [2, 40, 6, 70, 3, 25, 55, 4].map((n, i) => block(d, { say: n, fig: { aspect: [0.8, 1.25, 1.6][i % 3] } }));
  const full = el(d, 'section', 'layout full', 0, el(d, 'header', 'cover', 160), ...blocks, el(d, 'p', 'foot', 20));
  d.body.append(el(d, 'main', '', 0, full));
  paginate(d as unknown as Document, asEl(full), { box, head: 'Talk', label: 'Lecture notes' });
  const sheets = all(full).filter((e) => e.classList.contains('sheet'));
  let grown = 0, tried = 0;
  for (const sh of sheets.slice(0, -1)) {
    for (const c of all(sh).filter((e) => e.parentElement?.classList.contains('cols'))) {
      if (over(c)) continue;
      for (const f of all(c).filter((e) => e.tagName === 'figure')) {
        // (squeezed as the column's laying squeezes a figure, to 40% of the column)
        const before = f.style.getPropertyValue('width');
        f.style.setProperty('width', `${(0.4 * colW).toFixed(1)}mm`);
        if (over(c)) { if (before) f.style.setProperty('width', before); else f.style.removeProperty('width'); continue; }
        tried++;
        growNarrowIn(asEl(sh), colW);
        const w = parseFloat(f.style.getPropertyValue('width'));
        assert.ok(w <= colW + 0.06, 'never wider than its column');
        assert.ok(!over(c), 'its column stays whole');
        // (and no wider width would still have fitted: a step more overflows, or it is at the column's width)
        if (w < colW - 0.5) {
          f.style.setProperty('width', `${Math.min(colW, w + GROW_MM).toFixed(1)}mm`);
          assert.ok(over(c), 'grown as far as it fits');
          f.style.setProperty('width', `${w.toFixed(1)}mm`);
        }
        if (w > 0.4 * colW + 0.5) grown++;
        if (before) f.style.setProperty('width', before); else f.style.removeProperty('width');
      }
    }
  }
  assert.ok(tried > 0, 'some column figure was squeezed');
  assert.ok(grown > 0, `a squeezed figure with room grows back (${grown} of ${tried})`);
});
