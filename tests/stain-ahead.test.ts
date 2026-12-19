import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { StainAhead, aheadBase, aheadCap, aheadKey, stainsAhead } from '../src/scene/lobule/stain-ahead.ts';
import { stainTimingLines, beginSwitch, markSwitch, noteAhead, resetStainTiming, stainSwitchRows } from '../src/scene/lobule/stain-timing.ts';
import { PlateClient } from '../src/scene/lobule/plate-client.ts';
import { perfReport } from '../src/ui/perf/report.ts';
import { STAIN_KINDS } from '../src/scene/lobule/trichrome.ts';

// Why a stain takes a while (Mohammad, 5 Dec 2026) and what is done: every switch repainted the tissue picture and the strands' stain half in the worker, so the click waited for it.
// Fix 1: ?perf times each switch and each painting ahead. Fix 3: once the Lobule rests, the other stains are painted ahead and kept (at most two on a phone), so a click only sends and fades.

const src = (f: string) => readFileSync(f, 'utf8');
const has = (text: string, part: string, msg?: string): void => assert.ok(text.includes(part), msg ?? `missing: ${part}`);
const bmp = () => { const b = { closed: 0, close() { b.closed++; } }; return b; };
const entry = (base: string, stain: (typeof STAIN_KINDS)[number], withStrands = true) => ({ key: aheadKey(base, false, stain, stain), stain, bmp: bmp(), strands: withStrands ? bmp() : null, ms: 1 });

test('the stains painted ahead are the others, most likely next first, and never more than the device keeps', () => {
  assert.deepEqual(stainsAhead('hne', 3), ['trichrome', 'reticulin']);
  assert.deepEqual(stainsAhead('trichrome', 3), ['reticulin', 'hne']);
  assert.deepEqual(stainsAhead('reticulin', 2), ['hne', 'trichrome']);
  assert.deepEqual(stainsAhead(null, 3), [...STAIN_KINDS]);
  assert.deepEqual(stainsAhead(null, 2), ['hne', 'trichrome']);
  assert.deepEqual(stainsAhead('hne', 1), ['trichrome']);
  assert.deepEqual(stainsAhead('hne', 0), []);
  // (for every stain shown, the one shown is never painted ahead)
  for (const s of STAIN_KINDS) for (const cap of [1, 2, 3]) assert.ok(!stainsAhead(s, cap).includes(s));
});

test('a phone keeps two, anything else all three, and a device with 2 GB or less one', () => {
  assert.equal(aheadCap(true), 3, 'a phone that does not say its memory (Safari) is an 18 Pro: next slide plus both other stains');
  assert.equal(aheadCap(false), STAIN_KINDS.length);
  assert.equal(aheadCap(false, 8), 3); assert.equal(aheadCap(true, 4), 2);
  assert.equal(aheadCap(false, 2), 1); assert.equal(aheadCap(true, 1), 1);
});

test('a kept picture is handed over once, and one painted for another state is closed, never laid in', () => {
  const store = new StainAhead<{ close(): void }>();
  const A = aheadBase('look|1,2,3,4,5,6', false), B = aheadBase('look|9,2,3,4,5,6', false);
  const h = entry(A, 'hne'), r = entry(A, 'reticulin', false);
  store.put(h); store.put(r);
  assert.equal(store.size, 2);
  const got = store.take(aheadKey(A, false, 'hne', 'hne'));
  assert.equal(got, h); assert.equal(store.take(aheadKey(A, false, 'hne', 'hne')), null, 'handed over once');
  assert.equal(h.bmp.closed, 0, 'the taker owns it now');
  // the model moved on: everything not painted for the new state goes
  store.dropStale(B);
  assert.equal(store.size, 0); assert.equal(r.bmp.closed, 1);
  // the zones layer is part of the state
  assert.notEqual(aheadBase('k', true), aheadBase('k', false));
  // one for a key already kept is closed in its place
  const a = entry(A, 'hne'), b = entry(A, 'hne'); store.put(a); store.put(b);
  assert.equal(a.bmp.closed, 1); assert.equal(a.strands!.closed, 1); assert.equal(store.size, 1);
  store.trim(0); assert.equal(store.size, 0); assert.equal(b.bmp.closed, 1);
  store.put(entry(A, 'trichrome')); store.clear(); assert.equal(store.size, 0);
});

test('each stain has its own key, and a state that only differs in its stain is the same state', () => {
  const base = aheadBase('look|1,1,1,1,1,1', true);
  const keys = new Set(STAIN_KINDS.map((s) => aheadKey('look|1,1,1,1,1,1', true, s, s)));
  assert.equal(keys.size, STAIN_KINDS.length);
  for (const k of keys) assert.ok(k.startsWith(`${base}|`), 'dropStale keeps every stain of the state');
});

test('?perf says what a switch cost: from the click, in order, and what was painted ahead', () => {
  resetStainTiming();
  assert.deepEqual(stainTimingLines(), []);
  beginSwitch('trichrome'); markSwitch('asked'); markSwitch('painted'); markSwitch('fading'); markSwitch('done');
  beginSwitch('reticulin'); markSwitch('asked'); markSwitch('painted', true);
  noteAhead('hne', 412.4, true); noteAhead('reticulin', 130, false);
  const rows = stainSwitchRows();
  assert.equal(rows.length, 2); assert.equal(rows[1]!.ahead, true); assert.equal(rows[0]!.ahead, false);
  const text = stainTimingLines().join('\n');
  assert.match(text, /Trichrome: \d+ \/ \d+ \/ \d+ \/ \d+/);
  assert.match(text, /Reticulin \(painted ahead\): \d+ \/ \d+ \/ - \/ -/, 'a switch not yet finished shows dashes');
  assert.match(text, /H&E: 412 with strands/); assert.match(text, /Reticulin: 130 tissue only/);
  // only the last few are kept
  for (let i = 0; i < 20; i++) beginSwitch('hne');
  assert.equal(stainSwitchRows().length, 8);
  resetStainTiming();
  // the report carries the lines
  const stats = { framesDrawn: 0, windowFrames: 0, p50: 0, p95: 0, max: 0, slow: [], awake: false, holds: [] } as never;
  assert.match(perfReport(stats, { ua: 'x', dpr: 1, size: '1x1', look: 'l', hash: 'h', stains: ['stain switches (ms from the click: a)', '  H&E: 1 / 2 / 3 / 4'] }), /stain switches[\s\S]*H&E: 1 \/ 2 \/ 3 \/ 4/);
});

test('the worker has its own place for painting ahead: one at a time, and only once the first plate has made the worker', () => {
  const c = new PlateClient();
  // (no worker in node: nothing is painted ahead, and nothing throws)
  assert.equal(c.prefetch({ look: 'ink' as never, s: { congU: 0, septU: 0, fibSin: 0, act: 0, fibPre: 0, fibPost: 0 }, zones: false, skip: 2, cvR: 1 }, () => undefined), false);
  assert.equal(c.aheadBusy, false);
  const client = src('src/scene/lobule/plate-client.ts');
  has(client, 'private ahead: Flight | null = null;');
  has(client, 'const d = e.data, a = this.ahead, p = a && d.id === a.id ? a : this.pending;');
  has(client, 'if (this.dead || this.ahead) return false;');
});

test('the Lobule paints ahead only at rest, keeps no stale picture, lets go with its rasters, and is the one place that does', () => {
  const lob = src('src/scene/micro3d/lobule3d.ts');
  // at rest, after the plate settled
  has(lob, '    // (at rest: the other stains are painted ahead, stain-ahead.ts)\n    this.scheduleAhead();\n    return false;');
  // only when nothing wants the worker or the picture
  for (const c of ['!this.group.visible', '!this.plateWas', 'this.plateReady', 'this.crossing', '!this.strTimes', '!this.lines', 'this.plates.aheadBusy', 'clock.moving > 0']) has(lob, c, c);
  // a click takes a picture painted ahead (asked as the worker would be, then laid in as its answer), and a stale one is dropped
  has(lob, 'noteDropped(this.ahead.dropStale(...this.keepBases(base)));');
  has(lob, 'this.ahead.take(akey)');
  has(lob, 'const akey = aheadKey(base, zones, stain, strandWant);');
  // the next slide's plate is painted ahead first, is one of the pictures kept (one stain fewer), and is closed when the talk or the Lobule moved on (next-plate.ts)
  has(lob, 'this.paintNext(next); return;');
  has(lob, 'stainsAhead(g.stain, Math.max(0, cap - (next ? 1 : 0)))');
  has(lob, 'const fits = this.nextWant(curBase)?.akey === n.akey');
  has(lob, 'private readonly offNext = onNextPlate(() => this.scheduleAhead());');
  assert.equal((lob.match(/this\.offNext\(\)/g) ?? []).length, 1);
  has(lob, "markSwitch('painted', true);");
  // the state moving on while a stain is painted: it is closed
  has(lob, 'aheadBase(plateKey(cur.s, look), cur.zones) !== base) { bmp.close(); extra?.strands?.close(); return; }');
  // the rasters let go (and the lobule gone) let the pictures go
  assert.equal((lob.match(/this\.ahead\.clear\(\)/g) ?? []).length, 2);
  // every switch is timed from its click, at the one place the goal is read
  has(lob, 'if (!unseen && goal !== this.timedGoal) { this.timedGoal = goal; if (goal) beginSwitch(goal); }');
  for (const m of ["markSwitch('asked')", "markSwitch('painted')", "markSwitch('fading')", "markSwitch('done')"]) has(lob, m, m);
  // the only callers of the background ask
  for (const f of ['src/ui/shell/TopBar.tsx', 'src/ui/shell/figure-switch.ts', 'src/ui/shell/ShowMenu.tsx']) assert.ok(!src(f).includes('prefetch('), f);
});

test('a stain asked for while the worker paints that very stain ahead takes that painting: one painting, one answer, no second behind it', () => {
  const posted: { id: number; stain: string | null }[] = [];
  let onmessage: ((e: { data: unknown }) => void) | null = null;
  const w = { postMessage: (m: { id: number; stain: string | null }) => { posted.push(m); }, terminate() {}, set onmessage(f: ((e: { data: unknown }) => void) | null) { onmessage = f; }, set onerror(_f: unknown) {} };
  const c = new PlateClient(() => w as never);
  const s = { congU: 0, septU: 0, fibSin: 0, act: 0, fibPre: 0, fibPost: 0 };
  const ask = (stain: 'hne' | 'reticulin') => ({ look: 'ink' as never, s, zones: false, stain, strands: true, strandStain: stain, skip: 2, cvR: 1 });
  c.ask(ask('hne'), () => undefined);   // (the first plate makes the worker)
  onmessage!({ data: { id: posted[0]!.id, pic: { width: 1, height: 1, data: new Uint8Array(4), levels: [] } } });
  assert.equal(c.prefetch(ask('reticulin'), () => assert.fail('the painting ahead is the click\'s answer now')), true);
  assert.equal(c.adopt(ask('hne'), () => undefined), false, 'another stain is not the one in flight');
  let got = 0;
  assert.equal(c.adopt({ ...ask('reticulin'), strands: false }, () => { got++; }), true);
  assert.equal(c.aheadBusy, false, 'the painting is the click\'s now');
  assert.equal(posted.length, 2, 'nothing more was posted');
  onmessage!({ data: { id: posted[1]!.id, pic: { width: 1, height: 1, data: new Uint8Array(4), levels: [] } } });
  assert.equal(got, 1);
});
