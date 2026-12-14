// Printed notes names (14 Dec): under the HVPG catheter the app names nothing, and the paper may; the flag is off unless a notes walk sets it. The four-patient lobule slide asks for the central vein's reading.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { notesNames, routeNotes } from '../src/scene/labels/notes-names.ts';
import { loadAgDeck } from '../src/decks/ag/index.ts';
import type { CopiedDeck } from '../src/decks/hp/types.ts';
import { figurePlan } from '../src/ui/deck/figure-plan.ts';
import { figureCalls } from '../src/ui/deck/figure-calls.ts';

test('the notes-only names flag stands off, so the app keeps its quiet rule under the catheter', () => {
  assert.equal(notesNames.on, false);
});

test('the four-patient lobule slide reads the portal venule, the sinusoids and the central vein', async () => {
  const deck = (await loadAgDeck('ascites')) as unknown as CopiedDeck;
  const s = deck.slides.find((x) => x.id === 'where')!;
  assert.deepEqual(figurePlan(s).reads, ['triad', 'sin', 'cv']);
  assert.ok(figureCalls(figurePlan(s)).reads.includes('cv'), 'the scene is asked for the central vein reading');
});

test('the route\'s extra names stand on paper only: the notes walk on and the slide the catheter\'s route', () => {
  assert.equal(routeNotes('route'), false, 'the app never gets them');
  notesNames.on = true;
  try {
    assert.equal(routeNotes('route'), true);
    assert.equal(routeNotes('free'), false, 'the free slide keeps its own names');
    assert.equal(routeNotes(null), false);
    assert.ok(notesNames.route.includes('SVC'));
    assert.match(notesNames.rename.RHV ?? '', /^Catheter tip/);
  } finally { notesNames.on = false; }
});

test('while the notes walk is on, every caption a view paints through the shared ride (the Circuit, the Lobule, the Sinusoid) carries the point it names from its box\'s corner, and only then', async () => {
  const { paintCaption } = await import('../src/scene/labels/ride.ts');
  const attrs = new Map<string, string>();
  const root = { style: {} as Record<string, string>, setAttribute: (k: string, v: string) => attrs.set(k, v), removeAttribute: (k: string) => attrs.delete(k), hasAttribute: (k: string) => attrs.has(k) };
  const parts = { root: root as unknown as HTMLElement, lead: null, ring: null, tx: '', ringTx: '' };
  const p = { dx: 14, dy: -30, w: 120, h: 18, leader: true } as unknown as Parameters<typeof paintCaption>[1]['p'];
  const draw = { id: 'cv', ghost: false, ax: 400, ay: 300, bx: 414, by: 270, p, alpha: 1 };
  paintCaption(parts, draw);
  assert.equal(attrs.get('data-anchor'), undefined, 'the app\'s own captions carry nothing for the paper');
  notesNames.on = true;
  try {
    paintCaption(parts, draw);
    assert.equal(attrs.get('data-anchor'), '-14 30', 'the dot, from the box\'s top-left corner');
    // (turned, the box is the turned one: the same corner)
    paintCaption(parts, { ...draw, bx: 380, by: 200 }, true);
    assert.equal(attrs.get('data-anchor'), '20 100');
    // (the picture a name is leaving is not the name)
    paintCaption(parts, { ...draw, ghost: true, bx: 0, by: 0 });
    assert.equal(attrs.get('data-anchor'), '20 100');
  } finally { notesNames.on = false; }
  paintCaption(parts, draw);
  assert.equal(attrs.get('data-anchor'), undefined, 'taken off when the walk ends');
});
