// Menu unification, stage 0 (reports/menu-unification.md): one sheet-or-float answer for every surface, one table of what a panel coming up puts away.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import { surfaceModeOf } from '../src/ui/surface/mode.ts';
import { putsAway, SLOT_PANELS } from '../src/ui/surface/slots.ts';
import { SURFACES, kindOf, closesOnOutsidePress, takesRoom, type SurfaceId } from '../src/ui/surface/kinds.ts';

test('one mode for a table of screens: a sheet exactly when the thumb dock is up (up to 1100 px wide, held upright)', () => {
  const cases: [number, number, 'sheet' | 'float'][] = [
    [390, 844, 'sheet'], [375, 667, 'sheet'], [820, 1180, 'sheet'], [1024, 1366, 'sheet'],
    [844, 390, 'float'], [667, 375, 'float'], [1180, 820, 'float'], [1366, 1024, 'float'], [1440, 900, 'float'], [1920, 1080, 'float'],
  ];
  for (const [w, h, want] of cases) assert.equal(surfaceModeOf(w, h), want, `${w} x ${h}`);
});

test('every Sheet id of the shell has a kind', () => {
  const store = readFileSync('src/ui/shell/store.ts', 'utf8');
  const ids = /export type Sheet = ([^;]+);/.exec(store)![1].match(/'([a-z-]+)'/g)!.map((s) => s.slice(1, -1));
  for (const id of ids) assert.ok(id in SURFACES, `${id} has no entry in surface/kinds.ts`);
});

test('the kind decides the rules: panels never close on a press outside and take the figure\'s room; menus and dialogs close on one and take none', () => {
  for (const id of Object.keys(SURFACES) as SurfaceId[]) {
    const panel = kindOf(id) === 'panel';
    assert.equal(closesOnOutsidePress(id), !panel, id);
    assert.equal(takesRoom(id), panel && id !== 'action', id);   // (the action card stands over the figure and never moves it: owner, 1 Dec)
  }
});

test('sheet mode: one panel at a time, but the action card and Tests share the foot', () => {
  for (const p of SLOT_PANELS) {
    const others = SLOT_PANELS.filter((q) => q !== p);
    const away = putsAway(p, SLOT_PANELS, 'sheet');
    const keep = p === 'tests' ? ['action'] : p === 'action' ? ['tests'] : [];
    assert.deepEqual(away.sort(), others.filter((q) => !keep.includes(q)).sort(), p);
  }
  // the cases action/boot.ts held by hand before 27 Nov
  assert.deepEqual(putsAway('tests', ['treat'], 'sheet'), ['treat'], 'Tests coming up puts Treat away (Treat\'s Paracentesis opens Ascites)');
  assert.deepEqual(putsAway('treat', ['tests'], 'sheet'), ['tests'], 'Treat coming up puts Tests away');
  assert.deepEqual(putsAway('action', ['treat'], 'sheet'), ['treat'], 'a structure selected puts Treat away');
  assert.deepEqual(putsAway('treat', ['action'], 'sheet'), ['action'], 'Treat coming up puts the structure\'s card away');
  assert.deepEqual(putsAway('action', ['tests'], 'sheet'), [], 'a tap on a structure with Tests up chooses what Tests reads');
});

test('float mode: the right column holds any two side by side when they fit, the oldest goes first; the chart fills it alone; the left column is never put away', () => {
  const fit = () => true, tight = () => false;
  assert.deepEqual(putsAway('treat', ['tests'], 'float', fit), [], 'Treat beside Tests');
  assert.deepEqual(putsAway('tests', ['treat'], 'float', fit), [], 'Tests beside Treat');
  assert.deepEqual(putsAway('why', ['treat'], 'float', fit), [], 'Why beside Treat (the owner\'s Mac report: a side panel put Treat away)');
  assert.deepEqual(putsAway('treat', ['why'], 'float', fit), []);
  assert.deepEqual(putsAway('why', ['treat', 'tests'], 'float', fit), ['treat'], 'a third puts away the one opened longest ago');
  assert.deepEqual(putsAway('why', ['tests', 'treat'], 'float', fit), ['tests'], 'whichever that is, Tests too');
  assert.deepEqual(putsAway('treat', ['why', 'tests', 'action'], 'float', fit), ['why'], 'the action card is not in the column');
  assert.deepEqual(putsAway('why', ['treat'], 'float', tight), ['treat'], 'two that do not fit: the newest replaces the other');
  assert.deepEqual(putsAway('timeline', ['why', 'tests'], 'float', fit), ['why', 'tests'], 'the full-width chart fills the column alone');
  assert.deepEqual(putsAway('why', ['timeline'], 'float', fit), ['timeline'], 'and goes for any right-hand panel');
  assert.deepEqual(putsAway('action', ['treat', 'tests', 'why'], 'float', fit), [], 'the action card is the left column: it puts none away');
  for (const p of ['tests', 'treat', 'compare', 'why', 'timeline'] as const) assert.ok(!putsAway(p, ['action'], 'float', fit).includes('action'), `${p} leaves the action card`);
});

test('the order is kept by the wire: what came up joins at the end, a panel opened again keeps its place, what closed leaves; Esc closes the newest first', () => {
  const wire = readFileSync('src/ui/surface/wire.ts', 'utf8') + readFileSync('src/ui/surface/panel-state.ts', 'utf8');   // (each panel's open state is its own file: panel-state.ts)
  assert.match(wire, /order = \[\.\.\.order\.filter\(\(q\) => !away\.includes\(q\)\), p\]/);
  assert.match(wire, /if \(!open\.has\(p\) \|\| order\.includes\(p\)\) continue;/, 'a panel already in the order keeps its place');
  assert.match(wire, /putsAway\(p, order, surfaceModeNow\(\), fitsNow\(order\.includes\('action'\)\)\)/, 'the fit is the screen\'s (panel-place.ts fitsTogether)');
  assert.match(readFileSync('src/ui/keys/esc-now.ts', 'utf8'), /...escPanels\(sh\)/);
});

test('Compare and Why have their own open flags: a menu opens over them, two stand together, and only a phone\'s menu still takes their place', async () => {
  const { useShell } = await import('../src/ui/shell/store.ts');
  const st = () => useShell.getState();
  useShell.setState({ sheet: null, panels: { compare: false, why: false } });
  st().open('why');
  assert.equal(st().panels.why, true); assert.equal(st().sheet, null, 'the menus\' slot is left alone');
  st().open('settings');
  assert.equal(st().panels.why, true, 'Settings opens over Why (the owner\'s Mac: opening Settings closed it)');
  st().open('compare');
  assert.deepEqual(st().panels, { compare: true, why: true }, 'Why and Compare stand together (the slot table decides what fits)');
  assert.equal(st().sheet, null, 'the menu the panel was chosen from goes');
  st().toggle('compare'); assert.equal(st().panels.compare, false);
  st().close(); assert.equal(st().panels.why, true, 'close() is the menus\' slot only');
  st().closePanel('why'); assert.equal(st().panels.why, false);
  const { SHELL_PANEL_IDS } = await import('../src/ui/shell/store.ts');
  assert.ok(!(SHELL_PANEL_IDS as readonly string[]).includes('history'), 'History is no panel: its story is the Chart\'s side');
  const wire = readFileSync('src/ui/surface/wire.ts', 'utf8') + readFileSync('src/ui/surface/panel-state.ts', 'utf8');   // (each panel's open state is its own file: panel-state.ts)
  assert.match(wire, /compare: shellPanel\('compare'\), why: shellPanel\('why'\)/);
  assert.match(wire, /open: \(\) => useShell\.getState\(\)\.panels\[id\]/, 'the wire reads each panel\'s own flag');
  assert.match(wire, /if \(menuUp && surfaceModeNow\(\) === 'sheet'\) for \(const p of SHELL_PANEL_IDS\) s\.closePanel\(p\);/, 'sheet mode as before: one sheet over the dock');
});

test('the slot rules live in the table, not in hand-written subscriptions; menus no longer put Treat away', () => {
  const boot = readFileSync('src/ui/action/boot.ts', 'utf8');
  assert.match(boot, /startSlots\(\)/);
  assert.doesNotMatch(boot, /CARD_SHEETS/);
  assert.doesNotMatch(boot, /usesBottomBar\(useUi\.getState\(\)\.device\) && useTreat/);
});

test('whichever panel is open, one that comes up stays up: only the ones the table names go (Treat, then Tests on an iPhone, closed both)', async () => {
  registerHooks({ load: (url, ctx, next) => (new URL(url).pathname.slice(-4) === '.css' ? { format: 'module', source: '', shortCircuit: true } : next(url, ctx)) });
  const g = globalThis as { innerWidth?: number; innerHeight?: number };
  const { startSlots, openPanels } = await import('../src/ui/surface/wire.ts');
  const { useUi } = await import('../src/ui/ui-store.ts');
  const { useShell } = await import('../src/ui/shell/store.ts');
  const { useTreat } = await import('../src/ui/treat/store.ts');
  const { useTests } = await import('../src/ui/tests/store.ts');
  const { useSelection } = await import('../src/ui/action/selection.ts');
  const { PANEL_STATE } = await import('../src/ui/surface/panel-state.ts');
  const open: Record<string, () => void> = {
    tests: () => useTests.setState({ open: true }), treat: () => useTreat.setState({ open: true }), action: () => useSelection.setState({ sel: { type: 'organ', id: 'liver' } as never }),
    compare: () => useShell.getState().open('compare'), why: () => useShell.getState().open('why'), timeline: () => useShell.getState().open('timeline'),
  };
  const stop = startSlots();
  try {
    for (const [device, w, h] of [['phone-portrait', 402, 874], ['desktop', 1440, 900], ['desktop', 1110, 700]] as const) {
      g.innerWidth = w; g.innerHeight = h;
      useUi.setState({ device, vp: { ...useUi.getState().vp, w, h } });
      const mode = surfaceModeOf(w, h);
      for (const a of SLOT_PANELS) for (const b of SLOT_PANELS) {
        if (a === b) continue;
        for (const p of SLOT_PANELS) PANEL_STATE[p].close();
        open[a]!(); open[b]!();
        const up = openPanels();
        assert.ok(up.some((p) => p === b), `${w} x ${h}: ${a}, then ${b}: ${up.join(' and ') || 'nothing'} is up`);
        if (mode === 'sheet') assert.equal(up.some((p) => p === a), putsAway(b, [a], 'sheet').length === 0, `${a}, then ${b}`);
      }
    }
  } finally { for (const p of SLOT_PANELS) PANEL_STATE[p].close(); stop(); delete g.innerWidth; delete g.innerHeight; }
});
