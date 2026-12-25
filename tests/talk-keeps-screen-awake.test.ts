// W6 (2 Dec 2026): the talk screen holds the screen awake, not only the presenter's window, so an iPad presenting on its own does not dim mid-talk.
// A talk on asks for the lock, a talk ended lets it go, a page hidden and shown asks again; and the lock has one owner (wake-lock.js), asked for from exactly two pages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

// a browser's wake lock and page, as small stubs
const asks: number[] = [];
let live = 0;
const doc = new EventTarget() as EventTarget & { hidden: boolean };
doc.hidden = false;
(globalThis as any).document = doc;
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {
  wakeLock: {
    request: async () => {
      asks.push(Date.now()); live++;
      const s = new EventTarget() as EventTarget & { released: boolean; release(): Promise<void> };
      s.released = false;
      s.release = async () => { if (!s.released) { s.released = true; live--; s.dispatchEvent(new Event('release')); } };
      (globalThis as any).__last = s;
      return s;
    },
  },
} });
const tick = () => new Promise((r) => setTimeout(r, 5));

const { useUi } = await import('../src/ui/ui-store.ts');
const { holdAwakeWhileTalk } = await import('../src/ui/shell/talk-awake.ts');
const { awakeState } = await import('../src/ui/deck/kit/wake-lock.js');
const deck = { id: 't', title: 'T', slides: [] } as any;

test('a talk on asks for the lock, a talk ended lets it go', async () => {
  const stop = holdAwakeWhileTalk();
  await tick();
  assert.equal(live, 0, 'no talk, no lock');
  useUi.getState().openDeck(deck, 0);
  await tick();
  assert.equal(live, 1, 'the talk holds the screen awake');
  assert.equal(awakeState().held, true);
  useUi.getState().openDeck(deck, 3);   // (another talk over the first, or a restart: still one lock)
  await tick();
  assert.equal(live, 1);
  useUi.getState().openDeck(null);
  await tick();
  assert.equal(live, 0, 'the talk ended: the lock is let go');
  assert.equal(awakeState().held, false);
  stop();
});

test('a page hidden and shown asks again', async () => {
  const stop = holdAwakeWhileTalk();
  useUi.getState().openDeck(deck, 0);
  await tick();
  assert.equal(live, 1);
  const before = asks.length;
  doc.hidden = true;
  await (globalThis as any).__last.release();   // (the browser lets go when the page is hidden)
  doc.dispatchEvent(new Event('visibilitychange'));
  await tick();
  assert.equal(live, 0);
  doc.hidden = false;
  doc.dispatchEvent(new Event('visibilitychange'));
  await tick();
  assert.equal(live, 1, 'shown again: asked again');
  assert.equal(asks.length, before + 1);
  useUi.getState().openDeck(null);
  await tick();
  assert.equal(live, 0);
  stop();
});

test('the talk page follows the talk by the one store, and the lock has one owner asked from three pages', () => {
  assert.match(readFileSync('src/ui/shell/talk.ts', 'utf8'), /holdAwakeWhileTalk\(\);/, 'talk.ts installs it');
  const users: string[] = [];
  const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(ts|tsx|js)$/.test(f) && /wake-lock\.js'/.test(readFileSync(p, 'utf8'))) users.push(p); } };
  walk('src');
  assert.deepEqual(users.sort(), ['src/ui/deck/presenter-window.ts', 'src/ui/deck/remote/remote-phone.tsx', 'src/ui/shell/talk-awake.ts'], 'only the talk page, the presenter window and the iPhone remote hold the lock; no one calls navigator.wakeLock directly');
  const direct = [] as string[];
  const walk2 = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk2(p); else if (/\.(ts|tsx|js)$/.test(f) && /wakeLock\.request/.test(readFileSync(p, 'utf8'))) direct.push(p); } };
  walk2('src');
  assert.deepEqual(direct, ['src/ui/deck/kit/wake-lock.js']);
});
