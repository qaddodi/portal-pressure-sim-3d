// Print notes' figures drawn once for every reader (src/ui/deck/figures/baked.ts; owner, 15 Dec 2026: "render them and save them and reuse and only change them if we actually change the
// slide views"). A figure's key is everything that makes its picture: it moves when the slide's view moves and stays when only its words change; the notes page uses a kept figure only while
// its key matches; and every talk the kept index names has every figure under its current key, so a slide view that changed without its picture being baked again fails here, by name.
// Run: node --test tests/notes-figures-baked.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { figureKey, readBaked, withPicture, PIC, type BakedIndex } from '../src/ui/deck/figures/baked.ts';
import { figureAsks } from '../src/ui/deck/figures/blocks.ts';
import { loadDeck } from '../src/ui/deck/deck-of.ts';
import type { Deck } from '../src/decks/schema.ts';

const INDEX = new URL('../public/notes-figures/index.json', import.meta.url);
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

test('a figure\'s key stays when only the slide\'s words change, and moves when its view, its patient or the engine does', async () => {
  const d = (await loadDeck('circulation'))!;
  const a = figureAsks(d)[0]!, i = d.slides.findIndex((s) => s.id === a.slide), k = figureKey(d, a);
  const words = clone(d) as Deck;
  words.slides[i]!.title = 'Another title'; words.slides[i]!.line = 'Other words'; words.slides[i]!.notes = 'Other notes';
  assert.equal(figureKey(words, a), k, 'the words are not in the picture');
  const view = clone(d) as Deck;
  const sc = view.slides[i]!.scene;
  if (sc) sc.lens = sc.lens === 'pressure' ? 'flow' : 'pressure'; else view.slides[i]!.shot = 'other' as never;
  assert.notEqual(figureKey(view, a), k, 'a changed view is a new picture');
  const patient = clone(d) as Deck;
  patient.slides[i]!.model = { ...(patient.slides[i]!.model ?? {}), changed: 1 } as never;
  assert.notEqual(figureKey(patient, a), k, 'another patient is a new picture');
  assert.notEqual(figureKey(d, a, 'another-engine'), k, 'the readings on the figure are the engine\'s');
});

test('the notes page uses a kept figure only while its key matches, with its picture put back', async () => {
  const d = (await loadDeck('circulation'))!;
  const asks = figureAsks(d), good = figureKey(d, asks[0]!);
  const index: BakedIndex = { epoch: 1, engine: 'x', talks: { [d.id]: { figures: { [asks[0]!.block]: good, ...(asks[1] ? { [asks[1].block]: 'stale' } : {}) } } } };
  const files: Record<string, string | Uint8Array> = { 'index.json': JSON.stringify(index), [`f/${good}.svg`]: `<svg><image href="${PIC}"/></svg>`, [`f/${good}.webp`]: new Uint8Array([1, 2, 3]) };
  const get = async (url: string): Promise<Response> => {
    const f = files[url.replace('https://app.test/notes-figures/', '')];
    return f === undefined ? new Response('', { status: 404 }) : new Response(f as BodyInit);
  };
  const got = await readBaked(d, asks, 'https://app.test/', get);
  assert.deepEqual([...got.keys()], [asks[0]!.block], 'only the figure whose key matches');
  assert.equal(got.get(asks[0]!.block), withPicture(`<svg><image href="${PIC}"/></svg>`, 'data:image/webp;base64,AQID'));
  assert.equal((await readBaked(d, asks, 'https://app.test/', async () => new Response('', { status: 404 }))).size, 0, 'no kept figures: every figure is drawn live');
});

test('every talk the kept index names has each of its figures under its current key, and the files are there', async () => {
  if (!existsSync(INDEX)) return;   // (nothing baked yet: every figure is drawn live)
  const index = JSON.parse(readFileSync(INDEX, 'utf8')) as BakedIndex;
  const stale: string[] = [];
  for (const [id, t] of Object.entries(index.talks)) {
    const d = await loadDeck(id);
    if (!d) { stale.push(`${id}: no such talk`); continue; }
    for (const a of figureAsks(d)) {
      const k = figureKey(d, a), have = t.figures[a.block];
      if (have !== k) stale.push(`${id} ${a.block}: ${have ? 'its slide view changed since it was baked' : 'never baked'}`);
      else if (!existsSync(new URL(`../public/notes-figures/f/${k}.webp`, import.meta.url))) stale.push(`${id} ${a.block}: its picture is missing`);
    }
  }
  assert.deepEqual(stale, [], 'bake these again: node scripts/gen-notes-figures.mjs <talks> (a headless run: the owner\'s OK first)');
});
