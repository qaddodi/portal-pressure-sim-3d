import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BUILT_PANES, PANES, TABS, PANE_ORDER, shortName, tinyName } from '../src/ui/tests/panes.ts';
import { testsPlace, sideWidth, roomWith } from '../src/ui/tests/place.ts';
import { freeRoom } from '../src/ui/shell/room.ts';
import { deviceClass } from '../src/ui/layout/device.ts';

const layer = readFileSync(new URL('../src/ui/tests/TestsLayer.tsx', import.meta.url), 'utf8');
const panesDir = readFileSync(new URL('../src/ui/tests/panes.ts', import.meta.url), 'utf8');

test('the tabs are the dock\'s eight instruments and Kidney after Ascites (Mohammad\'s pick B, 7 Dec 2026), one tab each (Over time left Pressure for the Chart), the short names', () => {
  assert.deepEqual(PANE_ORDER, ['profile', 'hvpg', 'doppler', 'endoscopy', 'abdomen', 'kidney', 'fibroscan', 'readouts', 'trials']);
  assert.equal(shortName('kidney'), 'Kidney');
  assert.deepEqual(TABS, PANE_ORDER);
  assert.equal(PANES.profile.name, 'Pressure');
  assert.equal(shortName('profile'), 'Pressure');
  assert.equal(PANES.hvpg.name, 'IR (HVPG)');
  assert.equal(shortName('hvpg'), 'IR');
  assert.equal(tinyName('endoscopy'), 'Scope');
  assert.equal(tinyName('fibroscan'), 'Fibro');
});


test('placement: a wide screen docks the card on the right at the original width; a phone takes a sheet over the foot; the figure keeps the rest', () => {
  assert.equal(sideWidth(1000), 500); assert.equal(sideWidth(1440), 500); assert.equal(sideWidth(2400), 600);
  const safe = { top: 0, right: 0, bottom: 0, left: 0 };
  const mac = { w: 1440, h: 900, safe }, d = deviceClass(mac.w, mac.h);
  const p = testsPlace(mac, d);
  assert.equal(p.kind, 'side');
  assert.equal(p.rect.x + p.rect.w + 12, mac.w);
  const room = freeRoom(mac, d), left = roomWith(room, p);
  assert.ok(left.w > 0 && left.x + left.w <= p.rect.x, 'the figure\'s room ends before the card');
  const phone = { w: 390, h: 844, safe: { top: 47, right: 0, bottom: 34, left: 0 } }, dp = deviceClass(phone.w, phone.h);
  const s = testsPlace(phone, dp);
  assert.equal(s.kind, 'sheet');
  assert.ok(s.rect.y + s.rect.h <= phone.h && s.rect.x >= 0 && s.rect.x + s.rect.w <= phone.w);
  const rest = roomWith(freeRoom(phone, dp), s);
  assert.ok(rest.h >= 0 && rest.y + rest.h <= s.rect.y, 'the figure keeps what the sheet leaves above it (original Half is one fixed 520 px, capped by the room: dock-sheet.js stops)');
});

// ── the card is the original dock's markup (dock.js: head row with the tabs and the close, .instr-tabs.ws-tabs, .it-full / .it-short, roving tabindex, arrow keys) ──
import { fitTabs } from '../src/ui/surface/tab-fit.ts';
import { TAB_ICONS } from '../src/ui/tests/kit/dock-words.js';

test('the Tests card wears the original dock\'s classes, so the lifted sheets style it (no copy of them)', () => {
  // (the head and the tab strip are the one panel head's, surface/PanelHead.tsx and Tabs.tsx, which emit the original dock's classes: .card-head, .tabbed, .instr-tabs, .card-close)
  const head = readFileSync(new URL('../src/ui/surface/PanelHead.tsx', import.meta.url), 'utf8'), tabs = readFileSync(new URL('../src/ui/surface/Tabs.tsx', import.meta.url), 'utf8');
  const all = [layer, head, tabs, readFileSync(new URL('../src/ui/tests/CompareLine.tsx', import.meta.url), 'utf8')].join('\n');
  assert.match(layer, /<PanelHead className="dock-head"[^>]*yieldTitle/, 'the head is the one panel head; its title steps aside for the tabs');
  assert.match(layer, /variant: 'icon', className: 'ws-tabs'/, 'the tabs are the one strip, icon variant');
  for (const c of ['instrument-workspace', 'float-ui', 'card-head', "' tabbed'", 'instr-tabs', 'instr-tab', 'it-t', 'it-full', 'it-short', 'card-close', 'dock-body', 'dock-pane', 'workspace-comparison']) assert.ok(all.includes(c), `the card has .${c}`);
  assert.ok(tabs.includes('tabIndex={t.id === value ? 0 : -1}'), 'roving tabindex: only the open tab is in the tab order');
  assert.ok(/'ArrowLeft', 'ArrowRight', 'Home', 'End'/.test(tabs), 'arrow keys, Home and End move between the tabs');
  assert.ok(layer.includes("document.getElementById('tabInstruments')?.focus()"), 'closing returns focus to the Tests button');
  assert.deepEqual(Object.keys(TAB_ICONS as Record<string, string>), PANE_ORDER, 'every tab has its original icon');
});

test('the tab row fits its width as dock.js fitTabs does: compact under 780, narrow under 520, tight under 420, and a bare open tab where its name would be cut', () => {
  assert.deepEqual(fitTabs(800, 8, 'Pressure'), { compact: false, narrow: false, tight: false, bare: false });
  assert.deepEqual(fitTabs(700, 8, 'Pressure'), { compact: true, narrow: false, tight: false, bare: false });
  assert.deepEqual(fitTabs(480, 8, 'Pressure'), { compact: true, narrow: true, tight: false, bare: false });
  assert.deepEqual(fitTabs(398, 8, 'IR'), { compact: true, narrow: true, tight: true, bare: false });
  assert.equal(fitTabs(300, 8, 'Endoscopy').bare, true, 'the open tab is an icon too when its whole name will not fit');
});
