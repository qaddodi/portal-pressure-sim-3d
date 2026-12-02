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
const reset = (vp = WIDE) => { useShell.setState({ sheet: null, panels: { compare: false, why: false } }); useBig.setState({ panel: 'story', raised: false }); useUi.setState({ vp }); };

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

test('both bar buttons open the same sheet: History on Story, Chart on What to graph; one door (openChart) for every way in', async () => {
  reset();
  const off = startHistory();
  assert.ok(hasFeature('history') && hasFeature('chart'));
  // (the bar reads the door in when a button is pressed, not before the first picture: tests/boot-entry.test.ts)
  const press = async (id: 'history' | 'chart') => { runFeature(id, id); await later(); await later(); };
  await press('history');
  assert.equal(useShell.getState().sheet, 'timeline'); assert.equal(useBig.getState().panel, 'story');
  // beside the figure: the Chart button turns the same sheet to its other side, a second press closes it
  await press('chart');
  assert.equal(useShell.getState().sheet, 'timeline'); assert.equal(useBig.getState().panel, 'graph');
  await press('chart');
  assert.equal(useShell.getState().sheet, null);
  // and the other way round
  reset(); await press('chart'); assert.equal(useBig.getState().panel, 'graph');
  await press('history'); assert.equal(useShell.getState().sheet, 'timeline'); assert.equal(useBig.getState().panel, 'story');
  await press('history'); assert.equal(useShell.getState().sheet, null);
  // a phone has one layout (the story under the chart): either button closes it, and opening never raises What to graph over the chart
  reset(PHONE); assert.ok(chartCompact(PHONE));
  await press('history'); assert.equal(useShell.getState().sheet, 'timeline'); assert.equal(useBig.getState().raised, false);
  await press('chart'); assert.equal(useShell.getState().sheet, null);
  // a menu in the slot gives way to it
  reset(); useShell.getState().open('settings'); openChart({ side: 'story' }); assert.equal(useShell.getState().sheet, 'timeline');
  off(); reset();
  // every door is that one: the bar's two buttons and the readout's word (features, read in on a press), Settings' row, the menu's link, the Histories menu's chart, the audit's captures
  assert.match(read('src/ui/history/bind.ts'), /registerFeature\('history', toggle\('story'\)\)[^]*registerFeature\('chart', toggle\('graph'\)\)/);
  assert.equal((read('src/ui/shell/PlayBar.tsx').match(/runFeature\('chart', BT\.title\)/g) ?? []).length, 2, 'the bar\'s Chart button and the phone\'s readout word');
  for (const [f, re] of [['src/ui/settings/SettingsSheet.tsx', /openChart\(\{ side: 'story' \}\)/],
    ['src/ui/menu/UMenu.tsx', /openChart\(\{ side: 'story' \}\)/], ['src/ui/histories/HistoryPv.tsx', /openChart\(\{ side: 'graph' \}\)/], ['src/ui/debug/audit/capture-promo-extra.ts', /openChart\(/]] as const) assert.match(read(f), re, f);
  for (const f of sources()) if (!/bigtime\/open\.ts$/.test(f)) assert.ok(!/(open|toggle)\('timeline'\)/.test(code(f)), `${f} opens the Chart by hand, not by openChart`);
});

test('every History action is reachable from the Story: Show on the figure, Compare with now, Undo, Redo (and Play the case)', () => {
  const story = read('src/ui/bigtime/Story.tsx'), card = read('src/ui/bigtime/TimelineCard.tsx');
  assert.match(story, /className="hs-go" onClick=\{\(\) => \{ leaveChart\(\); if \(!showInCase\(go, m\.day\)\) timeline\.goTo\(go\); \}\}>\{STORY\.show\}/, 'Show on the figure: the sheet goes (it covers the figure), then the figure moves');
  assert.match(story, /leaveChart\(\); pinEntry\(e\);[^]*?\{HIST\.compare\}/, 'Compare with now');
  assert.match(story, /runFeature\('undo', BT\.undo\)/); assert.match(story, /runFeature\('redo', BT\.redo\)/);
  assert.match(story, /playCase\(id\)\.then\(\(ok\) => \{ if \(ok\) leaveChart\(\)/, 'Play the case');
  // the foot has Undo and Redo on both layouts, the story is drawn once
  assert.equal((card.match(/<UndoRedo \/>/g) ?? []).length, 2, 'beside the figure and on a phone');
  assert.match(card, /<footer className="bt-foot">[^]*<UndoRedo \/>[^]*<\/footer>/); assert.match(card, /<footer className="bt-sidefoot"><UndoRedo \/><\/footer>/);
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
