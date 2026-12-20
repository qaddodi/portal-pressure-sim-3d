// Records each talk's holes on real Letter pages (notes-proof renders, rule 2) into tests/fixtures/notes-real-blank.json, stamped with its golden plan (docs/notes-layout-handoff.md).
// node scripts/notes-real-blank.mjs <report.json>... [--set-ceilings]  (--set-ceilings writes tests/notes-hole-ceiling.json from what was measured; frozen, only down).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const args = process.argv.slice(2), setCeilings = args.includes('--set-ceilings'), files = args.filter((a) => !a.startsWith('--'));
if (!files.length) { console.error('usage: node scripts/notes-real-blank.mjs <report.json>... [--set-ceilings]'); process.exit(2); }
const at = (p) => new URL(`../${p}`, import.meta.url);
const fixture = existsSync(at('tests/fixtures/notes-real-blank.json')) ? JSON.parse(readFileSync(at('tests/fixtures/notes-real-blank.json'), 'utf8')) : { talks: {} };
const hash = (text) => createHash('sha1').update(text).digest('hex').slice(0, 12);
const kindOf = (h) => (h.balance ? 'balance' : h.cover ? 'cover' : 'hole');
const bad = [];
for (const f of files) {
  const run = JSON.parse(readFileSync(f, 'utf8'));
  for (const [id, t] of Object.entries(run.talks)) {
    const letter = t.devices?.letter, golden = at(`tests/fixtures/notes-golden/${id}.txt`);
    if (!letter || letter.error || !letter.sheets?.length) { bad.push(`${id}: no Letter render (${letter?.error ?? 'none'})`); continue; }
    if (t.capture?.misses?.length || t.capture?.error) { bad.push(`${id}: ${t.capture.misses?.length ?? 0} figures not drawn ${t.capture.error ?? ''}; the pages are not the printed ones`); continue; }
    if (!existsSync(golden)) { bad.push(`${id}: no golden plan (node scripts/notes-golden.mjs ${id})`); continue; }
    const holes = letter.sheets.flatMap((s, i) => (s.holes ?? []).map((h) => ({ page: i + 1, x: h.x0, y: h.y0, w: h.w, h: h.h, kind: kindOf(h) })));
    const real = holes.filter((h) => h.kind === 'hole');
    fixture.talks[id] = { plan: hash(readFileSync(golden, 'utf8')), pages: letter.sheets.length, commit: run.commit,
      holes: real.length, largestMm2: Math.round(Math.max(0, ...real.map((h) => h.w * h.h))), list: holes };
  }
}
const ordered = Object.fromEntries(Object.entries(fixture.talks).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(at('tests/fixtures/notes-real-blank.json'), `${JSON.stringify({
  _note: 'What the printed notes really leave blank, per talk, on Letter: the largest empty rectangles of every page, measured in a browser (scripts/notes-proof.mjs, scripts/notes-real-blank.mjs). `plan` is the fingerprint of the talk\'s golden layout plan when it was measured; kind hole counts, balance (the last page\'s unbalanced end) and cover (the opening band\'s own design) do not.',
  talks: ordered }, null, 1)}\n`);
console.log(`recorded ${files.length} report(s): ${Object.keys(ordered).length} talks in the fixture`);
if (setCeilings) {
  const ceil = Object.fromEntries(Object.entries(ordered).map(([id, t]) => [id, { holes: t.holes, largestMm2: t.largestMm2 }]));
  writeFileSync(at('tests/notes-hole-ceiling.json'), `${JSON.stringify({
    _note: 'The hard blank gate on real pages (owner, 16 Dec 2026: "do I have to repeat the same comments over and over again?"; reviewed 19 Dec, J-1). Per talk on Letter: how many holes (a rectangle of paper 45 x 13.2 mm, three body lines, measured on the real render) its pages may hold, and the largest one, mm2. A ceiling only goes DOWN (scripts/frozen.mjs); a talk not listed has 0. When a change brings a talk under its ceiling, lower the number in the same push. The aim is every number 0.',
    talks: ceil }, null, 1)}\n`);
  console.log('ceilings written to tests/notes-hole-ceiling.json');
}
for (const b of bad) console.log(`NOT RECORDED ${b}`);
process.exit(bad.length ? 1 : 0);
