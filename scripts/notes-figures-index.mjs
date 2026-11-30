#!/usr/bin/env node
// Writes src/ui/deck/notes-figures.generated.ts from the pictures on disk (public/notes/<deck>/<slide id>.webp), in each talk's slide order, so the notes page
// asks only for pictures that exist. Run by scripts/capture-notes-figures.mjs at the end of a capture; safe to run by hand (no browser).
import { existsSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const list = JSON.parse(execFileSync(process.execPath, ['scripts/notes-figure-list.ts'], { encoding: 'utf8' }));
const rows = [];
for (const d of [...list].sort((a, b) => a.id.localeCompare(b.id))) {
  const have = d.slides.map((s) => s.id).filter((s) => existsSync(`public/notes/${d.id}/${s}.webp`));
  // (a talk is listed only once every slide has its picture: a capture cut short leaves no half talk on paper)
  if (have.length === d.slides.length) rows.push(`  ${JSON.stringify(d.id)}: [${have.map((s) => JSON.stringify(s)).join(', ')}],`);
}
writeFileSync('src/ui/deck/notes-figures.generated.ts', `// Written by scripts/notes-figures-index.mjs: the slides that have a picture in public/notes/<deck>/<slide id>.webp. Do not edit by hand.
export const NOTES_FIGURES: Readonly<Record<string, readonly string[]>> = {
${rows.join('\n')}
};
`);
console.log(`${rows.length} talk(s) with every picture`);
