#!/usr/bin/env node
// Makes src/ui/validation/ledger.json from the engine's ledger at the pinned commit: its numbers and verdicts, our plain names.
//   node scripts/gen-validation.mjs [--engine <dir>]     (npm run repin runs it)
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pinNow, stampDerived } from './pin-derived.mjs';
import { buildLedger } from './validation-words.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const i = process.argv.indexOf('--engine');
const engineDir = resolve(root, i >= 0 ? process.argv[i + 1] : '../hales-engine');
const commit = pinNow();
const read = (f) => JSON.parse(execFileSync('git', ['-C', engineDir, 'show', `${commit}:validation/${f}`], { encoding: 'utf8', maxBuffer: 64 << 20 }));

const ledger = buildLedger({
  observations: read('observations.json').rows, status: read('status.json'), sources: read('sources.json').sources,
  directions: read('directions.json'), concessions: read('concessions.json').concessions,
});
const out = resolve(root, 'src/ui/validation/ledger.json');
mkdirSync(dirname(out), { recursive: true });
// (one row a line, so a pin move's diff reads row by row)
const lines = (a) => `[\n${a.map((x) => JSON.stringify(x)).join(',\n')}\n]`;
writeFileSync(out, `{\n"rows": ${lines(ledger.rows)},\n"checks": ${lines(ledger.checks)},\n"matrix": {"total": ${ledger.matrix.total}, `
  + `"ok": ${ledger.matrix.ok}, "unjudged": ${ledger.matrix.unjudged}, "misses": ${lines(ledger.matrix.misses)}}\n}\n`);
stampDerived('validation');
console.log(`validation ledger at ${commit.slice(0, 8)}: ${ledger.rows.length} study rows, ${ledger.checks.length} direction checks, ${ledger.matrix.total} matrix cells`);
