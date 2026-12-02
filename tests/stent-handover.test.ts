// The HVPG hands over to the PSG at the moment the stent opened, and every entry of History has a moment (`Entry.at`, stay days). The general rule, for every baked history and for a run made on the
// page with a TIPS placed at the bedside: no HVPG point at or after the stent's moment, no PSG point before it, and History's order is the order of the moments. Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Timeline, atOf, type Entry, type Snap, type TimelineHost } from '../src/ui/timeline/model.ts';
import { entriesOf } from '../src/ui/histories/entries.ts';
import { HISTORIES, LOAD } from '../src/ui/histories/index.generated.ts';
import { calmedDays } from '../src/engine/hales/portal/trail-calm.js';
import { buildData, cutFrom, startFrom, stentAtOf, stentDayOf } from '../src/ui/bigtime/data.ts';
import { entryInOf } from '../src/ui/bigtime/marks.ts';
import { hiddenOf } from '../src/ui/tests/hidden.ts';
import { stentedBy } from '../src/engine/hv-flag.ts';
import type { EngineFrame } from '../src/engine/hales/host/protocol.d.ts';
import type { Series } from '../src/ui/bigtime/record.ts';

const DAY = 86400;
const monotonic = (es: readonly { at: number; id?: number }[]): boolean => es.every((e, i) => i === 0 || es[i - 1]!.at <= e.at);

// ---- every baked history -------------------------------------------------------------------------------------------------------------------------------------------------------------
for (const h of HISTORIES) {
  test(`${h.id}: every entry has a moment (at = day, never before its day) in History's order, and the HVPG ends where the PSG begins`, async () => {
    const b = await LOAD[h.id]!();
    const es = entriesOf(b, h.name).map((e, i) => ({ ...e, id: i + 1 })) as Entry[];
    assert.ok(es.length > 1);
    for (const e of es) { assert.equal(e.at, e.day, `a baked entry has no bedside time: at = day (${e.label})`); assert.ok(e.at >= e.day); }
    assert.ok(monotonic(es), 'at never goes back along History');
    const last = es[es.length - 1]!.params ?? b.snap.params;
    const d = buildData({ calm: (k) => calmedDays(b.days, k), entries: es.map(entryInOf), labelsOf: () => new Map(), hidden: hiddenOf({ params: last }) });
    const first = es.find((e) => e.params != null && stentedBy(e.params));
    if (!first) { assert.equal(d.stentAt, null); assert.equal(d.psg, null); return; }
    assert.equal(d.stentAt, first.at, 'the stent is at the moment of the entry that put it in');
    assert.equal(d.stentDay, Math.floor(first.at));
    for (const x of d.hvpg?.x ?? []) assert.ok(x < d.stentAt!, `no HVPG point at or after the stent (${x} >= ${d.stentAt})`);
    for (const x of d.psg?.x ?? []) assert.ok(x >= d.stentAt!, `no PSG point before the stent (${x} < ${d.stentAt})`);
    assert.ok((d.psg?.x.length ?? 0) > 0, 'a stent in the history has gradient points after it');
  });
}

// ---- a run made on the page: a TIPS placed at the bedside ----------------------------------------------------------------------------------------------------------------------------
function rig() {
  let now = 0, id = 0;
  const timers: { id: number; at: number; fn: () => void }[] = [];
  let params: Record<string, unknown> = {};
  let frame = { t: 100, day: 20, clockS: 20 * DAY + 100, P: new Float32Array(2), Pf: new Float32Array(2), Q: new Float32Array(1), Qf: new Float32Array(1), D: new Float32Array(1), ext: new Float32Array(1), metrics: { hvpg: 1 }, events: [] } as unknown as EngineFrame & { clockS: number };
  const host: TimelineHost = {
    snapshot: async () => ({ t: frame.t, day: frame.day, clockS: frame.clockS, params: structuredClone(params) } as Snap),
    restore: () => undefined, frame: () => frame, params: () => params, advance: () => undefined, scenarioLabel: () => 'Patient',
    labelsOf: (p) => (stentedBy(p) ? new Map([['tips', 'TIPS 8 mm']]) : new Map()),
    say: () => undefined, announce: () => undefined, now: () => now,
    later: (fn, ms) => { const t = { id: ++id, at: now + ms, fn }; timers.push(t); return t.id; },
    cancel: (hh) => { const i = timers.findIndex((t) => t.id === hh); if (i >= 0) timers.splice(i, 1); },
  };
  const tl = new Timeline(host);
  const tick = async (ms: number) => { now += ms; for (const t of timers.filter((x) => x.at <= now).sort((a, b) => a.at - b.at)) { timers.splice(timers.indexOf(t), 1); t.fn(); } await new Promise((r) => setTimeout(r, 0)); };
  /** the model moves on `s` bedside seconds (on this day) */
  const bedside = (s: number) => { frame = { ...frame, t: frame.t + s, clockS: frame.clockS + s } as typeof frame; };
  const lapse = (days: number) => { frame = { ...frame, day: frame.day + days, clockS: frame.clockS + days * DAY } as typeof frame; };
  return { tl, tick, bedside, lapse, setParams: (p: Record<string, unknown>) => { params = p; }, frame: () => frame };
}

test('a TIPS placed at the bedside is at the second it opened, not the second its entry was written', async () => {
  const r = rig();
  r.tl.reset();
  await r.tick(0);
  r.bedside(37.5);
  const opened = atOf(r.frame());
  r.setParams({ tips: { on: true, d: 8 } });
  r.tl.noteChange('TIPS');
  await r.tick(300); r.bedside(0.3);   // (the learner touches it again while it is being typed in: still one change, from its first second)
  r.tl.noteChange('TIPS');
  await r.tick(700); r.bedside(0.7);
  const tips = r.tl.entries().find((e) => e.kind === 'change')!;
  assert.ok(tips, 'the change became an entry');
  assert.equal(tips.at, opened, 'at the second the stent opened');
  assert.equal(tips.day, 20);
  assert.ok(tips.at > 20, 'a bedside second after the day began is more than the day');
  assert.equal(Math.floor(tips.at), tips.day, 'the day in words is the whole days of the moment');
  const at = stentAtOf(r.tl.entries().map((e) => ({ day: e.day, at: e.at, params: e.snap ? e.snap.params : e.params })));
  assert.equal(at, opened);
});

test('History\'s entries stay in the order of their moments across a bedside run, a jump, a lapse and an event', async () => {
  const r = rig();
  r.tl.reset(); await r.tick(0);
  r.bedside(10);
  r.setParams({ a: 1 }); r.tl.noteChange('x'); await r.tick(700);
  r.bedside(5);
  r.tl.addEvents([{ id: 'E', title: 'Event', t: r.frame().t, day: 20, clockS: r.frame().clockS }]);
  r.lapse(3); r.tl.jump(3, '3 days'); await r.tick(200);
  r.bedside(2);
  r.setParams({ tips: { on: true } }); r.tl.noteChange('TIPS'); await r.tick(700);
  const es = r.tl.entries();
  assert.ok(es.length >= 5);
  assert.ok(monotonic(es), `at is monotonic in History order: ${es.map((e) => `${e.kind}@${e.at}`).join(' ')}`);
  for (const e of es) assert.ok(e.at >= e.day, `${e.kind}: never before its own day`);
  const jump = es.find((e) => e.kind === 'jump')!;
  assert.ok(jump.at >= 23, 'a jump is where it landed');
});

test('the second-resolution series are cut at the stent\'s second: the HVPG stops there, the PSG begins there', () => {
  const at = (20 * DAY + 100 + 37.5) / DAY;
  const fine = (f: (k: number) => number): Series => { const x: number[] = [], y: number[] = []; for (let k = -600; k <= 600; k++) { x.push(at + k / DAY); y.push(f(k)); } return { x, y }; };
  const hv = fine(() => 17), ppg = fine((k) => (k < 0 ? 19 : 8));
  const head = cutFrom(hv, at)!, tail = startFrom(ppg, at)!;
  assert.ok(head.x.every((x) => x < at), 'no HVPG point at or after the stent');
  assert.ok(tail.x.every((x) => x >= at), 'no PSG point before the stent');
  assert.equal(head.x.length + startFrom(hv, at)!.x.length, hv.x.length, 'the two halves are the whole series: nothing lost, nothing twice');
  assert.equal(tail.x[0], at, 'the PSG begins at the very second');
  assert.equal(cutFrom(hv, null), hv); assert.equal(startFrom(ppg, null), null);
});

test('a page-made run: day points hand over on the stent\'s day, and the stent\'s moment is not moved by the day points', async () => {
  const r = rig();
  r.tl.reset(); await r.tick(0);
  r.bedside(37.5);
  r.setParams({ tips: { on: true } }); r.tl.noteChange('TIPS'); await r.tick(700);
  const es = r.tl.entries().map((e) => ({ ...e, id: e.id }));
  const x = [0, 10, 19, 20, 21, 30];
  const calm = (k: string) => (k === 'hvpg' ? { x, mid: [17, 15, 12, 6, 5, 5] } : k === 'ppg' || k === 'pv' ? { x, mid: [20, 18, 14, 9, 8, 8] } : null);
  const d = buildData({ calm: calm as never, entries: es.map(entryInOf), labelsOf: () => new Map(), hidden: hiddenOf({ params: { tips: { on: true } } }) });
  assert.ok(d.stentAt != null && d.stentAt > 20 && d.stentAt < 21);
  assert.equal(d.stentDay, 20);
  for (const hx of d.hvpg!.x) assert.ok(hx < d.stentAt!);
  for (const px of d.psg!.x) assert.ok(px >= d.stentDay!);
  assert.equal(stentDayOf(es.map((e) => ({ day: e.day, at: e.at, params: e.snap?.params ?? e.params }))), 20);
});

test('a marks line and a medicine bar stand at the entry\'s moment', () => {
  const es: Entry[] = [
    { id: 1, kind: 'start', label: 'Start', t: 0, day: 0, at: 0, params: {} },
    { id: 2, kind: 'change', label: 'TIPS 8 mm', t: 100, day: 20, at: 20.0012, keys: ['tips'], action: true, params: { tips: { on: true } } },
  ];
  const d = buildData({ calm: () => ({ x: [0, 30], mid: [1, 2] }), entries: es.map(entryInOf), labelsOf: () => new Map(), hidden: null });
  const line = d.lines.find((l) => l.id === 2)!;
  assert.equal(line.at, 20.0012); assert.equal(line.day, 20);
  assert.equal(d.happened.find((h) => h.id === 2)!.at, 20.0012);
});
