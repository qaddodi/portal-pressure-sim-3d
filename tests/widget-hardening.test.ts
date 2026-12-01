// Fable's second card review, section F (recs 60 to 63) and the owner's pick 52 (1 Dec 2026).
//   60: the boundary stands round the whole card (head, picture, back) and round each reading tile; kept settings are checked when read back, an unknown one is its default; a card
//       that failed tries again by itself when the patient changes; the note is the card's own words and its head's own buttons.
//   61: one "away" for the layer and each card's gate (a talk, or the timeline chart); a card starts resting until it is seen; the Decide sweeps ask nothing while they rest; tiles are gated.
//   62: one sweep engine on a phone, three elsewhere; the two Decide cards share one snapshot.
//   63: the cards' code is read in only near Cards, never on a timer.
//   52: "First visit path", and Decide ordered by use.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import React, { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer, type ViteDevServer } from 'vite';
import { CARD_IDS, HAS_BACK, cardsOf, nameOf } from '../src/ui/widgets/catalogue-list.ts';
import { sweepEnginesFor } from '../src/ui/charts/curve/side-run.ts';

const ROOT = new URL('..', import.meta.url).pathname;
const src = (f: string) => readFileSync(join(ROOT, f), 'utf8');

async function withVite<T>(fn: (s: ViteDevServer) => Promise<T>): Promise<T> {
  const server = await createServer({ root: ROOT, configFile: false, appType: 'custom', logLevel: 'silent', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  try { return await fn(server); } finally { (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = live; await server.close(); }
}

/** Kept settings an older build could have saved: every field of every back off the choices it offers today. */
const BAD = {
  doppler: { mode: 'colour-old', invert: 'yes', sweep: 9 }, fibroscan: { organ: 'kidney' }, endoscopy: { view: 'gastric' }, lumen: { vessel: 'NO_SUCH_VESSEL' },
  stent: { stent: 'XIPS', view: 'renamed' }, scores: { bili: 7.7, inr: 2.0, creatinine: 0.8, na: 99, he: 'coma' }, whatif: { sweep: 'albumin' }, gone: { a: 1 },
};

test('rec 60: kept settings are checked on load; an unknown one falls back to its default and the good ones stand', async () => {
  await withVite(async (s) => {
    const { checkTunes } = await s.ssrLoadModule('/src/ui/widgets/kept-check.ts');
    const { DEFAULT_TUNE } = await s.ssrLoadModule('/src/ui/widgets/store.ts');
    // (the defaults are choices themselves)
    assert.deepEqual(checkTunes(DEFAULT_TUNE), DEFAULT_TUNE, 'every default is one of its back\'s choices');
    const ok = checkTunes(BAD);
    assert.deepEqual(ok.doppler, DEFAULT_TUNE.doppler);
    assert.deepEqual(ok.fibroscan, DEFAULT_TUNE.fibroscan);
    assert.deepEqual(ok.endoscopy, DEFAULT_TUNE.endoscopy);
    assert.deepEqual(ok.lumen, DEFAULT_TUNE.lumen);
    assert.deepEqual(ok.stent, DEFAULT_TUNE.stent);
    assert.deepEqual(ok.whatif, DEFAULT_TUNE.whatif);
    assert.deepEqual(ok.scores, { inr: 2.0 }, 'the one lab that is still a choice stands; the rest (a lab the back no longer offers included) are "Not given"');
    assert.equal((ok as Record<string, unknown>).gone, undefined, 'a card that no longer has a back keeps nothing');
    for (const raw of [null, 'x', [], 3]) assert.deepEqual(checkTunes(raw), {});
    const good = { fibroscan: { organ: 'spleen' }, lumen: { vessel: DEFAULT_TUNE.lumen.vessel } };
    assert.equal(checkTunes(good), good, 'settings that all stand come back as the same object');
  });
});

test('rec 60: every card and every back draws with a bad kept setting once it is checked, and a failed card tries again when the patient changes', async () => {
  await withVite(async (s) => {
    const cat = await s.ssrLoadModule('/src/ui/widgets/catalogue.tsx');
    const flip = await s.ssrLoadModule('/src/ui/widgets/Flip.tsx');
    const { useWidgets } = await s.ssrLoadModule('/src/ui/widgets/store.ts');
    const { checkTunes } = await s.ssrLoadModule('/src/ui/widgets/kept-check.ts');
    const was = useWidgets.getState().tune;
    useWidgets.setState({ tune: checkTunes(BAD) });
    try {
      for (const id of CARD_IDS) {
        const html = renderToString(createElement(cat.CardPicture, { id, square: 300 }));
        assert.doesNotMatch(html, /couldn(&#x27;|')t draw/, `${id}: its picture draws with the checked settings`);
      }
      for (const id of HAS_BACK) {
        const html = renderToString(createElement(flip.CardBack, { id }));
        assert.doesNotMatch(html, /couldn(&#x27;|')t draw/, `${id}: its back draws with the checked settings`);
      }
    } finally { useWidgets.setState({ tune: was }); }
    // (the boundary: a new patient lets the card try again; the same patient keeps the note until Try again)
    const b = new cat.CardFault({ id: CARD_IDS[0], resetKey: 'a', children: null });
    let next: unknown = null;
    b.setState = (x: unknown) => { next = x; };
    b.state = { failed: true };
    b.componentDidUpdate({ resetKey: 'a' });
    assert.equal(next, null, 'the same patient: the note stands');
    b.componentDidUpdate({ resetKey: 'b' });
    assert.deepEqual(next, { failed: false }, 'a new patient: the card tries again');
    // (the note: the card's words and its head's own buttons, not the lazy-load note's capsules)
    b.state = { failed: true };
    const note = renderToString(b.render());
    assert.match(note, /class="wg-fault"/);
    assert.match(note, /class="wg-act"[^>]*>Try again</);
    assert.doesNotMatch(note, /sh-lazyfail/);
  });
});

test('rec 60: the boundary stands round the whole card, each back and each reading tile, and round the cards\' code as a whole', () => {
  const ui = src('src/ui/widgets/WidgetsUi.tsx');
  const card = ui.slice(ui.indexOf('function WidgetCard('), ui.indexOf('function GroupTabs('));
  const at = card.indexOf('<CardFault id={id} resetKey={who}>'), head = card.indexOf('className="wg-head'), body = card.indexOf('className="wg-body"'), end = card.indexOf('</CardFault>');
  assert.ok(at > 0 && at < head && head < body && body < end, 'the card\'s boundary holds its head and its body (picture and back)');
  assert.match(src('src/ui/widgets/Flip.tsx'), /<CardFault id=\{id\}>\{body\}<\/CardFault>/, 'every back, on a widget card and a slide card, has its own boundary under the flip button');
  assert.match(src('src/ui/widgets/ReadingsUi.tsx'), /<PartFault[^>]*resetKey=\{who\}/, 'each reading tile has its own boundary');
  assert.match(src('src/ui/widgets/WidgetsLayer.tsx'), /<CardBoundary resetKey=\{who\}><Suspense/, 'the cards\' code as a whole fails alone');
});

test('rec 61: one away for the layer and every gate; a card and a row of tiles start resting until seen; the Decide sweeps ask nothing while resting', () => {
  const layer = src('src/ui/widgets/WidgetsLayer.tsx'), cat = src('src/ui/widgets/catalogue.tsx'), tiles = src('src/ui/widgets/ReadingsUi.tsx');
  assert.match(layer, /export function useCardsAway\(\)[\s\S]*?sheet === 'timeline'/, 'the timeline chart puts the cards away');
  assert.match(layer, /const away = useCardsAway\(\)/);
  assert.match(cat, /const away = useCardsAway\(\)/, 'each card\'s gate reads the same away as the layer');
  assert.doesNotMatch(cat, /useTalkOn/, 'no card asks only about talks');
  assert.match(cat, /g\.set\(away \|\| canSee\)/, 'a card starts resting until the browser says it is seen');
  assert.match(cat, /useState\(!canSee\)/);
  assert.match(tiles, /useBoxGate\(useCardsAway\(\), row\)/, 'reading tiles sit under the gate');
  const decide = src('src/ui/widgets/decide.tsx');
  assert.match(decide, /if \(resting \|\| have\) return undefined;/, 'a resting Decide card asks the engine for nothing');
});

test('rec 62: one sweep engine on a phone, three elsewhere; the two Decide cards share one snapshot', () => {
  assert.equal(sweepEnginesFor('phone-portrait'), 1);
  assert.equal(sweepEnginesFor('phone-landscape'), 1);
  assert.equal(sweepEnginesFor('desktop'), 3);
  assert.equal(sweepEnginesFor('tablet-portrait'), 3);
  const decide = src('src/ui/widgets/decide.tsx');
  assert.equal((decide.match(/engine\(\)\.request\(\{ type: 'snapshot' \}\)/g) ?? []).length, 1, 'one place asks for the snapshot');
  assert.match(decide, /if \(shared\?\.want === want\) return shared\.p;/, 'the same patient shares the one ask');
});

test('rec 63: the cards\' code is read in near Cards, never on a timer', () => {
  const layer = src('src/ui/widgets/WidgetsLayer.tsx');
  assert.doesNotMatch(layer, /clock\.after\(warmWidgets/);
  assert.match(src('src/ui/shell/TopBar.tsx'), /onPointerEnter=\{warmWidgets\}/);
  assert.match(src('src/ui/shell/ThumbBar.tsx'), /onPointerDown=\{warmWidgets\}/);
});

test('pick 52, then rec 80d: the path card is "Baveno VIII path" (it holds every live path now, the first visit one of five), and Decide ordered by use with the three "what next" cards first', () => {
  assert.equal(nameOf('path'), 'Baveno VIII path');
  assert.deepEqual(cardsOf('Decide').slice(0, 3), ['treat', 'whatif', 'path']);
  const hits: string[] = [];
  const walk = (d: string) => {
    for (const n of readdirSync(join(ROOT, d))) {
      const f = join(d, n);
      if (statSync(join(ROOT, f)).isDirectory()) walk(f);
      else if (/\.(tsx?|jsx?|json|py|css|html)$/.test(n) && readFileSync(join(ROOT, f), 'utf8').includes('Algorithm path')) hits.push(f);
    }
  };
  for (const d of ['src', 'tutorial', 'scripts']) walk(d);
  assert.deepEqual(hits, [], 'the old name shows nowhere');
});
