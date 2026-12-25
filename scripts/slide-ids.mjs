// Adds today's slide ids to tests/fixtures/slide-ids.json, the list tests/links-v1.test.ts holds old links to. It only adds: a slide that is gone stays listed.
import { readFileSync, writeFileSync } from 'node:fs';
import { deckOrder, loadBuiltin } from '../src/decks/registry.ts';

const file = new URL('../tests/fixtures/slide-ids.json', import.meta.url);
const fx = JSON.parse(readFileSync(file, 'utf8'));
const all = new Set(fx.slides);
const before = all.size;
for (const id of deckOrder()) for (const s of /** @type {NonNullable<Awaited<ReturnType<typeof loadBuiltin>>>} */ (await loadBuiltin(id)).slides) all.add(`${id}/${s.id}`);
writeFileSync(file, `${JSON.stringify({ ...fx, slides: [...all].sort() }, null, 1)}\n`);
console.log(`${all.size - before} slide ids added`);
