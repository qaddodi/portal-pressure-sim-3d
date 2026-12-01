// The widget cards (docs/approved/widget-cards.md, owner's picks M3 and P1, then Q2 on the phone, 1 Dec 2026): the pure rules (two pinned at most, a full column swaps, the phone's swipe carries on
// from group to group and wraps), where the boxes stand on every screen, that nothing in the widgets publishes room to the figure (pinning never pans or zooms it), and a
// real server render of the Mac gallery and column and the phone's foot card with a live patient, every card, without throwing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import React, { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer, type Plugin } from 'vite';
import { CARD_IDS, GROUPS, SLIDE_KIND, cardsOf, groupOf, type CardId } from '../src/ui/widgets/catalogue-list.ts';
import { MAX_PINNED, pinInto, placeInGroup, stepCard } from '../src/ui/widgets/store.ts';
import { columnRect, footPlace, galleryRect, pinsHere, widgetCardW, FOOT_UNDER, GALLERY_PAD, PIC_CLASSES, WIDGET_MAX_W } from '../src/ui/widgets/place.ts';
import { slideCardW } from '../src/ui/layout/slide-scale.ts';
import { layoutOf } from '../src/ui/layout/rules2d.ts';
import { deviceClass } from '../src/ui/layout/device.ts';
import { rightBeside, panelBand, panelPlace } from '../src/ui/surface/panel-place.ts';
import { heightFor, layoutHeight } from '../src/ui/charts/profile/model.ts';

const ROOT = new URL('..', import.meta.url).pathname;
const SIZES = [
  { name: 'mac', w: 1440, h: 900 }, { name: 'small mac', w: 1280, h: 720 }, { name: 'ipad on its side', w: 1180, h: 820 },
  { name: 'ipad upright', w: 820, h: 1180 }, { name: 'iphone', w: 390, h: 844 }, { name: 'small iphone', w: 375, h: 667 },
];
const safe = { top: 0, right: 0, bottom: 0, left: 0 };

test('as many pinned as the column\'s height holds (owner, 1 Dec 3:19 PM); a card that does not fit swaps (the lowest unless a place is given); a pinned card moves rather than doubling', () => {
  let p = pinInto([], 'profile');
  p = pinInto(p, 'ladder');
  p = pinInto(p, 'flows');
  assert.deepEqual(p, ['profile', 'ladder', 'flows'], 'room for a third: it stands under them (no fixed limit of two)');
  assert.deepEqual(pinInto(p, 'zones', undefined, false), ['profile', 'ladder', 'zones'], 'no room: Pin swaps the lowest');
  assert.deepEqual(pinInto(p, 'zones', 0, false), ['zones', 'ladder', 'flows'], 'no room: a drop onto the top card swaps that one');
  assert.deepEqual(pinInto(p, 'flows', 0, false), ['flows', 'profile', 'ladder'], 'a pinned card dropped higher moves up, room or not');
  assert.deepEqual(pinInto(['profile'], 'ladder', 0), ['ladder', 'profile'], 'a drop above a card lands above it');
  assert.deepEqual(pinInto([], 'ladder', undefined, false), ['ladder'], 'an empty column always takes one');
  assert.equal(MAX_PINNED, CARD_IDS.length, 'the store keeps every card it is given; the column\'s height is the limit');
  for (const a of CARD_IDS) for (const b of CARD_IDS) for (const c of CARD_IDS) for (const at of [undefined, 0, 1, 5]) for (const fits of [true, false]) {
    const out = pinInto(pinInto(pinInto([], a), b), c, at, fits);
    assert.ok(out.length <= MAX_PINNED && new Set(out).size === out.length && out.includes(c), `${a},${b} then ${c}@${at}: ${out}`);
  }
  const ui = readFileSync(new URL('../src/ui/widgets/WidgetsUi.tsx', import.meta.url), 'utf8');
  // (Pin flies to its place, rec 82: it asks whether the card stands in what is left of the column, then lands it under the cards that stand, tests/pin-fly.test.ts)
  assert.match(ui, /onAct=\{\(\) => \(pinned\.includes\(id\) \? unpin\(id\) : flyPin\(id\)\)\}/);
  assert.match(ui, /const fits = fitsIn\(id\), at = pinAim\(pinned\.length, stand, fits\);/, 'Pin asks whether the card stands in what is left of the column');
});

test('the pinned column keeps room round its cards for their shadow: its scroll box never cuts the lift off, and the cards stand where they did', () => {
  const ui = readFileSync(new URL('../src/ui/widgets/WidgetsUi.tsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../src/ui/widgets/widgets.css', import.meta.url), 'utf8');
  const lift = /const LIFT_X = (\d+), LIFT_TOP = (\d+);/.exec(ui);
  assert.ok(lift, 'the lift room');
  const [x, top] = [Number(lift[1]), Number(lift[2])];
  // the glass shadow 0 10px 24px -8px reaches 16 px aside and 6 px above: the room holds it
  assert.ok(x >= 24 - 8 && top >= 24 - 8 - 10, `${x} x ${top}`);
  assert.match(ui, /left: col\.x - LIFT_X, top: col\.y - LIFT_TOP, width: col\.w \+ 2 \* LIFT_X/);
  assert.match(css, new RegExp(`padding: ${top}px ${x}px 40px;`), 'the column\'s padding is the same room, so a card\'s left edge is col.x');
});

test('no card is shorter than a reading tile, on every host; Closest trial is never empty', () => {
  const ui = readFileSync(new URL('../src/ui/widgets/WidgetsUi.tsx', import.meta.url), 'utf8');
  assert.match(ui, /minHeight: CARD_MIN_H, height: lockH/, 'the one widget card frame (pinned, gallery and phone sheet) stands at least a tile tall');
  const trial = readFileSync(new URL('../src/ui/widgets/ClosestTrial.tsx', import.meta.url), 'utf8');
  // (no trial near: the card says so at the height a trial's card takes, widget-swaps.test.ts)
  assert.match(trial, /: <NoTrialCard ids=\{TRIAL_IDS\} rest=\{rest\} \/>;/);
  assert.doesNotMatch(trial, /: null;/);
});

test('the phone steps through every card, group after group, and wraps; the count is the card\'s place in its group', () => {
  assert.deepEqual([...GROUPS], ['Pressure', 'Look inside', 'Decide', 'Course']);
  assert.deepEqual(CARD_IDS, GROUPS.flatMap((g) => cardsOf(g)), 'the cards run group by group');
  let id = CARD_IDS[0]!;
  const seen = [id];
  for (let i = 1; i < CARD_IDS.length; i++) { id = stepCard(id, 1); seen.push(id); }
  assert.deepEqual(seen, [...CARD_IDS]);
  assert.equal(stepCard(id, 1), CARD_IDS[0], 'the last card wraps to the first');
  assert.equal(stepCard(CARD_IDS[0]!, -1), id, 'the first steps back to the last');
  for (const c of CARD_IDS) { const p = placeInGroup(c); assert.ok(p.at >= 1 && p.at <= p.of && p.of === cardsOf(groupOf(c)).length, c); }
});

test('where the boxes stand: the column on the left and the gallery on the right never meet; the phone card sits on screen, over the dock', () => {
  for (const s of SIZES) {
    const vp = { w: s.w, h: s.h, safe }, device = deviceClass(s.w, s.h);
    if (pinsHere(device)) {
      const col = columnRect(vp, device), gal = galleryRect(vp, device);
      // every card is a slide card's own width on this screen (owner, 1 Dec: "the cards proportions isn't correct, should be wider"): pinned, and in the gallery less its padding
      assert.ok(col.x >= 0 && col.w === widgetCardW(vp) && col.w <= WIDGET_MAX_W && col.w > 340 && col.h > 300, `${s.name}: the column ${JSON.stringify(col)}`);
      assert.equal(gal.w - 2 * GALLERY_PAD, widgetCardW(vp), `${s.name}: a gallery card is a pinned card's width`);
      assert.ok(gal.x + gal.w <= s.w && gal.x > col.x + col.w + 100, `${s.name}: the gallery clears the column with the figure between (${JSON.stringify(gal)})`);
    } else {
      for (const thumb of [true, false]) {
        const f = footPlace(vp, thumb);
        const wide = layoutOf(s.w, s.h) === 'stack' ? s.w - 12 : Math.min(s.w - 12, widgetCardW(vp));
        assert.ok(f.x >= 0 && f.x + f.w <= s.w && f.w === wide && f.w >= 300, `${s.name}: the foot card's width ${f.w} (${wide})`);
        assert.ok(f.bottom > 0 && f.maxH > 300, `${s.name}: room over the dock (${JSON.stringify(f)})`);
      }
    }
  }
  assert.ok(pinsHere(deviceClass(1440, 900)) && !pinsHere(deviceClass(390, 844)), 'a Mac pins, an iPhone browses');
});

test('nothing in the widgets takes room from the figure (it never pans or zooms for a card)', () => {
  const dir = `${ROOT}src/ui/widgets/`;
  for (const f of readdirSync(dir)) {
    const src = readFileSync(dir + f, 'utf8');
    const code = src.replace(/^\s*(\/\/|\*|\/\*).*$/gm, '');
    assert.ok(!/takesRoom|setRoom|usePanelShell|camera/.test(code), `${f} must not take the figure's room`);
    // (card rec 4: the pinned column and the gallery publish STILL boxes, for the names and the panels to keep clear of; a still box never moves the camera, surface/room.ts panelFree)
    for (const m of code.matchAll(/publishPanel\(('[a-z]+'), \{[^}]*\}[^)]*\)/g)) assert.match(m[0], /still: true/, `${f}: ${m[1]} is still`);
  }
  const room = readFileSync(`${ROOT}src/ui/surface/room.ts`, 'utf8');
  assert.match(room, /if \(still \|\| r\.w <= 0 \|\| r\.h <= 0\) continue;/, 'a still box takes no room');
  assert.ok(existsSync(`${ROOT}docs/approved/widget-cards.md`), 'the approved sheet is in docs/approved');
});

test('the shell\'s layer takes no presses, so each widget layer opts back in: the gallery, the phone\'s foot card and the pinned cards take presses', () => {
  const shell = readFileSync(`${ROOT}src/ui/shell/chrome-3d.css`, 'utf8');
  assert.match(shell, /\.sh-root > \.app \{[^}]*pointer-events: none/, 'the premise: .app passes presses to the figure');
  const css = readFileSync(`${ROOT}src/ui/widgets/widgets.css`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const auto = [...css.matchAll(/([^{}]+)\{[^}]*pointer-events: auto/g)].map((m) => m[1]!.split(',').map((x) => x.trim())).flat();
  for (const sel of ['.wg-gallery', '.wg-foot', '.wg-col > *']) assert.ok(auto.includes(sel), `${sel} takes presses (${auto.join(' | ')})`);
  // the phone's card stands over the dock as a sheet does: the view pill steps aside for it (the same class every phone sheet sets)
  assert.match(readFileSync(`${ROOT}src/ui/shell/Shell.tsx`, 'utf8'), /const sheetUp = useShell\([^\n]*\) \|\| cardsUp;/);
});

test('the phone\'s card is the sheet (Q2): one glass round card and groups, a swipe from anywhere on it (its picture too) steps, down closes', () => {
  const glass = readFileSync(`${ROOT}src/ui/glass.css`, 'utf8');
  assert.ok(glass.includes('.wg-foot,') && !glass.includes('.wg-foot .wg-card'), 'the sheet itself wears the glass, not the card inside it');
  const ui = readFileSync(`${ROOT}src/ui/widgets/WidgetsUi.tsx`, 'utf8');
  const foot = ui.slice(ui.indexOf('function FootWidgets'));
  // (the swipe card to card follows the finger: foot-swipe.ts; a press keeps its own only on a control, never on the chart)
  const own = /export const OWN = '([^']+)'/.exec(readFileSync(`${ROOT}src/ui/widgets/foot-swipe.ts`, 'utf8'))?.[1] ?? '';
  assert.ok(own && !/canvas|\.cv|svg/.test(own), `a swipe that starts on the chart steps the card (skipped only on: ${own})`);
  assert.match(foot, /attachCardSwipe\(el, /);
  assert.match(foot, /<GrabBar \/>/);
  assert.match(foot, /useSheetSwipe\(box, close, /, 'a pull down closes it: the one pull every sheet shares');
  const css = readFileSync(`${ROOT}src/ui/widgets/widgets.css`, 'utf8');
  assert.match(css, /\.wg-foot \{[^}]*touch-action: none/, 'the browser leaves the swipe to the card');
  assert.match(css, /\.wg-foot > \.sh-grabbar \{ display: block; \}/);
  for (const s of SIZES) {
    const vp = { w: s.w, h: s.h, safe };
    if (pinsHere(deviceClass(s.w, s.h))) continue;
    const f = footPlace(vp, true);
    assert.ok(s.w > 600 || f.x === 6, `${s.name}: 6 px in from the sides, as every phone sheet (${f.x})`);
  }
});

test('nothing on the phone\'s card is clipped: a card taller than the room over the dock scrolls in the sheet; the stage clips only sideways', () => {
  const css = readFileSync(`${ROOT}src/ui/widgets/widgets.css`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const stage = /\.wg-stage \{([^}]*)\}/.exec(css)?.[1] ?? '';
  assert.ok(!/overflow: hidden/.test(stage) && /overflow-x: clip/.test(stage) && /overflow-y: visible/.test(stage), `the stage never clips upright (${stage})`);
  assert.match(css, /\.wg-stage\.scrolls \{[^}]*overflow-y: auto[^}]*touch-action: pan-y/, 'a card taller than the room scrolls, and the browser pans it');
  for (const sel of ['.wg-card', '.wg-pic', '.wg-foot']) {
    const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter((m) => m[1]!.split(',').some((x) => x.trim().endsWith(sel)) && /overflow: hidden|overflow-y: hidden/.test(m[2]!));
    assert.deepEqual(rules.map((m) => m[1]!.trim()), [], `${sel} hides nothing`);
  }
  const ui = readFileSync(`${ROOT}src/ui/widgets/WidgetsUi.tsx`, 'utf8');
  const foot = ui.slice(ui.indexOf('function FootWidgets'));
  // (or the readings, which are always taller than the room: widget-readings.test.ts)
  assert.match(foot, /const scrolls = !side && \(Math\.max\(\.\.\.want\) > p\.maxH( \|\| readings)?\);/, 'every card in sight measured against the room');
  assert.match(foot, /wg-stage\$\{scrolls \? ' scrolls' : ''\}/);
  assert.match(foot, /m\.set\(c\.dataset\.card \?\? '', c\.hasAttribute\('data-wait'\) \? 0 : readMetric\(c, 'offsetHeight'\)\)/, 'every card in the stage is measured as it stands, a waiting one as unknown');
  // (a scrolling card's vertical swipe is its scroll first: the shared pull scrolls a card back to its top before it moves the sheet, shell/sheet-swipe.ts)
  // and the room is a real room at every phone size and on an upright iPad, so a card scrolls only when it is truly taller than a short phone's room
  for (const s of SIZES) {
    if (pinsHere(deviceClass(s.w, s.h))) continue;
    for (const thumb of [true, false]) {
      const f = footPlace({ w: s.w, h: s.h, safe }, thumb);
      assert.ok(f.maxH >= 300, `${s.name}: ${f.maxH} px for the card`);
      assert.ok(f.bottom + f.maxH + FOOT_UNDER <= s.h, `${s.name}: the sheet stays on screen`);
    }
  }
});

test('the profile card in a widget is as tall as its chart: height 0 is the chart\'s own height, and its waiting box stands at it', () => {
  assert.match(readFileSync(`${ROOT}src/ui/widgets/catalogue.tsx`, 'utf8'), /<ProfileCard [^>]*height=\{0\}/);
  assert.match(readFileSync(`${ROOT}src/ui/charts/profile/ProfileCard.tsx`, 'utf8'), /own === 0 \? heightFor\(c\.w, f, spans\)/);
});

test('every card\'s picture stands in a stacked data card\'s boxes with the kind a slide gives it, so the rules that size a picture to what it draws size it here', () => {
  const ui = readFileSync(`${ROOT}src/ui/widgets/WidgetsUi.tsx`, 'utf8');
  assert.equal(PIC_CLASSES, 'pz stack', 'the content-sized boxes on every screen, never the wide slide card\'s window-sized ones (owner, 1 Dec 2:29 PM)');
  assert.match(ui, /<div className=\{`wg-pic \$\{PIC_CLASSES\}`\}>/);
  assert.match(ui, /<div className="pz-data has-tool"><div className="pz-tool" data-kind=\{SLIDE_KIND\[id\]\}>/);
  // the card itself carries the slide cards' padding, corner and type on this screen; the card layer reads the same one place
  assert.match(ui, /style=\{\{ \.\.\.cardVars\(w, h, cardW\), minHeight: CARD_MIN_H, height: lockH \|\| undefined, \.\.\.style \}\}/);
  assert.match(readFileSync(`${ROOT}src/ui/DeckUi.tsx`, 'utf8'), /const cls = `deck-ui \$\{slideClasses\(vp\.w, vp\.h\)\}`;/);
  assert.ok(!(CARD_IDS as readonly string[]).includes('walls'), 'The two walls is no card (owner, 1 Dec)');
  assert.ok(!(CARD_IDS as readonly string[]).includes('readouts'), 'Readouts is a Tests card, not a slide\'s instrument card (owner, 1 Dec 2:34 PM)');
  const tool = readFileSync(`${ROOT}src/ui/talk/ToolCardBody.tsx`, 'utf8');
  for (const id of CARD_IDS) {
    const k = SLIDE_KIND[id];
    assert.ok(new RegExp(`case '${k}'|'${k}'`).test(tool) || ['ladder', 'trace', 'walls', 'watch', 'thennow'].includes(k), `${id}: '${k}' is a kind a slide's data card draws`);
  }
});

// The classes the lifted sheets hide on their own (`.x { display: none }`, no context), and those widgets.css shows again inside a widget's picture.
const sheets = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? sheets(`${dir}${d.name}/`) : d.name.endsWith('.css') ? [`${dir}${d.name}`] : []));
const LIFTED = sheets(`${ROOT}src/ui/`).filter((f) => !f.endsWith('widgets.css')).map((f) => readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')).join('\n');
const WCSS = readFileSync(`${ROOT}src/ui/widgets/widgets.css`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const HIDDEN = new Set([...LIFTED.matchAll(/(?:^|[}\s])\.([\w-]+)\s*\{[^}]*display:\s*none/g)].map((m) => m[1]!));
const SHOWN = new Set([...WCSS.matchAll(/\.wg-pic[^{]*\.([\w-]+)\s*\{[^}]*display:\s*(?!none)\w+/g)].map((m) => m[1]!));
// (every class a sheet hides on its own, in a list of selectors too: `.ab-dial-box, .ab-dp { display: none }`)
const HIDDEN_ALL = new Set([...LIFTED.matchAll(/(?:^|})\s*([^{}@]+)\{[^}]*display:\s*none/g)].flatMap((m) => m[1]!.split(',').map((x) => /^\s*\.([\w-]+)\s*$/.exec(x)?.[1]).filter((x): x is string => !!x)));
/** The charts in `html` that stand inside an element a sheet hides (display: none, and widgets.css does not show it again): such a chart has no width, never draws, and the card waits its longest
 *  for it, unseen (card-lock.ts LOCK_WAIT_MS: the Abdomen and ascites card took 1.2 s to come in, owner 1 Dec "sooo laggy to load"). */
function chartsHidden(html: string): string[] {
  const stack: string[][] = [], out: string[] = [];
  for (const m of html.matchAll(/<(\/?)([a-zA-Z][\w-]*)([^>]*?)(\/?)>/g)) {
    const [, close, tag, attrs, self] = m;
    if (close) { stack.pop(); continue; }
    const cls = (/class="([^"]*)"/.exec(attrs!)?.[1] ?? '').split(/\s+/).filter(Boolean);
    if (/\bdata-chart=""/.test(attrs!)) { const by = [...stack.flat(), ...cls].find((c) => HIDDEN_ALL.has(c) && !SHOWN.has(c)); if (by) out.push(by); }
    if (!self && !/^(area|br|col|embed|hr|img|input|link|meta|source|track|wbr|path|circle|rect|line|polyline|polygon|stop|use)$/i.test(tag!)) stack.push(cls);
  }
  return out;
}

test('a widget card is sized by what it draws: the profile\'s box is the chart\'s height, the picture the card\'s full width, the ladder\'s strips shown', () => {
  assert.ok(HIDDEN.has('pz-pstrip'), 'the premise: the lifted sheets hide the ladder\'s strips outside a grid');
  assert.ok(SHOWN.has('pz-pstrip'), 'the ladder card shows its strips');
  assert.match(readFileSync(`${ROOT}src/ui/widgets/catalogue.tsx`, 'utf8'), /case 'ladder': return <><LadderNames \/><LadderStrip /, 'the stations named over the patient\'s line');
  assert.match(WCSS, /\.wg-card \.wg-pic \.pz-tool > \.pz-prof \{ height: auto; min-height: 0; max-height: none; \}/, 'one source for the profile\'s height, the chart\'s');
  assert.match(WCSS, /\.wg-card \.wg-pic\.pz > \.pz-data \{[^}]*width: 100% !important; min-width: 0 !important; max-width: none !important;/, 'no lifted rule narrows the picture');
  // the numbers behind the owner's screenshot: in a wide slide card's boxes the profile's box (2D `min(max(62cqi, 28 pzh), 40 pzh) - 1.6em`) stood taller than the chart it holds on every Mac
  for (const [w, h] of [[2560, 1440], [1728, 1117], [1512, 982], [1440, 900]] as const) {
    const inner = slideCardW({ w, h }) - 32, wide = layoutHeight(inner, 12, 'wide', false, h / 100)!, drawn = heightFor(inner, 12, []);
    assert.ok(wide - drawn > 10 || w === 1440, `${w}x${h}: the wide box ${wide} px round a ${drawn} px chart (the empty band)`);
  }
});

test('on a Mac a card is the menus\' glass with no outline, tight padding and one head line; the column\'s fade never lies on a card or takes its blur', () => {
  // (owner, 1 Dec 2:42 PM: "i hate the outline surrounding the cards"; 2:43 PM: "the cards should use the cards glass blur like all menus"; 2:44 PM: "two lines for title and subtitle wtf")
  const frame = /\.wg-col > \.wg-card, \.wg-list \.wg-card, \.wg-card\.dragging \{([^}]*)\}/.exec(WCSS)?.[1] ?? '';
  assert.match(frame, /border: 0/, 'no outline');
  assert.match(frame, /border-radius: var\(--r-sheet\)/, 'the menus\' corner');
  assert.match(frame, /padding: 10px 14px 12px/, 'tight padding');
  for (const sel of ['.wg-col > .wg-card', '.wg-list .wg-card', '.wg-card.dragging', '.wg-col .wg-card.swap']) {
    const body = new RegExp(`${sel.replace(/[.>]/g, (c) => `\\${c}`)} \\{([^}]*)\\}`).exec(WCSS)?.[1] ?? '';
    assert.doesNotMatch(body, /hairline|glass-edge|border: [1-9]/, `${sel}: no edge drawn round the card (${body})`);
  }
  const glass = readFileSync(`${ROOT}src/ui/glass.css`, 'utf8');
  const glassList = (glass.split('\n').find((l) => l.includes('.wg-col > .wg-card,')) ?? '').split(',').map((x) => x.trim());   // the list's members, not its exact words
  for (const m of ['.wg-col > .wg-card', '.wg-gallery', '.wg-foot', '.wg-card.dragging']) assert.ok(glassList.includes(m), `${m} is in the one glass list the menus are in`);
  // the column's mask is a backdrop root: on all the time, the pinned cards' glass blurred nothing; it is on only while the cards are taller than the room
  const col = /\.wg-col \{([^}]*)\}/.exec(WCSS)?.[1] ?? '';
  assert.doesNotMatch(col, /mask-image/);
  assert.match(WCSS, /\.wg-col\[data-scrolls\] \{[^}]*mask-image/);
  const ui = readFileSync(`${ROOT}src/ui/widgets/WidgetsUi.tsx`, 'utf8');
  assert.match(ui, /data-scrolls=\{scrolls \|\| undefined\}/);
  assert.match(ui, /<div className="wg-head one"><h3 className="wg-name">\{nameOf\(id\)\}<\/h3>\{flip\}\{action\}<\/div>/, 'a Mac card\'s head is one line');
  const list = /\.wg-list \{([^}]*)\}/.exec(WCSS)?.[1] ?? '';
  const fade = (r: string) => Number(/calc\(100% - (\d+)px\)/.exec(r)?.[1] ?? NaN), foot = (r: string) => Number(/padding-bottom: (\d+)px|padding: \d+(?:px)? \d+px (\d+)px/.exec(r)?.slice(1).find(Boolean) ?? 0);
  assert.ok(foot(col) >= 40 && /box-sizing: border-box/.test(col), `the column's foot ${foot(col)} px under its 40 px fade`);
  assert.ok(foot(list) >= fade(list), `the gallery's list ends ${foot(list)} px under its ${fade(list)} px fade, so its last card reads whole`);
});

test('a left-column panel (the liver or vessel card, a stop card) opens in the right column while cards are pinned, never over them; with none pinned it keeps its place', () => {
  for (const s of SIZES) {
    const vp = { w: s.w, h: s.h, safe }, device = deviceClass(s.w, s.h);
    const at = rightBeside(vp, device, 1), none = rightBeside(vp, device, 0);
    assert.equal(none, undefined, `${s.name}: nothing pinned, the panel keeps its place`);
    if (!pinsHere(device)) { assert.equal(at, undefined, `${s.name}: no pinning here`); continue; }
    const col = columnRect(vp, device), p = panelPlace('action', vp, device, { leftAt: at, right: true });
    assert.equal(p.column, 'right', `${s.name}: it publishes as a right panel`);
    assert.equal(p.rect.x + p.rect.w, panelBand(vp, device).right, `${s.name}: it stands at the right edge`);
    assert.ok(p.rect.x >= col.x + col.w + 8 || s.w < 1100, `${s.name}: the panel at ${p.rect.x} clears the pinned column's ${col.x + col.w}`);
    assert.equal(panelPlace('action', vp, device).rect.x, panelBand(vp, device).left, `${s.name}: and without pinned cards it is where it was`);
  }
  const wire = readFileSync(`${ROOT}src/ui/surface/wire.ts`, 'utf8');
  assert.match(wire, /leftAt = rightBeside\(vp, device, pinned, taken\)/);
  assert.doesNotMatch(readFileSync(`${ROOT}src/ui/widgets/WidgetsUi.tsx`, 'utf8'), /leftTaken/, 'the pinned cards no longer step aside for it');
});

// (the live patient comes from the model; in node the model's fingerprint is the engine's own, run once for decompensated cirrhosis)
const liveNow: Plugin = {
  name: 'live-now', enforce: 'pre',
  transform(code, id) {
    if (!id.split('?')[0]!.endsWith('/src/decks/hp/figure-engine.ts')) return undefined;
    return code.replace('export function liveFp()', 'export function liveFp() { const o = (globalThis as { __wgFp?: unknown }).__wgFp; if (o) return o as never; return liveFp0(); }\nfunction liveFp0()');
  },
};

test('the Mac gallery and column and the phone\'s foot card render every card for a live patient, at every size, without throwing', { timeout: 180_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: ROOT, logLevel: 'error', appType: 'custom', plugins: [liveNow], server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const { runStepsNode } = await server.ssrLoadModule('/src/decks/rw/numbers-node.ts');
    const [fp] = await runStepsNode([{ preset: 'cirr-decomp' }]);
    assert.ok(fp && typeof fp.hvpg === 'number', 'the engine gave a fingerprint');
    (globalThis as { __wgFp?: unknown }).__wgFp = fp;
    // (the cards that read the model's newest frame (Abdomen and ascites, Lymph and ascites, the monitor) draw from a real one: the engine run a moment on decompensated cirrhosis)
    const { createCore } = await server.ssrLoadModule('/src/engine/hales/host/worker-core.js');
    const posted: { type: string; params?: unknown }[] = [];
    const core = createCore((m: never) => posted.push(m));
    await core.handle({ type: 'init' });
    await core.handle({ type: 'preset', id: 'cirr-decomp', reqId: 1 });
    await core.handle({ type: 'run', running: true, clock: 'hemo', speed: 1 });
    for (let i = 0; i < 100 && !posted.some((m) => m.type === 'frame'); i++) await new Promise((r) => setImmediate(r));
    await core.handle({ type: 'run', running: false });
    core.dispose();
    const store = await server.ssrLoadModule('/src/engine/store.ts');
    store.latest.frame = posted.filter((m) => m.type === 'frame').at(-1);
    store.patient.params = posted.filter((m) => m.type === 'presetLoaded').at(-1)?.params;
    assert.ok(store.latest.frame, 'the engine gave a frame');
    const { WidgetsUi } = await server.ssrLoadModule('/src/ui/widgets/WidgetsUi.tsx');
    const { useUi } = await server.ssrLoadModule('/src/ui/ui-store.ts');
    const { useWidgets } = await server.ssrLoadModule('/src/ui/widgets/store.ts');
    const list = await server.ssrLoadModule('/src/ui/widgets/catalogue-list.ts');
    const threw: string[] = [];
    for (const s of SIZES) {
      useUi.getState().setViewport({ w: s.w, h: s.h, safe });
      const mac = pinsHere(useUi.getState().device);
      const thumb = s.w <= 1100 && s.h > s.w;
      for (const g of list.GROUPS as string[]) for (const card of list.cardsOf(g) as string[]) {
        useWidgets.setState({ open: true, group: g, card, pinned: mac ? [card, card === 'profile' ? 'ladder' : 'profile'] : [] });
        try {
          const html = renderToString(createElement(WidgetsUi, { thumb, away: false }));
          const shown = [...html.matchAll(/data-card="([^"]+)"/g)].map((m) => m[1]);
          assert.ok(shown.includes(card), `${s.name} ${card}: the card is drawn (${shown.join(',')})`);
          const lazy = /^(overtime|doppler|fibroscan|endoscopy|trials)$/.test(card);
          const pic = lazy ? 'drawn' : new RegExp(`data-card="${card}"[\\s\\S]*?class="pz-tool"[^>]*>([\\s\\S]{0,40})`).exec(html)?.[1] ?? '';
          assert.ok(html.includes('class="wg-pic pz stack"') && !/class="wg-pic[^"]*pz-wide/.test(html), `${s.name}: the picture stands in the content-sized boxes`);
          // nothing in the picture is hidden by a lifted rule the widget does not undo (the ladder's strips stood hidden on every screen: they show only in a grid's cell)
          const top = new RegExp(`data-card="${card}"[\\s\\S]*?class="pz-tool"[^>]*>((?:<div class="[^"]*"[^>]*>)?)`).exec(html)?.[1] ?? '';
          for (const c of (/class="([^"]*)"/.exec(top)?.[1] ?? '').split(/\s+/).filter(Boolean)) {
            if (HIDDEN.has(c)) assert.ok(SHOWN.has(c), `${s.name} ${card}: .${c} is display: none in the lifted sheets and widgets.css never shows it`);
          }
          assert.ok(pic.length > 0 && !pic.startsWith('</div>'), `${s.name} ${card}: the card has its picture`);
          assert.deepEqual(chartsHidden(html), [], `${s.name} ${card}: no chart stands in a box the sheets hide (it never draws and the card waits its longest)`);
          if (mac) assert.ok(html.includes('Add a card') && html.includes('Remove'), `${s.name}: the gallery and Remove`);
          else {
            // the card is the sheet (Q2): the grab bar on its edge, "n of N" in the card's head, the groups at its foot, no arrows
            const at = placeInGroup(card as CardId);
            assert.ok(html.includes('sh-grabbar') && html.includes(`class="wg-count" aria-live="polite">${at.at} of ${at.of}<`), `${s.name}: the grab bar and the count in the head`);
            assert.ok(!html.includes('Previous card') && !html.includes('wg-pager'), `${s.name}: no arrows, it swipes`);
            // every card, every phone size: it stands in the stage that scrolls rather than clips, bounded by the room over the dock
            const room = footPlace({ w: s.w, h: s.h, safe }, thumb).maxH;
            assert.ok(new RegExp(`class="wg-stage[^"]*" style="max-height:${room}px"`).test(html), `${s.name} ${card}: the stage at the room (${room})`);
          }
        } catch (e) { if (threw.length < 12) threw.push(`${s.name} ${card}: ${String(e).slice(0, 240)}`); }
      }
    }
    // a phone held sideways (Fable rec 5): the card is the left column's one card, no grab bar, every card drawn
    useUi.getState().setViewport({ w: 844, h: 390, safe });
    for (const card of list.CARD_IDS as string[]) {
      useWidgets.setState({ open: true, group: list.groupOf(card), card, pinned: [] });
      try {
        const html = renderToString(createElement(WidgetsUi, { thumb: false, away: false }));
        assert.ok(/^<div class="wg-side" style="left:12px;top:\d+px;width:321px;height:\d+px"><section class="wg-foot side[ "]/.test(html), `sideways ${card}: the left column (${html.slice(0, 160)})`);
        assert.ok(html.includes(`data-card="${card}"`) && !html.includes('sh-grabbar'), `sideways ${card}: drawn, no grab bar`);
      } catch (e) { if (threw.length < 12) threw.push(`sideways ${card}: ${String(e).slice(0, 240)}`); }
    }
    assert.deepEqual(threw, []);
  } finally {
    (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = live;
    delete (globalThis as { __wgFp?: unknown }).__wgFp;
    await server.close();
  }
});
