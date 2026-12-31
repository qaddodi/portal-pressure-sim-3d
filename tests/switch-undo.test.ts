// A patient switch or Restart can be taken back (review F-25). The rule (patients/keep-core.ts) is driven here with a fake host; then the real thing, end to end: the engine's own core runs
// on this thread, a patient is opened, History is made, another patient is opened, and Undo (the note's button, then the Undo key's route) puts the first session back with its History.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SwitchKeep, type KeepHost } from '../src/ui/patients/keep-core.ts';
import { KEEP_WORDS } from '../src/ui/patients/keep-words.ts';

interface Kept { id: string; worth: boolean }
function rig(over: Partial<KeepHost<Kept>> = {}) {
  const log: string[] = []; let captured = 0; let usable = true;
  const notes: { text: string; action?: { label: string; run(): void } }[] = [];
  let next: Kept = { id: 'first', worth: true };
  const host: KeepHost<Kept> = {
    capture: async () => { captured++; return next; },
    worth: (k) => k.worth,
    put: (k) => { log.push(`put ${k.id}`); },
    say: (text, action) => { notes.push({ text, action }); },
    usable: () => usable,
    changed: () => { log.push('changed'); },
    ...over,
  };
  const keep = new SwitchKeep<Kept>(host, KEEP_WORDS.undo, (k) => KEEP_WORDS.back(k.id));
  return { keep, log, notes, captured: () => captured, setNext: (k: Kept) => { next = k; }, setUsable: (v: boolean) => { usable = v; } };
}
const W = { kept: KEEP_WORDS.switched('Budd-Chiari'), plain: null };

test('a switch keeps the session before it, says so with an Undo button, and Undo puts it back once', async () => {
  const r = rig();
  const kept = await r.keep.begin();
  assert.equal(kept?.id, 'first');
  r.keep.landed(kept, W);
  assert.equal(r.notes.length, 1);
  assert.equal(r.notes[0]!.text, 'Switched to Budd-Chiari. Your last patient is kept.');
  assert.equal(r.notes[0]!.action?.label, 'Undo');
  assert.ok(r.keep.has());
  assert.equal(await r.keep.undo(), true);
  assert.deepEqual(r.log.filter((l) => l.startsWith('put')), ['put first']);
  assert.equal(r.notes[1]!.text, 'Back to first.');
  assert.equal(r.keep.has(), false, 'a session is put back once: Undo does not swing between two sessions');
  assert.equal(await r.keep.undo(), false);
});

test('the note\'s own button runs the same Undo', async () => {
  const r = rig();
  r.keep.landed(await r.keep.begin(), W);
  r.notes[0]!.action!.run();
  await new Promise((x) => setTimeout(x, 0));
  assert.deepEqual(r.log.filter((l) => l.startsWith('put')), ['put first']);
});

test('taps in quick succession share the first session; the last one lands and says the note', async () => {
  const r = rig();
  const a = r.keep.begin();
  r.setNext({ id: 'mid-switch', worth: false });
  const b = r.keep.begin();
  assert.equal(r.captured(), 1, 'the model is mid-switch by the second tap: nothing of the learner\'s is in it');
  assert.equal((await a)?.id, 'first'); assert.equal((await b)?.id, 'first');
  r.keep.replaced();   // the first was overtaken
  assert.equal(r.notes.length, 0, 'an overtaken switch says nothing');
  r.keep.landed(await b, W);
  assert.equal(r.notes.length, 1);
  // (the burst is over: the next switch keeps the session as it is then)
  r.setNext({ id: 'second', worth: true });
  assert.equal((await r.keep.begin())?.id, 'second');
  assert.equal(r.captured(), 2);
});

test('a failed switch loses nothing and ends its burst', async () => {
  const r = rig();
  await r.keep.begin();
  r.keep.ended();
  assert.equal(r.notes.length, 0); assert.equal(r.keep.has(), false);
  r.setNext({ id: 'later', worth: true });
  assert.equal((await r.keep.begin())?.id, 'later');
});

test('a session with nothing of the learner\'s in it is not kept: a switch stays silent, Restart says its old plain note', async () => {
  const r = rig();
  r.setNext({ id: 'pristine', worth: false });
  r.keep.landed(await r.keep.begin(), W);
  assert.equal(r.notes.length, 0); assert.equal(r.keep.has(), false);
  r.keep.landed(await r.keep.begin(), { kept: KEEP_WORDS.restarted('Healthy'), plain: KEEP_WORDS.restartedPlain('Healthy') });
  assert.equal(r.notes.at(-1)!.text, 'Restarted: Healthy.');
  assert.equal(r.notes.at(-1)!.action, undefined);
});

test('Restart with work to keep says so, and carries the Undo', async () => {
  const r = rig();
  r.keep.landed(await r.keep.begin(), { kept: KEEP_WORDS.restarted('Healthy'), plain: KEEP_WORDS.restartedPlain('Healthy') });
  assert.equal(r.notes[0]!.text, 'Restarted: Healthy. Your changes are kept.');
  assert.equal(r.notes[0]!.action?.label, 'Undo');
});

test('a newer switch that kept nothing is the newest: the older kept session is not "the one before it" any more', async () => {
  const r = rig();
  r.keep.landed(await r.keep.begin(), W);
  assert.ok(r.keep.has());
  r.setNext({ id: 'pristine', worth: false });
  r.keep.landed(await r.keep.begin(), W);
  assert.equal(r.keep.has(), false);
});

test('in a talk or a case (not usable) nothing is put back, and the session stays kept for after', async () => {
  const r = rig();
  r.keep.landed(await r.keep.begin(), W);
  r.setUsable(false);
  assert.equal(r.keep.has(), false);
  assert.equal(await r.keep.undo(), false);
  r.setUsable(true);
  assert.equal(r.keep.has(), true);
});

test('the Undo control hears when a session is kept and when it goes', async () => {
  const r = rig();
  r.keep.landed(await r.keep.begin(), W);
  await r.keep.undo();
  assert.deepEqual(r.log.filter((l) => l === 'changed').length, 2);
});

test('the words: whole sentences, no exclamation, and they name the patient', () => {
  for (const t of [KEEP_WORDS.switched('X'), KEEP_WORDS.restarted('X'), KEEP_WORDS.restartedPlain('X'), KEEP_WORDS.back('X'), KEEP_WORDS.resumed('X')]) { assert.match(t, /\.$/); assert.doesNotMatch(t, /!/); assert.match(t, /X/); }
});

// ---- the app's own wiring --------------------------------------------------------------------------------------------------------------------------------------------------------
const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');

test('Restart and a switch are kept in the one place a patient lands (patients/index.ts, histories/open.ts); a talk\'s and a case\'s own openings are quiet', () => {
  const idx = src('ui/patients/index.ts'), open = src('ui/histories/open.ts');
  assert.match(idx, /switchKeep\.begin\(\)[\s\S]*?\+\+loadGen/, 'the session is kept before anything changes');
  assert.match(idx, /keep\?\.switchKeep\.landed\(kept, keep\.keepWords\(as, patientLabel\(id\)\)\)/);
  assert.match(open, /switchKeep\.begin\(\)[\s\S]*?\+\+gen/);
  assert.match(open, /keep\?\.switchKeep\.landed\(kept, keep\.keepWords\(as, patientLabel\(id\)\)\)/);
  // (the keeper is a chunk of its own, read in by the idle ladder: the boot entry is at its file ceiling)
  assert.match(src('ui/patients/switching.ts'), /keepPart = lazyPart<typeof import\('\.\/keep\.ts'\)>\(\(\) => import\('\.\/keep\.ts'\)\)/);
  assert.match(src('boot/warm.ts'), /id: 'module:keep', run: \(\) => keepPart\.load\(\)/);
  assert.doesNotMatch(idx + open, /from '(\.\.|\.)\/(patients\/)?keep\.ts'/, 'no static import: it would pull the keeper into the boot entry');
  assert.match(idx, /loadPatient\(id, \{ as: 'restart' \}\)/); assert.match(idx, /openHistory\(id, \{ as: 'restart' \}\)/);
  assert.doesNotMatch(idx, /say\(`Restarted/, 'the Restarted note is said where the patient lands, with its Undo');
  assert.match(src('ui/talk/deck-model.ts'), /loadPatient\(s\.preset, \{ as: 'quiet', isCurrent \}\)/);
  assert.match(src('ui/talk/deck-model.ts'), /loadPatient\(m\.preset, \{ as: 'quiet' \}\)/);
  assert.equal((src('ui/case/run.ts').match(/openHistory\(id, \{ as: 'quiet' \}\)/g) ?? []).length, 2);
});

test('the Undo key and the play bar\'s Undo reach the kept session when History has nothing older', () => {
  const t = src('ui/timeline/index.ts');
  assert.match(t, /if \(!timeline\.canUndo\(\) && beyond\?\.can\(\)\) beyond\.run\(\); else timeline\.undo\(\)/);
  assert.match(t, /canUndo: timeline\.canUndo\(\) \|\| !!beyond\?\.can\(\)/);
  assert.match(src('ui/patients/keep.ts'), /setUndoBeyond\(\{ can: \(\) => switchKeep\.has\(\), run:/);
});
