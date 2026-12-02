// The phone's Cards sheet is one of the menus (owner, 1 Dec 2026: "the menus are unified so they should act the same including the cards"): the same rise and leave, the same time on
// screen after a close, the same clip behind the dock, the same clear scrim, one sheet at a time, and the one Esc order. Only the sideways card swipe is its own (foot-swipe.ts).
import './cards-on.ts';   // (Cards is shelved, off by default: this tests the cards themselves, so it turns them on first)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bindOneSheet, gateGiveBack, giveCardsBack, putCardsAway, useWidgets, type SheetSlot } from '../src/ui/widgets/store.ts';

const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const css = src('src/ui/widgets/widgets.css').replace(/\/\*[\s\S]*?\*\//g, '');

test('the Cards sheet rises and leaves by the one phone-sheet motion of the menus (menu-motion.css), never its own', () => {
  const base = /\n\.wg-foot \{([^}]*)\}/.exec(css)?.[1] ?? '';
  assert.match(base, /animation: mn-sheet-in var\(--d-small\) var\(--sheet-ease\) both;/, base);
  assert.match(css, /\.wg-foot\.leaving \{ animation: mn-sheet-out var\(--d-small\) var\(--sheet-ease\) forwards;/);
  assert.ok(!/wg-foot-in|wg-foot-out/.test(css), 'no motion of its own');
  // (its pull is the shared one: sheet-swipe.css stills the animation while a finger has it, on the same `translate` the menus ride)
  assert.match(src('src/ui/widgets/WidgetsUi.tsx'), /useSheetSwipe\(box, close,/);
  // the reduced-motion fade is the menus' (--sheet-rise 0), not the cards' own fade
  const reduced = css.slice(css.indexOf('prefers-reduced-motion'));
  assert.ok(!/\.wg-foot(\.leaving)?,/.test(reduced), 'the upright sheet takes the menus\' reduced motion');
});

test('it stays on screen for a menu sheet\'s leave, stands in the sheets\' clip behind the dock, and over the menus\' clear scrim', () => {
  const ui = src('src/ui/widgets/WidgetsUi.tsx');
  const foot = ui.slice(ui.indexOf('function FootWidgets'));
  assert.match(foot, /usePresence\(open, side \? D_SURFACE \+ LEAVE_SLACK_MS : leaveMs\('menu', 'sheet'\)\)/);
  assert.match(foot, /<SheetClip id="cards"><div className=\{`um-scrim wg-scrim\$\{sheet\.leaving \? ' out' : ''\}`\} onPointerDown=\{close\} \/>\{section\}<\/SheetClip>/);
  // the scrim is under the sheet (the cards' clip draws its scrim at the panel layer less one; the sheet is at the panel layer)
  assert.match(css, /html \.sh-clip-in > \.um-scrim\.wg-scrim \{ position: absolute; z-index: calc\(var\(--z-panel, 10\) - 1\); \}/);
  assert.match(css, /\n\.wg-foot \{[^}]*z-index: var\(--z-panel\)/);
  // on its side it is a side card, not a sheet: no clip, no scrim, its own place (Fable rec 5)
  assert.match(foot, /if \(side\) return <div className="wg-side"/);
});

test('one sheet at a time where surfaces are sheets: Cards puts the menu away, and a menu or sheet puts Cards away', () => {
  let slot: SheetSlot = { sheet: null, panels: { history: false, compare: false, why: false } };
  const subs = new Set<(s: SheetSlot, p: SheetSlot) => void>();
  const set = (n: Partial<SheetSlot>) => { const p = slot; slot = { ...slot, ...n }; subs.forEach((f) => f(slot, p)); };
  const shell = { getState: () => ({ ...slot, closeAll: () => set({ sheet: null, panels: { history: false, compare: false, why: false } }) }), subscribe: (f: (s: SheetSlot, p: SheetSlot) => void) => { subs.add(f); return () => subs.delete(f); } };
  let sheetMode = true;
  const off = bindOneSheet(shell, () => sheetMode);
  try {
    for (const opener of ['settings', 'search', 'layers', 'help']) {
      useWidgets.setState({ open: true });
      set({ sheet: opener });
      assert.equal(useWidgets.getState().open, false, `${opener} puts Cards away`);
      useWidgets.setState({ open: true });
      assert.equal(slot.sheet, null, `Cards (the C key, Search) puts ${opener} away`);
    }
    useWidgets.setState({ open: false });
    set({ panels: { history: true, compare: false, why: false } });
    useWidgets.setState({ open: true });
    assert.equal(slot.panels.history, false, 'and a shell sheet (History)');
    set({ panels: { history: false, compare: true, why: false } });
    assert.equal(useWidgets.getState().open, false, 'Compare puts Cards away');
    // a wide screen: the gallery is a right-column panel, and a floating menu stands over it as over every panel
    sheetMode = false;
    useWidgets.setState({ open: true });
    set({ sheet: 'settings' });
    assert.equal(useWidgets.getState().open, true, 'a Mac menu leaves the gallery up');
    useWidgets.setState({ open: false }); useWidgets.setState({ open: true });
    assert.equal(slot.sheet, 'settings', 'and the gallery leaves the menu up');
  } finally { off(); useWidgets.setState({ open: false }); }
});

test('Esc keeps the one order: a dialog or menu over the gallery goes first, then the gallery (keys/escape.ts)', () => {
  const layer = src('src/ui/widgets/WidgetsLayer.tsx');
  // (and a popup over a card, its Vessel list or right-click menu, goes before the gallery: external review #6, tests/gallery-anchor-esc.test.ts)
  assert.match(layer, /if \(dialogOpen\(\) \|\| sh\.dialog \|\| \(sh\.sheet && !isPanel\(sh\.sheet\)\) \|\| popupHoldsEsc\(\)\) return;/);
  assert.match(layer, /useEffect\(\(\) => bindOneSheet\(useShell, sheetMode\), \[\]\);/);
});

test('rec 87: the sheet that put Cards away gives it back when it closes, and only that sheet', () => {
  let slot: SheetSlot = { sheet: null, panels: { history: false, compare: false, why: false } };
  const subs = new Set<(s: SheetSlot, p: SheetSlot) => void>();
  const set = (n: Partial<SheetSlot>) => { const p = slot; slot = { ...slot, ...n }; subs.forEach((f) => f(slot, p)); };
  const shell = { getState: () => ({ ...slot, closeAll: () => set({ sheet: null, panels: { history: false, compare: false, why: false } }) }), subscribe: (f: (s: SheetSlot, p: SheetSlot) => void) => { subs.add(f); return () => subs.delete(f); } };
  let sheetMode = true;
  const off = bindOneSheet(shell, () => sheetMode);
  try {
    useWidgets.setState({ open: true, card: useWidgets.getState().card });
    const card = useWidgets.getState().card;
    set({ sheet: 'settings' });
    assert.equal(useWidgets.getState().open, false);
    set({ sheet: 'layers' });
    assert.equal(useWidgets.getState().open, false, 'from one menu to another it stays away');
    set({ sheet: null });
    assert.equal(useWidgets.getState().open, true, 'Cards rises again');
    assert.equal(useWidgets.getState().card, card, 'on the same card');
    // shut by the owner: a menu opening and closing never brings it
    useWidgets.getState().close();
    set({ sheet: 'settings' }); set({ sheet: null });
    assert.equal(useWidgets.getState().open, false, 'a Cards the owner shut stays shut');
    // Cards opened over the menu (it puts the menu away) clears the mark
    useWidgets.setState({ open: true });
    set({ sheet: 'help' });
    useWidgets.setState({ open: true });
    useWidgets.getState().close();
    assert.equal(useWidgets.getState().open, false, 'opened and shut again, it is not brought back');
    // a wide screen has no sheets: nothing is brought back
    sheetMode = false;
    useWidgets.setState({ open: true });
    set({ sheet: 'settings' }); set({ sheet: null });
    assert.equal(useWidgets.getState().open, true, 'the gallery never went');
  } finally { off(); useWidgets.setState({ open: false }); }
});

test('rec 87: Treat and Tests give Cards back by the same two calls; rec 77: the phone\'s head is one line', () => {
  const layer = src('src/ui/widgets/WidgetsLayer.tsx');
  assert.match(layer, /useTreat\.subscribe\(\(s, p\) => \{ if \(s\.open && !p\.open\) putCardsAway\(sheetMode\); else if \(!s\.open && p\.open\) giveCardsBack\(sheetMode\); \}\)/);
  assert.match(layer, /useSelection\.subscribe\(\(s, p\) => \{\n\s+if \(!!s\.sel === !!p\.sel\) return;\n\s+if \(s\.sel\) \{ if \(sheetMode\(\)\) putCardsAway\(sheetMode\); \} else giveCardsBack\(sheetMode\);/, 'the vessel card');
  const ui = src('src/ui/widgets/WidgetsUi.tsx');
  assert.ok(!ui.includes('wg-kick'), 'no group line over the phone card\'s name');
  assert.match(ui, /<div className="wg-head one"><h3 className="wg-name">\{title\}<\/h3><span className="wg-count" aria-live="polite">\{count\}<\/span>\{flip\}\{action\}<\/div>/);
});

test('rec 87: the vessel\'s card (a selection) puts Cards away and gives it back, but not while another sheet or card still stands', () => {
  let up = false;
  gateGiveBack(() => up);
  try {
    useWidgets.setState({ open: true });
    putCardsAway(() => true);
    assert.equal(useWidgets.getState().open, false);
    up = true;
    giveCardsBack(() => true);
    assert.equal(useWidgets.getState().open, false, 'Treat or a menu still stands: Cards waits');
    up = false;
    giveCardsBack(() => true);
    assert.equal(useWidgets.getState().open, true, 'the last one went: Cards rises');
    giveCardsBack(() => true);
    useWidgets.getState().close();
    giveCardsBack(() => true);
    assert.equal(useWidgets.getState().open, false, 'only once per putting away');
    // a wide screen: it was never put away by a sheet
    useWidgets.setState({ open: true });
    putCardsAway(() => false);
    giveCardsBack(() => false);
    assert.equal(useWidgets.getState().open, false, 'no sheets on a wide screen: nothing is brought back');
  } finally { gateGiveBack(() => false); useWidgets.setState({ open: false }); }
});
