// Print notes never holds the app's main thread for long (owner, 15 Dec 2026: "the app freezes while the printing is preparing?"). The PDF is made in a frame of the app's own origin, so its
// work runs on the app's one main thread; the rule is that long work takes turns (src/clock/slice.ts): it asks `due()` between small steps and rests in a task of its own when its turn is spent.
// Pinned here: the turns themselves (no turn runs past its length by more than one step; every turn rests), and that a page's pictures are written in steps of at most SPLIT_STEP pixels with a
// place to rest between them, the same bytes as in one go. The sheet walk (notes-paint.ts) is a generator run by `inTurns` the same way; it needs a laid-out page, so the browser runs it.
// Run: node --test tests/notes-turns.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inTurns, turns, TURN_MS } from '../src/clock/slice.ts';
import { STEP_CAP_MS } from '../src/clock/budget.ts';
import { PdfFile } from '../src/ui/deck/pdf-file.ts';
import { PdfFonts, type FontData, type FontFiles } from '../src/ui/deck/pdf-fonts.ts';
import { PdfDraw } from '../src/ui/deck/pdf-draw.ts';
import { addPage, closePdf, splitPixels, splitSteps, SPLIT_STEP } from '../src/ui/deck/pdf-page.ts';

const dir = new URL('../public/fonts/pdf/', import.meta.url);
const files: FontFiles = { data: async (id) => JSON.parse(readFileSync(new URL(`${id}.json`, dir), 'utf8')) as FontData, file: async (id) => new Uint8Array(readFileSync(new URL(`${id}.ttf`, dir))) };

/** A clock that moves only when the work says so, and a next task that is counted. */
function fake() {
  let t = 0, rests = 0;
  return { now: () => t, step: (ms: number) => { t += ms; }, next: async () => { rests++; }, get rests() { return rests; } };
}

test('a turn lasts the background step cap, never more than one step past it, and the work rests between turns', async () => {
  assert.equal(TURN_MS, STEP_CAP_MS, 'a turn of long work holds the page no longer than any other background step');
  const c = fake(), turn = turns({ now: c.now, next: c.next });
  function* work(): Generator<void, string, void> { for (let i = 0; i < 100; i++) { c.step(3); yield; } return 'done'; }
  assert.equal(await inTurns(work(), turn), 'done', 'the walk runs to its end and gives back what it made');
  assert.ok(turn.longest <= TURN_MS + 3, `the longest turn was ${turn.longest} ms (a turn may run over by one 3 ms step, no more)`);
  assert.equal(c.rests, Math.ceil(300 / 9) - 1, 'it rested every three steps (9 ms is the first time at or past 8)');
  assert.equal(turn.turns, c.rests + 1, 'a rest starts a new turn');
});

test('give() rests only when the turn is spent', async () => {
  const c = fake(), turn = turns({ now: c.now, next: c.next });
  assert.equal(turn.give(), null, 'a fresh turn does not rest');
  c.step(TURN_MS);
  const p = turn.give();
  assert.ok(p, 'a spent turn rests');
  await p;
  assert.equal(c.rests, 1);
  assert.equal(turn.due(), false, 'and the next turn starts fresh');
});

test('a picture is split in steps of SPLIT_STEP pixels with a place to rest between them, and the bytes are the same as in one go', async () => {
  const w = 1024, h = 700, rgba = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < rgba.length; i++) rgba[i] = (i * 2654435761) >>> 24;
  let steps = 0;
  const walk = splitSteps({ w, h, rgba });
  let r = walk.next();
  while (!r.done) { steps++; r = walk.next(); }
  assert.equal(steps, Math.ceil((w * h) / SPLIT_STEP) - 1, 'one place to rest between every two steps of SPLIT_STEP pixels');
  const once = splitPixels({ w, h, rgba });
  assert.deepEqual(r.value.rgb, once.rgb, 'the colour is the same');
  assert.deepEqual(r.value.alpha, once.alpha, 'the transparency is the same');
});

test('a page with a large picture rests between the picture\'s steps when its turn is spent', async () => {
  const w = 1200, h = 900, rgba = new Uint8ClampedArray(w * h * 4).fill(200);
  const pdf = new PdfFile(), pagesId = pdf.reserve(), fonts = new PdfFonts(files, pdf);
  const d = new PdfDraw(fonts, { left: 0, top: 0, width: 400, height: 400 }, () => ({ w, h, rgba }));
  d.drawImage({} as CanvasImageSource, 10, 20, 100, 60);
  // (a turn that is always spent: every place the page could rest, it does)
  let rests = 0;
  const turn = turns({ ms: 0, next: async () => { rests++; } });
  const page = await addPage(pdf, pagesId, d, { turn });
  closePdf(pdf, pagesId, [page], 'x');
  assert.ok(rests >= Math.ceil((w * h) / SPLIT_STEP), `the page rested ${rests} times for a ${w} x ${h} picture: never the whole picture in one task`);
});
