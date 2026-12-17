// The post-layout final fill pass (src/ui/deck/notes-pages.ts fillSheets):
// after pagination locks page breaks, measures empty space on every non-last sheet and grows plate figures
// and outer-column figures (into bleed) to consume it without ever overflowing or adding a page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Doc } from './notes-wrap-dom.ts';
import { modelOf, PAPERS, parse } from './notes-model-dom.ts';
import { fillSheets, sheetBox } from '../src/ui/deck/notes-pages.ts';
import { BLEED_AIR_MM, BLEED_MAX_MM } from '../src/ui/deck/notes-wrap.ts';
import { sheetBlank } from '../src/ui/deck/notes-blank.ts';
import { inkAttr, wrapAttr } from '../src/ui/deck/figures/wrap.ts';

const box = sheetBox();
const px = (e: HTMLElement, k: 'offsetHeight' | 'clientHeight' | 'clientWidth'): number => (e as unknown as Record<string, number>)[k] ?? 0;

test('fillSheets grows a plate figure into empty page foot without overflowing or adding a page', () => {
  const doc = new Doc();
  doc.model = modelOf(PAPERS.letter, doc);
  const host = parse(doc, `
    <div class="sheets">
      <div class="sheet">
        <div class="band plate-band">
          <section class="slide plate at-c">
            <div class="plate-body" style="--fw:100mm;--fh:85mm;--fx:43mm">
              <figure class="fig"><div class="fig-pic"><svg viewBox="0 0 400 300"></svg></div></figure>
              <div class="plate-text"></div>
            </div>
          </section>
        </div>
        <p class="sheet-foot"><span>Credit</span><span class="n">1</span></p>
      </div>
      <div class="sheet">
        <div class="cols"><div class="col"><p>Last page</p></div><div class="col"></div></div>
        <p class="sheet-foot"><span>Credit</span><span class="n">2</span></p>
      </div>
    </div>
  `).children[0]!;
  const sheet0 = host.children[0]!;
  const body = sheet0.children[0]!.children[0]!.children[0]!;
  const beforeBlank = sheetBlank(sheet0 as unknown as HTMLElement, box, false, px, false).blank;
  const beforeFw = parseFloat(body.vars['--fw'] ?? '0');

  fillSheets(host as unknown as HTMLElement, box);

  const afterBlank = sheetBlank(sheet0 as unknown as HTMLElement, box, false, px, false).blank;
  const afterFw = parseFloat(body.vars['--fw'] ?? '0');
  assert.equal(host.children.length, 2, 'never adds a page');
  assert.ok(afterFw > beforeFw + 40, `plate figure grew substantially (${beforeFw} -> ${afterFw} mm)`);
  assert.ok(afterBlank < beforeBlank - 0.15, `page blank dropped (${(beforeBlank * 100).toFixed(1)}% -> ${(afterBlank * 100).toFixed(1)}%)`);
});

test('fillSheets bleeds an outer-column figure into the margin when its column has blank space below it', () => {
  const doc = new Doc();
  doc.model = modelOf(PAPERS.letter, doc);
  const grid = new Uint8Array(100);
  for (let y = 2; y < 8; y++) for (let x = 2; x < 8; x++) grid[y * 10 + x] = 1;
  const ink = inkAttr(grid, 10, 10);
  // (the outline from each edge reaches 0.8 of the width: 0.2 of it is free at the left, the bled side; a figure that says nothing of its outline never bleeds)
  const outline = (v: number): string => wrapAttr(Array(8).fill(v));
  const host = parse(doc, `
    <div class="sheets">
      <div class="sheet">
        <div class="cols">
          <div class="col">
            <figure class="fig"><div class="fig-pic"><svg viewBox="0 0 300 250" data-ink="${ink}" data-wrap="${outline(0.8)}" data-wrap-l="${outline(0.8)}"></svg></div><figcaption class="fig-key">Caption</figcaption></figure>
          </div>
          <div class="col"><p>Right column text</p></div>
        </div>
        <p class="sheet-foot"><span>Credit</span><span class="n">1</span></p>
      </div>
      <div class="sheet">
        <div class="cols"><div class="col"><p>Last</p></div><div class="col"></div></div>
        <p class="sheet-foot"><span>Credit</span><span class="n">2</span></p>
      </div>
    </div>
  `).children[0]!;
  const sheet0 = host.children[0]!;
  const fig = sheet0.children[0]!.children[0]!.children[0]!;
  fillSheets(host as unknown as HTMLElement, box);

  assert.equal(fig.getAttribute('data-bleed-side'), 'l', 'left column bleeds into left margin');
  assert.ok(Number(fig.getAttribute('data-bleed')) >= 10, `bleed mm set (${fig.getAttribute('data-bleed')})`);
});

test('fillSheets never spreads a plate figure over a strip it draws on, nor past the printer-safe edge', () => {
  const doc = new Doc();
  doc.model = modelOf(PAPERS.letter, doc);
  const grid = new Uint8Array(100);
  const plate = (free: number): { host: ReturnType<typeof parse>; body: ReturnType<typeof parse> } => {
    const from = Math.round(free * 10);
    for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) grid[y * 10 + x] = x >= from && x < 10 - from ? 1 : 0;
    const ink = inkAttr(grid, 10, 10), reach = Array(8).fill(1 - free).join(',');
    const host = parse(doc, `
      <div class="sheets">
        <div class="sheet">
          <div class="band plate-band">
            <section class="slide plate at-c">
              <div class="plate-body" style="--fw:100mm;--fh:85mm;--fx:43mm">
                <figure class="fig"><div class="fig-pic"><svg viewBox="0 0 400 300" data-ink="${ink}" data-wrap="${reach}" data-wrap-l="${reach}"></svg></div></figure>
                <div class="plate-text"></div>
              </div>
            </section>
          </div>
          <p class="sheet-foot"><span>Credit</span><span class="n">1</span></p>
        </div>
        <div class="sheet"><div class="cols"><div class="col"><p>Last</p></div><div class="col"></div></div><p class="sheet-foot"><span>Credit</span><span class="n">2</span></p></div>
      </div>
    `).children[0]!;
    return { host, body: host.children[0]!.children[0]!.children[0]!.children[0]! };
  };
  const page = box.w - 2 * box.pad[1];
  // (a drawing to both edges: it grows to the type area's width and no further)
  const full = plate(0);
  fillSheets(full.host as unknown as HTMLElement, box);
  assert.equal(full.body.getAttribute('data-bleed-both'), null, 'a figure drawn to its edges does not bleed');
  assert.ok(parseFloat(full.body.vars['--fw'] ?? '0') <= page + 0.5, `held to the type area (${full.body.vars['--fw']} mm of ${page})`);
  // (a drawing with a wide empty strip at each side: it may bleed, by the strip and no more than BLEED_MAX_MM each side)
  const roomy = plate(0.3);
  fillSheets(roomy.host as unknown as HTMLElement, box);
  const fw = parseFloat(roomy.body.vars['--fw'] ?? '0'), bl = Number(roomy.body.getAttribute('data-bleed-both') ?? 0);
  assert.ok(bl <= BLEED_MAX_MM + 1e-6, `bleed ${bl} mm stays within the printer-safe edge`);
  assert.ok(0.3 * fw - BLEED_AIR_MM >= bl - 1e-6, `bleed ${bl} mm lies over the free strip (${(0.3 * fw).toFixed(1)} mm)`);
  assert.ok(fw <= page + 2 * BLEED_MAX_MM + 0.5);
});
