// Two talks asked in a row while the first one's chunks are still being read: the one asked LAST opens, whichever answer comes back last (11 Dec outside review).
// The start's number used to be taken in `begin`, after the chunks came back, so the older request, resuming after the newer, took the start over.
import test from 'node:test';
import assert from 'node:assert/strict';

// The talk's charts are a chunk of their own, held here from the first line: the first talk waits on it, and the second is asked while it does, as two quick taps do on a cold load
// (asked before anything else is imported, so no other caller's read of the chunk can stand in for this one)
const { loadToolCard } = await import('../src/ui/talk/tool-card-load.ts');
let releaseCharts!: () => void;
void loadToolCard(() => new Promise<void>((r) => { releaseCharts = r; }).then(() => ({ ToolCard: () => null })));
const { loadDeckUi, resetDeckUi } = await import('../src/ui/shell/deck-ui-load.ts');
const { loadDeck } = await import('../src/ui/deck/deck-of.ts');
const { startTalk, leaveTalk, stopTalk } = await import('../src/ui/shell/talk.ts');
const { useUi } = await import('../src/ui/ui-store.ts');
const { useShell } = await import('../src/ui/shell/store.ts');
const { CORE_TALKS } = await import('../src/ui/menu/library.ts');

// (node has no page: a stand-in with only what the start's cover, focus and wake lock touch, taken away again at the end of each test)
const el = (): Record<string, unknown> => ({ classList: { add() {}, remove() {}, contains: () => false }, setAttribute() {}, append() {}, remove() {}, isConnected: false, style: {}, set className(_v: string) {}, set textContent(_v: string) {} });
const withPage = async (run: () => Promise<void>) => {
  (globalThis as Record<string, unknown>).document = { documentElement: el(), body: el(), hidden: true, activeElement: null, addEventListener() {}, removeEventListener() {}, createElement: el, querySelector: () => null, querySelectorAll: () => [] };
  try { await run(); } finally { delete (globalThis as Record<string, unknown>).document; }
};
// (what the start opens is recorded at `openDeck`, the store's one door: the first real open of a talk costs most of a minute in node, and which start reached it is the point)
const opened: (string | null)[] = [];
const realOpen = useUi.getState().openDeck;
const record = () => { opened.length = 0; useUi.setState({ openDeck: ((d: { id: string } | null) => { opened.push(d?.id ?? null); }) as typeof realOpen }); };
const settle = async () => { for (let i = 0; i < 20; i++) await new Promise((r) => setTimeout(r, 25)); };

test('the second talk asked opens, though the first one\'s chunk is the last to answer', () => withPage(async () => {
  const [a, b] = [CORE_TALKS[0]!, CORE_TALKS[1]!];
  resetDeckUi();
  await loadDeckUi(() => Promise.resolve({ DeckUi: () => null }));
  // (both talks already read: a talk still being read is overtaken inside `openById` itself, so the race is the shell's wait for the chunks after the talk is in hand)
  await loadDeck(a); await loadDeck(b);
  record();
  assert.ok(startTalk(a, 0));
  assert.ok(startTalk(b, 0));
  releaseCharts();
  await settle();
  assert.deepEqual(opened, [b], 'only the talk asked last opens');
  resetDeckUi();
}));

test('leaving while a start waits for its chunk opens nothing', () => withPage(async () => {
  const a = CORE_TALKS[0]!;
  resetDeckUi();
  let release!: () => void;
  const held = new Promise<void>((r) => { release = r; });
  void loadDeckUi(() => held.then(() => ({ DeckUi: () => null })));
  record();
  assert.ok(startTalk(a, 0));
  leaveTalk();
  opened.length = 0;   // (leaving closes the talk through the same door: only a later open counts)
  release();
  await settle();
  assert.deepEqual(opened, [], 'a start that was left behind does not open');
  resetDeckUi();
}));

test('a talk asked while the old one fades out is not closed when the fade ends (19 Dec review E-11)', () => withPage(async () => {
  const a = CORE_TALKS[0]!;
  resetDeckUi();
  await loadDeckUi(() => Promise.resolve({ DeckUi: () => null }));
  await loadDeck(a);
  record();
  useUi.setState({ deck: { id: 'running' } as never });
  stopTalk();
  assert.ok(startTalk(a, 0));
  await settle();
  assert.ok(opened.includes(a), 'the new talk opened');
  assert.ok(!opened.includes(null), 'and the fade that was ending did not close it');
  leaveTalk();   // (puts the start's cover down and cancels its give-up timer)
  useUi.setState({ deck: null });
  resetDeckUi();
}));

// (22 Dec bug hunt: the old talk's restore landed on the reopened talk's figure, and the next leave put back the half-restored patient)
test('a talk reopened while the person\'s patient is being put back keeps its own figure, and leaving it still gives the person theirs', () => withPage(async () => {
  const { bootEngine } = await import('../src/engine/boot.ts');
  const { useEngine } = await import('../src/engine/store.ts');
  const { createAppCore } = await import('./helpers/app-worker.ts');
  const { loadPatient } = await import('../src/ui/patients/index.ts');
  const core = createAppCore((m: unknown) => { setTimeout(() => w.onmessage?.({ data: m as never }), 0); });
  const w: import('../src/engine/client.ts').WorkerLike = { onmessage: null, onerror: null, postMessage(msg) { setTimeout(() => { void core.handle(msg as never); }, 0); }, terminate() { core.dispose(); } };
  const a = CORE_TALKS[0]!;
  const preset = () => useEngine.getState().presetId;
  try {
    resetDeckUi();
    await loadDeckUi(() => Promise.resolve({ DeckUi: () => null }));
    await loadDeck(a);
    useUi.setState({ deck: null, openDeck: ((d: unknown) => { useUi.setState({ deck: d as never }); }) as typeof realOpen });
    await bootEngine(w, 'healthy');
    assert.ok(await loadPatient('cirr-decomp', { as: 'quiet' }), 'the person\'s own patient');
    assert.ok(startTalk(a, 0)); await settle();
    await loadPatient('healthy', { as: 'quiet' });   // (the talk's patient)
    stopTalk();
    while (useUi.getState().deck) await new Promise((r) => setTimeout(r, 5));
    assert.ok(startTalk(a, 0)); await settle();
    assert.equal(preset(), 'healthy', 'the closed talk\'s restore does not land on the reopened one');
    // (choice C, 25 Dec: the bars wait while `comingHome`, from before the talk closes until the person's patient stands under them, so they come in once and never print the talk's)
    const seen: string[] = [];
    const off = useShell.subscribe((now, was) => { if (now.comingHome !== was.comingHome) seen.push(`${now.comingHome ? 'wait' : 'bars'} ${useUi.getState().deck ? 'in talk' : preset()}`); });
    stopTalk(); await settle(); await settle(); off();
    assert.equal(preset(), 'cirr-decomp', 'leaving gives the person their own patient back');
    assert.deepEqual(seen, ['wait in talk', 'bars cirr-decomp']);
  } finally { leaveTalk(); core.dispose(); useUi.setState({ deck: null }); resetDeckUi(); }
}));

test('the store\'s own door is put back', () => { useUi.setState({ openDeck: realOpen }); assert.equal(useUi.getState().openDeck, realOpen); });
