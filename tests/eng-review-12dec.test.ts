// The 12 Dec 2026 outside engineering review, the findings Mohammad picked to fix (H1, H2, H3, L1, M7 in share-short.test.ts, L2, M8, L4 below):
//  H1  a shared link never pushes a saved patient (and its readings) out of a full list; the write path itself refuses
//  H2  the newest choice of patient wins over a slower earlier link, its camera included; a choice made by hand takes a ticket too
//  H3  a talk link's settings go on the slide the link was made on, and on no other
//  L1  the address is recorded on every change, so the same link pasted again after clearing opens again
// Node only: the page's pieces are handed in where the code takes them, the store is the real one on a fake storage.
import test from 'node:test';
import assert from 'node:assert/strict';

// (the device's storage: the From readings store reads and writes it through prefs, ui/readings/dom2d.ts)
const mem = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, String(v)); }, removeItem: (k: string) => { mem.delete(k); } };

const { saveYours, readYours } = await import('../src/ui/readings/copied/yours-store.copied.js');
const { adoptShared } = await import('../src/ui/readings/yours.ts');
const { YOURS_MAX, yoursRecord } = await import('../src/engine/hales/portal/yours.js');
const { loadShared, SHARE_WORDS } = await import('../src/ui/shell/share.ts');
const { beginNavigation } = await import('../src/ui/patients/navigation.ts');
const { bindTalkEdits, EDITS_WAIT_MS } = await import('../src/ui/shell/talk-edits.ts');
const { addressWatcher } = await import('../src/ui/shell/address-watch.ts');
type Deps = import('../src/ui/shell/share.ts').ShareDeps;

const storage = (): string => [...mem.entries()].filter(([k]) => k.includes('yours')).map(([k, v]) => `${k}=${v}`).join('\n');
const fill = (n: number): void => { mem.clear(); for (let i = 0; i < n; i++) saveYours('sinus', { sinus: 0.1 + i * 0.07 }, { hvpg: 8 + i }); };
const RECIPE = { f: 'sinus', p: { sinus: 0.97 } };

test('H1: a shared link at a full list saves nothing and opens nothing; the list is byte for byte as it was', async () => {
  fill(YOURS_MAX);
  assert.equal(readYours().length, YOURS_MAX);
  const before = storage(), oldest = readYours().at(-1)!;
  assert.equal(await adoptShared(RECIPE), false, 'refused');
  assert.equal(storage(), before, 'durable storage is unchanged');
  assert.ok(readYours().some((r: { id: string }) => r.id === oldest.id), 'the oldest saved patient, with its readings, is still there');
  // the write path itself refuses too (another tab's save a moment ago counts: the list is read again there)
  const w = saveYours(RECIPE.f, RECIPE.p, {}, null, true) as { rec: unknown; full?: boolean };
  assert.equal(w.rec, null); assert.equal(w.full, true); assert.equal(storage(), before);
  // a patient the device already holds opens even at capacity, and its own record (readings) is not rewritten
  const held = readYours()[3] as { id: string; f: string; p: Record<string, number> };
  assert.equal(await adoptShared({ f: held.f, p: held.p }), held.id);
  assert.equal(storage(), before, 'an existing recipe at capacity rewrites nothing');
  // the fits' own save (From readings) still keeps the newest and drops the oldest, as designed
  saveYours(RECIPE.f, RECIPE.p, { hvpg: 5 });
  assert.equal(readYours().length, YOURS_MAX); assert.ok(!readYours().some((r: { id: string }) => r.id === oldest.id));
});

test('H1: below capacity a link\'s patient is saved as before (no readings)', () => {
  fill(YOURS_MAX - 1);
  const w = saveYours(RECIPE.f, RECIPE.p, {}, null, true) as { rec: { id: string } | null };
  assert.ok(w.rec); assert.equal(readYours().length, YOURS_MAX); assert.deepEqual(readYours()[0].readings, {});
  assert.equal(yoursRecord(RECIPE.f, RECIPE.p, {}, 0)!.id, w.rec!.id);
});

function fake(over: Partial<Deps> = {}) {
  const log: string[] = [], said: [string, string | undefined][] = [];
  const d: Deps = {
    loadPatient: async (id, o) => { if (o?.isCurrent && !o.isCurrent()) return false; log.push('load ' + id); return true; },
    currentParams: () => ({}), setParams: () => { log.push('params'); }, view: () => 'anatomic', goToView: () => {}, select: () => {},
    setCamera: (_c, _f, isCurrent) => { log.push(isCurrent && !isCurrent() ? 'camera dropped' : 'camera'); },
    say: (t, tone) => { said.push([t, tone]); }, ...over,
  };
  return { d, log, said };
}

test('H1: the link aborts when the list is full: no patient, no settings, the reason said once', async () => {
  const f = fake({ adoptYours: async () => false });
  assert.equal(await loadShared({ preset: 'yours-abc', yours: RECIPE, params: { cirrhosis: 0.5 } }, f.d), false);
  assert.deepEqual(f.log, []); assert.deepEqual(f.said, [[SHARE_WORDS.listFull, 'bad']]);
});

test('H2: a slower earlier link does not replace a patient chosen after it, and its camera and settings never land', async () => {
  let releaseA!: () => void;
  const f = fake({ adoptYours: () => new Promise<string>((ok) => { releaseA = () => ok('yours-aaa'); }) });
  const ticketA = beginNavigation();
  const A = loadShared({ preset: 'yours-aaa', yours: RECIPE, params: { cirrhosis: 0.6 }, cam: { orbit: 1, k: 2, x: 0, y: 0 } }, f.d, ticketA);
  const ticketB = beginNavigation();   // the learner opens another link, or taps a patient, meanwhile
  assert.equal(await loadShared({ preset: 'csph' }, f.d, ticketB), true);
  releaseA();
  assert.equal(await A, false);
  assert.deepEqual(f.log, ['load csph'], 'only the newest choice reached the patient; no settings, no camera of the older link');
});

test('H2: a link with a camera ends its wait when a patient is chosen meanwhile (the old poll used to survive a link without a camera)', async () => {
  const f = fake();
  const ticket = beginNavigation();
  assert.equal(await loadShared({ preset: 'csph', cam: { orbit: 1, k: 2, x: 0, y: 0 } }, f.d, ticket), true);
  assert.deepEqual(f.log, ['load csph', 'camera']);
  beginNavigation();   // a patient chosen by hand takes a ticket in loadPatient
  // the camera dependency was handed the same ticket: asked now, it is overtaken
  const given: Array<() => boolean> = [];
  const g = fake({ setCamera: (_c, _f, isCurrent) => { given.push(isCurrent!); } });
  const t2 = beginNavigation();
  await loadShared({ preset: 'csph', cam: { orbit: 1, k: 2, x: 0, y: 0 } }, g.d, t2);
  assert.equal(given[0]!(), true); beginNavigation(); assert.equal(given[0]!(), false);
});

test('H2: tickets — only the newest is current', () => {
  const a = beginNavigation(), b = beginNavigation();
  assert.equal(a(), false); assert.equal(b(), true);
});

// ---- H3 ----
function talkEnv() {
  const s = { on: true, id: 'a-talk', stops: [] as unknown[], pos: 0, nonce: 1, landed: false, changes: [] as (() => void)[], lands: [] as (() => void)[], timers: [] as { fn: () => void; ms: number; live: boolean }[] };
  const env = {
    talkOn: () => s.on, talkId: () => (s.on ? s.id : null), stops: () => s.stops, slideKey: () => (s.stops.length ? `${s.nonce}:${s.pos}` : ''),
    landed: () => s.landed,
    onLanded: (fn: () => void) => { s.lands.push(fn); return () => { s.lands = s.lands.filter((x) => x !== fn); }; },
    onChange: (fn: () => void) => { s.changes.push(fn); return () => { s.changes = s.changes.filter((x) => x !== fn); }; },
    after: (fn: () => void, ms: number) => { const t = { fn, ms, live: true }; s.timers.push(t); return t; }, cancel: (h: unknown) => { (h as { live: boolean }).live = false; },
  };
  return {
    s, env,
    /** the talk opens its stops at slide `at` */
    open: (at: number) => { s.on = true; s.stops = [1, 2, 3]; s.pos = at; s.nonce++; for (const f of [...s.changes]) f(); },
    go: (at: number) => { s.pos = at; s.landed = false; for (const f of [...s.changes]) f(); },
    land: () => { s.landed = true; for (const f of [...s.lands]) f(); },
    end: () => { s.on = false; for (const f of [...s.changes]) f(); },
    wait: (ms: number) => { for (const t of s.timers) if (t.live && t.ms <= ms) { t.live = false; t.fn(); } },
  };
}

test('H3: settings go on their own slide once it has landed, once', () => {
  const t = talkEnv(); let puts = 0;
  bindTalkEdits(t.env, 'a-talk', () => { puts++; });
  t.open(4); assert.equal(puts, 0); t.land(); assert.equal(puts, 1); t.land(); assert.equal(puts, 1, 'once');
});
test('H3: advancing before the slide lands drops them: the next slide keeps its own settings', () => {
  const t = talkEnv(); let puts = 0;
  bindTalkEdits(t.env, 'a-talk', () => { puts++; });
  t.open(4); t.go(5); t.land(); assert.equal(puts, 0);
  assert.equal(t.s.lands.length, 0, 'nothing is left listening');
});
test('H3: ending the talk, or starting another, before it lands drops them', () => {
  const a = talkEnv(); let puts = 0;
  bindTalkEdits(a.env, 'a-talk', () => { puts++; });
  a.open(4); a.end(); a.open(0); a.land(); assert.equal(puts, 0, 'ended, then another talk');
  const b = talkEnv();
  bindTalkEdits(b.env, 'a-talk', () => { puts++; });
  b.open(4); b.open(4); b.land(); assert.equal(puts, 0, 'the same deck started again is another start');
});
test('H3: a beat change inside the slide keeps them (picked: bound to the slide, not the beat); a talk that never opens gives up after 30 s', () => {
  const t = talkEnv(); let puts = 0;
  bindTalkEdits(t.env, 'a-talk', () => { puts++; });
  t.open(4); for (const f of [...t.s.changes]) f();   // a beat: the position changes, the slide does not
  t.land(); assert.equal(puts, 1);
  const n = talkEnv();
  bindTalkEdits(n.env, 'a-talk', () => { puts++; });
  n.wait(EDITS_WAIT_MS); n.open(0); n.land(); assert.equal(puts, 1, 'a talk that opens after the wait gets nothing');
});
test('H3: already landed when it is bound, they go on at once; a different talk\'s stops are not this link\'s slide', () => {
  const t = talkEnv(); let puts = 0;
  t.s.landed = true;
  bindTalkEdits(t.env, 'a-talk', () => { puts++; });
  t.open(2); assert.equal(puts, 1);
  const w = talkEnv();
  w.s.id = 'other'; bindTalkEdits(w.env, 'a-talk', () => { puts++; }); w.open(1); w.land(); assert.equal(puts, 1, 'another talk is open: not this link\'s');
});

// ---- L1 ----
test('L1: clear the address and paste the same link again: it opens again', () => {
  let hash = '#s=AAA'; const seen: string[] = [];
  const on = addressWatcher<{ talk?: boolean }>({
    hash: () => hash, hasShare: (h) => h.includes('#s='), read: (h) => ({ id: h } as never), talkOn: () => false, isTalk: () => false,
    left: () => { seen.push('left'); }, unread: () => { seen.push('unread'); }, open: () => { seen.push('open'); }, openTalk: () => { seen.push('talk'); },
  });
  hash = '#s=BBB'; on(); hash = ''; on(); hash = '#s=BBB'; on();
  assert.deepEqual(seen, ['open', 'left', 'open']);
  on(); assert.deepEqual(seen, ['open', 'left', 'open'], 'the same address twice is one change');
});

// ---- M5 ----
const { loadNewestBuild } = await import('../src/boot/reload.ts');
function reloadEnv(drop: () => Promise<void>) {
  const timers: { fn: () => void; live: boolean }[] = []; let reloads = 0;
  return {
    timers, reloads: () => reloads,
    deps: { drop, reload: async () => { reloads++; }, after: (fn: () => void) => { const t = { fn, live: true }; timers.push(t); return t; }, cancel: (h: unknown) => { (h as { live: boolean }).live = false; } },
    deadline: () => { for (const t of timers) if (t.live) { t.live = false; t.fn(); } },
  };
}
test('M5: cleanup done before the deadline: one reload, the deadline is cancelled', async () => {
  const e = reloadEnv(async () => {});
  await loadNewestBuild(e.deps); e.deadline();
  assert.equal(e.reloads(), 1);
});
test('M5: the deadline first, the cleanup finishing after it: still one reload', async () => {
  let finish!: () => void; const e = reloadEnv(() => new Promise<void>((ok) => { finish = ok; }));
  const p = loadNewestBuild(e.deps);
  e.deadline(); await p; finish(); await new Promise((r) => setImmediate(r));
  assert.equal(e.reloads(), 1);
});
test('M5: a cleanup that fails, or never ends, still reloads once, and the promise settles', async () => {
  const f = reloadEnv(() => Promise.reject(new Error('no storage')));
  await loadNewestBuild(f.deps); assert.equal(f.reloads(), 1);
  const n = reloadEnv(() => new Promise<void>(() => {}));
  const p = loadNewestBuild(n.deps); n.deadline(); await p; assert.equal(n.reloads(), 1);
});

// ---- M8 ----
const { createPresenterLink, channelOf, stateOk, fromTalk } = await import('../src/ui/deck/from2d/presenter-view.js');
test('M8: every state the talk really publishes passes the notes window\'s check; malformed ones do not', async () => {
  const sid = 'sid-m8', got: Record<string, unknown>[] = [];
  const rx = new BroadcastChannel(channelOf(sid)); rx.onmessage = (e) => { got.push(e.data as Record<string, unknown>); };
  const link = createPresenterLink({ sid });
  const slides = [
    { kicker: 'k', title: 'First', line: 'l', say: 'Say this', notes: 'n', ask: ['Why?', 'Because'], do: 'press', sources: 's', askLabel: 'Ask the room' },
    { title: 'Second' }, { title: 'Third', say: '' },
  ];
  link.publish({ id: 'deck', title: 'A **deck**', minutes: 20 }, slides, 0, 0, 2);
  link.publish({ id: 'deck', title: 'A deck' }, slides, 2, 0, 1);   // the last slide: no next, no minutes
  link.publish({ id: 'deck', title: 'A deck' }, slides, 1, 1, 2);
  await new Promise((r) => setTimeout(r, 50));
  rx.close(); link.end?.();
  const states = got.filter((m) => m.t === 'state');
  assert.equal(states.length, 3);
  for (const m of states) { assert.ok(fromTalk(m, sid)); assert.equal(stateOk(m), true, JSON.stringify(m).slice(0, 120)); }
  const good = states[0] as Record<string, any>;
  const bad: Record<string, unknown>[] = [
    { ...good, deck: undefined }, { ...good, deck: { ...good.deck, title: 5 } }, { ...good, deck: { ...good.deck, n: 0 } }, { ...good, deck: { ...good.deck, n: 1.5 } },
    { ...good, i: -1 }, { ...good, i: good.deck.n }, { ...good, i: '0' }, { ...good, beat: 2, beats: 2 }, { ...good, beat: -1 }, { ...good, beats: undefined },
    { ...good, cur: undefined }, { ...good, cur: { ...good.cur, title: undefined } }, { ...good, cur: { ...good.cur, ask: 'x' } }, { ...good, next: { title: 7 } }, { ...good, talk0: 'now' }, { ...good, talk0: NaN },
    { ...good, deck: { ...good.deck, minutes: 'a lot' } }, null as never, 'state' as never,
  ];
  for (const m of bad) assert.equal(stateOk(m), false, JSON.stringify(m)?.slice(0, 100));
  assert.equal(stateOk({ ...good, t: 'end' }), false, 'only a state is checked here');
});

// ---- L2 ----
const { fitMailto, cutAt } = await import('../src/ui/debug/core/short.copied.js');
test('L2: a long emoji note, Arabic with emoji, and a cut through a character never stop the draft from being built', () => {
  const emoji = '\u{1F600}'.repeat(1000), arabic = 'مرحبا \u{1F600} '.repeat(400);
  for (const [name, extra] of [['emoji', emoji], ['arabic+emoji', arabic], ['edge', 'x'.repeat(5989) + emoji], ['lone half', 'ab\uD83D']] as const) {
    let body = '';
    assert.doesNotThrow(() => { body = fitMailto('base', extra); }, name);
    assert.ok(encodeURIComponent(body).length <= 6000, `${name}: the encoded body stays in the budget (${encodeURIComponent(body).length})`);
    assert.doesNotThrow(() => encodeURIComponent(body));
  }
  // a cut that lands between the two halves of an emoji gives text that encodes
  for (let max = 2; max < 12; max++) assert.doesNotThrow(() => encodeURIComponent(cutAt('\u{1F600}'.repeat(10), max)), `cut at ${max}`);
  assert.ok(fitMailto('base', 'plain report').endsWith('plain report'), 'ordinary text is unchanged');
});

// ---- M4 ----
import vm from 'node:vm';
const { buildSw } = await import('../scripts/pwa.mjs');
/** The generated worker, run for real in a vm with a fake cache and network. */
function worker(opts: { later: string[]; fetchOk: (url: string, n: number) => boolean; putFails?: (url: string) => boolean }) {
  const handlers: Record<string, (e: unknown) => void> = {}, store = new Map<string, string>(), fetched: Record<string, number> = {};
  const cache = { match: async (u: string) => (store.has(u) ? {} : undefined), put: async (u: string) => { if (opts.putFails?.(u)) throw new Error('quota'); store.set(u, 'x'); } };
  const ctx: Record<string, unknown> = {
    self: { addEventListener: (t: string, fn: (e: unknown) => void) => { handlers[t] = fn; }, registration: { scope: 'https://x.test/app/' }, navigator: {}, clients: { matchAll: async () => [], claim: async () => {} }, skipWaiting() {} },
    caches: { open: async () => cache, keys: async () => [], delete: async () => true },
    fetch: async (u: string) => { fetched[u] = (fetched[u] ?? 0) + 1; await new Promise((r) => setImmediate(r)); if (!opts.fetchOk(u, fetched[u]!)) throw new Error('offline'); return { status: 200, clone: () => ({}) }; },
    setTimeout: (fn: () => void) => { fn(); return 0; }, URL, MessageChannel, Promise, console,
  };
  vm.runInNewContext(buildSw({ build: 'tt', files: ['index.html', ...opts.later], boot: ['index.html'], later: opts.later }), ctx);
  const fill = async (): Promise<string> => {
    let answer = '', waiting: Promise<unknown> = Promise.resolve();
    handlers.message!({ data: 'pps:fill', ports: [{ postMessage: (m: string) => { answer = m; } }], waitUntil: (p: Promise<unknown>) => { waiting = p; } });
    await waiting; return answer;
  };
  return { fill, fetched, store };
}
test('M4: two tabs asking to fill at once make one fetch per missing file, and both get the one answer', async () => {
  const w = worker({ later: ['assets/late-1.js', 'assets/late-2.js'], fetchOk: () => true });
  const [a, b] = await Promise.all([w.fill(), w.fill()]);
  assert.equal(a, 'filled'); assert.equal(b, 'filled');
  for (const f of ['assets/late-1.js', 'assets/late-2.js']) assert.equal(w.fetched[`https://x.test/app/${f}`], 1, `${f} fetched once`);
});
test('M4: a network that fails every time is "partial", never "filled"; the next fill, with the network back, completes it', async () => {
  let up = false;
  const w = worker({ later: ['assets/late-1.js', 'assets/late-2.js'], fetchOk: () => up });
  assert.equal(await w.fill(), 'partial'); assert.equal(w.store.size, 0);
  up = true; assert.equal(await w.fill(), 'filled'); assert.equal(w.store.size, 2);
});
test('M4: one missing file does not stop the files after it; the answer says partial; a later fill fetches only what is missing', async () => {
  let fixed = false;
  const w = worker({ later: ['assets/a.js', 'assets/missing.js', 'assets/c.js'], fetchOk: (u) => !u.endsWith('missing.js') || fixed });
  assert.equal(await w.fill(), 'partial');
  assert.ok(w.store.has('https://x.test/app/assets/a.js') && w.store.has('https://x.test/app/assets/c.js'), 'the files after the missing one were held');
  const before = w.fetched['https://x.test/app/assets/a.js'];
  fixed = true; assert.equal(await w.fill(), 'filled');
  assert.equal(w.fetched['https://x.test/app/assets/a.js'], before, 'held files are not fetched again');
});
test('M4: a storage quota failure is partial, and the install of the first files still fails loudly', async () => {
  const q = worker({ later: ['assets/a.js'], fetchOk: () => true, putFails: (u) => u.endsWith('a.js') });
  assert.equal(await q.fill(), 'partial');
  const handlers: Record<string, (e: unknown) => void> = {}, ctx: Record<string, unknown> = {
    self: { addEventListener: (t: string, fn: (e: unknown) => void) => { handlers[t] = fn; }, registration: { scope: 'https://x.test/app/' }, navigator: {}, skipWaiting() {} },
    caches: { open: async () => ({ match: async () => undefined, put: async () => {} }) }, fetch: async () => { throw new Error('offline'); }, setTimeout: (fn: () => void) => { fn(); return 0; }, URL, console,
  };
  vm.runInNewContext(buildSw({ build: 'tt', files: ['index.html'], boot: ['index.html'], later: [] }), ctx);
  let waiting: Promise<unknown> = Promise.resolve();
  handlers.install!({ waitUntil: (p: Promise<unknown>) => { waiting = p; } });
  await assert.rejects(waiting, /offline/, 'a boot file that cannot be fetched stops the install, as before');
});
test('M4: the page stamps "fill done" only for a complete fill', async () => {
  const { askFill } = await import('../src/pwa/register.ts');
  for (const [answer, stamped] of [['filled', true], ['partial', false], ['anything else', false]] as const) {
    const marks: string[] = [];
    askFill({ postMessage: (_m: unknown, ports?: unknown) => { (ports as MessagePort[])[0]!.postMessage(answer); } } as never, (k) => { marks.push(k); });
    await new Promise((r) => setTimeout(r, 30));
    assert.deepEqual(marks, stamped ? ['fill'] : [], `the worker said ${answer}`);
  }
});
