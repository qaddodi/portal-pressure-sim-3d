// Two test files that find the baked charts stale must not both bake (notes-recorded timed out inside the helper in a 25-file batch, 13 Dec). Three processes take the lock: one works at a time,
// the others see its result and do no work of their own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, existsSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const lib = new URL('./bake-lock.ts', import.meta.url).pathname;
const child = (dir: string, out: string, mark: string): Promise<number | null> => new Promise((ok) => {
  const code = `import { withBakeLock } from ${JSON.stringify(lib)}; import { appendFileSync, existsSync } from 'node:fs';
    withBakeLock(${JSON.stringify(dir)}, () => existsSync(${JSON.stringify(mark)}), () => { appendFileSync(${JSON.stringify(out)}, 'in\\n'); Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 400); appendFileSync(${JSON.stringify(mark)}, ''); appendFileSync(${JSON.stringify(out)}, 'out\\n'); }, { pollMs: 50 });`;
  spawn(process.execPath, ['--input-type=module', '-e', code], { stdio: 'inherit' }).on('exit', ok);
});

test('processes that find the work undone take the lock one at a time, and the others find it done', async () => {
  const d = mkdtempSync(join(tmpdir(), 'bake-lock-')), out = join(d, 'log'), mark = join(d, 'done'), lock = join(d, 'lock');
  try {
    const codes = await Promise.all([child(lock, out, mark), child(lock, out, mark), child(lock, out, mark)]);
    assert.deepEqual(codes, [0, 0, 0]);
    assert.equal(readFileSync(out, 'utf8'), 'in\nout\n', 'one process worked, whole, and the other two did not');
    assert.equal(existsSync(lock), false, 'the lock is let go');
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('a lock whose process is gone is taken over', async () => {
  const d = mkdtempSync(join(tmpdir(), 'bake-lock-')), out = join(d, 'log'), mark = join(d, 'done'), lock = join(d, 'lock');
  try {
    mkdirSync(lock); writeFileSync(join(lock, 'pid'), '2147483646');
    assert.equal(await child(lock, out, mark), 0);
    assert.equal(readFileSync(out, 'utf8'), 'in\nout\n');
  } finally { rmSync(d, { recursive: true, force: true }); }
});
