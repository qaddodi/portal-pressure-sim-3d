// Records the golden layout plan of printed-notes talks (tests/notes-golden-plan.ts) into tests/fixtures/notes-golden/<id>.txt, from the node model, no browser.
// `node scripts/notes-golden.mjs` records every talk; `node scripts/notes-golden.mjs hvpg tipping` the named ones. The diff of these files is the review of a layout change.
import { mkdirSync, writeFileSync } from 'node:fs';
import { TALKS, layTalk } from '../tests/notes-model-dom.ts';
import { planOf, goldenFile } from '../tests/notes-golden-plan.ts';

const want = process.argv.slice(2);
const ids = want.length ? want : TALKS;
for (const id of ids) if (!TALKS.includes(id)) { console.error(`no talk ${id}`); process.exit(2); }
mkdirSync(new URL('../tests/fixtures/notes-golden/', import.meta.url), { recursive: true });
for (const id of ids) {
  const plan = planOf(await layTalk(id, 'letter'));
  writeFileSync(goldenFile(id), plan);
  console.log(`${id}: ${plan.split('\n').length - 1} lines`);
}
