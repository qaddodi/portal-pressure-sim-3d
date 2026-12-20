import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { scrollEdges } from '../src/ui/surface/scroll-edges.ts';
import { closes } from '../src/ui/shell/sheet-swipe.ts';
// @ts-ignore plain JS copied
import { SHEET_CLOSE_PX, SHEET_CLOSE_SHARE } from '../src/ui/tests/kit/ease.js';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('a let-go closes the sheet past a short pull down or on a flick, and eases back otherwise (swipeSheet rules)', () => {
  const H = 600, short = Math.min(SHEET_CLOSE_PX, H * SHEET_CLOSE_SHARE);
  assert.equal(closes(short + 5, 0.05, 0.05, H), true, 'past the short way');
  assert.equal(closes(short - 10, 0.05, 0.05, H), false, 'a short slow pull eases back');
  assert.equal(closes(50, 1.6, 0.4, H), true, 'a quick flick closes even a short pull');
  assert.equal(closes(30, 1.6, 0.4, H), false, 'but not one shorter than 40 px');
  assert.equal(closes(-120, 0, 0, H), false, 'a pull up never closes');
  assert.equal(closes(0, 0, 0, H), false);
  assert.equal(closes(H * SHEET_CLOSE_SHARE * 0.9, 0.05, 0.05, 80), true, 'a short sheet closes by its own share of its height');
});

test('every phone sheet takes a pull: a menu, a dialog and the timeline chart the close-only swipe, every panel the one pull with Peek, Half and Full', () => {
  assert.match(read('src/ui/bigtime/TimelineSheet.tsx'), /useSheetSwipe\(ref, \(\) => useShell\.getState\(\)\.close\(\), sheetMode\)/);
  // every menu (the main menu, Settings, the popovers, the slide list) takes it through the one menu shell
  assert.match(read('src/ui/surface/Menu.tsx'), /useSheetSwipe\(ref, close, \(\) => sheet, shown\)/);
  assert.match(read('src/ui/menu/UMenu.tsx'), /useMenu\('menu'/);
  // (the panels: surface/use-sheet.ts usePanelSheet over the one pull, surface/sheet-pull.ts; a frame that is a panel takes it instead of the close-only swipe)
  assert.match(read('src/ui/treat/TreatCard.tsx'), /usePanelSheet\(\{ ref, on: thumb && open,/);
  assert.match(read('src/ui/action/ActionCard.tsx'), /usePanelSheet\(\{ ref, on: bottom && open,/);
  assert.match(read('src/ui/case/StopCard.tsx'), /usePanelSheet\(\{ ref: card, on,/);
  // (History, Compare and Why are panels of the panel shell since stage 2: its plain panel takes their stops)
  assert.match(read('src/ui/surface/Panel.tsx'), /useFrameSheet\(id, ref, open\)[\s\S]*useSheetSwipe\(ref, [^\n]*, !sheet\)/);
  assert.match(read('src/ui/surface/use-sheet.ts'), /attachSheetPull\(card, pos,/);
  for (const f of ['src/ui/treat/TreatCard.tsx', 'src/ui/action/ActionCard.tsx', 'src/ui/case/StopCard.tsx']) assert.ok(!/useSheetSwipe\(/.test(read(f)), `${f}: a panel has the one pull, not the close-only swipe`);
});

test('no sheet has its own head-only drag written to the style any more (the one swipe is shell/sheet-swipe.ts)', () => {
  const bad: string[] = [];
  const walk = (d: URL) => { for (const n of readdirSync(d)) { const u = new URL(n, d); if (statSync(u).isDirectory()) walk(new URL(n + '/', d)); else if (/\.tsx$/.test(n) && /style\.transform = `translateY\(\$\{Math\.max\(0,/.test(readFileSync(u, 'utf8'))) bad.push(u.pathname); } };
  walk(new URL('../src/', import.meta.url));
  assert.deepEqual(bad, []);
});

test('the swipe moves the sheet by `translate` and makes the stylesheet give its own entrance and exit way', () => {
  const src = read('src/ui/shell/sheet-swipe.ts');
  assert.match(src, /el\.style\[prop\]/);
  assert.match(src, /`0px \$\{v\}px`/);
  assert.ok(!/requestAnimationFrame/.test(src), 'the one clock');
  const css = read('src/ui/shell/sheet-swipe.css');
  assert.match(css, /\[data-pulling\], \[data-swiped\] \{ transition: none !important; animation: none !important; \}/);
  assert.match(css, /\[data-pulled\] \{ animation: none !important; \}/);
  assert.match(src, /pointerType === 'mouse'/, 'a mouse is not a swipe');
});

test('a phone\'s shell sheet is laid like the thumb sheets (inset the one phone edge, 8 px, rounded all round) and its close button has a 44 px target', () => {
  const css = read('src/ui/shell/shell.css');
  const rule = /\.sh-root\[data-bottom="true"\]\[data-mode="free"\] \.sh-sheet \{([^}]*)\}/.exec(css)![1]!;
  // (an upright iPad sets --sh-col-l / --sh-col-r to its 70 % column, docs/approved/sheet-stops.md, bug hunt S5; a phone stands at the one phone edge, --edge-phone, 4 Dec UI review L-05)
  assert.match(rule, /left: var\(--sh-col-l, calc\(var\(--safe-l, 0px\) \+ var\(--edge-phone\)\)\) !important; right: var\(--sh-col-r, calc\(var\(--safe-r, 0px\) \+ var\(--edge-phone\)\)\) !important/);
  assert.match(rule, /border-radius: var\(--r-card\)/);
  // (its X is the one panel head's CloseX, the icon Button, 44 px visible on touch by --hit: tests/one-close-tap.test.ts)
  assert.match(read('src/ui/surface/Panel.tsx'), /export function ShellPanel[\s\S]*?<PanelHead /);
  assert.match(read('src/ui/surface/parts.tsx'), /<Button kind="icon" icon="close"/);
  assert.doesNotMatch(css, /\.sh-x\b/, 'the old shell X is gone');
});

test('the shell\'s own small controls reach 44 px for a thumb by a visibly taller box, never a hit area (3 Dec review 06 F1, F2)', () => {
  assert.match(read('src/ui/action/ActionCard.tsx'), /<CloseX className="ac-x"/);
  assert.match(read('src/ui/compare/CompareUi.tsx'), /<Seg /);   // (the Compare switch is the shared Seg, at --hit)
});

test('every phone sheet draws the 36 x 4 grab bar (the action card has its own, the same size), and the menu and the popover-sheets are wired to the swipe', () => {
  // (the one bar is surface/parts.tsx GrabBar: lint surface-outside-shell keeps the class in src/ui/surface/, and the Chart's sheet draws that one; nothing is raised over the chart)
  assert.match(read('src/ui/surface/parts.tsx'), /className="sh-grabbar"/);
  assert.match(read('src/ui/bigtime/TimelineSheet.tsx'), /<GrabBar \/>/);
  // (every panel's sheet draws it with its button, the one grab bar: surface/parts.tsx SheetGrab)
  for (const f of ['src/ui/surface/Panel.tsx', 'src/ui/treat/TreatCard.tsx', 'src/ui/action/ActionCard.tsx']) assert.match(read(f), /<SheetGrab /, f);
  assert.match(read('src/ui/surface/parts.tsx'), /className=\{`sf-grab\$\{/);
  // every menu draws the one GrabBar through its shell, and none draws a bar of its own (UMenu drew two: .um-grab and .sh-grabbar)
  assert.match(read('src/ui/surface/Menu.tsx'), /\{h\.grab && <GrabBar \/>\}/);
  for (const f of ['src/ui/menu/UMenu.tsx', 'src/ui/shell/Menu.tsx', 'src/ui/shell/ShowMenu.tsx', 'src/ui/deck/JumpList.tsx']) assert.ok(!/sh-grabbar|um-grab/.test(read(f)), f);
  // (the bar's size and ink are the grab tokens, held for every bar by tests/grab-bar.test.ts)
  assert.match(read('src/ui/surface/Menu.tsx'), /useSheetSwipe\(ref, /);
});

test('every phone menu is pulled down to close: Search, and every menu of the one shell (main menu, Settings, Help, From readings, Layers, Blood, lens, speed, jump to, slide list)', async () => {
  const { readFileSync } = await import('node:fs');
  const shell = readFileSync('src/ui/surface/Menu.tsx', 'utf8'), search = readFileSync('src/ui/search/SearchSheet.tsx', 'utf8'), swipe = readFileSync('src/ui/shell/sheet-swipe.ts', 'utf8');
  // a menu that is a sheet is placed by its stylesheet, not by translate, so the pull writes translate; the shell takes a floating place off when the screen turns to sheets
  assert.match(shell, /useSheetSwipe\(ref, close, \(\) => sheet, shown\)/);
  assert.match(shell, /if \(sheet\) \{ el\.style\.translate = ''; el\.style\.maxHeight = ''; return; \}/);
  // (Search is a size-l dialog: the dialog shell wires the pull for every one that is a phone's sheet)
  assert.match(search, /<Dialog id="search" size="l"/);
  assert.match(readFileSync('src/ui/surface/Dialog.tsx', 'utf8'), /useSheetSwipe\(box, \(\) => cancel\.current\('pull'\), \(\) => size === 'l' && surfaceModeNow\(\) === 'sheet'\)/);
  assert.match(swipe, /prop\?: 'translate' \| 'transform'/);
  // the sheets that already had it
  for (const f of ['src/ui/bigtime/TimelineSheet.tsx', 'src/ui/surface/Menu.tsx']) assert.match(readFileSync(f, 'utf8'), /useSheetSwipe\(/, f);
  assert.match(readFileSync('src/ui/surface/sheet-pull.ts', 'utf8'), /export function attachSheetPull/, 'every panel sheet, Tests included, has the one three-stop pull, which closes past Peek');
  assert.match(readFileSync('src/ui/tests/TestsLayer.tsx', 'utf8'), /attachSheetPull\(card, pos, \{/);
});

test('Treat and Tests fade only the edges that have more content, including fractional scroll and elastic overscroll', () => {
  for (const [visible, total] of [[102, 208], [476, 573], [520, 864]] as const) {
    const max = total - visible;
    for (const top of [-12, 0, 0.5]) assert.deepEqual(scrollEdges(top, visible, total), [false, true]);
    assert.deepEqual(scrollEdges(max / 2, visible, total), [true, true]);
    for (const top of [max - 0.5, max, max + 12]) assert.deepEqual(scrollEdges(top, visible, total), [true, false]);
    for (const height of [total - 1, total, total + 1, 0]) assert.deepEqual(scrollEdges(max, height, total), [false, false]);
  }
});
