// npm run tutorial: rebuild the tutorial (docs/tutorial.md). 1) data.mjs reads the numbers from the engine and the lists from the app into tutorial/data.json;
// 2) render.py lays both PDFs out with WeasyPrint into public/guides/; 3) tutorial/build.json records a hash of what they were made from, so
// tests/tutorial.test.ts can tell a stale PDF. Needs python3 with `pip install weasyprint fonttools brotli`.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = new URL('../../', import.meta.url);
const path = (p) => fileURLToPath(new URL(p, ROOT));
/** What the PDFs are made from: the words, the numbers and the code that draws them. */
export const SOURCES = ['tutorial/content.json', 'tutorial/data.json', 'scripts/tutorial/render.py', 'scripts/tutorial/draw.py'];

export function sourceHash() {
  const h = createHash('sha256');
  for (const f of SOURCES) h.update(f).update(readFileSync(path(f)));
  return h.digest('hex').slice(0, 16);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const run = (cmd, args) => {
    const r = spawnSync(cmd, args, { cwd: path('.'), stdio: 'inherit' });
    if (r.status !== 0) { console.error(`tutorial: ${cmd} ${args.join(' ')} failed`); process.exit(1); }
  };
  if (!process.argv.includes('--no-data')) run(process.execPath, [path('scripts/tutorial/data.mjs')]);
  run('python3', [path('scripts/tutorial/render.py')]);
  writeFileSync(path('tutorial/build.json'), `${JSON.stringify({ note: 'Written by npm run tutorial. Do not edit.', sources: sourceHash() }, null, 1)}\n`);
  console.log(`tutorial/build.json: sources ${sourceHash()}`);
}
