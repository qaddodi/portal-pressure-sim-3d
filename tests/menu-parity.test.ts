// The menu's parity: the patient preview's curve and chips, the tab swipe's rule, the sheet's ride, the popover's placement, the pushed page's swipe back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { UI } from '../src/ui/strings.generated.ts';
import { chipsOf, shownOf, type Snap } from '../src/ui/menu/umenu-logic.ts';
import { profileScene, steepest, PROF_H } from '../src/ui/menu/profile-frame.ts';
import { glide, follow } from '../src/ui/menu/motion.ts';
import { settleMs } from '../src/ui/surface/page-push.ts';
import { SNAPSHOTS, PATH } from '../src/ui/menu/snapshots.js';
import { menuRows } from '../scripts/gen-menu-snapshots.mjs';
import { pageGo, PAGE_FAR, PAGE_MIN } from '../src/ui/menu/swipe.js';
import { LOOK_IDS } from '../src/looks/looks.ts';
import { ctxOf, judge } from './charts-helpers.ts';
import type { LineShape, CircleShape, RectShape } from '../src/ui/charts/scene.ts';

const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const SNAP = SNAPSHOTS as Record<string, Snap>;

test('every patient the menu lists has a settled snapshot with a curve of the path\'s length (a patient made from readings would have none, and shows the words alone)', () => {
  const ids = UI.presets.map((p) => p.id);
  assert.ok(ids.length >= 15);
  for (const id of ids) { assert.ok(SNAP[id], `${id} has a snapshot`); assert.equal(SNAP[id]!.P.length, PATH.length, id); }
});

test('the chips: HVPG amber past 5, red from 10; PPG amber past 5 (his pick 4 Dec, Circuit 2), red from 10 or beside an HVPG in CSPH; PV plain; Hepatofugal only for reversed portal flow', () => {
  const chip = (s: Partial<Snap>) => chipsOf({ P: [1, 1], hvpg: 0, pv: 8, pvFlow: 1, ascites: 0, ...s });
  assert.deepEqual(chip({ hvpg: 5 }).map((c) => c.cls), ['hp-chip ok', 'hp-chip']);   // 5.0 is not over the line
  assert.equal(chip({ hvpg: 5.1 })[0]!.cls, 'hp-chip low');
  assert.equal(chip({ hvpg: 9.9 })[0]!.cls, 'hp-chip low');
  assert.equal(chip({ hvpg: 10 })[0]!.cls, 'hp-chip high');
  assert.equal(chip({ hvpg: 4.96 })[0]!.cls, 'hp-chip ok', '4.96 prints as 5.0, which is not over 5: the colour answers the figure on the chip');
  const ppg = (v: number) => chip({ fp: { ppg: v } }).find((c) => c.word === 'PPG ')!.cls;
  assert.equal(ppg(5), 'hp-chip ok'); assert.equal(ppg(5.1), 'hp-chip low');
  // (12 is the post-TIPS target only, never a PPG cut-off (ruling Q11 A, 3 Dec); the PPG is red from 10 on its own number (4 Dec), and beside an HVPG in CSPH (8:44 PM pick 1))
  assert.equal(ppg(9.9), 'hp-chip low'); assert.equal(ppg(10), 'hp-chip high'); assert.equal(ppg(12), 'hp-chip high');
  const ppgBeside = (v: number, hvpg: number) => chip({ hvpg, fp: { ppg: v } }).find((c) => c.word === 'PPG ')!.cls;
  assert.equal(ppgBeside(9.1, 11.2), 'hp-chip high'); assert.equal(ppgBeside(9.1, 9.9), 'hp-chip low'); assert.equal(ppgBeside(15.7, 3.4), 'hp-chip high');
  assert.equal(chip({ hvpg: 3 }).some((c) => c.word === 'PPG '), false, 'no PPG chip without a PPG');
  assert.equal(chip({ pvFlow: -0.04 }).some((c) => c.cls.includes('rev')), false);
  assert.equal(chip({ pvFlow: -0.06 }).at(-1)!.word, 'Hepatofugal');
  assert.equal(shownOf(4.96), 5);
});

test('the chips of the real patients: the word, the value and the band', () => {
  const csph = chipsOf(SNAP.csph!);
  assert.deepEqual(csph.map((c) => [c.word, c.cls]), [['HVPG ', 'hp-chip high'], ['PPG ', 'hp-chip high'], ['PV ', 'hp-chip']]);
  assert.deepEqual(csph.map((c) => c.value), [SNAP.csph!.hvpg, SNAP.csph!.fp!.ppg!, SNAP.csph!.pv].map((v) => v.toFixed(1)));
  assert.equal(chipsOf(SNAP.healthy!)[0]!.cls, 'hp-chip ok');
  assert.equal(chipsOf(SNAP['cirr-hepatofugal']!).at(-1)!.word, 'Hepatofugal');
  assert.equal(chipsOf(SNAP['cirr-decomp-tips']!)[0]!.word, 'PSG ', 'a patient with a stent in reads the gradient across it, not an HVPG');
});

test('every preview reads what the pinned engine gives now (node scripts/gen-menu-snapshots.mjs makes the file)', async () => {
  // (one rounding step of room: the rows are rounded, and a runner's last float digit may tip one)
  const near = (a: unknown, b: unknown, at: string): void => {
    if (typeof a === 'number' && typeof b === 'number') { assert.ok(Math.abs(a - b) <= 0.101, `${at}: the file says ${a}, the engine ${b}`); return; }
    if (!a || typeof a !== 'object') { assert.equal(a, b, at); return; }
    assert.deepEqual(Object.keys(a), Object.keys(b as object), at);
    for (const [k, v] of Object.entries(a)) near(v, (b as Record<string, unknown>)[k], `${at}.${k}`);
  };
  const now = Object.fromEntries(await menuRows());
  assert.deepEqual(Object.keys(SNAP), Object.keys(now));
  near(SNAP, now, 'snapshots');
});

test('the curve: grid at 10 and 20, the fall, a dot ringed in the surface at each station, drawn inside its box in every look', () => {
  for (const look of LOOK_IDS) {
    for (const id of ['healthy', 'csph', 'budd-chiari']) {
      const s = SNAP[id]!, f = profileScene(s.P, ctxOf(look, 332));
      assert.equal(f.h, PROF_H);
      const lines = f.shapes.filter((x): x is LineShape => x.k === 'line'), dots = f.shapes.filter((x): x is CircleShape => x.k === 'circle');
      assert.equal(lines.length, 2 + s.P.length - 1, `${look} ${id}: two grid lines and a segment between stations`);
      assert.equal(dots.length, 2 * s.P.length, 'a ring and a dot at each station');
      assert.deepEqual(lines.slice(0, 2).map((l) => l.pen.dash), [[2, 3], [2, 3]]);
      judge(f, look);
    }
  }
  const { drop, at } = steepest(SNAP.csph!.P);
  assert.ok(drop > 5 && at === 4, 'the csph patient\'s resistance is in the sinusoids: the fall into the central vein');
  const f = profileScene(SNAP.csph!.P, ctxOf('light', 332)), segs = f.shapes.filter((x): x is LineShape => x.k === 'line').slice(2);
  assert.deepEqual(segs.map((l) => l.pen.w), [2.4, 2.4, 2.4, 3.2, 2.4, 2.4, 2.4], 'the steepest fall is the thicker segment');
  assert.equal(f.shapes.filter((x): x is RectShape => x.k === 'rect').length, 1, 'and carries the faint red wash');
  assert.equal(profileScene(SNAP.healthy!.P, ctxOf('light', 332)).shapes.some((x) => x.k === 'rect'), false, 'a fall of 5 mmHg or less has none');
  assert.equal(profileScene(SNAP.csph!.P, ctxOf('light', 5)).shapes.length, 0, 'a box under 10 px draws nothing');
});

test('the preview words and the curve are the menu\'s patient preview', () => {
  const m = src('src/ui/menu/UMenu.tsx');
  for (const w of ['hp-cap', 'hp-prof', 'hp-facts', 'Pressure, splanchnic bed to right atrium (0 to 30 mmHg)', 'chipsOf', 'profileScene', 'SNAPSHOTS']) assert.ok(m.includes(w), w);
  const css = src('src/ui/styles/app-06-plate.css') + src('src/ui/styles/app-07-floating.css');
  for (const c of ['hp-prof', 'hp-chip', 'hp-facts', 'hp-cap']) assert.ok(new RegExp(`\\.${c}\\b`).test(css), c);
});


test('paging between tabs: a third of the width or a quick flick goes on, a flick back springs back', () => {
  assert.equal(pageGo(-(PAGE_FAR * 300 + 1), 600, 300, 0), true);
  assert.equal(pageGo(-50, 900, 300, 0), false, 'a short slow drag comes back');
  assert.equal(pageGo(-(PAGE_MIN + 5), 60, 300, 0), true, 'a short quick drag goes on');
  assert.equal(pageGo(-200, 400, 300, 0.7), false, 'flung back the way it came');
  assert.ok(settleMs(300, 300) === 240 && settleMs(30, 300) < 140);
});

test('the swipe and the pushed page are driven by the one clock, in transform and opacity only', () => {
  for (const f of ['src/ui/surface/tab-swipe.ts', 'src/ui/menu/motion.ts', 'src/ui/surface/page-push.ts']) {
    const t = src(f).replace(/\/\/.*$/gm, '');
    assert.ok(!/requestAnimationFrame|setInterval/.test(t), `${f}: no raw frames`);
  }
  const m = src('src/ui/menu/UMenu.tsx');
  assert.ok(/menuTabSwipe\(el/.test(m) && /attachTabSwipe\(panel, api\)/.test(m) && /enterCol\(/.test(m), 'the menu pages by the one tab swipe and plays the tab entrance');
  assert.ok(/pvResize/.test(m) && /um-pv-old/.test(m) && /D_FLIP/.test(m), 'the preview cross-fades and eases its height as expected');
  const menu = src('src/ui/surface/Menu.tsx');
  assert.ok(/pushPage\(/.test(menu) && /placePopover\(/.test(menu) && /leaveMs\('menu', mode\)/.test(menu), 'pages swipe back; the popover is placed by the rule; the leave takes the menus\' time');
});

test('every phone sheet has ONE motion: fade and a short rise, in over --sheet-in on --ease-arrive, out over --sheet-out on --ease-in (owner, 23 Nov: unify menus; 19 Dec motion mock)', () => {
  const css = src('src/ui/shell/menu-motion.css');
  assert.ok(/:root \{ --sheet-rise: 24px; --sheet-ease: var\(--ease-arrive\); --sheet-in: var\(--d-surface\); --sheet-out: var\(--d-small\); --sheet-out-ease: var\(--ease-in\); \}/.test(css));
  assert.ok(/@keyframes mn-sheet-in \{ from \{ opacity: 0; translate: 0 var\(--sheet-rise\); \} to \{ opacity: 1; translate: 0 0; \} \}/.test(css));
  assert.ok(/@keyframes mn-sheet-out \{ from \{ opacity: 1; translate: 0 0; \} to \{ opacity: 0; translate: 0 var\(--sheet-rise\); \} \}/.test(css));
  for (const sel of ['.menu.as-sheet', '.umenu.sheet']) assert.ok(css.includes(`.sh-clip-in > ${sel} { animation: mn-sheet-in var(--sheet-in) var(--sheet-ease) both; }`), sel);
  assert.ok(css.includes('.menu.as-sheet.leaving { animation: mn-sheet-out var(--sheet-out) var(--sheet-out-ease) forwards; }') && css.includes('.umenu.sheet.out { animation: mn-sheet-out var(--sheet-out) var(--sheet-out-ease) forwards; }'), 'out is the same move back, on the leaving curve');
  assert.ok(!/translate: 0 calc\(100%/.test(css) && css.split('um-inline')[0]!.split('ease-in').length === 2, 'no full-height slide, no curve but the pair\'s');
  // the Frame sheets (Layers, History, Why?) and the Treat card take the same rise
  assert.ok(/max-height: 78%; transform: translateY\(var\(--sheet-rise, 24px\)\)/.test(src('src/ui/shell/shell.css')));
  assert.ok(/transform: translateY\(var\(--sheet-rise, 24px\)\)/.test(src('src/ui/treat/treat.css')));
  const tc = src('src/ui/tests/tests.css');
  assert.ok(tc.includes('.t-pos[data-kind="sheet"] { --t-x: 0px; --t-y: var(--sheet-rise, 24px); --t-o: 0; }') && tc.includes('transition-timing-function: var(--sheet-ease'), 'the Tests sheet takes the same rise and curve');
  assert.ok(!/mp-in|mp-out/.test(css), 'the pushed page is moved by the clock, not by keyframes');
});

test('every phone sheet sits behind the dock and the timeline: one z-index, in menu-motion.css', () => {
  const css = src('src/ui/shell/menu-motion.css');
  assert.ok(css.includes('html.thumb-ui { --z-sheet-phone: calc(var(--z-panel, 10) + 10); }'));
  for (const sel of ['.menu.as-sheet', '.umenu.sheet']) assert.ok(css.includes(`html.thumb-ui .sh-clip-in > ${sel}`) , sel);
  // (Search, the Guide and the page dialogs are the dialog shell's size-l layers in the sheets' clip, whose own z-index is --z-sheet-phone: they go under the dock with it; tests/dialog-shell.test.ts)
  assert.ok(css.includes('html.thumb-ui .sh-clip[data-clip="sheets"] { z-index: var(--z-sheet-phone); }'));
  assert.ok(/\{ z-index: var\(--z-sheet-phone\); \}/.test(css) && /\.um-scrim \{ z-index: calc\(var\(--z-sheet-phone\) - 1\); \}/.test(css));
  // the dock is --z-panel + 20 (app-10-thumb-dock.css), so 10 + 10 stays under it; the Frame sheets and the cards are lower still
  assert.ok(/\.app\.thumb \.vdock:not\(\.mini\) \{ z-index: calc\(var\(--z-panel\) \+ 20\)/.test(src('src/ui/styles/app-10-thumb-dock.css')));
  for (const f of ['src/ui/shell/shell.css', 'src/ui/tests/tests.css', 'src/ui/action/action.css']) assert.ok(!/z-index: (?:[3-9]\d|\d{3,})\b[^;]*\}?/.test(src(f).split('\n').filter((l) => /\.sh-sheet \{|\.t-pos \{|\.ac-card \{/.test(l)).join('')), f);
});

test('every phone sheet stands in one clip box that ends 12 px inside the dock top, so nothing shows below the timeline bar (rest, entrance, exit, swipe)', () => {
  const css = src('src/ui/shell/menu-motion.css');
  assert.ok(css.includes('.sh-clip, .sh-clip-in { position: absolute; left: 0; right: 0; top: 0; bottom: 0; pointer-events: none; }'));
  assert.ok(css.includes('--clip-foot: calc(var(--thumb-occ, 0px) - var(--sheet-gap, 8px) - 12px)'));
  assert.ok(css.includes('html.thumb-ui .sh-clip { bottom: var(--clip-foot); overflow: clip; }') && css.includes('html.thumb-ui .sh-clip-in { bottom: calc(-1 * var(--clip-foot)); }'), 'the outer box ends at the line, the inner one is the screen again');
  // the blur: a backdrop root is an ancestor with clip-path, mask, filter, opacity < 1, mix-blend-mode or will-change of those; none on the box or its parts
  const rules = [...css.matchAll(/(^|\n)([^\n{]*\.sh-clip(?:-in)?\b[^\n{]*)\{([^}]*)\}/g)].map((m) => m[3]!);
  assert.ok(rules.length >= 5 && rules.every((r) => !/clip-path|mask|filter|opacity|mix-blend-mode|will-change|backdrop/.test(r)), 'nothing on .sh-clip makes a backdrop root');
  assert.ok(!/clip-path/.test(src('src/ui/shell/SheetClip.tsx').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')));
  // every sheet kind is mounted in one, and the menus that mount only while open are put there
  const sheets = src('src/ui/shell/Sheets.tsx');
  assert.ok(/<SheetClip id="sheets">[\s\S]*<UMenu \/>[\s\S]*<ShowMenu \/>[\s\S]*<SettingsSheet[\s\S]*<SearchSheet \/>[\s\S]*<HelpMenu \/>[\s\S]*<\/SheetClip>/.test(sheets));
  // (History, Compare and Why are panels since stage 2: they stand in the cards' clip, through InApp)
  assert.ok(/<InApp>(?:(?!<\/InApp>)[\s\S])*<DifferencesSheet \/>/.test(sheets));
  assert.ok(/<SheetClip id="cards">/.test(src('src/ui/shell/InApp.tsx')) && /<SheetClip id="tests">/.test(src('src/ui/tests/TestsLayer.tsx')));
  const shell = src('src/ui/surface/Menu.tsx');
  assert.ok(/useSheetRoot\(\)/.test(shell) && !/querySelector\('\.sh-root'\)/.test(shell), 'the menu shell mounts its menus in the clip');
  for (const f of ['src/ui/menu/UMenu.tsx', 'src/ui/settings/SettingsSheet.tsx', 'src/ui/shell/HelpSheets.tsx']) assert.ok(/<Menu id="/.test(src(f)) && !/createPortal|sheetRoot/.test(src(f)), `${f} is mounted by the shell`);
  // no sheet carries a clip of its own, and nothing but the box clips one
  for (const f of ['src/ui/shell/sheet-swipe.ts', 'src/ui/shell/shell.css', 'src/ui/tests/tests.css', 'src/ui/treat/treat.css', 'src/ui/action/action.css']) assert.ok(!/--sheet-pull/.test(src(f)), f);
  // the line: the dock top is occ - gap above the screen's foot; the clip is 12 px lower, whatever a sheet's height, tail or pull
  const dockTop = (occ: number, gap: number) => occ - gap, clipLine = (occ: number, gap: number) => occ - gap - 12;
  for (const [occ, gap] of [[120, 8], [154, 12]] as const) assert.equal(dockTop(occ, gap) - clipLine(occ, gap), 12);
});

test('glide runs its frames to 1 and then says it is done; follow writes the number it was last given', async () => {
  const seen: number[] = [];
  await new Promise<void>((res) => { glide({ ms: 40, curve: (u) => u, apply: (k) => seen.push(k), done: res }); });
  assert.equal(seen.at(-1), 1); assert.ok(seen.every((k, i) => i === 0 || k >= seen[i - 1]!));
  const wrote: number[] = [];
  const f = follow((v) => wrote.push(v));
  f.set(3); f.set(7); f.flush(); f.stop();
  assert.deepEqual(wrote, [7]);
});

test('the Patients list is headed by the From readings door, which opens the readings sheet', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../src/ui/menu/UMenu.tsx', import.meta.url), 'utf8');
  assert.match(src, /className="um-row um-fromread"[^>]*onClick=\{\(\) => openFromReadings\(\)\}/);
  assert.ok(src.indexOf('um-fromread') < src.indexOf('groups.map((g) => (\n            <Fade key={g.group}'), 'the door comes before the patient groups');
});
