// Plays the model patients' courses (src/ui/histories/courses.ts) on the vendored engine and writes what the Histories tab loads:
//   src/ui/histories/baked/<id>.generated.ts   one history: the days the chart draws, History's entries, the model's state today (a snapshot the worker restores)
//   src/ui/histories/index.generated.ts        what the menu keeps eagerly: each row, its little course, and the loaders of the baked files
// Usage: node scripts/gen-histories.mjs        (tests/histories-baked.test.ts plays the courses again and fails when these files differ: run this after a course or an engine re-sync)
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COURSES } from '../src/ui/histories/courses.ts';
import { playCourse, metaOf } from '../src/ui/histories/play.ts';
import { render } from '../src/ui/histories/render.ts';
import { pinNow, stampDerived } from './pin-derived.mjs';
import { patientRuns } from './repin-patients.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, 'src/ui/histories');
export const playHistory = (i) => playCourse(COURSES[i]);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const pin = pinNow();
  const baked = await patientRuns(import.meta.url, 'playHistory', COURSES.map((_, i) => i), 'History');
  const files = render(COURSES.map((c, i) => {
    const b = baked[i];
    if (b.id !== c.id) throw new Error(`Unexpected course ${b.id} for ${c.id}`);
    return { c, b, meta: metaOf(c, b) };
  }));
  if (pinNow() !== pin) throw new Error('Engine changed while playing the histories');
  mkdirSync(resolve(out, 'baked'), { recursive: true });
  for (const [name, text] of Object.entries(files)) { writeFileSync(resolve(out, name), text); console.log('wrote', name, text.length); }
  stampDerived('histories');
}
