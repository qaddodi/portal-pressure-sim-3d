// Old links keep working (production review 21 Nov, P1-8): testers and lecture slides hold links from the beta. tests/fixtures/links-v1.json froze every talk (id and slide count) and one share
// link per patient on 21 Nov 2026. A later build must open the same talk (by the id or by an alias in deck-of.ts), have at least as many slides, and read each patient's link back to that patient.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { builtinDecks, lazyDecks } from '../src/decks/registry.ts';
import { knownTalk, talkId } from '../src/ui/deck/deck-of.ts';
import { parseDeepLink } from '../src/ui/shell/deep-link.ts';
import { readShare } from '../src/ui/shell/share.ts';
import { UI } from '../src/ui/strings.generated.ts';
import { MOVED_SLIDES, REMOVED_SLIDES } from './retired-talks.ts';
import { movedLink, MOVED_SLIDE_LINKS } from '../src/ui/deck/moved-slides.ts';
import { deckOrder, loadBuiltin } from '../src/decks/registry.ts';
/** Slides Mohammad took out of a talk on purpose (2 Dec 2026): a link past the new end opens the talk's last slide (the stepper clamps), which he chose. */
const removed = (id: string): number => [...Object.keys(REMOVED_SLIDES), ...Object.keys(MOVED_SLIDES)].filter((k) => k.startsWith(`${id}/`)).length;

const fx = JSON.parse(readFileSync(new URL('./fixtures/links-v1.json', import.meta.url), 'utf8')) as { talks: { id: string; slides: number }[]; presets: { id: string; code: string }[] };
const slidesNow = (id: string): number => { const d = [...builtinDecks()].find((x) => x.id === id); if (d) return (d as { stops?: unknown[]; slides?: unknown[] }).stops?.length ?? (d as { slides?: unknown[] }).slides?.length ?? 0; return lazyDecks().find((x) => x.id === id)?.slides ?? 0; };

test('every talk of the beta still opens by its id, with at least its slides', () => {
  assert.ok(fx.talks.length >= 40);
  for (const t of fx.talks) {
    assert.ok(knownTalk(t.id), `the talk "${t.id}" no longer opens: rename it only with an alias in src/ui/deck/deck-of.ts DECK_ALIAS`);
    const now = slidesNow(talkId(t.id));
    assert.ok(now + removed(talkId(t.id)) >= t.slides, `"${t.id}" had ${t.slides} slides in the beta, now ${now}: a link to its last slide would open elsewhere`);
  }
});

test('a talk link names the talk and the slide as it always did', () => {
  for (const t of fx.talks) {
    assert.deepEqual(parseDeepLink(`?script=${t.id}&slide=1`).script, { id: t.id, slide: 0 });
    assert.deepEqual(parseDeepLink(`?script=${t.id}&slide=${t.slides}`).script, { id: t.id, slide: t.slides - 1 });
  }
});

test('every patient link of the beta still reads back to that patient', () => {
  const ids: string[] = UI.presets.map((p) => p.id);
  assert.equal(fx.presets.length, 20);
  for (const p of fx.presets) {
    assert.ok(ids.includes(p.id), `the patient "${p.id}" was renamed or removed: its old links would open the healthy patient`);
    const s = readShare(`#s=${p.code}`, ids);
    assert.ok(s, `the link of "${p.id}" can no longer be read`);
    assert.equal(s.preset, p.id);
    assert.equal(s.missing, undefined);
    assert.equal(s.view, 'anatomic');
  }
});

const published = JSON.parse(readFileSync(new URL('./fixtures/slide-ids.json', import.meta.url), 'utf8')) as { slides: string[] };
const slideSets = async (): Promise<Map<string, Set<string>>> => new Map(await Promise.all(deckOrder().map(async (id) => [id, new Set((await loadBuiltin(id))!.slides.map((s) => s.id))] as const)));
const base = (k: string): string => k.replace(/-\d+$/, '');

test('every slide a link could name still opens the slide that teaches it', async () => {
  const now = await slideSets(), has = (d: string, s: string): boolean => !!now.get(d)?.has(s) || !!now.get(d)?.has(base(s));
  const lost = published.slides.filter((key) => {
    const [d, s] = key.split('/') as [string, string], to = movedLink({ id: d, slideId: s });
    return !has(to.id, to.slideId);
  });
  assert.deepEqual(lost, [], 'these slides are gone: name where each is taught now in src/ui/deck/moved-slides.ts');
  for (const [from, to] of Object.entries(MOVED_SLIDE_LINKS)) {
    const [d, s] = to.split('/') as [string, string];
    assert.ok(now.get(d)?.has(s), `${from} points at ${to}, which is not a slide`);
    const [fd, fs] = from.split('/') as [string, string];
    assert.ok(!now.get(fd)?.has(fs), `${from} is still a slide of its talk, so a link to it must not be moved`);
  }
});

test('every slide id of today is in the list old links are held to', async () => {
  const known = new Set(published.slides);
  const missing = [...await slideSets()].flatMap(([d, ids]) => [...ids].map((s) => `${d}/${s}`)).filter((k) => !known.has(k));
  assert.deepEqual(missing, [], 'run `node scripts/slide-ids.mjs`');
});

test('a link written as ?script=&at= opens that slide, and a moved one follows it', () => {
  assert.deepEqual(parseDeepLink('?script=ascites&at=lymph').script, { id: 'ascites', slide: 0, slideId: 'lymph' });
  assert.deepEqual(parseDeepLink('?script=ascites&slide=4&slideId=balance').script, { id: 'ascites', slide: 3, slideId: 'balance' });
  assert.deepEqual(movedLink(parseDeepLink('?script=ascites&at=path-hold').script!), { id: 'carvedilol', slide: 0, slideId: 'ascites-2' });
  assert.deepEqual(movedLink({ id: 'two-inflows', slideId: 'path-pvtgrid-2' }), { id: 'two-inflows', slideId: 'clot' });
  assert.deepEqual(movedLink({ id: 'ascites' }), { id: 'ascites' });
});
