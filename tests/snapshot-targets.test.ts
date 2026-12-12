// What a snapshot may ask for (src/debug/snapshot/targets.ts): every refusal has its own code and nothing reaches the page unchecked.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkTarget, checkTargets, checkAny, checkAll, registeredPresets } from '../src/debug/snapshot/targets.ts';
import { SMOKE } from '../scripts/snapshot-manifest.ts';
import { SnapshotError } from '../src/debug/snapshot/types.ts';

const ok = { id: 'a', preset: 'healthy', view: 'anatomic', look: 'light', orbitDeg: 0, panel: 'none', chevrons: false };
const refused = (t: unknown, code: string, seen: ReadonlySet<string> = new Set(), presets?: string[]) =>
  assert.throws(() => checkTarget(t, seen, presets), (e: unknown) => e instanceof SnapshotError && e.code === code && e.phase === 'target', code);

test('the manifest\'s targets are accepted', () => {
  const got = checkTargets(SMOKE.entries.map((e) => e.target));
  assert.deepEqual(got, SMOKE.entries.map((e) => e.target));
  assert.ok(registeredPresets().includes('healthy'));
});

test('a copy with only the known fields comes back', () => {
  const got = checkTarget(ok);
  assert.notEqual(got, ok);
  assert.deepEqual(got, ok);
  assert.deepEqual(Object.keys(got).sort(), ['chevrons', 'id', 'look', 'orbitDeg', 'panel', 'preset', 'view']);
  got.id = 'changed';
  assert.equal(ok.id, 'a');
});

test('not an object, an unknown field and a missing field', () => {
  for (const t of [null, 'x', 4, [ok]]) refused(t, 'target-shape');
  refused({ ...ok, extra: 1 }, 'unknown-field');
  const { chevrons: _c, ...fewer } = ok;
  refused(fewer, 'missing-field');
});

test('an id is a plain lower-case file name, once per run', () => {
  for (const id of ['a/b', '../x', 'a\\b', 'Anatomy', '.hidden', '', '-a', 'a'.repeat(65), 'a b', 4, null]) refused({ ...ok, id }, 'bad-id');
  assert.equal(checkTarget({ ...ok, id: 'a_b-1' }).id, 'a_b-1');
  refused(ok, 'duplicate-id', new Set(['a']));
  assert.throws(() => checkTargets([ok, { ...ok }]), { code: 'duplicate-id' });
});

test('preset, view and look must be registered; microscopy is not in the first set', () => {
  refused({ ...ok, preset: 'nobody' }, 'unknown-preset');
  refused({ ...ok, preset: 'healthy' }, 'unknown-preset', new Set(), ['mine']);
  assert.equal(checkTarget({ ...ok, preset: 'mine' }, new Set(), ['mine']).preset, 'mine');
  refused({ ...ok, view: 'sideways' }, 'unknown-view');
  refused({ ...ok, view: 'lobule' }, 'view-not-supported');
  refused({ ...ok, view: 'sinusoid' }, 'view-not-supported');
  refused({ ...ok, look: 'neon' }, 'unknown-look');
});

test('orbit must be a finite number within a turn', () => {
  for (const orbitDeg of [Infinity, -Infinity, NaN, 361, -1e9, '90', null]) refused({ ...ok, orbitDeg }, 'bad-orbit');
  assert.equal(checkTarget({ ...ok, orbitDeg: 360 }).orbitDeg, 360);
  assert.equal(checkTarget({ ...ok, orbitDeg: -45 }).orbitDeg, -45);
});

test('combinations that make no picture are refused: a turned circuit, the Pressure pane on the circuit', () => {
  refused({ ...ok, view: 'circuit', orbitDeg: 90 }, 'bad-combination');
  refused({ ...ok, view: 'circuit', panel: 'pressure' }, 'bad-combination');
  assert.equal(checkTarget({ ...ok, panel: 'pressure', orbitDeg: 30 }).panel, 'pressure');
  refused({ ...ok, panel: 'volume' }, 'unknown-panel');
});

test('chevrons are true or false', () => {
  for (const chevrons of ['true', 1, 0, null]) refused({ ...ok, chevrons }, 'bad-chevrons');
  assert.equal(checkTarget({ ...ok, chevrons: true }).chevrons, true);
});

const slide = { kind: 'slide', id: 's', deck: 'hvpg', slide: 'wedge', beat: 'rest', hides: [], look: 'light', chevrons: false };
const micro = { kind: 'micro', id: 'm', preset: 'healthy', view: 'lobule', stain: 'gross', look: 'light', chevrons: false };
const decks = { hvpg: [{ id: 'wedge', beats: 1 }, { id: 'ppg', beats: 2 }] };
const bad = (t: unknown, code: string, d?: typeof decks) => assert.throws(() => checkAny(t, new Set(), undefined, d), (e: unknown) => e instanceof SnapshotError && e.code === code && e.phase === 'target', code);

test('a slide target and a micro target are accepted and copied; a body target does not take a kind', () => {
  assert.deepEqual(checkAny(slide, new Set(), undefined, decks), slide);
  assert.deepEqual(checkAny({ ...slide, beat: 1, slide: 'ppg', hides: ['an answer'] }, new Set(), undefined, decks), { ...slide, beat: 1, slide: 'ppg', hides: ['an answer'] });
  assert.deepEqual(checkAny(micro), micro);
  assert.throws(() => checkTarget(slide), { code: 'wrong-kind' });
  bad({ ...ok, kind: 'photo' }, 'unknown-kind');
});

test('a slide target is refused for a wrong deck, slide or beat, naming which', () => {
  bad({ ...slide, deck: 'nowhere' }, 'unknown-deck', decks);
  bad({ ...slide, slide: 'nothing' }, 'unknown-slide', decks);
  bad({ ...slide, beat: 1 }, 'bad-beat', decks);          // wedge has one beat
  bad({ ...slide, beat: -1 }, 'bad-beat');
  bad({ ...slide, beat: 1.5 }, 'bad-beat');
  bad({ ...slide, beat: 'last' }, 'bad-beat');
  bad({ ...slide, hides: ['x'] }, 'bad-hides');
  bad({ ...slide, hides: 'answer' }, 'bad-hides');
  bad({ ...slide, deck: '../x' }, 'unknown-deck');
  bad({ ...slide, id: '../x' }, 'bad-id');
  bad({ ...slide, preset: 'healthy' }, 'unknown-field');
  const { hides: _h, ...fewer } = slide;
  bad(fewer, 'missing-field');
});

test('a micro target is refused for an unknown preset, view, stain or look', () => {
  bad({ ...micro, preset: 'nobody' }, 'unknown-preset');
  bad({ ...micro, view: 'anatomic' }, 'unknown-view');
  bad({ ...micro, stain: 'blue' }, 'unknown-stain');
  bad({ ...micro, look: 'neon' }, 'unknown-look');
  bad({ ...micro, orbitDeg: 0 }, 'unknown-field');
});

test('a list of mixed targets shares one set of ids', () => {
  assert.equal(checkAll([ok, slide, micro], undefined, decks).length, 3);
  assert.throws(() => checkAll([ok, { ...slide, id: 'a' }]), { code: 'duplicate-id' });
});

test('a talk\'s title and check stops are its first and last stops, found by their kind', async () => {
  const { edgeStopOf } = await import('../src/debug/snapshot/targets.ts');
  const { stopsOf } = await import('../src/ui/deck/presenter-machine.ts');
  const { loadBuiltin, builtinDecks } = await import('../src/decks/registry.ts');
  const id = builtinDecks()[0]!.id, deck = (await loadBuiltin(id))!, stops = stopsOf(deck);
  assert.equal(edgeStopOf(stops, 'title'), 0);
  assert.equal(edgeStopOf(stops, 'check'), stops.length - 1);
  assert.equal(edgeStopOf([{ kind: 'slide' }], 'title'), -1);
  assert.equal(edgeStopOf([], 'check'), -1);
});
