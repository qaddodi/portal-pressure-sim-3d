// Everything the engine pin feeds is made again by one command (npm run repin) and says which engine it was made from (scripts/pin-derived.mjs).
// This is the fast guard (no engine run, no browser): it fails the moment the pin moves and some family was not made again, and when a generator exists that nobody decided about.
// Why (recs.md section 1 cause A, 13 Dec 2026): recorded numbers went stale after pin moves on 7, 9 and 12 Dec because the only reminder was five lines printed by the sync.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { DERIVED, NOT_PIN_DERIVED, LEDGER, pinNow, stampOf, staleEntries } from '../scripts/pin-derived.mjs';
import { patientRuns } from '../scripts/repin-patients.mjs';

test('parallel generation keeps input order across batches and rejects an incomplete patient set', async () => {
  const jobs = ['b', 'a', 'four', 'two', 'b', 'long', 'one'];
  assert.deepEqual(await patientRuns('node:path', 'basename', jobs.map((id) => 'cases/' + id), 'test'), jobs);
  assert.deepEqual(await patientRuns('node:path', 'basename', [], 'test'), []);
  await assert.rejects(patientRuns('node:path', 'basename', ['ok', null], 'test'), { code: 'ERR_INVALID_ARG_TYPE' });
});

const text = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('every family the pin feeds was made at the pinned engine (npm run repin)', () => {
  const pin = pinNow();
  assert.match(pin, /^[0-9a-f]{40}$/);
  const stale = staleEntries(pin).map((d) => `${d.id} (made at ${stampOf(d)?.slice(0, 8) ?? 'no stamp'}): ${d.label}`);
  assert.deepEqual(stale, [], `the engine is ${pin.slice(0, 8)} and these were made at another: run \`npm run repin\` (it makes only what is stale; \`npm run repin -- --check\` lists them), read the diff, commit it with the pin move`);
});

test('the ledger names only families that exist, and no stamp is anything but a full commit', () => {
  const { note, ...stamps } = JSON.parse(text(LEDGER)) as Record<string, string>;
  assert.ok(note, 'the ledger says who writes it');
  const ids = new Set(DERIVED.map((d) => d.id));
  for (const [id, commit] of Object.entries(stamps)) {
    assert.ok(ids.has(id), `${LEDGER} stamps ${id}, which is not a family in scripts/pin-derived.mjs`);
    assert.match(commit, /^[0-9a-f]{40}$/, `${id}'s stamp`);
  }
  for (const d of DERIVED.filter((x) => !x.stamp)) assert.ok(d.id in stamps, `${d.id} has no stamp in ${LEDGER}: its generator never ran to the end`);
});

test('every generator is decided about: it makes a family the pin feeds, or says why a pin move leaves its output alone', () => {
  const scripts = readdirSync(new URL('../scripts/', import.meta.url)).filter((f) => /^gen-.*\.mjs$/.test(f));
  const run = new Set(DERIVED.map((d) => d.command[0]!.replace(/^scripts\//, '')));
  // (gen-engine-departures.mjs runs the four -3d generators itself; they are listed as not separate families)
  for (const s of scripts) assert.ok(run.has(s) || s in NOT_PIN_DERIVED, `scripts/${s} is in neither DERIVED nor NOT_PIN_DERIVED (scripts/pin-derived.mjs): does a pin move make its output stale? If yes it is a family and stamps itself; if no, say why`);
  for (const s of Object.keys(NOT_PIN_DERIVED)) assert.ok(scripts.includes(s), `NOT_PIN_DERIVED lists ${s}, which is no longer a script: delete the line`);
  for (const d of DERIVED) assert.ok(existsSync(new URL(`../${d.command[0]}`, import.meta.url)), `${d.id}: ${d.command[0]} does not exist`);
});

test('a ledger family stamps itself from its own generator, so a generator run alone is stamped too', () => {
  for (const d of DERIVED.filter((x) => !x.stamp)) {
    assert.ok(text(d.command[0]!).includes(`stampDerived('${d.id}')`), `${d.command[0]} never calls stampDerived('${d.id}')`);
  }
  // (the two that keep their own stamp write it in their own file)
  assert.ok(text('scripts/gen-engine-departures.mjs').includes('departures-pin.json'));
  assert.ok(text('scripts/tutorial/data.mjs').includes('engine: pin'));
});

test('the sync points at repin, and repin is a package script', () => {
  assert.match(text('package.json'), /"repin": "node scripts\/repin\.mjs"/);
  const sync = text('scripts/sync-engine.mjs');
  assert.ok(sync.includes('npm run repin'), 'sync-engine.mjs tells whoever ran it to run npm run repin');
  assert.ok(!sync.includes('then: node scripts/gen-'), 'the sync no longer prints a list of generators to remember');
});
