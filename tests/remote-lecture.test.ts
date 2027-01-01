// new-feature: src/ui/deck/remote
// The iPhone remote of a talk (docs/approved/lecture-remote.md): the code in the join card, the hello each side proves itself by, and the shape of every message on the line.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  newCode, remoteUrl, codeOf, seal, unseal, helloFrom, fingerprintOf, phoneMsg, macMsg, pieces, joiner, picturePoint, containBox, noticeOf, PIECE, PROTOCOL, QUERY, createSeat, createDoor, WAITING_MAX, type Knob,
} from '../src/ui/deck/remote/remote-wire.ts';
import { clickerKey } from '../src/ui/deck/clicker.ts';
import { codePath } from '../src/ui/deck/remote/remote-code.ts';
import { createGestures, type GestureEnv, type GestureHost } from '../src/scene/gesture/controller.ts';
import { keepPlace } from '../src/ui/deck/remote/remote-place.ts';
import { phoneLink, type LinkState } from '../src/ui/deck/remote/remote-phone-link.ts';
import type { Heard, Line } from '../src/ui/deck/remote/remote-peer.ts';
import { useRemote, remoteAsk, remoteNeeded, remoteRemove } from '../src/ui/deck/remote/remote-store.ts';
import { shapeOf } from '../src/ui/deck/remote/remote-knobs.ts';
import { createPace, LIVE_MS, UNSEEN_MS } from '../src/ui/deck/remote/remote-live.ts';
import { createPress, type Timers } from '../src/ui/deck/remote/remote-press.ts';
import { withoutAddresses } from '../scripts/library-addresses.mjs';
import { strayAddresses } from '../scripts/dist-addresses.mjs';

test('the code travels after the # of the address, and reads back; anything else is no code', () => {
  const c = newCode();
  const url = remoteUrl('https://example.test/app/?script=hvpg#x', c);
  assert.ok(url.startsWith('https://example.test/app/?remote#'), url);
  assert.deepEqual(codeOf(new URL(url).hash), c);
  for (const bad of ['', '#', `#${c.room}`, `#${c.room}.${c.key}.more`, `#${c.room}.short`, `#UPPER.${c.key}`]) assert.equal(codeOf(bad), null, bad);
  assert.notEqual(newCode().key, c.key);
});

test('the join card\'s code is a square path with a quiet border', async () => {
  const c = await codePath(remoteUrl('https://example.test/', newCode()));
  assert.ok(c.n > 25 && c.d.startsWith('M'), String(c.n));
});

test('a hello is believed only when sealed with the code, from the named side, and naming the certificate the line itself shows', async () => {
  const c = newCode(), fp = fingerprintOf('v=0\r\na=fingerprint:sha-256 ab:cd:ef\r\n');
  assert.equal(fp, 'AB:CD:EF');
  const proof = await seal(c, { side: 'phone', v: PROTOCOL, who: 'me', fp });
  assert.equal((await helloFrom(c, 'phone', proof, fp))?.who, 'me');
  assert.equal(await helloFrom(c, 'mac', proof, fp), null, 'a phone\'s hello sent back to it is no Mac\'s');
  assert.equal(await helloFrom(c, 'phone', proof, '11:22'), null, 'another certificate: something stands between');
  assert.equal(await helloFrom(newCode(), 'phone', proof, fp), null, 'another code');
  assert.equal(await helloFrom(c, 'phone', 'junk', fp), null);
  assert.equal(await helloFrom(c, 'phone', proof, ''), null);
  // changed in the middle: the last characters of base64 can change without changing a byte
  const at = proof.length >> 1;
  assert.equal(await unseal(c, `${proof.slice(0, at)}${proof[at] === 'x' ? 'y' : 'x'}${proof.slice(at + 1)}`), null, 'a changed message');
});

test('the Mac takes only the phone\'s known messages, with places inside the window', () => {
  assert.deepEqual(phoneMsg({ t: 'next', extra: 1 }), { t: 'next' });
  assert.deepEqual(phoneMsg({ t: 'go', i: 4 }), { t: 'go', i: 4 });
  assert.deepEqual(phoneMsg({ t: 'pt', x: 0, y: 1, n: 2 }), { t: 'pt', x: 0, y: 1, n: 2 });
  assert.deepEqual(phoneMsg({ t: 'lift', n: 2 }), { t: 'lift', n: 2 });
  for (const bad of [null, 'next', {}, { t: 'eval' }, { t: 'go' }, { t: 'go', i: -1 }, { t: 'go', i: 1.5 }, { t: 'pt', x: 2, y: 0, n: 1 }, { t: 'pt', x: 0, y: 0 }, { t: 'lift' }, { t: 'hello' }]) {
    assert.equal(phoneMsg(bad), null, JSON.stringify(bad));
  }
});

test('the phone shows only a whole, well-shaped message from the Mac', () => {
  const s = { n: 18, i: 3, beat: 0, beats: 2, minutes: 20, ms: 5000, title: 't', say: 's', ask: '', next: null, black: false, end: false, knobs: [], c: 0, aside: null };
  assert.deepEqual(macMsg({ t: 'talk', s }), { t: 'talk', s });
  for (const bad of [{ t: 'talk' }, { t: 'talk', s: { ...s, i: 18 } }, { t: 'talk', s: { ...s, say: 4 } }, { t: 'list', name: 'x', items: [{}] }, { t: 'pic', id: 1, i: 2, n: 2, d: '' }]) {
    assert.equal(macMsg(bad), null, JSON.stringify(bad));
  }
  assert.deepEqual(macMsg({ t: 'busy' }), { t: 'busy' });
});

test('a picture cut into pieces comes back whole; a newer one drops an unfinished one', () => {
  const data = 'x'.repeat(PIECE * 2 + 7), join = joiner(), cut = pieces(1, data);
  assert.equal(cut.length, 3);
  assert.ok(cut.every((m) => JSON.stringify(m).length < 16300), 'every piece fits one channel message');
  assert.equal(cut.map((m) => join(m as never)).at(-1), data);
  const half = joiner();
  half(pieces(2, data)[0] as never);
  assert.equal(half(pieces(3, 'abc')[0] as never), 'abc');
});

test('the small moving pictures come one at a time: the next waits for the phone to show the last, and a phone that never answers does not stop them for good', () => {
  const p = createPace();
  assert.ok(p.due(0));
  p.sent(7, 0);
  assert.ok(!p.due(LIVE_MS), 'the phone has not shown it yet');
  p.seen(6);
  assert.ok(!p.due(LIVE_MS), 'an older one\'s word does not count');
  p.seen(7);
  assert.ok(!p.due(LIVE_MS - 1)); assert.ok(p.due(LIVE_MS));
  p.sent(8, 1000);
  assert.ok(!p.due(1000 + UNSEEN_MS - 1)); assert.ok(p.due(1000 + UNSEEN_MS));
  const m = pieces(8, 'abc', undefined, 'live')[0]!;
  assert.deepEqual(macMsg(m), m);
  assert.deepEqual(phoneMsg({ t: 'seen', id: 8 }), { t: 'seen', id: 8 }); assert.equal(phoneMsg({ t: 'seen' }), null);
});

test('a finger on the picture is a place on the Mac\'s window from 0 to 1, held inside it', () => {
  const box = { left: 16, top: 100, width: 370, height: 231 };
  assert.deepEqual(picturePoint(box, 201, 215.5), { x: 0.5, y: 0.5 });
  assert.deepEqual(picturePoint(box, 0, 999), { x: 0, y: 1 });
  assert.deepEqual(picturePoint({ left: 0, top: 0, width: 0, height: 0 }, 5, 5), { x: 0, y: 0 });
});

test('the connection library is bundled without the address in its error text, which would stop the deploy', () => {
  const file = fileURLToPath(new URL('../node_modules/peerjs/dist/bundler.mjs', import.meta.url));
  const code = readFileSync(file, 'utf8'), out = withoutAddresses(code, file);
  assert.ok(strayAddresses(code).length > 0, 'the library no longer carries one: drop scripts/library-addresses.mjs');
  assert.deepEqual(strayAddresses(out ?? ''), []);
  assert.equal(withoutAddresses(code, '/app/src/own.ts'), null, 'an address in the app\'s own words is never hidden: it must stop the build');
});

test('the phone never waits under "connecting" for good: a talk that ended, or a computer not reached, is said', () => {
  assert.equal(noticeOf(true, 'on', false, true), 'ended');
  assert.equal(noticeOf(true, 'failed', false, false), 'failed');
  assert.equal(noticeOf(true, 'connecting', false, false), 'connecting');
  assert.equal(noticeOf(true, 'failed', true, false), null, 'a talk already on the phone stays on it');
  assert.equal(noticeOf(false, 'connecting', false, false), 'code');
});

/** A finger on the picture, with the hold's wait run by hand. */
function finger() {
  const said: string[] = [];
  let due: (() => void) | null = null, pen = false;
  const timers: Timers = { afterReal: (run) => { due = run; return 1 as never; }, every: () => 2 as never, cancel: () => {} };
  const press = createPress({
    point: (x, y) => said.push(`point ${x},${y}`), lift: () => said.push('lift'), tap: (x, y) => said.push(`tap ${x},${y}`),
    turn: (dx, dy) => said.push(`turn ${dx},${dy}`), two: (x, y, dx, dy, k) => said.push(`two ${x},${y} by ${dx},${dy} x${k}`),
    pen: () => pen, ink: (x, y, start) => said.push(`ink ${x},${y}${start ? ' start' : ''}`), stylus: () => { pen = true; said.push('stylus'); },
  }, timers);
  return { press, said, held: () => due!(), draw: () => { pen = true; } };
}

test('a held finger points whatever number the phone gives it (iPhone Safari gives large negative ones)', () => {
  for (const pointerId of [1, 0, -972113959]) {
    const f = finger();
    assert.equal(f.press.down({ pointerId, clientX: 10, clientY: 20 }), true);
    f.held();
    f.press.move({ pointerId, clientX: 30, clientY: 40 });
    f.press.up({ pointerId, clientX: 30, clientY: 40 });
    assert.deepEqual(f.said, ['point 10,20', 'point 30,40', 'lift'], String(pointerId));
  }
});

test('a finger let go at once is a tap; one that dragged moves the figure; one the system took away is neither', () => {
  const f = finger(), at = { pointerId: -5, clientX: 10, clientY: 20 };
  f.press.down(at); f.press.up(at);
  assert.deepEqual(f.said.splice(0), ['tap 10,20']);
  f.press.down(at); f.press.move({ ...at, clientX: 40 }); f.press.up(at);
  assert.deepEqual(f.said.splice(0), ['two 40,20 by 30,0 x1'], 'one finger moves the figure');
  f.press.down(at); f.held(); f.press.move({ ...at, clientX: 40 }); f.press.up(at);
  assert.deepEqual(f.said.splice(0), ['point 10,20', 'point 40,20', 'lift'], 'held first, a move points');
  f.press.down(at); f.press.cancel(); f.press.up(at);
  assert.deepEqual(f.said, []);
  assert.deepEqual(phoneMsg({ t: 'tap', x: 0.5, y: 0.25 }), { t: 'tap', x: 0.5, y: 0.25 });
  assert.equal(phoneMsg({ t: 'tap', x: 2, y: 0 }), null);
});

test('a finger is measured on the picture, not on the bars a wider screen leaves above and below it', () => {
  const frame = { left: 16, top: 100, width: 370, height: 231 }, box = containBox(frame, 1512 / 850);
  assert.ok(Math.abs(box.width - 370) < 1 && Math.abs(box.height - 208) < 1 && Math.abs(box.top - 111.5) < 1, JSON.stringify(box));
  assert.equal(picturePoint(box, 201, box.top + box.height).y, 1, 'the picture\'s lower edge is the screen\'s');
  assert.deepEqual(containBox(frame, 0), frame, 'no picture size yet: the frame');
});

test('two fingers spreading zoom, and neither lift is a tap', () => {
  const f = finger(), a = { pointerId: -1, clientX: 0, clientY: 0 }, b = { pointerId: -2, clientX: 100, clientY: 0 };
  f.press.down(a); f.press.down(b);
  assert.equal(f.press.down({ pointerId: -3, clientX: 5, clientY: 5 }), false, 'a third finger is not followed');
  f.press.move({ ...b, clientX: 150 });
  f.press.up(a); f.press.up({ ...b, clientX: 150 });
  assert.deepEqual(f.said, ['two 75,0 by 25,0 x1.5']);
  assert.deepEqual(phoneMsg({ t: 'turn', x: 0.1, y: 0, k: 1 }), { t: 'turn', x: 0.1, y: 0, k: 1 });
  assert.equal(phoneMsg({ t: 'turn', x: 9, y: 0, k: 1 }), null);
  assert.equal(phoneMsg({ t: 'turn', x: 0, y: 0, k: 0 }), null);
});

test('two fingers dragged together turn the figure; the computer slides it for one, at the fit zoom too, and never out of reach', () => {
  const f = finger(), a = { pointerId: -1, clientX: 0, clientY: 0 }, b = { pointerId: -2, clientX: 100, clientY: 0 };
  f.press.down(a); f.press.down(b);
  f.press.move({ ...a, clientY: 40 }); f.press.move({ ...b, clientY: 40 });
  f.press.up(a); f.press.up({ ...b, clientY: 40 });
  // (one event at a time: the first finger slides the figure half a step, the second takes it back as a turn)
  const apart = Math.hypot(100, 40) / 100;
  assert.deepEqual(f.said, [`two 50,20 by 0,20 x${apart}`, 'turn 0,40', `two 50,40 by 0,-20 x${100 / Math.hypot(100, 40)}`], 'no tap, and no slide or zoom left over');
  assert.deepEqual(phoneMsg({ t: 'two', x: 0.5, y: 0.5, dx: 0.1, dy: 0, k: 1 }), { t: 'two', x: 0.5, y: 0.5, dx: 0.1, dy: 0, k: 1 });
  assert.equal(phoneMsg({ t: 'two', x: 0.5, y: 0.5, dx: 9, dy: 0, k: 1 }), null);
  let hand = { k: 1, x: 0, y: 0 };
  const none = { addEventListener() {}, removeEventListener() {} };
  const host = { hand: () => hand, setHand: (v: typeof hand) => { hand = { ...v }; }, holdHand: () => {}, centre: () => ({ x: 400, y: 300 }),
    fitRect: () => ({ x0: 100, y0: 50, x1: 700, y1: 550 }), orbit: () => 0, setOrbit: () => false } as unknown as GestureHost;
  const env = { now: () => 0, ask: () => 1, cancel: () => {}, timer: () => 1, clearTimer: () => {}, reduceMotion: () => false,
    viewport: () => ({ w: 800, h: 600 }), guided: () => true } as GestureEnv;
  const g = createGestures(none, host, env, none);
  assert.equal(g.farPinch(400, 300, 60, -30, 1), true, 'in a talk too');
  assert.deepEqual(hand, { k: 1, x: 60, y: -30 });
  g.farPinch(400, 300, 5000, 0, 1);
  assert.equal(hand.x, 300, 'the figure\'s edge stops at the middle of the room');
  const flat = createGestures(none, { ...host, turns: () => false }, env, none);
  hand = { k: 1, x: 0, y: 0 };
  flat.farHand(0, 40, 1);
  assert.deepEqual(hand, { k: 1, x: 0, y: 40 }, 'a view that does not turn moves instead');
});

test('with the pen out a finger only draws: no tap, no point, no turn, no pinch', () => {
  const f = finger(), a = { pointerId: -1, clientX: 10, clientY: 10 };
  f.draw();
  f.press.down(a);
  assert.equal(f.press.down({ pointerId: -2, clientX: 0, clientY: 0 }), false);
  f.press.move({ ...a, clientX: 40 });
  f.press.up({ ...a, clientX: 40 });
  assert.deepEqual(f.said, ['ink 10,10 start', 'ink 40,10']);
  assert.deepEqual(phoneMsg({ t: 'ink', x: 0.5, y: 0.5, s: true }), { t: 'ink', x: 0.5, y: 0.5, s: true });
  assert.equal(phoneMsg({ t: 'ink', x: -1, y: 0.5, s: false }), null);
  assert.deepEqual(phoneMsg({ t: 'wipe' }), { t: 'wipe' });
});

test('an Apple Pencil draws at once, over a resting palm, and from then on a finger leaves no ink', () => {
  const f = finger(), palm = { pointerId: 5, clientX: 300, clientY: 300, pointerType: 'touch' }, tip = { pointerId: 6, clientX: 10, clientY: 10, pointerType: 'pen' };
  f.press.down(palm);
  assert.equal(f.press.down(tip), true, 'the palm that came first gives way');
  f.press.move({ ...palm, clientX: 340 }); f.press.move({ ...tip, clientX: 40 });
  f.press.up({ ...tip, clientX: 40 }); f.press.up(palm);
  assert.deepEqual(f.said.splice(0), ['stylus', 'ink 10,10 start', 'ink 40,10']);
  assert.equal(f.press.down(palm), false, 'with the pen out, the palm is not followed');
  assert.deepEqual(f.said, []);
});

test('paused days stand still and do not land; resumed they run to their end, and then replay', async () => {
  const lapse = await import('../src/decks/hp/lapse.ts');
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  let landed = 0, replayed = 0;
  lapse.offerReplay(() => { replayed++; });
  lapse.playLapse('t/x', { days: 60, lapse: { seconds: 1 } } as never, null, {}, () => { landed++; });
  await wait(300);
  assert.equal(lapse.lapseAct(), 'pause');
  lapse.pauseLapse();
  const held = lapse.useLapse.getState().d;
  await wait(1200);
  assert.equal(lapse.useLapse.getState().d, held, 'the counter holds');
  assert.equal(landed, 0, 'no landing while paused');
  assert.equal(lapse.lapseAct(), 'resume');
  lapse.resumeLapse();
  await wait(1300);
  assert.equal(landed, 1);
  assert.equal(lapse.lapseAct(), 'replay');
  lapse.replayLapse();
  assert.equal(replayed, 1);
  lapse.offerReplay(null);
  lapse.stopLapse();
});

test('the phone asks for a slide\'s play button by the word it shows, and nothing else', () => {
  assert.deepEqual(phoneMsg({ t: 'act', a: 'pause' }), { t: 'act', a: 'pause' });
  assert.equal(phoneMsg({ t: 'act', a: 'toString' }), null);
  assert.equal(phoneMsg({ t: 'act' }), null);
});

test('a finger on a line chart reads each line at that day, and never past the head', async () => {
  const { flowTimeSeries } = await import('../src/ui/charts/flowtime/model.ts');
  const { flowTimeFrame } = await import('../src/ui/charts/flowtime/frame.ts');
  const { ctxOf } = await import('./charts-helpers.ts');
  const { readAt } = await import('../src/ui/charts/scene.ts');
  const ser = flowTimeSeries(Array.from({ length: 11 }, (_, i) => [10 * i, 20 - i / 2, 12 - i / 2]), 'days', ['pv', 'ppg'])!;
  const r = flowTimeFrame({ ser, clock: 'days', keys: ['pv', 'ppg'] }, 100, ctxOf('light', 500)).frame.read!, whole = (x: number) => readAt(r, x);
  assert.equal(whole(-1000).head, 'Day 0');
  assert.equal(whole(5000).head, 'Day 100');
  assert.match(whole(5000).dots[0]!.s, /15(\.0)? mmHg/);
  assert.equal(whole(5000).dots.length, 2);
  assert.equal(readAt(flowTimeFrame({ ser, clock: 'days', keys: ['pv', 'ppg'] }, 40, ctxOf('light', 500)).frame.read!, 5000).head, 'Day 40');
});

test('a picture says which slide it shows, so the list of slides can keep it', () => {
  const [one] = pieces(3, 'abc', 4);
  assert.equal((macMsg(one) as { at?: number }).at, 4);
  assert.equal((macMsg(pieces(3, 'abc')[0]) as { at?: number }).at, undefined);
  assert.equal((macMsg({ ...one, at: -1 }) as { at?: number }).at, undefined);
});

test('the first phone keeps the talk, however long it is silent; R shows and hides the code', () => {
  const seat = createSeat();
  assert.equal(seat('lecturer'), true);
  assert.equal(seat('someone in the room'), false);
  assert.equal(seat('lecturer'), true, 'the same phone, back after a lock screen or a reload');
  assert.equal(seat('someone in the room'), false);
  const ctx = { digits: '', jumpOpen: false, wallet: false, controlOwnsEnter: false, controlOwnsArrows: false, inField: false, stops: 18 };
  assert.deepEqual(clickerKey({ key: 'r' }, ctx), { type: 'remote' });
});

test('a service that drops leaves the line to the phone up: the same place goes back to it; only one never let in is made anew', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  // (the library's own order: it says the error, then leaves the service with its lines up)
  type Fake = { destroyed: boolean; back: number; on(k: string, f: (x: { type: string }) => void): void; say(k: string, type?: string): void; destroy(): void; reconnect(): void };
  const newPeer = (): Fake => {
    const on: Record<string, (x: { type: string }) => void> = {};
    const p: Fake = {
      destroyed: false, back: 0, on(k: string, f: (x: { type: string }) => void) { on[k] = f; }, say(k: string, type = '') { on[k]?.({ type }); },
      destroy() { p.destroyed = true; }, reconnect() { p.back++; },
    };
    made.push(p);
    return p;
  };
  const made: Fake[] = [], ups: boolean[] = [];
  const place = keepPlace(newPeer, (up) => ups.push(up));
  const [a] = made;
  a!.say('error', 'network'); a!.say('disconnected');
  assert.ok(a!.destroyed, 'never let in: nothing to keep');
  t.mock.timers.tick(3000);
  const b = made[1]!;
  b.say('open');
  // (let in: the waits start again from 3 s)
  for (let i = 1; i <= 2; i++) {
    b.say('error', i > 1 ? 'socket-closed' : 'network'); b.say('disconnected');
    assert.equal(ups.at(-1), false);
    t.mock.timers.tick(3000);
    assert.equal(b.destroyed, false, 'a destroy closes the direct line too');
    assert.equal(b.back, i);
    b.say('open');
  }
  b.say('open');
  assert.equal(ups.at(-1), true);
  assert.equal(made.length, 2);
  // (away for good: each try that fails waits longer, up to 15 s)
  b.say('disconnected');
  for (const [i, ms] of [3000, 6000, 12000, 15000, 15000].entries()) {
    t.mock.timers.tick(ms - 1);
    assert.equal(b.back, 2 + i, `not before ${ms} ms`);
    t.mock.timers.tick(1);
    assert.equal(b.back, 3 + i);
    b.say('disconnected');
  }
  place.close();
});

test('the computer goes to the meeting service only once the code has been asked for, or while a phone is connected', () => {
  assert.equal(remoteNeeded(true, false), false, 'a talk that nobody asked to run from a phone contacts no other site');
  remoteAsk(true);
  remoteAsk(false);
  assert.equal(remoteNeeded(true, false), true, 'asked once: a code scanned and then hidden still pairs');
  assert.equal(remoteNeeded(false, false), false, 'no talk');
  assert.equal(remoteNeeded(false, true), true, 'a phone still on the line');
});

test('what the phone asks for in words, picks, presses and drags reaches the computer whole; anything misshapen does not', () => {
  for (const m of [
    { t: 'find', q: 'tips 8', n: 3 }, { t: 'pick', n: 3, id: 0 }, { t: 'home' }, { t: 'finish' },
    { t: 'press', c: 2, g: 0, i: 1 }, { t: 'set', c: 2, g: 0, v: -1.5 }, { t: 'hold', c: 2, g: 0, on: true },
  ]) assert.deepEqual(phoneMsg({ ...m, extra: 1 }), m);
  for (const bad of [
    { t: 'find', q: 'x'.repeat(QUERY + 1), n: 1 }, { t: 'find', n: 1 }, { t: 'pick', id: 1 }, { t: 'press', c: 2, g: 0 }, { t: 'press', g: 0, i: 1 }, { t: 'set', c: 1, g: 0, v: NaN },
  ]) assert.equal(phoneMsg(bad), null, JSON.stringify(bad));
});

test('the phone takes a slide\'s controls, the readings of an aside and the answers to a search only whole', () => {
  const knobs: Knob[] = [
    { k: 'pick', head: 'Beta-blocker response', opts: [{ t: 'None', on: false }, { t: 'Usual', on: true }] },
    { k: 'slide', head: 'What if: Resistance', min: 1, max: 4, step: 0.1, v: 2, say: '2.0' }, { k: 'hold', head: 'Strain' },
  ];
  const s = {
    n: 18, i: 3, beat: 0, beats: 2, minutes: 20, ms: 5000, title: 't', say: 's', ask: '', next: null, black: false, end: false, knobs, c: 1,
    aside: { title: 'home', on: false, rows: [{ name: 'PPG, mmHg', was: '12.6', now: '4.8' }] },
  };
  assert.deepEqual(macMsg({ t: 'talk', s }), { t: 'talk', s });
  for (const bad of [{ knobs: [{ k: 'pick', head: 'x' }] }, { knobs: [{ k: 'slide', head: 'x', min: 0, max: 1, step: 1, v: 'a', say: '' }] }, { aside: { title: 'x', on: true, rows: [{}] } }]) {
    assert.equal(macMsg({ t: 'talk', s: { ...s, ...bad } }), null, JSON.stringify(bad));
  }
  const found = { t: 'found', n: 1, rows: [{ id: 0, head: 'In this talk', title: 'After a TIPS', sub: 'Slide 13' }] };
  assert.deepEqual(macMsg(found), found);
  assert.equal(macMsg({ t: 'found', n: 1, rows: [{ id: 0 }] }), null);
  assert.deepEqual(macMsg({ t: 'picked', why: '' }), { t: 'picked', why: '' });
});

test('a slide\'s controls are the same set while one is moved or another button chosen, and a new set on another slide', () => {
  const at = (v: number, on: number): Knob[] => [{ k: 'slide', head: 'a', min: 0, max: 9, step: 1, v, say: String(v) }, { k: 'pick', head: 'b', opts: ['x', 'y'].map((t, i) => ({ t, on: i === on })) }];
  assert.equal(shapeOf(at(1, 0)), shapeOf(at(5, 1)));
  assert.notEqual(shapeOf(at(1, 0)), shapeOf(at(1, 0).slice(1)));
});

test('Find on the phone: a treatment, a patient and slides by their numbers, never a row that cannot answer on the figure; choosing one opens it, and one that changes nothing says so', async (t) => {
  // (a talk on screen holds the screen awake: that is all it asks of a page here)
  Object.assign(globalThis, { document: { hidden: true, addEventListener() {} } });
  t.after(() => { Reflect.deleteProperty(globalThis, 'document'); });
  const { finds, SAME } = await import('../src/ui/deck/remote/remote-find.ts');
  const { loadSlides } = await import('../src/ui/search/chunks.ts');
  const { useUi } = await import('../src/ui/ui-store.ts');
  const { stopsOf, goto } = await import('../src/ui/deck/presenter-machine.ts');
  const { loadDeck } = await import('../src/ui/deck/deck-of.ts');
  const { createCore } = await import('../src/engine/hales/host/worker-core.js');
  const { setParams } = await import('../src/engine/store.ts');
  const core = createCore((m: { type: string; params?: unknown }) => { if (m.type === 'seqStep') setParams(m.params as Parameters<typeof setParams>[0]); });
  await core.handle({ type: 'sequence', steps: [{ preset: 'csph' }], reqId: 1 });
  core.dispose();
  await loadSlides();
  const deck = (await loadDeck('carvedilol'))!, stops = stopsOf(deck);
  useUi.getState().openDeck(deck); useUi.getState().setStops(stops); useUi.setState({ pos: goto(stops, 4) });
  const tips = finds('tips 8');
  assert.deepEqual([tips.rows[0]!.head, tips.rows[0]!.title], ['Try it on this patient', 'Place an 8 mm TIPS']);
  const mine = finds('screening endoscopy').rows.find((r) => r.head === 'In this talk')!;
  assert.match(mine.sub, /^Slide \d+$/);
  assert.equal(await finds('screening endoscopy').picks[mine.id]!(), null);
  assert.equal(`Slide ${useUi.getState().pos.stop + 1}`, mine.sub);
  assert.equal(useUi.getState().aside!.from.pos.stop, 4);
  assert.match(finds('ascites').rows.find((r) => r.head === 'Other talks')!.sub, /[a-z]/);
  for (const q of ['settings', 'dark', 'share', 'restart', 'undo', 'doppler']) assert.ok(finds(q).rows.every((r) => ['Try it on this patient', 'Patients', 'In this talk', 'Other talks'].includes(r.head)), q);
  assert.match(SAME, /nothing/);
  useUi.getState().openDeck(null);
});

test('a line that never proves it holds the code is closed, and only a few are waited on at once', () => {
  const runs: (() => void)[] = [], shut: string[] = [];
  const door = createDoor<{ close(): void }>((run) => { runs.push(run); return () => { runs.splice(runs.indexOf(run), 1); }; });
  const line = (name: string) => ({ close: () => { shut.push(name); } });
  const lines = Array.from({ length: WAITING_MAX }, (_, i) => line(`l${i}`));
  for (const l of lines) assert.ok(door.knock(l));
  assert.equal(door.knock(line('extra')), false);
  assert.deepEqual(shut, ['extra']);
  door.done(lines[0]!);
  assert.equal(runs.length, WAITING_MAX - 1, 'the one that proved itself is not closed later');
  for (const run of [...runs]) run();
  assert.deepEqual(shut, ['extra', 'l1', 'l2', 'l3']);
  assert.ok(door.knock(line('later')), 'the room is free again');
});

test('a phone keeps the talk over a reload of the computer\'s page; only Remove phone, which starts a new seat, lets another in', () => {
  const seat = createSeat('mine');
  assert.equal(seat('other'), false, 'after a reload, nobody else, whether or not the code shows');
  assert.equal(seat('mine'), true);
  const after = createSeat();   // (Remove phone)
  assert.equal(after('other'), true);
  assert.equal(after('mine'), false);
  assert.deepEqual(phoneMsg({ t: 'hello', proof: 'p', pad: true }), { t: 'hello', proof: 'p', pad: true });
  assert.deepEqual(phoneMsg({ t: 'hello', proof: 'p', pad: 'yes' }), { t: 'hello', proof: 'p' });
});

test('Remove phone is asked of the computer\'s side, and the next code card says the phone was removed until it is closed', () => {
  const n = useRemote.getState().removals;
  remoteAsk(true);
  remoteRemove();
  assert.deepEqual([useRemote.getState().removals, useRemote.getState().removed], [n + 1, true]);
  remoteAsk(false);
  remoteAsk(true);
  assert.equal(useRemote.getState().removed, false);
  remoteAsk(false);
});

for (const answer of ['busy', 'removed'] as const) test(`a phone that had the talk and is answered '${answer}' says so, and stops calling`, async (t) => {
  const had = globalThis.document;
  globalThis.document = { addEventListener: () => {}, hidden: false } as unknown as Document;   // lint-ok as-never: a page stand-in
  t.after(() => { globalThis.document = had; });
  const code = newCode(), said: LinkState[] = [];
  let heard!: Heard, ready!: (up: boolean) => void, calls = 0;
  const line: Line = { send: () => {}, fast: () => {}, close: () => {}, local: () => 'phone-fp', remote: () => 'mac-fp' };
  // (as the library does: hanging up a call says its line is gone)
  phoneLink(code, (s) => said.push(s), () => {}, (_id, up) => { ready = up; return { dial: (_to, hear) => { calls++; heard = hear(line); return () => heard.gone(); }, close: () => {} }; });
  ready(true);
  heard.got({ t: 'hello', proof: await seal(code, { side: 'mac', v: PROTOCOL, who: 'me', fp: 'mac-fp' }) });
  // the hello is opened off the main thread: wait for it in time, not in turns
  const until = async (state: LinkState) => { for (let i = 0; i < 400 && said.at(-1) !== state; i++) await new Promise((r) => setTimeout(r, 5)); };
  await until('on');
  assert.equal(said.at(-1), 'on');
  heard.got({ t: answer });
  await until(answer);
  assert.deepEqual(said, ['on', answer]);
  assert.equal(noticeOf(true, answer, true, false), answer, 'said over the talk it was showing');
  ready(true);
  assert.equal(calls, 1);
});
