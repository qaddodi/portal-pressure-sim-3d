// ?audit's choice pictures on the snapshot method (capture-fast-plan.ts takeChoices, via runFast): every control of a slide's cards that is not the one standing on is pressed inside the held request, a
// picture taken of the result and checked, and the controls put back. The page's side (capture-choices.ts, host-press.ts) pulls the app and is not loaded here: a fake page of controls stands in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planFast, runFast, choicePlan, choiceItem, timingCsv, COLUMNS, type ChoiceHooks, type ChoiceRef, type FastApi, type FastDeck, type FastDeps } from '../src/ui/debug/audit/capture-fast-plan.ts';
import { warmCold } from '../src/debug/snapshot/static/renderer.ts';
import { SnapshotError, type Ticket } from '../src/debug/snapshot/types.ts';
import type { Req } from '../src/debug/snapshot/coordinator.ts';

const decks: FastDeck[] = [{ id: 'sites', title: 'Sites', stops: [{ kind: 'title', title: 'title', beats: 1 }, { kind: 'slide', slideId: 'causes', title: 'Sites and causes', beats: 2 }, { kind: 'slide', slideId: 'plain', title: 'Plain', beats: 1 }] }];
const plan = () => planFast(decks, null, (id) => `01-${id}`).filter((i) => !i.edge);
const req = { revision: 1, live: () => true, onEnd: () => {} } as Req;

/** A page of controls: a tab group (A on), a switch (off), and what the fake api does when asked to go on from a ticket. */
function page(opts: { opensCardOn?: string; goneOn?: string; failAfter?: number } = {}) {
  const log: string[] = [];
  const state = { tab: 'a', swi: false };
  const controls = (): ChoiceRef[] => [
    { name: 'a', on: state.tab === 'a', opener: false }, { name: 'b', on: state.tab === 'b', opener: false }, { name: 'c', on: state.tab === 'c', opener: false },
    { name: 'wide', on: state.swi, opener: false },
  ];
  let outcome: 'pressed' | 'gone' | 'opened-card' = 'pressed';
  const hooks: ChoiceHooks = {
    list: controls,
    press: (name) => ({
      outcome: () => outcome,
      run: async () => {
        outcome = 'pressed';
        if (name === opts.goneOn) { outcome = 'gone'; return; }
        log.push(`press ${name}`);
        if (name === opts.opensCardOn) { outcome = 'opened-card'; log.push(`undo ${name}`); return; }
        if (name === 'wide') state.swi = true; else state.tab = name;
      },
    }),
    restore: (was) => async () => {
      log.push('restore');
      const on = was.find((c) => c.on && c.name !== 'wide');
      if (on) state.tab = on.name;
      if (!was.find((c) => c.name === 'wide')!.on) state.swi = false;
    },
  };
  let rev = 0, draws = 0, ticketKey = 0;
  const calls: string[] = [], held = new Set<number>();
  let clock = 0, goes = 0;
  const api: FastApi = {
    async prepare(t) { calls.push(`prepare ${t.id}`); clock += 100; draws++; const tk = { id: t.id, revision: ++rev, draw: draws, renderKey: `r${++ticketKey}`, modelKey: 'm', layoutKey: 'l', actualView: 'anatomic', actualPreset: 'healthy' } as Ticket; held.add(tk.revision); return tk; },
    async again(tk, step) {
      goes++;
      if (opts.failAfter !== undefined && goes > opts.failAfter) { held.delete(tk.revision); throw new SnapshotError('model-not-paused', 'model', 'the worker says running=true'); }
      calls.push('again'); clock += 40; await step(req); return { ...tk, renderKey: `r${++ticketKey}` };
    },
    async act(_tk, step) { calls.push('act'); await step(req); },
    verify: (tk) => { calls.push(`verify ${tk.renderKey}`); return { valid: true, reasons: [] }; },
    release: (tk) => { calls.push(`release ${tk.id}`); held.delete(tk.revision); },
    stats: () => ({ draws, phases: { settle: 5 }, revision: rev, busyRejects: 0 }),
    trace: () => ['0 ms  press'],
  };
  return { hooks, api, log, state, calls, held, now: () => clock };
}
const deps = (p: ReturnType<typeof page>, taken: string[], extra: Partial<FastDeps<object>> = {}): FastDeps<object> => ({
  api: p.api, look: 'light', now: p.now, stop: () => false, status: () => {}, progress: () => {}, shoot: async () => ({}), taken: (it) => { taken.push(it.base); }, choices: p.hooks, ...extra,
});

test('the plan presses every control that is not the one standing on, in the page\'s order, at most eight', () => {
  const list: ChoiceRef[] = [{ name: 'a', on: true, opener: false }, { name: 'b', on: false, opener: false }, { name: 'wide', on: false, opener: false }];
  assert.deepEqual(choicePlan(list), { names: ['b', 'wide'], sig: 'a/b/wide' });
  const many = Array.from({ length: 12 }, (_, i) => ({ name: `x${i}`, on: false, opener: false }));
  assert.equal(choicePlan(many).names.length, 8);
  assert.deepEqual(choicePlan([]).names, []);
});

test('a choice picture is named for its slide and the button, and has an id the tool accepts', () => {
  const it = plan()[0]!, c = choiceItem(it, 1, 'wide');
  assert.equal(c.base, '01-sites/02-01-sites-and-causes-choice02-wide');
  assert.equal(c.choice, 'wide');
  assert.match(c.id, /^[a-z0-9][a-z0-9_-]{0,63}$/);
  assert.notEqual(c.id, it.id);
  assert.ok(choiceItem({ ...it, id: 'x'.repeat(63) }, 8, 'z').id.length <= 64);
});

test('each button is pressed inside the held request, taken and checked in turn, then every control is put back; the page is let go once, last', async () => {
  const p = page(), taken: string[] = [];
  const out = await runFast([plan()[0]!], deps(p, taken));
  assert.deepEqual(taken, ['01-sites/02-01-sites-and-causes', '01-sites/02-01-sites-and-causes-choice01-b', '01-sites/02-01-sites-and-causes-choice02-c', '01-sites/02-01-sites-and-causes-choice03-wide']);
  assert.deepEqual(p.log, ['press b', 'press c', 'press wide', 'restore']);
  assert.deepEqual(p.state, { tab: 'a', swi: false }, 'the slide is as it arrived');
  assert.equal(p.calls.filter((c) => c.startsWith('prepare')).length, 1, 'the slide is opened once');
  assert.equal(p.calls.filter((c) => c === 'again').length, 3);
  assert.equal(p.calls.at(-1), 'release s1b0-sites');
  assert.equal(p.calls.filter((c) => c.startsWith('release')).length, 1);
  assert.equal(p.held.size, 0);
  assert.deepEqual(out.rows.map((r) => [r.status, r.choice ?? '']), [['taken', ''], ['taken', 'b'], ['taken', 'c'], ['taken', 'wide']]);
  // (the slide's own row is final before its choices: their time is not the slide's)
  assert.ok(out.rows[0]!.totalMs < out.rows[1]!.totalMs + 200);
  assert.equal(out.rows[1]!.file, '01-sites/02-01-sites-and-causes-choice01-b');
});

test('the same group on the next beat of a stop is not pressed again; a slide with no controls takes none', async () => {
  const p = page(), taken: string[] = [];
  await runFast(plan().slice(0, 2), deps(p, taken));
  assert.equal(taken.filter((b) => b.includes('choice')).length, 3, 'beat 1 pressed the group, beat 2 of the same stop did not');
  assert.equal(taken.length, 5);
  const q = page({}), none: string[] = [];
  q.hooks.list = () => [];
  const out = await runFast([plan()[2]!], deps(q, none));
  assert.deepEqual(out.rows.map((r) => r.status), ['taken']);
  assert.equal(q.calls.filter((c) => c === 'again').length, 0);
});

test('a press that opens another card is undone, named in a note, and ends the choices of the slide; no picture of it', async () => {
  const p = page({ opensCardOn: 'c' }), taken: string[] = [], notes: string[] = [];
  const out = await runFast([plan()[0]!], deps(p, taken, { note: (t) => notes.push(t) }));
  assert.deepEqual(out.rows.map((r) => [r.status, r.choice ?? '', r.code]), [['taken', '', ''], ['taken', 'b', ''], ['skipped', 'c', 'choice-opens-card']]);
  assert.equal(taken.length, 2);
  assert.match(notes[0]!, /Sites 2: pressing "c" changed which cards stand/);
  assert.deepEqual(p.state, { tab: 'a', swi: false });
  assert.equal(p.held.size, 0);
});

test('a control that left before it was pressed is skipped by name and the rest go on', async () => {
  const p = page({ goneOn: 'b' }), taken: string[] = [];
  const out = await runFast([plan()[0]!], deps(p, taken));
  assert.deepEqual(out.rows.map((r) => [r.choice ?? '', r.status, r.code]), [['', 'taken', ''], ['b', 'skipped', 'choice-gone'], ['c', 'taken', ''], ['wide', 'taken', '']]);
});

test('a request lost while pressing is a failed choice with the reason, a note says to retake it, and the page is not held after', async () => {
  const p = page({ failAfter: 1 }), taken: string[] = [], notes: string[] = [];
  const out = await runFast([plan()[0]!], deps(p, taken, { note: (t) => notes.push(t) }));
  assert.deepEqual(out.rows.map((r) => [r.choice ?? '', r.status]), [['', 'taken'], ['b', 'taken'], ['c', 'failed']]);
  assert.equal(out.rows[2]!.code, 'model-not-paused');
  assert.match(notes[0]!, /after pressing "c" FAILED \(model-not-paused\).*retake it/);
  assert.equal(p.held.size, 0);
  assert.equal(taken.length, 2, 'the slide and the first choice; nothing after the request was lost');
});

test('a picture the check refuses after a press is drawn again once, in the same state, without pressing again', async () => {
  const p = page(), taken: string[] = [];
  let refused = false;
  const verify = p.api.verify;
  p.api.verify = (tk) => { const v = verify(tk); if (!refused && p.log.includes('press b')) { refused = true; return { valid: false, reasons: ['the figure drew 1 more time(s) while it was photographed'] }; } return v; };
  const out = await runFast([plan()[0]!], deps(p, taken));
  const b = out.rows.find((r) => r.choice === 'b')!;
  assert.deepEqual([b.status, b.tries], ['taken', 2]);
  assert.equal(p.log.filter((l) => l === 'press b').length, 1);
});

test('without the choices hooks, or an api that cannot go on, the slide is taken as before and released at once', async () => {
  const p = page(), taken: string[] = [];
  const out = await runFast([plan()[0]!], deps(p, taken, { choices: undefined }));
  assert.equal(out.rows.length, 1);
  assert.deepEqual(p.calls, ['prepare s1b0-sites', 'verify r1', 'release s1b0-sites']);
  const q = page(), t2: string[] = [];
  delete (q.api as { again?: unknown }).again;
  const o2 = await runFast([plan()[0]!], deps(q, t2));
  assert.equal(o2.rows.length, 1);
  assert.equal(q.held.size, 0);
});

test('the log has a column for the button, and the warm and cold slide numbers leave the choice pictures out', async () => {
  const p = page(), taken: string[] = [];
  const out = await runFast([plan()[0]!], deps(p, taken));
  const csv = timingCsv(out.rows).trimEnd().split('\n'), col = COLUMNS.findIndex((c) => c.name === 'choice');
  assert.deepEqual(csv.slice(1).map((l) => l.split(',')[col]), ['', 'b', 'c', 'wide']);
  const wc = warmCold(out.rows, new Set());
  assert.equal(wc.warm.n, 1);
});
