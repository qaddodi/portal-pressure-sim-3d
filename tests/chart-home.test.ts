// One home (docs/approved/chart-home.md, 2 Dec 2026): the Chart holds History's story and What to graph; What happened and History's own panel are gone. The general rules, each pinned
// across every door and every side: no surface renders What happened or a History panel; the History button and the Chart button open the one sheet (the one `openChart` door, on its
// two sides); every History action stays reachable from the Story; the Story and the chart's playhead follow each other by the one `pin`.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { SHELL_PANEL_IDS, useShell } from '../src/ui/shell/store.ts';
import { SURFACES } from '../src/ui/surface/kinds.ts';
import { SLOT_PANELS } from '../src/ui/surface/slots.ts';
import { openChart, toggleChart } from '../src/ui/bigtime/open.ts';
import { chartCompact } from '../src/ui/bigtime/compact.ts';
import { useBig } from '../src/ui/bigtime/store.ts';
import { useUi } from '../src/ui/ui-store.ts';
import { BT } from '../src/ui/bigtime/words.ts';
import { leaveChart, momentFor } from '../src/ui/bigtime/story-pins.ts';
import { hasFeature, runFeature } from '../src/ui/shell/features.ts';
import { startHistory } from '../src/ui/history/bind.ts';
import { setImmediate as later } from 'node:timers/promises';

const read = (p: string) => readFileSync(p, 'utf8');
/** every source file under src/ui (not the engine copy), comments kept */
function sources(dir = 'src/ui', out: string[] = []): string[] {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) sources(p, out); else if (/\.(ts|tsx)$/.test(n)) out.push(p);
  }
  return out;
}
const code = (p: string) => read(p).replace(/\/\*[^]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const WIDE = { w: 1366, h: 900, safe: { top: 0, right: 0, bottom: 0, left: 0 } }, PHONE = { w: 390, h: 844, safe: { top: 0, right: 0, bottom: 0, left: 0 } };
const reset = (vp = WIDE) => { useShell.setState({ sheet: null, panels: { compare: false, why: false } }); useBig.setState({ panel: 'story' }); useUi.setState({ vp }); };

test('no surface renders What happened, and History is no panel of its own', () => {
  assert.equal(BT.title, 'Chart', 'the card is titled Chart');
  assert.ok(!existsSync('src/ui/bigtime/Happened.tsx') && !existsSync('src/ui/history/HistorySheet.tsx') && !existsSync('src/ui/history/HistoryList.tsx'), 'the three files are gone');
  assert.ok(!('happened' in BT), 'no word for it');
  for (const f of sources()) {
    const c = code(f);
    assert.ok(!/['"`]What happened['"`]/.test(c), `${f} says What happened`);
    assert.ok(!/<Happened\b|HistorySheet|HistoryList|panel === 'happened'|panels\.history/.test(c), `${f} draws the old list or panel`);
  }
  assert.ok(!(SHELL_PANEL_IDS as readonly string[]).includes('history'), 'not a shell panel');
  assert.ok(!('history' in SURFACES) && !(SLOT_PANELS as readonly string[]).includes('history'), 'not a surface or a slot');
  assert.ok(!existsSync('src/ui/shell/origin.ts'), 'nothing goes to History and back any more (the origin door is gone)');
});

test('one entry, one sheet: the one Chart control (the play bar\'s button, or the phone\'s readout word) opens the same sheet the same way on every device', async () => {
  reset();
  const off = startHistory();
  assert.ok(hasFeature('chart') && !hasFeature('history' as never), 'one feature: Chart');
  // (the bar reads the door in when the button is pressed, not before the first picture: tests/boot-entry.test.ts)
  const press = async () => { runFeature('chart', 'Chart'); await later(); await later(); };
  for (const vp of [WIDE, PHONE]) {
    reset(vp);
    await press();
    assert.equal(useShell.getState().sheet, 'timeline', 'opens'); assert.equal(useBig.getState().panel, 'story', 'on Story the first time');
    await press();
    assert.equal(useShell.getState().sheet, null, 'a second press closes it');
  }
  // the side the learner left is the side it opens on
  reset(); useBig.setState({ panel: 'graph' }); await press(); assert.equal(useBig.getState().panel, 'graph'); await press();
  // a menu in the slot gives way to it
  reset(); useShell.getState().open('settings'); openChart(); assert.equal(useShell.getState().sheet, 'timeline');
  off(); reset();
  assert.ok(chartCompact(PHONE) && !chartCompact(WIDE));
  // every door is that one, and none is named History: the bar, the readout's word, Settings' row, the menu's link, the Histories menu's chart, the audit's captures
  const bind = read('src/ui/history/bind.ts');
  assert.ok(bind.includes("registerFeature('chart', () => { void pressChart(); })") && bind.includes('.toggleChart()'), 'the one feature runs pressChart, which toggles the sheet once the door is in');
  assert.equal((read('src/ui/shell/PlayBar.tsx').match(/runFeature\('chart', BT\.title\)/g) ?? []).length, 2, 'the bar\'s Chart button and the phone\'s readout word');
  assert.doesNotMatch(read('src/ui/shell/PlayBar.tsx'), /tl-hist|runFeature\('history'/, 'no second button for History');
  for (const [f, re] of [['src/ui/histories/HistoryPv.tsx', /openChart\(\)/], ['src/ui/debug/audit/capture-promo-extra.ts', /openChart\(/]] as const) assert.match(read(f), re, f);
  for (const f of sources()) if (!/bigtime\/open\.ts$/.test(f)) assert.ok(!/(open|toggle)\('timeline'\)/.test(code(f)), `${f} opens the Chart by hand, not by openChart`);
  const words = read('src/ui/strings.generated.ts');
  assert.doesNotMatch(words, /"label": "History"/, 'no control says History');
  assert.match(words, /"controls": \[[^\]]*"Chart"/, 'the play bar has the Chart control');
});

test('every History action is reachable from the Story: Show on the figure, Compare with now, Undo, Redo (and Play the case)', () => {
  const story = read('src/ui/bigtime/Story.tsx'), card = read('src/ui/bigtime/TimelineCard.tsx');
  assert.match(story, /className="hs-go" onClick=\{\(\) => \{ leaveChart\(\); if \(!showInCase\(go, m\.day\)\) timeline\.goTo\(go\); \}\}>\{STORY\.show\}/, 'Show on the figure: the sheet goes (it covers the figure), then the figure moves');
  assert.match(story, /leaveChart\(\); pinEntry\(e\);[^]*?\{HIST\.compare\}/, 'Compare with now');
  assert.match(story, /runFeature\('undo', BT\.undo\)/); assert.match(story, /runFeature\('redo', BT\.redo\)/);
  assert.match(story, /playCase\(id\)\.then\(\(ok\) => \{ if \(ok\) leaveChart\(\)/, 'Play the case');
  // Undo and Redo are the head's tools on every layout (one place), Play the case the foot's one primary; the story is drawn once
  assert.equal((card.match(/<UndoRedo \/>/g) ?? []).length, 1, 'one pair, in the head');
  assert.match(card, /<ChartHead [^>]*tools=\{tools\}/);
  assert.equal((card.match(/<PlayCase \/>/g) ?? []).length, 2, 'at the side column\'s foot, or the card\'s on a phone');
  assert.match(story, /<Button kind="icon" icon="undo"/); assert.match(story, /<Button kind="icon" icon="redo"/);
  assert.match(story, /<Button kind="primary" wide icon="play" onClick=\{play\}>\{STORY\.play\}<\/Button>/, 'Play the case is the primary');
  assert.equal((card.match(/<Story /g) ?? []).length, 1, 'one Story, placed beside the chart or under it');
  assert.match(card, /BT\.story/); assert.match(card, /BT\.graph/);
  // the sheet goes only for what shows the figure; it never closes another menu
  useShell.setState({ sheet: 'timeline' }); leaveChart(); assert.equal(useShell.getState().sheet, null);
  useShell.setState({ sheet: 'settings' }); leaveChart(); assert.equal(useShell.getState().sheet, 'settings');
  reset();
});

test('the story and the chart\'s playhead follow each other by the one pin: scrolling sets it, a pin the chart made scrolls the story to the moment at that day', () => {
  const days = [0, 10, 21, 63, 64, 70];
  assert.equal(momentFor(days, 70), 5); assert.equal(momentFor(days, 66), 4); assert.equal(momentFor(days, 63), 3); assert.equal(momentFor(days, 5), 0);
  assert.equal(momentFor(days, -4), 0, 'before them all: the first');
  assert.equal(momentFor(days, 400), 5, 'after them all: the last');
  assert.equal(momentFor([], 3), 0);
  const story = read('src/ui/bigtime/Story.tsx');
  assert.match(story, /const put = \(day: number\) => \{ own\.current = day; ask\.current\(day\); \}/, 'a scroll puts the playhead on a day');
  assert.match(story, /pin == null \|\| pin === own\.current/, 'the story\'s own pin does not send it scrolling back');
  assert.match(story, /user\.current = false;\n\s+at\?\.scrollIntoView\(\{[^}]*behavior: 'smooth'/, 'a pin from the chart eases the story to its card, and is not taken for a hand');
  assert.match(read('src/ui/bigtime/TimelineCard.tsx'), /<Story onPick=\{pick\} \/>/, 'the card brings the day into the window');
});

test('one Chart, one control, one surface: no other button, menu row or sheet says Chart or draws it (owner, 2 Dec: "there are two charts")', () => {
  const words = read('src/ui/strings.generated.ts');
  // the interface words: Chart is one play bar control, and no top bar button, Settings row or menu link carries it
  const chartLabels = [...words.matchAll(/"label": "Chart"/g)].length;
  assert.equal(chartLabels, 0, 'no top bar button or Settings row is labelled Chart');
  assert.equal((words.match(/"Chart"/g) ?? []).length, 1, 'the one word Chart in the interface table is the play bar\'s control');
  assert.doesNotMatch(read('src/ui/shell/TopBar.tsx'), /feature="chart"|btnChart/, 'the top bar has no Chart button');
  assert.doesNotMatch(read('src/ui/settings/rows.ts'), /'Chart'|Top\/Chart/, 'Settings has no Chart row');
  assert.doesNotMatch(read('src/ui/menu/UMenu.tsx'), /openChart|<span>Chart<\/span>/, 'the menu has no Chart link');
  // a control that opens the Chart by feature is in the play bar and nowhere else
  const byFeature = sources().filter((f) => /runFeature\('chart'/.test(code(f)));
  assert.deepEqual(byFeature, ['src/ui/shell/PlayBar.tsx'], 'only the play bar presses the Chart feature');
  // the places that open the Chart for a reason (a case's look, the Histories menu's course, the audit) are not buttons named Chart
  const callers = sources().filter((f) => /\bopenChart\(/.test(code(f)) && !/bigtime\/open\.ts$/.test(f)).sort();
  assert.deepEqual(callers, ['src/ui/case/look-pane.ts', 'src/ui/debug/audit/capture-promo-extra.ts', 'src/ui/histories/HistoryPv.tsx']);
  // one surface draws it: TimelineCard is mounted by the timeline sheet only, and the sheet is the only one of its kind
  const mounts = sources().filter((f) => /<TimelineCard\b/.test(code(f)));
  assert.deepEqual(mounts, ['src/ui/bigtime/TimelineSheet.tsx']);
  assert.equal(Object.keys(SURFACES).filter((k) => /time|chart|history/i.test(k)).join(','), 'timeline', 'one chart surface');
  assert.equal(sources().filter((f) => /<TimelineSheet\b/.test(code(f))).length, 1, 'the sheet is mounted once');
  // nothing else draws the course over time: the old day-lane strip is not rendered anywhere
  const strip = sources().filter((f) => /timeline\/strip\.ts/.test(code(f)) && !/story-view\.ts$|case\/strip\.ts$/.test(f));   // (the case bar's rail uses the axis, it is not the chart)
  assert.deepEqual(strip, [], 'no second chart strip');
});

test('the Chart opens with a card up, on a phone and a wide screen alike: it puts away every card beside it, and a press that cannot load the door says so (owner, 2 Dec: "no chart on phone?")', async () => {
  const { putsAway, SLOT_PANELS } = await import('../src/ui/surface/slots.ts');
  const { pressChart } = await import('../src/ui/history/bind.ts');
  const { lazyPart } = await import('../src/boot/lazy-part.ts');
  // the slot table: the Chart is the full-width panel, so nothing stands beside it in either mode, and it puts away whatever is up
  const others = SLOT_PANELS.filter((p) => p !== 'timeline');
  for (const mode of ['sheet', 'float'] as const) {
    for (const up of others) {
      const away = putsAway('timeline', [up], mode);
      if (mode === 'sheet' || up !== 'action') assert.deepEqual(away, [up], `${mode}: ${up} goes when the Chart comes up`);
      // (and coming up over the Chart, it puts the Chart away: one sheet over the figure at a time)
      if (mode === 'sheet' || up !== 'action') assert.deepEqual(putsAway(up, ['timeline'], mode), ['timeline'], `${mode}: the Chart goes when ${up} comes up`);
    }
  }
  // a press whose door will not come in leaves the sheet shut AND says why, in the words of a failed part; it never does nothing
  reset(PHONE);
  const dead = lazyPart<typeof import('../src/ui/bigtime/open.ts')>(() => Promise.reject(new Error('Failed to fetch dynamically imported module')));
  assert.equal(await pressChart(dead), false);
  assert.equal(useShell.getState().sheet, null, 'no sheet');
  assert.ok(useShell.getState().toast?.tone === 'bad' && /^The chart (didn’t load|isn’t saved)|newer version/.test(useShell.getState().toast!.text), 'a note says the part did not come');
  // and the press that can load opens the sheet, on a phone
  const live = lazyPart(() => import('../src/ui/bigtime/open.ts'));
  assert.equal(await pressChart(live), true);
  assert.equal(useShell.getState().sheet, 'timeline');
  reset();
});

test('a segmented control is made of the shared tokens, so it reads the same in light and dark: no stylesheet mixes a colour with literal black or white, and the Chart\'s Story / What to graph switch is the Tests tab strip\'s track and lifted part (owner, 2 Dec, light mode)', async () => {
  const postcss = (await import('postcss')).default;
  const walk = (dir: string, out: string[] = []): string[] => { for (const n of readdirSync(dir)) { const p = join(dir, n); if (statSync(p).isDirectory()) walk(p, out); else if (n.endsWith('.css')) out.push(p); } return out; };
  const offenders: string[] = [];
  const decl = (css: string, sel: string, prop: string): string | undefined => { let v: string | undefined; postcss.parse(css).walkRules((r) => { if (r.selector === sel) r.walkDecls(prop, (d) => { v = d.value; }); }); return v; };
  // (the lifted original sheets in src/ui/styles are their own; every sheet the 3D app wrote is held to it)
  for (const f of walk('src/ui').filter((q) => !q.startsWith('src/ui/styles/'))) postcss.parse(read(f)).walkDecls((d) => {
    if (d.value.includes('color-mix(') && d.value.split(/[\s,()]+/).some((w) => w === 'black' || w === 'white')) offenders.push(`${f}: ${d.parent && 'selector' in d.parent ? d.parent.selector : ''} { ${d.prop} }`);
  });
  assert.deepEqual(offenders, [], 'a colour mixed with literal black or white is one theme\'s colour: mix the theme\'s own tokens');
  // (the Chart's switch is the one Seg, surface/Seg.tsx, whose look is surface/button.css)
  assert.match(read('src/ui/bigtime/TimelineCard.tsx'), /<Seg className="bt-seg"/);
  const seg = read('src/ui/surface/button.css'), tabs = read('src/ui/styles/app-07-floating.css');
  assert.equal(decl(seg, '.ui-seg', 'background'), decl(tabs, '.instr-tabs', 'background'), 'the same recessed track as the Tests tab strip');
  assert.equal(decl(seg, '.ui-seg > button[aria-pressed="true"]', 'background'), decl(tabs, '.instr-tab[aria-selected="true"]', 'background'), 'the same lifted part');
  assert.equal(decl(seg, '.ui-seg > button[aria-pressed="true"]', 'box-shadow'), decl(tabs, '.instr-tab[aria-selected="true"]', 'box-shadow'), 'the same soft edge');
  assert.equal(decl(seg, '.ui-seg > button', 'color'), decl(tabs, '.instr-tab', 'color'), 'the other part reads in the second text colour');
});

// S2 (owner, 3 Dec: "Do what you recommend"; docs/approved/chart-home.md): a phone held sideways (iPhone 18 Pro 874 x 402, Pro Max 956 x 440) gets the side column, not the three pages,
// and the sheet takes the whole screen there with the top bar and the dock eased out; every upright phone and the upright iPad keep the three pages (S1 A); the Mac and the iPad on its side keep the side column.
test('S2: a phone held sideways gets the side column over the whole screen; upright screens keep the pages', () => {
  const sizes: [string, number, number, boolean][] = [
    ['iPhone 18 Pro', 402, 874, true], ['iPhone 18 Pro Max', 440, 956, true], ['iPad upright', 820, 1180, true],
    ['iPhone 18 Pro sideways', 874, 402, false], ['iPhone 18 Pro Max sideways', 956, 440, false], ['iPad sideways', 1180, 820, false], ['Mac', 1440, 900, false],
  ];
  for (const [name, w, h, pages] of sizes) assert.equal(chartCompact({ w, h }), pages, `${name} ${w} x ${h}: ${pages ? 'the three pages' : 'the side column'}`);
});
