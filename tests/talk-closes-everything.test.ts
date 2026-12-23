// A talk starting puts away everything free play has open (Mohammad, 4 Dec: "when i open a talk the test cards and any menus open should CLOSE"; on his Mac the Tests card's Scope tab
// stayed open behind the talk). One table over every surface (shell/talk-closes.ts TALK_CLOSES, a Record over surface/kinds.ts SURFACES) and one road into a talk (shell/talk.ts startTalk),
// so this opens every surface the app has, alone and all at once, starts a talk the way the menu, Presenter view, Search and a shared link do, and finds each one closed by its own close.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const { SURFACES } = await import('../src/ui/surface/kinds.ts');
const { TALK_CLOSES, OTHER_CLOSES, openForTalk, closeForTalk } = await import('../src/ui/shell/talk-closes.ts');
const { startTalk } = await import('../src/ui/shell/talk.ts');
const { useShell } = await import('../src/ui/shell/store.ts');
const { useUi } = await import('../src/ui/ui-store.ts');
const { useTests } = await import('../src/ui/tests/store.ts');
const { useTreat } = await import('../src/ui/treat/store.ts');
const { useSelection } = await import('../src/ui/action/selection.ts');
const { useDialogs, closeDialog } = await import('../src/ui/deck/dialogs.ts');
const { useGuard } = await import('../src/ui/case/guard.ts');
const { useCase } = await import('../src/ui/case/store.ts');
const { useContextMenu } = await import('../src/ui/shell/context-menu/store.ts');
const { CORE_TALKS } = await import('../src/ui/menu/library.ts');

type Id = keyof typeof TALK_CLOSES | keyof typeof OTHER_CLOSES;
const answers: unknown[] = [];
/** How a person opens each surface (the state its own opener writes). */
const OPEN: Record<Id, () => void> = {
  menu: () => useShell.setState({ sheet: 'menu' }), settings: () => useShell.setState({ sheet: 'settings' }), help: () => useShell.setState({ sheet: 'help' }),
  readings: () => useShell.setState({ sheet: 'readings' }), show: () => useShell.setState({ sheet: 'show' }), lens: () => useShell.setState({ sheet: 'lens' }),
  speed: () => useShell.setState({ sheet: 'speed' }), jump: () => useShell.setState({ sheet: 'jump' }), search: () => useShell.setState({ sheet: 'search' }),
  guide: () => useShell.setState({ sheet: 'guide' }), timeline: () => useShell.setState({ sheet: 'timeline' }),
  slides: () => useUi.setState({ jump: true }),
  tests: () => useTests.setState({ open: true, pane: 'endoscopy', state: 'focus' }), 'tips-views': () => useTests.setState({ open: true, pane: 'hvpg' }),
  treat: () => useTreat.setState({ open: true }),
  compare: () => useShell.setState({ panels: { ...useShell.getState().panels, compare: true } }),
  why: () => useShell.setState({ panels: { ...useShell.getState().panels, why: true } }),
  action: () => useSelection.setState({ sel: { type: 'organ', id: 'liver' } }),
  stop: () => useCase.setState({ phase: 'stop' }),
  reset: () => useShell.setState({ dialog: 'reset' }), about: () => useShell.setState({ dialog: 'about' }), privacy: () => useShell.setState({ dialog: 'privacy' }),
  studies: () => useShell.setState({ dialog: 'studies' }),
  'deck-dialog': () => useDialogs.setState({ dialog: { kind: 'confirm', title: 'Delete?', body: '', yes: 'Delete', danger: true, done: (v: boolean) => { answers.push(v); closeDialog(); } } }),
  'case-guard': () => useGuard.setState({ ask: { kind: 'patient', words: { title: '', body: '' }, done: (leave: boolean) => { answers.push(leave); useGuard.setState({ ask: null }); } } as never }),
  'figure-menu': () => useContextMenu.setState({ at: { x: 10, y: 10, touch: false }, target: null }),
};
/** Free play with nothing open (the case off), between the cases below. */
const reset = () => { closeForTalk(); useCase.setState({ phase: 'off' }); answers.length = 0; };
const ALL = [...Object.keys(TALK_CLOSES), ...Object.keys(OTHER_CLOSES)] as Id[];

test('the table names every surface the app has, and nothing else', () => {
  assert.deepEqual(Object.keys(TALK_CLOSES).sort(), Object.keys(SURFACES).sort());
});

test('each surface, opened alone, is closed when a talk starts, by its own close', () => {
  for (const id of ALL) {
    reset();
    OPEN[id]();
    assert.ok(openForTalk().includes(id), `${id} reads as open once opened`);
    assert.equal(startTalk(CORE_TALKS[0], 0), true);
    assert.deepEqual(openForTalk(), [], `${id} is closed when the talk starts`);
    if (id === 'deck-dialog') assert.deepEqual(answers, [false], 'a library question is answered as its Cancel answers it');
    if (id === 'case-guard') assert.deepEqual(answers, [false], 'the case question is answered "Stay"');
  }
});

test('everything open at once (Tests in focus on Scope, Treat, Compare, Why, the card, a menu, a dialog, the figure menu, a case) closes when a talk starts', () => {
  reset();
  // (one menu stands in the slot at a time: Show, the one in his screenshot's place)
  for (const id of ['tests', 'treat', 'compare', 'why', 'action', 'stop', 'show', 'about', 'slides', 'deck-dialog', 'case-guard', 'figure-menu'] as Id[]) OPEN[id]();
  assert.ok(openForTalk().length >= 10);
  // every road into a talk is startTalk: the menu's Present (talk/library.ts present), Presenter view (present), Search and a shared link or restored session (open-link.ts)
  assert.equal(startTalk(CORE_TALKS[1], 2), true);
  assert.deepEqual(openForTalk(), []);
  assert.equal(useTests.getState().state, 'open', 'a focused instrument goes back with the card');
});

test('a pinned moment is let go when a talk starts, with its panel shut or open, so it does not hold the figure behind the talk (19 Dec review E-13)', async () => {
  const { useCompare } = await import('../src/ui/compare/store.ts');
  for (const panel of [false, true]) {
    reset();
    useCompare.setState({ snap: { label: 'x', when: 'Day 1', changes: [] } as never, view: 'A' });
    if (panel) OPEN.compare();
    assert.ok(openForTalk().includes('compare'), 'a pin reads as open');
    assert.equal(startTalk(CORE_TALKS[0], 0), true);
    assert.equal(useCompare.getState().snap, null, `no pin survives (panel ${panel ? 'open' : 'shut'})`);
    assert.equal(useCompare.getState().view, 'B');
  }
});

test('a talk that is not there closes nothing (the menu opens at Present to say so)', () => {
  reset();
  OPEN.tests();
  assert.equal(startTalk('no-such-talk', 0), false);
  assert.equal(useTests.getState().open, true);
  assert.equal(useShell.getState().sheet, 'menu');
  closeForTalk();
});

test('every road into a talk goes through startTalk: openDeck with a deck is called in shell/talk.ts alone', () => {
  const files: string[] = [];
  const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(ts|tsx|js)$/.test(f)) files.push(p); } };
  walk('src');
  const callers = files.filter((f) => /\.openDeck\((?!null\))/.test(readFileSync(f, 'utf8')));
  assert.deepEqual(callers.map((f) => f.replaceAll('\\', '/')), ['src/ui/shell/talk.ts']);
  assert.match(readFileSync('src/ui/shell/talk.ts', 'utf8'), /if \(!ok\) talkMissing\(\);\n[^\n]*\n\s*else closeForTalk\(\);/);
});
