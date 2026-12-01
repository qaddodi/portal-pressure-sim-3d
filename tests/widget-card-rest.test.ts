// Fable recs 20 and 21 (owner's yes, 1 Dec 2026): each widget card fails alone, and a live card draws only while it is seen.
//   20: CardPicture (widgets/catalogue.tsx) stands every card's picture in its own boundary: a picture that throws leaves its card standing with "This card couldn't draw." and Try again
//       (and Remove when pinned); the other cards, the gallery and the app go on.
//   21: cards/CardBoundary.tsx holds the one gate (its rest part). A card rests while a talk is on, off screen, with its back up, or as the gallery's twin of a pinned card; every live part a widget card can mount
//       (anything that takes the model's frames or holds the clock steady) reads the gate, so a resting card takes no frames and holds no clock. With no card round it the gate is awake,
//       so the Tests card and the slides draw as they always did.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve, relative } from 'node:path';
import React, { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';

const ROOT = new URL('..', import.meta.url).pathname;

// (node cannot import .tsx: the gate is read in through Vite, once for the file)
async function gateModule() {
  const server = await createServer({ root: ROOT, configFile: false, appType: 'custom', logLevel: 'silent', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  try { return await server.ssrLoadModule('/src/ui/cards/CardBoundary.tsx'); } finally { await server.close(); }
}

test('a card rests for each reason alone, and draws only when none holds', async () => {
  const { restOf } = await gateModule();
  const base = { away: false, seen: true, back: false, twin: false };
  assert.equal(restOf(base), false, 'seen, face up, no talk, not a twin: it draws');
  for (const k of ['away', 'back', 'twin'] as const) assert.equal(restOf({ ...base, [k]: true }), true, k);
  assert.equal(restOf({ ...base, seen: false }), true, 'off screen');
});

test('the gate tells its parts once per change, and a part with no card round it never rests', async () => {
  const { AWAKE, RestGate } = await gateModule();
  const g = new RestGate();
  let n = 0;
  const off = g.listen(() => { n++; });
  g.set(false); assert.equal(n, 0, 'no change, no call');
  g.set(true); assert.equal(g.resting, true); assert.equal(n, 1);
  g.set(true); assert.equal(n, 1);
  g.set(false); assert.equal(n, 2);
  off(); g.set(true); assert.equal(n, 2, 'off stops it');
  assert.equal(AWAKE.resting, false);
});

/** Every source file a widget card can reach (static and lazy imports), from the catalogue. */
function reach(): Set<string> {
  const seen = new Set<string>(), q = [resolve(ROOT, 'src/ui/widgets/catalogue.tsx')];
  while (q.length) {
    const f = q.pop()!;
    if (seen.has(f)) continue;
    seen.add(f);
    for (const m of readFileSync(f, 'utf8').matchAll(/(?:from\s+|import\()\s*'(\.[^']+)'/g)) {
      const p = resolve(dirname(f), m[1]!);
      if (/\.(tsx?|js)$/.test(p) && existsSync(p)) q.push(p);
    }
  }
  return seen;
}
// (Tests panes the dock's loader table names but no widget card mounts: widgets/instruments.tsx mounts Doppler, FibroScan and Endoscopy from it, and the beat card itself)
const NOT_ON_A_CARD = new Set(['src/ui/tests/ir/IrPane.tsx', 'src/ui/tests/profile/ProfilePane.tsx']);
// (parts that read the model's frames only to render again when a printed word changes, and draw nothing per frame: the belly's words. It is in the boot entry, which takes no new file for the gate)
const WORDS_ONLY = new Set(['src/ui/tests/abdomen/AbdomenPane.tsx']);

test('every live part a widget card can mount reads the card\'s gate (a resting card takes no model frames and holds no clock)', () => {
  const live: string[] = [];
  for (const f of reach()) {
    if (!f.endsWith('.tsx')) continue;
    const s = readFileSync(f, 'utf8'), at = relative(ROOT, f);
    const takes = /steady:\s*true/.test(s) || /\bonFrame\(/.test(s) || /\buseEngine(Awake)?\(\(s\) => (\{\s*void s\.frames|s\.frames)/.test(s);
    if (!takes || NOT_ON_A_CARD.has(at) || WORDS_ONLY.has(at)) continue;
    live.push(at);
    assert.match(s, /\buse(Rest|EngineAwake)\(/, `${at} takes the model's frames or holds the clock: it reads the gate (cards/CardBoundary.tsx)`);
  }
  for (const f of ['src/ui/tests/doppler/DopplerPane.tsx', 'src/ui/tests/fibro/FibroPane.tsx', 'src/ui/tests/endo/EndoPane.tsx', 'src/ui/tests/slide/BeatCard.tsx', 'src/ui/charts/vitals/VitalsCard.tsx', 'src/ui/tests/trace/OverTimePane.tsx', 'src/ui/widgets/decide.tsx']) {
    assert.ok(live.includes(f), `${f} is found as live`);
  }
  for (const f of NOT_ON_A_CARD) assert.ok(existsSync(resolve(ROOT, f)), `${f} still exists (else take it off the list)`);
  const instruments = readFileSync(resolve(ROOT, 'src/ui/widgets/instruments.tsx'), 'utf8');
  for (const f of NOT_ON_A_CARD) assert.doesNotMatch(instruments, new RegExp(`\\b${f.split('/').pop()!.replace('.tsx', '')}\\b`), `${f} is not mounted by a card`);
  // (each steady hold is let go while resting: its run test reads the gate)
  for (const f of ['src/ui/tests/doppler/DopplerPane.tsx', 'src/ui/tests/fibro/FibroPane.tsx', 'src/ui/tests/slide/BeatCard.tsx', 'src/ui/charts/vitals/VitalsCard.tsx', 'src/ui/tests/trace/OverTimePane.tsx']) {
    assert.match(readFileSync(resolve(ROOT, f), 'utf8'), /&& !rest\.resting/, `${f}: its steady hold asks the gate`);
  }
});

test('a real render: every card mounts under a resting gate and an awake one; a card that fails says so in its own words and offers Try again (and Remove when pinned)', async () => {
  const server = await createServer({ root: ROOT, configFile: false, appType: 'custom', logLevel: 'silent', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  // (zustand reads the store's first state on a server render: read the live one, as tests/card-layer-mounts.test.ts does)
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  try {
    const cat = await server.ssrLoadModule('/src/ui/widgets/catalogue.tsx');
    const rest = await server.ssrLoadModule('/src/ui/cards/CardBoundary.tsx');
    const list = await server.ssrLoadModule('/src/ui/widgets/catalogue-list.ts');
    const { useWidgets } = await server.ssrLoadModule('/src/ui/widgets/store.ts');
    for (const resting of [false, true]) {
      const g = new rest.RestGate(); g.set(resting);
      for (const id of list.CARD_IDS as string[]) {
        // (the picture under the gate as given; then the whole card picture, which makes its own gate and probe)
        renderToString(createElement(rest.RestCtx.Provider, { value: g }, createElement(cat.Picture, { id, square: 300 })));
        const html = renderToString(createElement(cat.CardPicture, { id, square: 300 }));
        assert.match(html, /class="sh-lazymark"/, `${id}: the card's probe stands with its picture`);
      }
    }
    const id = (list.CARD_IDS as string[])[0]!;
    const note = (pinned: boolean) => {
      useWidgets.setState({ pinned: pinned ? [id] : [] });
      const b = new cat.CardFault({ id, children: null });
      b.state = { failed: true };
      return renderToString(b.render());
    };
    const plain = note(false), pinned = note(true);
    assert.match(plain, /This card couldn(&#x27;|')t draw\./);
    assert.match(plain, />Try again</);
    assert.doesNotMatch(plain, />Remove</, 'a card that is not pinned has nothing to remove');
    assert.match(pinned, /Try again, or remove it\./);
    assert.match(pinned, />Remove</);
    assert.deepEqual(cat.CardFault.getDerivedStateFromError(new Error('x')), { failed: true });
    useWidgets.setState({ pinned: [] });
  } finally { (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = live; await server.close(); }
});
