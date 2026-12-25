// One calm cue for every wait the viewer did not expect (splash plan A7, 22 Nov), and a pane whose code has not arrived never opens empty and then pops (A4). Node only: a small fake document.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sceneSource } from './helpers/scene-source.ts';

interface FakeEl { tag: string; className: string; children: FakeEl[]; text: string; attrs: Record<string, string>; removed: boolean; style: { setProperty(k: string, v: string): void; removeProperty(k: string): void }; vars: Record<string, string>; classList: { add(c: string): void; remove(c: string): void; has(c: string): boolean }; append(...n: FakeEl[]): void; setAttribute(k: string, v: string): void; remove(): void; textContent: string }
const mk = (tag: string): FakeEl => {
  const el: FakeEl = { tag, className: '', children: [], text: '', attrs: {}, removed: false, vars: {}, style: { setProperty: (k, v) => { el.vars[k] = v; }, removeProperty: (k) => { delete el.vars[k]; } },
    classList: { add: (c) => { if (!el.className.split(' ').includes(c)) el.className += ` ${c}`; }, remove: (c) => { el.className = el.className.split(' ').filter((x) => x !== c).join(' '); }, has: (c) => el.className.split(' ').includes(c) },
    append: (...n) => { el.children.push(...n); }, setAttribute: (k, v) => { el.attrs[k] = v; }, remove: () => { el.removed = true; }, get textContent() { return el.text; }, set textContent(v: string) { el.text = v; } };
  return el;
};
const body = mk('body');
(globalThis as { document?: unknown }).document = { createElement: mk, body };
const { waitCue, cueWords, CUE_AFTER_MS, CUE_LONG_MS, CUE_LONG_WORDS } = await import('../src/ui/shell/wait-cue.ts');
const { clock } = await import('../src/clock/frame.ts');
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

test('a wait shorter than the delay shows nothing at all', async () => {
  const done = waitCue('the lobule', { after: 60 });
  await wait(20); done(); await wait(100);
  assert.equal(body.children.length, 0, 'no flash for a short wait');
});

test('a wait that passes the delay shows the spinner and words, over the figure (fixed, not a blank), eases in, and eases out when it ends', async () => {
  const done = waitCue('the sinusoid', { after: 30 });
  await wait(120);
  const cue = body.children[0]!;
  assert.ok(cue, 'shown'); assert.equal(cue.attrs.role, 'status');
  assert.equal(cue.children[1]!.text, cueWords('the sinusoid')); assert.match(cue.children[1]!.text, /^Drawing the sinusoid/);
  assert.equal(cue.children[0]!.tag, 'i', 'the spinner');
  assert.ok(cue.classList.has('on'), 'brought up a task after it was added, so its fade is seen');
  done(); assert.ok(!cue.classList.has('on'), 'fading out');
  await wait(400); assert.equal(cue.removed, true, 'then gone');
  done();   // (twice is harmless)
});

test('in a talk the cue stands in the middle of the figure\'s free room and follows it; in free play it stays in the middle of the screen', async () => {
  const { publishReaderVar } = await import('../src/ui/shell/foot-note.ts');
  body.children.length = 0;
  const done = waitCue('the lobule', { after: 5 });
  await wait(60);
  const cue = body.children[0]!;
  assert.deepEqual(cue.vars, {}, 'free play');
  publishReaderVar('--note-dx', '0px'); publishReaderVar('--note-dy', '-180px');
  assert.deepEqual(cue.vars, { '--note-dx': '0px', '--note-dy': '-180px' });
  done(); publishReaderVar('--note-dx', null); publishReaderVar('--note-dy', null); await wait(400); body.children.length = 0;
});

test('a figure still being drawn after a long wait says it can take a minute; another wait never does', async () => {
  body.children.length = 0;
  clock.setScale(100);
  const lobule = waitCue('the lobule', { after: 30 }), part = waitCue('this part', { after: 30 });
  await wait(20);
  const [a, b] = body.children as [FakeEl, FakeEl];
  assert.equal(a.children[2]!.children[0]!.text, CUE_LONG_WORDS); assert.equal(b.children.length, 2, 'no second line for other waits');
  assert.equal(b.children[1]!.text, cueWords('this part'));
  assert.ok(cueWords('this part').startsWith('Preparing'), 'only a figure being drawn says Drawing');
  assert.ok(!a.children[2]!.classList.has('on'), 'not at once');
  await wait(CUE_LONG_MS / 100 + 60);
  assert.ok(a.children[2]!.classList.has('on'), 'the long wait says so');
  lobule(); part(); clock.setScale(1); await wait(500); body.children.length = 0;
});

test('a cue inside a host sits in the host; the default wait is 300 ms', async () => {
  assert.equal(CUE_AFTER_MS, 300);
  const host = mk('div'); const done = waitCue('this part', { host: host as never, after: 20 });
  await wait(80); assert.equal(host.children.length, 1); assert.match(host.children[0]!.className, /in-host/); done();
});

test('every held path calls the one helper: a held dive (scene.ts), a pane whose code has not arrived (LazyBoundary); the cue\'s CSS is calm and over the figure, not a blank', () => {
  assert.match(sceneSource(), /\n  hold\([\s\S]{0,200}\): void \{[\s\S]{0,300}waitCue\(/, 'the dive held for its parts');
  assert.match(sceneSource(), /this\.hold\(\{ shot, room, ms, ease \}\)/);
  assert.equal((sceneSource().match(/this\.heldDive = /g) ?? []).length, 1, 'the held dive is set or cleared in one place only: the helper');
  const lazy = readFileSync('src/ui/shell/LazyBoundary.tsx', 'utf8');
  assert.match(lazy, /waitCue\('this part', \{ host: ref\.current, after: 400 \}\)/);
  const css = readFileSync('src/ui/shell/shell.css', 'utf8');
  assert.match(css, /\.sh-waitcue \{[^}]*opacity: 0;[^}]*transition: opacity var\(--d-small\)/);
  assert.doesNotMatch(css.slice(css.indexOf('.sh-waitcue {'), css.indexOf('.sh-lazyhold')), /backdrop-filter/, 'no blur over the moving figure');
});

test('A4: a lazy part shows a quiet placeholder at its pane\'s height and fades in when it lands, with no wrapper element (the panes\' CSS selects `.dock-pane > .instrument-view`)', () => {
  const lazy = readFileSync('src/ui/shell/LazyBoundary.tsx', 'utf8');
  assert.doesNotMatch(lazy, /<Suspense fallback=\{null\}/, 'no more an empty pane that pops');
  assert.match(lazy, /<Hold height=\{this\.props\.height\}/); assert.match(lazy, /<Arrive late=\{this\.isLate\} \/>/);
  assert.match(lazy, /part\.animate\(\[\{ opacity: 0 \}, \{ opacity: 1 \}\], \{ duration: fadeMs\(D_SMALL\), easing: EASE_ARRIVE \}\)/);
  assert.doesNotMatch(lazy, /sh-lazyin/);
  for (const [f, n] of [['src/ui/tests/TestsLayer.tsx', 7], ['src/ui/talk/ToolCardBody.tsx', 1]] as const) {
    const src = readFileSync(f, 'utf8');
    assert.equal(src.split('<LazyBoundary height={p.plot}>').length - 1, n, `${f}: each pane tells the boundary its height`);
  }
});

test('a sheet asked for while the sheets cannot come ends in words, never in a cue that stands for ever (17 Dec: "Preparing the menu…" and no menu worked)', async () => {
  const { holdSheets, sheetsFaultNote, SHEETS_STALL_MS } = await import('../src/ui/shell/sheets-load.ts');
  const { ChunkError } = await import('../src/boot/lazy-retry.ts');
  const timers: { fn: () => void; ms: number; live: boolean }[] = [];
  const deps = (load: () => Promise<boolean>, faults: string[]) => ({ load, onFault: (w: string) => { faults.push(w); }, after: (fn: () => void, ms: number) => { const t = { fn, ms, live: true }; timers.push(t); return t; }, cancel: (h: unknown) => { (h as { live: boolean }).live = false; } });
  const fire = () => { for (const t of timers) if (t.live) { t.live = false; t.fn(); } };
  // a read that failed after its tries: told at once
  let faults: string[] = [];
  holdSheets(deps(() => Promise.resolve(false), faults)); await wait(0);
  assert.deepEqual(faults, ['failed']);
  // a read that never ends: told when the stall time passes
  faults = []; timers.length = 0;
  holdSheets(deps(() => new Promise<boolean>(() => undefined), faults)); await wait(0);
  assert.deepEqual(faults, []); assert.equal(timers[0]!.ms, SHEETS_STALL_MS); fire();
  assert.deepEqual(faults, ['stalled']);
  // a read that arrives: nothing is told, the watchdog is cancelled; stopping early cancels it too, and a late failure after a stop says nothing
  faults = []; timers.length = 0;
  holdSheets(deps(() => Promise.resolve(true), faults)); await wait(0); fire();
  assert.deepEqual(faults, []);
  let late!: (ok: boolean) => void;
  const stop = holdSheets(deps(() => new Promise<boolean>((r) => { late = r; }), faults)); stop(); late(false); await wait(0); fire();
  assert.deepEqual(faults, []);
  // the words: a newer build says Reload, offline says Try again, a failed read says so with Reload
  assert.equal(sheetsFaultNote('failed', new ChunkError('x', true, false), false).again, true);
  assert.match(sheetsFaultNote('failed', new ChunkError('x', true, false), false).text, /^The menu isn’t saved on this device yet/);
  assert.equal(sheetsFaultNote('failed', new ChunkError('x', false, true), true).again, false);
  assert.match(sheetsFaultNote('failed', null, true).text, /^The menu didn’t load/);
  assert.equal(sheetsFaultNote('failed', null, true).gone, true, 'a failed read may be a file gone with the deploy');
  // a slow read is not a missing file: it never reloads the page by itself, and it says it is still coming (review 24 Dec, a deep link reloaded and lost ?home=)
  assert.deepEqual(sheetsFaultNote('stalled', null, true), { text: 'The menu is still loading.', again: false, gone: false });
  assert.equal(sheetsFaultNote('stalled', null, false).gone, false);
});
